-- TapBudget cloud sync: D1 mirror of the local schema.
-- The server stores only the client-encrypted payload (ciphertext) per record;
-- it never sees plaintext. Metadata columns enable LWW resolution and
-- incremental pulls via a monotonic per-user sequence.

CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS records (
  user_id            TEXT NOT NULL,
  table_name         TEXT NOT NULL,
  record_id          TEXT NOT NULL,
  payload_ciphertext TEXT NOT NULL,
  updated_at         INTEGER NOT NULL,
  deleted_at         INTEGER,
  seq                INTEGER NOT NULL,
  PRIMARY KEY (user_id, table_name, record_id)
);

CREATE INDEX IF NOT EXISTS idx_records_seq     ON records(user_id, seq);
CREATE INDEX IF NOT EXISTS idx_records_updated ON records(user_id, updated_at);

CREATE TABLE IF NOT EXISTS sync_seq (
  user_id  TEXT PRIMARY KEY,
  last_seq INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS entitlement (
  user_id    TEXT PRIMARY KEY,
  is_pro     INTEGER NOT NULL DEFAULT 0,
  product_id TEXT,
  expires_at INTEGER,
  source     TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blobs (
  user_id    TEXT NOT NULL,
  kind       TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, kind)
);
