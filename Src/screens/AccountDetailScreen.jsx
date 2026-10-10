import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { ConfirmDialog, Screen, Card, ValueRow, List, IconButton, Button, LoadErrorState, EmptyState, LoadingState } from '../components/ui';
import { getAccountById, deleteAccount as deleteAccountDB, getCurrency, CURRENCIES, getTransactions } from '../utils/database';
import TransactionItem from '../components/TransactionItem';
import useReloadOnActive from '../utils/useReloadOnActive';

const darkenColor = (hex, amount = 30) => {
  const col = hex.replace('#', '');
  const num = parseInt(col, 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0x00FF) - amount);
  const b = Math.max(0, (num & 0x0000FF) - amount);
  return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const AccountDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [account, setAccount] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('info');
  const [copied, setCopied] = useState(false);
  const copyTimeout = useRef(null);
  const [loadError, setLoadError] = useState(null);
  const accountId = params.id;

  useFocusEffect(
    useCallback(() => {
      loadAccount();
    }, [accountId])
  );

  const loadAccount = async () => {
    if (!accountId) {
      setLoadError('Account not found.');
      return;
    }
    try {
      setLoadError(null);
      const [acc, currency, txns] = await Promise.all([
        getAccountById(Number(accountId)),
        getCurrency(),
        getTransactions({ accountId: Number(accountId), limit: 20 }),
      ]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setAccount(acc);
      setTransactions(txns);
    } catch (error) {
      console.warn('AccountDetailScreen: failed to load', error);
      setLoadError('Failed to load this account. Please try again.');
    }
  };

  useReloadOnActive(loadAccount);

  useEffect(() => () => {
    if (copyTimeout.current) clearTimeout(copyTimeout.current);
  }, []);

  const handleTransactionPress = (transaction) => {
    router.push({ pathname: '/TransactionDetailScreen', params: { id: transaction.id } });
  };

  const handleEdit = () => {
    router.push({
      pathname: '/AccountFormScreen',
      params: { account: JSON.stringify(account), mode: 'edit' }
    });
  };

  const handleDelete = async () => {
    const confirmed = await ConfirmDialog.confirmDestructive({
      title: 'Delete Account',
      message: 'Are you sure you want to delete this account? This action cannot be undone.',
      confirmLabel: 'Delete',
    });
    if (!confirmed) return;

    try {
      if (account?.id) {
        await deleteAccountDB(account.id);
      }
      router.back();
    } catch (error) {
      ConfirmDialog.alert('Error', 'Failed to delete account.');
    }
  };

  const handleCopy = async () => {
    const accNum = account.accountNumber || account.account_number;
    if (accNum) {
      await Clipboard.setStringAsync(accNum.toString());
      setCopied(true);
      if (copyTimeout.current) clearTimeout(copyTimeout.current);
      copyTimeout.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  const headerProps = {
    title: 'Account Details',
    showBackArrow: true,
    onBackPress: () => router.back(),
  };

  if (loadError) {
    return (
      <Screen {...headerProps}>
        <LoadErrorState message={loadError} onRetry={loadAccount} />
      </Screen>
    );
  }

  if (!account) {
    return (
      <Screen {...headerProps}>
        <LoadingState />
      </Screen>
    );
  }

  const isNegative = account.balance < 0;
  const bgColor = account.accent_color || '#0D9488';

  const accountNumber = account.accountNumber || account.account_number;
  const infoFields = [
    ...(accountNumber ? [{ label: 'Account Number', value: String(accountNumber), copyable: true }] : []),
    ...(account.type ? [{ label: 'Account Type', value: account.type }] : []),
    ...(account.bank ? [{ label: 'Bank', value: account.bank }] : []),
    ...(Number(account.target_amount) > 0 ? [{ label: 'Target Amount', value: formatAmount(account.target_amount, currencySymbol) }] : []),
    { label: 'Balance', value: formatAmount(account.balance, currencySymbol), valueColor: isNegative ? '#DC2626' : Colors.textPrimary },
  ];

  return (
    <Screen {...headerProps}>
      {/* Balance Card */}
      <LinearGradient
        colors={[bgColor, darkenColor(bgColor, 40)]}
        style={styles.balanceCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.balanceHeader}>
          <View style={styles.iconCircle}>
            <Ionicons name={account.icon || 'wallet-outline'} size={28} color="#FFFFFF" />
          </View>
          <View style={styles.balanceHeaderRight}>
            <IconButton
              name="edit"
              variant="plain"
              color="rgba(255,255,255,0.9)"
              onPress={handleEdit}
              accessibilityLabel="Edit account"
            />
            <IconButton
              name="trash"
              variant="plain"
              color="rgba(255,255,255,0.9)"
              onPress={handleDelete}
              accessibilityLabel="Delete account"
            />
          </View>
        </View>
        <Text style={styles.accountNameWhite} numberOfLines={1} ellipsizeMode="tail">{account.name}</Text>
        <Text style={[styles.balanceAmount, isNegative && styles.balanceNegative]}>
          {formatAmount(account.balance, currencySymbol)}
        </Text>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'info' && styles.tabActive]}
          onPress={() => setActiveTab('info')}
          activeOpacity={0.7}
        >
          <Ionicons name="information-circle-outline" size={18} color={activeTab === 'info' ? Colors.primary : '#94A3B8'} />
          <Text style={[styles.tabText, activeTab === 'info' && styles.tabTextActive]}>Account Info</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'transactions' && styles.tabActive]}
          onPress={() => setActiveTab('transactions')}
          activeOpacity={0.7}
        >
          <Ionicons name="swap-horizontal-outline" size={18} color={activeTab === 'transactions' ? Colors.primary : '#94A3B8'} />
          <Text style={[styles.tabText, activeTab === 'transactions' && styles.tabTextActive]}>Transactions</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'info' ? (
        /* Account Information — native value rows */
        <Card padded={false} style={styles.infoCard}>
          {infoFields.map((field) => (
            <ValueRow
              key={field.label}
              label={field.label}
              value={field.value}
              valueColor={field.valueColor}
              trailing={
                field.copyable ? (
                  <IconButton
                    name={copied ? 'check' : 'copy'}
                    variant="plain"
                    color={copied ? '#22C55E' : '#94A3B8'}
                    onPress={handleCopy}
                    accessibilityLabel={copied ? 'Copied' : 'Copy account number'}
                    style={styles.copyBtn}
                  />
                ) : undefined
              }
            />
          ))}
        </Card>
      ) : (
        /* Recent Transactions */
        <View style={styles.transactionsSection}>
          <View style={styles.transactionsHeader}>
            <Ionicons name="time-outline" size={18} color="#64748B" />
            <Text style={styles.transactionsHeaderText}>Recent Transactions</Text>
          </View>
          {transactions.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title="No transactions yet"
              message="Transactions for this account will appear here."
              style={styles.emptyTx}
            />
          ) : (
            <>
              <View style={styles.txListWrap}>
                <List>
                  {transactions.map((transaction) => (
                    <TransactionItem
                      key={transaction.id}
                      transaction={transaction}
                      currencySymbol={currencySymbol}
                      showAccount={false}
                      onPress={() => handleTransactionPress(transaction)}
                    />
                  ))}
                </List>
              </View>
              <Button
                label="View All Transactions"
                variant="ghost"
                onPress={() => router.navigate('/')}
                style={styles.viewAllBtn}
              />
            </>
          )}
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({

  // Balance Card
  balanceCard: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
    padding: theme.spacing.xl,
    borderRadius: theme.radius.xl,
    ...theme.shadow.primary,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  balanceHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconCircle: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountNameWhite: {
    fontSize: theme.typography.heading.fontSize + 2,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: theme.spacing.sm,
  },
  balanceAmount: {
    fontSize: theme.typography.display.fontSize + 2,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  balanceNegative: {
    color: '#FCA5A5',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radius.sm + 2,
    gap: theme.spacing.xs + 2,
  },
  tabActive: {
    backgroundColor: '#F0FDFA',
  },
  tabText: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: Colors.primaryDark,
  },

  // Account Info
  infoCard: {
    marginTop: theme.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  copyBtn: {
    marginLeft: theme.spacing.xs,
  },

  // Transactions
  transactionsSection: {
    marginTop: theme.spacing.xl,
  },
  transactionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    paddingHorizontal: theme.spacing.xs,
  },
  transactionsHeaderText: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  txListWrap: {
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
  },
  emptyTx: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl,
    gap: theme.spacing.sm,
  },
  viewAllBtn: {
    marginTop: theme.spacing.xs,
  },
});

export default AccountDetailScreen;
