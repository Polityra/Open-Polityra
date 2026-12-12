//! Space weather: latest NOAA SWPC X-ray solar flares.

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "space",
        category: Category::Space,
        interval_secs: 600,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const FLARES_URL: &str =
    "https://services.swpc.noaa.gov/json/goes/primary/xray-flares-latest.json";

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let v: serde_json::Value = atlas_core::http::get_json(&ctx.http, FLARES_URL).await?;
    let flares = v.as_array().cloned().unwrap_or_default();

    let mut events = Vec::with_capacity(flares.len());
    for f in &flares {
        let max_class = f.get("max_class").and_then(|c| c.as_str()).unwrap_or("");
        let max_xr = f.get("max_xrlong").and_then(|c| c.as_f64()).unwrap_or(0.0);
        let begin_raw = f.get("begin_time").and_then(|t| t.as_str()).unwrap_or("");
        let begin = parse_swpc_time(begin_raw).unwrap_or_else(|| atlas_core::now_ts());
        let end = f
            .get("end_time")
            .and_then(|t| t.as_str())
            .and_then(parse_swpc_time);

        events.push(GeoEvent {
            id: format!("swpc/{begin_raw}"),
            category: Category::Space,
            source: "swpc".into(),
            title: format!("X-ray flare {max_class}"),
            url: None,
            lat: None,
            lon: None,
            ts: begin,
            severity: Some(max_xr),
            extra: json!({
                "begin_time": f.get("begin_time"),
                "begin_class": f.get("begin_class"),
                "max_time": f.get("max_time"),
                "max_class": max_class,
                "max_xray": max_xr,
                "end_time": f.get("end_time"),
                "end_class": f.get("end_class"),
                "satellite": f.get("satellite"),
                "active": end.is_none(),
            }),
        });
    }

    events.sort_by_key(|e| std::cmp::Reverse(e.ts));
    events.truncate(50);

    Ok(SourceOutput {
        note: Some(format!("{} recent X-ray flares", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}

/// SWPC times look like "2026-12-12T10:22:00-05:00" or with 'Z'.
fn parse_swpc_time(s: &str) -> Option<i64> {
    if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(s) {
        return Some(dt.timestamp());
    }
    if let Ok(dt) = chrono::NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M:%S%#z") {
        return Some(dt.and_utc().timestamp());
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_swpc_times() {
        assert!(parse_swpc_time("2026-12-12T10:22:00-05:00").is_some());
        assert!(parse_swpc_time("2026-12-12T10:22:00Z").is_some());
        assert!(parse_swpc_time("nope").is_none());
    }
}
