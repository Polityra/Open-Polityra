//! World + defense + aviation news aggregation via RSS/Atom.
//!
//! Feeds are fetched concurrently; a lenient, hand-rolled quick-xml walker
//! extracts `<item>`/`<entry>` records from both RSS 2.0 and Atom.

use std::sync::Arc;

use anyhow::Result;
use atlas_core::config::FeedDef;
use atlas_core::types::{Category, GeoEvent, SourceState};
use futures::future::join_all;
use quick_xml::events::Event;
use quick_xml::Reader;
use serde_json::json;

use crate::engine::{Merge, SourceCtx, SourceDef, SourceOutput};

pub fn def() -> SourceDef {
    SourceDef {
        id: "news",
        category: Category::News,
        interval_secs: 300,
        merge: Merge::Append,
        run: |ctx| Box::pin(run(ctx)),
    }
}

const CAP: usize = 500;

async fn run(ctx: SourceCtx) -> Result<SourceOutput> {
    run_feeds(ctx, Category::News).await
}

async fn run_feeds(ctx: SourceCtx, category: Category) -> Result<SourceOutput> {
    let feeds: Vec<FeedDef> = ctx
        .cfg
        .feeds
        .iter()
        .filter(|f| match &f.category {
            None => true,
            Some(c) => *c == category,
        })
        .cloned()
        .collect();
    if feeds.is_empty() {
        return Ok(SourceOutput {
            events: Vec::new(),
            note: Some("no feeds configured".into()),
            state: Some(SourceState::Ok),
        });
    }

    let tasks: Vec<_> = feeds
        .into_iter()
        .map(|feed| {
            let http = ctx.http.clone();
            async move {
                let res: Result<Vec<GeoEvent>> = async {
                    let body = atlas_core::http::get_text(&http, &feed.url).await?;
                    Ok(parse_feed(&feed, &body, category)?)
                }
                .await;
                (feed, res)
            }
        })
        .collect();

    let results = join_all(tasks).await;
    let mut events = Vec::new();
    let mut errors = 0usize;
    let mut ok = 0usize;
    for (feed, res) in results {
        match res {
            Ok(mut evs) => {
                ok += 1;
                events.append(&mut evs);
            }
            Err(e) => {
                errors += 1;
                tracing::debug!(feed = %feed.id, "feed fetch/parse failed: {e:#}");
            }
        }
    }

    // Newest first, cap total.
    events.sort_by_key(|e| std::cmp::Reverse(e.ts));
    events.truncate(CAP);

    Ok(SourceOutput {
        note: Some(format!(
            "{ok}/{} feeds ok, {} items",
            ok + errors,
            events.len()
        )),
        events,
        state: Some(if ok == 0 && errors > 0 {
            SourceState::Error
        } else {
            SourceState::Ok
        }),
    })
}

// ---------- lenient RSS/Atom parsing ----------

/// One raw feed item before normalization.
#[derive(Default, Clone)]
pub(crate) struct RawItem {
    pub(crate) guid: Option<String>,
    pub(crate) title: Option<String>,
    pub(crate) link: Option<String>,
    pub(crate) published: Option<String>,
    pub(crate) description: Option<String>,
}

fn parse_feed(feed: &FeedDef, body: &str, category: Category) -> Result<Vec<GeoEvent>> {
    let items = parse_items(body)?;
    let mut out = Vec::with_capacity(items.len());
    for it in items {
        let title = it.title.unwrap_or_default();
        let title = title.trim().to_string();
        if title.is_empty() {
            continue;
        }
        let link = it.link.clone().unwrap_or_default().trim().to_string();
        let id = match &it.guid {
            Some(g) if !g.is_empty() => format!("{}/{}", feed.id, g),
            _ => format!("{}/{}", feed.id, link),
        };
        let ts = it
            .published
            .as_deref()
            .and_then(parse_rfc2822_or_iso)
            .unwrap_or_else(|| atlas_core::now_ts());
        let mut extra = json!({ "feed": feed.name, "feed_id": feed.id });
        if let Some(d) = it.description.filter(|d| !d.trim().is_empty()) {
            let plain = strip_html(&d);
            if plain.chars().count() > 2 {
                extra["summary"] = json!(plain.chars().take(400).collect::<String>());
            }
        }
        if !link.is_empty() {
            extra["link"] = json!(link);
        }
        out.push(GeoEvent {
            id,
            category,
            source: "news".into(),
            title,
            url: if link.is_empty() { None } else { Some(link) },
            lat: None,
            lon: None,
            ts,
            severity: None,
            extra,
        });
    }
    Ok(out)
}

/// Walk the XML once and collect `<item>` / `<entry>` children leniently.
pub(crate) fn parse_items(body: &str) -> Result<Vec<RawItem>> {
    let mut reader = Reader::from_str(body);
    reader.config_mut().trim_text(false);
    let mut items = Vec::new();
    let mut cur: Option<RawItem> = None;
    let mut tag_stack: Vec<String> = Vec::new();

    loop {
        match reader.read_event() {
            Ok(Event::Start(e)) => {
                let name = e.name().as_ref().to_ascii_lowercase();
                match name.as_str() {
                    "item" | "entry" => {
                        if cur.is_none() {
                            cur = Some(RawItem::default());
                        }
                    }
                    _ => {}
                }
                tag_stack.push(name);
            }
            Ok(Event::Empty(e)) => {
                let name = e.name().as_ref().to_ascii_lowercase();
                if let Some(item) = cur.as_mut() {
                    if name == "link" {
                        // Atom <link href="..."/> carries its URL as an attribute.
                        if let Ok(Some(attr)) = e.try_get_attribute("href") {
                            item.link = Some(attr.value.into_owned());
                            continue;
                        }
                    }
                    // Empty elements carry no content; nothing else to read.
                }
            }
            Ok(Event::Text(e)) => {
                if let Some(item) = cur.as_mut() {
                    let raw = e.into_inner();
                    apply_field(item, &tag_stack, Some(raw.into_owned()));
                }
            }
            Ok(Event::GeneralRef(e)) => {
                // Entity/character references arrive as separate events;
                // decode the common XML set and append inline.
                let name = e.into_inner().into_owned();
                if let Some(item) = cur.as_mut() {
                    if let Some(ch) = decode_ref(&name) {
                        apply_field(item, &tag_stack, Some(ch));
                    }
                }
            }
            Ok(Event::End(e)) => {
                let name = e.name().as_ref().to_ascii_lowercase();
                if name == "item" || name == "entry" {
                    if let Some(item) = cur.take() {
                        items.push(item);
                    }
                }
                tag_stack.pop();
            }
            Ok(Event::Eof) => break,
            Err(_) => break, // lenient: stop at first malformed chunk
            _ => {}
        }
    }
    Ok(items)
}

