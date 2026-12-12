//! Configuration loading and defaults.
//!
//! Precedence (later wins):
//! 1. Compiled-in defaults below
//! 2. TOML config file (`$ATLAS_CONFIG`, `./config/atlas.toml`, `./atlas.toml`)
//! 3. Environment variables (`ATLAS_BIND`, `ATLAS_PORT`, ...)

use std::collections::HashMap;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::types::Category;

/// One RSS/Atom feed in the news pool.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeedDef {
    pub id: String,
    pub name: String,
    pub url: String,
    /// Optional override; defaults to `news` when unset.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub category: Option<Category>,
}

/// One ADS-B collection hotspot.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Hotspot {
    pub name: String,
    pub lat: f64,
    pub lon: f64,
    /// Radius in nautical miles.
    pub radius_nm: u32,
}

/// User-supplied military callsign classifier rule.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MilPattern {
    /// Human-readable operator label.
    pub operator: String,
    /// Kind of platform (e.g. "transport", "patrol").
    pub kind: String,
    /// Regex matched against the callsign (case-insensitive).
    pub regex: String,
}

/// Per-source overrides keyed by source id.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct SourceOverride {
    #[serde(default = "default_true")]
    pub enabled: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub interval_secs: Option<u64>,
}

fn default_true() -> bool {
    true
}

fn default_bind() -> String {
    "127.0.0.1".into()
}

fn default_port() -> u16 {
    8790
}

fn default_data_dir() -> PathBuf {
    PathBuf::from("./data")
}

fn default_cors() -> Vec<String> {
    vec!["*".into()]
}

fn default_bbox() -> [[f64; 2]; 2] {
    [[-60.0, -180.0], [70.0, 180.0]]
}

fn default_ua() -> String {
    crate::http::DEFAULT_UA.into()
}

/// Full application configuration.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Config {
    #[serde(default = "default_bind")]
    pub bind: String,
    #[serde(default = "default_port")]
    pub port: u16,
    #[serde(default = "default_data_dir")]
    pub data_dir: PathBuf,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub static_dir: Option<PathBuf>,
    #[serde(default = "default_cors")]
    pub cors_origins: Vec<String>,
    #[serde(default)]
    pub sources: HashMap<String, SourceOverride>,
    #[serde(default)]
    pub feeds: Vec<FeedDef>,
    #[serde(default)]
    pub aviation_hotspots: Vec<Hotspot>,
    #[serde(default)]
    pub market_symbols: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gdelt_query: Option<String>,
    /// GDELT event root codes to keep (CAMEO root taxonomy).
    #[serde(default)]
    pub gdelt_keep_roots: Vec<String>,
    /// Maritime bounding box: [[lat_min, lon_min], [lat_max, lon_max]].
    #[serde(default = "default_bbox")]
    pub maritime_bbox: [[f64; 2]; 2],
    #[serde(default)]
    pub military_patterns: Vec<MilPattern>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub aisstream_api_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub firms_map_key: Option<String>,
    #[serde(default = "default_ua")]
    pub user_agent: String,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            bind: "127.0.0.1".into(),
            port: 8790,
            data_dir: PathBuf::from("./data"),
            static_dir: None,
            cors_origins: vec!["*".into()],
            sources: HashMap::new(),
            feeds: default_feeds(),
            aviation_hotspots: default_hotspots(),
            market_symbols: default_symbols(),
            gdelt_query: Some("sourcelang:english conflict OR military".into()),
            gdelt_keep_roots: vec![
                "14".into(),
                "17".into(),
                "18".into(),
                "19".into(),
                "20".into(),
            ],
            maritime_bbox: [[-60.0, -180.0], [70.0, 180.0]],
            military_patterns: Vec::new(),
            aisstream_api_key: None,
            firms_map_key: None,
            user_agent: crate::http::DEFAULT_UA.into(),
        }
    }
}

fn default_feeds() -> Vec<FeedDef> {
    let mk = |id: &str, name: &str, url: &str| FeedDef {
        id: id.into(),
        name: name.into(),
        url: url.into(),
        category: None,
    };
    vec![
        mk("bbc-world", "BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml"),
        mk("aljazeera", "Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"),
        mk("france24", "France24", "https://www.france24.com/en/rss"),
        mk("dw-world", "DW World", "https://rss.dw.com/xml/rss-en-world"),
        mk("tass", "TASS", "https://tass.com/rss/v2.xml"),
        mk("rfi-en", "RFI English", "https://en.rfi.fr/rss"),
        mk("middleeasteye", "Middle East Eye", "https://www.middleeasteye.net/rss"),
        mk("al-monitor", "Al-Monitor", "https://www.al-monitor.com/rss"),
        mk("foreign-policy", "Foreign Policy", "https://foreignpolicy.com/feed/"),
        mk("breaking-defense", "Breaking Defense", "https://breakingdefense.com/feed/"),
        mk("defense-one", "Defense One", "https://www.defenseone.com/rss/all/"),
        mk("war-on-the-rocks", "War on the Rocks", "https://warontherocks.com/feed/"),
        mk("the-aviationist", "The Aviationist", "https://theaviationist.com/feed/"),
        mk("simple-flying", "Simple Flying", "https://simpleflying.com/feed/"),
    ]
}

