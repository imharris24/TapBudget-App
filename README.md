# TapBudget 2.0 (PeachX)

**Money in a tap.** A local-first, privacy-first personal finance manager for Android (and iOS),
built with React Native + Expo, using the **Expo UI** design system.

This is a ground-up rewrite. The previous version is archived (read-only) in [`/legacy`](legacy/).
Only the signing `Keystore/` was retained from the old project.

---

## Table of Contents

- [About](#about)
- [Why TapBudget?](#why-tapbudget)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Free vs Premium](#free-vs-premium)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## About

TapBudget makes budgeting effortless. Track spending across multiple wallets, set budgets with
health indicators, and hit savings goals — with a single tap. Designed for **speed, privacy, and
simplicity**.

- **Target platform:** Android (Google Play), iOS-compatible
- **Monetization:** Free tier + **Premium** (monthly / lifetime)
- **Philosophy:** local-first privacy, instant usability, mindful spending
- **Reference product:** [Stack — Neo Expense Tracker](https://play.google.com/store/apps/details?id=com.textsdev.stack&hl=en)

---

## Why TapBudget?

The personal finance app market is fragmented. Existing solutions are either too complex, too
invasive, too expensive, or too slow. TapBudget solves this with:

- ⚡ **One-tap entry** — log a transaction in under 5 seconds
- 🔒 **Privacy-first** — data encrypted at rest, works fully offline
- 👛 **Multi-wallet** — cash, bank, credit card, UPI, digital — unified balance
- 🎯 **Smart budgeting** — weekly/monthly/custom budgets with health indicators
- 🥅 **Savings goals** — progress rings, monthly targets, milestones
- 📊 **Powerful insights** — category breakdowns, trends, period comparisons
- 🔁 **Recurring transactions** — bills and salaries log themselves
- 🎨 **Bold, clean UI** — Expo UI design system, light & dark mode

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native (Expo, latest SDK) |
| Language | TypeScript (strict) |
| Routing | Expo Router (file-based) |
| UI | Expo UI (`@expo/ui`) + themed primitives |
| Local DB | `expo-sqlite` (SQLite, WAL, encrypted at rest) |
| State | Zustand + TanStack Query |
| Forms | React Hook Form + Zod |
| Cloud sync (opt) | Cloudflare D1 + Durable Objects |
| Payments | RevenueCat (Google Play Billing) |
| Security | `expo-crypto`, `expo-secure-store`, `expo-local-authentication` |
| Charts | `react-native-gifted-charts` |
| Tests | Jest + `@testing-library/react-native` + Maestro (E2E) |
| Build | EAS Build / Submit |

---

## Features

### Core (Free)
- **Wallets** — cash, bank, credit card, UPI, digital; unified balance; transfers (≤ 3 wallets free)
- **Transactions** — income / expense / transfer, categories, notes, tags, receipts (image)
- **Budgets** — weekly/monthly/custom per category, budget health, rollover, envelopes (≤ 3 free)
- **Savings goals** — progress, monthly targets, milestone celebrations (≤ 1 free)
- **Insights** — period summaries, category breakdowns, trends (basic)
- **Recurring transactions** — scheduled auto-log + reminders
- **Import/Export** — CSV export, JSON backup/restore
- **App lock** — PIN + biometric, encrypted at rest
- **Notifications** — budget alerts, recurring reminders

### Premium
- Unlimited wallets, budgets, goals
- Pro insights (top merchants, filters, drill-down)
- XLSX import + bank statement import
- Receipt OCR (scan receipts into transactions)
- Automatic payment tracking (bank / UPI alerts)
- Cloud sync (encrypted, cross-device)
- Home screen widget (balance + quick add)
- Priority support

---

## Free vs Premium

| Feature | Free | Premium |
|---------|:----:|:-------:|
| Transactions (unlimited) | ✔ | ✔ |
| Wallets | 3 | Unlimited |
| Budgets | 3 | Unlimited |
| Savings goals | 1 | Unlimited |
| Insights (basic) | ✔ | ✔ |
| Insights (Pro) | — | ✔ |
| Recurring transactions | ✔ | ✔ |
| Receipts (image attach) | ✔ | ✔ |
| Receipt OCR | — | ✔ |
| Bank statement import (XLSX) | — | ✔ |
| CSV export / JSON backup | ✔ | ✔ |
| XLSX import | — | ✔ |
| Cloud sync | — | ✔ |
| Home screen widget | — | ✔ |
| Auto payment tracking | — | ✔ |

---

## Getting Started

> The project is at **Phase 0 (Bootstrap)** — see [`docs/ROADMAP.md`](docs/ROADMAP.md). The app
> skeleton is not scaffolded yet.

```bash
# 1. Install dependencies
npm install

# 2. Start the Expo dev server
npm run dev

# 3. Typecheck + lint + test
npm run typecheck
npm run lint
npm test
```

**Prerequisites:** Node 20+, npm, Android Studio/emulator (or a physical device), and EAS CLI
(`npm i -g eas-cli`) for builds.

### Environment
Copy `.env.example` → `.env` and fill in your keys (never commit real values):

| Var | Purpose |
|-----|---------|
| `EXPO_PUBLIC_RC_API_KEY` | RevenueCat client key |
| `EXPO_PUBLIC_SYNC_URL` | Cloudflare Worker URL (optional) |
| `EXPO_PUBLIC_SENTRY_DSN` | Crash reporting (prod only) |

---

## Project Structure

```
/
├── assets/                 # static assets (icons, splash, fonts)
├── docs/                   # project documentation (start here)
├── keystore/               # Android signing keystores (git-ignored)
├── legacy/                 # archived TapBudget 1.0 (read-only)
├── scripts/                # build / maintenance scripts
├── src/
│   ├── app/                # expo-router routes (file-based navigation)
│   ├── components/         # ui/ primitives + feature/ composites
│   ├── db/                 # expo-sqlite schema, migrations, repositories
│   ├── features/           # domain modules (transactions, wallets, budgets…)
│   ├── hooks/              # shared React hooks
│   ├── lib/                # pure utilities (money, date, crypto, id)
│   ├── services/           # external services (sync, payments, receipts)
│   ├── store/              # Zustand stores + Query setup
│   ├── theme/              # design tokens (colors, spacing, typography)
│   └── types/              # shared TS types + generated DB types
├── e2e/                    # Maestro E2E flows
├── app.config.ts           # Expo config
├── eas.json                # EAS build profiles
├── package.json
└── tsconfig.json
```

---

## Documentation

All planning docs live in [`/docs`](docs/):

| Doc | What it covers |
|-----|----------------|
| [`README.md`](docs/README.md) | Documentation index / entry point |
| [`AGENTS.md`](docs/AGENTS.md) | Instructions for AI coding agents in this repo |
| [`ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System architecture, layers, tech choices, ADRs |
| [`DATABASE.md`](docs/DATABASE.md) | Schema, indexes, migrations, money model, sync |
| [`DESIGN.md`](docs/DESIGN.md) | **Active** design system: Teamly-inspired tokens, typography, components, dark mode, a11y |
| [`DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Superseded design proposal (peach/neo-brutalist) — reference only |
| [`PRODUCT_REQUIREMENT_DOCUMENT.md`](docs/PRODUCT_REQUIREMENT_DOCUMENT.md) | Features, ACs, personas, free/premium matrix |
| [`SECURITY.md`](docs/SECURITY.md) | Threat model, key hierarchy, encryption, lock |
| [`TESTING.md`](docs/TESTING.md) | Jest + E2E strategy, coverage targets, CI |
| [`ROADMAP.md`](docs/ROADMAP.md) | Step-by-step plan from scratch to release |

---

## Roadmap

Built from the ground up in 15 phases (~16 weeks, 1 engineer). Current status: **Phase 0 —
Bootstrap**.

| Phase | Goal | Status |
|-------|------|:------:|
| 0 Bootstrap | Expo + TS + tooling + CI | 🔄 In progress |
| 1 Foundation | Theme, navigation, providers | ⬜ Planned |
| 2 Data layer | Schema, migrations, repositories | ⬜ Planned |
| 3 Security | Encryption, PIN + biometric lock | ⬜ Planned |
| 4 Core features | Wallets, transactions, categories | ⬜ Planned |
| 5 Budgets & goals | Budget health, savings goals | ⬜ Planned |
| 6 Insights | Stats, charts, breakdowns | ⬜ Planned |
| 7 Recurring | Auto-log + reminders | ⬜ Planned |
| 8 Import/export | CSV/JSON/XLSX | ⬜ Planned |
| 9 Receipts & Pro | OCR, statement import | ⬜ Planned |
| 10 Monetization | Premium tier | ⬜ Planned |
| 11 Cloud sync | Encrypted cross-device sync | ⬜ Planned |
| 12 Widget & polish | Home widget, deep links | ⬜ Planned |
| 13 Hardening | QA, performance, release | ⬜ Planned |
| 14 Post-launch | Auto-payment, FX, iOS, landing | ⬜ Planned |

Full details: [`docs/ROADMAP.md`](docs/ROADMAP.md).

---

## Contributing

1. Read [`docs/AGENTS.md`](docs/AGENTS.md) and [`docs/PRODUCT_REQUIREMENT_DOCUMENT.md`](docs/PRODUCT_REQUIREMENT_DOCUMENT.md) first.
2. Create a branch: `feat/<scope>-<slug>` (or `fix/…`, `chore/…`).
3. Implement small, reviewable changes with Zod validation on all inputs.
4. Add tests (see [`docs/TESTING.md`](docs/TESTING.md)).
5. Run `npm run lint && npm run typecheck && npm test` before opening a PR.

> Do **not** modify anything in `/legacy` (frozen history). Never commit secrets, keystores, or `.env`.

---

## License

TBD — proprietary / TBD pending final decision. See [`docs/`](docs/) and the old
[`legacy/PRIVACY_POLICY.md`](legacy/PRIVACY_POLICY.md) for reference.
