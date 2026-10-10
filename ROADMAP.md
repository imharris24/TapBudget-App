# TapBudget — Expo UI Migration Roadmap

**Goal:** Replace hand-rolled React Native UI primitives with native `@expo/ui` components (SwiftUI on iOS, Jetpack Compose on Android) while keeping TapBudget's branded, data-dense surfaces (charts, hero cards, PIN pad) in React Native.

**Companion doc:** [`DESIGN.md`](./DESIGN.md) — tokens, component specs, icon mapping, and the rules for what goes native vs. what stays branded.

---

## 1. Why / Why now

| Today | After migration |
| --- | --- |
| Every control is a styled `View` + `TouchableOpacity` | Controls are the real OS controls (SwiftUI `Toggle`, Compose `Switch`) |
| Custom wheel picker (~140 lines of scroll-snap logic) | Native date/time/picker wheels for free |
| `Alert.alert` for all confirmations | Native alerts / dialogs with platform-correct buttons |
| ~11,000 lines of `StyleSheet` to maintain | Token-driven primitives; screens get thinner |
| Feels "web-ish" on both platforms | Settings and forms look like the rest of the OS |

`@expo/ui` is stable (universal layer shipped in SDK 56; docs currently at v57). Our project is on **SDK 54**, where only the platform-specific packages exist — so **the SDK upgrade is a hard prerequisite**, not an optional nice-to-have.

---

## 2. Current state audit

**Stack:** Expo SDK 54 · expo-router 6 · RN 0.81.5 · React 19.1 · JavaScript (no TS) · new architecture enabled · Android edge-to-edge · `userInterfaceStyle: "light"` (light-only app).

| Area | Files | Lines | Notes |
| --- | --- | --- | --- |
| Screens | 12 | ~7,264 | Heaviest: `CategoryForm` 1120, `Settings` 1176, `Stats` 1050, `TransactionForm` 986, `AccountForm` 884, `Budget` 829 |
| Shared components | 6 | ~1,047 | `BottomNavigation` 260, `SecurityLock` 240, `PinPad` 214, `TransactionItem` 115, `PageHeader` 78 |
| Onboarding | 6 | ~694 | Custom pager screens + currency/category/account setup |
| Charts | 3 | ~437 | `react-native-svg` — **no Expo UI equivalent, stays RN** |
| App routes (`app/`) | 17 | ~1,676 | Thin wrappers + PIN/security screens + `AIAnalysis` 453 |
| Design system | 3 | ~400 | `constants/colors.js`, `theme.js`, `responsive.js` |

**Primitive usage to replace** (grep across screens/components):

- `TouchableOpacity` / `Pressable` — ubiquitous (buttons, rows, chips, tabs)
- `TextInput` — forms (Transaction/Account/Category forms ≈ 3,000 lines)
- `Modal` — currency picker, reminder time, delete confirmations
- `Alert.alert` — 20+ call sites
- `ScrollView` — every screen
- `Switch`-style custom toggles — Settings
- Custom wheel picker — `SettingsScreen.jsx:26-144`
- Hand-built list rows — Transactions, Accounts, Categories

---

## 3. Target architecture

Three layers. **Every UI decision routes through the Hybrid Rule in `DESIGN.md` §3.**

```
┌───────────────────────────────────────────────────────────┐
│ 3. SCREENS (app/, screens/)                              │
│    compose layers 1 + 2; contain no raw styling          │
├───────────────────────────┬───────────────────────────────┤
│ 2. NATIVE LAYER           │ 1. BRAND LAYER (RN)          │
│    @expo/ui inside <Host> │    View/Text/TouchableOpacity│
│    forms, settings, pickers│   hero cards, charts, PIN   │
│    dialogs, lists, toggles│   pad, gradients, nav bar    │
│    → looks like the OS    │   → looks like TapBudget     │
├───────────────────────────┴───────────────────────────────┤
│ 0. TOKENS (constants/ → components/ui/tokens.js)         │
│    color · type · spacing · radius · elevation · icons   │
│    consumed as StyleSheet (layer 1) AND as props (layer 2)│
└───────────────────────────────────────────────────────────┘
```

