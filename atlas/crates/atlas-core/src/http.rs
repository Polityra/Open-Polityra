//! Shared HTTP client helpers.

use std::time::Duration;

/// Default user agent for our own scrapers. Be a good citizen: identify
/// yourself and respect upstream rate limits.
pub const DEFAULT_UA: &str =
    "atlas/0.1 (+https://github.com/atlas-monitor/atlas; open-source-intel-scraper)";

/// UA used when a source requires a browser-like agent (e.g. Yahoo Finance).
pub const BROWSER_UA: &str = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 atlas/0.1";

/// General-purpose client: honest UA, gzip, 30s timeout, HTTP/2.
pub fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(DEFAULT_UA)
        .timeout(Duration::from_secs(30))
        .build()
        .expect("failed to build reqwest client")
}

/// Browser-UA client for sources that gate non-browser agents.
pub fn browser_client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(BROWSER_UA)
        .timeout(Duration::from_secs(20))
        .build()
        .expect("failed to build reqwest client")
}

/// Fetch a URL as text with a shared client.
pub async fn get_text(client: &reqwest::Client, url: &str) -> anyhow::Result<String> {
    let resp = client.get(url).send().await?;
    let status = resp.status();
    if !status.is_success() {
        anyhow::bail!("{url} responded with {status}");
    }
    Ok(resp.text().await?)
}

/// Fetch a URL and parse the body as JSON.
pub async fn get_json(client: &reqwest::Client, url: &str) -> anyhow::Result<serde_json::Value> {
    let resp = client.get(url).send().await?;
    let status = resp.status();
    if !status.is_success() {
        anyhow::bail!("{url} responded with {status}");
    }
    Ok(resp.json().await?)
}
