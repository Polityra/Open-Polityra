//! HTTP API routes: JSON endpoints + a Server-Sent-Events update stream.

use std::collections::HashMap;
use atlas_core::config::Config;
use tokio_stream::StreamExt;
use atlas_core::types::{Category, GeoEvent};
use axum::extract::{Query, State};
use axum::response::{sse::Event, IntoResponse, Sse};
use axum::routing::get;
use axum::{Json, Router};
use serde::Deserialize;
use tower_http::cors::{Any, CorsLayer};
use tower_http::timeout::TimeoutLayer;

use crate::state::AppState;

/// Per-category caps applied by `/api/snapshot`.
const SNAPSHOT_CAPS: &[(&Category, usize)] = &[
    (&Category::News, 60),
    (&Category::ConflictNews, 40),
    (&Category::Geopolitics, 120),
    (&Category::Aviation, 400),
    (&Category::Maritime, 200),
    (&Category::Seismology, 60),
    (&Category::Natural, 60),
    (&Category::Wildfire, 100),
    (&Category::Cyber, 60),
    (&Category::Markets, 40),
    (&Category::Space, 30),
];

pub fn router(state: AppState) -> Router {
    let cors = build_cors(&state.cfg);
    Router::new()
        .route("/api/health", get(health))
        .route("/api/status", get(status))
        .route("/api/snapshot", get(snapshot))
        .route("/api/news", get(news))
        .route("/api/conflict/news", get(conflict_news))
        .route("/api/geopolitics/events", get(geopolitics))
        .route("/api/aviation/flights", get(flights))
        .route("/api/aviation/military", get(military))
        .route("/api/maritime/vessels", get(vessels))
        .route("/api/seismology/earthquakes", get(quakes))
        .route("/api/climate/events", get(climate))
        .route("/api/wildfire/points", get(wildfire))
        .route("/api/cyber/vulnerabilities", get(kev))
        .route("/api/cyber/advisories", get(advisories))
        .route("/api/markets/tape", get(tape))
        .route("/api/space/weather", get(space))
        .route("/api/stream", get(stream))
        .layer(TimeoutLayer::with_status_code(
            axum::http::StatusCode::REQUEST_TIMEOUT,
            std::time::Duration::from_secs(60),
        ))
        .layer(cors)
        .with_state(state)
}

fn build_cors(cfg: &Config) -> CorsLayer {
    if cfg.cors_origins.iter().any(|o| o == "*") {
        return CorsLayer::new()
            .allow_origin(Any)
            .allow_methods(Any)
            .allow_headers(Any);
    }
    use axum::http::HeaderValue;
    let origins: Vec<HeaderValue> = cfg
        .cors_origins
        .iter()
        .filter_map(|o| o.parse::<HeaderValue>().ok())
        .collect();
    CorsLayer::new()
        .allow_origin(origins)
        .allow_methods(Any)
        .allow_headers(Any)
}

// ---------- simple endpoints ----------

async fn health() -> impl IntoResponse {
    Json(serde_json::json!({ "ok": true }))
}

async fn status(State(state): State<AppState>) -> impl IntoResponse {
    Json(serde_json::json!({
        "started_at": state.started_at,
        "sources": state.engine.statuses(),
    }))
}

async fn snapshot(State(state): State<AppState>) -> impl IntoResponse {
    let agg = state.engine.aggregate(SNAPSHOT_CAPS);
    let mut out: serde_json::Map<String, serde_json::Value> = serde_json::Map::new();
    for (cat, events) in agg {
        out.insert(cat.to_string(), serde_json::to_value(events).unwrap());
    }
    Json(serde_json::Value::Object(out))
}

// ---------- query params ----------

#[derive(Debug, Deserialize)]
struct ListQuery {
    #[serde(default = "default_limit")]
    limit: usize,
    #[serde(default)]
    q: Option<String>,
}

fn default_limit() -> usize {
    100
}

#[derive(Debug, Deserialize)]
struct GeopoliticsQuery {
    #[serde(default = "default_limit")]
    limit: usize,
    #[serde(default)]
    root: Option<String>,
}

#[derive(Debug, Deserialize)]
struct FlightsQuery {
    #[serde(default = "default_flights_limit")]
    limit: usize,
    /// "1" for military-only, "0" for all.
    #[serde(default)]
    mil: Option<String>,
}

fn default_flights_limit() -> usize {
    300
}

#[derive(Debug, Deserialize)]
struct QuakeQuery {
    #[serde(default = "default_mag")]
    min_magnitude: f64,
}

fn default_mag() -> f64 {
    0.0
}