fn apply_field(item: &mut RawItem, stack: &[String], text: Option<String>) {
    let Some(parent) = stack.get(stack.len().saturating_sub(2)) else {
        return;
    };
    let Some(field) = stack.last() else {
        return;
    };
    let Some(text) = text else { return };
    let parent = parent.as_str();
    let field = field.as_str();
    // Entity references arrive as extra Text events, so accumulate text
    // for human-readable fields instead of overwriting.
    match (parent, field) {
        ("item", "guid") | ("entry", "id") => {
            if item.guid.is_none() {
                item.guid = Some(text);
            }
        }
        ("item", "title") | ("entry", "title") => append_text(&mut item.title, text),
        ("item", "link") => {
            if item.link.is_none() {
                item.link = Some(text);
            }
        }
        ("entry", "link") => {
            // keep first link; prefer rel="alternate" implicitly (good enough)
            if item.link.is_none() {
                item.link = Some(text);
            }
        }
        ("item", "pubDate") | ("item", "date") | ("entry", "published") | ("entry", "updated") => {
            if item.published.is_none() {
                item.published = Some(text);
            }
        }
        ("item", "description") | ("item", "content:encoded") | ("entry", "summary")
        | ("entry", "content") => append_text(&mut item.description, text),
        _ => {}
    }
}

fn append_text(slot: &mut Option<String>, more: String) {
    match slot {
        Some(prev) => prev.push_str(&more),
        None => *slot = Some(more),
    }
}

/// Parse RFC-2822 ("Mon, 01 Jan 2024 12:00:00 GMT") or ISO-8601 timestamps.
pub fn parse_rfc2822_or_iso(s: &str) -> Option<i64> {
    let s = s.trim();
    if let Ok(dt) = chrono::DateTime::parse_from_rfc2822(s) {
        return Some(dt.timestamp());
    }
    if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(s) {
        return Some(dt.timestamp());
    }
    None
}

fn strip_html(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut in_tag = false;
    for ch in s.chars() {
        match ch {
            '<' => in_tag = true,
            '>' => in_tag = false,
            c if !in_tag => out.push(c),
            _ => {}
        }
    }
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

#[allow(dead_code)]
type ArcFeed = Arc<FeedDef>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_rss_items() {
        let xml = r#"<?xml version="1.0"?><rss><channel>
            <item><title>Hello &amp; world</title><link>https://x/a</link>
            <guid>g1</guid><pubDate>Mon, 02 Dec 2024 10:00:00 GMT</pubDate>
            <description>&lt;p&gt;Summary here&lt;/p&gt;</description></item>
            <item><title>Second</title><link>https://x/b</link></item>
        </channel></rss>"#;
        let feed = FeedDef { id: "t".into(), name: "T".into(), url: "u".into(), category: None };
        let evs = parse_feed(&feed, xml, Category::News).unwrap();
        assert_eq!(evs.len(), 2);
        assert_eq!(evs[0].title, "Hello & world");
        assert!(evs[0].ts > 1733100000);
        assert_eq!(evs[0].extra["summary"], "Summary here");
    }

    #[test]
    fn parses_atom_entries() {
        let xml = r#"<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
            <entry><title>Atom item</title>
            <link href="https://x/c" rel="alternate"/>
            <id>urn:uuid:1</id><updated>2024-12-02T10:00:00Z</updated>
            <summary>Sum</summary></entry>
        </feed>"#;
        let feed = FeedDef { id: "t".into(), name: "T".into(), url: "u".into(), category: None };
        let evs = parse_feed(&feed, xml, Category::News).unwrap();
        assert_eq!(evs.len(), 1);
        assert_eq!(evs[0].url.as_deref(), Some("https://x/c"));
        assert_eq!(evs[0].id, "t/urn:uuid:1");
    }

    #[test]
    fn strips_html() {
        assert_eq!(strip_html("<p>Hi <b>there</b></p>"), "Hi there");
    }
}

/// Decode a general reference body (without `&` / `;`), e.g. `amp` or `#39`.
fn decode_ref(name: &str) -> Option<String> {
    match name {
        "amp" => Some("&".into()),
        "lt" => Some("<".into()),
        "gt" => Some(">".into()),
        "quot" => Some("\"".into()),
        "apos" => Some("'".into()),
        "nbsp" => Some("\u{a0}".into()),
        _ if name.starts_with('#') => {
            let cp = if let Some(hex) = name.strip_prefix("#x") {
                u32::from_str_radix(hex, 16).ok()?
            } else {
                name[1..].parse::<u32>().ok()?
            };
            char::from_u32(cp).map(|c| c.to_string())
        }
        _ => None,
    }
}
