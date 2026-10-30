import { StyleSheet, Text, View } from 'react-native';

import { spacing, typeScale, useTheme } from '@/theme';

export function Splash() {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.mark, { backgroundColor: colors.primary }]} />
      <Text style={[styles.title, { color: colors.text }]}>TapBudget</Text>
      <Text style={[styles.tagline, { color: colors.textMuted }]}>Money in a tap.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  mark: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginBottom: spacing.sm,
  },
  title: {
    ...typeScale.title1,
  },
  tagline: {
    ...typeScale.body,
  },
});
