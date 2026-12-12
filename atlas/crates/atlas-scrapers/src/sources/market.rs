//! Market tape: indices, commodities, FX and crypto via Yahoo Finance's
//! public chart endpoint (browser UA required).

use std::time::Duration;

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "markets",
        category: Category::Markets,
        interval_secs: 120,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let symbols = ctx.cfg.market_symbols.clone();
    let mut events = Vec::new();
    let mut failures = 0usize;

    for sym in &symbols {
        let url = format!(
            "https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range=1d&interval=1d"
        );
        match fetch_quote(&ctx.http, &url, sym).await {
            Ok(Some(ev)) => events.push(ev),
            Ok(None) => {}
            Err(e) => {
                failures += 1;
                tracing::debug!(symbol = %sym, "quote failed: {e:#}");
            }
        }
        // Yahoo throttles aggressively; stay well under the limit.
        tokio::time::sleep(Duration::from_millis(400)).await;
    }

    if events.is_empty() {
        anyhow::bail!("all market quotes failed ({failures}/{})", symbols.len());
    }

    Ok(SourceOutput {
        note: Some(format!("{} symbols ({} failed)", events.len(), failures)),
        events,
        state: Some(SourceState::Ok),
    })
}

async fn fetch_quote(
    http: &reqwest::Client,
    url: &str,
    sym: &str,
) -> Result<Option<GeoEvent>> {
    let resp = http.get(url).send().await?;
    if resp.status().as_u16() == 429 {
        anyhow::bail!("rate limited (429)");
    }
    if !resp.status().is_success() {
        anyhow::bail!("HTTP {}", resp.status());
    }
    let v: serde_json::Value = resp.json().await?;
    let meta = v
        .pointer("/chart/result/0/meta")
        .cloned()
        .unwrap_or(serde_json::Value::Null);
    let price = meta.get("regularMarketPrice").and_then(|p| p.as_f64());
    let Some(price) = price else {
        anyhow::bail!("no price in response");
    };
    let prev = meta
        .get("chartPreviousClose")
        .or_else(|| meta.get("previousClose"))
        .and_then(|p| p.as_f64());
    let change_pct = match prev {
        Some(p) if p != 0.0 => Some((price - p) / p * 100.0),
        _ => None,
    };
    let ts = meta
        .get("regularMarketTime")
        .and_then(|t| t.as_i64())
        .unwrap_or_else(|| atlas_core::now_ts());

    Ok(Some(GeoEvent {
        id: format!("ymkt/{sym}"),
        category: Category::Markets,
        source: "markets".into(),
        title: sym.to_string(),
        url: None,
        lat: None,
        lon: None,
        ts,
        severity: change_pct,
        extra: json!({
            "symbol": meta.get("symbol").and_then(|s| s.as_str()).unwrap_or(sym),
            "price": price,
            "previous_close": prev,
            "change_pct": change_pct,
            "currency": meta.get("currency").and_then(|s| s.as_str()),
            "exchange": meta.get("fullExchangeName").and_then(|s| s.as_str()),
        }),
    }))
}
