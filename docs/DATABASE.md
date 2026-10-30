# DATABASE.md — TapBudget 2.0 (PeachX)

> Data model, schema, indexing, migrations, and sync strategy.
> Local: **expo-sqlite** (SQLite, WAL mode). Optional cloud mirror: **Cloudflare D1**.

---

## Contents

- [1. Principles](#1-principles)
- [2. Schema (DDL)](#2-schema-ddl)
- [3. Indexes](#3-indexes)
- [4. Migrations](#4-migrations)
- [5. Repositories](#5-repositories)
- [6. Important Queries](#6-important-queries)
- [7. Money & Currency](#7-money--currency)
- [8. Cloud Sync (Cloudflare D1)](#8-cloud-sync-cloudflare-d1)
- [9. Backup & Restore](#9-backup--restore)
- [10. Data Lifecycle & Retention](#10-data-lifecycle--retention)

---

## 1. Principles

1. **Money is integer minor units.** Store amounts as `INTEGER` (cents, paise, etc.) — never
   `REAL`/`FLOAT`. All math in `src/lib/money.ts` uses integers to avoid rounding drift.
2. **IDs are text UUIDs** (v4 via `expo-crypto`). No autoincrement — enables offline generation and
   collision-free cloud sync.
3. **Soft deletes.** Rows have `deleted_at` (nullable). Deletes are tombstone writes so they can
   propagate to the cloud.
4. **Audit every row.** Every table carries `created_at`, `updated_at` (epoch ms), `deleted_at`.
5. **Foreign keys ON.** `PRAGMA foreign_keys = ON`; use explicit `ON DELETE` behavior.
6. **Migrations only forward.** Never edit an applied migration; append a new one in
   `src/db/migrations.ts`.
7. **CamelCase columns** with `snake_case` only where SQL requires it (avoid; keep camelCase for
   TS ergonomics and map in repositories).

---

## 2. Schema (DDL)

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA secure_delete = ON;   -- zero out deleted pages

-- ─────────────────────────────── Core entities ───────────────────────────────

CREATE TABLE IF NOT EXISTS wallets (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  type          TEXT NOT NULL CHECK (type IN ('cash','bank','credit_card','upi','digital')),
  icon          TEXT,
  color         TEXT,                       -- hex token
  currency      TEXT NOT NULL DEFAULT 'USD',
  opening_balance INTEGER NOT NULL DEFAULT 0,  -- minor units
  is_archived   INTEGER NOT NULL DEFAULT 0,    -- 0/1
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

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

CREATE TABLE IF NOT EXISTS transactions (
  id            TEXT PRIMARY KEY,
  wallet_id     TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  category_id   TEXT REFERENCES categories(id) ON DELETE SET NULL,
  amount        INTEGER NOT NULL,               -- positive; direction via kind
  kind          TEXT NOT NULL CHECK (kind IN ('expense','income','transfer')),
  transfer_wallet_id TEXT REFERENCES wallets(id) ON DELETE SET NULL, -- for kind='transfer'
  currency      TEXT NOT NULL DEFAULT 'USD',
  note          TEXT,
  tags          TEXT,                           -- JSON array of strings
  happened_at   INTEGER NOT NULL,               -- epoch ms
  recurring_id  TEXT,                           -- set when auto-logged by a recurring rule
  receipt_id    TEXT,
  status        TEXT NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('pending','confirmed','cleared')),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

CREATE TABLE IF NOT EXISTS budgets (
  id            TEXT PRIMARY KEY,
  category_id   TEXT REFERENCES categories(id) ON DELETE CASCADE,
  wallet_id     TEXT REFERENCES wallets(id) ON DELETE CASCADE,
  period        TEXT NOT NULL CHECK (period IN ('weekly','monthly','custom')),
  amount        INTEGER NOT NULL,               -- minor units
  rollover      INTEGER NOT NULL DEFAULT 0,     -- 0/1 carry unused into next period
  starts_on     INTEGER,                        -- epoch ms for custom period
  ends_on       INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

CREATE TABLE IF NOT EXISTS goals (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  target_amount INTEGER NOT NULL,               -- minor units
  saved_amount  INTEGER NOT NULL DEFAULT 0,     -- minor units
  monthly_target INTEGER,                       -- optional minor units
  target_date   INTEGER,
  wallet_id     TEXT REFERENCES wallets(id) ON DELETE SET NULL,
  icon          TEXT,
  color         TEXT,
  achieved_at   INTEGER,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

CREATE TABLE IF NOT EXISTS recurring_transactions (
  id            TEXT PRIMARY KEY,
  wallet_id     TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  category_id   TEXT REFERENCES categories(id) ON DELETE SET NULL,
  amount        INTEGER NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('expense','income')),
  frequency     TEXT NOT NULL CHECK (frequency IN ('daily','weekly','monthly','yearly','custom')),
  interval      INTEGER NOT NULL DEFAULT 1,     -- every N units
  day_of_week   INTEGER,                        -- 0=Sun..6=Sat for weekly
  day_of_month  INTEGER,                        -- 1..31 for monthly
  start_on      INTEGER NOT NULL,
  end_on        INTEGER,
  next_run_at   INTEGER,                        -- next scheduled auto-log
  note          TEXT,
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

CREATE TABLE IF NOT EXISTS receipts (
  id            TEXT PRIMARY KEY,
  transaction_id TEXT REFERENCES transactions(id) ON DELETE CASCADE,
  uri           TEXT NOT NULL,                  -- local file path
  mime_type     TEXT,
  ocr_text      TEXT,                           -- Pro: extracted text
  amount        INTEGER,
  merchant      TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER
);

-- ─────────────────────────────── App / sync tables ───────────────────────────────

CREATE TABLE IF NOT EXISTS settings (
  key           TEXT PRIMARY KEY,
  value         TEXT NOT NULL,                  -- JSON-encoded
  updated_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS outbox (
  id            TEXT PRIMARY KEY,
  table_name    TEXT NOT NULL,                  -- 'transactions','wallets',…
  operation     TEXT NOT NULL CHECK (operation IN ('upsert','delete')),
  record_id     TEXT NOT NULL,
  payload       TEXT NOT NULL,                  -- JSON (encrypted at rest if sync enabled)
  created_at    INTEGER NOT NULL,
  synced_at     INTEGER
);

CREATE TABLE IF NOT EXISTS sync_state (
  id            TEXT PRIMARY KEY,               -- always 'local'
  last_pulled_at INTEGER,                       -- server cursor for incremental pull
  device_id     TEXT NOT NULL,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
```

---

## 3. Indexes

```sql
-- transactions: most common query is by wallet + time, and by category for budgets
CREATE INDEX idx_tx_wallet_time   ON transactions(wallet_id, happened_at DESC);
CREATE INDEX idx_tx_category_time ON transactions(category_id, happened_at DESC);
CREATE INDEX idx_tx_kind_time     ON transactions(kind, happened_at DESC);
CREATE INDEX idx_tx_deleted       ON transactions(deleted_at) WHERE deleted_at IS NULL;

-- budgets: resolve active budget per category/wallet quickly
CREATE INDEX idx_budgets_cat      ON budgets(category_id, period);
CREATE INDEX idx_budgets_wallet   ON budgets(wallet_id, period);

-- recurring: find due jobs fast
CREATE INDEX idx_recurring_next   ON recurring_transactions(next_run_at, is_active);

-- outbox: drain oldest-first
CREATE INDEX idx_outbox_unsynced  ON outbox(synced_at) WHERE synced_at IS NULL;

-- soft-delete scans on every table
CREATE INDEX idx_wallets_deleted  ON wallets(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_deleted ON categories(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_budgets_deleted  ON budgets(deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_goals_deleted    ON goals(deleted_at) WHERE deleted_at IS NULL;
```

---

## 4. Migrations

- `src/db/migrations.ts` exports an ordered array `MIGRATIONS: string[]`.
- `src/db/client.ts` runs them inside a transaction, tracking applied versions in
  `PRAGMA user_version`.
- Pattern:

```ts
export const MIGRATIONS: string[] = [
  `-- 001: initial schema …`,   // index 0 = version 1
  `-- 002: add goals table …`,
];
```

> **Never modify an applied migration.** To change schema, append a new entry.

---

## 5. Repositories

All DB access is via `src/db/repositories/*`. Each returns domain types and accepts typed input;
no raw `db.execute` outside repositories.

| Repository | Primary methods |
|------------|-----------------|
| `wallets.ts` | `list()`, `get(id)`, `create()`, `update()`, `archive()`, `totalBalance()` |
| `transactions.ts` | `list({walletId, range, categoryId, search})`, `get(id)`, `create()`, `update()`, `remove()`, `sumByKind(range)` |
| `categories.ts` | `list(kind)`, `create()`, `update()`, `remove()`, `seedDefaults()` |
| `budgets.ts` | `listActive(period)`, `spentFor(categoryId, period)`, `create()`, `update()`, `remove()`, `rollover()` |
| `goals.ts` | `list()`, `get(id)`, `contribute()`, `withdraw()`, `markAchieved()` |
| `recurring.ts` | `list()`, `dueJobs(now)`, `create()`, `update()`, `remove()`, `advanceNextRun()` |
| `receipts.ts` | `attach()`, `detach()`, `get(id)` |
| `settings.ts` | `get(key)`, `set(key, value)` |
| `outbox.ts` | `enqueue(op)`, `drain(limit)`, `ack(id)`, `pendingCount()` |

---

## 6. Important Queries

### 6.1 Wallet balance (computed, not stored)
```sql
SELECT w.id,
       w.opening_balance
     + COALESCE(SUM(CASE WHEN t.kind='income' THEN t.amount ELSE 0 END), 0)
     - COALESCE(SUM(CASE WHEN t.kind='expense' THEN t.amount ELSE 0 END), 0)
     + COALESCE(SUM(CASE WHEN t.kind='transfer' AND t.transfer_wallet_id = w.id THEN t.amount ELSE 0 END), 0)
     - COALESCE(SUM(CASE WHEN t.kind='transfer' AND t.wallet_id = w.id THEN t.amount ELSE 0 END), 0)
       AS balance
FROM wallets w
LEFT JOIN transactions t
  ON t.wallet_id = w.id AND t.deleted_at IS NULL
WHERE w.id = ? AND w.deleted_at IS NULL
GROUP BY w.id;
```

### 6.2 Budget spent vs limit (period-aware)
```sql
SELECT b.id, b.amount AS limit_minor,
       COALESCE(SUM(t.amount), 0) AS spent_minor
FROM budgets b
LEFT JOIN transactions t
  ON t.category_id = b.category_id
 AND t.kind = 'expense'
 AND t.deleted_at IS NULL
 AND t.happened_at BETWEEN ? AND ?      -- computed period range
WHERE b.id = ? AND b.deleted_at IS NULL
GROUP BY b.id;
```

### 6.3 Category breakdown for insights
```sql
SELECT c.id, c.name, c.icon, c.color,
       SUM(t.amount) AS total,
       COUNT(t.id)   AS count
FROM transactions t
JOIN categories c ON c.id = t.category_id
WHERE t.kind = 'expense'
  AND t.deleted_at IS NULL
  AND t.happened_at BETWEEN ? AND ?
GROUP BY c.id
ORDER BY total DESC;
```

---

## 7. Money & Currency

- `amount` stored as **integer minor units** relative to the row's `currency`.
- `src/lib/money.ts`:
  - `toMinor(amount: number, currency): number` (parse decimal → int, no float drift)
  - `toMajor(minor: number, currency): string` (format for display)
  - `formatMoney(minor, currency, locale)` → `"$1,234.56"`
- Currency list in `src/data/currencies.json` (ISO 4217). Single **base currency** for budgets/goals;
  cross-currency conversions use a stored manual rate (no live FX in v1).

---

## 8. Cloud Sync (Cloudflare D1)

### 8.1 Outbox
- Every local write that mutates a synced table enqueues a row in `outbox`.
- On app start and on reconnect, `drain()` uploads pending ops in order; on ack, sets `synced_at`.
- Rows are idempotent: `upsert` carries the full payload + `updatedAt`, so replays are safe.

### 8.2 Pull
- `sync_state.last_pulled_at` cursor; `GET /sync/pull?since=<cursor>` returns rows changed after it.
- Records are upserted locally only if incoming `updated_at` > local `updated_at` (LWW).

### 8.3 Conflict resolution
- Per-record **last-write-wins by `updated_at`** (client clocks assumed roughly synced; tolerate
  small skew).
- Independent-field edits on the *same* record are rare in this domain; LWW is acceptable for v1.
- Transfers: a transfer writes **two** transaction rows atomically (out + in) in one SQLite
  transaction, so the pair is always consistent.

### 8.4 Encryption before upload
- Payloads are AES-256-GCM encrypted client-side with a per-user data key. Server stores ciphertext.
- See `SECURITY.md` § Key hierarchy.

---

## 9. Backup & Restore

- **Export:** full dump to a single JSON file (schema version + all tables, base64-encoded where
  large). Optionally encrypted with a user passphrase.
- **Import:** validates schema version, then re-inserts idempotently (upsert by id).
- **CSV/XLSX:** user-facing tabular export/import of transactions (see PRD § Import/Export).

---

## 10. Data Lifecycle & Retention

- Transactions are retained forever unless the user deletes them (soft delete).
- Deleted rows are purged after 30 days via a maintenance job (`DELETE … WHERE deleted_at < now-30d`).
- `outbox` rows older than 14 days with `synced_at IS NULL` are marked failed and surfaced in
  settings (so the user can retry/ignore) — they are never silently dropped.
- WAL checkpoints run on app background (`PRAGMA wal_checkpoint(TRUNCATE)`).
