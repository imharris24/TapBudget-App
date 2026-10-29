# TapBudget — Design Guide

**This is the source of truth for how TapBudget looks, behaves, and is built.** `ROADMAP.md` says *when*; this file says *what* and *why*. If a screen and this document disagree, this document wins — update it deliberately, then fix the screen.

Covers: design principles · the Hybrid Rule · tokens (RN + native formats) · component specs · icon mapping · screen templates · accessibility · do/don'ts.

---

## 1. Principles

1. **Money is the hero.** The most important number on any screen gets the largest type and the strongest contrast. Everything else supports it.
2. **Calm, not cold.** TapBudget is a light, airy finance app — white surfaces, teal accents, generous whitespace. No dense dashboard chrome.
3. **Native where users expect the OS; branded where TapBudget is the product.** Inputs, toggles, pickers, dialogs = OS. Charts, hero cards, the keypad = TapBudget.
4. **One token, one meaning.** If a value appears in a screen file as a raw hex or magic number, it's a bug — unless it's documented here as an exception.
5. **Progressive density.** Screens start with a single large number and reveal detail as the user scrolls. Never open on a wall of rows.

---

## 2. What we're migrating

From hand-rolled RN primitives (`TouchableOpacity`, `TextInput`, `Modal`, `Alert.alert`, custom wheel pickers) to `@expo/ui` (SwiftUI / Jetpack Compose). See `ROADMAP.md` §4 for the full mapping. This document defines what each replacement must look like when finished.

---

## 3. The Hybrid Rule (read this before touching any screen)

Not everything should be native. Expo's own guidance: *use React Native for your own design system, use Expo UI for things that should feel like the OS.*

**Decision flow:**

```
Is it a control the OS owns?
  → text input, switch, checkbox, picker/wheel, slider,
    dialog/alert, bottom sheet, settings row, search field
  YES → NATIVE LAYER (@expo/ui, inside <Host>)
  NO  ↓

Is it branded or data-visual?
  → hero/gradient cards, charts, progress art, PIN keypad,
    bottom nav, empty-state illustrations, animated chrome
  YES → BRAND LAYER (React Native View/Text/TouchableOpacity)
  NO  ↓

Is it plain layout/text?
  → columns, spacers, section titles
  → NATIVE inside a Host; RN outside one (don't mix per-row)
```

**Hard rules:**

| # | Rule |
| --- | --- |
| H1 | Never interleave RN and native children row-by-row inside one `Host`. Native subtree or RN subtree — pick one per section. |
| H2 | `StyleSheet` does not style native children. Native values come from the **prop-format tokens** in §4. |
| H3 | A section that contains an SVG chart, `LinearGradient`, or animated view stays entirely RN. |
| H4 | Only `components/ui/**` imports `@expo/ui`. Screens import primitives. |
| H5 | Safe-area ownership: `Screen.jsx` decides. Never add another `SafeAreaView` around native content. |

---

## 4. Foundations (tokens)

Single source of truth: `components/ui/tokens.js`, which re-exports `constants/colors.js` and `constants/theme.js` and adds the prop-format maps below.

### 4.1 Color

From `constants/colors.js`. Do not introduce new hex values anywhere else.

| Token | Hex | Role |
| --- | --- | --- |
| `primary` | `#0D9488` | Tap Teal — actions, active state, focus |
| `primaryLight` | `#14B8A6` | Gradient start, hover/pressed |
| `primaryDark` | `#0F766E` | Pressed state, teal text on light |
| `secondary` | `#6EE7B7` | Fresh Mint — highlights, chart fills |
| `accent` | `#F59E0B` | Warm Amber — warnings, emphasis |
| `accentPurple` | `#8B5CF6` | AI CTA only |
| `background` | `#F8FAFC` | App background (Cloud White) |
| `surface` | `#FFFFFF` | Cards, rows, sheets |
| `border` | `#E2E8F0` | Input borders, dividers |
| `borderLight` | `#F1F5F9` | Progress tracks, subtle fills |
| `textPrimary` | `#1E293B` | Headings, values |
| `textSecondary` | `#64748B` | Labels, helper text |
| `textMuted` | `#94A3B8` | Placeholders, inactive nav |
| `textDisabled` | `#CBD5E1` | Disabled controls |
| `success` / `successDark` | `#22C55E` / `#059669` | Positive amounts, on-track |
| `warning` / `warningDark` | `#F59E0B` / `#D97706` | 70–99% budget used |
| `error` / `errorDark` | `#EF4444` / `#DC2626` | Over budget, destructive, errors |
| `info` | `#3B82F6` | Informational |
| `debit` | `#EF4444` | Expense amounts |
| `credit` | `#10B981` | Income amounts |
| `transfer` | `#0D9488` | Transfers |

