import { Pressable, StyleSheet, Text, View } from 'react-native';

import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';

export interface PinPadProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

export function PinPad({ value, onChange, length = 6, disabled = false }: PinPadProps) {
  const { colors } = useTheme();

  function press(key: string) {
    if (disabled) {
      return;
    }
    if (key === 'back') {
      onChange(value.slice(0, -1));
      return;
    }
    if (key === '') {
      return;
    }
    if (value.length >= length) {
      return;
    }
    onChange(value + key);
  }

  const dots = Array.from({ length }, (_, i) => i < value.length);

  return (
    <View style={styles.container}>
      <View style={styles.dotsRow} accessibilityLabel={`${value.length} digits entered`}>
        {dots.map((filled, i) => (
          <View
            key={`${i}-${filled}`}
            style={[
              styles.dot,
              {
                borderColor: colors.primary,
                backgroundColor: filled ? colors.primary : colors.surface,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.grid}>
        {KEYS.map((key, index) => {
          if (key === '') {
            return <View key={`empty-${index}`} style={styles.key} />;
          }
          const isBack = key === 'back';
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={isBack ? 'Delete digit' : `Digit ${key}`}
              disabled={disabled}
              onPress={() => press(key)}
              style={({ pressed }) => [
                styles.key,
                {
                  backgroundColor: pressed ? colors.surfaceMuted : 'transparent',
                  borderColor: colors.border,
                },
                disabled && { opacity: 0.5 },
              ]}
            >
              <Text style={[styles.keyText, { color: colors.text }]}>{isBack ? '⌫' : key}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 24,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 280,
    gap: spacing.md,
  },
  key: {
    width: 80,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
  },
  keyText: {
    ...typeScale.title2,
  },
});
