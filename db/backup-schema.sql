CREATE TABLE IF NOT EXISTS backup_runs (
  id uuid PRIMARY KEY,
  run_type text NOT NULL CHECK (run_type IN ('scheduled', 'manual', 'restore')),
  status text NOT NULL CHECK (status IN ('running', 'succeeded', 'failed', 'restoring', 'restored', 'restore_failed')),
  source_run_id uuid REFERENCES backup_runs(id),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  duration_ms bigint,
  archive_bytes bigint,
  chunks_count integer,
  sha256 text,
  encryption_nonce bytea,
  encryption_tag bytea,
  encryption_key_id text,
  source_project text,
  failure_reason text
);

CREATE INDEX IF NOT EXISTS backup_runs_started_at_idx
  ON backup_runs (started_at DESC);

CREATE TABLE IF NOT EXISTS backup_artifact_chunks (
  run_id uuid NOT NULL REFERENCES backup_runs(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL CHECK (chunk_index >= 0),
  content bytea NOT NULL,
  PRIMARY KEY (run_id, chunk_index)
);
