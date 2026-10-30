import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, Sheet } from '@/components/ui';
import type { Goal } from '@/db/repositories/goals';
import type { Wallet } from '@/db/repositories/wallets';
import { COLOR_PRESETS } from '@/features/presets';
import { GOAL_ICON_PRESETS } from '@/features/goals';
import { createGoalSchema, updateGoalSchema } from '@/lib/schemas';
import { CURRENCIES, formatMoney, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface GoalFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    targetAmount: number;
    monthlyTarget: number | null;
    targetDate: number | null;
    walletId: string | null;
    icon: string | null;
    color: string | null;
  }) => Promise<unknown> | void;
  wallets: Wallet[];
  goal?: Goal;
  submitLabel?: string;
}

interface GoalFormValues {
  name: string;
  targetAmount: string;
  monthlyTarget: string;
  targetDate: string;
  walletId: string;
  icon: string;
  color: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<GoalFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof GoalFormValues | undefined;
    if (field) {
      setError(field, { message: issue.message });
    }
  }
}

function parseDateInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatDateInput(ms: number | null): string {
  if (ms === null) {
    return '';
  }
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

export function GoalFormSheet({
  visible,
  onClose,
  onSubmit,
  wallets,
  goal,
  submitLabel = 'Save goal',
}: GoalFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = goal !== undefined;
  const currency = wallets[0]?.currency ?? 'USD';

  const { handleSubmit, reset, setError, setValue, watch } = useForm<GoalFormValues>({
    defaultValues: {
      name: goal?.name ?? '',
      targetAmount: goal ? formatMoney(goal.targetAmount, currency) : '',
      monthlyTarget: goal?.monthlyTarget ? formatMoney(goal.monthlyTarget, currency) : '',
      targetDate: goal ? formatDateInput(goal.targetDate) : '',
      walletId: goal?.walletId ?? '',
      icon: goal?.icon ?? 'PiggyBank',
      color: goal?.color ?? COLOR_PRESETS[0],
    },
  });

  const icon = watch('icon');
  const color = watch('color');
  const walletId = watch('walletId');

  async function submit(values: GoalFormValues) {
    const payload = {
      name: values.name.trim(),
      targetAmount: toMinor(values.targetAmount || '0', currency),
      monthlyTarget: values.monthlyTarget ? toMinor(values.monthlyTarget, currency) : null,
      targetDate: parseDateInput(values.targetDate),
      walletId: values.walletId ? values.walletId : null,
      icon: values.icon,
      color: values.color,
    };
    const result = isEdit
      ? updateGoalSchema.safeParse({ ...payload, id: goal.id })
      : createGoalSchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    await onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit goal' : 'New goal'}>
      <Input
        label="Name"
        value={watch('name')}
        onChangeText={(value) => setValue('name', value, { shouldValidate: false })}
        placeholder="e.g. Emergency fund"
        autoCapitalize="words"
      />

      <Input
        label="Target amount"
        value={watch('targetAmount')}
        onChangeText={(value) => setValue('targetAmount', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />

      <View style={styles.row}>
        <View style={styles.flex}>
          <Input
            label="Monthly target"
            value={watch('monthlyTarget')}
            onChangeText={(value) => setValue('monthlyTarget', value, { shouldValidate: false })}
            placeholder="Optional"
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.flex}>
          <Input
            label="Target date"
            value={watch('targetDate')}
            onChangeText={(value) => setValue('targetDate', value, { shouldValidate: false })}
            placeholder="2026-12-31"
            autoCapitalize="none"
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Wallet</Text>
        <View style={styles.chipRow}>
          <Pressable
            key="no-wallet"
            accessibilityRole="button"
            accessibilityState={{ selected: !walletId }}
            onPress={() => setValue('walletId', '')}
            style={[
              styles.chip,
              {
                backgroundColor: !walletId ? colors.primary : colors.surfaceMuted,
                borderColor: !walletId ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[styles.chipText, { color: !walletId ? colors.textOnPrimary : colors.text }]}
            >
              No wallet
            </Text>
          </Pressable>
          {wallets.map((w) => {
            const selected = w.id === walletId;
            return (
              <Pressable
                key={w.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setValue('walletId', w.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: selected ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {w.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Icon</Text>
        <View style={styles.swatchRow}>
          {GOAL_ICON_PRESETS.map((name) => {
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
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typeScale.caption,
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
