//! ADS-B aircraft tracking via the public adsb.lol API.
//!
//! We poll a set of configured hotspots (default: world flashpoints), merge
//! results by ICAO24 hex, and classify military aircraft with our own
//! callsign heuristic ruleset (see `sources::military`).

use std::collections::HashMap;
use std::time::Duration;

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};
use crate::sources::military::Classifier;

pub fn def() -> SourceDef {
    SourceDef {
        id: "aviation",
        category: Category::Aviation,
        interval_secs: 120,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let classifier = Classifier::with_config(&ctx.cfg)?;
    let hotspots = ctx.cfg.aviation_hotspots.clone();

    let mut by_hex: HashMap<String, serde_json::Value> = HashMap::new();
    let mut mil_count = 0usize;
    let mut failures = 0usize;

    for spot in &hotspots {
        let url = format!(
            "https://api.adsb.lol/v2/point/{}/{}/{}",
            spot.lat, spot.lon, spot.radius_nm
        );
        match atlas_core::http::get_json(&ctx.http, &url).await {
            Ok(v) => {
                if let Some(ac) = v.get("ac").and_then(|a| a.as_array()) {
                    for plane in ac {
                        let hex = plane
                            .get("hex")
                            .and_then(|h| h.as_str())
                            .unwrap_or("")
                            .to_lowercase();
                        if hex.is_empty() {
                            continue;
                        }
                        let callsign = plane
                            .get("flight")
                            .and_then(|c| c.as_str())
                            .unwrap_or("")
                            .trim()
                            .to_string();
                        let mil = classifier.classify(&callsign);
                        if mil.is_some() {
                            mil_count += 1;
                        }
                        let mut enriched = plane.clone();
                        if let Some(m) = &mil {
                            enriched["mil"] = json!({
                                "operator": m.operator,
                                "kind": m.kind,
                            });
                        }
                        if let Some(o) = enriched.as_object_mut() {
                            o.insert("hotspot".into(), json!(spot.name));
                        }
                        by_hex.insert(hex, enriched);
                    }
                }
            }
            Err(e) => {
                failures += 1;
                tracing::debug!(hotspot = %spot.name, "adsb hotspot failed: {e:#}");
            }
        }
        // Be polite to the shared free API.
        tokio::time::sleep(Duration::from_millis(350)).await;
    }

    if by_hex.is_empty() && failures == hotspots.len() {
        anyhow::bail!("all {} ADS-B hotspots failed", hotspots.len());
    }

    let events: Vec<GeoEvent> = by_hex
        .into_values()
        .filter_map(|plane| flight_event(&plane))
        .collect();

    Ok(SourceOutput {
        note: Some(format!(
            "{} aircraft across {} hotspots; {} military",
            events.len(),
            hotspots.len() - failures,
            mil_count
        )),
        events,
        state: Some(SourceState::Ok),
    })
}

/// Convert one adsb.lol aircraft object into a GeoEvent.
pub fn flight_event(plane: &serde_json::Value) -> Option<GeoEvent> {
    let hex = plane.get("hex")?.as_str()?.to_lowercase();
    let lat = plane.get("lat").and_then(|v| v.as_f64());
    let lon = plane.get("lon").and_then(|v| v.as_f64());
    let callsign = plane
        .get("flight")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let title = if callsign.is_empty() {
        format!("Unknown aircraft {hex}")
    } else {
        callsign.clone()
    };
    let is_mil = plane.get("mil").is_some();
    let extra = json!({
        "icao24": hex,
        "callsign": callsign,
        "origin_country": plane.get("r").and_then(|v| v.as_str()).unwrap_or(""),
        "alt_baro": plane.get("alt_baro"),
        "alt_geom": plane.get("alt_geom"),
        "ground_speed_kt": plane.get("gs"),
        "track_deg": plane.get("track"),
        "squawk": plane.get("squawk"),
        "emergency": plane.get("emergency"),
        "category": plane.get("category"),
        "type": plane.get("type"),
        "military": is_mil,
        "hotspot": plane.get("hotspot"),
        "mil": plane.get("mil"),
        "seen_pos": plane.get("seen_pos"),
        "seen": plane.get("seen"),
    });
    Some(GeoEvent {
        id: hex,
        category: Category::Aviation,
        source: "aviation".into(),
        title,
        url: None,
        lat,
        lon,
        ts: atlas_core::now_ts(),
        severity: plane.get("emergency").and_then(|e| e.as_str()).map(|_| 1.0),
        extra,
    })
}
