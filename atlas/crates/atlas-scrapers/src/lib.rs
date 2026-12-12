//! Atlas scraper engine and data sources.
//!
//! Each source is a pure-ish function of a [`SourceCtx`] returning a batch of
//! [`GeoEvent`]s. The [`engine::Engine`] schedules sources, keeps in-memory
//! snapshots, persists to SQLite and broadcasts updates.

pub mod engine;
pub mod store;

pub mod sources;

pub use engine::{Engine, SourceCtx, SourceDef, SourceOutput, StartedSource};
pub use store::Store;