**Rules**
- Amount color follows transaction *type*, never decoration.
- Semantic color is **always paired with text or an icon** — never color alone (a11y).
- Budget thresholds: `<70%` primary · `70–99%` warning · `≥100%` error (matches `metricColor()` in `BudgetScreen`).

**Tints:** the `1A` alpha suffix pattern (`${color}1A`) is the standard icon-chip background. Keep it.

### 4.2 Typography

RN format lives in `constants/theme.js` (`theme.typography`). Native children need the same scale as **props** — `typeProp`:

| Style | RN usage | `typeProp` value | Use for |
| --- | --- | --- | --- |
| `display` | `theme.typography.display` | `{ fontSize: 34, fontWeight: '800', letterSpacing: -0.5 }` | Hero money figure |
| `hero` | `theme.typography.hero` | `{ 32, '800', -0.5 }` | Screen hero |
| `title` | `theme.typography.title` | `{ 28, '800', -0.5 }` | Page header |
| `heading` | `theme.typography.heading` | `{ 18, '700' }` | Section/empty-state title |
| `subheading` | `theme.typography.subheading` | `{ 16, '700' }` | Card title |
| `body` | `theme.typography.body` | `{ 15, '400' }` | Prose |
| `bodyMedium` | `theme.typography.bodyMedium` | `{ 15, '500' }` | Row titles |
| `caption` | `theme.typography.caption` | `{ 13, '500' }` | Secondary values |
| `label` | `theme.typography.label` | `{ 12, '600', 0.5 }` | Field labels, eyebrows |
| `micro` | `theme.typography.micro` | `{ 10, '700', 0.5 }` | Nav labels, chart ticks |
| `fieldLabel` | `theme.typography.fieldLabel` | `{ 11, '700', 1 }` | Uppercase form labels |
| `input` | `theme.typography.input` | `{ 16, '500' }` | Text field content |
| `button` | `theme.typography.button` | `{ 16, '700' }` | Button labels |
| `money` | `theme.typography.money` | `{ 16, '700', -0.3 }` | Inline amounts |
| `moneyLarge` | `theme.typography.moneyLarge` | `{ 18, '700' }` | List/detail amounts |

**Rules**
- Fonts are scaled with `rf()` (moderate scale, factor 0.35) — always go through the token, never set a raw `fontSize`.
- Eyebrow labels (`REMAINING`, `BUDGETED`) are uppercase `label`/`micro` with `textSecondary` at 70–80% opacity on dark, `textSecondary` on light.
- Amounts use `-0.3` to `-0.5` letter-spacing at ≥16px. Negative/over-budget amounts switch to `errorDark` **and** keep the minus/`Over by` wording.
- Native weight names differ (SwiftUI `Font.Weight`, Compose `FontWeight`) — the `typeProp` map translates `fontWeight: '800'` → `.heavy` / `ExtraBold` inside `components/ui/`. Screens never translate weights themselves.

### 4.3 Spacing & layout

Base design canvas **390 × 844**; all values scale via `rs()` (width factor) and `rf()` (text).

| Token | Value | Use |
| --- | --- | --- |
| `xxs` | 2 | Hairline offsets |
| `xs` | 4 | Tight icon/label gaps |
| `sm` | 8 | Within-component gaps |
| `md` | 12 | Row padding, stacked controls |
| `lg` | 16 | Default gap |
| `xl` | 20 | Card padding (small) |
| `xxl` | 24 | **Screen horizontal padding**, card padding |
| `xxxl` | 32 | Section separation, bottom padding |

**Rules**
- Screen gutter = `xxl` (24) everywhere. No screen invents its own.
- Card internal padding = `xl` (20) or `xxl` (24); pick one per screen and keep it.
- Vertical rhythm: `lg` between sibling cards, `xxxl` before a new logical section.
- Inside a native `Host`, use `spacing` props from `spaceProp` (`{ sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 }`) — do **not** use flexbox `gap`.
- Min touch target: **44 × 44 pt**. `hitSlop={8}` is the fallback for visually smaller controls.

### 4.4 Radius & elevation

