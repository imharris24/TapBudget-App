import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';
import { hairline } from './tokens';
import Button from './Button';

/**
 * Shared empty surface (DESIGN.md §5.10) — BRAND (RN) layer.
 *
 * 80×80 circular `surface` chip with hairline, icon 40 `textDisabled`,
 * `heading` title, `body-1` `textSecondary` subtitle, one call-to-action.
 */
export default function EmptyState({ icon = 'sparkles-outline', title, message, actionLabel, onAction, style }) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.chip}>
        <Ionicons name={icon} size={40} color={Colors.textDisabled} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="primary" onPress={onAction} style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xxl,
    paddingVertical: theme.spacing.xxxl,
  },
  chip: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(40),
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  title: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.4,
    marginBottom: theme.spacing.sm,
  },
  message: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: theme.spacing.xl,
  },
  action: {
    marginTop: theme.spacing.xl,
  },
});
