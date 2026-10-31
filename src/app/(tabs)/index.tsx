import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { BalanceHero } from '@/components/feature/BalanceHero';
import { CategoryManagerSheet } from '@/components/feature/CategoryManagerSheet';
import { EmptyState } from '@/components/feature/EmptyState';
import { QuickAddSheet } from '@/components/feature/QuickAddSheet';
import { TransactionFilterBar } from '@/components/feature/TransactionFilterBar';
import { TransactionFormSheet } from '@/components/feature/TransactionFormSheet';
import { TransactionItem } from '@/components/feature/TransactionItem';
import { TransferSheet } from '@/components/feature/TransferSheet';
import type { Transaction } from '@/db/repositories/transactions';
import {
  buildTransactionFilter,
  DEFAULT_TRANSACTION_FILTERS,
  type TransactionFilters,
} from '@/features/transactions/filters';
import { groupByDay } from '@/features/transactions/group';
import { useCategories, useEnsureDefaultCategories } from '@/hooks/useCategories';
import { useIsPro } from '@/hooks/usePremium';
import {
  useDeleteTransaction,
  useQuickAddTransaction,
  useTransactions,
  useUpdateTransaction,
} from '@/hooks/useTransactions';
import { useTotalBalance, useTransfer, useWallets } from '@/hooks/useWallets';
import { useDeepLinkStore } from '@/store';
import { spacing, typeScale, useTheme } from '@/theme';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  useEnsureDefaultCategories();

  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();
  const { data: totalBalance = 0 } = useTotalBalance();
  const { data: isPro = false } = useIsPro();

  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_TRANSACTION_FILTERS);
  const transactionFilter = useMemo(() => buildTransactionFilter(filters), [filters]);
  const { data: transactions = [] } = useTransactions(transactionFilter);

  const quickAdd = useQuickAddTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();
  const transfer = useTransfer();

  const [quickSheet, setQuickSheet] = useState<{ visible: boolean; kind: 'expense' | 'income' }>({
    visible: false,
    kind: 'expense',
  });
  const [transferVisible, setTransferVisible] = useState(false);
  const [categoriesVisible, setCategoriesVisible] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>(undefined);

  const addNonce = useDeepLinkStore((s) => s.addNonce);
  const addKind = useDeepLinkStore((s) => s.addKind);
  const quickOpen = quickSheet.visible || addNonce > 0;
  const quickKind = addNonce > 0 ? addKind : quickSheet.kind;

  const income = transactions
    .filter((transaction) => transaction.kind === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const expense = transactions
    .filter((transaction) => transaction.kind === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const groups = groupByDay(transactions);
  const currency = wallets[0]?.currency ?? 'USD';

  function walletName(id: string) {
    return wallets.find((wallet) => wallet.id === id)?.name ?? 'Wallet';
  }

  function categoryFor(transaction: Transaction) {
    return categories.find((category) => category.id === transaction.categoryId) ?? null;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>TapBudget</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>Money in a tap.</Text>
      </View>

      <BalanceHero balance={totalBalance} income={income} expense={expense} currency={currency} />

      <View style={styles.actions}>
        <Button
          variant="primary"
          fullWidth
          onPress={() => setQuickSheet({ visible: true, kind: 'expense' })}
        >
          Add Expense
        </Button>
        <Button
          variant="secondary"
          fullWidth
          onPress={() => setQuickSheet({ visible: true, kind: 'income' })}
        >
          Add Income
        </Button>
        <Button
          variant="ghost"
          fullWidth
          onPress={() => setTransferVisible(true)}
          disabled={wallets.length < 2}
        >
          Transfer
        </Button>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Transactions</Text>
        <TransactionFilterBar
          value={filters}
          onChange={setFilters}
          wallets={wallets}
          categories={categories}
        />
        {transactions.length === 0 ? (
          <EmptyState
            icon="Receipt"
            title="No transactions"
            caption="Add your first transaction to get started."
          />
        ) : (
          <View style={styles.groups}>
            {groups.map((group) => (
              <View key={group.key} style={styles.group}>
                <Text style={[styles.groupLabel, { color: colors.textTertiary }]}>
                  {group.label}
                </Text>
                {group.items.map((transaction) => (
                  <TransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    category={categoryFor(transaction)}
                    walletName={walletName(transaction.walletId)}
                    onPress={() => setEditing(transaction)}
                    testID={`transaction-${transaction.id}`}
                  />
                ))}
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Button variant="ghost" fullWidth onPress={() => setCategoriesVisible(true)}>
          Manage categories
        </Button>
        {__DEV__ ? (
          <Button variant="ghost" fullWidth onPress={() => router.push('/dev/design-system')}>
            Design System
          </Button>
        ) : null}
      </View>

      <QuickAddSheet
        key={addNonce}
        visible={quickOpen}
        initialKind={quickKind}
        onClose={() => {
          useDeepLinkStore.getState().clearAdd();
          setQuickSheet({ visible: false, kind: quickKind });
        }}
        wallets={wallets}
        categories={categories}
        onSubmit={quickAdd.mutateAsync}
      />

      <TransferSheet
        visible={transferVisible}
        onClose={() => setTransferVisible(false)}
        wallets={wallets}
        onSubmit={transfer.mutateAsync}
      />

      <CategoryManagerSheet visible={categoriesVisible} onClose={() => setCategoriesVisible(false)} />

      <TransactionFormSheet
        visible={editing !== undefined}
        onClose={() => setEditing(undefined)}
        transaction={editing}
        wallets={wallets}
        categories={categories}
        isPro={isPro}
        onSubmit={(input) =>
          editing
            ? updateTransaction.mutateAsync({ id: editing.id, ...input })
            : Promise.resolve()
        }
        onDelete={() =>
          editing
            ? deleteTransaction.mutateAsync(editing.id).then(() => setEditing(undefined))
            : Promise.resolve()
        }
        submitLabel="Save changes"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    ...typeScale.title1,
  },
  subtitle: {
    ...typeScale.body,
  },
  actions: {
    gap: spacing.sm,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typeScale.label,
  },
  groups: {
    gap: spacing.md,
  },
  group: {
    gap: spacing.sm,
  },
  groupLabel: {
    ...typeScale.caption,
  },
});
