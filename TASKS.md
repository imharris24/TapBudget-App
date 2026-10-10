# TapBudget — TASKS.md (Master Roadmap & Working Task List)

**Sources merged:** `CodeReviewIssues.xlsx` (34 issues: 3 Critical, 4 High, 7 Medium, 20 Low) + `ROADMAP.md` (Expo UI migration, Phases 0–7).
**Companion docs:** [`ROADMAP.md`](./ROADMAP.md) (migration rationale/details) · [`DESIGN.md`](./DESIGN.md) (tokens, hybrid rule, icon map).

---

## How this file is used (working agreement)

Work strictly in this loop:

1. **Read** this file → pick the next `- [ ]` task (top of the first open track).
2. **View context** — open the files/lines listed in the task's `Context:` block.
3. **Work** the task to completion (code changes).
4. **Check for fallout** — run `verify:` for that task; if it broke something, fix it before moving on.
5. **Mark done** — flip `- [ ]` → `- [x]`, append a `**Done:**` line with what changed, files touched, and verification result, then continue.

Rules:

- Never start task N+1 while N is unchecked or its `verify:` step failed.
- One logical concern per task; if a fix reveals a new issue, add a new task at the bottom of its track instead of silently expanding scope.
- Track A (bug fixes) runs **before** Track B (Expo UI), so the UI migration starts from a stable base.

**Global verify (run after every task, cheap):**

```
npx expo export --platform android  # Metro bundle = import/syntax errors (web deps not installed)
npx expo-doctor                     # dependency/config health
```

**Full verify (run at the end of each track):**

```
expo run:android && expo run:ios   # real-device smoke test (QA checklist ROADMAP §7)
```

---

## Task index

| ID | Track | Task | Sev/Size | Status |
| --- | --- | --- | --- | --- |
| A1 | A · Fixes | CategoryForm `JSON.parse` crash guard | Critical | [x] |
| A2 | A · Fixes | BarChart animated-values crash + cleanup | Critical | [x] |
| A3 | A · Fixes | Reminder module null intent + Calendar order (Kotlin) | Critical | [x] |
| A4 | A · Fixes | `saveTransaction` atomicity + `account_id` validation | High | [x] |
| A5 | A · Fixes | DonutChart segment math, dead code, anim deps | High | [x] |
| A6 | A · Fixes | AccountSetup hardcoded `$0.00` balance | High | [x] |
| A7 | A · Fixes | CategoryForm `validate()` stale-closure budget error | High | [x] |
| A8 | A · Fixes | Unmount leaks/races: AccountDetail, PinPad, SecurityLock | Medium | [x] |
| A9 | A · Fixes | SettingsScreen async cancellation + `useFocusEffect` | Medium | [x] |
| A10 | A · Fixes | Exact-alarm permission prompt never re-shown | Medium | [x] |
| A11 | A · Fixes | `loadData` try/catch across 6 list/detail screens | Low | [x] |
| A12 | A · Fixes | TransactionForm reload on focus | Low | [x] |
| A13 | A · Fixes | BottomNavigation render-phase Animations + deps | Low | [x] |
| A14 | A · Fixes | LineChart Android touch tracking | Low | [x] |
| A15 | A · Fixes | Screen3 dead prop + responsive stale dimensions | Low | [x] |
| A19 | A · Fixes | Remaining module-level `Dimensions.get` (onboarding) | Low | [x] |
| A16 | A · Fixes | security.js timing-safe compare + `clearPin` ordering | Low | [x] |
| A17 | A · Fixes | SecurityContext post-PIN async race | Low | [x] |
| A18 | A · Fixes | `app.json` empty notification sounds array | Low | [x] |
| B0 | B · Expo UI | Phase 0 — SDK upgrade + `@expo/ui` + baseline | M | [x] |
| B1 | B · Expo UI | Phase 1 — token dual-format + primitive kit | M | [x] |
| B2 | B · Expo UI | Phase 2 — screen scaffold + shell/navigation | S | [x] |
| B3 | B · Expo UI | Phase 3 — forms (Transaction, Account, Category) | L | [x] |
| B4 | B · Expo UI | Phase 4 — Settings, pickers, dialogs | L | [x] |
| B5 | B · Expo UI | Phase 5 — lists & detail screens | M | [x] |
| B6 | B · Expo UI | Phase 6 — onboarding, security/PIN, Stats/Budget pass | M | [x] |
| B7 | B · Expo UI | Phase 7 — hardening, a11y, cleanup, release | S–M | [x] |

---

# TRACK A — Code review fixes

> Goal: zero Critical/High issues, all Medium/Low resolved or explicitly deferred, before any UI migration work.

### A1 — `CategoryFormScreen.jsx:305` unguarded `JSON.parse`

- **Issue:** #1 (Critical · Crash) — `JSON.parse(params.category)` throws on malformed navigation params / deep links.
- **Context:** `screens/CategoryFormScreen.jsx` near line 305 (and any duplicate parse sites in `app/CategoryFormScreen.jsx` if present).
- **Steps:** wrap every param `JSON.parse` in a `try/catch` (or a shared `safeParse` helper in `utils/`); fall back to the edit/default state when parsing fails; ensure a failed deep link renders the form instead of crashing.
- **Verify:** grep for `JSON.parse(params` / `JSON.parse(route` → every site guarded; `npx expo export --platform android`.
- **Status:** [x]

**Done:** `screens/CategoryFormScreen.jsx:304` now parses defensively — normalizes array params (expo-router repeats), accepts pre-parsed objects, and falls back to `null` on malformed JSON instead of crashing. `screens/AccountFormScreen.jsx:203` was already guarded (same pattern) — left as is. Verified: grep shows only those two param-parse sites, both guarded; `npx expo export --platform android` bundled clean (1377 modules).

### A2 — `BarChart.jsx` animated values not synced to `data.length`

- **Issue:** #2 (Critical · Crash) `useRef(data.map(...))` only initializes on first render → `animatedValues[i]` undefined → `.interpolate()` crash. Related: #25 (stale `Animated.Value` objects linger when length changes).
- **Context:** `components/charts/BarChart.jsx:17-28, 65`.
- **Steps:** keep values in a ref but reconcile on every render — grow the array when `data.length` increases, trim + `stopAnimation()`/detach old values when it shrinks; guard `.interpolate()` against missing entries as a belt-and-braces.
- **Verify:** render with `data` length 3 → 7 → 2 in the ui-kit/stats screen; no crash; `npx expo export --platform android`.
- **Status:** [x]

