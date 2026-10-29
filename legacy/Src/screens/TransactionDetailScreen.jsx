import { View, Text, StyleSheet } from 'react-native';
import { useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { ConfirmDialog, Screen, Card, ValueRow, Button, IconButton, LoadErrorState, LoadingState } from '../components/ui';
import { getTransactionById, deleteTransaction, getCurrency, CURRENCIES } from '../utils/database';
import { formatFullDate } from '../utils/dateUtils';
import useReloadOnActive from '../utils/useReloadOnActive';

const TRANSFER_COLOR = '#0D9488';

const getTypeVisuals = (transaction) => {
  if (transaction.type === 'transfer') {
    return { icon: 'swap-horizontal', color: TRANSFER_COLOR, label: 'Transfer', gradient: ['#14B8A6', '#0D9488'] };
  }
  if (transaction.type === 'credit') {
    return { icon: 'arrow-up-circle', color: '#059669', label: 'Credit', gradient: ['#10B981', '#059669'] };
  }
  return { icon: 'arrow-down-circle', color: '#DC2626', label: 'Debit', gradient: ['#F87171', '#DC2626'] };
};

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const TransactionDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [transaction, setTransaction] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [loadError, setLoadError] = useState(null);
  const transactionId = params.id;

  useFocusEffect(
    useCallback(() => {
      loadTransaction();
    }, [transactionId])
  );

  const loadTransaction = async () => {
    if (!transactionId) {
      setLoadError('Transaction not found.');
      return;
    }
    try {
      setLoadError(null);
      const [txn, currency] = await Promise.all([getTransactionById(Number(transactionId)), getCurrency()]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setTransaction(txn);
    } catch (error) {
      console.warn('TransactionDetailScreen: failed to load', error);
      setLoadError('Failed to load this transaction. Please try again.');
    }
  };

  useReloadOnActive(loadTransaction);

  const handleEdit = () => {
    router.push({
      pathname: '/TransactionFormScreen',
      params: { id: transaction.id }
    });
  };

  const handleDelete = async () => {
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Delete Transaction',
      message: 'Are you sure you want to delete this transaction? This action cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;

    try {
      await deleteTransaction(transaction.id);
      router.back();
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to delete transaction.');
    }
  };

  const headerProps = {
    title: 'Transaction Details',
    showBackArrow: true,
    onBackPress: () => router.back(),
  };

  if (loadError) {
    return (
      <Screen {...headerProps}>
        <LoadErrorState message={loadError} onRetry={loadTransaction} />
      </Screen>
    );
  }

  if (!transaction) {
    return (
      <Screen {...headerProps}>
        <LoadingState />
      </Screen>
    );
  }

  const visuals = getTypeVisuals(transaction);
  const amountText = transaction.type === 'debit'
    ? `-${formatAmount(transaction.amount, currencySymbol)}`
    : transaction.type === 'credit'
      ? `+${formatAmount(transaction.amount, currencySymbol)}`
      : formatAmount(transaction.amount, currencySymbol);

  const infoFields = [
    { label: 'Type', value: visuals.label },
    ...(transaction.account_name ? [{ label: 'Account', value: transaction.account_name }] : []),
    ...(transaction.type === 'transfer' && transaction.to_account_name
      ? [{ label: 'To Account', value: transaction.to_account_name }]
      : []),
    ...(transaction.category_name ? [{ label: 'Category', value: transaction.category_name }] : []),
    ...(transaction.subcategory_name ? [{ label: 'Subcategory', value: transaction.subcategory_name }] : []),
    { label: 'Date', value: formatFullDate(transaction.date) },
    ...(transaction.note ? [{ label: 'Note', value: transaction.note, valueNumberOfLines: 3 }] : []),
    {
      label: 'Amount',
      value: amountText,
      valueColor: transaction.type === 'debit' ? '#DC2626' : transaction.type === 'credit' ? '#059669' : TRANSFER_COLOR,
    },
  ];

  return (
    <Screen {...headerProps}>
      {/* Summary Card */}
      <LinearGradient
        colors={visuals.gradient}
        style={styles.summaryCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.summaryHeader}>
          <View style={styles.summaryIconCircle}>
            <Ionicons name={visuals.icon} size={26} color="#FFFFFF" />
          </View>
          <IconButton
            name="edit"
            variant="plain"
            color="rgba(255,255,255,0.9)"
            onPress={handleEdit}
            accessibilityLabel="Edit transaction"
          />
        </View>
        <Text style={styles.summaryLabel}>{visuals.label.toUpperCase()}</Text>
        <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>{amountText}</Text>
        <Text style={styles.summaryDate}>{formatFullDate(transaction.date)}</Text>
      </LinearGradient>

      {/* Info — native value rows */}
      <Card padded={false} style={styles.infoCard}>
        {infoFields.map((field) => (
          <ValueRow
            key={field.label}
            label={field.label}
            value={field.value}
            valueColor={field.valueColor}
            valueNumberOfLines={field.valueNumberOfLines}
          />
        ))}
      </Card>

      <View style={styles.actionsContainer}>
        <Button label="Edit Transaction" variant="primary" fullWidth onPress={handleEdit} />
        <Button label="Delete Transaction" variant="destructive" fullWidth onPress={handleDelete} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({

  summaryCard: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
    padding: theme.spacing.xl,
    borderRadius: theme.radius.xl,
    ...theme.shadow.primary,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  summaryIconCircle: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.xs,
  },
  summaryAmount: {
    fontSize: theme.typography.display.fontSize + 2,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: theme.spacing.sm,
  },
  summaryDate: {
    fontSize: theme.typography.caption.fontSize + 1,
    color: 'rgba(255,255,255,0.85)',
  },

  infoCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },

  actionsContainer: {
    marginTop: theme.spacing.xl,
    gap: theme.spacing.md,
  },
});

export default TransactionDetailScreen;
