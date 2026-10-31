# tasklist.md — TapBudget 2.0 (PeachX) Task Tracker

> Working task list for Phases 2–8. Update status as tasks complete.
> Legend: `[ ]` pending, `[x]` done, `[~]` in progress. Each task = one commit when green.

## Phase 2 — Data Layer

- [x] 2.1 expo-sqlite client + WAL + FK pragmas (`src/db/client.ts`)
- [x] 2.2 Migration runner via `PRAGMA user_version` (`src/db/migrations.ts`)
- [x] 2.3 Full schema (wallets, categories, transactions, budgets, goals, recurring, receipts, settings, outbox, sync_state) (`src/db/schema.ts`)
- [x] 2.5 Money + date + id utilities (`src/lib/money.ts`, `src/lib/date.ts`, `src/lib/id.ts`)
- [x] 2.6 Zod schemas for all inputs (`src/lib/schemas/*`)
- [x] 2.4 Repositories: wallets, categories, transactions, budgets, goals, recurring, receipts, settings, outbox (`src/db/repositories/*`)
- [x] 2.8 Seed default categories (locale-aware) (`src/features/categories/*`)
- [x] 2.7 Repository unit tests (balance/budget aggregation, atomic transfer)

## Phase 3 — Security

- [x] 3.1 Key hierarchy: Device Key (SecureStore) → AEK via HKDF (`src/lib/crypto.ts`, `src/services/security/keys.ts`)
- [x] 3.2 AES-256-GCM column encryption fallback (`src/lib/crypto.ts`)
- [x] 3.3 PIN setup/verify/change with PBKDF2 hash + throttle (`src/services/security/pin.ts`)
- [x] 3.4 Biometric gate (`src/services/security/biometrics.ts`)
- [x] 3.5 App lock provider: idle timeout, foreground lock, manual lock (`src/services/security/lock.ts`, `src/providers/AppLockProvider.tsx`)
- [x] 3.6 SecurityLock / PinPad / SecuritySetup screens + onboarding wiring (`src/app/onboarding/*`, `src/components/feature/*`)
- [x] 3.7 Crypto + PIN + lock unit tests

## Phase 4 — Core Features

- [x] 4.1 Wallets: list, create/edit/archive, unified balance, transfer (`src/features/wallets/*`, `src/hooks/useWallets.ts`, `src/components/feature/{WalletFormSheet,TransferSheet,FeatureIcon}.tsx`, `src/app/(tabs)/wallets.tsx`)
- [x] 4.2 Categories: manage, reorder, default seed, icons/colors (`src/features/categories/*`, `src/hooks/useCategories.ts`, `src/components/feature/{CategoryFormSheet,CategoryPicker,CategoryManagerSheet}.tsx`)
- [x] 4.3 Transactions: quick-add, list w/ filters, detail/edit/delete (`src/features/transactions/*`, `src/hooks/useTransactions.ts`, `src/components/feature/{TransactionFormSheet,TransactionFilterBar}.tsx`)
- [x] 4.4 Components: BalanceHero, TransactionItem, EmptyState, QuickAddSheet (`src/components/feature/{BalanceHero,TransactionItem,EmptyState,QuickAddSheet}.tsx`)
- [x] 4.5 Home dashboard composition (`src/app/(tabs)/index.tsx`)
- [x] 4.6 Component + integration tests for add/edit/delete flows (`src/app/(tabs)/__tests__/home.integration.test.tsx`, `src/db/test-utils/install-repos.ts`)

## Phase 5 — Budgets & Savings Goals

- [x] 5.1 Budgets create/edit + health computation (`src/lib/budget.ts`, `src/db/repositories/budgets.ts`, `src/hooks/useBudgets.ts`)
- [x] 5.2 BudgetHealthBar + statuses (`src/components/feature/BudgetHealthBar.tsx`)
- [x] 5.3 Rollover carry-forward + envelope transfers (`src/lib/budget.ts`, `budgets.rolloverPreview`)
- [x] 5.4 Goals create/contribute/withdraw + progress ring + milestone (`src/components/feature/{GoalFormSheet,GoalContributeSheet,GoalProgressRing}.tsx`, `src/features/goals/meta.ts`)
- [x] 5.5 Budget/goal screens + tests (`src/app/(tabs)/{budgets,goals}.tsx`, `__tests__/{budgets,goals}.test.tsx`)
- [x] 5.6 Budget 80%/100% notifications (`src/services/notifications/budgetAlerts.ts`, `src/hooks/useBudgetAlerts.ts`)

## Phase 6 — Insights & Stats

- [x] 6.1 Period summaries (income/expense/net + delta) (`src/features/insights/*`, `SummaryCards.tsx`)
- [x] 6.2 Category breakdown chart + ranked list (`CategoryBreakdownChart.tsx`)
- [x] 6.3 Trend line chart (daily/weekly) (`TrendChart.tsx`)
- [x] 6.4 Drill-down: category → filtered transactions (`InsightsDrillDownSheet.tsx`)
- [x] 6.5 Theme-aware charts (`src/components/feature/*Chart*.tsx`)
- [x] 6.6 Stats screen + tests (`src/app/(tabs)/stats.tsx`, `__tests__/stats.test.tsx`)

