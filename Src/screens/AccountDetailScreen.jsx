import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import { LinearGradient } from 'expo-linear-gradient';
import PageHeader from '../components/PageHeader';
import { getAccountById, deleteAccount as deleteAccountDB, getCurrency, CURRENCIES } from '../utils/database';

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const dummyTransactions = [
  { id: '1', description: 'Grocery Store', amount: -85.50, date: 'Jun 5', category: 'Food' },
  { id: '2', description: 'Salary Deposit', amount: 3200.00, date: 'Jun 1', category: 'Income' },
  { id: '3', description: 'Netflix Subscription', amount: -15.99, date: 'May 28', category: 'Entertainment' },
  { id: '4', description: 'Gas Station', amount: -42.00, date: 'May 25', category: 'Transport' },
  { id: '5', description: 'Restaurant', amount: -63.20, date: 'May 22', category: 'Dining' },
];

const AccountDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [account, setAccount] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const accountId = params.id;

  useFocusEffect(
    useCallback(() => {
      loadAccount();
    }, [accountId])
  );

  const loadAccount = async () => {
    if (accountId) {
      const [acc, currency] = await Promise.all([getAccountById(Number(accountId)), getCurrency()]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '$');
      setAccount(acc);
    }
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
  const isCredit = account.type === 'Credit Card';
  const accentColor = account.accent_color || '#0D9488';

  return (
    <View style={styles.container}>
      <PageHeader title="Account Details" showBackArrow={true} onBackPress={() => router.back()} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Balance Card */}
        <LinearGradient
          colors={['#14B8A6', '#0D9488']}
          style={styles.balanceCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.balanceHeader}>
            <View style={[styles.iconCircle, { backgroundColor: accentColor }]}>
              <Ionicons name={account.icon || 'wallet-outline'} size={28} color="#FFFFFF" />
            </View>
            <Text style={styles.accountTypeLabel}>{account.type}</Text>
          </View>
          <Text style={styles.accountNameWhite}>{account.name}</Text>
          <Text style={[styles.balanceAmount, isNegative && styles.balanceNegative]}>
            {formatAmount(account.balance, currencySymbol)}
          </Text>
        </LinearGradient>

        {/* Account Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          <View style={styles.detailsCard}>
            <DetailRow label="Account Type" value={account.type} />
            {(account.accountNumber || account.account_number) ? (
              <DetailRow label="Account Number" value={account.accountNumber || account.account_number} />
            ) : null}
            {account.bank ? <DetailRow label="Bank" value={account.bank} /> : null}
            {Number(account.target_amount) > 0 ? (
              <DetailRow label="Target Amount" value={formatAmount(account.target_amount, currencySymbol)} />
            ) : null}
            <DetailRow label="Balance" value={formatAmount(account.balance, currencySymbol)} valueColor={isNegative ? '#DC2626' : Colors.textPrimary} />
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.editButton} onPress={handleEdit} activeOpacity={0.8}>
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.editButtonText}>Edit Account</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
            <Ionicons name="trash-outline" size={20} color="#DC2626" />
            <Text style={styles.deleteButtonText}>Delete Account</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <View style={styles.transactionsSection}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          {dummyTransactions.map((tx, index) => (
            <View key={tx.id} style={[styles.transactionRow, index < dummyTransactions.length - 1 && styles.transactionBorder]}>
              <View style={styles.txLeft}>
                <Text style={styles.txDescription}>{tx.description}</Text>
                <Text style={styles.txMeta}>{tx.category} • {tx.date}</Text>
              </View>
              <Text style={[styles.txAmount, tx.amount < 0 ? styles.txExpense : styles.txIncome]}>
                {tx.amount < 0 ? '-' : '+'}{formatAmount(Math.abs(tx.amount), currencySymbol)}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const DetailRow = ({ label, value, valueColor }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={[styles.detailValue, valueColor ? { color: valueColor } : null]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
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
    marginHorizontal: 20,
    marginTop: 8,
    marginBottom: 24,
    padding: 24,
    borderRadius: 16,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  accountTypeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 1,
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

  // Details Section
  detailsSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: Colors.textPrimary,
    fontWeight: '600',
  },

  // Actions
  actionsSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  editButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },

  // Transactions
  transactionsSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  transactionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  txLeft: {
    flex: 1,
  },
  txDescription: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  txMeta: {
    fontSize: 12,
    color: '#64748B',
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '700',
  },
  txExpense: {
    color: '#DC2626',
  },
  txIncome: {
    color: '#22C55E',
  },
});

export default AccountDetailScreen;