| Token | Value | Use |
| --- | --- | --- |
| `radius.sm` | 8 | Icon chips, tiny badges |
| `radius.md` | 12 | Inputs, buttons-in-card |
| `radius.lg` | 14 | Small cards, nav icon bg |
| `radius.xl` | 16 | Cards, hero, sheets |
| `radius.xxl` | 20 | Large cards |
| `radius.pill` | 28 | Primary buttons, chips |
| `radius.full` | 999 | Circular avatars/icon wraps |

**Elevation** (`theme.shadow`): `sm` = resting card · `md` = raised card/section · `lg` = floating · `primary` = teal glow under primary CTAs. Hairline border `rgba(15,23,42,0.06)` on every resting surface — shadow **and** border, never one without the other.

Native equivalent: no shadow props — use the platform's default surface elevation and keep the hairline border.

### 4.5 Iconography

Today: `Ionicons` everywhere. Target: `Icon` from `@expo/ui` (SF Symbol on iOS, Material Symbol on Android). Because the two catalogs have different names, **screens never name an icon directly** — they call `AppIcon name="..."`, which resolves through this table:

| Logical name | iOS (SF Symbol) | Android (Material Symbol) | Used for |
| --- | --- | --- | --- |
| `list` | `list.bullet` | `list` | Transactions tab |
| `wallet` | `wallet.pass` | `account_balance_wallet` | Accounts tab |
| `pieChart` | `chart.pie` | `pie_chart` | Budget tab |
| `barChart` | `chart.bar` | `bar_chart` | Stats tab |
| `settings` | `gearshape` | `settings` | Settings tab |
| `back` | `chevron.backward` | `arrow_back` | Header back |
| `forward` | `chevron.forward` | `chevron_right` | Disclosure |
| `add` | `plus.circle` | `add_circle` | Add / FAB |
| `addCircle` | `plus.circle.fill` | `add_circle_fill` | Emphasis add |
| `trash` | `trash` | `delete` | Destructive |
| `refresh` | `arrow.clockwise` | `refresh` | Restore defaults |
| `tag` | `tag` | `label` | Categories |
| `speed` | `gauge` | `speed` | Budget used |
| `check` | `checkmark.circle` | `check_circle` | On track |
| `alert` | `exclamationmark.circle` | `error` | Over budget |
| `calendar` | `calendar` | `calendar_month` | Date / avg per day |
| `trendUp` | `arrow.up.right` | `trending_up` | Income |
| `albums` | `square.stack` | `dashboard` | Manage categories |
| `search` | `magnifyingglass` | `search` | Search |
| `close` | `xmark` | `close` | Dismiss |
| `eye` / `eyeOff` | `eye` / `eye.slash` | `visibility` / `visibility_off` | PIN reveal |
| `lock` | `lock.fill` | `lock` | Security |
| `fingerprint` | `touchid` | `fingerprint` | Biometrics |
| `shield` | `shield` | `security` | Security setup |
| `bell` | `bell` | `notifications` | Reminders |
| `document` | `doc.text` | `description` | Legal |
| `sparkles` | `sparkles` | `auto_awesome` | AI CTA (`accentPurple`) |
| `chevronDown` | `chevron.down` | `expand_more` | Pickers |

**Rules**
- Icon-only controls **must** have an accessibility label.
- Sizes: `16` inline · `18–20` in rows · `22–24` headers/tabs · `30–40` empty states. Always through `rs()`.
- Brand mark icons (category accent chips) may keep Ionicons where the glyph itself is part of the brand — record it in §5.14.
- New icons: add the row to this table **in the same PR**.

### 4.6 Motion

| Purpose | Duration | Easing |
| --- | --- | --- |
| Press feedback | 100 ms | ease-out |
| Toggle/switch | native | native |
| Tab indicator | 200–250 ms | spring (tension 150–200, friction 7–8) |
| Sheet/dialog | native | native |
| Chart draw-in | 400 ms | ease-out |

- Never animate opacity below `0.3` for content the user must read.
- Respect OS reduce-motion: no ambient/looping animation anywhere in the app.
- Pressed state = `opacity 0.7` + `scale 0.93` (RN layer); native layer handles its own.

---

## 5. Component specs

Anatomy + states + which layer owns it. Implement in `components/ui/`.

### 5.1 Button — **NATIVE**
Variants: `primary` (teal fill, white label, `radius.pill`, `theme.shadow.primary`) · `secondary` (white surface, teal label, hairline border) · `ghost` (transparent, teal label) · `destructive` (error fill, white label) · `onBrand` (white fill, teal label — used on gradient heroes).
Sizes: `lg` (default, 16/700 text, `py: lg`) · `sm` (caption size, compact padding).
States: default / pressed / disabled (`textDisabled` on `borderLight`) / loading (spinner replaces label, width fixed).
Full-width inside cards; content-width in headers.

