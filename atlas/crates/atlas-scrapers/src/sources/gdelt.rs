//! GDELT DOC API — conflict/military news article search.
//!
//! Docs: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
//! Rate limit etiquette: ~1 request / 5 seconds; we poll every 10 min.

use anyhow::Result;
use atlas_core::types::{Category, GeoEvent, SourceState};
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "gdelt_news",
        category: Category::ConflictNews,
        interval_secs: 600,
        merge: Merge::Replace,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const MAX_RECORDS: u32 = 75;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    let query = ctx
        .cfg
        .gdelt_query
        .clone()
        .unwrap_or_else(|| "sourcelang:english conflict OR military".into());
    let url = format!(
        "https://api.gdeltproject.org/api/v2/doc/doc?query={}&mode=artlist&format=json&maxrecords={MAX_RECORDS}&sort=datedesc&timespan=1d",
        urlencode(&query)
    );

    let body = atlas_core::http::get_text(&ctx.http, &url).await?;

    // GDELT answers 200 with a plain-text error on bad queries.
    let parsed: serde_json::Value = serde_json::from_str(&body).map_err(|_| {
        anyhow::anyhow!("gdelt returned non-JSON: {}", body.chars().take(120).collect::<String>())
    })?;

    let articles = parsed
        .get("articles")
        .and_then(|a| a.as_array())
        .cloned()
        .unwrap_or_default();

    let mut events = Vec::with_capacity(articles.len());
    for art in articles {
        let title = art
            .get("title")
            .and_then(|t| t.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        let link = art
            .get("url")
            .and_then(|t| t.as_str())
            .unwrap_or("")
            .to_string();
        if title.is_empty() || link.is_empty() {
            continue;
        }
        let ts = art
            .get("seendate")
            .and_then(|t| t.as_str())
            .and_then(parse_gdelt_ts)
            .unwrap_or_else(|| atlas_core::now_ts());
        events.push(GeoEvent {
            id: link.clone(),
            category: Category::ConflictNews,
            source: "gdelt_news".into(),
            title,
            url: Some(link),
            lat: None,
            lon: None,
            ts,
            severity: None,
            extra: json!({
                "domain": art.get("domain").and_then(|d| d.as_str()).unwrap_or(""),
                "language": art.get("language").and_then(|d| d.as_str()).unwrap_or(""),
                "sourcecountry": art.get("sourcecountry").and_then(|d| d.as_str()).unwrap_or(""),
            }),
        });
    }

    events.sort_by_key(|e| std::cmp::Reverse(e.ts));

    Ok(SourceOutput {
        note: Some(format!("{} conflict news articles", events.len())),
        events,
        state: Some(SourceState::Ok),
    })
}

/// GDELT `seendate` is `YYYYMMDDTHHMMSSZ`.
fn parse_gdelt_ts(s: &str) -> Option<i64> {
    chrono::NaiveDateTime::parse_from_str(s, "%Y%m%dT%H%M%SZ")
        .ok()
        .map(|dt| dt.and_utc().timestamp())
}

fn urlencode(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b' ' => {
                if b == b' ' {
                    out.push('+');
                } else {
                    out.push(b as char);
                }
            }
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_seendate() {
        assert!(parse_gdelt_ts("20261201T120000Z").is_some());
        assert!(parse_gdelt_ts("garbage").is_none());
    }

    #[test]
    fn encodes_query() {
        assert_eq!(urlencode("conflict OR military"), "conflict+OR+military");
    }
}