**Critical gotcha:** `StyleSheet`/`TextStyle` do **not** apply to SwiftUI/Compose children. Tokens must exist in *two* forms — RN style objects **and** plain prop values (`fontSize`, `fontWeight`, `spacing`, `cornerRadius`). `DESIGN.md` §4 defines both from a single source.

**What stays React Native (explicitly):**
`components/charts/*` (SVG), gradient hero cards, `PinPad`, `SecurityLock`, `BottomNavigation` (Phase 6 optional review), animated backgrounds, `expo-linear-gradient` surfaces.

---

## 4. Component mapping

| Current (RN) | Target | Import source |
| --- | --- | --- |
| `TouchableOpacity` button | `Button` (variants: `primary`/`secondary`/`plain`) | `@expo/ui` |
| `TextInput` + label | `TextInput` / `TextField` | `@expo/ui` (universal), `@expo/ui/swift-ui`, `@expo/ui/jetpack-compose` |
| Custom toggle row | `Switch` | `@expo/ui` |
| `Checkbox`-like multi-select | `Checkbox` | `@expo/ui` |
| `Modal` (currency, time) | `BottomSheet` or `Picker` | `@expo/ui`, `@expo/ui/community/bottom-sheet` |
| Custom wheel picker (Settings) | `DateTimePicker` / `Picker` | `@expo/ui/community/datetime-picker`, `@expo/ui` `Picker` |
| `Alert.alert(...)` | `Alert` (iOS) / `AlertDialog` (Android) | wrapped in `components/ui/ConfirmDialog.jsx` |
| List rows + `ScrollView` | `List` / `ListItem` / `FieldGroup` + `Row` | `@expo/ui` |
| Settings groups (`SettingsScreen`) | `FieldGroup` + `Row` + `Switch` | `@expo/ui` |
| `Ionicons` | `Icon` (SF Symbol / Material Symbol) | `@expo/ui` + `components/ui/AppIcon.jsx` mapping |
| Segmented tabs (if any) | `SegmentedControl` | `@expo/ui/community/segmented-control` |
| Search field (Transactions) | `SearchBar` | `@expo/ui/jetpack-compose` / SwiftUI search modifier |
| Layout (`View` flexbox inside `Host`) | `Column` / `Row` / `Spacer` | `@expo/ui` |
| Scroll inside `Host` | `ScrollView` | `@expo/ui` |
| — | `RNHostView` for embedding RN children inside native layout | `@expo/ui` |

**Not available in Expo UI — keep RN:** SVG charts, `LinearGradient`, animated tab bar, canvas-ish visuals, custom PIN keypad.

---

## 5. Phases

> Sizes are relative effort, not dates. Each phase = 1 reviewable PR series. Do not start a phase until the previous phase's exit criteria pass on a **real device** (Expo Go is not sufficient for native-only modules once we leave the SDK's bundled versions).

| # | Phase | Size | Depends on |
| --- | --- | --- | --- |
| 0 | Foundation: SDK upgrade + install + baseline | M | — |
| 1 | Token dual-format + primitive kit (`components/ui/`) | M | 0 |
| 2 | Shell: headers, navigation, screen template | S | 1 |
| 3 | Forms (Transaction, Account, Category) | **L** | 1, 2 |
| 4 | Settings + pickers + dialogs | **L** | 1, 2 |
| 5 | Lists & detail screens (Transactions, Accounts, Categories, Detail) | M | 1, 2 |
| 6 | Onboarding, security/PIN, Stats & Budget presentation pass | M | 3–5 |
| 7 | Hardening: a11y, dark-mode decision, cleanup, release | S–M | all |

### Phase 0 — Foundation

