//! Cyber threat sources: CISA Known Exploited Vulnerabilities catalog and
//! CISA cybersecurity advisories RSS.

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

// ---------- Known Exploited Vulnerabilities ----------

pub fn kev_def() -> SourceDef {
    SourceDef {
        id: "cyber_kev",
        category: Category::Cyber,
        interval_secs: 6 * 3600,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run_kev(ctx)),
    }
}

const KEV_URL: &str =
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

async fn run_kev(ctx: SourceCtx) -> Result<SourceOutput> {
    let v: serde_json::Value = atlas_core::http::get_json(&ctx.http, KEV_URL).await?;
    let vulns = v
        .get("vulnerabilities")
        .and_then(|a| a.as_array())
        .cloned()
        .unwrap_or_default();

    let mut events = Vec::with_capacity(vulns.len());
    for vuln in &vulns {
        let cve = vuln.get("cveID").and_then(|c| c.as_str()).unwrap_or("");
        if cve.is_empty() {
            continue;
        }
        let vendor = vuln.get("vendorProject").and_then(|c| c.as_str()).unwrap_or("");
        let product = vuln.get("product").and_then(|c| c.as_str()).unwrap_or("");
        let ts = vuln
            .get("dateAdded")
            .and_then(|d| d.as_str())
            .and_then(|d| chrono::NaiveDate::parse_from_str(d, "%Y-%m-%d").ok())
            .map(|d| d.and_hms_opt(0, 0, 0).unwrap().and_utc().timestamp())
            .unwrap_or_else(|| atlas_core::now_ts());

        events.push(GeoEvent {
            id: format!("kev/{cve}"),
            category: Category::Cyber,
            source: "cyber_kev".into(),
            title: format!("{vendor} {product} — {cve}"),
            url: Some(format!("https://nvd.nist.gov/vuln/detail/{cve}")),
            lat: None,
            lon: None,
            ts,
            severity: Some(
                vuln
                    .get("knownRansomwareCampaignUse")
                    .and_then(|r| r.as_str())
                    .map(|r| if r.eq_ignore_ascii_case("Known") { 1.0 } else { 0.0 })
                    .unwrap_or(0.0),
            ),
            extra: json!({
                "cve": cve,
                "vendor": vendor,
                "product": product,
                "vulnerability_name": vuln.get("vulnerabilityName").and_then(|c| c.as_str()),
                "date_added": vuln.get("dateAdded").and_then(|c| c.as_str()),
                "required_action": vuln.get("requiredAction").and_then(|c| c.as_str()),
                "due_date": vuln.get("dueDate").and_then(|c| c.as_str()),
                "ransomware_use": vuln.get("knownRansomwareCampaignUse").and_then(|c| c.as_str()),
                "description": vuln.get("shortDescription").and_then(|c| c.as_str()),
            }),
        });
    }

    // Newest additions first.
    events.sort_by_key(|e| std::cmp::Reverse(e.ts));

    Ok(SourceOutput {
        note: Some(format!("{} exploited vulnerabilities (KEV)", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}

// ---------- CISA advisories (RSS) ----------

pub fn advisories_def() -> SourceDef {
    SourceDef {
        id: "cyber_advisories",
        category: Category::Cyber,
        interval_secs: 2 * 3600,
        merge: Merge::Append,
        run: |ctx| Box::pin(run_advisories(ctx)),
    }
}

const ADV_URL: &str = "https://www.cisa.gov/cybersecurity-advisories/all.xml";

async fn run_advisories(ctx: SourceCtx) -> Result<SourceOutput> {
    let body = atlas_core::http::get_text(&ctx.http, ADV_URL).await?;
    let items = crate::sources::news::parse_items(&body)?;

    let mut events = Vec::new();
    for it in items {
        let title = it.title.unwrap_or_default();
        let title = title.trim().to_string();
        let link = it.link.unwrap_or_default();
        if title.is_empty() || link.is_empty() {
            continue;
        }
        let ts = it
            .published
            .as_deref()
            .and_then(crate::sources::news::parse_rfc2822_or_iso)
            .unwrap_or_else(|| atlas_core::now_ts());
        events.push(GeoEvent {
            id: format!("cisa-adv/{link}"),
            category: Category::Cyber,
            source: "cyber_advisories".into(),
            title,
            url: Some(link),
            lat: None,
            lon: None,
            ts,
            severity: None,
            extra: json!({ "feed": "CISA advisories" }),
        });
    }

    events.sort_by_key(|e| std::cmp::Reverse(e.ts));
    events.truncate(200);

    Ok(SourceOutput {
        note: Some(format!("{} CISA advisories", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}
