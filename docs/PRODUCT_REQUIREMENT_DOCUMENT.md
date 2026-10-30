# PRODUCT_REQUIREMENT_DOCUMENT.md — TapBudget 2.0 (PeachX)

> Product requirements for the TapBudget 2.0 rewrite.
> Combines the proven core of TapBudget 1.0 with the feature set of the reference app
> [Stack — Neo Expense Tracker](https://play.google.com/store/apps/details?id=com.textsdev.stack&hl=en),
> on a modern **Expo UI** foundation, with a **Premium** paid tier.

---

## Contents

- [1. Vision & Positioning](#1-vision--positioning)
- [2. Target Users & Personas](#2-target-users--personas)
- [3. Product Principles](#3-product-principles)
- [4. Scope](#4-scope)
- [5. Feature Requirements](#5-feature-requirements-with-acceptance-criteria)
- [6. Non-Functional Requirements](#6-non-functional-requirements)
- [7. Metrics (KPIs)](#7-metrics-kpis)
- [8. Free vs Premium Matrix](#8-free-vs-premium-matrix)
- [9. Release Criteria](#9-release-criteria-definition-of-done-for-v10)
- [10. Open Questions / Risks](#10-open-questions--risks)

---

## 1. Vision & Positioning

### 1.1 Vision
Be the fastest, most trustworthy way for a person to understand and control their money on a phone.

### 1.2 Positioning statement
> For individuals who want clarity on their spending without complexity, **TapBudget** is a
> local-first finance manager that makes logging a transaction a one-tap action, keeps all data
> private on-device, and adds optional encrypted cloud sync — unlike bloated cloud-first apps that
> sell your data or bury you in forms.

### 1.3 Reference benchmark
Feature parity with **Stack** (multi-wallet, smart budgeting with health, encrypted storage, rich
insights, import/export, cloud sync, recurring transactions, savings goals, receipts, premium),
delivered with an Expo UI design system and a cleaner, faster entry flow.

---

## 2. Target Users & Personas

| Persona | Age | Need | Wins |
|---------|-----|------|------|
| **Aarav, the Budgeter** | 22–30 | Track every rupee, stay within monthly budgets | Fast entry, budget health alerts |
| **Meera, the Saver** | 28–40 | Multiple accounts (bank, UPI, cards) + savings goals | Multi-wallet total, goal progress |
| **Rohan, the Freelancer** | 25–38 | Irregular income, expense categories, exports for taxes | CSV/XLSX export, income tracking, insights |
| **Sana, the Privacy-first** | 24–45 | Doesn't trust cloud apps with finances | Local-first + encryption + PIN/biometric lock |
| **Dev, the Power User (Premium)** | 26–45 | Receipts, statements, automation | Receipt OCR, statement import, auto-payment tracking |

---

## 3. Product Principles

1. **Entry in seconds** — log a transaction in ≤ 3 taps / < 5 seconds from Home.
2. **Private by default** — works fully offline; data encrypted at rest.
3. **Never block on the network** — cloud sync is a background enhancement.
4. **Bold but calm UI** — high contrast, minimal noise, meaningful color only.
5. **Money is math you can trust** — integer minor units, deterministic, tested.
6. **Free tier is genuinely useful** — premium adds power, not gating of basics.

---

## 4. Scope

### 4.1 In scope (v1.0 launch)
- Onboarding (guided setup, < 1 minute), app lock (PIN + biometric).
- Wallets (cash, bank, credit card, UPI, digital) with unified balance + transfers.
- Transactions (expense / income / transfer), categories, notes, tags, receipts (image).
- Budgets (weekly / monthly / custom) per category, budget health, rollover, envelopes.
- Savings goals with progress + monthly targets + milestone celebration.
- Recurring transactions + reminders + auto-log.
- Insights: period summaries, category breakdowns, trend charts.
- Import / Export: CSV export, JSON backup/restore, XLSX & JSON import.
- Settings: currency, theme, wallet management, data management.
- Premium tier (monthly + lifetime) via RevenueCat.
- Home screen widget (Android) — balance + quick add.
- Notifications for recurring items and budget warnings.

### 4.2 In scope (post-launch / Pro)
- Automatic payment tracking from bank & UPI alerts (Pro).
- Receipt OCR (Pro).
- Bank statement import (CSV/XLSX) (Pro).
- Cloud sync (D1 + Durable Objects) — optional, gated by premium in v1, may become free later.
- Multi-currency with manual rates; live FX (deferred).

### 4.3 Out of scope
- Real-time bank API aggregation (Plaid/Open Banking) — not for v1.
- Expense splitting between users (a sibling app; not here).
- Web/desktop app; budgeting for businesses.

---

## 5. Feature Requirements (with Acceptance Criteria)

Legend: **MoSCoW** = Must / Should / Could / Won't. **Tier** = Free / Premium.

### F1. Onboarding
- **Description:** guided first-run setup: welcome → currency & locale → optional app lock (PIN +
  biometric) → seed default categories → optional sample data toggle.
- **Must.** Free.
- **AC:**
  - Completed in under 60 seconds by a first-time user.
  - Skippable at every step; defaults are sensible.
  - Never re-shows once completed (persisted flag).
  - Default categories seeded for the chosen locale.

### F2. Wallets (Multi-wallet)
- **Description:** create/manage accounts — cash, bank, credit card, UPI, digital. Unified total
  balance at the top. Transfer money between wallets.
- **Must.** Free (≤ 3 wallets free; unlimited Premium).
- **AC:**
  - Create, edit, archive, reorder wallets with name, type, icon, color, currency, opening balance.
  - Total balance = sum of all wallet balances, displayed prominently.
  - Transfer creates two linked transactions atomically (source −, destination +).
  - Credit-card wallets can display negative balance (spent vs limit) distinctly.
  - Archiving hides a wallet but keeps history.

### F3. Transactions
- **Description:** the core action. Log income, expense, or transfer in seconds. Attach category,
  note, tags, and receipt image.
- **Must.** Free.
- **AC:**
  - Amount is required, > 0, validated; kind segmented control; category required for income/expense.
  - Quick-add is reachable in ≤ 2 taps from Home (FAB or sheet).
  - A transaction can be edited and deleted (soft delete) from its detail screen.
  - List supports filtering by wallet, category, date range, kind, search text, tags.
  - Recurring-sourced transactions show a link back to the rule.
  - Amount always renders with tabular numerals and correct currency formatting.

### F4. Categories
- **Description:** user-defined categories with icon + color for income and expense.
- **Must.** Free.
- **AC:**
  - Defaults seeded on first run (locale-aware, e.g. Food, Transport, Rent, Salary).
  - Create, rename, recolor, reorder, delete (delete reassigns to "Uncategorized" or prompts).
  - Search/filter by category across transactions.

### F5. Budgets & Budget Health
- **Description:** set spending limits per category for a period (weekly/monthly/custom). Show
  "Budget Health" indicators (on-track / near-limit / over-budget). Optional rollover and envelope
  transfers.
- **Must.** Free (≤ 3 budgets; unlimited Premium).
- **AC:**
  - Budget = category + wallet (or all) + period + amount.
  - Health statuses: `on-track (<80%)`, `near-limit (80–99%)`, `over-budget (≥100%)` with distinct
    colors and labels.
  - Rollover carries unused budget into the next period (configurable on/off).
  - Envelope transfer moves remaining amount between category budgets.
  - Notification fired at 80% and 100% of a budget.

### F6. Savings Goals
- **Description:** named goals (e.g. "Emergency Fund", "New Phone") with target amount, optional
  monthly target and target date. Progress ring + milestones.
- **Must.** Free (≤ 1 goal; unlimited Premium).
- **AC:**
  - Create goal with name, target amount, optional monthly target, target date, color/icon.
  - Contribute / withdraw from a goal (optionally from a wallet) updates progress.
  - Progress ring animates to the correct percent; percent label always accurate.
  - On reaching 100%, a milestone celebration fires (once, respects reduced motion).
  - Over-contribution is allowed and shown as surplus.

### F7. Recurring Transactions
- **Description:** scheduled transactions (daily/weekly/monthly/yearly/custom) that auto-log on
  schedule, with reminders.
- **Must.** Free.
- **AC:**
  - Rule holds amount, kind, category, wallet, frequency, interval, start/end, note.
  - On app open / background task, due rules auto-log a transaction and advance `next_run_at`.
  - Manual advance ("skip this occurrence") supported.
  - Reminder notification at a configurable time before the due date.
  - Editing the rule does not rewrite past auto-logged transactions (they are independent rows).

### F8. Receipts
- **Description:** attach a photo (and in Pro, OCR-extract) receipt to a transaction.
- **Must.** Free (attach image). **Pro:** OCR + statement import.
- **AC:**
  - Attach/remove an image from the transaction detail screen.
  - Image is stored in app-private storage, referenced by `receipts.uri`.
  - **Pro only:** OCR extracts merchant + amount and pre-fills the transaction form.
  - **Pro only:** bank statement import (CSV/XLSX) maps rows to transactions with preview.

### F9. Insights (Stats)
- **Description:** visual understanding of spending. Period summaries, category breakdowns, trends.
- **Must.** Free (basic); **Pro** for deeper analytics.
- **AC:**
  - Period selector: This week / This month / This year / Custom.
  - Summary cards: Income, Expense, Net (with delta vs previous period).
  - Category breakdown: bar/donut chart + ranked list with percentages.
  - Trend: line chart of daily/weekly spending over the period.
  - Top categories and top merchants (Pro).
  - Tapping a category drills into its transactions (Pro allows filters).
  - All figures match SQL aggregations (tested in unit tests).

### F10. Import / Export
- **Description:** take data in and out. CSV export, JSON backup/restore, XLSX/JSON import.
- **Must.** Free: CSV export, JSON backup/restore. **Pro:** XLSX import, statement import.
- **AC:**
  - Export transactions to CSV with a share sheet.
  - Full JSON backup (all tables + schema version) restorable idempotently.
  - Import from XLSX/JSON maps columns; invalid rows are reported, not silently dropped.
  - Import never duplicates existing ids (upsert by id).
  - Optional passphrase encryption on backups.

### F11. App Lock & Privacy
- **Description:** optional PIN + biometric lock on app open; encrypted sensitive data.
- **Must.** Free.
- **AC:**
  - Set/change/disable PIN; biometric (fingerprint/face) toggle.
  - Lock triggers on background after a configurable timeout (default 30s) or manual lock.
  - Wrong-PIN throttle with exponential backoff.
  - Sensitive DB columns encrypted at rest (see `SECURITY.md`).

### F12. Cloud Sync
- **Description:** optional, encrypted sync across devices via Cloudflare BaaS.
- **Tier:** Premium in v1 (see `ROADMAP.md`). **Should** for launch; may be gated.
- **AC:**
  - Toggle in Settings; requires account/auth (device + user ID).
  - Push is background, batched, idempotent; pull is incremental by cursor.
  - Payloads encrypted client-side before upload (server never sees plaintext).
  - Offline writes queue locally and sync when connectivity returns.
  - Conflicts resolve last-write-wins by `updated_at`.

### F13. Home Screen Widget (Android)
- **Description:** balance + quick add on the home screen.
- **Pro.**
- **AC:**
  - Widget shows total balance and last transaction; tap → open quick add.
  - Updates on data change via app widget refresh.

### F14. Premium / Monetization
- **Description:** free + premium (monthly & lifetime) via RevenueCat.
- **Must.** Free tier; Premium products.
- **AC:**
  - Products: `premium_monthly`, `premium_lifetime`, entitlement `premium`.
  - Purchase, restore, manage subscription from Settings.
  - Feature gates enforced in UI and in domain logic (defense in depth).
  - Free tier limits: 3 wallets, 3 budgets, 1 goal; basic insights; CSV export + JSON backup.
  - Premium unlocks: unlimited wallets/budgets/goals, Pro insights, XLSX/statement import, receipt
    OCR, auto-payment tracking, widget, cloud sync, priority support.

### F15. Notifications
- **Description:** reminders for recurring items, budget warnings, goal nudges.
- **Must.** Free.
- **AC:**
  - Recurring reminder at configured lead time.
  - Budget 80% / 100% alerts.
  - Notification permission requested in context, not at launch.
  - Tapping a notification deep-links to the relevant screen.

---

## 6. Non-Functional Requirements

| Category | Requirement | Target |
|----------|-------------|--------|
| Performance | Cold start to interactive | ≤ 2.0 s (mid-range Android) |
| Performance | Transaction save (tap → persisted) | ≤ 300 ms |
| Performance | Home list render 500 tx | ≤ 500 ms, no dropped frames |
| Reliability | Crash-free sessions | ≥ 99.5% |
| Offline | Core flows (add/edit/read/delete) | 100% offline-capable |
| Privacy | Sensitive data at rest | AES-256-GCM encrypted |
| Security | App lock, no plaintext secrets | PIN + biometric, SecureStore keys |
| Accessibility | Contrast, touch targets, dynamic type | WCAG AA; ≥44pt targets |
| Localization | Currency & locale | ISO 4217 + locale-aware format |
| Data integrity | Money math | Integer minor units, no float |
| Battery | Background recurring check | ≤ 1 wake/day, < 1% battery/day |
| Size | App bundle | < 40 MB (Android APK/AAB) |
| Support | Android | API 26+ (Android 8.0+) |

---

## 7. Metrics (KPIs)

| Metric | Definition | Goal |
|--------|-----------|------|
| D7 retention | users active on day 7 | ≥ 30% |
| D30 retention | active on day 30 | ≥ 12% |
| Median session | time per open | ≤ 90 s |
| Time to first tx | install → first transaction logged | ≤ 5 min |
| Tx per WAU | transactions per weekly active user | ≥ 15 |
| Premium conversion | free → paid | ≥ 4% |
| Crash-free | sessions without crash | ≥ 99.5% |

---

## 8. Free vs Premium Matrix

| Feature | Free | Premium |
|---------|:----:|:-------:|
| Transactions (unlimited) | ✔ | ✔ |
| Wallets | 3 | Unlimited |
| Budgets | 3 | Unlimited |
| Savings goals | 1 | Unlimited |
| Insights (basic) | ✔ | ✔ |
| Insights (Pro: top merchants, filters, deep drill-down) | — | ✔ |
| Recurring transactions | ✔ | ✔ |
| Receipts (image attach) | ✔ | ✔ |
| Receipt OCR | — | ✔ |
| Bank statement import (XLSX) | — | ✔ |
| CSV export / JSON backup | ✔ | ✔ |
| XLSX import | — | ✔ |
| Cloud sync | — | ✔ |
| Home screen widget | — | ✔ |
| Auto payment tracking (bank/UPI alerts) | — | ✔ |
| Priority support | — | ✔ |

---

## 9. Release Criteria (Definition of Done for v1.0)

- [ ] All **Must** features implemented and meeting their ACs.
- [ ] `npm run lint` and `npm run typecheck` clean.
- [ ] Unit test coverage ≥ 70% (logic-heavy modules ≥ 90%).
- [ ] E2E smoke: onboarding → add tx → view stats → export → premium restore.
- [ ] Crash-free ≥ 99.5% in beta cohort.
- [ ] Privacy policy + data-safety declaration updated.
- [ ] Store listing, screenshots, release notes prepared.
- [ ] Signing keystore present (`keystore/`), EAS production build green.

---

## 10. Open Questions / Risks

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Cloud sync complexity | High | Ship local-first first; sync behind flag; LWW is acceptable |
| RevenueCat dependency | Med | Abstraction `services/payments`; test entitlement locally |
| Widget (Android) native work | Med | Expo widget extension; schedule post-launch (Pro) |
| OCR accuracy (receipts) | Med | Pro-only; fallback to manual entry; show extracted text for edit |
| Bank/UPI alert access | Med | Pro-only, opt-in, platform permissions; graceful degrade |
| Scope creep | High | MoSCoW; cut `Should`/`Could` before launch |
