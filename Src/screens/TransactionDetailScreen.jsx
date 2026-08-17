import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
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
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const transactionId = params.id;

  useFocusEffect(
    useCallback(() => {
      loadTransaction();
    }, [transactionId])
  );

  const loadTransaction = async () => {
    if (transactionId) {
      const [txn, currency] = await Promise.all([getTransactionById(Number(transactionId)), getCurrency()]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '$');
      setTransaction(txn);
    }
  };

  useReloadOnActive(loadTransaction);

  const handleEdit = () => {
    router.push({
      pathname: '/screens/TransactionFormScreen',
      params: { id: transaction.id }
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(transaction.id);
              router.back();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete transaction.');
            }
          },
        },
      ]
    );
  };

  if (!transaction) {
    return (
      <View style={styles.container}>
        <PageHeader title="Transaction Details" showBackArrow={true} onBackPress={() => router.back()} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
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
    ...(transaction.note ? [{ label: 'Note', value: transaction.note }] : []),
    {
      label: 'Amount',
      value: amountText,
      valueColor: transaction.type === 'debit' ? '#DC2626' : transaction.type === 'credit' ? '#059669' : TRANSFER_COLOR,
    },
  ];

  return (
    <View style={styles.container}>
      <PageHeader title="Transaction Details" showBackArrow={true} onBackPress={() => router.back()} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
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
            <TouchableOpacity onPress={handleEdit} style={styles.headerIconBtn} activeOpacity={0.7}>
              <Ionicons name="create-outline" size={22} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>
          </View>
          <Text style={styles.summaryLabel}>{visuals.label.toUpperCase()}</Text>
          <Text style={styles.summaryAmount} numberOfLines={1} adjustsFontSizeToFit>{amountText}</Text>
          <Text style={styles.summaryDate}>{formatFullDate(transaction.date)}</Text>
        </LinearGradient>

        {/* Info */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            {infoFields.map((field, index) => (
              <View key={index} style={[styles.infoField, index < infoFields.length - 1 && styles.infoFieldBorder]}>
                <Text style={styles.infoLabel}>{field.label}</Text>
                <Text
                  style={[styles.infoValue, field.valueColor ? { color: field.valueColor } : null]}
                  numberOfLines={3}
                  ellipsizeMode="tail"
                >
                  {field.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.editButton} onPress={handleEdit} activeOpacity={0.8}>
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.editButtonText}>Edit Transaction</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} activeOpacity={0.8}>
            <Ionicons name="trash-outline" size={20} color="#DC2626" />
            <Text style={styles.deleteButtonText}>Delete Transaction</Text>
          </TouchableOpacity>
        </View>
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

  summaryCard: {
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
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  summaryDate: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
  },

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
  infoValue: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '600',
  },

  actionsContainer: {
    paddingHorizontal: 16,
    marginTop: 20,
    gap: 12,
  },
  editButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: { elevation: 4 },
    }),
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
});

export default TransactionDetailScreen;