## Phase 7 — Recurring Transactions

- [x] 7.1 Recurring rule CRUD + UI (`RecurringFormSheet.tsx`, `RecurringItem.tsx`, `src/app/recurring.tsx`)
- [x] 7.2 Due-job computation + next_run_at advance (`src/db/repositories/recurring.ts`, `src/lib/recurring.ts`)
- [x] 7.3 App-open catch-up (`src/services/recurring/runner.ts`)
- [x] 7.4 Reminder notifications with lead time (`src/services/notifications/recurringReminders.ts`)
- [x] 7.5 Skip-this-occurrence, edit without rewriting history
- [x] 7.6 Unit tests for next-run math (`src/lib/__tests__/recurring.test.ts`, `src/services/recurring/__tests__/runner.test.ts`)

## Phase 8 — Import / Export & Backup

- [x] 8.1 CSV export + share sheet (`src/lib/csv.ts`, `src/services/backup/csv.ts`)
- [x] 8.2 JSON backup (schema version) + idempotent restore (`src/services/backup/json.ts`)
- [x] 8.3 JSON import (`src/services/backup/json.ts#importBackup`)
- [ ] 8.4 XLSX import + mapping + invalid-row reporting (Pro, deferred — requires an XLSX lib)
- [x] 8.5 Optional passphrase encryption on backups (`src/services/backup/crypto.ts`)
- [x] 8.6 Round-trip tests (CSV/JSON) (`src/services/backup/__tests__/backup.test.ts`, `src/lib/__tests__/csv.test.ts`)

## Phase 9 — Receipts & Pro

- [x] 9.1 Attach receipt image to transaction (app-private storage via `expo-file-system`,
  `src/services/receipts/storage.ts`, picker via `expo-image-picker`, `receipts.listByTransaction`,
  `src/hooks/useReceipts.ts`)
- [x] 9.2 Receipt viewer (zoom via `ZoomableImage.tsx`, delete via `ReceiptViewer.tsx`) +
  attachment section (`ReceiptAttachmentSection.tsx`) in the transaction edit form
- [x] 9.3 Pro: receipt OCR — pure `parseReceiptText` (merchant/amount/date) + injectable on-device
  OCR module (`src/services/receipts/ocr.ts`), premium gate (`src/services/premium/gate.ts`,
  `useIsPro`), pre-fills amount + note
- [x] 9.4 Pro: bank statement import (CSV) — header/column auto-detection, debit/credit pairing,
  preview + column mapping + bulk create + invalid-row reporting
  (`src/services/statement/parseCsv.ts`, `src/services/statement/importTransactions.ts`,
  `src/app/statement-import.tsx`); XLSX deferred (needs an XLSX lib)

## Phase 10 — Monetization: Premium

- [x] 10.1 RevenueCat SDK integration (`react-native-purchases` installed, thin injectable wrapper
  `src/services/payments/revenuecat.ts` + high-level `src/services/payments/service.ts`)
- [x] 10.2 Products `premium_monthly` / `premium_lifetime`, entitlement `premium`
  (`src/services/payments/products.ts`; `getProducts` maps offerings to `PremiumProduct[]`)
- [x] 10.3 Purchase / restore / manage UI in Settings (`PremiumSettingsCard.tsx`, `usePurchase`,
  `useRestore`, `useManageSubscription`; restore in `PremiumUpsellSheet`)
- [x] 10.4 Feature-gate service (`src/services/premium/gate.ts` extended: `getEntitlementStatus`,
  `syncEntitlementFromCustomerInfo`; offline cache in settings; `useIsPro`/`useEntitlementStatus`)
- [x] 10.5 Free-tier limits (`src/services/premium/limits.ts`: 3 wallets / 3 budgets / 1 goal;
  `useFreeLimit` gates create flows in wallets/budgets/goals; insights drill-down gated to Pro;
  statement import already Pro-gated)
- [x] 10.6 Premium upsell sheet (`PremiumUpsellSheet.tsx` — contextual, product cards, restore)
- [x] 10.7 Entitlement tests with mocked RevenueCat (`src/services/payments/__tests__/service.test.ts`,
  `src/services/premium/__tests__/{gate,limits}.test.ts`,
  `src/components/feature/__tests__/PremiumUpsellSheet.test.tsx`)

## Phase 11 — Cloud Sync (Optional)

- [x] 11.1 Cloudflare Worker: D1 tables mirroring local schema + `sync-do` Durable Object
  (`cloudflare/wrangler.toml`, `cloudflare/src/schema.sql`, `cloudflare/src/do/sync-do.ts`) — the
  D1 mirror stores **encrypted payloads** (ciphertext) with metadata columns, so the server never
  sees plaintext
- [x] 11.2 API: `/sync/push`, `/sync/pull?since=`, `/entitlement`, `/backup`, `/restore`
  (`cloudflare/src/index.ts`); capability auth via `Bearer <userId>` (or optional `SYNC_API_TOKEN`)
