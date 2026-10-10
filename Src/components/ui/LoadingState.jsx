import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Colors from '../../constants/colors';
import theme from '../../constants/theme';
import { rs } from '../../constants/responsive';

/**
 * Shared loading surface (DESIGN.md §5.10) — BRAND (RN) layer.
 *
 * Centered `ActivityIndicator` (`primary`); `label` only when the wait is
 * user-visible (a blocked save/refresh), never for silent background loads.
 */
export default function LoadingState({ label, style }) {
  return (
    <View style={[styles.container, style]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: rs(240),
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  label: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    marginTop: theme.spacing.md,
    textAlign: 'center',
  },
});
