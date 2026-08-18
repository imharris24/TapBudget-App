import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';

const TRANSFER_COLOR = Colors.transfer;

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
  const color = transaction.category_accent_color || (type === 'debit' ? Colors.debit : Colors.credit);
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
  if (transaction.type === 'debit') return Colors.errorDark;
  if (transaction.type === 'credit') return Colors.successDark;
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
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  iconContainer: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
    flexShrink: 0,
  },
  info: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  title: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.xxs + 1,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    lineHeight: theme.spacing.lg,
  },
  amount: {
    fontSize: theme.typography.money.fontSize,
    fontWeight: '700',
    flexShrink: 1,
    letterSpacing: -0.3,
  },
});

export default TransactionItem;