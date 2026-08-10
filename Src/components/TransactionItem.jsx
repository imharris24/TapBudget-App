import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';

const TRANSFER_COLOR = '#0D9488';

export const getTransactionVisuals = (transaction) => {
  const type = transaction.type;
  if (type === 'transfer') {
    return {
      icon: 'swap-horizontal',
      color: TRANSFER_COLOR,
      label: 'Transfer',
    };
  }
  const icon = transaction.category_icon || (type === 'debit' ? 'arrow-down-outline' : 'arrow-up-outline');
  const color = transaction.category_accent_color || (type === 'debit' ? '#EF4444' : '#10B981');
  const label = transaction.category_name || (type === 'debit' ? 'Expense' : 'Income');
  return { icon, color, label };
};

export const getTransactionAmount = (transaction, symbol) => {
  const formatted = Math.abs(transaction.amount).toLocaleString('en-US', { minimumFractionDigits: 2 });
  if (transaction.type === 'debit') return `-${symbol}${formatted}`;
  if (transaction.type === 'credit') return `+${symbol}${formatted}`;
  return `${symbol}${formatted}`;
};

export const getTransactionAmountColor = (transaction) => {
  if (transaction.type === 'debit') return '#DC2626';
  if (transaction.type === 'credit') return '#059669';
  return TRANSFER_COLOR;
};

const TransactionItem = ({ transaction, currencySymbol, onPress, showAccount = true }) => {
  const visuals = getTransactionVisuals(transaction);
  const amount = getTransactionAmount(transaction, currencySymbol);
  const amountColor = getTransactionAmountColor(transaction);

  let subtitle;
  if (transaction.type === 'transfer') {
    subtitle = `${transaction.account_name || 'Account'} → ${transaction.to_account_name || 'Account'}`;
  } else if (showAccount) {
    subtitle = transaction.account_name || '';
  } else {
    subtitle = '';
  }

  if (subtitle && transaction.note) {
    subtitle += ' · ';
  }
  if (transaction.note) {
    subtitle += transaction.note;
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: visuals.color }]}>
        <Ionicons name={visuals.icon} size={20} color="#FFFFFF" />
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">{visuals.label}</Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">{subtitle}</Text>
        ) : null}
      </View>
      <Text style={[styles.amount, { color: amountColor }]} numberOfLines={1}>
        {amount}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  info: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
});

export default TransactionItem;
