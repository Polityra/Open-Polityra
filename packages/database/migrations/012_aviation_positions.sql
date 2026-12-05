BEGIN;

ALTER TABLE aviation_aggregates
    ADD COLUMN IF NOT EXISTS positions JSONB;

UPDATE sources
SET description = 'Public ADSB.lol snapshot with reported positions and coarse regional counts; aircraft identifiers are not retained.',
    metadata = metadata || '{
        "privacy": "Only the latest snapshot of reported positions and aggregate counts is retained; aircraft identifiers and history are not retained."
    }'::jsonb
WHERE stable_id = 'adsb-lol';

COMMIT;
