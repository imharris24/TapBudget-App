import { StyleSheet, View } from 'react-native';

import { Chip, SegmentedControl } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { Wallet } from '@/db/repositories/wallets';
import { TX_KIND_META } from '@/features/transactions/meta';
import { spacing } from '@/theme';
import { CategoryPicker } from './CategoryPicker';
import type { PeriodFilter, TransactionFilters } from '@/features/transactions/filters';

export interface TransactionFilterBarProps {
  value: TransactionFilters;
  onChange: (value: TransactionFilters) => void;
  wallets: Wallet[];
  categories: Category[];
}

const PERIOD_OPTIONS: { label: string; value: PeriodFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Today', value: 'today' },
  { label: 'Week', value: 'week' },
  { label: 'Month', value: 'month' },
];

const KIND_OPTIONS: { label: string; value: 'all' | 'expense' | 'income' }[] = [
  { label: 'All', value: 'all' },
  { label: TX_KIND_META.expense.label, value: 'expense' },
  { label: TX_KIND_META.income.label, value: 'income' },
];

export function TransactionFilterBar({
  value,
  onChange,
  wallets,
  categories,
}: TransactionFilterBarProps) {
  return (
    <View style={styles.container}>
      <SegmentedControl
        options={PERIOD_OPTIONS}
        value={value.period}
        onChange={(period) => onChange({ ...value, period })}
      />

      <View style={styles.chipRow}>
        {KIND_OPTIONS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={value.kind === option.value}
            onPress={() => onChange({ ...value, kind: option.value })}
          />
        ))}
      </View>

      <View style={styles.chipRow}>
        <Chip
          label="All wallets"
          selected={value.walletId === null}
          onPress={() => onChange({ ...value, walletId: null })}
        />
        {wallets.map((wallet) => (
          <Chip
            key={wallet.id}
            label={wallet.name}
            selected={value.walletId === wallet.id}
            onPress={() => onChange({ ...value, walletId: wallet.id })}
          />
        ))}
      </View>

      <CategoryPicker
        categories={categories}
        value={value.categoryId}
        onChange={(categoryId) => onChange({ ...value, categoryId })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
