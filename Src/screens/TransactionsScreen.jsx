import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import { ConfirmDialog, Screen, List, LoadErrorState, EmptyState } from '../components/ui';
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
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [monthSummary, setMonthSummary] = useState({ income: 0, expense: 0, net: 0 });
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [filterType, setFilterType] = useState('all');
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadError, setLoadError] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [monthKey])
  );

  const loadData = async () => {
    try {
      setLoadError(null);
      const [txns, summary, currency, accs] = await Promise.all([
        getTransactions({ monthKey }),
        getMonthSummary(monthKey),
        getCurrency(),
        getAccounts(),
      ]);
      const cur = CURRENCIES.find(c => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setTransactions(txns);
      setMonthSummary(summary);
      setAccounts(accs);
    } catch (error) {
      console.warn('TransactionsScreen: failed to load', error);
      setLoadError('Failed to load your transactions. Please try again.');
    }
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

  const handleQuickAdd = async (type) => {
    if (accounts.length === 0) {
      const createAccount = await ConfirmDialog.confirm({
        title: 'No Accounts Yet',
        message: 'Create an account first so you can add transactions.',
        confirmLabel: 'Create Account',
      });
      if (createAccount) router.push('/AccountFormScreen');
      return;
    }
    router.push({ pathname: '/TransactionFormScreen', params: { type } });
  };

  const handleTransactionPress = (transaction) => {
    router.push({ pathname: '/TransactionDetailScreen', params: { id: transaction.id } });
  };

  const isNextMonth = shiftMonth(monthKey, 1) > getCurrentMonthKey();
  const isCurrentMonth = monthKey === getCurrentMonthKey();

  const headerProps = {
    title: 'Transactions',
    rightIcon: searchVisible ? 'close' : 'search',
    rightAccessibilityLabel: searchVisible ? 'Close search' : 'Search',
    onRightPress: () => { setSearchVisible(v => !v); setSearchQuery(''); },
  };

  if (loadError) {
    return (
      <Screen {...headerProps}>
        <LoadErrorState message={loadError} onRetry={loadData} />
      </Screen>
    );
  }

  return (
    <Screen {...headerProps} scroll={false}>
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
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              style={styles.monthArrow}
            >
              <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.monthLabel}>{getMonthLabel(monthKey)}</Text>
            <TouchableOpacity
              onPress={() => setMonthKey(shiftMonth(monthKey, 1))}
              disabled={isNextMonth}
              activeOpacity={0.7}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Next month"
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
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                activeOpacity={0.7}
                hitSlop={13}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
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
              <Text numberOfLines={1} style={[styles.filterChipText, active && styles.filterChipTextActive]}>{filter.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {sections.length === 0 ? (
        (() => {
          const hasAny = transactions.length > 0;
          return (
            <EmptyState
              icon={hasAny ? 'search-outline' : 'receipt-outline'}
              title={hasAny ? 'No matching transactions' : 'No Transactions Yet'}
              message={
                hasAny
                  ? 'Try a different search or filter.'
                  : isCurrentMonth
                    ? 'Use Quick Add above to log your first debit, credit or transfer.'
                    : 'No transactions were added in this month.'
              }
              actionLabel={hasAny ? undefined : 'Add Transaction'}
              onAction={hasAny ? undefined : () => router.push({ pathname: '/TransactionFormScreen' })}
            />
          );
        })()
      ) : (
        <View style={styles.listWrap}>
          <List onRefresh={loadData}>
            {sections.map(section => (
              <View key={section.date}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  {section.net !== 0 && (
                    <Text style={[styles.sectionNet, section.net < 0 ? styles.sectionNetNegative : styles.sectionNetPositive]}>
                      {formatAmount(section.net, currencySymbol)}
                    </Text>
                  )}
                </View>
                {section.data.map(item => (
                  <TransactionItem
                    key={item.id}
                    transaction={item}
                    currencySymbol={currencySymbol}
                    onPress={() => handleTransactionPress(item)}
                  />
                ))}
              </View>
            ))}
          </List>
        </View>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  listWrap: {
    flex: 1,
    minHeight: 0,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
    marginTop: theme.spacing.xs,
  },

  // Summary
  summaryCard: {
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xxl,
    marginBottom: theme.spacing.xxl,
    ...theme.shadow.primary,
  },
  summaryTopRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  monthNavigator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  monthArrow: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    minWidth: rs(140),
    textAlign: 'center',
  },
  summaryLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.xs,
  },
  summaryNet: {
    fontSize: theme.typography.display.fontSize + 2,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: theme.spacing.lg,
  },
  summaryBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  summaryCol: {
    flex: 1,
  },
  summaryDivider: {
    width: 1,
    height: rs(28),
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: theme.spacing.lg,
  },
  summaryColLabel: {
    fontSize: theme.typography.micro.fontSize,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  summaryIncome: {
    fontSize: theme.typography.money.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summaryExpense: {
    fontSize: theme.typography.money.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Quick Add
  quickAddContainer: {
    marginBottom: theme.spacing.xxl,
  },
  quickAddRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm + 2,
  },
  quickAddButton: {
    flex: 1,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    paddingVertical: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    ...theme.shadow.sm,
  },
  quickAddLabel: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
  },

  // Search
  searchContainer: {
    marginBottom: theme.spacing.md,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.sm,
    ...theme.shadow.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: theme.spacing.lg - 3,
    fontSize: theme.typography.input.fontSize - 1,
    color: Colors.textPrimary,
  },

  // Filters
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '600',
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },

  // Sections
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
  },
  sectionTitle: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  sectionNet: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '700',
  },
  sectionNetPositive: {
    color: Colors.successDark,
  },
  sectionNetNegative: {
    color: Colors.errorDark,
  },

  // Empty
});

export default TransactionsScreen;