### 5.2 List row — **NATIVE** (`ListItem`)
`[icon chip 36×36, radius.md, `1A` tint] [title `bodyMedium` + subtitle `label/textSecondary` …… trailing value `money`] [chevron]`
- Height ≥ 56. Divider inset to the text edge (not under the icon).
- Trailing value colored by meaning (§4.1), never by decoration.
- Destructive rows: `error` icon + label, no chevron.
- Swipe actions only if the native list supports them; otherwise expose an explicit trailing action.

### 5.3 Text field — **NATIVE**
Label (`fieldLabel`, uppercase, `textSecondary`) → input (16/500, `textPrimary`) → helper or error (`label`, `textSecondary` / `error`).
- Border `1.5` `border`; focus → `primary`; error → `error`. **Always with helper text** — color is not the only signal.
- Money variant: currency symbol prefix, `keyboardType="numeric"`, right-aligned, `moneyLarge` value.
- Placeholder = `textMuted`, never a value the user could mistake for entered data.

### 5.4 Switch row — **NATIVE**
`[label `bodyMedium` …… Switch]`, optional subtitle `label/textSecondary`. Whole row is the hit target (≥ 44pt). Trailing control only — no chevron when a switch is present.

### 5.5 Checkbox row — **NATIVE**
Same anatomy as switch row with a leading or trailing `Checkbox`. Multi-select groups (reminder days) render as a wrap of labeled checkboxes, min 44pt each.

### 5.6 Card — **BRAND (RN)**
`surface` fill · `radius.xl` · hairline `rgba(15,23,42,0.06)` · `shadow.sm` (sections: `shadow.md`) · padding `xl` or `xxl`.
Section card header: `[36×36 icon chip, teal `1A` tint] [title `bodyMedium/700` + subtitle `label`/`textSecondary`]` — left-aligned, `lg` bottom margin.

### 5.7 Chip — **BRAND (RN)**
Pill (`radius.xxl`), `surface` + `border` + 1.5 border; selected → `primary` fill, white label, `primary` border. Used for filters and day selectors only where a native picker is worse.

### 5.8 Page header — **BRAND (RN), inside `Screen` scaffold**
`[back: 40×40 rounded square, surface + hairline + shadow.sm] [title `title`/800, flex] [right: 40×40 same as back]`.
Padding: `px: xl`, `pt: xs+2` (iOS) / `lg-2` (Android), `pb: lg-2`. One primary action max on the right.

### 5.9 Bottom navigation — **BRAND (RN) — exception, §5.14**
5 tabs · height `rs(72)` · `surface` · hairline top border · `shadow` upward.
Inactive: icon `textPrimary`, label `micro/600 textMuted`. Active: 40×40 `primary` circular icon bg with teal glow, icon `background`, label `primary/700`, 3pt `primary` pill indicator on the top edge.
Press: `scale 0.93` → spring back (§4.6).

### 5.10 Empty / loading / error — **BRAND (RN)**
- **Empty:** 80×80 circular `surface` chip with hairline, icon 40 `textDisabled`; title `heading`; subtitle `body-1` `textSecondary`, centered, `px: xxl`. One call-to-action button.
- **Loading:** centered `ActivityIndicator` (`primary`) — no text unless the wait exceeds ~300ms (`"Loading budget..."`).
- **Error:** `error` icon chip + title + `body` message + `Retry` secondary button. Never a bare red string.
- **Shared components (B6):** render `EmptyState`, `LoadingState`, and `LoadErrorState` from `components/ui` instead of one-off inline blocks — they implement the three variants above. Inline exceptions: `AIAnalysisScreen`'s branded analysis loader (step list + progress bar) and chart-placeholder micro-copy (`emptyInline` in Stats).

### 5.11 Dialog / alert — **NATIVE**
Use `ConfirmDialog` everywhere. Destructive actions use the platform's destructive style and appear **last/cancel-side** per platform convention. Titles state the outcome (`Delete Default Categories`), messages state consequences (`Edited or custom categories will be kept.`), buttons state verbs (`Cancel` / `Delete`).

### 5.12 Bottom sheet — **NATIVE**
Search (`TextField`) pinned top, `List` of options, single-select closes on tap. Max height ~85% with safe-area bottom padding. Use for currency picker, category pickers, filters.

