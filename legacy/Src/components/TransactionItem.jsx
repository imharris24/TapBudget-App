import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { ListItem } from './ui';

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
    <ListItem
      onPress={onPress}
      colors={{
        containerColor: 'transparent',
        contentColor: Colors.textPrimary,
        supportingContentColor: Colors.textSecondary,
        trailingContentColor: amountColor,
      }}
      leading={
        <View style={[styles.iconContainer, { backgroundColor: visuals.color }]}>
          <Ionicons name={visuals.icon} size={20} color="#FFFFFF" />
        </View>
      }
      supportingText={subtitle || undefined}
      trailing={
        <Text style={[styles.amount, { color: amountColor }]} numberOfLines={1}>
          {amount}
        </Text>
      }
    >
      {visuals.label}
    </ListItem>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  amount: {
    fontSize: theme.typography.money.fontSize,
    fontWeight: '700',
    flexShrink: 1,
    letterSpacing: -0.3,
  },
});

export default TransactionItem;
