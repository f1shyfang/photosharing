import { Pool } from "pg";
import { loadConfig } from "./config.js";

const schema = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, original_key text NOT NULL UNIQUE,
  original_filename text NOT NULL, original_content_type text, media_kind text NOT NULL CHECK (media_kind IN ('image', 'video')),
  byte_size bigint NOT NULL, sha256 text, state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued', 'processing', 'ready', 'failed')),
  deleted_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), asset_id uuid NOT NULL REFERENCES assets(id),
  recipe jsonb NOT NULL DEFAULT '{}'::jsonb, is_initial boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS renditions (
  version_id uuid NOT NULL REFERENCES versions(id), profile_id text NOT NULL, object_key text NOT NULL UNIQUE,
  content_type text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (version_id, profile_id)
);
CREATE TABLE IF NOT EXISTS processing_jobs (
  id text PRIMARY KEY, asset_id uuid NOT NULL REFERENCES assets(id), version_id uuid NOT NULL REFERENCES versions(id),
  idempotency_key text NOT NULL UNIQUE, state text NOT NULL DEFAULT 'queued' CHECK (state IN ('queued', 'processing', 'ready', 'failed')),
  attempts integer NOT NULL DEFAULT 0, failure_reason text, started_at timestamptz, finished_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, token text NOT NULL UNIQUE,
  capability text NOT NULL CHECK (capability IN ('preview', 'download', 'edit')), expires_at timestamptz, revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS share_items (share_id uuid NOT NULL REFERENCES shares(id) ON DELETE CASCADE, version_id uuid NOT NULL REFERENCES versions(id), PRIMARY KEY (share_id, version_id));
CREATE INDEX IF NOT EXISTS processing_jobs_state_idx ON processing_jobs (state, created_at);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS original_content_type text;
ALTER TABLE versions ADD COLUMN IF NOT EXISTS is_initial boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS versions_initial_asset_idx ON versions (asset_id) WHERE is_initial;
CREATE INDEX IF NOT EXISTS shares_token_idx ON shares (token) WHERE revoked_at IS NULL;
`;

const config = loadConfig();
const pool = new Pool({ connectionString: config.databaseUrl, ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false } });

try {
  await pool.query(schema);
  console.info(JSON.stringify({ event: "migration.completed" }));
} finally {
  await pool.end();
}
