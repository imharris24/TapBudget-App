import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Input, Sheet } from '@/components/ui';
import type { Wallet } from '@/db/repositories/wallets';
import { CURRENCIES, toMinor } from '@/lib/money';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';

export interface TransferSheetProps {
  visible: boolean;
  onClose: () => void;
  wallets: Wallet[];
  onSubmit: (input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    currency: string;
    note: string | null;
  }) => Promise<unknown> | void;
}

export function TransferSheet({ visible, onClose, wallets, onSubmit }: TransferSheetProps) {
  const { colors } = useTheme();
  const [fromId, setFromId] = useState<string | null>(wallets[0]?.id ?? null);
  const [toId, setToId] = useState<string | null>(wallets[1]?.id ?? null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const from = wallets.find((w) => w.id === fromId) ?? null;
  const currency = from?.currency ?? 'USD';

  function pickWallet(list: Wallet[], value: string | null, setter: (id: string) => void) {
    return (
      <View style={styles.chipRow}>
        {list.map((wallet) => {
          const selected = wallet.id === value;
          return (
            <Pressable
              key={wallet.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setter(wallet.id)}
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
                {wallet.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  async function submit() {
    if (!fromId || !toId) {
      setError('Choose both wallets');
      return;
    }
    if (fromId === toId) {
      setError('Source and destination must differ');
      return;
    }
    const minor = toMinor(amount, currency);
    if (minor <= 0) {
      setError('Enter an amount greater than zero');
      return;
    }
    setError(null);
    await onSubmit({
      fromWalletId: fromId,
      toWalletId: toId,
      amount: minor,
      currency,
      note: note.trim() || null,
    });
    setAmount('');
    setNote('');
    onClose();
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Transfer">
      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>From</Text>
        {pickWallet(wallets, fromId, setFromId)}
      </View>

      <View style={styles.field}>
        <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>To</Text>
        {pickWallet(wallets, toId, setToId)}
      </View>

      <Input
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        placeholder="0.00"
        keyboardType="decimal-pad"
        helper={CURRENCIES[currency]?.symbol ?? currency}
      />

      <Input
        label="Note"
        value={note}
        onChangeText={setNote}
        placeholder="Optional"
        autoCapitalize="sentences"
      />

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <Button variant="primary" fullWidth onPress={submit}>
        Transfer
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
