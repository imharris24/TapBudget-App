# context.md — TapBudget 2.0 (PeachX) Working Context

> Maintained for agent efficiency. Summarizes project state, conventions, and architecture
> needed to implement the current phases. Last updated: 2026-10-31.

## Project

- **Name:** TapBudget 2.0 (PeachX) — local-first, privacy-first personal finance manager.
- **Stack:** React Native + Expo (SDK 58) + TypeScript (strict), expo-router, expo-sqlite, zustand,
  TanStack Query, react-hook-form, zod, @expo/ui.
- **Branch:** `main`.
- **Status:** Phases 1–12 complete (Foundation, Data Layer, Security, Core Features, Budgets & Goals,
  Insights & Stats, Recurring Transactions, Import/Export & Backup, Receipts & Pro, Monetization,
  Cloud Sync, Widget & Polish). Next: Phase 13 (Hardening, QA, Release).

## Golden Rules (from docs/AGENTS.md)

1. Read before writing — never edit a file you have not opened.
2. No stray comments (unless user explicitly asks).
3. TypeScript everywhere in `src/` (no new .js/.jsx).
4. No secrets in code — use `.env` + `app.config.ts` (EXPO_PUBLIC_*), `expo-secure-store`.
5. Local-first default — every feature works fully offline.
6. Follow the design system — UI uses tokens from `src/theme`, components from `src/components/ui`.
7. Never commit unless explicitly asked (user asked for commits in this session).
8. Test the change — `npm run lint`, `npm run typecheck`, `npm test` before declaring done.

## Architecture Layers

```
UI (src/app, src/components) → Hooks/State (src/hooks, TanStack Query) → Store (src/store)
→ Domain (src/features: pure logic + Zod schemas, no React/SQL)
→ Repositories (src/db: SQLite CRUD, typed) / Services (src/services)
→ expo-sqlite (encrypted at rest) / Cloudflare BaaS (optional)
```

- All DB access via `src/db/repositories` — never from components.
- Money is **integer minor units** (cents/paise) — never float. Math in `src/lib/money.ts`.
- IDs are text UUIDs (v4 via expo-crypto). Soft deletes via `deleted_at`.
- Every table carries `created_at`, `updated_at` (epoch ms), `deleted_at`.

## Key Conventions

- **Files:** kebab-case; components PascalCase; hooks useCamelCase; types PascalCase;
  constants UPPER_SNAKE_CASE.
- **Imports:** `@/` alias → `src/`; order external → `@/` internal → relative. Named exports only.
- **State:** TanStack Query for server data; Zustand for client/global UI; useState/useReducer
  for local; RHF + Zod for forms.
- **Styling:** StyleSheet.create + theme tokens; light/dark via `useColorScheme`.
- **Repos expose typed functions; every write updates the sync outbox (if enabled).**

## Design System (docs/DESIGN.md — active)

- Green brand `#00B549` (light) / `#25D366` (dark); slate neutrals; 1px hairline borders;
  soft layered shadows; radius scale sm8/md12/lg16/xl24/pill9999; Lato typography.
- Semantic tokens in `src/theme/semantic.ts` (lightColors / darkColors).
- All components consume semantic tokens only.

## Relevant Commands

- `npm run typecheck` (tsc --noEmit), `npm run lint` (eslint .), `npm test` (jest).
- `npm run test:logic` (src/lib src/features src/db), `npm run test:components`.
- **Note:** on this machine, invoke via `npm.cmd` (PowerShell script execution is disabled).

## Current Phase Targets

- **Phase 2 — Data Layer:** DONE. Schema, migrations, repositories, money/date/id utils, zod schemas,
  default category seed, repo unit tests.
- **Phase 3 — Security:** DONE. Key hierarchy (DK→AEK), AES-256-GCM column encryption, PIN + throttle,
  biometric gate, app-lock provider, lock/PinPad/setup screens, crypto/PIN/lock tests.
- **Phase 4 — Core Features:** DONE. Wallets (list/create/edit/archive/balance/transfer), categories
  (manage/reorder/seed), transactions (quick-add/list/filters/detail/edit/delete),
  BalanceHero/TransactionItem/EmptyState/QuickAddSheet, Home dashboard, integration tests.
- **Phase 5 — Budgets & Savings Goals:** DONE. Budgets create/edit + health, BudgetHealthBar +
  statuses, rollover carry-forward + envelope helpers, goals create/contribute/withdraw + progress
  ring + milestone, budget/goal screens + tests, budget 80%/100% notifications.
- **Phase 6 — Insights & Stats:** DONE. Period summaries (income/expense/net + delta), category
  breakdown chart + ranked list, trend line chart (daily/weekly), category drill-down sheet,
  theme-aware charts (react-native-svg), Stats screen + tests.
