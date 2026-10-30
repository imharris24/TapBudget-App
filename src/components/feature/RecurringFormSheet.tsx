import { useEffect } from 'react';
import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, SegmentedControl, Sheet } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { RecurringTransaction } from '@/db/repositories/recurring';
import type { Wallet } from '@/db/repositories/wallets';
import { DAY_OF_WEEK_OPTIONS, RECURRING_FREQUENCY_META, RECURRING_FREQUENCY_OPTIONS } from '@/features/recurring';
import {
  createRecurringSchema,
  updateRecurringSchema,
  type RecurringFrequency,
  type TxKind,
} from '@/lib/schemas';
import { formatMoney, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { CategoryPicker } from './CategoryPicker';

export interface RecurringFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    walletId: string;
    categoryId: string | null;
    amount: number;
    kind: TxKind;
    frequency: RecurringFrequency;
    interval: number;
    dayOfWeek: number | null;
    dayOfMonth: number | null;
    startOn: number;
    reminderDays: number;
    note: string | null;
  }) => Promise<unknown> | void;
  wallets: Wallet[];
  categories: Category[];
  recurring?: RecurringTransaction;
  submitLabel?: string;
}

interface RecurringFormValues {
  amount: string;
  kind: TxKind;
  frequency: RecurringFrequency;
  interval: string;
  dayOfWeek: string;
  dayOfMonth: string;
  walletId: string;
  categoryId: string;
  startOn: string;
  reminderDays: string;
  note: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<RecurringFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof RecurringFormValues | undefined;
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

function formatDateInput(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

const FREQUENCY_OPTIONS = RECURRING_FREQUENCY_OPTIONS.filter(
  (option) => option.value !== 'custom',
);

export function RecurringFormSheet({
  visible,
  onClose,
  onSubmit,
  wallets,
  categories,
  recurring,
  submitLabel = 'Save rule',
}: RecurringFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = recurring !== undefined;
  const currency = wallets[0]?.currency ?? 'USD';

  const { handleSubmit, reset, setError, setValue, watch } = useForm<RecurringFormValues>({
    defaultValues: {
      amount: recurring ? formatMoney(recurring.amount, currency) : '',
      kind: recurring?.kind ?? 'expense',
      frequency: recurring?.frequency ?? 'monthly',
      interval: recurring ? String(recurring.interval) : '1',
      dayOfWeek: recurring?.dayOfWeek != null ? String(recurring.dayOfWeek) : '',
      dayOfMonth: recurring?.dayOfMonth != null ? String(recurring.dayOfMonth) : '',
      walletId: recurring?.walletId ?? wallets[0]?.id ?? '',
      categoryId: recurring?.categoryId ?? '',
      startOn: recurring ? formatDateInput(recurring.startOn) : '',
      reminderDays: recurring ? String(recurring.reminderDays) : '1',
      note: recurring?.note ?? '',
    },
  });

  const kind = watch('kind');
  const frequency = watch('frequency');
  const walletId = watch('walletId');

  useEffect(() => {
    if (!recurring && !watch('startOn')) {
      setValue('startOn', formatDateInput(Date.now()));
    }
  }, [recurring, setValue, watch]);

  useEffect(() => {
    if (!recurring && !watch('walletId') && wallets.length > 0) {
      const first = wallets[0];
      if (first) {
        setValue('walletId', first.id);
      }
    }
  }, [wallets, recurring, setValue, watch]);

  function submit(values: RecurringFormValues) {
    const amount = toMinor(values.amount || '0', currency);
    const startOn = parseDateInput(values.startOn);
    const payload = {
      walletId: values.walletId,
      categoryId: values.categoryId ? values.categoryId : null,
      amount,
      kind: values.kind,
      frequency: values.frequency,
      interval: Number(values.interval) || 1,
      dayOfWeek: values.frequency === 'weekly' && values.dayOfWeek ? Number(values.dayOfWeek) : null,
      dayOfMonth:
        (values.frequency === 'monthly' || values.frequency === 'custom') && values.dayOfMonth
          ? Number(values.dayOfMonth)
          : null,
      startOn: startOn ?? Date.now(),
      reminderDays: Number(values.reminderDays) || 0,
      note: values.note ? values.note : null,
    };
    const result = isEdit
      ? updateRecurringSchema.safeParse({ ...payload, id: recurring.id })
      : createRecurringSchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    void onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit rule' : 'New rule'}>
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Type</Text>
        <SegmentedControl
          options={[
            { label: 'Expense', value: 'expense' as const },
            { label: 'Income', value: 'income' as const },
          ]}
          value={kind}
          onChange={(value) => setValue('kind', value)}
        />
      </View>

      <Input
        label="Amount"
        value={watch('amount')}
        onChangeText={(value) => setValue('amount', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={currency}
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Frequency</Text>
        <SegmentedControl
          options={FREQUENCY_OPTIONS}
          value={frequency}
          onChange={(value) => setValue('frequency', value)}
        />
      </View>

      <Input
        label="Every"
        value={watch('interval')}
        onChangeText={(value) => setValue('interval', value, { shouldValidate: false })}
        placeholder="1"
        keyboardType="number-pad"
        helper={RECURRING_FREQUENCY_META[frequency].short}
      />

      {frequency === 'weekly' ? (
        <View style={styles.field}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Day of week</Text>
          <View style={styles.chipRow}>
            {DAY_OF_WEEK_OPTIONS.map((option) => {
              const selected = watch('dayOfWeek') === String(option.value);
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setValue('dayOfWeek', String(option.value))}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {frequency === 'monthly' ? (
        <Input
          label="Day of month"
          value={watch('dayOfMonth')}
          onChangeText={(value) => setValue('dayOfMonth', value, { shouldValidate: false })}
          placeholder="1-31"
          keyboardType="number-pad"
        />
      ) : null}

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Wallet</Text>
        <View style={styles.chipRow}>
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
                  style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}
                >
                  {w.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Category</Text>
        <CategoryPicker
          categories={categories}
          value={watch('categoryId')}
          onChange={(id) => setValue('categoryId', id ?? '')}
          allowClear
        />
      </View>

      <Input
        label="Starts on"
        value={watch('startOn')}
        onChangeText={(value) => setValue('startOn', value, { shouldValidate: false })}
        placeholder="2026-01-01"
        autoCapitalize="none"
      />

      <Input
        label="Remind me (days before)"
        value={watch('reminderDays')}
        onChangeText={(value) => setValue('reminderDays', value, { shouldValidate: false })}
        placeholder="1"
        keyboardType="number-pad"
        helper="0 = off"
      />

      <Input
        label="Note"
        value={watch('note')}
        onChangeText={(value) => setValue('note', value, { shouldValidate: false })}
        placeholder="Optional"
      />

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
});
