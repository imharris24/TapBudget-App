# ROADMAP.md — TapBudget 2.0 (PeachX)

> A collective, step-by-step roadmap to build the app from an empty repo to the final shipped
> version. Each **Phase** is a milestone with concrete deliverables and a Definition of Done.
> Follow in order; every phase is independently verifiable.

---

## Contents

- [0. Ground Rules](#0-ground-rules)
- [Phase 0 — Bootstrap](#phase-0--bootstrap-week-0)
- [Phase 1 — Foundation](#phase-1--foundation-theme-navigation-providers-week-1)
- [Phase 2 — Data Layer](#phase-2--data-layer-schema-migrations-repositories-week-12)
- [Phase 3 — Security](#phase-3--security-encryption-lock-keys-week-23)
- [Phase 4 — Core Features](#phase-4--core-features-wallets-transactions-categories-week-34)
- [Phase 5 — Budgets & Savings Goals](#phase-5--budgets--savings-goals-week-45)
- [Phase 6 — Insights & Stats](#phase-6--insights--stats-week-56)
- [Phase 7 — Recurring Transactions](#phase-7--recurring-transactions-week-6)
- [Phase 8 — Import / Export & Backup](#phase-8--import--export--backup-week-67)
- [Phase 9 — Receipts & Pro](#phase-9--receipts--pro-ocr--statement-import-week-78)
- [Phase 10 — Monetization](#phase-10--monetization-premium-week-89)
- [Phase 11 — Cloud Sync](#phase-11--cloud-sync-optional-premium-week-911)
- [Phase 12 — Widget & Polish](#phase-12--widget-notifications-polish-deep-links-week-1112)
- [Phase 13 — Hardening & Release](#phase-13--hardening-qa-release-week-1214)
- [Phase 14 — Post-Launch](#phase-14--post-launch-v11)
- [Timeline Summary](#timeline-summary)
- [Dependency Graph](#dependency-graph-critical-path)
- [Tracking](#tracking)

---

## 0. Ground Rules

- **Local-first first.** Never build a feature that *requires* the network.
- **Each phase ends green:** `npm run lint`, `npm run typecheck`, `npm test` all pass.
- **Small, reviewable PRs.** One phase = one or a few focused PRs.
- **Keystore stays at root** (`keystore/`), git-ignored, referenced by EAS credentials.
- Reference product: [Stack — Neo Expense Tracker](https://play.google.com/store/apps/details?id=com.textsdev.stack&hl=en).

---

## Phase 0 — Bootstrap (Week 0)

**Goal:** empty, buildable Expo + TypeScript project with tooling, CI, and docs wired up.

| # | Task | Notes |
|---|------|-------|
| 0.1 | `create-expo-app` (TypeScript template) | Use `npx create-expo-app@latest . --template blank-typescript` |
| 0.2 | Init `src/` layout + `@/` alias | `tsconfig.json`, `babel.config.js` |
| 0.3 | Install core deps | `expo-router`, `expo-sqlite`, `zustand`, `@tanstack/react-query`, `react-hook-form`, `zod`, `@expo/ui`, `expo-secure-store`, `expo-crypto`, `expo-local-authentication`, `expo-notifications`, `expo-file-system`, `expo-sharing`, `@expo/vector-icons`, `lucide-react-native` |
| 0.4 | ESLint + Prettier + strict TS | `npm run lint`, `npm run typecheck` |
| 0.5 | Jest + `jest-expo` + RTL setup | See `TESTING.md` |
| 0.6 | CI workflow | `.github/workflows/ci.yml` (lint, typecheck, test) |
| 0.7 | Theme tokens skeleton | `src/theme/*` per `DESIGN_SYSTEM.md` |
| 0.8 | EAS config + profiles | `eas.json`, `app.config.ts` |

**DoD:** `npx expo start` boots; lint/typecheck/test pass; docs directory present.

---

## Phase 1 — Foundation: Theme, Navigation, Providers (Week 1)

**Goal:** a themed shell with working tabs and a design-system kit.

| # | Task |
|---|------|
| 1.1 | Theme tokens: colors, spacing, typography, motion, `useTheme` |
| 1.2 | UI primitives: `Button`, `Card`, `Input`, `Chip`, `Switch`, `SegmentedControl`, `Sheet`, `Toast` |
| 1.3 | Root layout: providers (Query, Theme, Store), error boundary, splash |
| 1.4 | Tab navigation: Home, Stats, Wallets, Budgets, Goals, Settings (placeholder screens) |
| 1.5 | Design-system storybook/examples screen (dev-only) |
| 1.6 | Unit tests for primitives + token resolution (light/dark) |

**DoD:** tabs render with themed components; primitives tested; light/dark toggles correctly.

---

## Phase 2 — Data Layer: Schema, Migrations, Repositories (Week 1–2)

**Goal:** the entire DB layer is typed, tested, and ready to serve features.

| # | Task |
|---|------|
| 2.1 | `expo-sqlite` client + WAL + FK pragmas |
| 2.2 | Migration runner (`PRAGMA user_version`) |
| 2.3 | Full schema (wallets, categories, transactions, budgets, goals, recurring, receipts, settings, outbox, sync_state) per `DATABASE.md` |
| 2.4 | Repositories: wallets, categories, transactions, budgets, goals, recurring, receipts, settings, outbox |
| 2.5 | Money + date + id utilities (`src/lib`) |
| 2.6 | Zod schemas for all inputs |
| 2.7 | Repository unit tests (in-memory SQLite), including balance/budget aggregation and atomic transfer |
| 2.8 | Seed default categories (locale-aware) |

**DoD:** migrations apply cleanly from empty DB; repos tested; money math float-free.

---

## Phase 3 — Security: Encryption, Lock, Keys (Week 2–3)

**Goal:** data is encrypted at rest; app is lockable; PIN + biometric.

| # | Task |
|---|------|
| 3.1 | Key hierarchy: Device Key (SecureStore) → AEK via HKDF |
| 3.2 | DB encryption (SQLCipher) or column-level AES-256-GCM fallback |
| 3.3 | PIN setup/verify/change with scrypt hash + throttle |
| 3.4 | Biometric gate (`expo-local-authentication`) |
| 3.5 | App lock provider: idle timeout, foreground lock, manual lock |
| 3.6 | `SecurityLock`/`PinPad`/`SecuritySetup` screens + onboarding wiring |
| 3.7 | Crypto + PIN + lock unit tests |

**DoD:** fresh install → set PIN → lock triggers → unlock; DB file not readable without key.

---

## Phase 4 — Core Features: Wallets, Transactions, Categories (Week 3–4)

**Goal:** the app is genuinely usable — log and view money fast.

| # | Task |
|---|------|
| 4.1 | Wallets: list, create/edit/archive, unified balance, transfer |
| 4.2 | Categories: manage, reorder, default seed, icons/colors |
| 4.3 | Transactions: quick-add (≤ 2 taps), list w/ filters (wallet/category/range/kind/search/tags), detail/edit/delete |
| 4.4 | `BalanceHero`, `TransactionItem`, `EmptyState`, `QuickAddSheet` components |
| 4.5 | Home dashboard composition |
| 4.6 | Component + integration tests for add/edit/delete flows |

**DoD:** add a transaction in < 5 s from Home; filters work; transfer keeps balances consistent.

---

## Phase 5 — Budgets & Savings Goals (Week 4–5)

**Goal:** people can budget and save toward goals.

| # | Task |
|---|------|
| 5.1 | Budgets: create/edit (category + wallet + period + amount), health computation |
| 5.2 | `BudgetHealthBar` + statuses (on-track / near-limit / over-budget) |
| 5.3 | Rollover (carry unused into next period) + envelope transfers |
| 5.4 | Goals: create, contribute/withdraw, progress ring, milestone celebration |
| 5.5 | Budget/goal screens + tests |
| 5.6 | Notifications: budget 80%/100% alerts |

**DoD:** health reflects real spending; rollover math correct; goal reaches 100% → celebration once.

---

## Phase 6 — Insights & Stats (Week 5–6)

**Goal:** users understand where money goes.

| # | Task |
|---|------|
| 6.1 | Period summaries (income/expense/net + delta) |
| 6.2 | Category breakdown chart + ranked list |
| 6.3 | Trend line chart (daily/weekly) |
| 6.4 | Drill-down: category → filtered transactions |
| 6.5 | Charts via `react-native-gifted-charts`; theme-aware |
| 6.6 | Stats screen + tests (aggregations match SQL) |

**DoD:** figures match DB aggregations in tests; charts render in light/dark; period switching works.

---

## Phase 7 — Recurring Transactions (Week 6)

**Goal:** bills and salaries log themselves.

| # | Task |
|---|------|
| 7.1 | Recurring rule CRUD + UI |
| 7.2 | Due-job computation + `next_run_at` advance |
| 7.3 | Background check (`expo-task-manager`) + app-open catch-up |
| 7.4 | Reminder notifications with lead time |
| 7.5 | Skip-this-occurrence, edit without rewriting history |
| 7.6 | Unit tests for next-run math (daily/weekly/monthly/yearly, intervals, leap) |

**DoD:** due rule auto-logs exactly once; manual advance works; reminders fire.

---

## Phase 8 — Import / Export & Backup (Week 6–7)

**Goal:** users own their data.

| # | Task |
|---|------|
| 8.1 | CSV export + share sheet |
| 8.2 | JSON backup (full, with schema version) + restore (idempotent upsert) |
| 8.3 | JSON import |
| 8.4 | XLSX import with column mapping + invalid-row reporting (Pro) |
| 8.5 | Optional passphrase encryption on backups |
| 8.6 | Round-trip tests (CSV/JSON/XLSX) |

**DoD:** export→import round-trip preserves data; invalid rows reported, not dropped.

---

## Phase 9 — Receipts & Pro: OCR / Statement Import (Week 7–8)

**Goal:** Pro power features.

| # | Task |
|---|------|
| 9.1 | Attach receipt image to transaction (app-private storage) |
| 9.2 | Receipt viewer (zoom, delete) |
| 9.3 | Pro: receipt OCR (extract merchant + amount, pre-fill form) |
| 9.4 | Pro: bank statement import (CSV/XLSX → preview → map → create) |

**DoD:** image attach/remove; OCR pre-fill (Pro); statement import preview + commit.

---

## Phase 10 — Monetization: Premium (Week 8–9)

**Goal:** free + premium tiers, correctly enforced.

| # | Task |
|---|------|
| 10.1 | RevenueCat SDK integration (`react-native-purchases`) |
| 10.2 | Products `premium_monthly` / `premium_lifetime`, entitlement `premium` |
| 10.3 | Purchase / restore / manage UI in Settings |
| 10.4 | Feature-gate service (UI + domain enforcement) |
| 10.5 | Free-tier limits (wallets/budgets/goals/insights/import) |
| 10.6 | Premium upsell sheet (contextual) |
| 10.7 | Entitlement tests with mocked RevenueCat |

**DoD:** purchase flips gates everywhere; restore works; free limits enforced in logic, not just UI.

---

## Phase 11 — Cloud Sync (Optional, Premium) (Week 9–11)

**Goal:** encrypted, optional sync across devices via Cloudflare BaaS.

| # | Task |
|---|------|
| 11.1 | Cloudflare Worker: D1 tables mirroring local schema + `sync-do` Durable Object |
| 11.2 | API: `/sync/push`, `/sync/pull?since=`, `/entitlement`, `/backup`, `/restore` |
| 11.3 | Client sync service: outbox drain, incremental pull, LWW conflict resolution |
| 11.4 | Client-side payload encryption (AES-256-GCM, SDK) before upload |
| 11.5 | Sync status UI (last sync, pending, error, toggle) |
| 11.6 | Conflict + idempotency tests; offline queue test |
| 11.7 | RevenueCat webhook → DO entitlement cache |

**DoD:** two devices converge after sync; offline edits sync on reconnect; server never sees plaintext.

---

## Phase 12 — Widget, Notifications Polish, Deep Links (Week 11–12)

**Goal:** native polish and reach.

| # | Task |
|---|------|
| 12.1 | Android home widget (balance + quick add) via Expo widget extension (Pro) |
| 12.2 | Deep links: `tapbudget://add`, `tapbudget://transaction/{id}`, notification taps |
| 12.3 | Notification permission request in context; recurring reminders wired |
| 12.4 | Haptics + reduced-motion support |
| 12.5 | Optional: FLAG_SECURE screenshot block setting |

**DoD:** widget updates on data change; deep links resolve; notifications navigate.

---

## Phase 13 — Hardening, QA, Release (Week 12–14)

**Goal:** ship quality.

| # | Task |
|---|------|
| 13.1 | Performance: cold-start TTI ≤ 2 s, 5k-tx list ≤ 500 ms |
| 13.2 | Offline matrix: all core flows offline |
| 13.3 | Accessibility audit (contrast, targets, dynamic type, reduce motion) |
| 13.4 | E2E smoke (Maestro): onboarding, add tx, stats, export, premium, lock |
| 13.5 | Privacy policy + data-safety declaration update |
| 13.6 | Store listing: screenshots, description, release notes |
| 13.7 | EAS production build; Play internal testing → closed → production |
| 13.8 | Crash reporting (sanitized) enable; crash-free ≥ 99.5% |
| 13.9 | Version 1.0.0 tag + changelog |

**DoD:** release checklist in `PRODUCT_REQUIREMENT_DOCUMENT.md` § 9 fully met.

---

## Phase 14 — Post-Launch (v1.1+)

| Feature | Priority |
|---------|----------|
| Auto payment tracking from bank/UPI alerts (Pro) | High |
| Multi-currency with manual rates; live FX (deferred) | Medium |
| Envelope budgeting UI (visual buckets) | Medium |
| iOS parity pass + App Store release | Medium |
| Cloud sync → free tier (lower limits) | Medium |
| Marketing landing page (revive legacy `Website/`) | Low |
| Widget customization | Low |
| Widget/insight sharing (social) | Low |

---

## Timeline Summary

| Phase | Weeks | Cumulative |
|-------|-------|-----------|
| 0 Bootstrap | 0.5 | 0.5 |
| 1 Foundation | 1 | 1.5 |
| 2 Data layer | 1 | 2.5 |
| 3 Security | 1 | 3.5 |
| 4 Core features | 1.5 | 5 |
| 5 Budgets & goals | 1 | 6 |
| 6 Insights | 1 | 7 |
| 7 Recurring | 1 | 8 |
| 8 Import/export | 1 | 9 |
| 9 Receipts & Pro | 1 | 10 |
| 10 Monetization | 1 | 11 |
| 11 Cloud sync | 2 | 13 |
| 12 Widget & polish | 1 | 14 |
| 13 Hardening & release | 2 | 16 |
| **v1.0 launch** | | **~16 weeks** |

> Estimates assume 1 full-time engineer. Add a reviewer for security/payments phases.
> Cloud sync (Phase 11) is independently optional — it can slip without blocking v1.0 launch.

---

## Dependency Graph (critical path)

```
Phase 0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 13 (release)
                              └─────────► 11 (sync, optional, parallel)
                              └─────────► 12 (widget, after 4 + 10)
```

- Phase 4 (core features) is the **critical path** — everything depends on it.
- Phase 11 (sync) and Phase 12 (widget) can run in parallel after their prerequisites.
- Phase 13 is the gate; nothing ships without it.

---

## Tracking

- Maintain a task list per phase in the project tracker (e.g. GitHub Issues / project board) with
  `DoD` checkboxes. A phase is "done" only when its DoD and all tests are green.
- Update this file when phase scope or timeline changes.
