-- Implemented slice of the SDD data model. Each database contains one experiment.
CREATE TABLE IF NOT EXISTS run (
    run_id TEXT PRIMARY KEY NOT NULL,
    config_json TEXT NOT NULL,
    environment_json TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('paused','complete'))
);
CREATE TABLE IF NOT EXISTS source (
    source_id TEXT PRIMARY KEY NOT NULL,
    manifest_json TEXT NOT NULL,
    sha256 TEXT NOT NULL CHECK (length(sha256) = 64)
);
CREATE TABLE IF NOT EXISTS record (
    record_id TEXT PRIMARY KEY NOT NULL,
    run_id TEXT NOT NULL REFERENCES run(run_id),
    source_id TEXT NOT NULL REFERENCES source(source_id),
    start_idx INTEGER NOT NULL,
    end_idx INTEGER NOT NULL CHECK (end_idx > start_idx),
    payload BLOB NOT NULL,
    sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
    state TEXT NOT NULL CHECK (state IN ('queued','delivered'))
);
CREATE TABLE IF NOT EXISTS event (
    event_id TEXT PRIMARY KEY NOT NULL,
    record_id TEXT NOT NULL REFERENCES record(record_id),
    trigger_idx INTEGER NOT NULL,
    provenance TEXT NOT NULL CHECK (provenance = 'scheduled')
);
CREATE TABLE IF NOT EXISTS transfer (
    record_id TEXT NOT NULL REFERENCES record(record_id),
    unit_no INTEGER NOT NULL,
    received BLOB NOT NULL,
    PRIMARY KEY (record_id, unit_no)
);
