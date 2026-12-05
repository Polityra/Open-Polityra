BEGIN;

INSERT INTO sources (
    stable_id, name, publisher, canonical_url, license, data_type, source_type,
    category, description, is_active, geographic_scope, language, fetch_config
)
VALUES (
    'cisa-kev', 'CISA Known Exploited Vulnerabilities', 'CISA',
    'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', 'CC0-1.0',
    'dataset', 'dataset', 'security',
    'CISA catalog of vulnerabilities known to be exploited, not a feed of live attacks.',
    false, '["global"]'::jsonb, 'en',
    '{"format":"cisa_kev","url":"https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json","min_interval_seconds":86400}'::jsonb
)
ON CONFLICT (stable_id) DO NOTHING;

COMMIT;
