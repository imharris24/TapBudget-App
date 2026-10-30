import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Category } from '@/db/repositories/categories';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface CategoryPickerProps {
  categories: Category[];
  value: string | null;
  onChange: (id: string | null) => void;
  allowClear?: boolean;
}

export function CategoryPicker({ categories, value, onChange, allowClear = true }: CategoryPickerProps) {
  const { colors } = useTheme();

  function chip(
    keyValue: string,
    selected: boolean,
    onPress: () => void,
    label: string,
    icon?: string,
  ) {
    return (
      <Pressable
        key={keyValue}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? colors.primary : colors.surfaceMuted,
            borderColor: selected ? colors.primary : colors.border,
          },
        ]}
      >
        {icon ? (
          <FeatureIcon name={icon} size={16} color={selected ? colors.textOnPrimary : colors.text} />
        ) : null}
        <Text style={[styles.label, { color: selected ? colors.textOnPrimary : colors.text }]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {allowClear ? chip('all', value === null, () => onChange(null), 'All') : null}
      {categories.map((category) =>
        chip(category.id, value === category.id, () => onChange(category.id), category.name, category.icon ?? undefined),
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    paddingHorizontal: spacing.md,
  },
  label: {
    ...typeScale.caption,
  },
});
