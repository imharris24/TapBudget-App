import { useEffect } from 'react';
import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, SegmentedControl, Sheet, Switch } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { Budget } from '@/db/repositories/budgets';
import type { Wallet } from '@/db/repositories/wallets';
import { BUDGET_PERIOD_OPTIONS } from '@/features/budgets';
import { createBudgetSchema, updateBudgetSchema, type BudgetPeriod } from '@/lib/schemas';
import { CURRENCIES, formatMoney, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { CategoryPicker } from './CategoryPicker';

export interface BudgetFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    categoryId: string;
    walletId: string | null;
    period: BudgetPeriod;
    amount: number;
    rollover: boolean;
    startsOn: number | null;
    endsOn: number | null;
  }) => Promise<unknown> | void;
  wallets: Wallet[];
  categories: Category[];
  budget?: Budget;
  submitLabel?: string;
}

interface BudgetFormValues {
  categoryId: string;
  walletId: string;
  period: BudgetPeriod;
  amount: string;
  rollover: boolean;
  startsOn: string;
  endsOn: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<BudgetFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof BudgetFormValues | undefined;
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

export function BudgetFormSheet({
  visible,
  onClose,
  onSubmit,
  wallets,
  categories,
  budget,
  submitLabel = 'Save budget',
}: BudgetFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = budget !== undefined;
  const expenseCategories = categories.filter((category) => category.kind === 'expense');

  const { handleSubmit, reset, setError, setValue, watch } = useForm<BudgetFormValues>({
    defaultValues: {
      categoryId: budget?.categoryId ?? expenseCategories[0]?.id ?? '',
      walletId: budget?.walletId ?? '',
      period: budget?.period ?? 'monthly',
      amount: budget ? formatMoney(budget.amount, 'USD') : '',
      rollover: budget?.rollover ?? false,
      startsOn: budget ? formatDateInput(budget.startsOn) : '',
      endsOn: budget ? formatDateInput(budget.endsOn) : '',
    },
  });

  const period = watch('period');
  const categoryId = watch('categoryId');
  const selectedCategory = expenseCategories.find((category) => category.id === categoryId) ?? null;
  const currency = wallets[0]?.currency ?? 'USD';
  const walletId = watch('walletId');

  useEffect(() => {
    if (!categoryId && expenseCategories.length > 0) {
      const first = expenseCategories[0];
      if (first) {
        setValue('categoryId', first.id);
      }
    }
  }, [categoryId, expenseCategories, setValue]);

  async function submit(values: BudgetFormValues) {
    const amount = toMinor(values.amount || '0', currency);
    const startsOn = period === 'custom' ? parseDateInput(values.startsOn) : null;
    const endsOn = period === 'custom' ? parseDateInput(values.endsOn) : null;
    const payload = {
      categoryId: values.categoryId,
      walletId: values.walletId ? values.walletId : null,
      period: values.period,
      amount,
      rollover: values.rollover,
      startsOn,
      endsOn,
    };
    const result = isEdit
      ? updateBudgetSchema.safeParse({ ...payload, id: budget.id })
      : createBudgetSchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    await onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit budget' : 'New budget'}>
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Category</Text>
        <CategoryPicker
          categories={expenseCategories}
          value={watch('categoryId')}
          onChange={(id) => setValue('categoryId', id ?? '')}
          allowClear={false}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Period</Text>
        <SegmentedControl
          options={BUDGET_PERIOD_OPTIONS}
          value={period}
          onChange={(value) => setValue('period', value)}
        />
      </View>

      {period === 'custom' ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Input
              label="Starts"
              value={watch('startsOn')}
              onChangeText={(value) => setValue('startsOn', value, { shouldValidate: false })}
              placeholder="2026-01-01"
              autoCapitalize="none"
            />
          </View>
          <View style={styles.flex}>
            <Input
              label="Ends"
              value={watch('endsOn')}
              onChangeText={(value) => setValue('endsOn', value, { shouldValidate: false })}
              placeholder="2026-01-31"
              autoCapitalize="none"
            />
          </View>
        </View>
      ) : null}

      <Input
        label="Limit"
        value={watch('amount')}
        onChangeText={(value) => setValue('amount', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Wallet</Text>
        <View style={styles.chipRow}>
          <Pressable
            key="all-wallets"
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
              All wallets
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

      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Text style={[styles.fieldLabel, { color: colors.text }]}>Rollover</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>
            Carry unused into the next period
          </Text>
        </View>
        <Switch
          label="Rollover"
          value={watch('rollover')}
          onValueChange={(value) => setValue('rollover', value)}
        />
      </View>

      {selectedCategory ? (
        <Text style={[styles.caption, { color: colors.textTertiary }]}>
          Budgeting for {selectedCategory.name}
        </Text>
      ) : null}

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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
  caption: {
    ...typeScale.caption,
  },
});
