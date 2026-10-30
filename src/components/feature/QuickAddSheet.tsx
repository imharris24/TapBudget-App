import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Input, SegmentedControl, Sheet } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { Wallet } from '@/db/repositories/wallets';
import { TX_QUICK_KIND_OPTIONS } from '@/features/transactions/meta';
import type { TxKind } from '@/lib/schemas';
import { CURRENCIES, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { CategoryPicker } from './CategoryPicker';

export interface QuickAddSheetProps {
  visible: boolean;
  onClose: () => void;
  wallets: Wallet[];
  categories: Category[];
  onSubmit: (input: {
    walletId: string;
    amount: number;
    kind: TxKind;
    categoryId: string | null;
    currency: string;
    happenedAt: number;
  }) => Promise<unknown> | void;
  initialKind?: TxKind;
}

export function QuickAddSheet({
  visible,
  onClose,
  wallets,
  categories,
  onSubmit,
  initialKind = 'expense',
}: QuickAddSheetProps) {
  const { colors } = useTheme();
  const [kind, setKind] = useState<TxKind>(initialKind);
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState<string>(wallets[0]?.id ?? '');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0] ?? null;
  const currency = wallet?.currency ?? 'USD';
  const categoriesForKind = categories.filter((category) => category.kind === kind);

  async function submit() {
    if (!wallet) {
      setError('Add a wallet first');
      return;
    }
    const minor = toMinor(amount, currency);
    if (minor <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    setError(null);
    await onSubmit({
      walletId: wallet.id,
      amount: minor,
      kind,
      categoryId,
      currency,
      happenedAt: Date.now(),
    });
    setAmount('');
    setCategoryId(null);
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Quick add">
      <SegmentedControl
        options={TX_QUICK_KIND_OPTIONS}
        value={kind}
        onChange={(value) => {
          setKind(value);
          setCategoryId(null);
        }}
      />

      <Input
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Wallet</Text>
        <View style={styles.chipRow}>
          {wallets.map((w) => {
            const selected = w.id === (wallet?.id ?? '');
            return (
              <Pressable
                key={w.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setWalletId(w.id)}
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
          value={categoryId}
          onChange={setCategoryId}
          allowClear
        />
      </View>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Button variant="primary" fullWidth onPress={submit}>
        Add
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
  error: {
    ...typeScale.caption,
  },
});