- **Phase 7 — Recurring Transactions:** DONE. Rule CRUD + form/UI, next-run math (daily/weekly/
  monthly/yearly/custom, intervals, leap-aware), app-open catch-up runner, reminder notifications
  with lead time (migration 002 adds `reminder_days`), skip-this-occurrence, edit without rewriting
  history, unit tests for next-run math + runner. Exposed via Settings → Recurring.
- **Phase 8 — Import/Export & Backup:** DONE. CSV export + share sheet, JSON backup (schema version)
  + idempotent restore + import, optional passphrase encryption (PBKDF2 + AES-256-GCM), round-trip
  tests. XLSX import (8.4) deferred to the Pro phase. Exposed via Settings → Data & backup.
- **Phase 9 — Receipts & Pro:** DONE. Attach receipt images (app-private storage via
  expo-file-system + expo-image-picker), receipt viewer with pinch-zoom and delete, Pro OCR
  (pure receipt-text parser: merchant/amount/date + injectable on-device OCR module), Pro bank
  statement CSV import (column auto-detection, debit/credit pairing, preview, mapping, bulk create,
  invalid-row reporting). Premium gate service (settings-backed) + useIsPro. XLSX statement import
  deferred (needs an XLSX lib). Exposed via transaction edit form (receipts) and Settings → Import
  bank statement (Pro).
- **Phase 10 — Monetization:** DONE. RevenueCat SDK (`react-native-purchases` v11) behind an
  injectable seam (`src/services/payments/revenuecat.ts` `setPurchasesSdk`), products
  `premium_monthly`/`premium_lifetime` + entitlement `premium` (`src/services/payments/products.ts`),
  high-level ops (`src/services/payments/service.ts`: getProducts/purchase/restore/sync/manage),
  entitlement gate (`src/services/premium/gate.ts`: `getEntitlementStatus`,
  `syncEntitlementFromCustomerInfo`, offline settings cache), free-tier limits
  (`src/services/premium/limits.ts`: 3 wallets/3 budgets/1 goal + `useFreeLimit`), purchase/restore/
  manage UI in Settings (`PremiumSettingsCard.tsx`), contextual upsell (`PremiumUpsellSheet.tsx`),
  insights drill-down Pro-gated, statement import already Pro-gated. Entitlement tests with mocked
  RevenueCat. API key via `EXPO_PUBLIC_RC_API_KEY` in `.env` → `app.config.ts` extra.
- **Phase 11 — Cloud Sync:** DONE (optional, free). Cloudflare Worker in `cloudflare/` (`wrangler.toml`,
  D1 `schema.sql`, `SyncDo` Durable Object, `src/index.ts` REST API). Endpoints: `/sync/push`,
  `/sync/pull?since=`, `/entitlement`, `/backup`, `/restore`, `/webhook/revenuecat`. Capability auth
  (`Bearer <userId>`, the SecureStore random UUID); server stores only AES-256-GCM ciphertext, never
  plaintext. Client: `src/services/sync/{protocol,config,crypto,client,conflicts,service}.ts` +
  `src/db/repositories/{syncState,syncApply}.ts` + `src/db/{syncSchema,sync-outbox}.ts` (outbox wired
  into every repository write). `SyncProvider` wires the outbox + triggers app-start sync; Settings →
  `SyncSettingsCard.tsx` (last sync, pending, error, toggle). RevenueCat webhook → DO entitlement
  cache; client pulls it in `syncNow` and links `setAppUserId`. Tests: `src/services/sync/__tests__/*`.
  `EXPO_PUBLIC_SYNC_URL` in `.env` → `app.config.ts` extra.
- **Phase 12 — Widget, Notifications Polish, Deep Links:** DONE. Deep links (`tapbudget://add`,
  `tapbudget://transaction/{id}`, notification taps) parsed in `src/lib/deep-links.ts`, dispatched by
  `useDeepLinkListener` (Linking + notification response) with a `transaction/[id]` detail route.
  Notifications requested in-context after onboarding + recurring lifecycle wired
  (`src/services/notifications/permissions.ts`, `NotificationsProvider`). Haptics (`expo-haptics` via
  `useHaptic` on the shared `Button`) + reduced-motion (`useReducedMotion`, Accessibility settings
  card). FLAG_SECURE screenshot block (`expo-screen-capture` + `ScreenCaptureProvider`). Widget
  **data layer** (pure `buildWidgetPayload` + `refreshWidgetData` cached payload + `WidgetProvider`
  refresh-on-change + Pro-gated `WidgetSettingsCard`); the native widget view is deferred (needs
  `react-native-android-widget` + config plugin + prebuild). New deps: `expo-haptics`,
  `expo-screen-capture`.
