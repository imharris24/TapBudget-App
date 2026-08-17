import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useState, useCallback, useRef } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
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
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [transactions, setTransactions] = useState([]);
  const [activeTab, setActiveTab] = useState('info');
  const [copied, setCopied] = useState(false);
  const copyTimeout = useRef(null);
  const accountId = params.id;

  useFocusEffect(
    useCallback(() => {
      loadAccount();
    }, [accountId])
  );

  const loadAccount = async () => {
    if (accountId) {
      const [acc, currency, txns] = await Promise.all([
        getAccountById(Number(accountId)),
        getCurrency(),
        getTransactions({ accountId: Number(accountId), limit: 20 }),
      ]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '$');
      setAccount(acc);
      setTransactions(txns);
    }
  };

  useReloadOnActive(loadAccount);

  const handleTransactionPress = (transaction) => {
    router.push({ pathname: '/screens/TransactionDetailScreen', params: { id: transaction.id } });
  };

  const handleEdit = () => {
    router.push({
      pathname: '/screens/AccountFormScreen',
      params: { account: JSON.stringify(account), mode: 'edit' }
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete this account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (account?.id) {
                await deleteAccountDB(account.id);
              }
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account.');
            }
          },
        },
      ]
    );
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

  if (!account) {
    return (
      <View style={styles.container}>
        <PageHeader title="Account Details" showBackArrow={true} onBackPress={() => router.back()} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  const isNegative = account.balance < 0;
  const bgColor = account.accent_color || '#0D9488';

  const accountNumber = account.accountNumber || account.account_number;
  const infoFields = [
    ...(accountNumber ? [{ label: 'Account Number', value: accountNumber, copyable: true }] : []),
    ...(account.type ? [{ label: 'Account Type', value: account.type }] : []),
    ...(account.bank ? [{ label: 'Bank', value: account.bank }] : []),
    ...(Number(account.target_amount) > 0 ? [{ label: 'Target Amount', value: formatAmount(account.target_amount, currencySymbol) }] : []),
    { label: 'Balance', value: formatAmount(account.balance, currencySymbol), valueColor: isNegative ? '#DC2626' : Colors.textPrimary },
  ];

  return (
    <View style={styles.container}>
      <PageHeader title="Account Details" showBackArrow={true} onBackPress={() => router.back()} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Balance Card */}
        <LinearGradient
          colors={[bgColor, darkenColor(bgColor, 40)]}
          style={styles.balanceCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.balanceHeader}>
            <View style={styles.balanceHeaderLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name={account.icon || 'wallet-outline'} size={28} color="#FFFFFF" />
              </View>
            </View>
            <View style={styles.balanceHeaderRight}>
              <TouchableOpacity onPress={handleEdit} style={styles.headerIconBtn} activeOpacity={0.7}>
                <Ionicons name="create-outline" size={22} color="rgba(255,255,255,0.9)" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={styles.headerIconBtn} activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={22} color="rgba(255,255,255,0.9)" />
              </TouchableOpacity>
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
          /* Account Information */
          <View style={styles.infoSection}>
            <View style={styles.infoCard}>
              {infoFields.map((field, index) => (
                <View key={index} style={[styles.infoField, index < infoFields.length - 1 && styles.infoFieldBorder]}>
                  <Text style={styles.infoLabel}>{field.label}</Text>
                  <View style={styles.infoValueRow}>
                    <Text
                      style={[styles.infoValue, field.valueColor ? { color: field.valueColor } : null]}
                      numberOfLines={2}
                      ellipsizeMode="tail"
                    >
                      {field.value}
                    </Text>
                    {field.copyable && (
                      <TouchableOpacity onPress={handleCopy} style={styles.copyBtn} activeOpacity={0.7}>
                        <Ionicons
                          name={copied ? 'checkmark-circle' : 'copy-outline'}
                          size={20}
                          color={copied ? '#22C55E' : '#94A3B8'}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : (
          /* Recent Transactions */
          <View style={styles.transactionsSection}>
            <View style={styles.transactionsHeader}>
              <Ionicons name="time-outline" size={18} color="#64748B" />
              <Text style={styles.transactionsHeaderText}>Recent Transactions</Text>
            </View>
            {transactions.length === 0 ? (
              <View style={styles.emptyTx}>
                <Ionicons name="receipt-outline" size={40} color="#CBD5E1" />
                <Text style={styles.emptyTxText}>No transactions for this account</Text>
              </View>
            ) : (
              <>
                {transactions.map((transaction) => (
                  <TransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    currencySymbol={currencySymbol}
                    showAccount={false}
                    onPress={() => handleTransactionPress(transaction)}
                  />
                ))}
                <TouchableOpacity style={styles.viewAllBtn} onPress={() => router.navigate('/')} activeOpacity={0.7}>
                  <Text style={styles.viewAllText}>View All Transactions</Text>
                  <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
                </TouchableOpacity>
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748B',
  },

  // Balance Card
  balanceCard: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 20,
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
    }),
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  balanceHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountNameWhite: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  balanceNegative: {
    color: '#FCA5A5',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 4,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: { elevation: 1 },
    }),
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#F0FDFA',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: Colors.primary,
  },

  // Account Info
  infoSection: {
    paddingHorizontal: 16,
    marginTop: 16,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: { elevation: 1 },
    }),
  },
  infoField: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoFieldBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  infoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoValue: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
  },
  copyBtn: {
    padding: 4,
    marginLeft: 8,
  },

  // Transactions
  transactionsSection: {
    paddingHorizontal: 16,
    marginTop: 20,
  },
  transactionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  transactionsHeaderText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  emptyTx: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyTxText: {
    fontSize: 14,
    color: '#94A3B8',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
});

export default AccountDetailScreen;
