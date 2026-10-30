# ARCHITECTURE.md — TapBudget 2.0 (PeachX)

> System architecture for the TapBudget 2.0 rewrite.
> Stack: **React Native + Expo + TypeScript**, local-first **SQLite**, optional **Cloudflare BaaS**
> (D1 + Durable Objects), **RevenueCat** for premium.

---

## Contents

- [1. Goals & Non-Goals](#1-goals--non-goals)
- [2. High-Level Layer Diagram](#2-high-level-layer-diagram)
- [3. Technology Choices](#3-technology-choices)
- [4. Directory Structure](#4-directory-structure)
- [5. Data Flow](#5-data-flow)
- [6. Navigation](#6-navigation)
- [7. State Management Strategy](#7-state-management-strategy)
- [8. Feature Modules](#8-feature-modules)
- [9. Cloudflare BaaS (Optional)](#9-cloudflare-baas-optional)
- [10. Payments & Premium](#10-payments--premium)
- [11. Error Handling & Resilience](#11-error-handling--resilience)
- [12. Build & Release](#12-build--release)
- [13. Architecture Decision Records (ADR)](#13-architecture-decision-records-adr)

---

## 1. Goals & Non-Goals

### Goals
- Local-first, offline-capable personal finance manager (Android primary, iOS secondary).
- Blazing-fast transaction entry (< 3 seconds from app open to saved).
- Clean, bold UI via Expo UI — consistent design tokens, light/dark support.
- Secure on-device encryption of sensitive data, with optional encrypted cloud sync.
- Clear paid tier (Premium) with monthly/lifetime entitlement, enforced server-side.

### Non-Goals (for now)
- Web/desktop app (the legacy `Website/` is archived; a landing page may come later).
- Multi-currency *real-time* FX conversion (single base currency + manual rate is enough for v1).
- Full bank/UPI auto-sync for free tier (Pro-only feature, deferred).
- Native iOS-first polish (Android ships first; iOS is code-compatible).

---

## 2. High-Level Layer Diagram

```
┌───────────────────────────────────────────────────────────────────────┐
│                        UI LAYER (expo-router)                         │
│   src/app/* — file-based routes, screens, (tabs), onboarding           │
│   src/components/ui/* — design-system primitives                       │
│   src/components/feature/* — composite feature widgets                 │
└───────────────▲───────────────────────────────────┬───────────────────┘
                │                                   │
        ┌───────┴───────┐                  ┌────────▼─────────┐
        │  HOOKS + STATE │                  │  STORE (Zustand) │
        │  src/hooks     │                  │  src/store       │
        │  TanStack Query│                  │  + Query client  │
        └───────▲───────┘                  └────────▲─────────┘
                │                                   │
┌───────────────┴───────────────────────────────────▼───────────────────┐
│                       DOMAIN LAYER (features)                          │
│   src/features/* — transactions, wallets, budgets, goals, categories,  │
│   recurring, receipts, import-export, insights, settings                │
│   Pure domain logic + Zod schemas (no React, no SQL in here)           │
└───────────────▲───────────────────────────────────┬───────────────────┘
                │                                   │
        ┌───────┴───────┐                  ┌────────▼─────────┐
        │   REPOSITORIES │                 │  SERVICES         │
        │   src/db/*     │                 │  src/services/*   │
        │   SQLite CRUD  │                 │  cloud sync,       │
        │   (typed)      │                 │  payments, receipts│
        └───────▲───────┘                  └────────▲─────────┘
                │                                   │
        ┌───────┴──────────────┐         ┌──────────┴─────────────┐
        │   expo-sqlite (local) │         │  Cloudflare BaaS (opt) │
        │   encrypted at rest   │         │  D1 + Durable Objects  │
        └───────────────────────┘         └────────────────────────┘
```

---

## 3. Technology Choices

| Concern | Choice | Why |
|---------|--------|-----|
| Framework | React Native + Expo (latest SDK) | Fast dev, OTA updates, no Xcode/Android Studio gate |
| Language | TypeScript (strict) | Type safety, refactorability |
| Routing | Expo Router (file-based) | Tabs, deep links, typed routes, first-class Expo |
| UI | **Expo UI** (`@expo/ui`) + themed primitives | Native-feeling, consistent, better than hand-rolled |
| Styling | React Native StyleSheet + theme tokens | Zero CSS-in-JS runtime cost, native |
| Icons | `@expo/vector-icons` + `lucide-react-native` | Consistent iconography, tree-shakeable |
| Local DB | `expo-sqlite` (SQLite, WAL) | Local-first, fast, zero-latency |
| Encryption | `expo-crypto` + `expo-secure-store` | On-device AES-GCM for sensitive fields |
| Server state | TanStack Query | Caching, retries, optimistic updates |
| Client state | Zustand | Minimal boilerplate, selector-based |
| Forms | React Hook Form + Zod | Type-safe validation, shared schemas |
| Cloud BaaS | Cloudflare D1 + Durable Objects | SQL-compatible, edge, cheap, no infra ops |
| Payments | RevenueCat (Google Play Billing) | Cross-platform entitlements, receipt validation |
| Notifications | `expo-notifications` + expo-task-manager | Recurring txn reminders, budget alerts |
| Biometrics | `expo-local-authentication` | App lock |
| Charts | `react-native-gifted-charts` (or victory-native) | Smooth, animated, themable |
| File I/O | `expo-file-system` + `expo-sharing` | Import/export CSV/JSON/XLSX |
| Receipt scan (Pro) | Camera + Vision/ML Kit via Expo Camera | Scan receipts into transactions |
| Widget | Android App Widget via Expo Widget extension | Home screen balance + quick add |
| E2E | Maestro | Fast, YAML-based, works with Expo |

---

## 4. Directory Structure

```
src/
├── app/                      # expo-router routes
│   ├── (tabs)/
│   │   ├── index.tsx         # Home / Dashboard
│   │   ├── stats.tsx         # Insights & charts
│   │   ├── wallets.tsx       # Multi-wallet management
│   │   ├── budgets.tsx       # Budgets & health
│   │   ├── goals.tsx         # Savings goals
│   │   └── settings.tsx      # Settings / premium
│   ├── transaction/
│   │   ├── new.tsx           # Quick add (sheet or screen)
│   │   └── [id].tsx          # Detail / edit / delete
│   ├── wallet/[id].tsx
│   ├── budget/[id].tsx
│   ├── goal/[id].tsx
│   ├── onboarding/           # guided setup flow
│   │   ├── index.tsx
│   │   └── _layout.tsx
│   └── _layout.tsx           # Root providers, lock, theme, query client
├── components/
│   ├── ui/                   # Button, Card, Input, Chip, ProgressBar, Sheet…
│   └── feature/              # TransactionItem, WalletCard, BudgetHealthBar…
├── db/
│   ├── client.ts             # expo-sqlite instance + WAL pragmas
│   ├── schema.ts             # DDL + table definitions
│   ├── migrations.ts         # ordered migrations
│   ├── repositories/         # transactions.ts, wallets.ts, budgets.ts, goals.ts…
│   └── outbox.ts             # pending cloud-sync operations queue
├── features/
│   ├── transactions/         # domain logic + validation
│   ├── wallets/
│   ├── budgets/
│   ├── goals/
│   ├── categories/
│   ├── recurring/
│   ├── receipts/
│   ├── insights/
│   └── import-export/
├── hooks/                    # useTransactions, useWallets, useTheme…
├── lib/
│   ├── money.ts              # integer minor-unit math, format, currency
│   ├── date.ts               # date ranges, month math, rollover
│   ├── crypto.ts             # AES-GCM encrypt/decrypt, key mgmt
│   ├── id.ts                 # uuid / nano-id generation
│   ├── csv.ts                # CSV parse/serialize
│   └── schemas/              # Zod schemas for every input
├── services/
│   ├── sync/                 # Cloudflare D1/Durable Objects client + conflict resolver
│   ├── payments/             # RevenueCat wrapper, entitlement hooks
│   ├── notifications/
│   └── receipts/             # OCR / statement import
├── store/                    # Zustand: preferences, session, sync status
├── theme/                    # tokens.ts, useTheme.ts, spacing, typography, motion
└── types/                    # domain types + generated DB types
```

---

## 5. Data Flow

### 5.1 Read path (offline-first)
```
Screen → useQuery(feature hook) → Repository → SQLite → typed result → Zod parse → UI
```

### 5.2 Write path (optimistic + outbox)
```
User action → Zod validate → Repository.write() → SQLite transaction
                                   │
                                   └─► outbox.enqueue(op) ─► (if online & sync enabled)
                                                              Cloudflare BaaS POST
                                                              └─► on ack: mark outbox row done
```

- Writes succeed locally **even when offline**. Cloud sync is a background reconcile.
- Conflict resolution: **last-write-wins by `updatedAt`** per record, with a merge strategy for
  independent field edits. See `DATABASE.md` § Sync.

### 5.3 Entitlement path
```
Premium tap → RevenueCat.purchase → Google Play Billing → receipt → RevenueCat validates
→ app refreshes Purchases → entitlement hook → feature gate unlocks
→ Server-side: Cloudflare Durable Object verifies entitlement via RevenueCat webhook.
```

---

## 6. Navigation

- **Root:** `expo-router` Stack + providers.
- **Tabs:** `(tabs)` — Home, Stats, Wallets, Budgets, Goals, Settings (configurable order).
- **Modals:** quick-add transaction, wallet/budget/goal editors, import/export, premium upsell.
- **Deep links:** `tapbudget://add`, `tapbudget://transaction/{id}`, `tapbudget://goal/{id}`.
- **Onboarding:** gated by a first-run flag; never re-shows after completion.
- **Auth/lock:** a biometric PIN gate wraps the navigator (see `SECURITY.md`).

---

## 7. State Management Strategy

| State kind | Tool | Example |
|------------|------|---------|
| Server/cacheable | TanStack Query | transactions list, wallet balances |
| Global client | Zustand | selected wallet, currency, theme, onboarding flag |
| Form | React Hook Form | transaction form, wallet form |
| Ephemeral UI | `useState`/`useReducer` | sheet visibility, tab index |
| Persisted prefs | Zustand + `expo-sqlite`/`AsyncStorage` | theme, language, budget period |

---

## 8. Feature Modules

Each domain feature is self-contained under `src/features/<feature>/` and exports a public API
(types, hooks, schemas, components) via an `index.ts` barrel. Cross-feature dependencies are
allowed only through `src/lib` or the repository layer — never direct imports between feature
internals, to keep the dependency graph acyclic.

| Feature | Responsibility |
|---------|----------------|
| `transactions` | income/expense entries, notes, categories, tags, receipts |
| `wallets` | cash/bank/card accounts, unified balance, transfers between wallets |
| `budgets` | weekly/monthly/custom budgets per category, budget health, rollover, envelopes |
| `goals` | savings goals with progress, monthly targets, milestone celebrations |
| `categories` | user-defined + default categories, icons, ordering |
| `recurring` | scheduled transactions, reminders, auto-log |
| `insights` | stats, charts, spending breakdowns, period comparisons |
| `import-export` | CSV/JSON export, XLSX/JSON import, backup & restore |
| `receipts` | attach receipts (image), Pro: OCR scanning, statement import |

---

## 9. Cloudflare BaaS (Optional)

Used only when the user enables **Cloud Sync**. Nothing in the app requires it to function.

### 9.1 Components
- **D1** (SQLite at the edge): replicated mirror of user tables keyed by `user_id`.
- **Durable Objects** (`sync-do`): per-user coordination for conflict resolution, rate limiting,
  and premium entitlement cache.

### 9.2 API surface (REST over Workers)
```
POST   /api/v1/sync/push          # batch push {op, table, id, payload, updatedAt}
GET    /api/v1/sync/pull?since=…  # incremental pull since cursor
GET    /api/v1/entitlement        # current premium status (from RevenueCat webhook)
POST   /api/v1/backup             # full encrypted snapshot (download)
POST   /api/v1/restore            # restore from snapshot (idempotent)
```

### 9.3 Sync rules
- Payloads are **encrypted client-side** (AES-256-GCM) before upload; the server never sees plaintext.
- Only the user's own device key (held in `expo-secure-store`, wrapped by PIN/biometric) can decrypt.
- See `SECURITY.md` § Key hierarchy for the full model.

---

## 10. Payments & Premium

- **Provider:** RevenueCat (`react-native-purchases`).
- **Products:** `premium_monthly`, `premium_lifetime` (config in `store/`/RevenueCat dashboard).
- **Entitlement:** `premium`.
- **Feature gates:**
  - Free: unlimited transactions, wallets (≤3), budgets (≤3), goals (≤1), insights (basic),
    import/export CSV, local backups, cloud sync (if enabled).
  - Premium: unlimited wallets/budgets/goals, Pro insights, XLSX import, bank statement import,
    receipt OCR, automatic payment tracking (bank/UPI alerts), home widget, priority support.
- **Restore purchases:** `restorePurchases()` on settings screen.

---

## 11. Error Handling & Resilience

- **Boundaries:** React Error Boundary at root + per-feature; a friendly fallback with "Reload".
- **Offline:** TanStack Query `networkMode: 'offlineFirst'`; mutations queue to outbox.
- **Retries:** queries retry 2× with backoff; mutations surface a toast on final failure.
- **Validation:** Zod schemas produce user-facing field errors; never trust raw DB data.
- **Logging:** `src/lib/logger.ts` wraps `console`; dev = verbose, prod = warnings only.
- **Crash:** optional Sentry via `expo` (enable in prod builds only).

---

## 12. Build & Release

- **EAS profiles:** `development`, `preview`, `production` (see `eas.json`).
- **Versioning:** semver in `app.json`; EAS auto-increments build number.
- **OTA updates:** `expo-updates` for JS-only changes; native changes via store release.
- **Signing:** `keystore/` at repo root (git-ignored). Managed by EAS credentials.
- **CI:** `.github/workflows/ci.yml` — lint, typecheck, unit tests, E2E on PR.

---

## 13. Architecture Decision Records (ADR)

| # | Decision | Status |
|---|----------|--------|
| 1 | Local-first with optional cloud sync, not cloud-first | Accepted |
| 2 | Expo UI over custom component lib | Accepted |
| 3 | Money as integer minor units | Accepted |
| 4 | Cloudflare D1 + DO for sync BaaS | Accepted (optional) |
| 5 | RevenueCat for premium | Accepted |
| 6 | Client-side encryption before sync | Accepted |
| 7 | Zustand + TanStack Query (no Redux) | Accepted |
| 8 | Maestro for E2E | Accepted |
