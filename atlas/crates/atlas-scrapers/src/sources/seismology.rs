//! Earthquakes via the USGS Earthquake Hazards program feeds.

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "seismology",
        category: Category::Seismology,
        interval_secs: 300,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const FEED: &str = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let v: serde_json::Value = atlas_core::http::get_json(&ctx.http, FEED).await?;
    let feats = v
        .get("features")
        .and_then(|f| f.as_array())
        .cloned()
        .unwrap_or_default();

    let mut events = Vec::with_capacity(feats.len());
    for f in feats {
        let props = f.get("properties").unwrap_or(&serde_json::Value::Null);
        let geom = f.get("geometry").unwrap_or(&serde_json::Value::Null);
        let coords = geom.get("coordinates").and_then(|c| c.as_array());
        let (lon, lat, depth_km) = match coords {
            Some(c) if c.len() >= 3 => (
                c[0].as_f64(),
                c[1].as_f64(),
                c[2].as_f64().map(|d| d / 1000.0),
            ),
            _ => (None, None, None),
        };
        let mag = props.get("mag").and_then(|m| m.as_f64());
        let place = props.get("place").and_then(|p| p.as_str()).unwrap_or("");
        let title = match mag {
            Some(m) => format!("M{m:.1} — {place}"),
            None => format!("Quake — {place}"),
        };
        let ts = props
            .get("time")
            .and_then(|t| t.as_i64())
            .map(|ms| ms / 1000)
            .unwrap_or_else(|| atlas_core::now_ts());
        let id = f
            .get("id")
            .and_then(|i| i.as_str())
            .unwrap_or("usgs")
            .to_string();

        events.push(GeoEvent {
            id,
            category: Category::Seismology,
            source: "usgs".into(),
            title,
            url: props.get("url").and_then(|u| u.as_str()).map(|s| s.to_string()),
            lat,
            lon,
            ts,
            severity: mag,
            extra: json!({
                "magnitude": mag,
                "depth_km": depth_km,
                "place": place,
                "tsunami": props.get("tsunami"),
                "type": props.get("type").and_then(|t| t.as_str()),
            }),
        });
    }

    events.sort_by_key(|e| std::cmp::Reverse(e.ts));

    Ok(SourceOutput {
        note: Some(format!("{} quakes M2.5+ (24h)", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}
