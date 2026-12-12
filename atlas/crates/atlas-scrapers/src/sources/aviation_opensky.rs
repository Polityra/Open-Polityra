//! OpenSky Network states API — free fallback/second source for aircraft.
//!
//! Anonymous access is rate-limited (~1 request / 10 s), so we poll slowly
//! and query one wide bounding box per cycle.

use std::collections::HashMap;

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::{json, Value};

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};
use crate::sources::military::Classifier;

pub fn def() -> SourceDef {
    SourceDef {
        id: "aviation_opensky",
        category: Category::Aviation,
        interval_secs: 600,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let classifier = Classifier::with_config(&ctx.cfg)?;
    // One wide box keeps us to a single request per cycle.
    let url = "https://opensky-network.org/api/states/all?lamin=-60&lamax=72&lomin=-170&lomax=180";
    let v: Value = atlas_core::http::get_json(&ctx.http, url).await?;

    let states = v.get("states").and_then(|s| s.as_array()).cloned().unwrap_or_default();

    let mut by_icao: HashMap<String, GeoEvent> = HashMap::new();
    let mut mil_count = 0usize;
    for st in &states {
        let arr = st.as_array();
        let Some(arr) = arr else { continue };
        // Index map (OpenSky states/all tuple order):
        // 0 icao24, 1 callsign, 2 origin_country, 8 on_ground,
        // 9 velocity, 10 true_track, 11 vert_rate, 12 sensors,
        // 13 geo_altitude, 5 lon, 6 baro_altitude, 7 lat... see docs.
        let icao24 = arr
            .first()
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_lowercase();
        if icao24.is_empty() {
            continue;
        }
        let callsign = arr
            .get(1)
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        let origin = arr.get(2).and_then(|v| v.as_str()).unwrap_or("");
        let lon = arr.get(5).and_then(|v| v.as_f64());
        let lat = arr.get(6).and_then(|v| v.as_f64());
        let baro_alt = arr.get(7).and_then(|v| v.as_f64());
        let geo_alt = arr.get(13).and_then(|v| v.as_f64());
        let on_ground = arr.get(8).and_then(|v| v.as_bool()).unwrap_or(false);
        let velocity = arr.get(9).and_then(|v| v.as_f64());
        let track = arr.get(10).and_then(|v| v.as_f64());
        let vert_rate = arr.get(11).and_then(|v| v.as_f64());

        let mil = classifier.classify(&callsign);
        if mil.is_some() {
            mil_count += 1;
        }

        let title = if callsign.is_empty() {
            format!("Unknown aircraft {icao24}")
        } else {
            callsign.clone()
        };
        by_icao.insert(
            icao24.clone(),
            GeoEvent {
                id: icao24.clone(),
                category: Category::Aviation,
                source: "aviation_opensky".into(),
                title,
                url: None,
                lat,
                lon,
                ts: atlas_core::now_ts(),
                severity: None,
                extra: json!({
                    "icao24": icao24,
                    "callsign": callsign,
                    "origin_country": origin,
                    "baro_altitude_m": baro_alt,
                    "geo_altitude_m": geo_alt,
                    "on_ground": on_ground,
                    "velocity_ms": velocity,
                    "true_track_deg": track,
                    "vertical_rate_ms": vert_rate,
                    "military": mil.is_some(),
                    "mil": mil.as_ref().map(|m| json!({"operator": m.operator, "kind": m.kind})),
                }),
            },
        );
    }

    let events: Vec<GeoEvent> = by_icao.into_values().collect();
    Ok(SourceOutput {
        note: Some(format!("{} aircraft (OpenSky); {} military", events.len(), mil_count)),
        events,
        state: Some(SourceState::Ok),
    })
}
