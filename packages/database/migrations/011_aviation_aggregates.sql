
BEGIN;

CREATE TABLE IF NOT EXISTS aviation_aggregates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    observed_at TIMESTAMPTZ NOT NULL,
    fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    total_aircraft INTEGER NOT NULL CHECK (total_aircraft >= 0),
    airborne_aircraft INTEGER NOT NULL CHECK (airborne_aircraft >= 0),
    ground_aircraft INTEGER NOT NULL CHECK (ground_aircraft >= 0),
    cells JSONB NOT NULL DEFAULT '[]',
    metadata JSONB NOT NULL DEFAULT '{}',
    UNIQUE (source_id, observed_at)
);

CREATE INDEX IF NOT EXISTS idx_aviation_aggregates_observed
    ON aviation_aggregates(observed_at DESC);

INSERT INTO sources (
    stable_id,
    name,
    publisher,
    canonical_url,
    license,
    data_type,
    source_type,
    category,
    description,
    is_active,
    geographic_scope,
    language,
    fetch_config,
    metadata
)
VALUES (
    'adsb-lol',
    'ADSB.lol public aviation aggregate',
    'ADSB.lol community',
    'https://api.adsb.lol',
    'ODbL-1.0',
    'api',
    'rest_api',
    'infrastructure',
    'Coarse 10-degree aggregate of the public ADSB.lol aircraft response; individual identifiers and positions are not retained.',
    true,
    '["global"]'::jsonb,
    'en',
    '{
        "format": "adsb_aggregate",
        "url": "https://api.adsb.lol/v2/mil",
        "min_interval_seconds": 900
    }'::jsonb,
    '{
        "provider_limitations": "Community coverage is uneven; this endpoint represents a point-in-time military-labelled subset, not all air traffic.",
        "privacy": "Only aggregate counts rounded to 10-degree cells are retained.",
        "source_url": "https://api.adsb.lol/docs"
    }'::jsonb
)
ON CONFLICT (stable_id) DO UPDATE SET
    name = EXCLUDED.name,
    publisher = EXCLUDED.publisher,
    canonical_url = EXCLUDED.canonical_url,
    license = EXCLUDED.license,
    data_type = EXCLUDED.data_type,
    source_type = EXCLUDED.source_type,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    geographic_scope = EXCLUDED.geographic_scope,
    language = EXCLUDED.language,
    fetch_config = EXCLUDED.fetch_config,
    metadata = EXCLUDED.metadata;

COMMIT;