- [ ] Snapshot baseline: record device screenshots of all 12 screens (light mode, small + large phone) into `docs/baseline/`. These are the regression oracle.
- [ ] `npx expo upgrade` → latest SDK (57.x target). Commit lockfile alone if possible.
- [ ] Verify after upgrade: `newArchEnabled`, `edgeToEdgeEnabled`, Android `softwareKeyboardLayoutMode: resize`, notification + background-task plugins, `tapbudget-reminder` local module, `expo run:android` / `run:ios` build.
- [ ] `npx expo install @expo/ui` (always install via `expo install` so the version matches the SDK).
- [ ] Smoke-test one native control on both platforms inside a throwaway route:
  ```jsx
  import { Host, Column, Text, Switch } from '@expo/ui';
  export default () => (
    <Host><Column><Text>Native?</Text><Switch /></Column></Host>
  );
  ```
- [ ] Add `colorScheme="light"` to the root `Host` (see Risks — our app is light-only but native controls follow system appearance).
- [ ] Fix `Host` safe-area interaction with the existing `SafeAreaView` in `app/_layout.jsx` (avoid double insets; Android edge-to-edge).
- [ ] Decide: stay JS or adopt TS for `components/ui/**` only. Recommendation — **stay JS**, add JSDoc types on primitive props.
- [ ] Add a `npm run typecheck`-free check you *do* run every phase: `npx expo export --platform web` (catches import/syntax errors cheaply) + `npx expo-doctor`.

**Exit:** SDK upgraded, `@expo/ui` renders a native `Switch` on both platforms, app builds and all baseline screens still match screenshots.

### Phase 1 — Tokens + primitive kit

Create `components/ui/` — the only files that import `@expo/ui` directly (screens import *these*).

- [ ] `tokens.js` — single source of truth re-exporting `constants/colors.js`, `theme.js`, plus **prop-format** token maps (`typeProp.body`, `spaceProp.md`, `radiusProp.lg`) for native children. See `DESIGN.md` §4.
- [ ] `AppIcon.jsx` — logical icon name → `{ ios: 'SF Symbol', android: 'Material Symbol' }` (mapping table in `DESIGN.md` §4.5). Screens never name platform icons directly.
- [ ] `Button.jsx`, `IconButton.jsx` — variants, loading, destructive.
- [ ] `TextField.jsx` — label, helper, error, prefix/suffix, numeric money variant.
- [ ] `SwitchRow.jsx`, `CheckboxRow.jsx` — settings-style rows.
- [ ] `Card.jsx`, `SectionHeader.jsx` — RN brand layer (documented as such).
- [ ] `ConfirmDialog.jsx` — one API over `Alert.alert` for RN-layer code and native `Alert`/`AlertDialog` inside `Host`.
- [ ] `BottomSheet.jsx` — currency picker / filter sheets.
- [ ] `PickerField.jsx` — wraps `@expo/ui/community/datetime-picker` + universal `Picker`.
- [ ] `Screen.jsx` — standard screen scaffold (header slot, scroll slot, footer slot) enforcing safe areas and `Host` placement.
- [ ] Story/route: `app/ui-kit.jsx` rendering every primitive in all states — this is the visual QA page for the rest of the migration.

**Exit:** `app/ui-kit.jsx` passes visual review on both platforms; zero `@expo/ui` imports outside `components/ui/`.

### Phase 2 — Shell & navigation

