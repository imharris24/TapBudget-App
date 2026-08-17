import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import PageHeader from '../components/PageHeader';
import DonutChart from '../components/charts/DonutChart';
import { getTransactions, getCategories, getCurrency, CURRENCIES } from '../utils/database';
import { getCurrentMonthKey, getMonthLabel, shiftMonth } from '../utils/dateUtils';
import { formatMoney } from '../utils/statsEngine';
import { restoreDefaultCategories, deleteDefaultCategories } from '../data/categoriesStore';
import useReloadOnActive from '../utils/useReloadOnActive';

const effBudget = (category) => {
  let budget = Number(category.monthly_budget) || 0;
  if (budget <= 0 && category.subcategories && category.subcategories.length) {
    budget = category.subcategories.reduce((s, sub) => s + (Number(sub.monthly_budget) || 0), 0);
  }
  return budget;
};

const metricColor = (percent) => (percent >= 100 ? '#DC2626' : percent >= 70 ? '#D97706' : '#0D9488');

const MiniStat = ({ label, value, icon, color }) => (
  <View style={styles.miniStat}>
    <View style={[styles.miniStatIcon, { backgroundColor: `${color}1A` }]}>
      <Ionicons name={icon} size={16} color={color} />
    </View>
    <Text style={styles.miniStatValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    <Text style={styles.miniStatLabel}>{label}</Text>
  </View>
);

const BudgetRow = ({ category, spent, budget, currencySymbol }) => {
  const percent = budget > 0 ? (spent / budget) * 100 : 0;
  const color = metricColor(percent);
  const over = spent > budget;
  return (
    <View style={styles.budgetRow}>
      <View style={[styles.budgetRowIcon, { backgroundColor: category.accent_color || '#0D9488' }]}>
        <Ionicons name={category.icon || 'pricetag-outline'} size={18} color="#FFFFFF" />
      </View>
      <View style={styles.budgetRowBody}>
        <View style={styles.budgetRowTop}>
          <Text style={styles.budgetRowName} numberOfLines={1}>{category.name}</Text>
          <Text style={[styles.budgetRowSpent, over && styles.budgetRowSpentOver]}>
            {formatMoney(spent, currencySymbol)} <Text style={styles.budgetRowBudget}>/ {formatMoney(budget, currencySymbol)}</Text>
          </Text>
        </View>
        <View style={styles.budgetTrack}>
          <View style={[styles.budgetFill, { width: `${Math.min(100, percent)}%`, backgroundColor: color }]} />
        </View>
        <Text style={[styles.budgetRowMeta, over && styles.budgetRowMetaOver]}>
          {over
            ? `Over by ${formatMoney(spent - budget, currencySymbol)}`
            : `${formatMoney(budget - spent, currencySymbol)} left · ${percent.toFixed(0)}% used`}
        </Text>
      </View>
    </View>
  );
};

const BudgetScreen = () => {
  const router = useRouter();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [monthKey])
  );

  const loadData = async () => {
    try {
      const [txns, cats, currency] = await Promise.all([
        getTransactions({ monthKey }),
        getCategories(),
        getCurrency(),
      ]);
      const cur = CURRENCIES.find((c) => c.code === currency);
      setCurrencySymbol(cur?.symbol || '$');
      setTransactions(txns);
      setCategories(cats);
    } finally {
      setLoading(false);
    }
  };

  useReloadOnActive(loadData);

  const data = useMemo(() => {
    const monthTxns = transactions.filter((t) => t.date && t.date.slice(0, 7) === monthKey);
    const debits = monthTxns.filter((t) => t.type === 'debit');
    const credits = monthTxns.filter((t) => t.type === 'credit');

    const expenseCats = categories.filter((c) => c.type === 'expense');
    const incomeCats = categories.filter((c) => c.type === 'income');

    const spentByCat = {};
    for (const t of debits) {
      if (!t.category_id) continue;
      spentByCat[t.category_id] = (spentByCat[t.category_id] || 0) + Number(t.amount);
    }
    const earnedByCat = {};
    for (const t of credits) {
      if (!t.category_id) continue;
      earnedByCat[t.category_id] = (earnedByCat[t.category_id] || 0) + Number(t.amount);
    }

    const budgetRows = expenseCats
      .map((c) => ({ category: c, budget: effBudget(c), spent: spentByCat[c.id] || 0 }))
      .filter((r) => r.budget > 0)
      .sort((a, b) => {
        const pa = a.budget > 0 ? a.spent / a.budget : 0;
        const pb = b.budget > 0 ? b.spent / b.budget : 0;
        return pb - pa;
      });

    const incomeTargets = incomeCats
      .map((c) => ({ category: c, budget: Number(c.monthly_budget) || 0, earned: earnedByCat[c.id] || 0 }))
      .filter((r) => r.budget > 0);

    const unbudgetedCount = expenseCats.filter((c) => effBudget(c) <= 0).length;

    const totalBudget = budgetRows.reduce((s, r) => s + r.budget, 0);
    const totalSpent = debits.reduce((s, t) => s + Number(t.amount), 0);
    const totalRemaining = totalBudget - totalSpent;
    const utilization = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    const today = new Date();
    const [year, month] = monthKey.split('-').map(Number);
    const isThisMonth = year === today.getFullYear() && month === today.getMonth() + 1;
    const elapsedDays = isThisMonth ? today.getDate() : new Date(year, month, 0).getDate();

    return {
      budgetRows,
      incomeTargets,
      unbudgetedCount,
      totalBudget,
      totalSpent,
      totalRemaining,
      utilization,
      overCount: budgetRows.filter((r) => r.spent > r.budget).length,
      onTrackCount: budgetRows.filter((r) => r.spent <= r.budget).length,
      avgPerDay: elapsedDays > 0 ? totalSpent / elapsedDays : 0,
    };
  }, [transactions, categories, monthKey]);

  const isNextMonth = shiftMonth(monthKey, 1) > getCurrentMonthKey();

  if (loading) {
    return (
      <View style={styles.container}>
        <PageHeader title="Budget" rightIcon="pricetag-outline" onRightPress={() => router.push('/screens/CategoriesScreen')} />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading budget...</Text>
        </View>
      </View>
    );
  }

  const fmt = (v) => formatMoney(v, currencySymbol);
  const progressColor = metricColor(data.utilization);

  const handleRestoreDefaults = () => {
    Alert.alert(
      'Restore Default Categories',
      'This will add any default categories that are missing. Your existing categories will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: async () => {
            const count = await restoreDefaultCategories();
            Alert.alert('Restored', `${count} default categor${count === 1 ? 'y' : 'ies'} added.`);
            loadData();
          },
        },
      ]
    );
  };

  const handleDeleteDefaults = () => {
    Alert.alert(
      'Delete Default Categories',
      'This will remove default categories that you haven\'t modified. Edited or custom categories will be kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const count = await deleteDefaultCategories();
            Alert.alert('Deleted', `${count} default categor${count === 1 ? 'y' : 'ies'} removed.`);
            loadData();
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <PageHeader title="Budget" rightIcon="pricetag-outline" onRightPress={() => router.push('/screens/CategoriesScreen')} />

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {transactions.length === 0 && categories.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="wallet-outline" size={40} color="#CBD5E1" />
            </View>
            <Text style={styles.emptyTitle}>No Data Yet</Text>
            <Text style={styles.emptySubtitle}>
              Add transactions and set budgets for your categories to track your spending here.
            </Text>
          </View>
        ) : (
          <>
            {/* Hero */}
            <LinearGradient
              colors={['#14B8A6', '#0D9488']}
              style={styles.heroCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.heroTopRow}>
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

              {data.totalBudget > 0 ? (
                <>
                  <View style={styles.heroLeftRight}>
                    <View style={styles.heroLeft}>
                      <Text style={styles.heroLabel}>{data.totalRemaining >= 0 ? 'REMAINING' : 'OVER BUDGET BY'}</Text>
                      <Text style={[styles.heroAmount, data.totalRemaining < 0 && styles.heroAmountOver]} numberOfLines={1} adjustsFontSizeToFit>
                        {fmt(Math.abs(data.totalRemaining))}
                      </Text>
                      <View style={styles.heroProgressTrack}>
                        <View
                          style={[
                            styles.heroProgressFill,
                            { width: `${Math.min(100, data.utilization)}%`, backgroundColor: data.utilization >= 100 ? '#FCA5A5' : '#99F6E4' },
                          ]}
                        />
                      </View>
                      <Text style={styles.heroProgressText}>
                        {data.utilization.toFixed(1)}% of {fmt(data.totalBudget)} used
                      </Text>
                    </View>
                    <DonutChart
                      data={[{ value: data.utilization, color: '#FFFFFF' }]}
                      size={104}
                      strokeWidth={12}
                      trackColor="rgba(255,255,255,0.25)"
                    >
                      <Text style={styles.heroDonutValue}>{data.utilization.toFixed(0)}%</Text>
                      <Text style={styles.heroDonutLabel}>used</Text>
                    </DonutChart>
                  </View>
                  <View style={styles.heroBreakdown}>
                    <View style={styles.heroCol}>
                      <Text style={styles.heroColLabel}>BUDGETED</Text>
                      <Text style={styles.heroColValue} numberOfLines={1}>{fmt(data.totalBudget)}</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View style={styles.heroCol}>
                      <Text style={styles.heroColLabel}>SPENT</Text>
                      <Text style={styles.heroColValue} numberOfLines={1}>{fmt(data.totalSpent)}</Text>
                    </View>
                    <View style={styles.heroDivider} />
                    <View style={styles.heroCol}>
                      <Text style={styles.heroColLabel}>LEFT</Text>
                      <Text style={[styles.heroColValue, data.totalRemaining < 0 && styles.heroColValueOver]} numberOfLines={1}>
                        {fmt(data.totalRemaining)}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                <View style={styles.heroNoBudget}>
                  <View style={styles.heroNoBudgetIcon}>
                    <Ionicons name="pricetag-outline" size={30} color="#FFFFFF" />
                  </View>
                  <Text style={styles.heroNoBudgetTitle}>No budgets set yet</Text>
                  <Text style={styles.heroNoBudgetSubtitle}>Set monthly budgets on your categories to start tracking progress.</Text>
                  <TouchableOpacity
                    style={styles.heroNoBudgetButton}
                    onPress={() => router.push('/screens/CategoriesScreen')}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.heroNoBudgetButtonText}>Set Budgets</Text>
                  </TouchableOpacity>
                </View>
              )}
            </LinearGradient>

            {/* Metrics */}
            <View style={styles.miniStatsGrid}>
              <View style={styles.miniStatsRow}>
                <MiniStat
                  label="Budget Used"
                  value={`${data.utilization.toFixed(0)}%`}
                  icon="speedometer-outline"
                  color={progressColor}
                />
                <MiniStat
                  label="On Track"
                  value={String(data.onTrackCount)}
                  icon="checkmark-done-outline"
                  color="#059669"
                />
              </View>
              <View style={styles.miniStatsRow}>
                <MiniStat
                  label="Over Budget"
                  value={String(data.overCount)}
                  icon="alert-circle-outline"
                  color="#DC2626"
                />
                <MiniStat
                  label="Av / Day"
                  value={fmt(data.avgPerDay)}
                  icon="calendar-outline"
                  color="#F59E0B"
                />
              </View>
            </View>

            {/* Category budgets */}
            {data.budgetRows.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionIcon}>
                    <Ionicons name="pie-chart-outline" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>Category Budgets</Text>
                    <Text style={styles.sectionSubtitle}>Spending vs budget · {getMonthLabel(monthKey)}</Text>
                  </View>
                </View>
                {data.budgetRows.map((r) => (
                  <BudgetRow
                    key={r.category.id}
                    category={r.category}
                    spent={r.spent}
                    budget={r.budget}
                    currencySymbol={currencySymbol}
                  />
                ))}
              </View>
            )}

            {/* Unbudgeted */}
            {data.unbudgetedCount > 0 && (
              <TouchableOpacity style={styles.unbudgetedCard} onPress={() => router.push('/screens/CategoriesScreen')} activeOpacity={0.8}>
                <View style={styles.unbudgetedIcon}>
                  <Ionicons name="add-circle-outline" size={22} color={Colors.primary} />
                </View>
                <View style={styles.unbudgetedTextWrap}>
                  <Text style={styles.unbudgetedTitle}>{data.unbudgetedCount} categor{data.unbudgetedCount === 1 ? 'y has' : 'ies have'} no budget</Text>
                  <Text style={styles.unbudgetedSubtitle}>Tap to set a monthly budget and track it here.</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
              </TouchableOpacity>
            )}

            {/* Income targets */}
            {data.incomeTargets.length > 0 && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionIcon}>
                    <Ionicons name="trending-up-outline" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.sectionHeaderText}>
                    <Text style={styles.sectionTitle}>Income Targets</Text>
                    <Text style={styles.sectionSubtitle}>Earned vs target · {getMonthLabel(monthKey)}</Text>
                  </View>
                </View>
                {data.incomeTargets.map((r) => {
                  const percent = r.budget > 0 ? (r.earned / r.budget) * 100 : 0;
                  return (
                    <BudgetRow
                      key={r.category.id}
                      category={r.category}
                      spent={r.earned}
                      budget={r.budget}
                      currencySymbol={currencySymbol}
                    />
                  );
                })}
              </View>
            )}

            {/* Categories management */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="pricetag-outline" size={18} color={Colors.primary} />
                </View>
                <View style={styles.sectionHeaderText}>
                  <Text style={styles.sectionTitle}>Categories</Text>
                  <Text style={styles.sectionSubtitle}>Organize categories & set budgets</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/screens/CategoriesScreen')} activeOpacity={0.7}>
                <View style={styles.menuItemLeft}>
                  <Ionicons name="albums-outline" size={20} color={Colors.primary} />
                  <Text style={styles.menuItemTitle}>Manage Categories</Text>
                </View>
                <Text style={styles.menuItemMeta}>Income & Expense</Text>
                <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
              </TouchableOpacity>
              <View style={styles.divider} />
              <TouchableOpacity style={styles.menuItem} onPress={handleRestoreDefaults} activeOpacity={0.7}>
                <View style={styles.menuItemLeft}>
                  <Ionicons name="refresh-outline" size={20} color={Colors.primary} />
                  <Text style={styles.menuItemTitle}>Restore Default Categories</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
              </TouchableOpacity>
              <View style={styles.divider} />
              <TouchableOpacity style={styles.menuItem} onPress={handleDeleteDefaults} activeOpacity={0.7}>
                <View style={styles.menuItemLeft}>
                  <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  <Text style={styles.menuItemTitle}>Delete Default Categories</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#CBD5E1" />
              </TouchableOpacity>
            </View>
          </>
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
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },

  // Hero
  heroCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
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
  heroTopRow: {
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
  heroLeftRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  heroLeft: {
    flex: 1,
    marginRight: 12,
  },
  heroLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  heroAmountOver: {
    color: '#FEE2E2',
  },
  heroProgressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
    marginBottom: 6,
  },
  heroProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  heroProgressText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
  },
  heroDonutValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroDonutLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 1,
  },
  heroBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  heroCol: {
    flex: 1,
  },
  heroDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: 14,
  },
  heroColLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  heroColValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroColValueOver: {
    color: '#FEE2E2',
  },
  heroNoBudget: {
    alignItems: 'center',
  },
  heroNoBudgetIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroNoBudgetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  heroNoBudgetSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
    lineHeight: 16,
  },
  heroNoBudgetButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  heroNoBudgetButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
  },

  // Mini stats
  miniStatsGrid: {
    marginBottom: 16,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  miniStat: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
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
  miniStatIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  miniStatValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  miniStatLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
  },

  // Sections
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(13,148,136,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Budget rows
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  budgetRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  budgetRowBody: {
    flex: 1,
  },
  budgetRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  budgetRowName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginRight: 8,
  },
  budgetRowSpent: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  budgetRowSpentOver: {
    color: '#DC2626',
  },
  budgetRowBudget: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  budgetTrack: {
    height: 6,
    backgroundColor: Colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 5,
  },
  budgetFill: {
    height: '100%',
    borderRadius: 4,
  },
  budgetRowMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  budgetRowMetaOver: {
    color: '#DC2626',
    fontWeight: '600',
  },

  // Unbudgeted
  unbudgetedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(13,148,136,0.12)',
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
  unbudgetedIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(13,148,136,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  unbudgetedTextWrap: {
    flex: 1,
  },
  unbudgetedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  unbudgetedSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Menu
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginLeft: 12,
  },
  menuItemMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginRight: 8,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginLeft: 32,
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

export default BudgetScreen;