import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useState, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs } from '../constants/responsive';
import PageHeader from '../components/PageHeader';
import { getCategories } from '../data/categoriesStore';
import { getTransactions, getCurrency, CURRENCIES } from '../utils/database';
import useReloadOnActive from '../utils/useReloadOnActive';

const formatAmount = (amount, symbol) => {
  return `${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
};

const getCurrentMonthKey = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
};

const CategoryCard = ({ category, onPress, currencySymbol, spentPercent }) => {
  const accentColor = category.accent_color || Colors.primary;
  const hasBudget = category.monthly_budget > 0;
  const totalSubBudget = category.subcategories
    ? category.subcategories.reduce((sum, s) => sum + (s.monthly_budget || 0), 0)
    : 0;
  const barWidth = Math.min(spentPercent || 0, 100);

  return (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => onPress(category)}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${category.name} category`}
    >
      <View style={styles.categoryHeader}>
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Ionicons name={category.icon || 'pricetag-outline'} size={22} color={Colors.surface} />
        </View>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName} numberOfLines={1} ellipsizeMode="tail">{category.name}</Text>
          {hasBudget && (
            <Text style={styles.budgetLabel} numberOfLines={1} ellipsizeMode="tail">
              Budget: {formatAmount(category.monthly_budget, currencySymbol)}
              {totalSubBudget > 0 && totalSubBudget !== category.monthly_budget && (
                <Text style={styles.budgetSubNote}>{`  (${formatAmount(totalSubBudget, currencySymbol)} in subs)`}</Text>
              )}
            </Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textDisabled} />
      </View>

      {hasBudget && (
        <View style={styles.budgetBarOuter}>
          <View style={styles.budgetBarTrack}>
            <View style={[styles.budgetBarFill, { width: `${barWidth}%`, backgroundColor: accentColor }]} />
          </View>
          <Text style={styles.budgetBarText}>{Math.round(barWidth)}% of budget</Text>
        </View>
      )}

      {category.subcategories && category.subcategories.length > 0 && (
        <View style={styles.subcategoryList}>
          {category.subcategories.map((sub) => (
            <View key={sub.id} style={styles.subcategoryChip}>
              <Ionicons name={sub.icon || 'ellipsis-horizontal-outline'} size={14} color={accentColor} />
              <Text style={[styles.subcategoryText, { color: accentColor }]} numberOfLines={1}>
                {sub.name}
                {sub.monthly_budget > 0 ? ` ${formatAmount(sub.monthly_budget, currencySymbol)}` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
};

const CategoriesScreen = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('expense');
  const [categories, setCategories] = useState([]);
  const [expenseCount, setExpenseCount] = useState(0);
  const [incomeCount, setIncomeCount] = useState(0);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [spentByCategory, setSpentByCategory] = useState({});

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [activeTab])
  );

  const loadData = async () => {
    const all = await getCategories();
    const currency = await getCurrency();
    const found = CURRENCIES.find(c => c.code === currency);
    setCurrencySymbol(found ? found.symbol : '');
    setExpenseCount(all.filter(c => c.type === 'expense').length);
    setIncomeCount(all.filter(c => c.type === 'income').length);
    setCategories(all.filter(c => c.type === activeTab));

    const monthKey = getCurrentMonthKey();
    const transactions = await getTransactions({ monthKey });
    const spent = {};
    for (const t of transactions) {
      if (t.type !== 'debit' || !t.category_id) continue;
      spent[t.category_id] = (spent[t.category_id] || 0) + (t.amount || 0);
    }
    setSpentByCategory(spent);
  };

  useReloadOnActive(loadData);

  const currentCategories = categories;

  const handleCreate = () => {
    router.push({
      pathname: '/screens/CategoryFormScreen',
      params: { type: activeTab }
    });
  };

  const handleCategoryPress = (category) => {
    router.push({
      pathname: '/screens/CategoryFormScreen',
      params: { category: JSON.stringify(category), mode: 'edit' }
    });
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Categories" showBackArrow={true} onBackPress={() => router.back()} rightIcon="add" onRightPress={handleCreate} />

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'expense' && styles.tabActiveExpense]}
          onPress={() => setActiveTab('expense')}
          activeOpacity={0.7}
          accessibilityRole="tab"
          accessibilityLabel="Expense categories"
          accessibilityState={{ selected: activeTab === 'expense' }}
        >
          <Ionicons
            name="trending-down-outline"
            size={18}
            color={activeTab === 'expense' ? Colors.surface : Colors.error}
          />
          <Text style={[styles.tabText, activeTab === 'expense' && styles.tabTextActiveExpense]}>
            Expense
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'expense' ? Colors.surface : Colors.border }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'expense' ? Colors.error : Colors.textSecondary }]}>
              {expenseCount}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'income' && styles.tabActiveIncome]}
          onPress={() => setActiveTab('income')}
          activeOpacity={0.7}
          accessibilityRole="tab"
          accessibilityLabel="Income categories"
          accessibilityState={{ selected: activeTab === 'income' }}
        >
          <Ionicons
            name="trending-up-outline"
            size={18}
            color={activeTab === 'income' ? Colors.surface : Colors.credit}
          />
          <Text style={[styles.tabText, activeTab === 'income' && styles.tabTextActiveIncome]}>
            Income
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'income' ? Colors.surface : Colors.border }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'income' ? Colors.credit : Colors.textSecondary }]}>
              {incomeCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {currentCategories.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="pricetag-outline" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle} numberOfLines={2} ellipsizeMode="tail">No {activeTab === 'income' ? 'Income' : 'Expense'} Categories</Text>
            <Text style={styles.emptySubtitle} numberOfLines={2} ellipsizeMode="tail">Tap + to create your first category</Text>
          </View>
        )}

        {currentCategories.map((category) => {
          const budget = category.monthly_budget || 0;
          const spent = spentByCategory[category.id] || 0;
          const percent = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
          return (
            <CategoryCard
              key={category.id}
              category={category}
              onPress={handleCategoryPress}
              currencySymbol={currencySymbol}
              spentPercent={percent}
            />
          );
        })}

        <View style={styles.bottomSpacer} />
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
    paddingHorizontal: theme.spacing.xl,
  },
  bottomSpacer: {
    height: theme.spacing.xxl,
  },

  tabBar: {
    flexDirection: 'row',
    marginHorizontal: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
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
  tabActiveExpense: {
    backgroundColor: Colors.error,
  },
  tabActiveIncome: {
    backgroundColor: Colors.credit,
  },
  tabText: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  tabTextActiveExpense: {
    color: Colors.surface,
  },
  tabTextActiveIncome: {
    color: Colors.surface,
  },
  tabCount: {
    minWidth: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xs + 2,
  },
  tabCountText: {
    fontSize: theme.typography.fieldLabel.fontSize,
    fontWeight: '700',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl + theme.spacing.lg,
  },
  emptyTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: theme.typography.caption.fontSize + 1,
    color: Colors.textSecondary,
  },

  categoryCard: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  categoryInfo: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  categoryName: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  budgetLabel: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  budgetSubNote: {
    fontSize: theme.typography.label.fontSize - 1,
    color: Colors.textMuted,
  },

  budgetBarOuter: {
    marginTop: theme.spacing.md,
  },
  budgetBarTrack: {
    height: rs(5),
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: theme.spacing.xs,
  },
  budgetBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  budgetBarText: {
    fontSize: theme.typography.label.fontSize - 1,
    color: Colors.textMuted,
  },

  subcategoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  subcategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: theme.spacing.xs,
    maxWidth: '90%',
  },
  subcategoryText: {
    fontSize: theme.typography.caption.fontSize - 1,
    fontWeight: '500',
    flexShrink: 1,
  },
});

export default CategoriesScreen;
