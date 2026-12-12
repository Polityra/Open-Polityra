//! atlasd — standalone Atlas daemon.

use std::path::PathBuf;

use clap::Parser;

#[derive(Parser, Debug)]
#[command(name = "atlasd", about = "Atlas intel scraper daemon")]
struct Args {
    /// Interface to bind (default 127.0.0.1).
    #[arg(long)]
    bind: Option<String>,
    /// Port to listen on (default 8790).
    #[arg(long)]
    port: Option<u16>,
    /// Data directory for SQLite (default ./data).
    #[arg(long)]
    data_dir: Option<PathBuf>,
    /// Directory of static files to serve (optional).
    #[arg(long)]
    static_dir: Option<PathBuf>,
    /// Path to a TOML config file.
    #[arg(short, long)]
    config: Option<PathBuf>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let _ = dotenvy::dotenv();
    init_tracing();

    let args = Args::parse();
    if let Some(path) = args.config {
        std::env::set_var("ATLAS_CONFIG", path);
    }

    let mut cfg = atlas_core::config::Config::load()?;
    if let Some(bind) = args.bind {
        cfg.bind = bind;
    }
    if let Some(port) = args.port {
        cfg.port = port;
    }
    if let Some(dir) = args.data_dir {
        cfg.data_dir = dir;
    }
    if let Some(dir) = args.static_dir {
        cfg.static_dir = Some(dir);
    }

    atlas_server::run(cfg).await
}

fn init_tracing() {
    use tracing_subscriber::{EnvFilter, fmt};
    let filter =
        EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    fmt().with_env_filter(filter).with_target(false).init();
}