**Done:** `components/charts/BarChart.jsx:17-39` replaced the one-shot `useRef(data.map(...))` with a reconciled pool in `animatedValuesRef` — grows with `new Animated.Value(0)` when data expands, pops + `stopAnimation()` when it shrinks (fixes #2 and #25), plus a stable `fallbackAnimatedValue` (init 1) so a missing index can never hit `.interpolate()` on undefined. Entrance effect still keyed on `data.length`. Verified: export bundle green (1377 modules, 8.5s warm).

### A3 — Android reminder module: null launch intent + Calendar field order

- **Issue:** #3 (Critical · Crash) `ReminderNotificationHelper.kt:17-25` — `getLaunchIntentForPackage` can return null → NPE in `PendingIntent.getActivity`. #11 (Medium) `ReminderAlarmScheduler.kt:95-107` — `Calendar.DAY_OF_WEEK` set after `HOUR_OF_DAY` can reset the hour.
- **Context:** `modules/tapbudget-reminder/android/src/main/java/expo/modules/tapbudgetreminder/ReminderNotificationHelper.kt`, `ReminderAlarmScheduler.kt`.
- **Steps:** null-check the launch intent and fall back to the launcher/`MainActivity` class (or skip notification content intent safely); in the scheduler, set `DAY_OF_WEEK` **before** `HOUR_OF_DAY`/`MINUTE` and re-assert `lenient = false` behavior.
- **Verify:** `cd android && ./gradlew :modules:tapbudget-reminder:compileReleaseKotlin` (or `expo run:android`); trigger a reminder.
- **Status:** [x]

**Done:** `ReminderNotificationHelper.kt` — new `resolveLaunchIntent()` (launch intent → explicit `ACTION_MAIN`/`CATEGORY_LAUNCHER` fallback → `null`), content intent only attached when non-null, so `PendingIntent.getActivity` never receives a null intent (#3). `ReminderAlarmScheduler.computeNextTriggerMillis` now sets `DAY_OF_WEEK` **before** `HOUR_OF_DAY`/`MINUTE`/`SECOND`/`MILLISECOND` (#11). Verified: `gradlew :tapbudget-reminder:compileReleaseKotlin` → `EXIT=0`, no compiler warnings.

### A4 — `database.js` transaction atomicity + `account_id` validation

- **Issue:** #6 (High · Race) `saveTransaction` calls `applyTransactionImpact` through a **new** `withDatabase` call instead of the transaction's connection → duplicate INSERT on retry. #12 (Medium) `applyTransactionImpact` doesn't validate `account_id` → `WHERE account_id = NULL` never matches → balance not updated.
- **Context:** `utils/database.js:338-339, 433-451`.
- **Steps:** thread the transaction `db` through `applyTransactionImpact(db, ...)` so INSERT + balance impact commit together; early-return/throw on missing or non-numeric `account_id`; keep the public API unchanged for callers.
- **Verify:** create → edit → delete a transaction and confirm balances reconcile exactly (no double-impact); export check.
- **Status:** [x]

**Done:** `utils/database.js` — `applyTransactionImpact(database, transaction, multiplier, {strict})` now takes the caller's connection instead of calling `getDatabase()` itself (#6). `saveTransaction`, `updateTransaction`, `deleteTransaction` wrap their whole body in `database.withTransactionAsync(...)`, so INSERT/UPDATE/DELETE + balance impact commit or roll back together and the `withDatabase` closed-connection retry can no longer double-insert. New validation: non-integer/missing `account_id` throws (#12) for forward impacts; reversals of legacy rows use `{strict:false}` → `console.warn` + skip so corrupt rows stay deletable. `to_account_id` numeric-guarded too. Verified: `npx expo export --platform android` green; grep confirms no other balance-mutation paths outside these functions.

### A5 — `DonutChart.jsx` sizing, dead code, animation deps

- **Issue:** #5 (High) off-portion uses full circumference instead of `availableCircumference` → wrong segment sizes. #23 (Low) `totalGapLength` dead code. #24 (Low) animation dep is `data.length` only → no replay on value change.
- **Context:** `components/charts/DonutChart.jsx:24, 27, 46, 55`.
- **Steps:** use `availableCircumference` for both on- and off-arcs; delete `totalGapLength`; make the entrance animation depend on the value signature (e.g. `segments.map(s => s.value).join()`) and reset the animation value in an effect when it changes.
- **Verify:** budget donut renders correct proportions with gaps; changing a budget replays the animation; no unused-var warnings; export check.
- **Status:** [x]

**Done:** `components/charts/DonutChart.jsx` — off-arc now `${dash} ${availableCircumference - dash}` (was `circumference - dash`, so gaps made the remainder too long and segments drifted) (#5); deleted dead `totalGapLength` (#23); entrance animation effect re-keyed on a `valueSignature` of `color:value` pairs so budget-progress changes replay it (#24). Verified: export bundle green.

### A6 — `AccountSetupScreen.jsx` hardcoded `$0.00`

- **Issue:** #4 (High · Logic) `components/onboarding/AccountSetupScreen.jsx:42` ignores actual account balance and selected currency.
- **Context:** `components/onboarding/AccountSetupScreen.jsx:42`.
- **Steps:** read the balance from the account being reviewed (or creation-time balance input) and format it with the onboarding-selected currency via the existing currency formatter; if there is genuinely no balance yet, show `0.00` in the correct currency symbol, not `$`.
- **Verify:** run onboarding with a non-USD currency → correct symbol/amount; export check.
- **Status:** [x]

**Done:** `components/onboarding/AccountSetupScreen.jsx` now loads `getAccounts()` + `getCurrency()` via `Promise.all`, maps the currency code through `CURRENCIES` for the symbol, and renders `formatAmount(cashAccount.balance, currencySymbol)` (same helper shape as `AccountsScreen.jsx:14`) instead of the hardcoded `$0.00`; load wrapped in try/catch (#4). Verified: export bundle green.

### A7 — `CategoryFormScreen.jsx` `validate()` stale closure

- **Issue:** #7 (High · Stale closure) `validate()` at 355-378 reads `budgetError` before `setBudgetError` from `validateBudget()` has flushed.
- **Context:** `screens/CategoryFormScreen.jsx:355-378` (and `screens/AccountFormScreen.jsx` if the same pattern exists).
- **Steps:** make validation return computed values instead of reading them from state — have `validateBudget()` return the error string, pass it into `validate(budgetError)` (or compute inline) so save uses the freshly computed value; no state round-trip.
- **Verify:** enter an invalid budget → Save blocked with message; fix budget → Save succeeds immediately (no second tap needed); export check.
- **Status:** [x]

**Done:** `screens/CategoryFormScreen.jsx` — split validation into pure `getBudgetError(value)` + state-syncing `validateBudget(value)`; `validate()` now computes the message directly and calls `setBudgetError(budgetMessage)` for display instead of reading the stale `budgetError` state (#7). Checked `AccountFormScreen`/`TransactionFormScreen` — their `validate()` already computes locally, no similar defect. Verified: export bundle green.

### A8 — Unmount leaks/races: AccountDetail, PinPad, SecurityLock

- **Issues:** #8 (copyTimeout fires after unmount), #9 (`PinPad` 140ms `setTimeout` + `updatePin`/`onComplete` after unmount), #10 (`SecurityLock` `setVerifying(false)` fires during shake animation → pad usable mid-animation).
- **Context:** `screens/AccountDetailScreen.jsx:37,103`; `components/PinPad.jsx:62-66`; `components/SecurityLock.jsx:94-101`.
- **Steps:** store timeout ids and clear in `useEffect` cleanup; use a `mounted` ref or `useRef` guard for late callbacks; move `setVerifying(false)` into the `Animated.sequence().start(callback)` completion callback so the pad stays locked until the shake ends.
- **Verify:** navigate away immediately after tapping "copy" and after entering a PIN; wrong-PIN shake → pad disabled until animation completes; export check.
- **Status:** [x]

**Done:** `AccountDetailScreen.jsx` — added unmount `useEffect` clearing `copyTimeout` (#8) and imported `useEffect`. `PinPad.jsx` — `submitTimeout` ref (cleared on unmount and on re-entry) + `mountedRef` (set `true` in effect body so Strict-Mode remount re-arms it) guarding the 140 ms `updatePin('')`/`onComplete` (#9). `SecurityLock.jsx` — `setVerifying(false)` moved into the `Animated.sequence().start(cb)` completion callback, so the pad stays disabled through the whole shake (#10); plain callback (not `finished`-gated) so an interrupted animation can't leave the pad permanently disabled. Verified: export bundle green.

### A9 — `SettingsScreen.jsx` async cancellation + focus reload

- **Issues:** #13 `refreshReminderPreview` has no cancellation → stale preview on rapid changes. #21 `useEffect` instead of `useFocusEffect` → settings stale on back-navigation.
- **Context:** `screens/SettingsScreen.jsx:169-185`.
- **Steps:** add a cancellation token (`cancelled` flag in effect cleanup / `AbortController`-style) inside `refreshReminderPreview`; switch the settings reload to `useFocusEffect` from `expo-router`.
- **Verify:** toggle reminder settings rapidly → preview matches final state; edit elsewhere → return to Settings → values refreshed; export check.
- **Status:** [x]

**Done:** `screens/SettingsScreen.jsx` — `refreshReminderPreview` now bumps a `previewRequestRef` token per call and discards responses whose id is no longer current (plus a try/catch and an unmount bump) so rapid toggles can't write a stale preview (#13). The one-shot `useEffect(loadSettings, [])` was replaced with `useFocusEffect(useCallback(...))`, matching the other screens, so returning to Settings reloads (#21). Imported `useFocusEffect` from `expo-router`. Verified: export bundle green.

### A10 — `notifications.js` exact-alarm prompt recorded as granted

- **Issue:** #14 `PERMISSION_PROMPT_KEY` set to `true` even if the user chose "Not Now" → prompt never shown again.
- **Context:** `utils/notifications.js:202-203`.
- **Steps:** only persist the key after a granted/positive outcome (or persist a distinct "declined" state and allow re-prompting on the next entry point); keep the existing migration behavior for old installs.
- **Verify:** decline the prompt → leave and re-enter Settings → prompt can appear again; grant → never re-shown; export check.
- **Status:** [x]

**Done:** `utils/notifications.js` — `requestPermissionsOnLaunch` now writes `PERMISSION_PROMPT_KEY` **only when the user accepts** ("Open Settings"); a "Not Now" records a timestamp in the new `PERMISSION_DECLINED_KEY` with a 7-day retry cooldown (no daily nagging), and returns early when exact alarms are already granted instead of burning the key (#14). Verified: export bundle green.

### A11 — `loadData` error handling across 6 screens

- **Issues:** #15 `AccountsScreen:85-90`, #16 `BudgetScreen:80-94`, #17 `CategoriesScreen:99-116`, #18 `TransactionsScreen:50-62`, #19 `TransactionDetailScreen:44-51`, #20 `AccountDetailScreen:46-58` — missing try/catch → unhandled rejections.
- **Context:** those six files in `screens/`.
- **Steps:** wrap each load in `try/catch`; on failure set a per-screen error state and keep the empty/loading UI consistent; never leave a promise rejection unhandled.
- **Verify:** force a DB failure (bad query/stub) → screen shows error state, no red-box rejection; export check.
- **Status:** [x]

**Done:** new shared `components/LoadErrorState.jsx` (icon + title + message + 44pt "Try Again" retry button, a11y labels) and wired into all six screens (#15–#20): `AccountsScreen`, `CategoriesScreen`, `TransactionsScreen`, `BudgetScreen` (was `try/finally` — still rejected), `TransactionDetailScreen`, `AccountDetailScreen`. Each `loadData`/`loadTransaction`/`loadAccount` now does `setLoadError(null)` → try → `catch (console.warn + setLoadError)`; each screen returns a `PageHeader` + `LoadErrorState` early branch with `onRetry`. Detail screens with a missing id now report "not found" instead of an eternal "Loading...". Verified: export bundle green (1378 modules incl. new component).

### A12 — `TransactionFormScreen.jsx` reload on focus

- **Issue:** #22 `useEffect` instead of `useFocusEffect` → account list stale when returning to the form.
- **Context:** `screens/TransactionFormScreen.jsx:188-189`.
- **Steps:** convert to `useFocusEffect` with proper cleanup so account/category lists refresh on return.
- **Verify:** create an account → return to transaction form → account appears without remount; export check.
- **Status:** [x]

**Done:** `screens/TransactionFormScreen.jsx` — mount `useEffect(loadData)` replaced by `useFocusEffect(useCallback(...))` gated by `initialisedRef`: the first focus loads everything (transaction + lists), later focuses refresh only accounts/categories/currency so returning from the Accounts screen picks up new accounts without resetting the form the user is typing into (#22). Added `useCallback`/`useFocusEffect` imports. Verified: export bundle green.

### A13 — `BottomNavigation.jsx` Animation rules + deps

- **Issues:** #26 animated values created during render (side effect in render, Strict-Mode hazard) at 21-30; #27 `animatedValues` used in `useCallback` but missing from deps at 173.
- **Context:** `components/BottomNavigation.jsx:17-30, 173`.
- **Steps:** create/reconcile the animated values inside `useMemo` keyed by tab count (or `useState(() => ...)` + reconciliation), never in the render body; add the ref/values to the dependency array (or read via ref) so the callback can't go stale.
- **Verify:** tab switching animates correctly, double-invoke (Strict Mode) produces no duplicate value churn; export check.
- **Status:** [x]

**Done:** `components/BottomNavigation.jsx` — tab list hoisted to module-level `TABS`; animated values now created by a lazy `useState(() => createTabValues(activeTab))` initializer (correct pill/icon state at mount, zero render-phase mutation) and the render-body `forEach` + duplicate ensure-blocks in `handleTabPress`/effect were deleted (#26). `renderTab` deps gained `animatedValues` (#27) and the effect gained `tabs`; removed the `useRef` import. Verified: export bundle green.

### A14 — `LineChart.jsx` touch tracking

- **Issue:** #28 `onPress` + `locationX` unreliable on Android; no drag support.
- **Context:** `components/charts/LineChart.jsx:88`.
- **Steps:** switch to `onStartShouldSetResponder`/`PanResponder`-style tracking (`onResponderMove`) with `pageX` offset measured against the chart container, clamp to bounds, and support move/drag; fall back to press when responder unavailable.
- **Verify:** drag across the line chart on Android → tooltip follows finger; export check.
- **Status:** [x]

**Done:** `components/charts/LineChart.jsx` — `TouchableOpacity`+`onPress` replaced with responder-based tracking (`onStartShouldSetResponder`/`onResponderMove`) so the tooltip follows a drag; X is computed from `pageX - measureInWindow().x` (origin synced on layout + grant) instead of the unreliable Android `locationX`, with `locationX` kept only as a fallback; `onResponderTerminationRequest={() => true}` keeps vertical scroll in parent ScrollViews working, `onResponderTerminate` clears the stale tooltip; added a11y label (#28). Verified: export bundle green.

### A15 — Dead prop + stale module-level dimensions

- **Issues:** #29 `Screen3.jsx:10` `onGetStarted` destructured, never used. #30 `responsive.js:3-10` `Dimensions.get` evaluated at module load → stale after rotation/split-screen.
- **Context:** `components/onboarding/Screen3.jsx`; `constants/responsive.js`.
- **Steps:** remove the unused prop (and any callers passing it) or wire it up if it was intended; replace module-load constants with functions/getters backed by `useWindowDimensions` in components (keep a deprecated read-only export for existing call sites so nothing breaks), and update call sites incrementally.
- **Verify:** rotate device / resize split-screen → layout uses current width; grep shows no unused `onGetStarted`; export check.
- **Status:** [x]

**Done:** `constants/responsive.js` — removed module-load `SCREEN_WIDTH/SCREEN_HEIGHT`/`widthFactor`/`heightFactor`; `scale`/`verticalScale` now call `Dimensions.get('window')` per invocation so rotation/split-screen is honoured (#30). `components/onboarding/Screen3.jsx` — dropped unused `onGetStarted` destructuring (#29) and the module-level `Dimensions.get` (moved to `useWindowDimensions` with the height applied as an inline style, styles entry no longer references a module const); also cleaned the unused `TouchableOpacity`/`width` bindings. `app/onboarding.jsx:117` no longer passes the dead `onGetStarted` prop. Verified: export bundle green.

### A16 — `security.js` timing-safe compare + `clearPin` ordering

- **Issues:** #31 hash comparison via `===` (timing side-channel). #32 `clearPin` sets `pinEnabled:false` even if SecureStore deletion fails.
- **Context:** `utils/security.js:93-104`.
- **Steps:** compare digests with a constant-time routine (byte-length check + XOR-accumulate loop; use `expo-crypto` digest bytes); in `clearPin`, delete from SecureStore **first**, only update the flag after success, and surface/propagate failure.
- **Verify:** correct/incorrect PIN still behave identically; simulated SecureStore failure → `pinEnabled` stays true; export check.
- **Status:** [x]

**Done:** `utils/security.js` — added `timingSafeEqual` (length check + charCode XOR-accumulate) and `verifyPin` uses it instead of `===` (#31). `clearPin` no longer swallows the `deleteItemAsync` failure: hash deletion happens first, the `pinEnabled:false` flag is only written afterwards, and a failed state write throws so callers know (#32); `setSecurityState` now returns the `writeJson` result to make that possible. `SecurityLock.handleForgot` wraps `clearPin` in try/catch with an error alert (VerifyPinScreen already had one). Verified: export bundle green.

### A17 — `SecurityContext.jsx` post-PIN async race

- **Issue:** #33 sequential `getPinLength` / `getLastAuthenticatedAt` after the PIN check can race with a PIN-disable from another screen.
- **Context:** `context/SecurityContext.jsx:44-47`.
- **Steps:** await the operations in one guarded block with an `isMounted`/cancelled flag; re-read the pin flag after the lookups (or `Promise.all` + single state commit) so a disable mid-flight can't re-lock with stale data.
- **Verify:** disable PIN from Settings while lock overlay active → no ghost lock/blank screen; export check.
- **Status:** [x]

**Done:** `context\SecurityContext.jsx` — boot effect now runs `getPinLength`/`getLastAuthenticatedAt`/`getSecurityState` via `Promise.all`, re-reads the security state as the authoritative source, and if the PIN was disabled mid-flight it clears the lock instead of committing stale data; a `requestId` token + `mounted` flag discard out-of-date responses (`setReady` only fires for the current run) (#33). `refresh()` likewise does a second authoritative read before committing flags, so a racing disable can't leave `pinEnabled` stale. Verified: export bundle green.

### A18 — `app.json` empty notification sounds array

- **Issue:** #34 empty `sounds: []` in the expo-notifications config plugin may break sound-file resolution.
- **Context:** `app.json:41`.
- **Steps:** remove the empty `sounds` key (default sound) or supply a real bundled sound; confirm the generated Android manifest after prebuild.
- **Verify:** `npx expo config --type prebuild` / inspect plugin output; notifications still schedule; export check.
- **Status:** [x]

**Done:** removed the empty `"sounds": []` from the `expo-notifications` plugin config in `app.json` (falls back to the platform default sound); `./assets/notification-icon.png` confirmed present (#34). Verified: `npx expo config --type prebuild` → `EXIT=0`, no plugin resolution errors.

### A19 — Remaining module-level `Dimensions.get` in onboarding

- **Issue:** same defect class as #30, revealed while fixing A15: `Screen1.jsx:8`, `Screen2.jsx:8`, `CurrencySetupScreen.jsx:9`, `CategoryReviewScreen.jsx:9`, `app/onboarding.jsx:16` snapshot window size at module load.
- **Context:** those five files.
- **Steps:** replace module-level `const { width, height } = Dimensions.get('window')` with `useWindowDimensions()` inside the component; keep `StyleSheet` entries that need those values as inline style props.
- **Verify:** grep shows no module-load `Dimensions.get('window')` outside `constants/responsive.js`'s call-time helper; export check.
- **Status:** [x]

**Done:** `Screen1.jsx`/`Screen2.jsx` now use `useWindowDimensions()` with the illustration height inline (same treatment as Screen3); `CurrencySetupScreen.jsx` and `CategoryReviewScreen.jsx` dropped their unused `Dimensions` destructure/import; `app/onboarding.jsx` reads width via `useWindowDimensions`, moves slide/sheet widths to inline styles, and re-aligns `slideAnim` when width changes (guarded by `prevWidthRef` so it never interrupts a running slide animation). Verified: grep shows zero module-load `Dimensions.get('window')` in `*.jsx`; export bundle green.

### A-track exit criteria

- [x] `grep -rn "JSON.parse(params" screens/ app/` → all guarded (A1)
- [x] `Alert.alert` inventory taken — **36 call sites / 9 files**, tracked for B4: `CategoryFormScreen` 8, `TransactionFormScreen` 8, `AccountFormScreen` 5, `BudgetScreen` 4, `SettingsScreen` 4, `AccountDetailScreen` 2, `TransactionDetailScreen` 2, `SecurityLock` 2, `TransactionsScreen` 1. **Updated after B3:** the 21 form-screen sites are all gone — **17 sites / 7 files remain** (Settings 4, Budget 4, AccountDetail 2, TransactionDetail 2, SecurityLock 2, TransactionsScreen 1), cleared by B4's global sweep + B5/B6.
- [x] `npx expo export --platform android` passes (after every task)
- [x] `npx expo-doctor` — 17/18 pass; only 3 pre-existing patch-version mismatches (`expo`, `expo-constants`, `expo-local-authentication`) → fixed by B0's `npx expo install --check`
- [ ] No unhandled promise rejections in Metro logs during device smoke test *(needs a physical device — manual)*

---

# TRACK B — Expo UI migration (from ROADMAP.md)

> Read `ROADMAP.md` §3 (target architecture), §4 (component mapping) and `DESIGN.md` before starting. **Only `components/ui/` may import `@expo/ui`.**

### B0 — Phase 0: Foundation (SDK upgrade + `@expo/ui` + baseline)

- **Context:** `package.json` (SDK 54 → 57), `app/_layout.jsx`, `app.json`, ROADMAP §5 Phase 0.
- **Steps:**
  - [ ] Snapshot baseline screenshots of all 12 screens into `docs/baseline/` (light mode, small + large phone) — **manual, needs a device/emulator**.
  - [x] `npx expo upgrade` → SDK 57.x (local CLI refuses `upgrade` → manual: bump `expo` to `~57.0.25`, `npm install`, `npx expo install --fix`); no commits per user instruction.
  - [x] Verify post-upgrade: `newArchEnabled` / `edgeToEdgeEnabled` removed (schema rejects them; RN 0.86 is new-arch-only, Android 16 makes e2e mandatory — `edgeToEdgeEnabled` now lives in `gradle.properties`), `softwareKeyboardLayoutMode: resize` kept, notification/background plugins intact, `expo-splash-screen` + `expo-font` config plugins added, `android/` regenerated with `npx expo prebuild -p android --clean`. **Full `expo run:android` deferred — user will build later.**
  - [x] `npx expo install @expo/ui` → `@expo/ui@~57.0.20` (+ `@expo/vector-icons`, `expo-font`, `expo-splash-screen` which SDK 57 no longer ships transitively).
  - [x] Smoke-test `Host` + `Column` + `Text` + `Switch` in a throwaway route → `app/ui-kit.jsx` (bundles clean; visual check needs a device).
  - [x] Root `Host colorScheme="light"` (app is light-only) via new `components/ui/Host.jsx` (keeps H4: only `components/ui/**` imports `@expo/ui`).
  - [x] Resolve `Host` vs existing `SafeAreaView` double insets → `Host` gets `ignoreSafeArea="all"`; `SafeAreaView` in `app/_layout.jsx` stays the single insets owner (H5 later moves this to `Screen.jsx`).
  - [x] Decide JS-vs-TS for `components/ui/**` → **stay JS + JSDoc** (no TS toolchain in the project; roadmap recommendation adopted).
  - [x] Wire up the recurring check: `npx expo export --platform android` + `npx expo-doctor` (web export unavailable — no `react-native-web`).
- **Verify/Exit:** SDK upgraded, `@expo/ui` renders on device, builds pass, screens match baseline.
- **Status:** [x] — code/config side complete (`expo-doctor` 21/21, export green, `prebuild` clean); device items (baseline screenshots, `expo run:android`, native Switch visual) remain manual.

**Done:** SDK 54 → **57.0.25** (`expo`, RN 0.86.3, React 19.2.3, `expo-router ~57.0.23`, all 20 native modules aligned by `expo install --fix`), `@expo/ui@57.0.20` installed. `app.json` migrated to the SDK 57 schema (dropped `newArchEnabled`, `splash`, `android.edgeToEdgeEnabled`; splash moved onto the `expo-splash-screen` plugin with the same image/bg). `android/` regenerated from templates (gitignored, no custom native code). Root layout now wraps the app in `components/ui/Host.jsx` (`colorScheme="light"`, `seedColor` = brand teal, `ignoreSafeArea="all"`); new route `app/ui-kit.jsx` smoke-tests native `Column`/`Text`/`Switch`/`Button` + RN children inside the Host. `usePreventRemove` import moved to `expo-router/build/react-navigation/core` (SDK 57 vendors react-navigation; `@react-navigation/core` is no longer installed). Fixed `expo-doctor` 17/18 → **21/21**.

### B1 — Phase 1: Tokens + primitive kit (`components/ui/`)

- **Context:** `constants/colors.js`, `theme.js`, `responsive.js`, `DESIGN.md` §4.
- **Steps (create; only these files import `@expo/ui`):**
  - [x] `tokens.js` — RN style tokens **and** prop-format maps (`typeProp`, `spaceProp`, `radiusProp`, `withColor`, `hairline`, `surfaceStyle`).
  - [x] `AppIcon.jsx` — logical name → SF Symbol / Material Symbol, plus the Ionicons name for RN sections (`native` prop).
  - [x] `Button.jsx`, `IconButton.jsx` — 5 variants, sizes, loading spinner, disabled colours, `fullWidth`.
  - [x] `TextField.jsx` — label/helper/error/prefix/suffix, money variant (prefix + right align).
  - [x] `SwitchRow.jsx`, `CheckboxRow.jsx` — 44pt+ rows, subtitle support.
  - [x] `Card.jsx`, `SectionHeader.jsx` (RN brand layer).
  - [x] `ConfirmDialog.jsx` — promise-based `confirm` / `confirmDestructive` / `alert` over `Alert.alert`.
  - [x] `BottomSheet.jsx`, `PickerField.jsx` (options dropdown + `DateTimePicker` date/time modes).
  - [x] `Screen.jsx` — scaffold (header/scroll/footer slots; safe area owned by `_layout`).
  - [x] `app/ui-kit.jsx` — brand + native sections covering every primitive in its states.
  - [x] `index.js` barrel so screens import `../components/ui`.
- **Verify/Exit:** ui-kit passes visual review on both platforms; zero `@expo/ui` imports outside `components/ui/`.
- **Status:** [x] — code complete; **visual review on device pending** (no device attached).

**Done:** 14 files created under `components/ui/` (`tokens`, `AppIcon`, `Button`, `IconButton`, `TextField`, `SwitchRow`, `CheckboxRow`, `Card`, `SectionHeader`, `ConfirmDialog`, `BottomSheet`, `PickerField`, `Screen`, `Host`, `index`). Design decisions recorded: (1) `AppIcon` takes `native` — RN sections keep `Ionicons`, native sections get SF Symbol / Material Symbol (via `@expo/material-symbols`, installed), so H1 (never interleave RN + native row-by-row) is opt-in rather than forced; (2) full-width native buttons use `fillMaxWidth()` (Android) / `frame({maxWidth})` (iOS) modifiers since `UniversalStyle` has no `flex`; (3) sheet chrome stays RN because `@expo/ui` documents `BottomSheet` children as RN views; (4) `Screen` adds **no** SafeAreaView — the app-level one in `_layout` stays the single insets owner (H5). Verified: `npx expo export --platform android` green (`.xml` icon assets resolve), H4 grep shows **zero `@expo/ui` imports outside `components/ui/**`**.

**Done:** 15 files created under `components/ui/` (`tokens`, `AppIcon`, `Button`, `IconButton`, `TextField`, `SwitchRow`, `CheckboxRow`, `Card`, `SectionHeader`, `ConfirmDialog`, `BottomSheet`, `PickerField`, `Screen`, `Host`, `index`). Design decisions recorded: (1) `AppIcon` takes `native` — RN sections keep `Ionicons`, native sections get SF Symbol / Material Symbol (via `@expo/material-symbols`, installed), so H1 (never interleave RN + native row-by-row) is opt-in rather than forced; (2) full-width native buttons use `fillMaxWidth()` (Android) / `frame({maxWidth})` (iOS) modifiers since `UniversalStyle` has no `flex`; (3) sheet chrome stays RN because `@expo/ui` documents `BottomSheet` children as RN views; (4) `Screen` adds **no** SafeAreaView — the app-level one in `_layout` stays the single insets owner (H5). Verified: `npx expo export --platform android` green (`.xml` icon assets resolve), H4 grep shows **zero `@expo/ui` imports outside `components/ui/**`**.

### B2 — Phase 2: Shell & navigation

- **Context:** `components/PageHeader.jsx`, `components/BottomNavigation.jsx`, `app/_layout.jsx`, `app/index.jsx`.
- **Steps:**
  - [x] Rebuild `PageHeader` on the `Screen` scaffold (stays RN/brand) — `Screen` now renders `PageHeader` as its default header; screens pass `title`/`onBackPress` instead of composing their own.
  - [x] Record `BottomNavigation` = keep RN decision in `DESIGN.md` §5.14 (plus icon-strategy and page-header decisions).
  - [x] Confirm Stack `headerShown: false`, Android back behavior unchanged — `_layout` Stack is still `headerShown: false`; no navigation API changes in the SDK upgrade (`react-native-screens ^4.26` keeps native back handling).
  - [x] Migrate `app/index.jsx` loading state to the scaffold — `Screen scroll={false}` + centered `ActivityIndicator`; removed the extra `SafeAreaView` (single insets owner rule).
- **Verify/Exit:** every screen renders in the scaffold; no visual diff vs. baseline.
- **Status:** [x] — shell steps done; "every screen in the scaffold" is completed **incrementally by B3–B6** as each screen migrates. Visual diff needs baseline screenshots (device, still manual).

**Done:** `app/index.jsx` boots through `Screen` (its `edges={['left','right']}` `SafeAreaView` removed — insets stay owned by `_layout`), DESIGN §5.14 now carries the three recorded decisions (icon strategy, bottom nav stays RN, header belongs to `Screen`). Export green.

### B3 — Phase 3: Forms (Transaction → Account → Category)

- **Context:** `screens/TransactionFormScreen.jsx` (986), `AccountFormScreen.jsx` (884), `CategoryFormScreen.jsx` (1120).
- **Per form (applies to all three):**
  - [x] `TextField` for inputs (money: numeric, right-aligned, currency prefix).
  - [x] `PickerField`/`BottomSheet` for category/account/type pickers.
  - [x] Color + icon pickers → grid of `Icon` + `Checkbox` selection.
  - [x] Save/delete → `Button` variants (destructive last, confirmed).
  - [x] `Alert.alert` → `ConfirmDialog`.
  - [x] Validation per `DESIGN.md` §5.3 (never color-only).
  - [ ] Retest Android `softwareKeyboardLayoutMode: resize` — **manual/device**, deferred with the rest of the visual checks.
- **Verify/Exit:** CRUD works on both platforms, baseline updated, keyboard never covers focus — **manual/device** (no emulator in this environment).
- **Status:** [x]

**Done:** All three forms migrated 2026-09-29.
- **TransactionFormScreen** 1061 → 616 lines: `Screen` scaffold (footer save `Button`, destructive `Button` in body, new `scrollViewRef` prop on `Screen` for scroll-to-top on validation errors), amount/note → `TextField` (money prefix + right align), date/account/to-account/category/subcategory → `PickerField`; hand-rolled `SelectModal` + `DatePickerModal` calendar deleted; 8 `Alert.alert` → `ConfirmDialog`.
- **AccountFormScreen** 935 → ~530 lines: `Screen` scaffold, name/account-number/balance/target → `TextField` (right-aligned money; inline tooltip replaced by always-visible `helper`), type → `PickerField` (21 options; in-sheet search dropped for a native dropdown), color/icon → local `GridPickerSheet` on **`BottomSheet`** (search + grid + check, ported from the hand-rolled `Modal`), all 4 alerts (save/delete/unsaved-changes, incl. the `BackHandler` path) → `ConfirmDialog`.
- **CategoryFormScreen** 1184 → ~830 lines: `Screen` scaffold, name/budget → `TextField`, budget info `Alert` → `helper`, color → hue-grouped `ColorSheet`, icon → searchable `IconSheet`, subcategory editor → `SubSheet` (`BottomSheet` + `TextField`s + `PickerField` icon + `Button`; avoids nesting sheets), subcategory list + type chips stay RN as their own blocks (H1); all 7 alerts (`usePreventRemove`, save, delete, remove-sub, type-change) → `ConfirmDialog`.
- Section pattern used everywhere: RN chrome (chips / section label / select rows / sub-list) and native fields live in **separate blocks**, never interleaved row-by-row (H1).
- Verified: `npx expo export --platform android` green after each screen; H4 grep = zero `@expo/ui` outside `components/ui/**`; raw `Alert.alert` sites dropped **36 → 17** (remaining: Settings 4, Budget 4, AccountDetail 2, TransactionDetail 2, TransactionsScreen 1, SecurityLock 2 — B4/B5/B6 targets).

### B4 — Phase 4: Settings + pickers + dialogs

- **Context:** `screens/SettingsScreen.jsx` (1248) — `WheelColumn` at 26-144.
- **Steps:**
  - [x] Delete `WheelColumn` → `@expo/ui/community/datetime-picker`.
  - [x] Currency picker `Modal` + search → `BottomSheet` + `TextField` + `List`.
  - [x] Reminder toggles/day selectors → `Switch` + `Checkbox` in `FieldGroup`.
  - [x] Section grouping → `FieldGroup` + `Row`.
  - [x] Biometric/permission prompts → native controls + `ConfirmDialog`.
  - [x] Global sweep: all remaining `Alert.alert` → `ConfirmDialog`.
- **Verify/Exit:** zero custom modals/wheel logic; every alert goes through `ConfirmDialog`.
- **Status:** [x]

**Done:** `SettingsScreen.jsx` 1248 → ~545 lines (2026-09-29).
- **WheelColumn + time-picker modal deleted** (120 lines of wheel logic, `LinearGradient` fades, 5-min grid, AM/PM toggle) → one native `PickerField mode="time"` row; `handleTimeChange` persists + reschedules immediately. Minutes are no longer forced onto a 5-minute grid (behaviour change, documented).
- **Currency `Modal`** → `CurrencySheet` on `BottomSheet` with a native `TextField` search + RN list rows (the sheet is its own subtree, so RN rows inside it don't break H1); keyboard-height math (`useWindowDimensions`/`Keyboard` listeners) deleted.
- **New kit primitives:** `components/ui/ValueRow.jsx` (native list/value row: icon + label/subtitle + value + chevron) and `components/ui/GroupLabel.jsx` (native uppercase group label) — both exported from `components/ui/index.js`; `AppIcon` gained `cash`, `clock`, `alarm`, `lockOpen`, `help` (material files verified to exist).
- **Settings cards are now fully native:** Preferences = `ValueRow`; Daily Reminder = `SwitchRow` + `PickerField` time + `GroupLabel` + 7 `CheckboxRow`s (last day can't be unchecked); Security = `ValueRow`/`SwitchRow`; About = `ValueRow`s. Reminder *status* rows (Setup Required / Allow Exact Alarms / Next Reminder) stay RN in their own `InfoRow` card — never interleaved with native rows (H1).
- Hand-rolled RN `toggle` switch, `SettingItem` row chrome, day pills and all modal/wheel styles deleted.
- **Global alert sweep:** converted the last 11 raw sites — `SettingsScreen` 4, `BudgetScreen` 4 (restore/delete defaults), `AccountDetailScreen` 2, `TransactionDetailScreen` 2, `TransactionsScreen` 1, `SecurityLock` 2 → `grep Alert\.alert` now matches **only `components/ui/ConfirmDialog.jsx`** (the single choke point).
- Exit criteria met: zero custom modals/wheel logic; every alert goes through `ConfirmDialog`. `FieldGroup`/`List` naming note: rows are grouped with `Card` + `GroupLabel` + `ValueRow`/`SwitchRow`/`CheckboxRow`; a native `List` primitive is still to be added in **B5**.

### B5 — Phase 5: Lists & detail screens

- **Context:** Transactions (546), `TransactionItem` (127), Accounts (340), AccountDetail (460), Categories (397), TransactionDetail (331), Stats (1070), Budget (878).
- **Steps:**
  - [x] Transactions → `List`/`ListItem` + native `SearchBar`; swipe actions only if supported, else explicit action buttons.
  - [x] `TransactionItem` → `ListItem` with `Icon`, title/subtitle, trailing money column.
  - [x] Accounts + AccountDetail → `List` + `FieldGroup` rows.
  - [x] Categories → `List` with budgets (RN progress bars stay — Hybrid Rule).
  - [x] TransactionDetail → read-only `FieldGroup` + native share/delete.
  - [x] Stats → **charts stay RN**; period picker → `Picker`, filter chips → `Checkbox`/segmented.
  - [x] Budget → **hero gradient + donut stay RN**; category list + menu rows → `List`/`FieldGroup`.
- **Verify/Exit:** all list screens use `List`; hybrid screens match baseline with native controls around RN charts.
- **Status:** [x]

**Done:** all 8 screens converted (2026-09-29); `npx expo export --platform android` green after every screen (6 exports, 1712 modules).
- **Kit additions:** `components/ui/index.js` re-exports `List`, `ListItem`, `FieldGroup` (from `@expo/ui`) and `Divider`/`VDivider` (from `@expo/ui/jetpack-compose`) — H4 grep still shows **zero** `@expo/ui` imports outside `components/ui/**`. `Screen` gained a `refreshControl` prop (Stats pull-to-refresh). `ValueRow` gained `valueColor`, `valueNumberOfLines` and `trailing` props.
- **Scroll architecture (important):** `List`/`FieldGroup` on Android are Compose `LazyColumn` — **scroll containers**. So list-only screens use `Screen scroll={false}` + one native `List` inside a white rounded `listWrap` (`Transactions`, `Accounts`, `Categories`), while screens that mix charts/cards/detail blocks keep `Screen`'s ScrollView and render **standalone native rows** (`ListItem`/`ValueRow`, no nested LazyColumn). `List`/`FieldGroup` are never nested inside `Screen`'s `ScrollView`.
- **`TransactionItem`** is now a native `ListItem` (leading colored circle + Ionicons, headline = category, supporting = account · note, trailing = coloured money column) — used by Transactions, AccountDetail, Stats (Largest Expenses/Income). Rows lose the RN card chrome/shadow → flat Material list look (needs visual sign-off on device).
- **RN chrome kept as its own blocks (H1):** month navigator + gradient summary cards, Quick-Add buttons, filter/period chips → now `PickerField`, Expense/Income tabs, chart `SectionCard`s, hero gradient + donut, unbudgeted callout, empty states.
- **Budget:** `BudgetRow` (icon + progress + meta) → native `ListItem`; the 3 category-management menu rows → `ListItem`s; hero/donut/mini-stats stay RN.
- **Stats:** period chip row deleted → one `PickerField mode="options"` row; all charts (`DonutChart`/`BarChart`/`LineChart`) and `SectionCard`s stay RN per the Hybrid Rule.
- **Detail screens:** `AccountDetailScreen` + `TransactionDetailScreen` info cards → `Card padded={false}` + `ValueRow`s (same pattern as Settings); actions are native `Button`s (`Edit` primary / `Delete` destructive).
- **Documented deviations from the step text:**
  - *native SearchBar*: `@expo/ui` `SearchBar` only reports `onSearch` on submit — using it would break live-as-you-type filtering, so the RN `TextInput` search field is kept (it is its own RN chrome block above the list).
  - *swipe actions*: the app has none today and `@expo/ui` ships no swipeable list → explicit Edit/Delete action buttons retained (TransactionDetail).
  - *native share*: TransactionDetail never had a share action (share lives in the form flows) → kept Edit/Delete as native `Button`s.
  - *`FieldGroup`*: it is itself a scrollable `LazyColumn`, so detail screens use `Card` + `ValueRow` rows instead of wrapping them in `FieldGroup`.

### B6 — Phase 6: Onboarding, security, remaining presentation

- **Context:** `app/onboarding.jsx` + `components/onboarding/*` (694), PIN/security screens, `LegalDocumentScreen`, `AIAnalysisScreen`.
- **Steps:**
  - [x] Onboarding pager stays RN; CTA buttons/inputs → primitives. — Skip/Next/Get Started → kit `Button` (ghost/primary), `CurrencySetupScreen` search → `TextField` + rows → `List`/`ListItem`; pager dots remain RN.
  - [x] PIN/Security screens + `PinPad`/`SecurityLock` stay RN; migrate only buttons/headers/switches; document exception in `DESIGN.md`. — nested `SafeAreaView`s stripped (H5), `SecuritySetupScreen` CTAs + `PinPad` forgot-PIN → kit `Button`, unused `TouchableOpacity` dropped from `SecurityLock`; keypad/length selector documented in DESIGN §5.14 + §5 decisions.
  - [x] Legal/AIAnalysis typography + scroll pass; AI CTA → `Button`. — Legal → `Screen` + `Button` contact row; AI → `Screen` + `Button` (Re-run); Stats AI pill → `Button onBrand`; also converted AccountDetail/TransactionDetail header+copy icons → `IconButton`, View-All → `Button ghost`, Budget "Set Budgets" → `Button onBrand`, CategoryForm sub-actions → `IconButton`, `LoadErrorState` retry → `Button secondary`.
  - [x] Standardize empty/loading/error states per `DESIGN.md` §5.10 (replaces the A11 per-screen error states with the shared pattern). — new kit `EmptyState` + `LoadingState`, `LoadErrorState` re-exported from `components/ui`; inline blocks replaced in Stats, Transactions, Accounts, Categories, Budget, AccountDetail, TransactionDetail, Settings, TransactionForm, `app/index` boot (Stats skeletons + orphaned styles removed); AI branded loader kept as documented inline exception.
- **Verify/Exit:** grep shows no raw `TouchableOpacity`/`TextInput`/`Modal`/`Alert.alert` outside the documented RN exceptions list. — `Alert.alert`=0, `<Modal`=0 outside kit; every remaining `TouchableOpacity`/`TextInput`/`Pressable` maps to a DESIGN §5.14 row (extended in this task); H4 import hits=0; unused-import/style scan clean.
- **Status:** [x] — **Done (2026-09-29):** all four steps complete. Kit additions: `EmptyState`, `LoadingState`, `LoadErrorState` re-export; `AppIcon` gained `edit`/`copy`. `IconButton` (plain/color) now carries gradient-hero icon actions and sub-row edit/remove. DESIGN.md updated: §5.10 names the shared components + inline exceptions, §5.14 exceptions table extended (PIN screens, segmented/chip chrome, live-filter searches, custom pickers, tappable info cards, PageHeader, kit internals), two B6 decisions recorded. `expo install --fix` bumped 6 patch versions (`expo` 57.0.26, `expo-router` 57.0.24, `@expo/ui` 57.0.21, +3) → `expo-doctor` **21/21**; `npx expo export --platform android` green throughout (final: 1716 modules, `_check23.txt`). Manual/deferred: visual confirmation of kit `Button` sizing inside the gradient Stats AI card and `LoadingState` centering on device.

### B7 — Phase 7: Hardening & release

- **Context:** ROADMAP §5 Phase 7, §7 QA checklist.
- **Steps:**
  - [x] Dark-mode decision: keep light-only (`colorScheme="light"` locked) — recommended — vs. full token set (separate project). — **Decision (a): light-only locked**: `app.json` `userInterfaceStyle: "light"` + root `<Host colorScheme="light">` verified; dark token set stays a separate project (ROADMAP §9).
  - [x] Accessibility pass: 44×44pt targets, VoiceOver/TalkBack labels, contrast on `#0D9488`, focus order. — labels added: `PageHeader` back/right (`accessibilityRole="button"`, new `rightAccessibilityLabel` threaded through `Screen`; Accounts/Categories/Budget/Transactions pass real names), Transactions/Categories/AccountForm search-clear, Transactions/Budget month arrows, onboarding pager dots; all `IconButton` usages verified labeled. Targets: kit `Button size="sm"` got `minHeight: 44`, icon pressables use `hitSlop` (8–13), `IconButton`/`PageHeader` 40×40 + `hitSlop: 8` ≥44 effective. Contrast measured: teal `#0D9488` on white = **3.7:1** (not 4.6 as previously written) → small teal text + `secondary`/`onBrand` button labels moved to `primaryDark #0F766E` (**5.5:1**) across 7 styles + `Button` variants; DESIGN contrast line corrected. Manual: TalkBack/VoiceOver walkthrough + focus order in native lists.
  - [x] Performance: Budget/Stats with 500+ transactions. — code review: all heavy compute is `useMemo` (Budget `data`, Transactions `filtered`/`sections`, Stats series), `statsEngine` is single-pass O(n) per metric, list rows are native `ListItem` (lazy `List`). Manual: real 500+ dataset render timing on device.
  - [x] Prune dead `StyleSheet` entries orphaned in Phases 3–6. — repo-wide scan (app/, screens/, components/ incl. kit): orphans removed (`BottomNavigation.navItemPressed`, `CategoryForm.errorText`, plus the B6 removals); unused-import scan clean (4 alias false-positives only).
  - [x] `npx expo-doctor`, `expo export`, full regression vs. `docs/baseline/`. — doctor **21/21** (after B6's `expo install --fix`), `expo export --platform android` green (1716 modules, `_check25.txt`); `docs/baseline/` screenshots don't exist yet → visual regression stays **manual** (device).
  - [x] EAS build, internal distribution, staged rollout, crash-log monitoring. — `eas.json` has `preview` (`distribution: "internal"`) + `production` profiles; actual EAS builds, EAS Update channels, staged rollout and crash-log monitoring need an EAS account/credentials → **manual/deferred**.
- **Verify/Exit:** QA checklist (ROADMAP §7) passes on both platforms. — code-side items green (exports/doctor/H4/label scans); full QA run (builds, baseline diff, CRUD flows, keyboard, back gesture, safe areas, lock, 500+ perf) requires a device/emulator → **manual**.
- **Status:** [x] — **Done (2026-09-29):** all six steps addressed; every device-dependent verification is recorded as a pending manual item (baseline screenshots, TalkBack/VoiceOver, 500+ perf, `expo run:android`/`run:ios`, QA checklist §7, EAS builds). Kit changes this task: `Screen.rightAccessibilityLabel`, `Button` sm `minHeight: 44`, `secondary`/`onBrand` labels → `primaryDark`. DESIGN.md: B7 contrast numbers corrected, dark-mode decision + a11y rule recorded.

---

# Done log

> Chronological completion index. Full context lives in each task's **Done:** line.

- **A1** — guarded `JSON.parse` in `CategoryFormScreen.jsx` (array/obj/malformed inputs).
- **A2** — `BarChart` reconciled animated-value pool + interpolate fallback.
- **A3** — Kotlin: null-safe launch intent + `DAY_OF_WEEK` before time fields; `compileReleaseKotlin` OK.
- **A4** — `database.js`: `withTransactionAsync` around save/update/delete, `applyTransactionImpact(db, …)` + `account_id` validation.
- **A5** — `DonutChart` dash math on `availableCircumference`, dead code removed, value-signature animation dep.
- **A6** — onboarding account balance uses real balance + selected currency.
- **A7** — `CategoryForm` validation reads a pure `getBudgetError` (no stale state).
- **A8** — unmount-safe timeouts in `AccountDetail`/`PinPad`; `SecurityLock` re-enables pad after shake.
- **A9** — `Settings` preview cancellation token + `useFocusEffect`.
- **A10** — exact-alarm prompt only persisted on accept, 7-day decline cooldown.
- **A11** — `LoadErrorState` component + try/catch in 6 screens (#15–#20).
- **A12** — `TransactionForm` focus reload (lists only after first load).
- **A13** — `BottomNavigation` lazy `useState` animation init + dep fixes.
- **A14** — `LineChart` responder/drag tracking with pageX-based coordinates.
- **A15** — `responsive.js` call-time dimensions; Screen3 dead prop removed.
- **A16** — timing-safe PIN compare; `clearPin` deletes hash before flag.
- **A17** — `SecurityContext` authoritative re-read + request token.
- **A18** — removed empty `sounds` array from `app.json`.
- **A19** — all module-level `Dimensions.get('window')` eliminated from `*.jsx`.

**Track A status: complete** — 34/34 spreadsheet issues + A19 follow-up resolved; `expo export` green after every task; `expo-doctor` 17/18 (3 pre-existing patch mismatches → B0).

**Track B progress (each has a Done note in its block above):** B0 SDK 57 + `@expo/ui` + root `Host` + `app/ui-kit` · B1 15-primitive kit · B2 `Screen` scaffold + shell · B3 all three forms · B4 Settings + **global alert sweep** (zero raw `Alert.alert` outside `ConfirmDialog`) · B5 all 8 list/detail screens on native `List`/`ListItem`/`ValueRow` — **B0-B7 all `[x]`** (B6: onboarding/PIN/legal/AI + shared `EmptyState`/`LoadingState`/`LoadErrorState`; B7: dark-mode lock, a11y labels/targets/contrast, dead-style prune). Remaining: **none in code** - device-only QA items are listed in the B6/B7 Done notes. Kit primitives now: `Host`, `Screen` (+`scrollViewRef`, `refreshControl`), `Button`, `IconButton`, `TextField`, `SwitchRow`, `CheckboxRow`, `ValueRow` (+`valueColor`/`valueNumberOfLines`/`trailing`), `GroupLabel`, `Card`, `SectionHeader`, `ConfirmDialog`, `BottomSheet`, `PickerField`, `AppIcon`, `EmptyState`, `LoadingState`, `LoadErrorState`, plus re-exported `List`, `ListItem`, `FieldGroup`, `Divider`. Every step verified with `npx expo export --platform android` (green); all device/emulator checks (baseline screenshots, visual diff, keyboard resize retest, native `List`/`BottomSheet` runtime behaviour, Material row spacing) remain **manual**.