- [ ] Rebuild `PageHeader` on the `Screen` scaffold (keep RN — it's brand, but move its layout into the scaffold).
- [ ] Decide `BottomNavigation` fate: **default = keep RN** (animated, branded, works with the custom tab switcher in `app/index.jsx`). Revisit in Phase 7 only if a11y/native-feel issues surface. Record the decision in `DESIGN.md` §5.14.
- [ ] Migrate `app/_layout.jsx` Stack configuration: confirm `headerShown: false` stays (we render our own headers), verify Android back button behavior unchanged.
- [ ] Migrate `app/index.jsx` loading state to `Screen` scaffold.

**Exit:** Every screen renders inside the scaffold; no visual diff vs. baseline.

### Phase 3 — Forms (largest win, largest PR)

Order: `TransactionForm` (986) → `AccountForm` (884) → `CategoryForm` (1120).

Per form:
- [ ] Replace text inputs with `TextField` (money input: numeric keyboard, right-aligned, currency prefix).
- [ ] Replace category/account/type pickers with `PickerField` / `BottomSheet`.
- [ ] Replace the color picker and icon picker grids with `List`/grid of `Icon` + `Checkbox` selection.
- [ ] Replace save/delete buttons with `Button` variants (destructive last, confirmed).
- [ ] Replace `Alert.alert` delete confirms with `ConfirmDialog`.
- [ ] Validation messaging per `DESIGN.md` §5.3 (error state, helper text, never color-only).
- [ ] Keyboard avoidance: native text fields change keyboard behavior — retest `softwareKeyboardLayoutMode: resize` on Android.

**Exit:** All three forms create/edit/delete correctly on both platforms; baseline screenshots updated and approved; keyboard doesn't cover focused fields.

### Phase 4 — Settings + dialogs

`SettingsScreen.jsx` (1176 lines) is the poster child.

- [ ] Delete `WheelColumn` (`SettingsScreen.jsx:26-144`) → `@expo/ui/community/datetime-picker` for reminder time.
- [ ] Currency picker `Modal` + search → `BottomSheet` + `TextField` search + `List`.
- [ ] Reminder toggles / day selectors → `Switch` + `Checkbox` in `FieldGroup`.
- [ ] Section grouping → `FieldGroup` + `Row`.
- [ ] Biometric toggle, permission prompts → native controls + `ConfirmDialog`.
- [ ] Global sweep: replace remaining `Alert.alert` across all files with `ConfirmDialog`.
- [ ] Reminder-day chips → `Checkbox`/`Picker` per `DESIGN.md`.

**Exit:** Settings has zero custom modals and zero custom wheel logic; every alert in the app goes through `ConfirmDialog`.

### Phase 5 — Lists & detail

- [ ] `TransactionsScreen` (498): `List`/`ListItem`, native `SearchBar`, keep swipe actions only if supported — otherwise explicit action buttons (`DESIGN.md` §5.2 rows).
- [ ] `TransactionItem` (115) → `ListItem` with `Icon`, title/subtitle, trailing money column.
- [ ] `AccountsScreen` (296) + `AccountDetailScreen` (419): `List` + `FieldGroup` detail rows.
- [ ] `CategoriesScreen` (354): `List` with budgets; keep RN progress bars (no native equivalent) — allowed by the Hybrid Rule.
- [ ] `TransactionDetailScreen` (296): read-only `FieldGroup` + native share/delete.
- [ ] `StatsScreen` (1050): **charts stay RN**; migrate only the surrounding controls (period picker → `Picker`, filter chips → `Checkbox`/segmented).
- [ ] `BudgetScreen` (829): **hero gradient + donut stay RN**; migrate the category-budget list and menu rows to `List`/`FieldGroup`.

**Exit:** All list screens use `List`; hybrid screens (`Stats`, `Budget`) visually match baseline with native controls around RN charts.

### Phase 6 — Onboarding, security, remaining presentation

- [ ] `app/onboarding.jsx` + `components/onboarding/*` (694): pager stays RN; CTA buttons and inputs → primitives.
- [ ] `PinSetupScreen`, `ChangePinScreen`, `VerifyPinScreen`, `SecuritySetupScreen`, `PinPad`, `SecurityLock`: **keep RN** (custom keypad, animation, timing). Migrate only their buttons/headers/switches. Document the exception in `DESIGN.md`.
- [ ] `LegalDocumentScreen`, `AIAnalysisScreen`: typography/scroll pass; AI CTA → `Button` variant.
- [ ] Empty/loading/error states standardized per `DESIGN.md` §5.10 (currently duplicated per screen).

**Exit:** Grep shows no raw `TouchableOpacity`/`TextInput`/`Modal`/`Alert.alert` outside the documented RN exceptions list.

### Phase 7 — Hardening & release

- [ ] **Dark mode decision:** either (a) keep light-only and lock `colorScheme="light"` everywhere, or (b) add a full dark token set and flip `userInterfaceStyle` to `automatic`. Recommended: **(a) now, (b) as a separate project.** Half-dark is worse than light-only.
- [ ] Accessibility pass: 44×44 pt targets, VoiceOver/TalkBack labels on every icon-only button, contrast check on teal `#0D9488` on white (4.5:1 at body size), focus order in native lists.
- [ ] Performance: render times on Budget/Stats with 500+ transactions; native lists should improve scroll vs. today.
- [ ] Remove dead styles: prune `StyleSheet` entries that no longer resolve (per-file, at the end of that file's migration — do it in Phase 3–6, verify here).
- [ ] `npx expo-doctor`, `expo export`, full regression against `docs/baseline/`.
- [ ] EAS build, internal distribution, staged rollout (`eas.json` channel), monitor crash logs.

**Exit:** Release candidate passes the QA checklist in §7 on both platforms.

---

## 6. Risks & mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| SDK 54 → 57 jump breaks native modules (`tapbudget-reminder`, notifications, background task) | Build blockers | Phase 0 isolates it; upgrade is its own commit; run both platforms before touching UI |
| Native controls follow **system** dark mode in a light-only app | Ugly mixed screens | Root `Host colorScheme="light"`; verify in Phase 0 |
| Double safe-area insets (`SafeAreaView` + `Host` default) | Clipped/offset content | Test notch + Android edge-to-edge in Phase 0; pick one owner and document it in `Screen.jsx` |
| `StyleSheet` silently ignored on native children | "Styles do nothing" bugs | Only `components/ui/` imports `@expo/ui`; tokens ship prop-format; code review rule |
| Layout model differs (flexbox → `Column`/`Row` spacing) | Subtle spacing drift | Compare against `docs/baseline/` screenshots every phase |
| JS project, TS-typed library | No prop autocomplete | JSDoc on `components/ui/**`; optional later TS adoption scoped to that folder |
| `RNHostView` nesting cost / re-render churn | Jank on lists | Keep hybrid screens RN-outside, native-inside (never interleave per-row) |
| Web target (`npm run web`) | Universal components fall back to RN/`react-dom` | Treat web as best-effort; test at end of each phase, not continuously |
| Big-bang rewrite temptation | Unshippable branch | Phases 3–6 are screen-scoped, mergeable independently; app must run at every merge |

---

## 7. QA checklist (run at every phase exit)

- [ ] Builds: `expo run:android`, `expo run:ios`, `npx expo export --platform web`
- [ ] Screens match `docs/baseline/` screenshots (allowing for intended native look on controls)
- [ ] Create → edit → delete: transaction, account, category
- [ ] Settings: currency change persists, reminder fires, biometric lock works
- [ ] Keyboard: no covered fields on Android (`resize`) or iOS
- [ ] Android hardware back: dismisses sheet/dialog, then pops route, never kills app mid-form
- [ ] Safe area: notch device + small device + Android edge-to-edge
- [ ] VoiceOver/TalkBack: every icon-only control announces a name
- [ ] Security lock: background → foreground re-locks; `SecurityLock` overlay unaffected
- [ ] 500+ transactions: list scroll and Stats/Budget render stay smooth

---

## 8. Working agreement

1. **One phase per branch**, `feat/expo-ui-phase-N-<scope>`. Never mix an SDK upgrade with a screen migration.
2. **Only `components/ui/` imports `@expo/ui`.** Screens import primitives. Reviewers enforce this.
3. **Baseline screenshots are the spec.** If a phase changes visual design beyond native control chrome, update `DESIGN.md` first, then the screen.
4. **Delete dead styles in the same PR** that orphans them.
5. **Document exceptions** (`PinPad`, charts, gradient heroes, bottom nav) in `DESIGN.md` §5.14 and keep that list honest.

---

## 9. Out of scope

- Full dark theme (Phase 7 decision only — separate project if approved)
- Rewriting charts in Skia
- TypeScript conversion of the app
- Replacing expo-router with native `TabView`
- Functional/feature changes of any kind — this migration is presentation-only
