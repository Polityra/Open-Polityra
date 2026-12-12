//! GDELT 2.0 Events bulk export — geolocated world event database.
//!
//! Files: `https://data.gdeltproject.org/events/YYYYMMDD.export.CSV.zip`
//! (~6–8 MB/day, tab-separated, 58 columns, no header). The listing page is
//! checked every 30 min; we only download when the newest file's MD5 changes.
//!
//! Column map (verified empirically against the 2026-12 export):
//! 0 GlobalEventID, 1 Day, 5/6 Actor1Code/Name, 15/16 Actor2Code/Name,
//! 25 QuadClass, 26 EventCode, 28 EventRootCode, 30 GoldsteinScale,
//! 31 NumMentions, 34 AvgTone, 49–55 ActionGeo(Type,Fullname,Country,
//! ADM1,Lat,Lon,FeatureID), 56 InfoTone/Day, 57 SourceURL.

use std::io::Read;

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "gdelt_events",
        category: Category::Geopolitics,
        interval_secs: 1800,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

/// CAMEO root-code labels (our own short wording).
pub fn root_label(root: &str) -> &'static str {
    match root {
        "01" => "Public statement",
        "02" => "Appeal",
        "03" => "Express intent to cooperate",
        "04" => "Cooperate",
        "05" => "Engage in diplomatic cooperation",
        "06" => "Material cooperation",
        "07" => "Provide aid",
        "08" => "Yield",
        "09" => "Investigate",
        "10" => "Demand",
        "11" => "Disapprove",
        "12" => "Reject",
        "13" => "Threaten",
        "14" => "Protest",
        "15" => "Exhibit force",
        "16" => "Reduce relations",
        "17" => "Coerce",
        "18" => "Assault",
        "19" => "Fight",
        "20" => "Mass violence",
        _ => "Other",
    }
}

