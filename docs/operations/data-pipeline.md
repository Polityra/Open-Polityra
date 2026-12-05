# Operating the intelligence pipeline

## Required processes

Run PostgreSQL, the Express API, the FastAPI analysis worker and the Rust pipeline worker. The web
and Express services can run on Vercel; the Rust and Python workers must run as durable services.

`pnpm dev` starts the Node workspace and Python service. Start the Rust queue consumer separately
unless using Docker Compose:

```bash
cargo run --manifest-path services/rust/Cargo.toml --bin polityra-ingestion
```

For local containers:

```bash
docker compose -f infra/containers/docker-compose.yml up --build
```

## Scheduling

Configure Vercel `CRON_SECRET` and schedule `/api/v1/pipeline/schedule`. The route only adds
idempotent `source.fetch` jobs. The Rust worker is responsible for fetching and every downstream
stage.

Migration `010_cisa_kev_source.sql` registers the CISA Known Exploited Vulnerabilities catalog
disabled by default. After enabling it in Sources, the scheduled Rust worker fetches its public CC0
JSON at most once per day and retains the latest 100 catalog entries as versioned documents. The
catalog is not live attack telemetry and contains no incident locations. Existing immutable document
versions are retained; only the newest 100 entries from each fetch are imported.

Migration `011_aviation_aggregates.sql` registers ADSB.lol as an active source. Apply
`012_aviation_positions.sql` before running the updated worker to retain reported positions in the
latest snapshot; older aggregate snapshots do not contain positions. The Rust worker fetches its
public metered endpoint at most once every 15 minutes when jobs are scheduled; the configured
Vercel cron currently schedules them daily. The snapshot contains reported positions, 10-degree
regional counts, state totals, provider observation time and attribution. Callsigns, identifiers,
registrations and headings are not retained, and older snapshots are deleted. The endpoint covers
only the provider's military-labelled subset, not all air traffic. ADSB.lol publishes the API and
data under ODbL; downstream presentation must keep the provider attribution and licence notice.

Authenticated operations:

- `GET /api/v1/pipeline/jobs`
- `GET /api/v1/pipeline/workers`
- `POST /api/v1/pipeline/sources/:id/enqueue`
- `POST /api/v1/pipeline/jobs/:id/retry`
- `GET /api/v1/intelligence/documents`
- `GET /api/v1/intelligence/documents/:id`
- `GET /api/v1/intelligence/claims`
- `GET /api/v1/intelligence/claims/:id`
- `POST /api/v1/intelligence/claims/:id/review`
- `GET /api/v1/intelligence/events`

## Diagnosing jobs

1. Inspect pending, failed and dead-letter rows through `GET /api/v1/pipeline/jobs`.
2. Compare `pipeline_job_attempts.error_message` for each attempt.
3. Inspect the source's `source_fetch_runs` and the last successful/failed timestamps.
4. Check `document_versions` before re-running changed content.
5. Use the retry endpoint only after correcting the underlying error.

The worker emits JSON logs with job ID, job type and structured errors. Every downstream job shares
a correlation ID. Worker shutdown honors SIGINT/CTRL-C; leased jobs become claimable after
expiration if the process is terminated unexpectedly.

## Environment

- `DATABASE_URL`
- `PYTHON_SERVICE_URL`
- `INTERNAL_SERVICE_TOKEN`
- `PIPELINE_POLL_INTERVAL_MS`
- `CRON_SECRET`
- `ANALYSIS_ALLOWED_ORIGINS`

Do not expose `INTERNAL_SERVICE_TOKEN` to browser code. A Vercel-hosted worker cannot use a
developer's localhost Ollama instance; point it to an authenticated, network-reachable inference
service or run the complete stack on private infrastructure.
