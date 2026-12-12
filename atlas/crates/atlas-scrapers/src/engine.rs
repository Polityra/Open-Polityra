//! Scraper engine: scheduling, snapshotting, persistence, live updates.

use std::collections::HashMap;
use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::time::Duration;

use anyhow::Context;
use atlas_core::config::Config;
use atlas_core::types::{Category, GeoEvent, SourceState, SourceStatus};
use dashmap::DashMap;
use serde::Serialize;
use tokio::sync::broadcast;

use crate::store::Store;

/// How a source's results combine into the stored snapshot.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Merge {
    /// New results fully replace the old snapshot.
    Replace,
    /// New results are appended to the old snapshot (capped).
    Append,
}

/// Everything a source needs to do its job.
#[derive(Clone)]
pub struct SourceCtx {
    pub http: reqwest::Client,
    pub cfg: Arc<Config>,
    /// Cross-cycle scratch space (e.g. last-seen file hashes).
    pub scratch: DashMap<String, serde_json::Value>,
}

/// Result of one source run.
pub struct SourceOutput {
    pub events: Vec<GeoEvent>,
    /// Free-form note for humans (e.g. "N aircraft across M hotspots").
    pub note: Option<String>,
    /// Optional override of the health state (e.g. NotConfigured).
    pub state: Option<SourceState>,
}

/// Static definition of a source.
pub struct SourceDef {
    pub id: &'static str,
    pub category: Category,
    pub interval_secs: u64,
    pub merge: Merge,
    pub run: fn(SourceCtx) -> Pin<Box<dyn Future<Output = anyhow::Result<SourceOutput>> + Send>>,
}

/// Live snapshot held by the engine.
pub struct Snapshot {
    pub status: SourceStatus,
    pub events: Arc<Vec<GeoEvent>>,
    pub note: Option<String>,
}

/// Live update broadcast to SSE subscribers.
#[derive(Debug, Clone, Serialize)]
pub struct Update {
    pub source: String,
    pub category: Category,
    pub count: usize,
    pub at: i64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
}

/// Handle to a started source task.
pub struct StartedSource {
    pub id: &'static str,
}

pub struct Engine {
    defs: Vec<SourceDef>,
    cfg: Arc<Config>,
    http: reqwest::Client,
    browser_http: reqwest::Client,
    scratch: DashMap<String, serde_json::Value>,
    snapshots: DashMap<String, Snapshot>,
    tx: broadcast::Sender<Update>,
    store: Store,
}

impl Engine {
    pub fn new(cfg: Arc<Config>, defs: Vec<SourceDef>, store: Store) -> anyhow::Result<Self> {
        let http = reqwest::Client::builder()
            .user_agent(cfg.user_agent.clone())
            .timeout(Duration::from_secs(30))
            .build()
            .context("build http client")?;
        let browser_http = atlas_core::http::browser_client();
        let (tx, _) = broadcast::channel(256);
        let engine = Self {
            defs,
            cfg,
            http,
            browser_http,
            scratch: DashMap::new(),
            snapshots: DashMap::new(),
            tx,
            store,
        };
        for def in &engine.defs {
            let status = SourceStatus {
                id: def.id.to_string(),
                category: def.category,
                state: SourceState::Disabled,
                interval_secs: engine
                    .cfg
                    .interval(def.id, def.interval_secs),
                item_count: 0,
                last_run: None,
                last_success: None,
                last_error: None,
            };
            engine.snapshots.insert(
                def.id.to_string(),
                Snapshot {
                    status,
                    events: Arc::new(Vec::new()),
                    note: None,
                },
            );
        }
        Ok(engine)
    }

    /// Subscribe to live source updates.
    pub fn subscribe(&self) -> broadcast::Receiver<Update> {
        self.tx.subscribe()
    }

    /// All source statuses, sorted by id.
    pub fn statuses(&self) -> Vec<SourceStatus> {
        let mut out: Vec<SourceStatus> =
            self.snapshots.iter().map(|e| e.status.clone()).collect();
        out.sort_by(|a, b| a.id.cmp(&b.id));
        out
    }

    /// Current events for one source (empty when unknown).
    pub fn events(&self, id: &str) -> Vec<GeoEvent> {
        self.snapshots
            .get(id)
            .map(|s| s.events.as_ref().clone())
            .unwrap_or_default()
    }

    pub fn note(&self, id: &str) -> Option<String> {
        self.snapshots.get(id).and_then(|s| s.note.clone())
    }

    /// Aggregate events across categories with per-category caps.
    pub fn aggregate(&self, caps: &[(&Category, usize)]) -> HashMap<Category, Vec<GeoEvent>> {
        let mut out: HashMap<Category, Vec<GeoEvent>> = HashMap::new();
        for snap in self.snapshots.iter() {
            let cat = snap.status.category;
            let cap = caps
                .iter()
                .find(|(c, _)| **c == cat)
                .map(|(_, n)| *n)
                .unwrap_or(100);
            let events = snap.events.as_ref();
            let mut slice: Vec<GeoEvent> = if events.len() > cap {
                let mut sorted = events.clone();
                sorted.sort_by_key(|e| std::cmp::Reverse(e.ts));
                sorted.truncate(cap);
                sorted
            } else {
                events.clone()
            };
            out.entry(cat).or_default().append(&mut slice);
        }
        for v in out.values_mut() {
            v.sort_by_key(|e| std::cmp::Reverse(e.ts));
        }
        out
    }

