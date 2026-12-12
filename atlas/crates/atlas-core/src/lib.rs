//! Atlas core: shared types, configuration and HTTP helpers.

pub mod config;
pub mod http;
pub mod types;

pub use types::{Category, GeoEvent, SourceState, SourceStatus, now_ts};
