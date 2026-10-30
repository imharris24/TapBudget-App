import { StyleSheet, Text, View } from 'react-native';

import { spacing, typeScale, useTheme } from '@/theme';

export interface PlaceholderScreenProps {
  title: string;
  caption?: string;
}

export function PlaceholderScreen({ title, caption }: PlaceholderScreenProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.caption, { color: colors.textMuted }]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    ...typeScale.title2,
  },
  caption: {
    ...typeScale.body,
    textAlign: 'center',
  },
});
