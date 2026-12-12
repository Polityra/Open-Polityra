//! Natural disasters via NASA EONET (wildfires, storms, volcanoes, ...).

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "natural",
        category: Category::Natural,
        interval_secs: 1800,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const MAX_EVENTS: u32 = 150;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let url = format!(
        "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit={MAX_EVENTS}"
    );
    let v: serde_json::Value = atlas_core::http::get_json(&ctx.http, &url).await?;
    let list = v.get("events").and_then(|e| e.as_array()).cloned().unwrap_or_default();

    let mut events = Vec::with_capacity(list.len());
    for ev in &list {
        let id = ev.get("id").and_then(|i| i.as_str()).unwrap_or("");
        let title = ev.get("title").and_then(|t| t.as_str()).unwrap_or("").to_string();
        let categories = ev.get("categories").and_then(|c| c.as_array());
        let cat_name = categories
            .and_then(|c| c.first())
            .and_then(|c| c.get("title"))
            .and_then(|t| t.as_str())
            .unwrap_or("Natural disaster")
            .to_string();
        let (lat, lon, ts) = ev
            .get("geometry")
            .and_then(|g| g.as_array())
            .and_then(|a| a.first())
            .map(|g| {
                let coords = g.get("coordinates").and_then(|c| c.as_array());
                let (lon, lat) = match coords {
                    Some(c) if c.len() >= 2 => (c[0].as_f64(), c[1].as_f64()),
                    _ => (None, None),
                };
                let ts = g
                    .get("date")
                    .and_then(|d| d.as_str())
                    .and_then(|d| chrono::DateTime::parse_from_rfc3339(d).ok())
                    .map(|d| d.timestamp())
                    .unwrap_or_else(|| atlas_core::now_ts());
                (lat, lon, ts)
            })
            .unwrap_or((None, None, atlas_core::now_ts()));

        events.push(GeoEvent {
            id: format!("eonet/{id}"),
            category: Category::Natural,
            source: "eonet".into(),
            title: title.clone(),
            url: ev.get("link").and_then(|l| l.as_str()).map(|s| s.to_string()),
            lat,
            lon,
            ts,
            severity: None,
            extra: json!({
                "eonet_id": id,
                "event_category": title,
                "category_name": cat_name,
            }),
        });
    }

    events.sort_by_key(|e| std::cmp::Reverse(e.ts));

    Ok(SourceOutput {
        note: Some(format!("{} open natural events (EONET)", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}
