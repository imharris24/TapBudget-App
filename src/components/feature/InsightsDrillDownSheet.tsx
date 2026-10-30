import { StyleSheet, Text, View } from 'react-native';

import { Sheet } from '@/components/ui';
import { TransactionItem } from '@/components/feature/TransactionItem';
import type { Category } from '@/db/repositories/categories';
import type { Wallet } from '@/db/repositories/wallets';
import type { CategoryBreakdownItem } from '@/features/insights';
import { useTransactions } from '@/hooks/useTransactions';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export interface InsightsDrillDownSheetProps {
  visible: boolean;
  onClose: () => void;
  item: CategoryBreakdownItem | null;
  start: number;
  end: number;
  currency?: string;
  wallets: Wallet[];
  categories: Category[];
}

export function InsightsDrillDownSheet({
  visible,
  onClose,
  item,
  start,
  end,
  currency = 'USD',
  wallets,
  categories,
}: InsightsDrillDownSheetProps) {
  const { colors } = useTheme();
  const { data: transactions = [] } = useTransactions({ kind: 'expense', start, end });

  if (!item) {
    return null;
  }

  const filtered = transactions.filter(
    (transaction) => (transaction.categoryId ?? null) === (item.categoryId ?? null),
  );

  function walletName(id: string) {
    return wallets.find((wallet) => wallet.id === id)?.name ?? 'Wallet';
  }

  function categoryFor(id: string | null) {
    return id ? categories.find((category) => category.id === id) ?? null : null;
  }

  return (
    <Sheet visible={visible} onClose={onClose} title={item.name}>
      <Text style={[styles.meta, { color: colors.textMuted }]}>
        {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'} ·{' '}
        {formatMoney(item.total, currency)}
      </Text>
      {filtered.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textTertiary }]}>No transactions here.</Text>
      ) : (
        <View style={styles.list}>
          {filtered.map((transaction) => (
            <TransactionItem
              key={transaction.id}
              transaction={transaction}
              category={categoryFor(transaction.categoryId)}
              walletName={walletName(transaction.walletId)}
            />
          ))}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  meta: {
    ...typeScale.caption,
  },
  empty: {
    ...typeScale.body,
    paddingVertical: spacing.lg,
    textAlign: 'center',
  },
  list: {
    gap: spacing.sm,
  },
});