// ---------- category endpoints ----------

async fn news(
    State(state): State<AppState>,
    Query(q): Query<ListQuery>,
) -> impl IntoResponse {
    let mut events = state.engine.events("news");
    if let Some(text) = q.q.filter(|t| !t.trim().is_empty()) {
        let needle = text.to_lowercase();
        events.retain(|e| e.title.to_lowercase().contains(&needle));
    }
    events.truncate(q.limit);
    Json(events)
}

async fn conflict_news(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("gdelt_news");
    events.truncate(40);
    Json(events)
}

async fn geopolitics(
    State(state): State<AppState>,
    Query(q): Query<GeopoliticsQuery>,
) -> impl IntoResponse {
    let mut events = state.engine.events("gdelt_events");
    if let Some(root) = q.root.filter(|r| !r.is_empty()) {
        events.retain(|e| {
            e.extra
                .get("event_root_code")
                .and_then(|c| c.as_str())
                .is_some_and(|c| c == root)
        });
    }
    events.truncate(q.limit);
    Json(events)
}

async fn flights(
    State(state): State<AppState>,
    Query(q): Query<FlightsQuery>,
) -> impl IntoResponse {
    // Merge both aviation sources, deduped by ICAO24.
    let mut by_icao: HashMap<String, GeoEvent> = HashMap::new();
    for src in ["aviation", "aviation_opensky"] {
        for ev in state.engine.events(src) {
            let icao = ev
                .extra
                .get("icao24")
                .and_then(|v| v.as_str())
                .unwrap_or(&ev.id)
                .to_string();
            by_icao.entry(icao).or_insert(ev);
        }
    }
    let mil_only = q.mil.as_deref().is_some_and(|m| m == "1" || m.eq_ignore_ascii_case("true"));
    let mut events: Vec<GeoEvent> = by_icao
        .into_values()
        .filter(|e| !mil_only || e.extra.get("military").and_then(|m| m.as_bool()) == Some(true))
        .collect();
    events.truncate(q.limit);
    Json(events)
}

async fn military(State(state): State<AppState>) -> impl IntoResponse {
    let mut events: Vec<GeoEvent> = Vec::new();
    for src in ["aviation", "aviation_opensky"] {
        for ev in state.engine.events(src) {
            if ev.extra.get("military").and_then(|m| m.as_bool()) == Some(true) {
                events.push(ev);
            }
        }
    }
    Json(events)
}

async fn vessels(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("maritime");
    events.truncate(500);
    Json(events)
}

async fn quakes(
    State(state): State<AppState>,
    Query(q): Query<QuakeQuery>,
) -> impl IntoResponse {
    let events: Vec<GeoEvent> = state
        .engine
        .events("seismology")
        .into_iter()
        .filter(|e| e.severity.unwrap_or(0.0) >= q.min_magnitude)
        .collect();
    Json(events)
}

async fn climate(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("natural");
    events.truncate(150);
    Json(events)
}

async fn wildfire(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("wildfire");
    events.truncate(2000);
    Json(events)
}

async fn kev(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("cyber_kev");
    events.truncate(50);
    Json(events)
}

async fn advisories(State(state): State<AppState>) -> impl IntoResponse {
    let mut events = state.engine.events("cyber_advisories");
    events.truncate(50);
    Json(events)
}

async fn tape(State(state): State<AppState>) -> impl IntoResponse {
    Json(state.engine.events("markets"))
}

async fn space(State(state): State<AppState>) -> impl IntoResponse {
    Json(state.engine.events("space"))
}

// ---------- SSE stream ----------

type UpdateStream =
    futures::stream::BoxStream<'static, Result<Event, std::convert::Infallible>>;

async fn stream(
    State(state): State<AppState>,
) -> Sse<axum::response::sse::KeepAliveStream<UpdateStream>> {
    let rx = state.engine.subscribe();
    let hello = Event::default()
        .event("hello")
        .data(
            serde_json::to_string(&serde_json::json!({
                "started_at": state.started_at,
                "sources": state.engine.statuses(),
            }))
            .unwrap_or_default(),
        );

    let updates = tokio_stream::wrappers::BroadcastStream::new(rx).filter_map(|res| {
        match res {
            Ok(update) => Some(Ok(Event::default().event("update").data(
                serde_json::to_string(&update).unwrap_or_default(),
            ))),
            Err(_) => None,
        }
    });

    let combined = tokio_stream::iter(std::iter::once(Ok(hello))).chain(updates);
    let combined = futures::stream::StreamExt::boxed(combined);
    Sse::new(combined).keep_alive(axum::response::sse::KeepAlive::new())
}
