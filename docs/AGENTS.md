# AGENTS.md — TapBudget 2.0 (Project "PeachX")

> Agent instructions for AI coding assistants (Kilo, Cursor, Copilot, etc.) working in this repository.
> This file is the single source of truth for *how to work* in this codebase. Read it first.

---

## Contents

- [1. Project Overview](#1-project-overview)
- [2. Golden Rules (MUST follow)](#2-golden-rules-must-follow)
- [3. Repository Layout](#3-repository-layout)
- [4. Commands](#4-commands)
- [5. Coding Conventions](#5-coding-conventions)
- [6. Feature Workflow (agents)](#6-feature-workflow-agents)
- [7. Do Not](#7-do-not)

---

## 1. Project Overview

**TapBudget 2.0** (internal codename **PeachX**) is a local-first, privacy-first personal finance
manager for Android (and iOS) built with **React Native + Expo**. It is a ground-up rewrite of the
legacy TapBudget app (now archived in `/legacy`).

- **Product goal:** track spending, manage multiple wallets, set budgets, hit savings goals — in
  seconds, with a bold, clean UI.
- **Reference product:** [Stack — Neo Expense Tracker](https://play.google.com/store/apps/details?id=com.textsdev.stack&hl=en).
- **UI approach:** Expo UI (`expo-router` + the official Expo UI component set / `@expo/ui`).
- **Backend:** local-first SQLite, with an **optional** Cloudflare BaaS (D1 + Durable Objects) for
  cloud sync and premium entitlement checks.
- **Monetization:** Free tier + **Premium** (monthly / lifetime) via RevenueCat.

---

## 2. Golden Rules (MUST follow)

1. **Read before writing.** Never edit a file you have not opened. Understand the surrounding
   imports, conventions, and types before changing anything.
2. **No stray comments.** Do not add explanatory comments unless the user explicitly asks. Code
   should be self-documenting with descriptive names.
3. **TypeScript everywhere.** All source is TypeScript. No new `.js`/`.jsx` files in `src/`.
4. **No secrets in code.** Never hard-code API keys, signing keys, or revenue-cat keys. Use
   `.env` + `app.config.ts` (Expo public env) and `expo-secure-store` for runtime secrets.
5. **Local-first is the default.** Every feature must work fully offline. Cloud sync is an
   enhancement, never a hard dependency. Never block a screen on the network.
6. **Follow the design system.** All UI must use tokens from `src/theme` and components from
   `src/components/ui`. Do not inline raw colors, spacing, or typography.
7. **Never commit** unless explicitly asked. The agent must not run `git commit` on its own.
8. **Test the change.** Run `npm run lint`, `npm run typecheck`, and relevant `npm test` before
   declaring a task complete.

---

## 3. Repository Layout

```
/
├── .github/                 # CI workflows
├── assets/                  # static assets (icons, splash, fonts)
├── docs/                    # project documentation (THIS directory)
├── keystore/                # Android signing keystores (root-level, git-ignored, NOT in repo)
├── legacy/                  # archived TapBudget 1.0 (read-only, do not modify)
├── scripts/                 # build / maintenance scripts
├── src/
│   ├── app/                 # expo-router routes (file-based navigation)
│   │   ├── (tabs)/          # main tab navigation
│   │   ├── onboarding/      # first-run flow
│   │   └── _layout.tsx      # root layout + providers
│   ├── components/
│   │   ├── ui/              # design-system primitives (Button, Card, Input…)
│   │   └── feature/         # feature-specific composite components
│   ├── db/                  # expo-sqlite schema, migrations, queries
│   ├── features/            # domain modules (transactions, wallets, budgets, goals…)
│   ├── hooks/               # shared React hooks
│   ├── lib/                 # pure utilities (date, money, crypto, id)
│   ├── services/            # external services (cloud sync, payments, receipts)
│   ├── store/               # Zustand stores + TanStack Query setup
│   ├── theme/               # design tokens (colors, spacing, typography, motion)
│   └── types/               # shared TS types + generated DB types
├── e2e/                     # Maestro / Detox E2E flows
├── app.config.ts            # Expo config (typed, env-driven)
├── eas.json                 # EAS build profiles
├── package.json
├── tsconfig.json
├── jest.config.js
└── .env.example             # documented env vars (never commit real values)
```

---

## 4. Commands

| Task | Command |
|------|---------|
| Install deps | `npm install` |
| Start dev server | `npm run dev` (alias of `npx expo start`) |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) |
| Lint | `npm run lint` (`eslint .`) |
| Unit tests | `npm test` (`jest`) |
| Watch tests | `npm run test:watch` |
| Coverage | `npm run test:coverage` |
| Logic-only tests | `npm run test:logic` (`src/lib`, `src/features`, `src/db`) |
| Component tests | `npm run test:components` (`src/components`, `src/app`) |
| CI test run | `npm run test:ci` (coverage, limited workers) |
| E2E (Android) | `npm run e2e:android` |
| Generate DB types | `npm run db:generate` — *not added yet* |
| Build (EAS) | `eas build --platform android` |
| Prebuild native | `npx expo prebuild` |

> If a command is missing in `package.json`, check the "scripts" section and run the equivalent
> `npx` invocation rather than guessing. Never invent a new script without updating this table.

---

## 5. Coding Conventions

### 5.1 Naming
- **Files:** `kebab-case.ts` / `kebab-case.tsx` for everything except `index.ts` (barrel) exports.
- **Components:** `PascalCase` file + export (`Button.tsx` exports `Button`).
- **Hooks:** `useCamelCase.ts`.
- **Types / interfaces:** `PascalCase` (`Wallet`, `Transaction`, `CreateTransactionInput`).
- **Constants:** `UPPER_SNAKE_CASE`.
- **CSS-ish style keys:** camelCase (`backgroundColor`, `paddingHorizontal`).

### 5.2 Imports
- Use `@/` path alias for `src/` (configured in `tsconfig.json` and `babel.config.js`).
- Order: external packages → `@/` internal → relative. No unused imports (lint-enforced).
- Prefer named exports; avoid `export default` except for expo-router route components.

### 5.3 State management
- **Server data:** TanStack Query (`useQuery`/`useMutation`) — cache, retry, optimistic updates.
- **Client/global UI state:** Zustand stores in `src/store`.
- **Local screen state:** React `useState` / `useReducer`.
- **Forms:** React Hook Form + Zod validation schemas (`src/lib/schemas`).

### 5.4 Data layer
- All DB access goes through `src/db` (repositories), never directly from components.
- Repositories expose typed functions; every write updates the cloud sync outbox (if enabled).
- Money is stored as **integer minor units** (cents / paise) — never `float`. See `DATABASE.md`.

### 5.5 Styling
- StyleSheet.create + theme tokens. Inline style objects are allowed only for dynamic values.
- Support both light and dark themes via `useColorScheme` + token hooks.

---

## 6. Feature Workflow (agents)

1. Read `docs/PRODUCT_REQUIREMENT_DOCUMENT.md` to understand the feature and its acceptance
   criteria (definition of done).
2. Read `docs/ARCHITECTURE.md` for the layer you're touching.
3. Create a branch: `feat/<scope>-<short-slug>` (or `fix/…`, `chore/…`).
4. Implement small, reviewable changes. Add Zod schemas for all inputs.
5. Add unit tests for pure logic and repository code; add component tests for UI.
6. Run `npm run lint && npm run typecheck && npm test`.
7. Summarize what changed and any caveats. Do **not** commit unless asked.

---

## 7. Do Not

- Do **not** modify anything in `/legacy` — it is frozen history.
- Do **not** commit `.jks`, `.keystore`, `.env`, or any real credentials.
- Do **not** add a new dependency without checking that Expo SDK supports it (use `npx expo install`).
- Do **not** introduce `any` unless strictly unavoidable (and then justify in a comment).
- Do **not** create files outside `src/`, `docs/`, `scripts/`, `e2e/` without asking.