### 5.13 Progress
- Determinate bar: track `borderLight`, fill by threshold color (§4.1), height `rs(6–8)`, fully rounded. **RN layer** (no native equivalent) — allowed by the Hybrid Rule when it sits inside RN sections.
- Donut/line/bar charts: **RN + SVG, brand layer.** Chart text uses `micro`/`caption` tokens; palette limited to `primary`, `secondary`, `accent`, `accentPurple`, `info`, `success`, `error`, and their `1A` tints.

### 5.14 Documented RN exceptions (keep honest)
| Surface | Why it stays RN |
| --- | --- |
| `components/charts/*` (Line/Bar/Donut) | No Expo UI chart primitive |
| Gradient hero cards (`LinearGradient`) | Brand surface, no native equivalent |
| `components/PinPad.jsx`, `SecurityLock`, and the PIN screens (`PinSetupScreen`, `ChangePinScreen`, `VerifyPinScreen`, `SecuritySetupScreen`) | Custom keypad, shake/lock timing, digit-length segmented selector; only CTAs/switches migrated (B6) |
| `components/BottomNavigation.jsx` | Animated branded tab bar wired to a custom switcher |
| Onboarding pager (dots + paged animation) | Custom paged animation |
| Category accent icon chips (Ionicons glyphs) | Glyph is part of category identity |
| Segmented/chip controls: `AccountDetail`/`CategoriesScreen` tab bars, `TransactionsScreen` filter chips + Quick-Add tiles + month navigator, `BudgetScreen` month navigator, `TransactionFormScreen` type selector | Brand chrome in RN sections (H1); no native segmented/chip primitive that matches §5.6/§5.7 styling |
| Live-filter search inputs (`TextInput` + clear affordance): `TransactionsScreen`, option grids in `AccountFormScreen`/`CategoryFormScreen`, `SettingsScreen` currency sheet | `@expo/ui` `SearchBar` only fires `onSearch` on submit; these filter as you type |
| Custom pickers: option/icon/color grids + `SelectRow` (`AccountFormScreen`, `CategoryFormScreen`), currency grid rows (`SettingsScreen` sheet) | Grid radio pickers have no kit primitive; rows close on tap via `BottomSheet` |
| Tappable info cards: `BudgetScreen` unbudgeted card, `SettingsScreen` `InfoRow` status/preview rows | Brand-layer info rows kept in RN sections (H1); not list rows |
| `components/PageHeader.jsx` (back/right icon buttons) | Scaffold default header, B2 decision below; consumed through `Screen` |
| Kit internals (`components/ui/IconButton` etc.) | Primitive implementations may use RN pressables; screens must use the kit, not raw `TouchableOpacity` |

**Decisions (recorded during the migration):**

- **B1 / Phase 1 — icon strategy:** `components/ui/AppIcon.jsx` renders `@expo/ui` `Icon` (SF Symbol / Material Symbol) only when `native` is set, and `Ionicons` otherwise. Screens still never name a platform glyph directly; RN sections (headers, nav, cards) pass `native={false}` so RN and native children are never interleaved row-by-row (H1).
- **B2 / Phase 2 — bottom navigation:** `components/BottomNavigation.jsx` **stays React Native** (animated tab bar wired to the custom switcher in `app/index.jsx`). Revisit only in Phase 7 if accessibility or native-feel issues surface.
- **B2 / Phase 2 — page header:** `PageHeader` stays React Native and is consumed as the `Screen` scaffold's default header; screens must not render their own header outside `Screen`.
- **B6 / Phase 6 — PIN & security:** the four PIN/security screens plus `PinPad`/`SecurityLock` keep RN chrome (keypad press states, shake timing, lock overlay, digit-length segmented selector). Migrated parts: CTAs, forgot-PIN, and toggles go through kit `Button`/`SwitchRow`; nested `SafeAreaView`s were removed — the root layout is the only safe-area owner (H5).
- **B6 / Phase 6 — shared states:** `EmptyState`, `LoadingState`, `LoadErrorState` (all re-exported from `components/ui`) replaced the per-screen inline empty/loading/error blocks, including the A11 error surfaces. `AIAnalysisScreen` keeps its branded step loader.
- **B7 / Phase 7 - dark mode:** light-only is locked: `app.json` `userInterfaceStyle: "light"` and the root `<Host colorScheme="light">` (ROADMAP Phase 7 option (a)); a full dark token set stays a separate project.
- **B7 / Phase 7 - accessibility:** every icon-only control carries an `accessibilityLabel` (`PageHeader` back/right via `Screen.rightAccessibilityLabel`; header, month-nav, search-clear and pager-dot controls); touch targets >= 44pt via `hitSlop` or `minHeight` (kit `Button size="sm"`). Body-size teal text and button labels use `primaryDark` (5.5:1) per the corrected contrast note in Â§4.1.

