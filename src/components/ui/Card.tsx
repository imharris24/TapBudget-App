import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { borderWidth, radius, shadows, spacing, useTheme } from '@/theme';

export interface CardProps extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
  children: ReactNode;
}

export function Card({ onPress, padded = true, style, children, ...rest }: CardProps) {
  const { colors } = useTheme();

  const cardStyle = [
    styles.base,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      ...shadows.card,
    },
    padded && styles.padded,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [...cardStyle, pressed && { ...shadows.floating }]}
        {...rest}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.xl,
    borderWidth: borderWidth.hairline,
  },
  padded: {
    padding: spacing.lg,
  },
});