fn default_hotspots() -> Vec<Hotspot> {
    let mk = |name: &str, lat: f64, lon: f64, radius_nm: u32| Hotspot {
        name: name.into(),
        lat,
        lon,
        radius_nm,
    };
    vec![
        mk("Eastern Mediterranean", 34.0, 33.0, 400),
        mk("Black Sea", 43.5, 33.5, 350),
        mk("Baltic Sea", 57.5, 19.5, 300),
        mk("Eastern Europe", 49.8, 25.5, 400),
        mk("South China Sea", 12.5, 113.0, 500),
        mk("Persian Gulf", 26.3, 51.5, 350),
        mk("East China Sea / Korea", 33.5, 127.5, 400),
        mk("Barents Sea", 70.0, 40.0, 500),
    ]
}

fn default_symbols() -> Vec<String> {
    vec![
        "^GSPC".into(),
        "^IXIC".into(),
        "^DJI".into(),
        "^N225".into(),
        "^HSI".into(),
        "^FTSE".into(),
        "^DAX".into(),
        "CL=F".into(),
        "BZ=F".into(),
        "GC=F".into(),
        "SI=F".into(),
        "HG=F".into(),
        "EURUSD=X".into(),
        "USDJPY=X".into(),
        "BTC-USD".into(),
        "ETH-USD".into(),
    ]
}

impl Config {
    /// Load configuration with the precedence described in the module docs.
    pub fn load() -> anyhow::Result<Self> {
        let mut cfg = Config::default();

        if let Some(path) = config_file_path() {
            let text = std::fs::read_to_string(&path)?;
            let parsed: Config = toml::from_str(&text)
                .map_err(|e| anyhow::anyhow!("invalid config file {}: {e}", path.display()))?;
            cfg = parsed;
            tracing::info!(path = %path.display(), "loaded config file");
        }

        cfg.apply_env();
        Ok(cfg)
    }

    fn apply_env(&mut self) {
        if let Ok(v) = std::env::var("ATLAS_BIND") {
            if !v.trim().is_empty() {
                self.bind = v.trim().into();
            }
        }
        if let Ok(v) = std::env::var("ATLAS_PORT") {
            if let Ok(port) = v.trim().parse::<u16>() {
                self.port = port;
            }
        }
        if let Ok(v) = std::env::var("ATLAS_DATA_DIR") {
            if !v.trim().is_empty() {
                self.data_dir = PathBuf::from(v.trim());
            }
        }
        if let Ok(v) = std::env::var("ATLAS_STATIC_DIR") {
            if !v.trim().is_empty() {
                self.static_dir = Some(PathBuf::from(v.trim()));
            }
        }
        if let Ok(v) = std::env::var("ATLAS_CORS") {
            let list: Vec<String> = v
                .split(',')
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect();
            if !list.is_empty() {
                self.cors_origins = list;
            }
        }
        if let Ok(v) = std::env::var("ATLAS_AISSTREAM_API_KEY") {
            if !v.trim().is_empty() {
                self.aisstream_api_key = Some(v.trim().into());
            }
        }
        if let Ok(v) = std::env::var("ATLAS_FIRMS_MAP_KEY") {
            if !v.trim().is_empty() {
                self.firms_map_key = Some(v.trim().into());
            }
        }
        if let Ok(v) = std::env::var("ATLAS_GDELT_QUERY") {
            if !v.trim().is_empty() {
                self.gdelt_query = Some(v.trim().into());
            }
        }
        if let Ok(v) = std::env::var("ATLAS_USER_AGENT") {
            if !v.trim().is_empty() {
                self.user_agent = v.trim().into();
            }
        }
    }

    /// Source override lookup.
    pub fn override_for(&self, id: &str) -> Option<&SourceOverride> {
        self.sources.get(id)
    }

    pub fn enabled(&self, id: &str) -> bool {
        self.sources
            .get(id)
            .map(|o| o.enabled)
            .unwrap_or(true)
    }

    pub fn interval(&self, id: &str, default_secs: u64) -> u64 {
        self.sources
            .get(id)
            .and_then(|o| o.interval_secs)
            .unwrap_or(default_secs)
    }
}

fn config_file_path() -> Option<PathBuf> {
    if let Ok(v) = std::env::var("ATLAS_CONFIG") {
        if !v.trim().is_empty() {
            return Some(PathBuf::from(v.trim()));
        }
    }
    for candidate in ["config/atlas.toml", "./config/atlas.toml", "./atlas.toml"] {
        let p = Path::new(candidate);
        if p.is_file() {
            return Some(p.to_path_buf());
        }
    }
    None
}
