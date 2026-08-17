import { View, Text, StyleSheet, SectionList, TouchableOpacity, TextInput, Alert, Platform } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import TransactionItem from '../components/TransactionItem';
import { getTransactions, getMonthSummary, getCurrency, CURRENCIES, getAccounts } from '../utils/database';
import { getCurrentMonthKey, getMonthLabel, formatDateLabel, shiftMonth } from '../utils/dateUtils';
import useReloadOnActive from '../utils/useReloadOnActive';

const formatAmount = (amount, symbol) => {
  const isNegative = amount < 0;
  return `${isNegative ? '-' : ''}${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
};

const QUICK_ACTIONS = [
  { type: 'debit', label: 'Debit', icon: 'arrow-down-circle', color: '#EF4444', bg: '#FEF2F2', border: '#FECACA' },
  { type: 'credit', label: 'Credit', icon: 'arrow-up-circle', color: '#10B981', bg: '#ECFDF5', border: '#A7F3D0' },
  { type: 'transfer', label: 'Transfer', icon: 'swap-horizontal', color: Colors.primary, bg: '#F0FDFA', border: '#99F6E4' },
];

const FILTERS = [
  { value: 'all', label: 'All', icon: 'apps-outline' },
  { value: 'debit', label: 'Debit', icon: 'arrow-down-outline' },
  { value: 'credit', label: 'Credit', icon: 'arrow-up-outline' },
  { value: 'transfer', label: 'Transfer', icon: 'swap-horizontal-outline' },
];

const TransactionsScreen = () => {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [monthSummary, setMonthSummary] = useState({ income: 0, expense: 0, net: 0 });
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [filterType, setFilterType] = useState('all');
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [monthKey])
  );

  const loadData = async () => {
    const [txns, summary, currency, accs] = await Promise.all([
      getTransactions({ monthKey }),
      getMonthSummary(monthKey),
      getCurrency(),
      getAccounts(),
    ]);
    const cur = CURRENCIES.find(c => c.code === currency);
    setCurrencySymbol(cur?.symbol || '$');
    setTransactions(txns);
    setMonthSummary(summary);
    setAccounts(accs);
  };

  useReloadOnActive(loadData);

  const filtered = useMemo(() => {
    let list = transactions;
    if (filterType !== 'all') {
      list = list.filter(t => t.type === filterType);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(t => {
        const category = t.category_name ? t.category_name.toLowerCase() : '';
        const note = t.note ? t.note.toLowerCase() : '';
        const account = t.account_name ? t.account_name.toLowerCase() : '';
        const toAccount = t.to_account_name ? t.to_account_name.toLowerCase() : '';
        return note.includes(q) || category.includes(q) || account.includes(q) || toAccount.includes(q);
      });
    }
    return list;
  }, [transactions, filterType, searchQuery]);

  const sections = useMemo(() => {
    const groups = {};
    filtered.forEach(t => {
      if (!groups[t.date]) groups[t.date] = [];
      groups[t.date].push(t);
    });
    return Object.entries(groups)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([date, items]) => {
        const net = items.reduce((sum, t) => {
          if (t.type === 'debit') return sum - t.amount;
          if (t.type === 'credit') return sum + t.amount;
          return sum;
        }, 0);
        return { date, title: formatDateLabel(date), data: items, net };
      });
  }, [filtered]);

  const handleQuickAdd = (type) => {
    if (accounts.length === 0) {
      Alert.alert(
        'No Accounts Yet',
        'Create an account first so you can add transactions.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Create Account', onPress: () => router.push('/screens/AccountFormScreen') },
        ]
      );
      return;
    }
    router.push({ pathname: '/screens/TransactionFormScreen', params: { type } });
  };

  const handleTransactionPress = (transaction) => {
    router.push({ pathname: '/screens/TransactionDetailScreen', params: { id: transaction.id } });
  };

  const isNextMonth = shiftMonth(monthKey, 1) > getCurrentMonthKey();
  const isCurrentMonth = monthKey === getCurrentMonthKey();

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{section.title}</Text>
      {section.net !== 0 && (
        <Text style={[styles.sectionNet, section.net < 0 ? styles.sectionNetNegative : styles.sectionNetPositive]}>
          {formatAmount(section.net, currencySymbol)}
        </Text>
      )}
    </View>
  );

  const renderHeader = () => (
    <View>
      {/* Monthly Summary */}
      <LinearGradient
        colors={['#14B8A6', '#0D9488']}
        style={styles.summaryCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.summaryTopRow}>
          <View style={styles.monthNavigator}>
            <TouchableOpacity
              onPress={() => setMonthKey(shiftMonth(monthKey, -1))}
              activeOpacity={0.7}
              style={styles.monthArrow}
            >
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>{getMonthLabel(monthKey)}</Text>
            <TouchableOpacity
              onPress={() => setMonthKey(shiftMonth(monthKey, 1))}
              disabled={isNextMonth}
              activeOpacity={0.7}
              style={styles.monthArrow}
            >
              <Ionicons name="chevron-forward" size={20} color={isNextMonth ? 'rgba(255,255,255,0.4)' : '#FFFFFF'} />
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.summaryLabel}>{isCurrentMonth ? 'NET THIS MONTH' : 'NET'}</Text>
        <Text style={styles.summaryNet} numberOfLines={1} adjustsFontSizeToFit>
          {formatAmount(monthSummary.net, currencySymbol)}
        </Text>
        <View style={styles.summaryBreakdown}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryColLabel}>INCOME</Text>
            <Text style={styles.summaryIncome} numberOfLines={1}>{formatAmount(monthSummary.income, currencySymbol)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryCol}>
            <Text style={styles.summaryColLabel}>EXPENSES</Text>
            <Text style={styles.summaryExpense} numberOfLines={1}>{formatAmount(monthSummary.expense, currencySymbol)}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Quick Add */}
      <View style={styles.quickAddContainer}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Add</Text>
        </View>
        <View style={styles.quickAddRow}>
          {QUICK_ACTIONS.map(action => (
            <TouchableOpacity
              key={action.type}
              style={[styles.quickAddButton, { backgroundColor: action.bg, borderColor: action.border }]}
              onPress={() => handleQuickAdd(action.type)}
              activeOpacity={0.7}
            >
              <Ionicons name={action.icon} size={26} color={action.color} />
              <Text style={[styles.quickAddLabel, { color: action.color }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Search + Filters */}
      {searchVisible && (
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrap}>
            <Ionicons name="search" size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search transactions..."
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <View style={styles.filtersRow}>
        {FILTERS.map(filter => {
          const active = filterType === filter.value;
          return (
            <TouchableOpacity
              key={filter.value}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setFilterType(filter.value)}
              activeOpacity={0.7}
            >
              <Ionicons name={filter.icon} size={14} color={active ? '#FFFFFF' : '#64748B'} />
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{filter.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderEmpty = () => {
    const hasAny = transactions.length > 0;
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIcon}>
          <Ionicons name={hasAny ? 'search-outline' : 'receipt-outline'} size={40} color="#CBD5E1" />
        </View>
        <Text style={styles.emptyTitle}>
          {hasAny ? 'No matching transactions' : 'No Transactions Yet'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {hasAny
            ? 'Try a different search or filter.'
            : isCurrentMonth
              ? 'Use Quick Add above to log your first debit, credit or transfer.'
              : 'No transactions were added in this month.'}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <PageHeader
        title="Transactions"
        rightIcon={searchVisible ? 'close' : 'search'}
        onRightPress={() => { setSearchVisible(v => !v); setSearchQuery(''); }}
      />

      <SectionList
        style={styles.list}
        contentContainerStyle={styles.listContent}
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            currencySymbol={currencySymbol}
            onPress={() => handleTransactionPress(item)}
          />
        )}
        renderSectionHeader={renderSectionHeader}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },

  // Summary
  summaryCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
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
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  monthNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  monthArrow: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    minWidth: 140,
    textAlign: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  summaryNet: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  summaryBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  summaryCol: {
    flex: 1,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: 16,
  },
  summaryColLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  summaryIncome: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summaryExpense: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Quick Add
  quickAddContainer: {
    marginBottom: 20,
  },
  quickAddRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickAddButton: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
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
  quickAddLabel: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Search
  searchContainer: {
    marginBottom: 12,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
      },
      android: { elevation: 1 },
    }),
  },
  searchInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 15,
    color: Colors.textPrimary,
  },

  // Filters
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Sections
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  sectionNet: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionNetPositive: {
    color: Colors.successDark,
  },
  sectionNetNegative: {
    color: Colors.errorDark,
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
  },
});

export default TransactionsScreen;
