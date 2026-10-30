# TESTING.md — TapBudget 2.0 (PeachX)

> Testing strategy for a React Native + Expo app. Primary framework: **Jest**
> (+ `@testing-library/react-native`), with **Maestro** for E2E.

---

## Contents

- [1. Testing Goals](#1-testing-goals)
- [2. Test Pyramid](#2-test-pyramid)
- [3. Tooling Setup](#3-tooling-setup)
- [4. Unit Testing](#4-unit-testing)
- [5. Component Testing](#5-component-testing)
- [6. Integration Tests](#6-integration-tests-feature-level)
- [7. E2E (Maestro)](#7-e2e-maestro)
- [8. Performance & Reliability](#8-performance--reliability-testing)
- [9. CI Integration](#9-ci-integration-githubworkflowsciyml)
- [10. Coverage Targets](#10-coverage-targets-definition-of-done-per-pr)
- [11. Testing Caveats](#11-testing-caveats)

---

## 1. Testing Goals

- Catch regressions in money math, date logic, and sync conflict resolution (the highest-risk code).
- Verify UI behavior and accessibility without a device.
- Provide fast, deterministic feedback in CI (< 3 min for the unit suite).
- Cover the **critical user paths** with E2E on a real device/emulator before release.

---

## 2. Test Pyramid

```
        ▲  E2E (Maestro) — a few, slow, high-value
       / \     smoke flows on device
      /   \
     /     \  Component tests (RTL) — screens + primitives
    /       \
   /         \ Unit tests (Jest) — pure logic: money, dates, crypto, schemas, repositories
  /___________\  (largest volume, fastest)
```

| Layer | Tool | Location | Speed | Target coverage |
|-------|------|----------|-------|-----------------|
| Unit | Jest | `src/**/__tests__/**` | ms | Logic modules ≥ 90% |
| Component | Jest + RTL | `src/components/**/__tests__/**`, `src/app/**/__tests__/**` | ms–s | ≥ 70% overall |
| E2E | Maestro | `e2e/*.yaml` | min | Critical flows |
| Perf | React Profiler / Flipper (manual) | — | — | No dropped frames |

---

## 3. Tooling Setup

### 3.1 Jest config (`jest.config.js`)
```js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/e2e/', '/legacy/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(png|jpg|jpeg|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|expo|@expo|expo-router|@react-navigation)/)',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/index.ts',          // barrels
    '!src/app/**/_layout.tsx',   // providers
  ],
  coverageThreshold: {
    global: { branches: 70, functions: 70, lines: 70, statements: 70 },
  },
};
```

### 3.2 Jest setup (`jest.setup.ts`)
- `@testing-library/jest-native` matchers.
- Mock `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-notifications`,
  `expo-crypto`, `expo-file-system` (see `__mocks__/`).
- Mock `react-native-reanimated` per docs.
- Silence expected `console.warn` noise; fail on unexpected `console.error`.

### 3.3 Scripts (`package.json`)
```jsonc
{
  "test": "jest",
  "test:watch": "jest --watch",
  "test:coverage": "jest --coverage",
  "test:ci": "jest --ci --coverage --maxWorkers=2",
  "test:logic": "jest src/lib src/features src/db",
  "test:components": "jest src/components src/app",
  "e2e:android": "maestro test e2e"
}
```

---

## 4. Unit Testing

### 4.1 Money (`src/lib/__tests__/money.test.ts`)
| Case | Expectation |
|------|-------------|
| `toMinor('12.34')` | `1234` |
| `toMinor('0.1') + toMinor('0.2')` | `toMinor('0.3')` (no float error) |
| `toMinor('1_000.99')` | `100099` (strip separators) |
| rounding edge `0.005` | banker's-safe → integer minor |
| `formatMoney(1234, 'USD')` | `"$12.34"` |
| negative amounts | sign preserved |
| currency `INR`, `EUR`, `JPY` (0 decimals) | locale-correct decimals |

### 4.2 Dates & periods (`src/lib/__tests__/date.test.ts`)
- `startOfWeek/month/year`, `endOf...`, month arithmetic (Feb/leap years).
- Budget period range computation for weekly/monthly/custom.
- Rollover: carry unused budget into next period (with/without carry).
- Recurring next-run computation (daily/weekly/monthly/yearly, `interval`, end date).

### 4.3 Crypto (`src/lib/__tests__/crypto.test.ts`)
- Encrypt/decrypt round-trip; wrong key → throws; tampered ciphertext → throws (GCM auth).
- Key derivation is deterministic for same salt, different for different salt.
- PIN hash: matches valid PIN, rejects wrong PIN, unique salt per hash.

### 4.4 Zod schemas (`src/lib/schemas/__tests__/*`)
- Valid inputs pass; invalid amounts, negative, missing category, bad currency rejected.

### 4.5 Repositories (`src/db/repositories/__tests__/*`)
- Use `expo-sqlite` mock (in-memory).
- CRUD, soft-delete (sets `deleted_at`, excludes from lists), wallet balance aggregation,
  budget spent aggregation, transfer creates two rows atomically, recurring advance.

### 4.6 Sync conflict resolution (`src/services/sync/__tests__/*`)
- LWW picks higher `updatedAt`.
- Outbox: enqueue → drain → ack; idempotent replay doesn't duplicate.
- Offline write queues; reconnect flushes in order.

---

## 5. Component Testing

- Use `@testing-library/react-native` `render`, `fireEvent`, `waitFor`.
- Wrap in providers (`QueryClientProvider`, `ThemeProvider`, `StoreProvider`).
- **Behavioral assertions, not implementation:** query by role/label/testID; assert what the user
  sees (`getByText`, `getByLabelText`).
- **Accessibility checks:** assert `accessibilityLabel` on icon buttons, `accessible` on touchables,
  min touch target where testable.

### 5.1 Key component tests
| Component | Cases |
|-----------|-------|
| `AmountInput` | formats input, rejects invalid, currency prefix |
| `Button` | primary/secondary/danger variants, loading disables + shows spinner |
| `ProgressBar` | correct width/percent, status colors at 80/100 |
| `BudgetHealthBar` | on-track / near-limit / over-budget labels |
| `TransactionItem` | shows amount with sign & color, kind icon, note |
| `BalanceHero` | renders balance, delta up/down |
| `QuickAddSheet` | valid flow adds tx; invalid shows errors; saves once |

---

## 6. Integration Tests (feature-level)

- **Transactions flow:** add → list reflects it → edit → detail updated → delete → gone.
- **Budget flow:** set budget → log expense → health updates → near-limit notification scheduled.
- **Goals flow:** create → contribute → progress animates → 100% → celebration once.
- **Import/export:** CSV round-trip equals source; XLSX import maps + reports invalid rows.
- **Premium gating:** free limits enforced; purchasing flips gates (mocked RevenueCat).

---

## 7. E2E (Maestro)

Flows in `e2e/`, run against a dev build (`eas build --profile preview`):

| Flow | Steps |
|------|-------|
| `onboarding.yaml` | fresh install → complete setup < 60 s → lands on Home |
| `add_transaction.yaml` | Home → FAB → amount/category → save → appears in list |
| `budget_health.yaml` | set budget → add expense → health bar reflects state |
| `export.yaml` | settings → CSV export → share sheet appears |
| `premium.yaml` | settings → premium → purchase (test product) → feature unlocked |
| `lock.yaml` | set PIN → background → foreground → locked → unlock |

---

## 8. Performance & Reliability Testing

- **Cold start:** measure TTI on mid-range Android target ≤ 2 s.
- **Large dataset:** seed 5,000 tx → list renders ≤ 500 ms, scroll smooth.
- **Offline:** toggle airplane mode → add/edit/delete still work; sync resumes on reconnect.
- **Battery:** background recurring check wakes ≤ 1/day.

---

## 9. CI Integration (`.github/workflows/ci.yml`)

```yaml
steps:
  - checkout
  - setup-node (20)
  - npm ci
  - npm run lint
  - npm run typecheck
  - npm run test:ci        # unit + component, with coverage threshold
  - npm audit --audit-level=high
  - (PR) maestro e2e on emulator   # optional/scheduled
```

---

## 10. Coverage Targets (definition of done per PR)

- [ ] `npm run lint` clean.
- [ ] `npm run typecheck` clean.
- [ ] New/changed logic has tests; no regression in coverage below thresholds.
- [ ] No `console.error` in tests; no skipped (`it.skip`) tests merged.
- [ ] E2E smoke passes on the affected flow (if device available).

---

## 11. Testing Caveats

- **`expo-sqlite`** native module must be mocked for Jest; use a real in-memory SQLite in
  repository tests via the mock's adapter (or `better-sqlite3` in Node for pure logic).
- **`react-native-reanimated`** needs its Jest mock; assert final states, not intermediate animation
  frames.
- **AsyncStorage/SecureStore** mocked in-memory; clear between tests (`beforeEach`).
- **Timers:** use `jest.useFakeTimers()` for recurring/notification logic; advance and assert.
- **E2E fragility:** keep selectors stable via `testID` (add to key elements).
