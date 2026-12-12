//! Active fire detections via NASA FIRMS (VIIRS NRT, worldwide).
//!
//! Requires a free MAP_KEY (https://firms.modaps.eosdis.nasa.gov/api/mapkey/).
//! Without a key the source reports NotConfigured instead of failing.

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "wildfire",
        category: Category::Wildfire,
        interval_secs: 1800,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const CAP: usize = 2000;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let Some(key) = ctx.cfg.firms_map_key.clone().filter(|k| !k.is_empty()) else {
        return Ok(SourceOutput {
            events: Vec::new(),
            note: Some("set ATLAS_FIRMS_MAP_KEY to enable (free NASA FIRMS map key)".into()),
            state: Some(SourceState::NotConfigured),
        });
    };

    let url = format!(
        "https://firms.modaps.eosdis.nasa.gov/api/area/csv/{key}/VIIRS_SNPP_NRT/world/2"
    );
    let body = atlas_core::http::get_text(&ctx.http, &url).await?;

    // FIRMS returns CSV: latitude,longitude,brightness,confident,...
    let mut rdr = csv::ReaderBuilder::new()
        .has_headers(true)
        .flexible(true)
        .from_reader(body.as_bytes());
    let mut events = Vec::new();
    for rec in rdr.records() {
        if events.len() >= CAP {
            break;
        }
        let rec = rec?;
        let lat: Option<f64> = rec.get(0).and_then(|s| s.parse().ok());
        let lon: Option<f64> = rec.get(1).and_then(|s| s.parse().ok());
        let (Some(lat), Some(lon)) = (lat, lon) else {
            continue;
        };
        let bright: Option<f64> = rec.get(2).and_then(|s| s.parse().ok());
        let confident = rec.get(5).unwrap_or("").trim();
        let daynight = rec.get(4).unwrap_or("").trim();
        let acq_date = rec.get(7).unwrap_or("").trim();
        let ts = chrono::NaiveDate::parse_from_str(acq_date, "%Y-%m-%d")
            .map(|d| d.and_hms_opt(12, 0, 0).unwrap().and_utc().timestamp())
            .ok()
            .unwrap_or_else(|| atlas_core::now_ts());

        events.push(GeoEvent {
            id: format!("firms/{lat:.4},{lon:.4},{ts}"),
            category: Category::Wildfire,
            source: "firms".into(),
            title: format!("Fire detection {lat:.2},{lon:.2}"),
            url: None,
            lat: Some(lat),
            lon: Some(lon),
            ts,
            severity: bright,
            extra: json!({
                "brightness": bright,
                "confidence": confident,
                "day_night": daynight,
                "acq_date": acq_date,
            }),
        });
    }

    Ok(SourceOutput {
        note: Some(format!("{} active fire detections", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}
