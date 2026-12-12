//! Shared data model.
//!
//! Every scraper normalizes its findings into a [`GeoEvent`]: a lightweight,
//! location-aware record with a free-form JSON `extra` payload. Domain-heavy
//! sources (flights, vessels, quotes, ...) keep their rich fields in `extra`
//! so the engine stays generic while the API layer can shape typed responses.

use serde::{Deserialize, Serialize};

/// Data domain a scraper belongs to.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Category {
    News,
    ConflictNews,
    Geopolitics,
    Aviation,
    Maritime,
    Seismology,
    Natural,
    Wildfire,
    Cyber,
    Markets,
    Space,
}

impl Category {
    pub const ALL: [Category; 11] = [
        Category::News,
        Category::ConflictNews,
        Category::Geopolitics,
        Category::Aviation,
        Category::Maritime,
        Category::Seismology,
        Category::Natural,
        Category::Wildfire,
        Category::Cyber,
        Category::Markets,
        Category::Space,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Category::News => "news",
            Category::ConflictNews => "conflict_news",
            Category::Geopolitics => "geopolitics",
            Category::Aviation => "aviation",
            Category::Maritime => "maritime",
            Category::Seismology => "seismology",
            Category::Natural => "natural",
            Category::Wildfire => "wildfire",
            Category::Cyber => "cyber",
            Category::Markets => "markets",
            Category::Space => "space",
        }
    }
}

impl std::fmt::Display for Category {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.as_str())
    }
}

/// A normalized record produced by any scraper.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeoEvent {
    /// Stable unique id within its source (e.g. a MMSI, ICAO24, CVE id, GUID).
    pub id: String,
    pub category: Category,
    /// Source id that produced this record (e.g. `news`, `aviation`).
    pub source: String,
    pub title: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lat: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lon: Option<f64>,
    /// Unix timestamp (seconds) of the underlying observation/publication.
    pub ts: i64,
    /// Optional magnitude-like value (earthquake magnitude, goldstein scale,
    /// brightness, market change %, ...).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub severity: Option<f64>,
    /// Domain payload (flight fields, vessel fields, quote fields, ...).
    #[serde(default)]
    pub extra: serde_json::Value,
}

/// Health state of a scraper.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SourceState {
    Ok,
    Error,
    Disabled,
    NotConfigured,
}

/// Per-source health record exposed via `/api/status` and persisted in SQLite.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SourceStatus {
    pub id: String,
    pub category: Category,
    pub state: SourceState,
    pub interval_secs: u64,
    pub item_count: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_run: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_success: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub last_error: Option<String>,
}

pub fn now_ts() -> i64 {
    chrono::Utc::now().timestamp()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn category_roundtrip() {
        for cat in Category::ALL {
            let json = serde_json::to_string(&cat).unwrap();
            let back: Category = serde_json::from_str(&json).unwrap();
            assert_eq!(back, cat);
        }
    }

    #[test]
    fn geo_event_serializes_without_nones() {
        let ev = GeoEvent {
            id: "x".into(),
            category: Category::Seismology,
            source: "usgs".into(),
            title: "M2.5 test".into(),
            url: None,
            lat: Some(10.0),
            lon: None,
            ts: 0,
            severity: None,
            extra: serde_json::json!({"mag": 2.5}),
        };
        let json = serde_json::to_string(&ev).unwrap();
        assert!(!json.contains("\"url\""));
        assert!(!json.contains("\"lon\""));
        assert!(json.contains("\"lat\":10"));
    }
}
