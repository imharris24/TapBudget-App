import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useHaptic } from '@/hooks/useHaptic';
import { radius, spacing, typeScale, useTheme } from '@/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

const sizeHeight: Record<ButtonSize, number> = {
  sm: 40,
  md: 48,
  lg: 56,
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  disabled,
  onPress,
  style,
  children,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const fire = useHaptic();

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? colors.textOnPrimary
      : variant === 'secondary'
        ? colors.primary
        : colors.textMuted;

  const variantStyle = (pressed: boolean) => {
    switch (variant) {
      case 'primary':
        return { backgroundColor: pressed ? colors.primaryPressed : colors.primary };
      case 'secondary':
        return { borderColor: colors.primary, borderWidth: 1 };
      case 'ghost':
        return { backgroundColor: pressed ? colors.surfaceMuted : 'transparent' };
      case 'danger':
        return { backgroundColor: pressed ? colors.danger : colors.danger };
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={(event) => {
        fire('selection');
        onPress?.(event);
      }}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        { minHeight: sizeHeight[size], opacity: disabled || loading ? 0.5 : 1 },
        variantStyle(pressed),
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.content}>
          {leftIcon ? <View style={styles.icon}>{leftIcon}</View> : null}
          <Text style={[styles.label, { color: textColor }]}>{children}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    ...typeScale.label,
  },
});
