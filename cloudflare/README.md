# TapBudget Cloud Sync Worker

Optional Cloudflare backend for TapBudget 2.0 (Phase 11). It stores only **client-encrypted**
payloads (AES-256-GCM) — the server never sees plaintext data.

## Stack

- **D1** — per-user `records` mirror (table, record_id, ciphertext, updated_at, deleted_at, seq),
  a monotonic `sync_seq` counter for incremental pulls, `entitlement`, and `blobs` (backup/restore).
- **Durable Object `SyncDo`** — per-user entitlement cache and a token-bucket rate limiter.

## Endpoints (all JSON)

Auth is **capability-based**: `Authorization: Bearer <userId>`, where `userId` is the app's
random UUID identity. The server stores only ciphertext, so knowledge of the id grants access to
undecryptable blobs. Optionally set `SYNC_API_TOKEN` to require a shared token instead.

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/v1/sync/push` | Apply a batch of encrypted ops (LWW by `updated_at`) |
| GET  | `/api/v1/sync/pull?userId&since&limit` | Incremental pull since a cursor |
| GET  | `/api/v1/entitlement?userId` | Current premium entitlement |
| POST | `/api/v1/backup` | Store an encrypted full backup snapshot |
| GET  | `/api/v1/restore?userId` | Fetch the encrypted backup snapshot |
| POST | `/api/v1/webhook/revenuecat` | RevenueCat webhook → entitlement cache (`x-webhook-secret`) |

## Local dev

```sh
npm install
npm run db:local        # apply schema.sql to the local D1
npm run dev             # wrangler dev on http://localhost:8787
```

## Deploy

```sh
npx wrangler d1 create tapbudget-sync   # once; copy database_id into wrangler.toml
npm run db:remote
npm run deploy
```

Optionally set a shared token: `npx wrangler secret put SYNC_API_TOKEN` (and
`WEBHOOK_SECRET` for the RevenueCat webhook).

Set `EXPO_PUBLIC_SYNC_URL` in the app `.env` to the deployed worker URL.
