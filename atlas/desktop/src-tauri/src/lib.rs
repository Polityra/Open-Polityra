//! Atlas desktop app: hosts the Atlas backend in-process and opens a webview.

use atlas_core::config::Config;
use tauri::Manager;

pub fn run() {
    init_tracing();

    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = boot(handle).await {
                    tracing::error!("backend failed to start: {e:#}");
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Atlas desktop");
}

/// Start the scraper engine + HTTP API with desktop-appropriate defaults.
async fn boot(app: tauri::AppHandle) -> anyhow::Result<()> {
    let mut cfg = Config::load()?;

    // Persist data inside the app's data dir unless the user overrode it.
    if std::env::var("ATLAS_DATA_DIR").is_err() {
        if let Ok(dir) = app.path().app_data_dir() {
            cfg.data_dir = dir.join("data");
        }
    }
    // Keep the port stable so the CSP and frontend agree.
    if std::env::var("ATLAS_PORT").is_err() {
        cfg.port = 8790;
    }
    if let Some(static_dir) = cfg.static_dir.clone() {
        tracing::info!(?static_dir, "static dir configured");
    }

    let state = atlas_server::state::build_state(&cfg)?;
    let engine = state.engine.clone();
    engine.start_all();

    let port = cfg.port;
    let router = atlas_server::api::router(state);
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port)).await?;
    tokio::spawn(async move {
        if let Err(e) = axum::serve(listener, router).await {
            tracing::error!("backend http server error: {e:#}");
        }
    });

    tracing::info!(port, "atlas backend listening");
    Ok(())
}

fn init_tracing() {
    use tracing_subscriber::{EnvFilter, fmt};
    let filter =
        EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    fmt().with_env_filter(filter).with_target(false).init();
}
