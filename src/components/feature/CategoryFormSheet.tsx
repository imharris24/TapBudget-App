import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, SegmentedControl, Sheet } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import { CATEGORY_ICON_PRESETS, CATEGORY_KIND_OPTIONS } from '@/features/categories/meta';
import { COLOR_PRESETS } from '@/features/presets';
import { createCategorySchema, updateCategorySchema, type CategoryKind } from '@/lib/schemas';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface CategoryFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    kind: CategoryKind;
    icon: string | null;
    color: string | null;
  }) => Promise<unknown> | void;
  category?: Category;
  submitLabel?: string;
}

interface CategoryFormValues {
  name: string;
  kind: CategoryKind;
  icon: string;
  color: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<CategoryFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof CategoryFormValues | undefined;
    if (field) {
      setError(field, { message: issue.message });
    }
  }
}

export function CategoryFormSheet({
  visible,
  onClose,
  onSubmit,
  category,
  submitLabel = 'Save category',
}: CategoryFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = category !== undefined;

  const { handleSubmit, reset, setError, setValue, watch } = useForm<CategoryFormValues>({
    defaultValues: {
      name: category?.name ?? '',
      kind: category?.kind ?? 'expense',
      icon: category?.icon ?? 'Tag',
      color: category?.color ?? COLOR_PRESETS[0],
    },
  });

  const kind = watch('kind');
  const color = watch('color');
  const icon = watch('icon');

  async function submit(values: CategoryFormValues) {
    const payload = {
      name: values.name,
      kind: values.kind,
      icon: values.icon,
      color: values.color,
    };
    const result = isEdit
      ? updateCategorySchema.safeParse({ ...payload, id: category.id })
      : createCategorySchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    await onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit category' : 'New category'}>
      <Input
        label="Name"
        value={watch('name')}
        onChangeText={(value) => setValue('name', value, { shouldValidate: false })}
        placeholder="e.g. Coffee"
        autoCapitalize="words"
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Kind</Text>
        <SegmentedControl
          options={CATEGORY_KIND_OPTIONS}
          value={kind}
          onChange={(value) => setValue('kind', value)}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Icon</Text>
        <View style={styles.swatchRow}>
          {CATEGORY_ICON_PRESETS.map((name) => {
            const selected = name === icon;
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityLabel={name}
                accessibilityState={{ selected }}
                onPress={() => setValue('icon', name)}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: selected ? colors.primarySubtle : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <FeatureIcon name={name} color={selected ? colors.primary : colors.textMuted} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Color</Text>
        <View style={styles.swatchRow}>
          {COLOR_PRESETS.map((preset) => {
            const selected = preset === color;
            return (
              <Pressable
                key={preset}
                accessibilityRole="button"
                accessibilityLabel={preset}
                accessibilityState={{ selected }}
                onPress={() => setValue('color', preset)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: preset },
                  selected && styles.colorSwatchSelected,
                ]}
              />
            );
          })}
        </View>
      </View>

      <Button
        variant="primary"
        fullWidth
        onPress={() => {
          void handleSubmit(submit)();
        }}
      >
        {submitLabel}
      </Button>
      <Button variant="ghost" fullWidth onPress={onClose}>
        Cancel
      </Button>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.sm,
  },
  fieldLabel: {
    ...typeScale.label,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
  },
  colorSwatchSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
});