const LISTING_URL: &str = "https://data.gdeltproject.org/events/";
const CAP: usize = 4000;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let listing = atlas_core::http::get_text(&ctx.http, LISTING_URL).await?;

    // Find the newest YYYYMMDD.export.CSV.zip in the listing (HTML with MD5).
    let re = regex::Regex::new(r"([0-9]{8})\.export\.CSV\.zip").expect("valid regex");
    let mut newest: Option<(String, String)> = None; // (date, md5)
    for cap in re.captures_iter(&listing) {
        let date = cap.get(1).map(|m| m.as_str().to_string());
        if let Some(date) = date {
            let md5 = md5_for_date(&listing, &date);
            match &newest {
                Some((best, _)) if best.as_str() >= date.as_str() => {}
                _ => newest = Some((date, md5)),
            }
        }
    }
    let Some((date, md5)) = newest else {
        anyhow::bail!("no event export found in GDELT listing");
    };

    // Only download when the newest file actually changed since last cycle.
    let scratch_key = "gdelt_events:last_md5".to_string();
    let changed = ctx
        .scratch
        .get(&scratch_key)
        .map(|v| v.as_str() != Some(md5.as_str()))
        .unwrap_or(true);
    if !changed {
        tracing::debug!("gdelt export unchanged ({date}), skipping download");
        // Re-parse from scratch cache if we stashed the parsed events there?
        // Simpler: re-download is avoided; keep prior snapshot by returning
        // no events with a Replace merge... but that would wipe the snapshot.
        // Instead we return the stashed events if present.
        if let Some(stashed) = ctx.scratch.get("gdelt_events:cache").map(|v| (*v).clone()) {
            let events: Vec<GeoEvent> = serde_json::from_value(stashed).unwrap_or_default();
            return Ok(SourceOutput {
                note: Some(format!("{} events (cached, {date})", events.len())),
                events,
                state: Some(SourceState::Ok),
            });
        }
        return Ok(SourceOutput {
            note: Some(format!("export unchanged ({date}), awaiting first parse")),
            events: Vec::new(),
            state: Some(SourceState::Ok),
        });
    }

    let zip_url = format!("{LISTING_URL}{date}.export.CSV.zip");
    let bytes = {
        let resp = ctx.http.get(&zip_url).send().await?;
        if !resp.status().is_success() {
            anyhow::bail!("{zip_url} responded {}", resp.status());
        }
        resp.bytes().await?
    };

    let events = parse_export_zip(&bytes, &ctx)?;

    // Stash for subsequent no-change cycles.
    let cached = serde_json::to_value(&events).unwrap_or(json!([]));
    ctx.scratch.insert("gdelt_events:cache".into(), cached);
    ctx.scratch.insert(scratch_key, json!(md5));

    Ok(SourceOutput {
        note: Some(format!("{} conflict events ({date})", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}

fn md5_for_date(listing: &str, date: &str) -> String {
    // Listing lines look like:
    //   <a href="20261211.export.CSV.zip">d41d8cd9...  20261211.export.CSV.zip</a>
    let needle = format!("{date}.export.CSV.zip");
    for line in listing.lines() {
        if !line.contains(&needle) {
            continue;
        }
        for token in line.split(|c: char| !c.is_ascii_hexdigit()) {
            if token.len() == 32 && token.chars().all(|c| c.is_ascii_hexdigit()) {
                // Hex runs inside `href` are filenames (digits only), so make
                // sure the token has at least one letter... actually MD5s can
                // be all digits; instead require it not equal the date.
                if token != date {
                    return token.to_string();
                }
            }
        }
    }
    String::new()
}

fn parse_export_zip(bytes: &[u8], ctx: &SourceCtx) -> Result<Vec<GeoEvent>> {
    let reader = std::io::Cursor::new(bytes.to_vec());
    let mut zip = zip::ZipArchive::new(reader)?;
    let mut csv_bytes = Vec::new();
    if zip.len() > 0 {
        let mut f = zip.by_index(0)?;
        f.read_to_end(&mut csv_bytes)?;
    }
    let text = String::from_utf8_lossy(&csv_bytes);

    let keep: std::collections::HashSet<String> =
        ctx.cfg.gdelt_keep_roots.iter().cloned().collect();

    let mut events = Vec::new();
    let mut rdr = csv::ReaderBuilder::new()
        .delimiter(b'\t')
        .has_headers(false)
        .flexible(true)
        .from_reader(text.as_bytes());

    for rec in rdr.records() {
        let rec = rec?;
        let col = |i: usize| rec.get(i).unwrap_or("").trim().to_string();

        let root = col(28);
        if !keep.is_empty() && !keep.contains(root.as_str()) {
            continue;
        }
        let lat = col(53).parse::<f64>().ok();
        let lon = col(54).parse::<f64>().ok();
        let (Some(lat), Some(lon)) = (lat, lon) else {
            continue;
        };
        if !(-90.0..=90.0).contains(&lat) || !(-180.0..=180.0).contains(&lon) {
            continue;
        }
        if lat == 0.0 && lon == 0.0 {
            continue;
        }

        let gid = col(0);
        let actor1 = col(6);
        let actor2 = col(16);
        let event_code = col(26);
        let quad = col(25);
        let goldstein = col(30).parse::<f64>().ok();
        let num_mentions = col(31).parse::<i64>().ok();
        let avg_tone = col(34).parse::<f64>().ok();
        let geo_name = col(50);
        let geo_country = col(51);
        let url = col(57);

        // InfoTone carries the real YYYYMMDD; the Day column can lag.
        let day = col(56);
        let ts = chrono::NaiveDate::parse_from_str(&day, "%Y%m%d")
            .map(|d| d.and_hms_opt(12, 0, 0).unwrap().and_utc().timestamp())
            .ok()
            .or_else(|| {
                chrono::NaiveDate::parse_from_str(&col(1), "%Y%m%d")
                    .ok()
                    .map(|d| d.and_hms_opt(12, 0, 0).unwrap().and_utc().timestamp())
            })
            .unwrap_or_else(|| atlas_core::now_ts());

        let title = format!(
            "{} → {}: {}",
            if actor1.is_empty() { "?" } else { &actor1 },
            if actor2.is_empty() { "?" } else { &actor2 },
            root_label(&root)
        );

        events.push(GeoEvent {
            id: format!("gdelt/{gid}"),
            category: Category::Geopolitics,
            source: "gdelt_events".into(),
            title,
            url: if url.is_empty() { None } else { Some(url) },
            lat: Some(lat),
            lon: Some(lon),
            ts,
            severity: goldstein,
            extra: json!({
                "event_root_code": root,
                "event_root_label": root_label(&root),
                "event_code": event_code,
                "quad_class": quad,
                "actor1": actor1,
                "actor2": actor2,
                "goldstein": goldstein,
                "num_mentions": num_mentions,
                "avg_tone": avg_tone,
                "geo_name": geo_name,
                "geo_country": geo_country,
            }),
        });
        if events.len() >= CAP {
            break;
        }
    }

    Ok(events)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn root_labels_known() {
        assert_eq!(root_label("14"), "Protest");
        assert_eq!(root_label("19"), "Fight");
        assert_eq!(root_label("99"), "Other");
    }
}
