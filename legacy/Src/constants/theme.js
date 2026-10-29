import { Platform, StyleSheet } from 'react-native';
import Colors from './colors';
import { rs, rf } from './responsive';

const theme = {
  spacing: {
    xxs: rs(2),
    xs: rs(4),
    sm: rs(8),
    md: rs(12),
    lg: rs(16),
    xl: rs(20),
    xxl: rs(24),
    xxxl: rs(32),
  },

  radius: {
    sm: rs(8),
    md: rs(12),
    lg: rs(14),
    xl: rs(16),
    xxl: rs(20),
    pill: rs(28),
    full: 999,
  },

  typography: {
    display: { fontSize: rf(34), fontWeight: '800', letterSpacing: -0.5 },
    hero: { fontSize: rf(32), fontWeight: '800', letterSpacing: -0.5 },
    title: { fontSize: rf(28), fontWeight: '800', letterSpacing: -0.5 },
    heading: { fontSize: rf(18), fontWeight: '700' },
    subheading: { fontSize: rf(16), fontWeight: '700' },
    body: { fontSize: rf(15), fontWeight: '400' },
    bodyMedium: { fontSize: rf(15), fontWeight: '500' },
    caption: { fontSize: rf(13), fontWeight: '500' },
    label: { fontSize: rf(12), fontWeight: '600', letterSpacing: 0.5 },
    micro: { fontSize: rf(10), fontWeight: '700', letterSpacing: 0.5 },
    fieldLabel: { fontSize: rf(11), fontWeight: '700', letterSpacing: 1 },
    input: { fontSize: rf(16), fontWeight: '500' },
    button: { fontSize: rf(16), fontWeight: '700' },
    money: { fontSize: rf(16), fontWeight: '700', letterSpacing: -0.3 },
    moneyLarge: { fontSize: rf(18), fontWeight: '700' },
  },

  shadow: {
    sm: Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
      android: { elevation: 1 },
    }),
    md: Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 3 },
    }),
    lg: Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
    }),
    primary: Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
};

export const cardStyle = StyleSheet.create({
  base: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  padded: {
    padding: theme.spacing.lg,
  },
});

export const gradientCardStyle = StyleSheet.create({
  base: {
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    ...theme.shadow.primary,
  },
});

export const inputStyle = StyleSheet.create({
  base: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    fontSize: theme.typography.input.fontSize,
    color: Colors.textPrimary,
  },
});

export const chipStyle = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.xxl,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  active: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
});

export const emptyStateStyle = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl + theme.spacing.lg,
  },
  iconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(40),
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  title: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.xxl,
    lineHeight: theme.spacing.xl,
  },
});

export const buttonStyle = StyleSheet.create({
  primary: {
    backgroundColor: Colors.primary,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: theme.spacing.sm,
    ...theme.shadow.primary,
  },
  primaryText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default theme;