- [x] 11.3 Client sync service: outbox drain, incremental pull, LWW conflict resolution
  (`src/services/sync/{service,client,conflicts}.ts`, `src/db/repositories/{syncState,syncApply}.ts`,
  `src/db/syncSchema.ts`; outbox wired into every repository write via `src/db/sync-outbox.ts`)
- [x] 11.4 Client-side payload encryption (AES-256-GCM via `getSyncDataKey`) before upload
  (`src/services/sync/crypto.ts`)
- [x] 11.5 Sync status UI (last sync, pending, error, toggle) (`SyncSettingsCard.tsx`,
  `useSync.ts`, `SyncProvider.tsx`, wired into Settings)
- [x] 11.6 Conflict + idempotency tests; offline queue test
  (`src/services/sync/__tests__/{conflicts,service,client,crypto}.test.ts`)
- [x] 11.7 RevenueCat webhook → DO entitlement cache (`cloudflare/src/index.ts` webhook handler +
  `SyncDo` cache; client pulls entitlement in `syncNow` and links `setAppUserId` to the sync user id)

## Phase 12 — Widget, Notifications Polish, Deep Links

- [x] 12.1 Android home widget data layer (balance + quick add) — `buildWidgetPayload` pure builder +
  refresh-on-data-change snapshot (`src/services/widget/{data,service}.ts`, `WidgetProvider`,
  `useWidgetData`, Pro-gated `WidgetSettingsCard`); native widget view deferred (needs
  `react-native-android-widget` + config plugin + prebuild), like the deferred XLSX import
- [x] 12.2 Deep links: `tapbudget://add`, `tapbudget://transaction/{id}`, notification taps
  (`src/lib/deep-links.ts`, `src/store/deep-link.ts`, `useDeepLinkListener`, `transaction/[id]` route)
- [x] 12.3 Notification permission request in context + recurring reminders wired
  (`NotificationsProvider`, `src/services/notifications/permissions.ts`, `useRecurringLifecycle`)
- [x] 12.4 Haptics + reduced-motion support (`src/lib/haptics.ts`, `useHaptic`, `useReducedMotion`,
  Accessibility settings card, haptics on the shared `Button`)
- [x] 12.5 Optional: FLAG_SECURE screenshot block setting (`expo-screen-capture` +
  `ScreenCaptureProvider` + settings toggle)

## Notes

- Commit after each task once lint/typecheck/test are green.
- Use `npm.cmd` for all npm invocations on this machine.
- Do not modify `/legacy`; do not commit secrets.
- Phase 6 charts built with `react-native-svg` (installed) instead of `react-native-gifted-charts`
  (not installed; avoids a risky native dep).
- Phase 9 receipts use `expo-image-picker` + `expo-document-picker` (installed via `expo install`).
  On-device OCR is injectable (`globalThis.__tapbudgetOcr`) — no native OCR lib bundled; falls back
  to manual receipt-text entry. Statement import is CSV-only for now (XLSX needs an XLSX lib).
- Phase 10 uses `react-native-purchases` (installed via `expo install`, v11) behind a thin
  injectable SDK seam (`setPurchasesSdk`) so entitlement flows are unit-tested with a fake SDK and
  the app works offline via a settings-cached entitlement. API key comes from `EXPO_PUBLIC_RC_API_KEY`
  (`.env` + `app.config.ts` extra). Products: `premium_monthly` / `premium_lifetime`, entitlement
  `premium`. Free limits: 3 wallets, 3 budgets, 1 goal (enforced in `src/services/premium/limits.ts`
  + `useFreeLimit`); insights drill-down and statement import are Pro-gated.
- Phase 11 uses a Cloudflare Worker in `cloudflare/` (own `package.json`/`tsconfig`, excluded from
  the app's `tsconfig`/`eslint`). Auth is capability-based: `Authorization: Bearer <userId>` where
  `userId` is the random UUID identity in SecureStore; the server stores only AES-256-GCM ciphertext.
  `EXPO_PUBLIC_SYNC_URL` points the app at the deployed worker. Cloud sync is **free** (per
  `ARCHITECTURE.md` §10) and optional — the app works fully offline without it.
- Phase 12 deep links use `expo-router`'s registered `tapbudget` scheme (`app.config.ts`), parsed by
  `src/lib/deep-links.ts`; notification taps route through `useDeepLinkListener`. Notifications are
  requested in-context after onboarding (`NotificationsProvider`) and the recurring lifecycle
  (channel + catch-up + reminders) is wired at app start. Haptics use `expo-haptics` behind
  `useHaptic` (respects reduced-motion + toggle). Screenshot blocking uses `expo-screen-capture`
  (`ScreenCaptureProvider`). The widget **data layer** is done (pure builder + refresh-on-change +
  cached payload); the actual native widget view needs `react-native-android-widget` + config plugin
  + prebuild and is deferred (like XLSX). New deps this phase: `expo-haptics`, `expo-screen-capture`.
