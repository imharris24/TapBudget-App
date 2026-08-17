import { Platform, StyleSheet } from 'react-native';
import Colors from './colors';

const theme = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },

  radius: {
    sm: 8,
    md: 12,
    lg: 14,
    xl: 16,
    xxl: 20,
    pill: 28,
    full: 999,
  },

  typography: {
    hero: { fontSize: 32, fontWeight: '800', letterSpacing: -0.5 },
    title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.3 },
    heading: { fontSize: 18, fontWeight: '700' },
    subheading: { fontSize: 16, fontWeight: '600' },
    body: { fontSize: 15, fontWeight: '400' },
    bodyMedium: { fontSize: 15, fontWeight: '500' },
    caption: { fontSize: 13, fontWeight: '500' },
    label: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5 },
    micro: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
    amount: { fontSize: 36, fontWeight: '700', letterSpacing: -0.5 },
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
    fontSize: 15,
    color: Colors.textPrimary,
  },
});

export const chipStyle = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    paddingVertical: 48,
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
  },
});

export const buttonStyle = StyleSheet.create({
  primary: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    ...theme.shadow.primary,
  },
  primaryText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default theme;
