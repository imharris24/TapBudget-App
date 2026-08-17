import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useState, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import { getCategoriesByType, getCategories } from '../data/categoriesStore';
import { getCurrency, CURRENCIES } from '../utils/database';
import useReloadOnActive from '../utils/useReloadOnActive';

const formatAmount = (amount, symbol) => {
  return `${symbol}${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
};

const CategoryCard = ({ category, onPress, currencySymbol }) => {
  const accentColor = category.accent_color || '#0D9488';
  const hasBudget = category.monthly_budget > 0;
  const totalSubBudget = category.subcategories
    ? category.subcategories.reduce((sum, s) => sum + (s.monthly_budget || 0), 0)
    : 0;

  return (
    <TouchableOpacity
      style={styles.categoryCard}
      onPress={() => onPress(category)}
      activeOpacity={0.7}
    >
      <View style={styles.categoryHeader}>
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Ionicons name={category.icon || 'pricetag-outline'} size={22} color="#FFFFFF" />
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
        <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
      </View>

      {hasBudget && (
        <View style={styles.budgetBarOuter}>
          <View style={styles.budgetBarTrack}>
            <View style={[styles.budgetBarFill, { width: '0%', backgroundColor: accentColor }]} />
          </View>
          <Text style={styles.budgetBarText}>0% of budget</Text>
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
  const [currencySymbol, setCurrencySymbol] = useState('$');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [activeTab])
  );

  const loadData = async () => {
    const all = await getCategories();
    const currency = await getCurrency();
    const found = CURRENCIES.find(c => c.code === currency);
    setCurrencySymbol(found ? found.symbol : '$');
    setExpenseCount(all.filter(c => c.type === 'expense').length);
    setIncomeCount(all.filter(c => c.type === 'income').length);
    setCategories(all.filter(c => c.type === activeTab));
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
        >
          <Ionicons
            name="trending-down-outline"
            size={18}
            color={activeTab === 'expense' ? '#FFFFFF' : '#EF4444'}
          />
          <Text style={[styles.tabText, activeTab === 'expense' && styles.tabTextActiveExpense]}>
            Expense
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'expense' ? '#FFFFFF' : '#E2E8F0' }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'expense' ? '#EF4444' : '#64748B' }]}>
              {expenseCount}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'income' && styles.tabActiveIncome]}
          onPress={() => setActiveTab('income')}
          activeOpacity={0.7}
        >
          <Ionicons
            name="trending-up-outline"
            size={18}
            color={activeTab === 'income' ? '#FFFFFF' : '#10B981'}
          />
          <Text style={[styles.tabText, activeTab === 'income' && styles.tabTextActiveIncome]}>
            Income
          </Text>
          <View style={[styles.tabCount, { backgroundColor: activeTab === 'income' ? '#FFFFFF' : '#E2E8F0' }]}>
            <Text style={[styles.tabCountText, { color: activeTab === 'income' ? '#10B981' : '#64748B' }]}>
              {incomeCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {currentCategories.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="pricetag-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle} numberOfLines={2} ellipsizeMode="tail">No {activeTab === 'income' ? 'Income' : 'Expense'} Categories</Text>
            <Text style={styles.emptySubtitle} numberOfLines={2} ellipsizeMode="tail">Tap + to create your first category</Text>
          </View>
        )}

        {currentCategories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            onPress={handleCategoryPress}
            currencySymbol={currencySymbol}
          />
        ))}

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
    paddingHorizontal: 20,
  },
  bottomSpacer: {
    height: 24,
  },

  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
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
  tabActiveExpense: {
    backgroundColor: '#EF4444',
  },
  tabActiveIncome: {
    backgroundColor: '#10B981',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  tabTextActiveExpense: {
    color: '#FFFFFF',
  },
  tabTextActiveIncome: {
    color: '#FFFFFF',
  },
  tabCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '700',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
  },

  categoryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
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
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  categoryInfo: {
    flex: 1,
    marginRight: 8,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  budgetLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  budgetSubNote: {
    fontSize: 11,
    color: '#94A3B8',
  },

  budgetBarOuter: {
    marginTop: 12,
  },
  budgetBarTrack: {
    height: 5,
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  budgetBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  budgetBarText: {
    fontSize: 11,
    color: '#94A3B8',
  },

  subcategoryList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  subcategoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    gap: 4,
    maxWidth: '90%',
  },
  subcategoryText: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
});

export default CategoriesScreen;
