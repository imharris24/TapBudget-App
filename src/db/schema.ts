export const WALLETS_TABLE = `
CREATE TABLE IF NOT EXISTS wallets (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('cash','bank','credit_card','upi','digital')),
  icon          TEXT,
  color         TEXT,
  currency      TEXT NOT NULL DEFAULT 'USD',
  opening_balance INTEGER NOT NULL DEFAULT 0,
  is_archived   INTEGER NOT NULL DEFAULT 0,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const CATEGORIES_TABLE = `
CREATE TABLE IF NOT EXISTS categories (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  icon          TEXT,
  color         TEXT,
  kind          TEXT NOT NULL CHECK (kind IN ('expense','income')),
  is_default    INTEGER NOT NULL DEFAULT 0,
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const TRANSACTIONS_TABLE = `
CREATE TABLE IF NOT EXISTS transactions (
  id            TEXT PRIMARY KEY,
  wallet_id     TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  category_id   TEXT REFERENCES categories(id) ON DELETE SET NULL,
  amount        INTEGER NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('expense','income','transfer')),
  transfer_wallet_id TEXT REFERENCES wallets(id) ON DELETE SET NULL,
  currency      TEXT NOT NULL DEFAULT 'USD',
  note          TEXT,
  tags          TEXT,
  happened_at   INTEGER NOT NULL,
  recurring_id  TEXT,
  receipt_id    TEXT,
  status        TEXT NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('pending','confirmed','cleared')),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const BUDGETS_TABLE = `
CREATE TABLE IF NOT EXISTS budgets (
  id            TEXT PRIMARY KEY,
  category_id   TEXT REFERENCES categories(id) ON DELETE CASCADE,
  wallet_id     TEXT REFERENCES wallets(id) ON DELETE CASCADE,
  period        TEXT NOT NULL CHECK (period IN ('weekly','monthly','custom')),
  amount        INTEGER NOT NULL,
  rollover      INTEGER NOT NULL DEFAULT 0,
  starts_on     INTEGER,
  ends_on       INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const GOALS_TABLE = `
CREATE TABLE IF NOT EXISTS goals (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  target_amount INTEGER NOT NULL,
  saved_amount  INTEGER NOT NULL DEFAULT 0,
  monthly_target INTEGER,
  target_date   INTEGER,
  wallet_id     TEXT REFERENCES wallets(id) ON DELETE SET NULL,
  icon          TEXT,
  color         TEXT,
  achieved_at   INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const RECURRING_TABLE = `
CREATE TABLE IF NOT EXISTS recurring_transactions (
  id            TEXT PRIMARY KEY,
  wallet_id     TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  category_id   TEXT REFERENCES categories(id) ON DELETE SET NULL,
  amount        INTEGER NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('expense','income')),
  frequency     TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly','yearly','custom')),
  interval      INTEGER NOT NULL DEFAULT 1,
  day_of_week   INTEGER,
  day_of_month  INTEGER,
  start_on      INTEGER NOT NULL,
  end_on        INTEGER,
  next_run_at   INTEGER,
  note          TEXT,
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const RECEIPTS_TABLE = `
CREATE TABLE IF NOT EXISTS receipts (
  id            TEXT PRIMARY KEY,
  transaction_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
  uri           TEXT NOT NULL,
  mime_type     TEXT,
  ocr_text      TEXT,
  amount        INTEGER,
  merchant      TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);
`;

export const SETTINGS_TABLE = `
CREATE TABLE IF NOT EXISTS settings (
  key           TEXT PRIMARY KEY,
  value         TEXT NOT NULL,
  updated_at    INTEGER NOT NULL
);
`;

export const OUTBOX_TABLE = `
CREATE TABLE IF NOT EXISTS outbox (
  id            TEXT PRIMARY KEY,
  table_name    TEXT NOT NULL,
  operation     TEXT NOT NULL CHECK (operation IN ('upsert','delete')),
  record_id     TEXT NOT NULL,
  payload       TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  synced_at     INTEGER
);
`;

export const SYNC_STATE_TABLE = `
CREATE TABLE IF NOT EXISTS sync_state (
  id            TEXT PRIMARY KEY,
  last_pulled_at INTEGER,
  device_id     TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
`;

export const SCHEMA_SQL: string[] = [
  WALLETS_TABLE,
  CATEGORIES_TABLE,
  TRANSACTIONS_TABLE,
  BUDGETS_TABLE,
  GOALS_TABLE,
  RECURRING_TABLE,
  RECEIPTS_TABLE,
  SETTINGS_TABLE,
  OUTBOX_TABLE,
  SYNC_STATE_TABLE,
];

export const INDEX_SQL: string[] = [
  'CREATE INDEX IF NOT EXISTS idx_tx_wallet_time ON transactions(wallet_id, happened_at DESC);',
  'CREATE INDEX IF NOT EXISTS idx_tx_category_time ON transactions(category_id, happened_at DESC);',
  'CREATE INDEX IF NOT EXISTS idx_tx_kind_time ON transactions(kind, happened_at DESC);',
  'CREATE INDEX IF NOT EXISTS idx_tx_deleted ON transactions(deleted_at) WHERE deleted_at IS NULL;',
  'CREATE INDEX IF NOT EXISTS idx_budgets_cat ON budgets(category_id, period);',
  'CREATE INDEX IF NOT EXISTS idx_budgets_wallet ON budgets(wallet_id, period);',
  'CREATE INDEX IF NOT EXISTS idx_recurring_next ON recurring_transactions(next_run_at, is_active);',
  'CREATE INDEX IF NOT EXISTS idx_outbox_unsynced ON outbox(synced_at) WHERE synced_at IS NULL;',
  'CREATE INDEX IF NOT EXISTS idx_wallets_deleted ON wallets(deleted_at) WHERE deleted_at IS NULL;',
  'CREATE INDEX IF NOT EXISTS idx_categories_deleted ON categories(deleted_at) WHERE deleted_at IS NULL;',
  'CREATE INDEX IF NOT EXISTS idx_budgets_deleted ON budgets(deleted_at) WHERE deleted_at IS NULL;',
  'CREATE INDEX IF NOT EXISTS idx_goals_deleted ON goals(deleted_at) WHERE deleted_at IS NULL;',
];

export const ALL_DDL_SQL: string[] = [...SCHEMA_SQL, ...INDEX_SQL];
