//! Maritime AIS tracking via aisstream.io's free WebSocket API.
//!
//! Requires a free API key (`ATLAS_AISSTREAM_API_KEY` or config). We open a
//! fresh 30-minute session per cycle (the free tier allows one connection at
//! a time), collect vessel positions into a bounded map, then disconnect.

use std::collections::HashMap;
use std::time::Duration;

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use futures::{SinkExt, StreamExt};
use serde_json::json;
use tokio_tungstenite::tungstenite::Message;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "maritime",
        category: Category::Maritime,
        interval_secs: 1800,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

/// How long one WebSocket session stays open.
const SESSION_SECS: u64 = 30 * 60;
/// Hard cap on vessels kept in the snapshot.
const CAP: usize = 3000;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let Some(api_key) = ctx.cfg.aisstream_api_key.clone().filter(|k| !k.is_empty()) else {
        return Ok(SourceOutput {
            events: Vec::new(),
            note: Some("set ATLAS_AISSTREAM_API_KEY to enable (free at aisstream.io)".into()),
            state: Some(SourceState::NotConfigured),
        });
    };

    let [[lat_min, lon_min], [lat_max, lon_max]] = ctx.cfg.maritime_bbox;
    let bbox: [[f64; 2]; 2] = [[lat_min, lon_min], [lat_max, lon_max]];

    let (ws, _) = tokio_tungstenite::connect_async("wss://api.aisstream.io/v0/stream")
        .await
        .map_err(|e| anyhow::anyhow!("aisstream connect failed: {e}"))?;
    let (mut sink, mut stream) = ws.split();

    // Handshake: authenticate, then set the bounding box.
    sink.send(Message::Text(
        json!({ "APIKey": api_key }).to_string().into(),
    ))
    .await?;
    sink.send(Message::Text(
        json!({ "BoundingBoxes": bbox }).to_string().into(),
    ))
    .await?;

    let mut vessels: HashMap<String, GeoEvent> = HashMap::new();
    let started = tokio::time::Instant::now();
    let session = Duration::from_secs(SESSION_SECS);

    while started.elapsed() < session {
        let msg = tokio::time::timeout(Duration::from_secs(30), stream.next()).await;
        match msg {
            Ok(Some(Ok(Message::Text(text)))) => {
                if let Some(ev) = parse_message(&text) {
                    vessels.insert(ev.id.clone(), ev);
                    if vessels.len() >= CAP * 2 {
                        // Trim by oldest ts to stay bounded mid-session.
                        trim_oldest(&mut vessels, CAP);
                    }
                }
            }
            Ok(Some(Ok(Message::Close(_)))) => break,
            Ok(Some(Err(e))) => {
                tracing::debug!("aisstream ws error: {e}");
                break;
            }
            Ok(None) => break,
            Ok(Some(_)) | Err(_) => {}
        }
    }

    let _ = sink.close().await;

    let mut events: Vec<GeoEvent> = vessels.into_values().collect();
    events.truncate(CAP);
    events.sort_by_key(|e| std::cmp::Reverse(e.ts));

    Ok(SourceOutput {
        note: Some(format!("{} vessels in bbox", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}

fn trim_oldest(vessels: &mut HashMap<String, GeoEvent>, cap: usize) {
    if vessels.len() <= cap {
        return;
    }
    let mut all: Vec<(i64, String)> = vessels
        .iter()
        .map(|(k, v)| (v.ts, k.clone()))
        .collect();
    all.sort();
    for (_, k) in all.iter().take(vessels.len() - cap) {
        vessels.remove(k);
    }
}

/// Parse one aisstream message; returns None for non-vessel-位置 messages.
fn parse_message(text: &str) -> Option<GeoEvent> {
    let v: serde_json::Value = serde_json::from_str(text).ok()?;
    let meta = v.get("MetaData")?;
    let mmsi = meta.get("MMSI")?.as_i64()?;
    let name = meta
        .get("ShipName")
        .and_then(|n| n.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let lat = v.get("latitude")?.as_f64()?;
    let lon = v.get("longitude")?.as_f64()?;
    let time = v.get("BaseDateTime_TimeUTC")
        .or(v.get("time"))
        .and_then(|t| t.as_str())
        .and_then(parse_ais_time)
        .unwrap_or_else(|| atlas_core::now_ts());

    let id = format!("ais/{mmsi}");
    let extra = json!({
        "mmsi": mmsi,
        "name": name,
        "ship_type": meta.get("ShipType").and_then(|n| n.as_i64()),
        "length": meta.get("Length"),
        "width": meta.get("Width"),
        "draft": meta.get("Draft"),
        "sog_knots": v.get("SOG"),
        "cog_deg": v.get("COG"),
        "heading_deg": v.get("Heading"),
        "nav_status": meta.get("NavStatus"),
        "imo": meta.get("IMO"),
    });
    Some(GeoEvent {
        id,
        category: Category::Maritime,
        source: "maritime".into(),
        title: if name.is_empty() {
            format!("Vessel {mmsi}")
        } else {
            name
        },
        url: None,
        lat: Some(lat),
        lon: Some(lon),
        ts: time,
        severity: v.get("SOG").and_then(|n| n.as_f64()),
        extra,
    })
}

/// AIS timestamps look like "2026-12-12 10:33:00".
fn parse_ais_time(s: &str) -> Option<i64> {
    chrono::NaiveDateTime::parse_from_str(s, "%Y-%m-%d %H:%M:%S")
        .ok()
        .map(|dt| dt.and_utc().timestamp())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_vessel_message() {
        let msg = r#"{"MetaData":{"MMSI":211234567,"ShipName":"TEST VESSEL","ShipType":70},"latitude":60.1,"longitude":25.3,"BaseDateTime_TimeUTC":"2026-12-12 10:00:00","SOG":12.5,"COG":90.0}"#;
        let ev = parse_message(msg).unwrap();
        assert_eq!(ev.id, "ais/211234567");
        assert_eq!(ev.title, "TEST VESSEL");
        assert_eq!(ev.lat, Some(60.1));
    }

    #[test]
    fn ignores_meta_only_messages() {
        assert!(parse_message(r#"{"status":"ok"}"#).is_none());
    }
}
