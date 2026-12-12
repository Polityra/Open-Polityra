//! SQLite persistence for events and source status.

use std::path::Path;
use std::sync::{Arc, Mutex};

use atlas_core::types::{Category, GeoEvent, SourceStatus};
use rusqlite::{Connection, params};

use crate::engine::Merge;

/// Append snapshots keep at most this many rows per source.
pub const APPEND_CAP: usize = 2000;

pub struct Store {
    conn: Arc<Mutex<Connection>>,
}

impl Store {
    /// Open (or create) the database inside `data_dir`.
    pub fn open(data_dir: &Path) -> anyhow::Result<Self> {
        std::fs::create_dir_all(data_dir)?;
        let path = data_dir.join("atlas.db");
        let conn = Connection::open(&path)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS events (
                source   TEXT NOT NULL,
                id       TEXT NOT NULL,
                category TEXT NOT NULL,
                title    TEXT NOT NULL,
                url      TEXT,
                lat      REAL,
                lon      REAL,
                ts       INTEGER NOT NULL,
                severity REAL,
                extra    TEXT,
                PRIMARY KEY (source, id)
            );
            CREATE INDEX IF NOT EXISTS idx_events_cat_ts ON events (category, ts DESC);
            CREATE TABLE IF NOT EXISTS source_status (
                id            TEXT PRIMARY KEY,
                category      TEXT NOT NULL,
                state         TEXT NOT NULL,
                interval_secs INTEGER NOT NULL,
                item_count    INTEGER NOT NULL,
                last_run      INTEGER,
                last_success  INTEGER,
                last_error    TEXT
            );
            "#,
        )?;
        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
        })
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, Connection> {
        // Panic only if a spawn_blocking task panics while holding the lock,
        // which would mean a bug elsewhere; recovery here is not worth it.
        self.conn.lock().expect("store mutex poisoned")
    }

    pub fn save_status(&self, status: &SourceStatus) -> rusqlite::Result<()> {
        let conn = self.lock();
        conn.execute(
            r#"INSERT OR REPLACE INTO source_status
               (id, category, state, interval_secs, item_count, last_run, last_success, last_error)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
            params![
                status.id,
                status.category.to_string(),
                format!("{:?}", status.state).to_lowercase(),
                status.interval_secs as i64,
                status.item_count as i64,
                status.last_run,
                status.last_success,
                status.last_error,
            ],
        )?;
        Ok(())
    }

    /// Persist one source cycle: events (per merge mode) + status.
    pub fn persist(
        &self,
        status: &SourceStatus,
        merge: Merge,
        events: &[GeoEvent],
    ) -> rusqlite::Result<()> {
        let mut conn = self.lock();
        let tx = conn.transaction()?;
        match merge {
            Merge::Replace => {
                tx.execute("DELETE FROM events WHERE source = ?1", params![status.id])?;
            }
            Merge::Append => {
                // Trim the oldest rows beyond the cap before inserting.
                tx.execute(
                    "DELETE FROM events WHERE source = ?1 AND id NOT IN (
                        SELECT id FROM events WHERE source = ?1 ORDER BY ts DESC LIMIT ?2
                    )",
                    params![status.id, APPEND_CAP as i64],
                )?;
            }
        }
        for ev in events {
            let extra = serde_json::to_string(&ev.extra).unwrap_or_else(|_| "null".into());
            tx.execute(
                r#"INSERT OR REPLACE INTO events
                   (source, id, category, title, url, lat, lon, ts, severity, extra)
                   VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)"#,
                params![
                    status.id,
                    ev.id,
                    ev.category.to_string(),
                    ev.title,
                    ev.url,
                    ev.lat,
                    ev.lon,
                    ev.ts,
                    ev.severity,
                    extra,
                ],
            )?;
        }
        tx.commit()?;
        let _ = Category::ALL; // keep import meaningful if schema changes
        self.save_status_unlocked(&conn, status)
    }

    fn save_status_unlocked(
        &self,
        conn: &Connection,
        status: &SourceStatus,
    ) -> rusqlite::Result<()> {
        conn.execute(
            r#"INSERT OR REPLACE INTO source_status
               (id, category, state, interval_secs, item_count, last_run, last_success, last_error)
               VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)"#,
            params![
                status.id,
                status.category.to_string(),
                format!("{:?}", status.state).to_lowercase(),
                status.interval_secs as i64,
                status.item_count as i64,
                status.last_run,
                status.last_success,
                status.last_error,
            ],
        )?;
        Ok(())
    }
}

impl Clone for Store {
    fn clone(&self) -> Self {
        Self {
            conn: self.conn.clone(),
        }
    }
}
