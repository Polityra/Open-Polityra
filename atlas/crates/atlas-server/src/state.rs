//! Server bootstrap: bind, spawn the engine, start axum.

use std::net::SocketAddr;
use std::sync::Arc;

use anyhow::Result;
use atlas_core::config::Config;
use atlas_scrapers::engine::Engine;
use atlas_scrapers::store::Store;
use tokio::sync::oneshot;

use crate::api;

/// Shared state for all handlers.
#[derive(Clone)]
pub struct AppState {
    pub engine: Arc<Engine>,
    pub cfg: Arc<Config>,
    pub started_at: i64,
}

/// A running server handle.
pub struct StartedServer {
    pub port: u16,
    shutdown: oneshot::Sender<()>,
}

impl StartedServer {
    /// Ask the server to shut down gracefully.
    pub async fn shutdown(self) {
        let _ = self.shutdown.send(());
    }
}

/// Build the shared state (engine + store) without starting HTTP.
pub fn build_state(cfg: &Config) -> Result<AppState> {
    let store = Store::open(&cfg.data_dir)?;
    let engine = Arc::new(Engine::new(
        Arc::new(cfg.clone()),
        atlas_scrapers::sources::all(),
        store,
    )?);
    Ok(AppState {
        engine,
        cfg: Arc::new(cfg.clone()),
        started_at: atlas_core::now_ts(),
    })
}

/// Start engine + HTTP server on a fixed port.
pub async fn start(cfg: Config) -> Result<StartedServer> {
    let addr: SocketAddr = format!("{}:{}", cfg.bind, cfg.port).parse()?;
    let listener = tokio::net::TcpListener::bind(addr).await?;
    let port = listener.local_addr()?.port();
    start_on(cfg, listener, port).await
}

/// Start on an already-bound listener (used by tests and the daemon).
pub async fn start_on(cfg: Config, listener: tokio::net::TcpListener, port: u16) -> Result<StartedServer> {
    let state = build_state(&cfg)?;
    let engine = state.engine.clone();
    engine.start_all();

    let router = api::router(state);
    let (shutdown_tx, shutdown_rx) = oneshot::channel();
    tokio::spawn(async move {
        let server = axum::serve(listener, router).with_graceful_shutdown(async {
            let _ = shutdown_rx.await;
        });
        if let Err(e) = server.await {
            tracing::warn!("server error: {e:#}");
        }
    });

    Ok(StartedServer { port, shutdown: shutdown_tx })
}

/// Load config, start everything, and run until Ctrl-C. Used by `atlasd`.
pub async fn run(cfg: Config) -> Result<()> {
    let server = start(cfg).await?;
    tracing::info!(port = server.port, "atlas server listening");
    wait_for_signal().await;
    tracing::info!("shutting down");
    server.shutdown().await;
    Ok(())
}

async fn wait_for_signal() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{SignalKind, signal};
        let mut interrupt = signal(SignalKind::interrupt()).ok();
        let mut terminate = signal(SignalKind::terminate()).ok();
        tokio::select! {
            _ = async { if let Some(s) = interrupt.as_mut() { s.recv().await; } else { futures_pending().await } } => {}
            _ = async { if let Some(s) = terminate.as_mut() { s.recv().await; } else { futures_pending().await } } => {}
        }
    }
    #[cfg(not(unix))]
    {
        let _ = tokio::signal::ctrl_c().await;
    }
}

async fn futures_pending() {
    std::future::pending::<()>().await
}
