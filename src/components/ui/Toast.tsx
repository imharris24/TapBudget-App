import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, shadows, spacing, typeScale, useTheme } from '@/theme';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastProps {
  visible: boolean;
  message: string;
  variant?: ToastVariant;
  duration?: number;
  onDismiss?: () => void;
}

export function Toast({
  visible,
  message,
  variant = 'info',
  duration = 3000,
  onDismiss,
}: ToastProps) {
  const { colors } = useTheme();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => onDismiss?.(), duration);
    return () => clearTimeout(timer);
  }, [visible, duration, onDismiss]);

  if (!visible) return null;

  const accent =
    variant === 'success' ? colors.success : variant === 'error' ? colors.danger : colors.info;

  return (
    <View
      accessibilityRole="alert"
      accessible
      style={[
        styles.toast,
        { backgroundColor: colors.surface, borderColor: colors.border, ...shadows.modal },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: accent }]} />
      <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
  },
  message: {
    ...typeScale.body,
    flex: 1,
  },
});