    /// Spawn all enabled sources with a startup stagger.
    pub fn start_all(self: Arc<Self>) -> Vec<StartedSource> {
        let mut started = Vec::new();
        for (idx, def) in self.defs.iter().enumerate() {
            if !self.cfg.enabled(def.id) {
                tracing::info!(source = def.id, "source disabled by config");
                continue;
            }
            let engine = self.clone();
            let def = SourceDefRef {
                id: def.id,
                category: def.category,
                interval_secs: self.cfg.interval(def.id, def.interval_secs),
                merge: def.merge,
                run: def.run,
            };
            let stagger = Duration::from_millis(1500 * idx as u64);
            let id = def.id;
            tokio::spawn(async move {
                tokio::time::sleep(stagger).await;
                engine.run_loop(def).await;
            });
            started.push(StartedSource { id });
        }
        started
    }

    async fn run_loop(self: Arc<Self>, def: SourceDefRef) {
        let mut interval = tokio::time::interval(Duration::from_secs(def.interval_secs));
        interval.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Delay);
        loop {
            interval.tick().await;
            // +/- 20% jitter so we don't hammer sources in lockstep.
            let jitter = (rand_f64() * 0.4 - 0.2) * def.interval_secs as f64;
            if jitter > 0.0 {
                tokio::time::sleep(Duration::from_secs_f64(jitter)).await;
            }
            self.run_once(&def).await;
        }
    }

    async fn run_once(self: &Arc<Self>, def: &SourceDefRef) {
        let started = atlas_core::now_ts();
        let ctx = SourceCtx {
            http: if def.id == "markets" {
                self.browser_http.clone()
            } else {
                self.http.clone()
            },
            cfg: self.cfg.clone(),
            scratch: self.scratch.clone(),
        };

        let result: anyhow::Result<SourceOutput> = async {
            let out = (def.run)(ctx).await?;
            Ok(out)
        }
        .await;

        match result {
            Ok(out) => {
                let state = out.state.unwrap_or(SourceState::Ok);
                let prev = self
                    .snapshots
                    .get(def.id)
                    .map(|s| s.events.clone())
                    .unwrap_or_default();

                let events: Arc<Vec<GeoEvent>> = match (def.merge, out.events.is_empty()) {
                    // Append merge with an empty batch: keep the previous snapshot.
                    (Merge::Append, true) => prev.clone(),
                    (Merge::Append, false) => {
                        Arc::new(append_dedup(&prev, out.events, crate::store::APPEND_CAP))
                    }
                    (Merge::Replace, _) => Arc::new(out.events.clone()),
                };

                let mut status = SourceStatus {
                    id: def.id.to_string(),
                    category: def.category,
                    state,
                    interval_secs: def.interval_secs,
                    item_count: events.len(),
                    last_run: Some(started),
                    last_success: Some(atlas_core::now_ts()),
                    last_error: None,
                };
                if state != SourceState::Ok {
                    status.last_error = out.note.clone();
                }
                let snapshot = Snapshot {
                    status: status.clone(),
                    events: events.clone(),
                    note: out.note.clone(),
                };
                self.snapshots.insert(def.id.to_string(), snapshot);

                if !events.is_empty() || state != SourceState::Ok {
                    let _ = self.tx.send(Update {
                        source: def.id.to_string(),
                        category: def.category,
                        count: events.len(),
                        at: atlas_core::now_ts(),
                        note: out.note.clone(),
                    });
                }
                // Persist asynchronously so slow disks never stall the loop.
                let store = self.store.clone();
                let events_for_store = events.clone();
                let status_for_store = status.clone();
                let merge = def.merge;
                tokio::task::spawn_blocking(move || {
                    if let Err(e) = store.persist(&status_for_store, merge, &events_for_store) {
                        tracing::warn!(source = %status_for_store.id, "store write failed: {e:#}");
                    }
                });

                tracing::debug!(
                    source = def.id,
                    count = events.len(),
                    "source run complete"
                );
            }
            Err(e) => {
                let err_msg = format!("{e:#}");
                tracing::warn!(source = def.id, "source run failed: {e:#}");
                if let Some(mut snap) = self.snapshots.get_mut(def.id) {
                    snap.status.state = SourceState::Error;
                    snap.status.last_run = Some(started);
                    snap.status.last_error = Some(err_msg.clone());
                    let _ = self.tx.send(Update {
                        source: def.id.to_string(),
                        category: def.category,
                        count: snap.events.len(),
                        at: atlas_core::now_ts(),
                        note: Some(err_msg),
                    });
                    let store = self.store.clone();
                    let status = snap.status.clone();
                    tokio::task::spawn_blocking(move || {
                        if let Err(e) = store.save_status(&status) {
                            tracing::warn!("store status write failed: {e:#}");
                        }
                    });
                }
            }
        }
    }
}

/// Owned copy of a source definition for the run loop.
struct SourceDefRef {
    id: &'static str,
    category: Category,
    interval_secs: u64,
    merge: Merge,
    run: fn(SourceCtx) -> Pin<Box<dyn Future<Output = anyhow::Result<SourceOutput>> + Send>>,
}

fn rand_f64() -> f64 {
    use std::time::{SystemTime, UNIX_EPOCH};
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.subsec_nanos())
        .unwrap_or(0);
    (nanos as f64) / (u32::MAX as f64)
}

/// Merge a fresh batch into a previous snapshot (newest first, deduped by id, capped).
fn append_dedup(prev: &[GeoEvent], fresh: Vec<GeoEvent>, cap: usize) -> Vec<GeoEvent> {
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut out: Vec<GeoEvent> = Vec::with_capacity(fresh.len() + prev.len());
    for ev in fresh.into_iter().chain(prev.iter().cloned()) {
        if seen.insert(ev.id.clone()) {
            out.push(ev);
        }
        if out.len() >= cap {
            break;
        }
    }
    out.sort_by_key(|e| std::cmp::Reverse(e.ts));
    out
}