Re-review this table at `ROADMAP.md` Phase 7 — remove any entry that has since been migrated.

---

## 6. Screen templates

Every screen uses `components/ui/Screen.jsx`:

```
<Screen
  header={<PageHeader … />}
  footer={<optional pinned action>}>
  …content…
</Screen>
```

**A. List screen** — header → (optional search/segment) → `List` → FAB/footer action → empty state.
**B. Form screen** — header → grouped fields (`FieldGroup`) → validation helper text → footer with primary `Button` (destructive action separated, `ghost`/`destructive`, below the fold if possible).
**C. Detail screen** — header → hero value (`display`/`money`) → read-only `FieldGroup` → actions row → destructive at the end.
**D. Dashboard screen (Stats/Budget)** — header → RN hero/gradient card → native control strip → RN charts in cards → native lists.
**E. Full-screen modal (PIN, onboarding, security)** — no header; centered content; RN layer.

**Ordering rules:** hero number first · summary metrics second (2×2 `MiniStat` grid) · detail lists third · management/utility actions last.

---

## 7. Accessibility

- **Targets:** ≥ 44 × 44 pt for every tappable control (`hitSlop` allowed as a supplement, never as the only size fix).
- **Contrast:** body text >= 4.5:1, large/display >= 3:1. Measured (B7): teal `#0D9488` on white = **3.7:1** - OK for large text, icons and fills (3:1); `primaryDark` `#0F766E` = **5.5:1** is required for body-size teal text and small button labels. The B7 accessibility pass moved secondary/onBrand/ghost button labels and every small teal text style to `primaryDark`.
- **Labels:** icon-only buttons announce `Back`, `Add transaction`, `Delete category` — never "button".
- **Money:** announce value + direction (`Spent 45 dollars, expense`) rather than color.
- **Errors:** text + icon, tied to the field via accessibility hint.
- **Focus order:** header → content → footer, top-to-bottom, matching visual order in native lists.
- **Type scaling:** everything flows through `rf()`; never hardcode a font size that breaks at large text settings.
- **Reduce motion:** honor the OS setting (§4.6).

---

## 8. Theming & color scheme

**Current stance: light-only** (`userInterfaceStyle: "light"` in `app.json`).

- Native components follow the *system* appearance by default → force light at the root: `<Host colorScheme="light">` (and on any nested `Host`).
- Do not build partial dark styles "for later" — half-dark is worse than light-only.
- A real dark theme is a **separate project**: add a full token set (every row in §4.1), switch to `automatic`, then re-run the full QA checklist. Tracked in `ROADMAP.md` §9 out-of-scope until approved.

---

## 9. Do / Don't

**Do**
- Pull every value from a token; grep your diff for raw hex and magic numbers before you push.
- Wrap native subtrees in `Host` and lay them out with `Column`/`Row`/`Spacer`.
- Pair every semantic color with text or an icon.
- Keep a hybrid screen RN-outside / native-inside (never per-row).
- Update this file *before* changing visual design.

**Don't**
- Don't import `@expo/ui` outside `components/ui/**`.
- Don't apply `StyleSheet` to native children — it silently does nothing.
- Don't invent spacing/radius values outside §4.3/§4.4.
- Don't put a chart, gradient, or animated view inside a `Host`.
- Don't add a second `SafeAreaView`.
- Don't change functionality in a UI-migration PR.

---

## 10. PR review checklist (design)

- [ ] Uses `Screen` scaffold; no new `SafeAreaView`
- [ ] All values from tokens; no raw hex / magic numbers
- [ ] Native vs. brand placement follows the Hybrid Rule (§3)
- [ ] `@expo/ui` imported only from `components/ui/**`
- [ ] New icons added to the mapping table (§4.5)
- [ ] States covered: default, pressed, disabled, loading, error, empty
- [ ] Touch targets ≥ 44pt; icon-only controls labeled
- [ ] Screen compares clean against `docs/baseline/` screenshots
- [ ] Dead `StyleSheet` entries from the file removed
- [ ] Exception (if any) added to §5.14
