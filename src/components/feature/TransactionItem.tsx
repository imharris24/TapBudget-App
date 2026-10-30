import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { Transaction } from '@/db/repositories/transactions';
import { TX_KIND_META } from '@/features/transactions/meta';
import { formatMoney } from '@/lib/money';
import { radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface TransactionItemProps {
  transaction: Transaction;
  category?: Category | null;
  walletName: string;
  onPress?: () => void;
  testID?: string;
}

export function TransactionItem({
  transaction,
  category,
  walletName,
  onPress,
  testID,
}: TransactionItemProps) {
  const { colors } = useTheme();
  const kindMeta = TX_KIND_META[transaction.kind];
  const isIncome = transaction.kind === 'income';
  const isTransfer = transaction.kind === 'transfer';

  const amountColor = isTransfer ? colors.textMuted : isIncome ? colors.success : colors.danger;
  const signedAmount = isIncome
    ? `+${formatMoney(transaction.amount, transaction.currency)}`
    : isTransfer
      ? formatMoney(transaction.amount, transaction.currency)
      : `-${formatMoney(transaction.amount, transaction.currency)}`;

  const title = isTransfer ? kindMeta.label : category?.name ?? kindMeta.label;
  const subtitle = isTransfer
    ? walletName
    : [category ? walletName : null, transaction.note].filter(Boolean).join(' · ');

  return (
    <Card padded onPress={onPress} style={styles.row} testID={testID}>
      <View
        style={[
          styles.icon,
          {
            backgroundColor: isTransfer ? colors.surfaceMuted : category?.color ?? colors.primarySubtle,
          },
        ]}
      >
        <FeatureIcon
          name={category?.icon ?? kindMeta.icon}
          size={18}
          color={isTransfer ? colors.textMuted : colors.textOnPrimary}
        />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <Text style={[styles.amount, { color: amountColor }]}>{signedAmount}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typeScale.bodyStrong,
  },
  subtitle: {
    ...typeScale.caption,
  },
  amount: {
    ...typeScale.bodyStrong,
  },
});
