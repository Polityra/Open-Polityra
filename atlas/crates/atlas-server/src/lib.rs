//! Atlas HTTP API server.

pub mod api;
pub mod state;

pub use state::{AppState, StartedServer, run, start};
