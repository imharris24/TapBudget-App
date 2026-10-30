import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface EmptyStateProps {
  icon: string;
  title: string;
  caption?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, caption, action }: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
        <FeatureIcon name={icon} size={28} color={colors.textTertiary} />
      </View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {caption ? <Text style={[styles.caption, { color: colors.textMuted }]}>{caption}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typeScale.title3,
    textAlign: 'center',
  },
  caption: {
    ...typeScale.body,
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.sm,
  },
});
