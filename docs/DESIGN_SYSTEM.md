# DESIGN_SYSTEM.md — TapBudget 2.0 (PeachX)

> UI design system built on **Expo UI** (`@expo/ui`) + `expo-router`.
> Single source of truth for visual language: tokens, typography, components, motion, dark mode.
> All values live in `src/theme/`. **No raw colors/spacing/typography outside `src/theme`.**

> ⚠️ **Superseded.** The visual language was redefined (adapted from [Teamily.ai](https://teamily.ai/))
> in [`DESIGN.md`](DESIGN.md) — **the current design system**. This file documents the earlier
> peach / "neo-brutalist" proposal and is kept for historical reference only. Consult `DESIGN.md`
> for the active palette (green brand + slate neutrals), typography, and component patterns.

---

## Contents

- [1. Design Philosophy](#1-design-philosophy)
- [2. Token Architecture](#2-token-architecture)
- [3. Color Tokens](#3-color-tokens)
- [4. Typography](#4-typography)
- [5. Spacing & Layout](#5-spacing--layout)
- [6. Iconography](#6-iconography)
- [7. Motion](#7-motion)
- [8. Core Components](#8-core-components)
- [9. Screens & Layout Patterns](#9-screens--layout-patterns)
- [10. Accessible Design](#10-accessible-design)
- [11. Brand Assets](#11-brand-assets)
- [12. How to Add a Component](#12-how-to-add-a-component)

---

## 1. Design Philosophy

**"Bold, clean, and instantly usable."**

- **Clarity over decoration.** High contrast, generous whitespace, obvious hierarchy. The user must
  understand their money at a glance.
- **One-tap entry.** The fastest path to logging a transaction is never more than two taps from Home.
- **Neo-brutalist accents (borrowed from the reference app).** Thick, confident borders, hard
  shadows (no blur), and vivid accent colors used sparingly — never noisy.
- **Accessible by default.** 4.5:1 minimum contrast, ≥44pt touch targets, Dynamic Type support,
  reduced-motion support.
- **Dark mode native.** Both themes are first-class and derived from the same token set.

---

## 2. Token Architecture

```
src/theme/
├── tokens.ts        # primitive tokens (palette, spacing scale, radii, shadows)
├── semantic.ts      # semantic tokens mapped from primitives (light + dark)
├── typography.ts    # font families, sizes, weights, line-heights
├── motion.ts        # durations + easing
├── useTheme.ts      # hook → resolved semantic theme for current color scheme
└── index.ts
```

- **Primitives** = raw values (e.g. `palette.neonGreen`).
- **Semantic** = intent-based (e.g. `semantic.success` → `palette.neonGreen` in light, darker in dark).
- Components consume **semantic** tokens only. Primitives are never referenced outside `theme/`.

---

## 3. Color Tokens

### 3.1 Brand palette (primitive)
| Token | Value | Use |
|-------|-------|-----|
| `brand.peach` | `#FF8A5C` | primary brand / CTA |
| `brand.peachDeep` | `#F26B3A` | pressed / emphasis |
| `brand.neonGreen` | `#B4F04C` | income / success accents |
| `brand.ink` | `#12100E` | dark surface / text (brutalist border) |
| `brand.paper` | `#FBF8F4` | light surface |

### 3.2 Semantic (light theme)
| Token | Value | Notes |
|-------|-------|-------|
| `background` | `#FBF8F4` | app background |
| `surface` | `#FFFFFF` | cards, sheets |
| `surfaceMuted` | `#F2EEE8` | inputs, list separators |
| `border` | `#12100E` | strong 2px borders (brutalist) |
| `text` | `#12100E` | primary text |
| `textMuted` | `#5C554D` | secondary text |
| `textOnPrimary` | `#FFFFFF` | text on peach CTA |
| `primary` | `#FF8A5C` | CTAs, active tab, focus |
| `primaryPressed` | `#F26B3A` | pressed state |
| `success` | `#2E7D32` | income, positive deltas |
| `danger` | `#C62828` | expense, destructive, over-budget |
| `warning` | `#B26A00` | near-limit, pending |
| `info` | `#1565C0` | informational |
| `overlay` | `rgba(18,16,14,0.45)` | modal scrim |

### 3.3 Semantic (dark theme)
| Token | Value |
|-------|-------|
| `background` | `#12100E` |
| `surface` | `#1E1B18` |
| `surfaceMuted` | `#2A2723` |
| `border` | `#3A3630` |
| `text` | `#F7F3EE` |
| `textMuted` | `#A9A29A` |
| `primary` | `#FF9E73` |
| `primaryPressed` | `#FF8A5C` |
| `success` | `#8BD97A` |
| `danger` | `#FF6B6B` |
| `warning` | `#FFB74D` |
| `info` | `#64B5F6` |
| `overlay` | `rgba(0,0,0,0.6)` |

---

## 4. Typography

- **Font:** system-native by default; optional custom `SpaceGrotesk` / `Inter` bundled as assets for
  a distinctive brand feel. Set `fontFamily` only via tokens.
- Type scale (use `fontSize` + `lineHeight` together, never one without the other):

| Role | Size / Line | Weight | Notes |
|------|------------|--------|-------|
| `display` | 40 / 44 | 700 | Balance hero on Home |
| `title1` | 28 / 32 | 700 | Screen titles |
| `title2` | 22 / 26 | 700 | Card titles |
| `title3` | 18 / 22 | 600 | Section headers |
| `body` | 16 / 22 | 400 | Default text |
| `bodyStrong` | 16 / 22 | 600 | Emphasis |
| `caption` | 14 / 18 | 400 | Secondary |
| `label` | 12 / 16 | 600 | Overlines, tab labels, buttons |
| `mono` | 16 / 22 | 500 | Amounts (tabular-nums) |

- **Amounts always use `mono`** with `fontVariant: ['tabular-nums']` so digits align.
- Line length: keep text columns ≤ 40ch.

---

## 5. Spacing & Layout

- **Base unit = 4.** Spacing scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Tokens: `spacing.xs(4) sm(8) md(16) lg(24) xl(32) xxl(48)`.
- **Screen gutter:** 16 (20 on large screens).
- **Border radius:** `sm(8) md(12) lg(20) pill(999)`. Brutalist cards use `sm`/`md` (sharp feel);
  sheets use `lg` top corners.
- **Border width:** `hairline(1)` for subtle, `strong(2)` for brutalist outlines.
- **Shadows (hard, no blur):** `shadow.card = { offset:{w:4,h:4}, radius:0, color:'#12100E' }`
  (light) / softer in dark. No soft glows.
- **Max width:** content 640; center on tablets.

---

## 6. Iconography

- Primary set: **`lucide-react-native`** (stroke-based, consistent 2px, geometric).
- Filled/multicolor where needed: `@expo/vector-icons` (MaterialIcons, Ionicons).
- Icon size scale: `sm(16) md(20) lg(24) xl(32)`.
- Category icons: map from `src/data/categoryIcons.json` (icon name → lucide glyph).
- Buttons: icon + label spacing 8; icons never smaller than 16.

---

## 7. Motion

- **Durations:** `fast(150ms) normal(250ms) slow(350ms)`.
- **Easing:** `standard = cubic-bezier(0.2,0,0,1)`, `decelerate = cubic-bezier(0,0,0,1)`,
  `accelerate = cubic-bezier(0.3,0,1,1)`.
- **Use cases:**
  - Sheets: slide-up `250ms` decelerate; scrim fade `150ms`.
  - Screen transitions: default native (no custom animation unless needed).
  - List items: layout animation `250ms` standard.
  - Progress bars / rings: animate `300ms` decelerate.
  - Confetti/milestone (goal achieved): `500ms` spring, only with `reducedMotion` off.
- **Respect `AccessibilityInfo.isReduceMotionEnabled()`.** When reduced, drop all animations.

---

## 8. Core Components

> Defined in `src/components/ui` and exported from `src/components/ui/index.ts`.

| Component | Description |
|-----------|-------------|
| `Button` | Variants: `primary`, `secondary`, `ghost`, `danger`; sizes `sm/md/lg`; loading + disabled. Min height 44. |
| `Card` | Brutalist container: 2px border, hard shadow, `surface` bg, radius `md`. Pressable optional. |
| `Input` | Text field w/ label, error state, helper text, `surfaceMuted` bg, 2px focus border. |
| `Select` | Dropdown / bottom-sheet picker (wallets, categories, period). |
| `AmountInput` | Numeric input with currency prefix, decimal-aware, `mono`. |
| `Chip` | Filter chips / tags; selected = peach fill. |
| `Switch` | Boolean toggle (theme-aware). |
| `SegmentedControl` | Period/kind selector (Expense/Income, Week/Month/Year). |
| `ProgressBar` | Deterministic progress, color-aware (success/warning/danger by %). |
| `ProgressRing` | Circular progress for goals. |
| `Sheet` | Bottom sheet (snap points, grabber, scroll). |
| `Modal` | Centered dialog w/ scrim. |
| `EmptyState` | Icon + title + body + optional CTA. |
| `ListItem` | Icon + title + subtitle + trailing value/chevron. |
| `Avatar`/`IconBadge` | Colored category/wallet glyphs. |
| `Skeleton` | Loading placeholder (theme-aware shimmer). |
| `Toast` | Success/error/info transient message. |
| `FAB` | Floating "+" quick-add on Home. |
| `SectionHeader` | Title + optional action ("See all"). |
| `BalanceHero` | Big display balance + trend delta. |
| `BudgetHealthBar` | Budget progress with status color + label. |

---

## 9. Screens & Layout Patterns

- **Tabs (bottom):** Home, Stats, Wallets, Budgets, Goals, Settings. Active tab = peach icon + ink
  label; inactive = muted. Tab bar: `surface` bg, top hairline.
- **Home:** `BalanceHero` → quick actions (Add Expense / Add Income / Transfer) → recent
  transactions → budget health summary.
- **Quick add:** a `Sheet` (or dedicated route) with `AmountInput`, kind `SegmentedControl`,
  category chips, wallet `Select`, optional note/receipt. Save button pinned bottom.
- **Stats:** period `SegmentedControl` (This week/month/year) → summary cards (Income, Expense,
  Net) → category breakdown chart → trend line.
- **List rows:** 56pt min, icon badge left, title + subtitle middle, amount right (colored by kind).
- **Empty states:** friendly illustration glyph + "Add your first transaction".

---

## 10. Accessible Design

- **Contrast:** all text ≥ 4.5:1; large text ≥ 3:1.
- **Touch targets:** ≥ 44×44 pt.
- **Labels:** every icon-only button has `accessibilityLabel`; every input has a label.
- **Focus order** respects natural reading order; modals trap focus.
- **Dynamic Type:** use `allowFontScaling` (default true); cap scale at 1.6 for `display`.
- **Reduce motion** honored globally.
- **Colors:** never encode meaning by color alone — pair with icons/labels (e.g. `+`/`−`).

---

## 11. Brand Assets

- **App name:** TapBudget (PeachX). Tagline: "Money in a tap."
- **Icon:** peach circle on ink background with a simple coin/leaf glyph (see `assets/icon.png`).
- **Splash:** ink background, peach logo, subtle fade-in.
- **Typography pairing:** `Space Grotesk` (display/headings) + `Inter` (body) if bundled, else system.
- **Tone of voice:** friendly, confident, zero jargon. Numbers always tabular.

---

## 12. How to Add a Component

1. Create `src/components/ui/MyComponent.tsx` (PascalCase).
2. Import only from `src/theme` and other `ui` primitives — never raw tokens inline.
3. Export from `src/components/ui/index.ts`.
4. Add a story/example in `src/components/ui/__stories__/` and a unit test (see `TESTING.md`).
5. Document any new token in this file.
