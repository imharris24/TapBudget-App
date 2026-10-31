import { useForm, type UseFormSetError } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ZodError } from 'zod';

import { Button, Input, SegmentedControl, Sheet } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { Transaction } from '@/db/repositories/transactions';
import type { Wallet } from '@/db/repositories/wallets';
import { TX_KIND_OPTIONS } from '@/features/transactions/meta';
import { createTransactionSchema, updateTransactionSchema, type TxKind } from '@/lib/schemas';
import { CURRENCIES, toMajor, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { CategoryPicker } from './CategoryPicker';
import { ReceiptAttachmentSection } from './ReceiptAttachmentSection';

export interface TransactionFormSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    walletId: string;
    amount: number;
    kind: TxKind;
    categoryId: string | null;
    note: string | null;
    happenedAt: number;
    currency: string;
  }) => Promise<unknown> | void;
  wallets: Wallet[];
  categories: Category[];
  transaction?: Transaction;
  submitLabel?: string;
  onDelete?: () => Promise<unknown> | void;
  isPro?: boolean;
}

interface TransactionFormValues {
  kind: TxKind;
  amount: string;
  walletId: string;
  categoryId: string | null;
  note: string;
}

function applyZodErrors(error: ZodError, setError: UseFormSetError<TransactionFormValues>) {
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof TransactionFormValues | undefined;
    if (field) {
      setError(field, { message: issue.message });
    }
  }
}

export function TransactionFormSheet({
  visible,
  onClose,
  onSubmit,
  wallets,
  categories,
  transaction,
  submitLabel = 'Save',
  onDelete,
  isPro = false,
}: TransactionFormSheetProps) {
  const { colors } = useTheme();
  const isEdit = transaction !== undefined;

  const { handleSubmit, reset, setError, setValue, watch } = useForm<TransactionFormValues>({
    defaultValues: {
      kind: transaction?.kind === 'transfer' ? 'expense' : (transaction?.kind ?? 'expense'),
      amount: transaction ? String(transaction.amount) : '',
      walletId: transaction?.walletId ?? wallets[0]?.id ?? '',
      categoryId: transaction?.categoryId ?? null,
      note: transaction?.note ?? '',
    },
  });

  const kind = watch('kind');
  const walletId = watch('walletId');
  const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0] ?? null;
  const currency = wallet?.currency ?? 'USD';
  const categoriesForKind = categories.filter((category) => category.kind === kind);

  async function submit(values: TransactionFormValues) {
    if (!wallet) {
      setError('walletId', { message: 'Choose a wallet' });
      return;
    }
    const amount = toMinor(values.amount, currency);
    const payload = {
      walletId: wallet.id,
      amount,
      kind: values.kind,
      categoryId: values.categoryId,
      note: values.note.trim() || null,
      happenedAt: transaction?.happenedAt ?? Date.now(),
      currency,
    };
    const result = isEdit
      ? updateTransactionSchema.safeParse({ ...payload, id: transaction.id })
      : createTransactionSchema.safeParse(payload);
    if (!result.success) {
      applyZodErrors(result.error, setError);
      return;
    }
    await onSubmit(payload);
    reset();
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={isEdit ? 'Edit transaction' : 'Add transaction'}>
      <SegmentedControl
        options={TX_KIND_OPTIONS.filter((option) => option.value !== 'transfer')}
        value={kind}
        onChange={(value) => {
          setValue('kind', value);
          setValue('categoryId', null);
        }}
      />

      <Input
        label="Amount"
        value={watch('amount')}
        onChangeText={(value) => setValue('amount', value, { shouldValidate: false })}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />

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
                <Text style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}>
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
          categories={categoriesForKind}
          value={watch('categoryId')}
          onChange={(id) => setValue('categoryId', id)}
          allowClear
        />
      </View>

      <Input
        label="Note"
        value={watch('note')}
        onChangeText={(value) => setValue('note', value, { shouldValidate: false })}
        placeholder="Optional"
        autoCapitalize="sentences"
      />

      {isEdit ? (
        <ReceiptAttachmentSection
          transactionId={transaction.id}
          currency={currency}
          isPro={isPro}
          onPrefill={({ amountMinor, merchant }) => {
            if (amountMinor !== null) {
              setValue('amount', toMajor(amountMinor, currency), { shouldValidate: false });
            }
            if (merchant) {
              setValue('note', merchant, { shouldValidate: false });
            }
          }}
        />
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
      {onDelete ? (
        <Button
          variant="danger"
          fullWidth
          onPress={() => {
            void onDelete();
          }}
        >
          Delete
        </Button>
      ) : null}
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
