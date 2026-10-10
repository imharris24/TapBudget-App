import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs, rf } from '../../constants/responsive';

export { Colors, theme, rs, rf };

/**
 * Hairline card/row border. Every resting surface pairs this with a shadow
 * (`theme.shadow.sm`) — never one without the other.
 */
export const hairline = 'rgba(15,23,42,0.06)';

/**
 * Prop-format typography tokens for **native** children.
 *
 * Native children ignore `StyleSheet`, so text styles ship as props:
 * `<Text textStyle={typeProp.heading} />`.
 * Values mirror `theme.typography` (already run through `rf()`).
 */
const type = (name) => {
  const t = theme.typography[name];
  const out = { fontSize: t.fontSize, fontWeight: t.fontWeight };
  if (t.letterSpacing !== undefined) out.letterSpacing = t.letterSpacing;
  return out;
};

export const typeProp = {
  display: type('display'),
  hero: type('hero'),
  title: type('title'),
  heading: type('heading'),
  subheading: type('subheading'),
  body: type('body'),
  bodyMedium: type('bodyMedium'),
  caption: type('caption'),
  label: type('label'),
  micro: type('micro'),
  fieldLabel: type('fieldLabel'),
  input: type('input'),
  button: type('button'),
  money: type('money'),
  moneyLarge: type('moneyLarge'),
};

/**
 * Attach a color to a typography token: `withColor(typeProp.body, Colors.textSecondary)`.
 * @param {{fontSize?: number, fontWeight?: string, letterSpacing?: number}} token
 * @param {string} color
 */
export const withColor = (token, color) => ({ ...token, color });

/**
 * Prop-format spacing tokens for **native** layout children
 * (`<Column spacing={spaceProp.lg} />`, `<Row spacing={spaceProp.sm} />`).
 * Use these instead of flexbox `gap`, which native children ignore.
 */
export const spaceProp = {
  xxs: theme.spacing.xxs,
  xs: theme.spacing.xs,
  sm: theme.spacing.sm,
  md: theme.spacing.md,
  lg: theme.spacing.lg,
  xl: theme.spacing.xl,
  xxl: theme.spacing.xxl,
  xxxl: theme.spacing.xxxl,
};

/** Prop-format radius tokens (usable in native `style.borderRadius`). */
export const radiusProp = {
  sm: theme.radius.sm,
  md: theme.radius.md,
  lg: theme.radius.lg,
  xl: theme.radius.xl,
  xxl: theme.radius.xxl,
  pill: theme.radius.pill,
  full: theme.radius.full,
};

/** Shared fill for native `style` props (cards, sheets, rows). */
export const surfaceStyle = {
  backgroundColor: Colors.surface,
  borderRadius: radiusProp.xl,
  borderWidth: 1,
  borderColor: hairline,
};
