# tasklist.md — TapBudget 2.0 (PeachX) Task Tracker

> Working task list for Phases 2–4. Update status as tasks complete.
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

## Notes

- Commit after each task once lint/typecheck/test are green.
- Use `npm.cmd` for all npm invocations on this machine.
- Do not modify `/legacy`; do not commit secrets.
