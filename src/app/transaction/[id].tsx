import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { EmptyState } from '@/components/feature/EmptyState';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { TransactionFormSheet } from '@/components/feature/TransactionFormSheet';
import { useCategories } from '@/hooks/useCategories';
import { useIsPro } from '@/hooks/usePremium';
import {
  useDeleteTransaction,
  useTransaction,
  useUpdateTransaction,
} from '@/hooks/useTransactions';
import { useWallets } from '@/hooks/useWallets';
import { formatSignedMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

function formatDate(ms: number): string {
  return new Date(ms).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();

  const { data: transaction, isLoading } = useTransaction(id ?? null);
  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();
  const { data: isPro = false } = useIsPro();

  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const [editing, setEditing] = useState(false);

  const wallet = wallets.find((w) => w.id === transaction?.walletId);
  const category = categories.find((c) => c.id === transaction?.categoryId);
  const signedAmount = transaction
    ? transaction.kind === 'income'
      ? formatSignedMoney(transaction.amount, transaction.currency)
      : formatSignedMoney(-transaction.amount, transaction.currency)
    : '';

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        testID="detail-back"
        onPress={() => router.back()}
        style={styles.back}
      >
        <FeatureIcon name="ChevronLeft" size={22} color={colors.text} />
        <Text style={[styles.backText, { color: colors.text }]}>Back</Text>
      </Pressable>

      {!transaction ? (
        <EmptyState
          icon="Receipt"
          title={isLoading ? 'Loading transaction…' : 'Transaction not found'}
          caption={isLoading ? undefined : 'It may have been deleted or never existed.'}
        />
      ) : (
        <>
          <View style={styles.hero}>
            <Text
              style={[
                styles.amount,
                { color: transaction.kind === 'income' ? colors.success : colors.text },
              ]}
            >
              {signedAmount}
            </Text>
            <Text style={[styles.kind, { color: colors.textMuted }]}>
              {transaction.kind === 'income' ? 'Income' : 'Expense'}
            </Text>
          </View>

          <Card padded style={styles.details}>
            <DetailRow label="Wallet" value={wallet?.name ?? 'Wallet'} />
            <DetailRow label="Category" value={category?.name ?? 'Uncategorized'} />
            <DetailRow label="Date" value={formatDate(transaction.happenedAt)} />
            <DetailRow label="Status" value={transaction.status} />
            {transaction.note ? <DetailRow label="Note" value={transaction.note} /> : null}
            {transaction.recurringId ? (
              <DetailRow label="Source" value="Recurring transaction" />
            ) : null}
          </Card>

          <View style={styles.actions}>
            <Button variant="primary" fullWidth onPress={() => setEditing(true)}>
              Edit
            </Button>
            <Button
              variant="danger"
              fullWidth
              disabled={deleteTransaction.isPending}
              onPress={() =>
                deleteTransaction
                  .mutateAsync(transaction.id)
                  .then(() => router.back())
                  .catch(() => undefined)
              }
            >
              Delete
            </Button>
          </View>

          <TransactionFormSheet
            visible={editing}
            onClose={() => setEditing(false)}
            transaction={transaction}
            wallets={wallets}
            categories={categories}
            isPro={isPro}
            submitLabel="Save changes"
            onSubmit={(input) =>
              updateTransaction.mutateAsync({ id: transaction.id, ...input }).then(() => {
                setEditing(false);
              })
            }
          />
        </>
      )}
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  backText: {
    ...typeScale.body,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  amount: {
    ...typeScale.title1,
    fontSize: 40,
  },
  kind: {
    ...typeScale.caption,
  },
  details: {
    gap: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  detailLabel: {
    ...typeScale.caption,
  },
  detailValue: {
    ...typeScale.body,
    flexShrink: 1,
    textAlign: 'right',
  },
  actions: {
    gap: spacing.sm,
  },
});
