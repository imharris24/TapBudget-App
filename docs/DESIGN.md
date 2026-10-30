# DESIGN.md — TapBudget 2.0 (PeachX) — UI Design System

> UI instructions and the single source of truth for the app's visual language.
> **Color scheme & design pattern adapted from [Teamily.ai](https://teamily.ai/)**
> (verified from the live site's compiled CSS tokens). Stack: **Expo UI** (`@expo/ui`) + `expo-router`
> + React Native StyleSheet, all values defined in `src/theme/`.

---

## Contents

- [1. Overview](#1-overview)
- [2. Design Philosophy](#2-design-philosophy)
- [3. Color Tokens](#3-color-tokens)
- [4. Typography](#4-typography)
- [5. Spacing, Radii, Borders, Shadows](#5-spacing-radii-borders-shadows)
- [6. Motion](#6-motion)
- [7. Iconography](#7-iconography)
- [8. Effects & Surfaces](#8-effects--surfaces)
- [9. Component Patterns (Expo UI)](#9-component-patterns-expo-ui)
- [10. Screen Patterns](#10-screen-patterns)
- [11. Dark Mode](#11-dark-mode)
- [12. Accessibility](#12-accessibility)
- [13. Implementation — `src/theme`](#13-implementation--srctheme)
- [14. Source & Attribution](#14-source--attribution)

---

## 1. Overview

- **Visual language:** calm, clean, trust-oriented. A **green** brand accent (income / growth /
  primary actions) on near-neutral **slate** surfaces, with hairline borders and soft layered
  shadows. No harsh shadows, no heavy outlines.
- **Adapted from:** [Teamily.ai](https://teamily.ai/) — a human+agent productivity platform whose
  palette and shapes we adopt for a finance app (see § 14).
- **Expo UI:** prefer `@expo/ui` primitives (Button, TextField, etc.) and wrap them with the tokens
  below. Never inline raw colors, spacing, or typography outside `src/theme`.
- **Local-first:** the UI must never block on the network; loading/error/empty states are designed
  for offline-first data.

---

## 2. Design Philosophy

1. **Calm over loud.** Neutral surfaces, one accent (green) used sparingly. Money reads at a glance.
2. **Green = growth.** Brand green is income, savings progress, and primary CTAs. Expense is red;
   near-limit is amber; never encode meaning by color alone (always pair with `+`/`−` and labels).
3. **Trust and clarity.** 1px hairline borders, soft shadows, generous whitespace, high contrast.
4. **Fast entry.** The quick-add is reachable in ≤ 2 taps from Home; one-tap save.
5. **Dark mode native.** Both themes are first-class and derived from the same token set.

---

## 3. Color Tokens

### 3.1 Brand palette (accent — green, from Teamly `--brand-*`)

| Token | Light | Dark | Use |
|-------|:-----:|:----:|-----|
| `brand.50` | `#EBFBF3` | `#F3FDF5` | brand tint fills (badges, icons) |
| `brand.100` | `#D2F7E4` | `#C8E6C9` | focus ring / selection |
| `brand.300` | `#79E3AE` | `#81C784` | borders on brand |
| `brand.400` | `#00C951` | `#66BB6A` | hover / lighter brand |
| **`brand.500`** | **`#00B549`** | **`#25D366`** | **primary / brand** |
| `brand.600` | `#00A141` | `#128C7E` | pressed / emphasis |
| `brand.700` | `#008D39` | `#075E54` | deep brand |
| `brand.900` | `#006529` | `#034140` | brand text on dark |

### 3.2 Neutrals (slate scale, from Teamly `--gray-*`)

| Token | Value | Token | Value |
|-------|:-----:|-------|:-----:|
| `gray.50` | `#F8FAFC` | `gray.500` | `#64748B` |
| `gray.100` | `#F1F5F9` | `gray.600` | `#475569` |
| `gray.200` | `#E2E8F0` | `gray.700` | `#334155` |
| `gray.300` | `#CBD5E1` | `gray.800` | `#1E293B` |
| `gray.400` | `#94A3B8` | `gray.900` | `#0B121E` |
| `gray.950` | `#030712` | | |

### 3.3 Semantic colors (light)

| Token | Value | Notes |
|-------|:-----:|-------|
| `background` | `#FAFBFA` | page bg (Teamly theme-color light; token `#FFF`) |
| `surface` | `#FFFFFF` | cards, sheets, elevated |
| `surfaceMuted` | `#F1F5F9` | inputs, list separators, chips |
| `border` | `#E2E8F0` | hairline borders |
| `borderSubtle` | `#F1F5F9` | dividers, subtle outlines |
| `text` | `#0B121E` | primary text (gray-900) |
| `textMuted` | `#475569` | secondary text (gray-600) |
| `textTertiary` | `#94A3B8` | captions, placeholders |
| `textOnPrimary` | `#FFFFFF` | on green CTA (bold text) |
| `primary` | `#00B549` | brand CTA, active tab, focus |
| `primaryPressed` | `#00A141` | pressed state |
| `primarySubtle` | `#EBFBF3` | brand-tinted fills |
| `success` | `#00B327` | income, positive delta |
| `danger` | `#EF4444` | expense, destructive, over-budget |
| `warning` | `#D97706` | near-limit (amber) |
| `info` | `#06B6D4` | informational (cyan) |
| `overlay` | `rgba(11,18,26,0.45)` | modal scrim |

### 3.4 Semantic colors (dark — `.dark` / `useColorScheme() === 'dark'`)

| Token | Value | Notes |
|-------|:-----:|-------|
| `background` | `#0B141A` | page bg (Teamly dark `--bg-main`) |
| `surface` | `#111B21` | cards, sheets |
| `surfaceMuted` | `#202C33` | inputs, separators |
| `border` | `#1E293B` | hairline borders (gray-800) |
| `borderSubtle` | `#2A3942` | subtle outlines |
| `text` | `#F8FAFC` | primary text (gray-50) |
| `textMuted` | `#CBD5E1` | secondary text (gray-300) |
| `textTertiary` | `#64748B` | captions |
| `textOnPrimary` | `#0B141A` | **dark text** on green (AA contrast) |
| `primary` | `#25D366` | brand CTA |
| `primaryPressed` | `#128C7E` | pressed |
| `primarySubtle` | `#034140` | brand-tinted fills |
| `success` | `#25D366` | income |
| `danger` | `#FF5260` | expense, destructive |
| `warning` | `#FBBF24` | near-limit (brighter amber) |
| `info` | `#22D3EE` | informational |
| `overlay` | `rgba(0,0,0,0.6)` | modal scrim |

> **Contrast note:** white on green is ~2.7:1 (light) / ~2.0:1 (dark) — acceptable only for
> **large/bold** text. Use `textOnPrimary` for small text on brand fills: `#0B121E` (light) and
> `#0B141A` (dark) both pass AA (> 6:1). See § 12.

---

## 4. Typography

- **Family:** **Lato** (Teamly uses Lato 300/400/700). Bundle weights 300, 400, 700 via
  `@expo-google-fonts/lato` + `expo-font`, or a local `.ttf` in `assets/fonts/`.
- **Amounts / timestamps:** use `fontFamilies.mono` (system `Menlo`/`monospace`) or
  `fontVariant: ['tabular-nums']` so digits align. Never mix a proportional font for money.
- Type scale (always pair `fontSize` with `lineHeight`):

| Role | Size / Line | Weight | Notes |
|------|------------|--------|-------|
| `display` | 40 / 44 | 700 | Balance hero on Home |
| `title1` | 28 / 32 | 700 | Screen titles |
| `title2` | 22 / 26 | 700 | Card titles |
| `title3` | 18 / 24 | 600 | Section headers |
| `body` | 16 / 24 | 400 | Default text |
| `bodyStrong` | 16 / 24 | 700 | Emphasis |
| `caption` | 14 / 20 | 400 | Secondary / muted |
| `label` | 12 / 16 | 700 | Overlines, tab labels, buttons |
| `mono` | 16 / 24 | 500 | Amounts (tabular) |

- Line length: keep text columns ≤ 40ch.
- Weights map to Lato: `300` light (large display accents), `400` regular (body), `700` bold
  (titles, buttons, emphasis). Avoid 600 (Lato has no true 600 — use 700 for headings).

---

## 5. Spacing, Radii, Borders, Shadows

### 5.1 Spacing
- **Base unit = 4.** Scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Tokens: `spacing.xs(4) sm(8) md(16) lg(24) xl(32) xxl(48)`.
- **Screen gutter:** 16 (20 on large screens). Card padding `p-6`/`p-7`. Section gap `space-y-4`.

### 5.2 Radii (Teamly scale: compact < content < dialog)

| Token | Value | Use |
|-------|:-----:|-----|
| `radius.sm` | 8 | small inputs, chips, icon tiles |
| `radius.md` | 12 | inputs, inner panels, chat-like bubbles |
| `radius.lg` | 16 | buttons, list items |
| `radius.xl` | 24 | cards, sheets (top corners) |
| `radius.pill` | 9999 | pills, badges, avatars, dots |

- Use `xl` for cards/dialogs, `md`–`lg` for controls, `pill` for chips/badges. Not brutalist.

### 5.3 Borders
- **`borderWidth.hairline = 1`** everywhere. No 2px outlines.
- Color from `border` (gray-200 light / gray-800 dark). Cards may use `borderSubtle` for quieter
  dividers. Brand-tinted cards/badges use `brand.100`-style borders sparingly.

### 5.4 Shadows (soft, layered — Teamly `shadow-md/lg/xl`)

| Token | Value (light) |
|-------|---------------|
| `shadow.card` | `0 4px 8px -2px rgba(16,24,40,0.10), 0 2px 4px -2px rgba(16,24,40,0.06)` |
| `shadow.floating` | `0 12px 16px -4px rgba(16,24,40,0.08), 0 4px 6px -2px rgba(16,24,40,0.05)` |
| `shadow.modal` | `0 20px 24px -4px rgba(16,24,40,0.10), 0 8px 12px -4px rgba(16,24,40,0.08)` |

- Soft and diffuse — no hard offset shadows. Dark mode: reduce opacity (~60%) and darken the tint.

---

## 6. Motion

- **Durations:** `fast(150ms) normal(250ms) slow(350ms)`.
- **Easing:** `standard = cubic-bezier(0.2,0,0,1)`, `decelerate = cubic-bezier(0,0,0,1)`,
  `accelerate = cubic-bezier(0.3,0,1,1)`.
- **Uses:**
  - Sheets: slide-up `250ms` decelerate; scrim fade `150ms`.
  - Cards: hover/press `150ms`; progress rings/bar `300ms` decelerate.
  - Brand shimmer ring (feature cards): `3s` / `6s` linear, `conic-gradient` rotation (see § 8).
  - List reorder/layout: `250ms` standard.
  - Goal milestone: `500ms` spring, only when reduced motion is off.
- **Respect `AccessibilityInfo.isReduceMotionEnabled()`** — when reduced, drop all animations.

---

## 7. Iconography

- Primary set: **`lucide-react-native`** — outline, `strokeWidth={2}`, `fill="none"`, 24×24 default.
- Size scale: `sm(16) md(20) lg(24) xl(32)`. Buttons: icon + label gap 8; icons never < 16.
- Category/wallet icons: map from `src/data/categoryIcons.json` (icon name → lucide glyph) inside
  a `rounded` tile with `primarySubtle` background and `primary` glyph.
- Meaning: income `+` / arrow-up in green; expense `−` / arrow-down in red; transfer `⇄`.

---

## 8. Effects & Surfaces

Used **sparingly** — decoration must never reduce clarity:

- **Brand shimmer ring (feature cards):** a `conic-gradient` ring
  (`brand.500 10%, transparent 20%, brand.100 30%, transparent 40%`) rotating on hover, `3s`/`6s`,
  rendered as an `-inset-px` ring behind the card. Approximate in RN with `expo-linear-gradient`
  + `Animated` rotation.
- **Dot-grid pattern:** `radial-gradient(circle at 2px 2px, brand.500 1px, transparent)` on a 24px
  grid for hero/empty-state backdrops (very low opacity).
- **Soft brand glow:** `linear-gradient(to bottom right, brand.500/20, brand.500/5)` for hero
  accents, or `color-mix(in srgb, brand.500 8%, transparent)`.
- **Glassmorphism:** `backdrop-filter: blur()` on floating nav / sheet headers (only where the
  platform supports it; fall back to solid `surface`).

---

## 9. Component Patterns (Expo UI)

All primitives live in `src/components/ui` and consume tokens only. Prefer `@expo/ui` components
wrapped by these. Every control ≥ 44×44pt.

| Component | Pattern |
|-----------|---------|
| `Button` | **Primary:** `primary` fill, `textOnPrimary` label, radius `lg`, min-height 48. **Secondary/outline:** transparent, `primary` border + `primary` text. **Ghost:** no border, `textMuted` → `text` on press. **Destructive:** `danger` fill. Loading spinner + disabled (opacity 0.5). |
| `Card` | `surface` bg, `border` hairline, radius `xl`, `shadow.card`, padding `24`. Pressable → slight scale / `shadow.floating`. Feature cards get the shimmer ring (§ 8) on press. |
| `Input` / `TextField` | `surfaceMuted` bg, `border` hairline, radius `md`, label `label` above, helper + error `caption`. Focus → `primary` border + `brand.100` ring. |
| `Select` / picker | Dropdown or bottom `Sheet` list; selected row = `primarySubtle` bg + `primary` text. |
| `AmountInput` | Numeric, currency prefix, `mono`, decimal-aware; right-aligned for the quick-add. |
| `Chip` | Pill, `border` hairline, `surfaceMuted` bg, `caption`. Selected = `primary` fill + `textOnPrimary`. |
| `Badge` | Pill, `primarySubtle` bg + `primary` text (or `primary` fill + `textOnPrimary`), `label` 12/700. Variants: success / warning / danger tinted. |
| `SegmentedControl` | `surfaceMuted` track, radius `pill`; selected segment = `surface` bg + `text` + subtle shadow. |
| `ProgressBar` / `Ring` | Track `surfaceMuted`; fill `primary` (or status color: success < 80%, warning 80–99%, danger ≥ 100%). Animate 300ms. |
| `Sheet` | `surface`, radius `xl` top corners, drag handle (36×4, `borderSubtle`), scrim `overlay`, `shadow.modal`. |
| `Modal` | Centered `Card` on `overlay` scrim; focus-trapped. |
| `EmptyState` | Icon in `primarySubtle` tile + `title2` + `caption` body + optional CTA. |
| `ListItem` | 56–64pt; icon tile (40, `primarySubtle`, radius `sm`) + `title` + `caption` subtitle + trailing value (`mono`, colored by kind) / chevron. |
| `Skeleton` | `surfaceMuted` shimmer (theme-aware). |
| `Toast` | Success / error / info, `surface` + `shadow.modal`, icon + message, auto-dismiss 3s. |
| `FAB` | `primary` circle (56), `textOnPrimary` `+` icon, `shadow.floating`. |
| `SectionHeader` | `title3` + optional "See all" (`primary` text, `label`). |

---

## 10. Screen Patterns

- **Tabs (bottom):** Home, Stats, Wallets, Budgets, Goals, Settings. Active tab = `primary` icon +
  `text` label; inactive = `textTertiary`. Bar: `surface` bg, top `borderSubtle` hairline.
- **Home:** `BalanceHero` (`display` amount, green/red trend delta) → quick actions (Add Expense /
  Add Income / Transfer as `Card` buttons) → recent transactions (`ListItem`) → budget health
  summary (`ProgressBar` + status `Badge`).
- **Quick add:** a `Sheet` with `AmountInput`, `SegmentedControl` (Expense/Income), category
  `Chip` grid, wallet `Select`, optional note + receipt; Save pinned bottom (`Button` primary).
- **Stats:** period `SegmentedControl` (This week/month/year/custom) → summary `Card`s (Income,
  Expense, Net with delta) → category breakdown chart → trend line.
- **List rows:** 56pt min, icon tile left, title + subtitle middle, amount right (`mono`, colored).
- **Onboarding:** centered steps, `primary` progress, "Skip" ghost in the corner, < 60s.
- **Empty states:** icon tile + friendly copy + primary CTA.
- **Premium / upsell:** `Card` with brand gradient header, feature list with green checkmarks,
  `Button` primary; close via scrim.

---

## 11. Dark Mode

- Token-driven: `useColorScheme()` from React Native resolves `lightColors` / `darkColors`
  (mirrors Teamly's `.dark` class toggle). No hard-coded colors in components.
- Surfaces use the dark ramp (`#0B141A → #111B21 → #202C33 → #2A3942`); borders lighten to
  `gray-800`; text flips to `gray-50/300/500`.
- Brand green brightens to `#25D366`; `textOnPrimary` becomes dark for contrast.
- Charts / progress use the same semantic tokens so they re-render correctly in both modes.

---

## 12. Accessibility

- **Contrast:** body text ≥ 4.5:1; large text ≥ 3:1. On `primary` fills, prefer dark `textOnPrimary`
  for small text (see § 3.4 note). Never use white-on-green for captions.
- **Touch targets:** ≥ 44×44pt (buttons 48pt, list rows ≥ 56pt).
- **Labels:** every icon-only button has `accessibilityLabel`; every input a label.
- **Focus order:** natural reading order; modals trap focus.
- **Dynamic Type:** `allowFontScaling` (default true); cap `display` at 1.6.
- **Reduce motion:** honored globally (§ 6).
- **Color meaning:** never color alone — pair `+`/`−`, icons, and labels with amounts and deltas.

---

## 13. Implementation — `src/theme`

Update the token files to the values in this doc. The structure already exists:

```
src/theme/
├── tokens.ts        # palette (brand/gray/accents), spacing, radius, borderWidth, shadows
├── semantic.ts      # lightColors / darkColors → SemanticColors (background, primary, …)
├── typography.ts    # fontFamilies (Lato + mono), typeScale
├── motion.ts        # duration, easing
├── useTheme.ts      # hook → resolved semantic theme for current color scheme
└── index.ts
```

### 13.1 `tokens.ts` — palette

```ts
export const palette = {
  brand: { 50:'#EBFBF3',100:'#D2F7E4',300:'#79E3AE',400:'#00C951',500:'#00B549',600:'#00A141',700:'#008D39',900:'#006529' },
  brandDark: { 50:'#F3FDF5',100:'#C8E6C9',300:'#81C784',400:'#66BB6A',500:'#25D366',600:'#128C7E',700:'#075E54',900:'#034140' },
  gray: { 50:'#F8FAFC',100:'#F1F5F9',200:'#E2E8F0',300:'#CBD5E1',400:'#94A3B8',500:'#64748B',600:'#475569',700:'#334155',800:'#1E293B',900:'#0B121E' },
  success: { 50:'#E8F5E9',500:'#00B327',600:'#128C7E' },
  warning: { 50:'#FFFBEB',500:'#F59E0B',600:'#D97706' },
  danger:  { 50:'#FEF2F2',500:'#EF4444',600:'#DC2626' },
  destructive: '#FF5260',
  accent: { cyan:'#06B6D4', iris:'#A855F7', sun:'#FACC15' },
  white:'#FFFFFF', black:'#0B121E',
} as const;
```

### 13.2 `semantic.ts` — light & dark

```ts
export const lightColors: SemanticColors = {
  background:'#FAFBFA', surface:'#FFFFFF', surfaceMuted:'#F1F5F9',
  border:'#E2E8F0', borderSubtle:'#F1F5F9',
  text:'#0B121E', textMuted:'#475569', textTertiary:'#94A3B8',
  textOnPrimary:'#FFFFFF', primary:'#00B549', primaryPressed:'#00A141', primarySubtle:'#EBFBF3',
  success:'#00B327', danger:'#EF4444', warning:'#D97706', info:'#06B6D4',
  overlay:'rgba(11,18,26,0.45)',
};

export const darkColors: SemanticColors = {
  background:'#0B141A', surface:'#111B21', surfaceMuted:'#202C33',
  border:'#1E293B', borderSubtle:'#2A3942',
  text:'#F8FAFC', textMuted:'#CBD5E1', textTertiary:'#64748B',
  textOnPrimary:'#0B141A', primary:'#25D366', primaryPressed:'#128C7E', primarySubtle:'#034140',
  success:'#25D366', danger:'#FF5260', warning:'#FBBF24', info:'#22D3EE',
  overlay:'rgba(0,0,0,0.6)',
};
```

> Add the new fields (`borderSubtle`, `textTertiary`, `primarySubtle`) to the `SemanticColors`
> interface. `tokens.ts` `radius`: `{ sm:8, md:12, lg:16, xl:24, pill:9999 }`; `borderWidth`:
> `{ hairline:1 }`. Add `shadows` (`card`, `floating`, `modal`) per § 5.4.

### 13.3 `typography.ts` — Lato

```ts
export const fontFamilies = {
  display: 'Lato',     // 700 for titles, 300 for large hero accents
  body: 'Lato',
  mono: Platform.select({ ios:'Menlo', android:'monospace', default:'monospace' }),
} as const;
```

Bundle Lato 300/400/700 (e.g. `@expo-google-fonts/lato`) in the root `_layout.tsx` via
`useFonts`, and keep `typeScale` weights to 300/400/700.

---

## 14. Source & Attribution

- **Palette & patterns:** adapted from [Teamly.ai](https://teamily.ai/) — green brand accent
  (`#00B549` light / `#25D366` dark), slate `gray` neutrals, Lato, 1px hairline borders, soft
  layered shadows, `compact/content/dialog` radius scale, lucide outline icons, conic-gradient
  shimmer + dot-grid effects, `.dark`-class dark mode. Values above were read from Teamly's
  compiled CSS custom properties (`--brand-*`, `--gray-*`, `--bg-main/surface/subtle`,
  `--text-primary/secondary/tertiary`, `--border-main/subtle`, `--radius-*`, `--shadow-*`).
- **Finance semantics** (income/expense/budget-health colors, tabular numerals, money scale) are
  TapBudget-specific and defined here so the app stays a clear, trustworthy finance tool.
- This doc **supersedes** the earlier peach/"neo-brutalist" scheme in
  [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) (retained for reference). Update `src/theme/*` to match
  this doc; keep [`ARCHITECTURE.md`](ARCHITECTURE.md) § "UI approach" and the components in
  [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) § 8 in sync with these patterns.
