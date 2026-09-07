import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, useWindowDimensions, ActivityIndicator } from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../constants/colors';
import theme from '../constants/theme';
import { rs, rf } from '../constants/responsive';
import PageHeader from '../components/PageHeader';
import TransactionItem from '../components/TransactionItem';
import DonutChart from '../components/charts/DonutChart';
import BarChart from '../components/charts/BarChart';
import LineChart from '../components/charts/LineChart';
import { getTransactions, getAccounts, getCategories, getCurrency, CURRENCIES } from '../utils/database';
import { getTodayISO } from '../utils/dateUtils';
import useReloadOnActive from '../utils/useReloadOnActive';
import {
  formatMoney,
  shortNumber,
  getPeriods,
  getPeriodRange,
  getPeriodMonths,
  computeTotals,
  computeAverages,
  computeRecentTrends,
  computeDailySeries,
  computeCategoryBreakdown,
  computeAccountFlows,
  computeWeekdayBreakdown,
  computeTopTransactions,
  computeBudgetUtilization,
  computeSubcategoryBreakdown,
} from '../utils/statsEngine';

const CARD_PADDING_CHART = theme.spacing.lg;
const CARD_PADDING_DEFAULT = theme.spacing.xxl;
const CHART_SECTION_ICON_MAP = {
  daily: 'bar-chart-outline',
  weekday: 'calendar-outline',
};

const SectionCard = ({ title, subtitle, icon, children, chartMode }) => (
  <View style={styles.sectionCard}>
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Ionicons name={chartMode ? CHART_SECTION_ICON_MAP[chartMode] || icon : icon} size={18} color={Colors.primary} />
      </View>
      <View style={styles.sectionHeaderText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
    {children}
  </View>
);

const MiniStat = ({ label, value, icon, color }) => (
  <View style={styles.miniStat}>
    <View style={[styles.miniStatIcon, { backgroundColor: `${color}1A` }]}>
      <Ionicons name={icon} size={16} color={color} />
    </View>
    <Text style={styles.miniStatValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    <Text style={styles.miniStatLabel}>{label}</Text>
  </View>
);

const LegendRow = ({ color, name, amount, percent, showPercent = true }) => (
  <View style={styles.legendRow}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendName} numberOfLines={1}>{name}</Text>
    {showPercent && <Text style={styles.legendPercent}>{percent.toFixed(0)}%</Text>}
    <Text style={styles.legendAmount}>{amount}</Text>
  </View>
);

const ProgressRow = ({ color, name, amount, percent, rightText }) => {
  const barColor = percent >= 100 ? Colors.errorDark : percent >= 70 ? Colors.warningDark : color;
  return (
    <View style={styles.progressRow}>
      <View style={styles.progressTop}>
        <Text style={styles.progressName} numberOfLines={1}>{name}</Text>
        <Text style={styles.progressAmount}>{rightText || amount}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${Math.min(100, percent)}%`, backgroundColor: barColor }]} />
      </View>
    </View>
  );
};

const SkeletonCard = ({ height }) => (
  <View style={[styles.skeletonCard, { height: height || 120 }]}>
    <View style={styles.skeletonLine} />
    <View style={[styles.skeletonLine, { width: '60%', marginTop: 8 }]} />
  </View>
);

const StatsScreen = () => {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const chartWidth = Math.round(windowWidth - 96);
  const donutSize = Math.min(170, windowWidth - 120);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      setError(null);
      const [txns, accs, cats, currency] = await Promise.all([
        getTransactions(),
        getAccounts(),
        getCategories(),
        getCurrency(),
      ]);
      const cur = CURRENCIES.find((c) => c.code === currency);
      setCurrencySymbol(cur?.symbol || '');
      setTransactions(txns);
      setAccounts(accs);
      setCategories(cats);
    } catch (e) {
      setError('Failed to load stats. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, []);

  useReloadOnActive(loadData);

  const stats = useMemo(() => {
    const currentRange = getPeriodRange(period);
    return {
      totals: computeTotals(transactions),
      scopedTotals: computeTotals(transactions.filter((t) => t.date >= (currentRange.start || '0000-01-01') && t.date <= (currentRange.end || '9999-12-31'))),
      averages: computeAverages(transactions, currentRange, getTodayISO()),
      trends: computeRecentTrends(transactions, 6),
      daily: computeDailySeries(transactions, 30),
      expenseBreakdown: computeCategoryBreakdown(transactions, 'expense', currentRange, 8),
      incomeBreakdown: computeCategoryBreakdown(transactions, 'income', currentRange, 8),
      subcategoryBreakdown: computeSubcategoryBreakdown(transactions, currentRange, 6),
      accountFlows: computeAccountFlows(transactions, accounts, currentRange),
      weekdays: computeWeekdayBreakdown(transactions, currentRange),
      topExpenses: computeTopTransactions(transactions, 'debit', currentRange, 5),
      topIncome: computeTopTransactions(transactions, 'credit', currentRange, 5),
      budgets: computeBudgetUtilization(categories, transactions, currentRange, getPeriodMonths(period, currentRange, transactions)),
    };
  }, [transactions, accounts, categories, period]);

  const activePeriods = getPeriods();

  if (loading) {
    return (
      <View style={styles.container}>
        <PageHeader title="Stats" />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <SkeletonCard height={40} />
          <SkeletonCard height={180} />
          <SkeletonCard height={100} />
          <SkeletonCard height={200} />
          <SkeletonCard height={160} />
          <SkeletonCard height={140} />
        </ScrollView>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <PageHeader title="Stats" />
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadData}
            accessibilityLabel="Retry loading stats"
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const hasData = transactions.length > 0;
  const hasEnoughData = transactions.length >= 10;
  const fmt = (v) => formatMoney(v, currencySymbol);
  const symbolFormatter = (v) => `${currencySymbol}${shortNumber(v)}`;

  return (
    <View style={styles.container}>
      <PageHeader title="Stats" />

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {/* Period selector */}
        <View style={styles.periodRow} accessibilityRole="tablist" accessibilityLabel="Time period selector">
          {activePeriods.map((p) => {
            const active = period === p.value;
            return (
              <TouchableOpacity
                key={p.value}
                style={[styles.periodChip, active && styles.periodChipActive]}
                onPress={() => setPeriod(p.value)}
                activeOpacity={0.7}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${p.label} period`}
              >
                <Text style={[styles.periodChipText, active && styles.periodChipTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {!hasData ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="stats-chart-outline" size={40} color={Colors.textDisabled} />
            </View>
            <Text style={styles.emptyTitle}>No Data Yet</Text>
            <Text style={styles.emptySubtitle}>
              Add some transactions and your stats will appear here automatically.
            </Text>
            <TouchableOpacity
              style={styles.emptyCta}
              onPress={() => router.push('/screens/TransactionFormScreen')}
              accessibilityLabel="Add your first transaction"
              accessibilityRole="button"
            >
              <Ionicons name="add" size={18} color={Colors.surface} />
              <Text style={styles.emptyCtaText}>Add Transaction</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* AI Analysis CTA */}
            {hasEnoughData ? (
              <TouchableOpacity
                style={styles.aiCardWrap}
                onPress={() => router.push('/screens/AIAnalysisScreen')}
                activeOpacity={0.9}
                accessibilityLabel="Open AI Analysis"
                accessibilityRole="button"
              >
                <LinearGradient
                  colors={[Colors.info, Colors.accentPurple]}
                  style={styles.aiCard}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.aiIcon}>
                    <Ionicons name="sparkles" size={26} color={Colors.surface} />
                  </View>
                  <View style={styles.aiTextWrap}>
                    <Text style={styles.aiTitle}>AI Analysis</Text>
                    <Text style={styles.aiSubtitle}>Get personalized insights, trends and smart recommendations from your data.</Text>
                  </View>
                  <View style={styles.aiButton}>
                    <Text style={styles.aiButtonText}>Analyze</Text>
                    <Ionicons name="arrow-forward" size={16} color={Colors.accentPurple} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <View style={styles.aiCardWrap}>
                <View style={[styles.aiCard, styles.aiCardDisabled]}>
                  <View style={styles.aiIcon}>
                    <Ionicons name="sparkles" size={26} color={Colors.textMuted} />
                  </View>
                  <View style={styles.aiTextWrap}>
                    <Text style={styles.aiTitleDisabled}>AI Analysis</Text>
                    <Text style={styles.aiSubtitleDisabled}>Add {10 - transactions.length} more transactions to unlock AI insights.</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Overview */}
            <LinearGradient
              colors={[Colors.primaryLight, Colors.primary]}
              style={styles.overviewCard}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.overviewHeader}>
                <Text style={styles.overviewLabel}>NET · {activePeriods.find((p) => p.value === period)?.label.toUpperCase()}</Text>
                <View style={styles.savingsPill}>
                  <Ionicons name="trending-up" size={13} color={Colors.surface} />
                  <Text style={styles.savingsPillText}>{stats.scopedTotals.savingsRate.toFixed(1)}% saved</Text>
                </View>
              </View>
              <Text style={styles.overviewAmount} numberOfLines={1} adjustsFontSizeToFit>
                {fmt(stats.scopedTotals.net)}
              </Text>
              <View style={styles.overviewBreakdown}>
                <View style={styles.overviewCol}>
                  <Text style={styles.overviewColLabel}>INCOME</Text>
                  <Text style={styles.overviewIncome} numberOfLines={1}>{fmt(stats.scopedTotals.income)}</Text>
                </View>
                <View style={styles.overviewDivider} />
                <View style={styles.overviewCol}>
                  <Text style={styles.overviewColLabel}>EXPENSES</Text>
                  <Text style={styles.overviewExpense} numberOfLines={1}>{fmt(stats.scopedTotals.expense)}</Text>
                </View>
              </View>
            </LinearGradient>

            {/* Highlights */}
            <View style={styles.miniStatsGrid}>
              <View style={styles.miniStatsRow}>
                <MiniStat
                  label="Transactions"
                  value={String(stats.scopedTotals.count)}
                  icon="receipt-outline"
                  color={Colors.info}
                />
                <MiniStat
                  label="Avg Transaction"
                  value={fmt(stats.averages.avgTransaction)}
                  icon="swap-horizontal-outline"
                  color={Colors.primary}
                />
              </View>
              <View style={styles.miniStatsRow}>
                <MiniStat
                  label="Avg / Day"
                  value={fmt(stats.averages.avgDailyExpense)}
                  icon="calendar-outline"
                  color={Colors.warning}
                />
                <MiniStat
                  label="Top Category"
                  value={stats.expenseBreakdown[0]?.name || '—'}
                  icon="pricetag-outline"
                  color={Colors.accentPurple}
                />
              </View>
            </View>

            {/* Spending by Category */}
            <SectionCard
              title="Spending by Category"
              subtitle={`Top expense categories · ${activePeriods.find((p) => p.value === period)?.label}`}
              icon="pie-chart-outline"
            >
              {stats.expenseBreakdown.length ? (
                <>
                  <View style={styles.donutWrap}>
                    <DonutChart
                      data={stats.expenseBreakdown.map((e) => ({ value: e.total, color: e.color }))}
                      size={donutSize}
                      strokeWidth={26}
                    >
                      <Text style={styles.donutTotal} numberOfLines={1} adjustsFontSizeToFit>{fmt(stats.scopedTotals.expense)}</Text>
                      <Text style={styles.donutLabel}>Total Spent</Text>
                    </DonutChart>
                  </View>
                  <View style={styles.legendList}>
                    {stats.expenseBreakdown.map((e) => (
                      <LegendRow
                        key={e.name}
                        color={e.color}
                        name={e.name}
                        percent={e.percent}
                        amount={fmt(e.total)}
                      />
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.emptyInline}>No expenses in this period.</Text>
              )}
            </SectionCard>

            {/* Income by Category */}
            {stats.incomeBreakdown.length > 0 && (
              <SectionCard
                title="Income by Category"
                subtitle={`Top income sources · ${activePeriods.find((p) => p.value === period)?.label}`}
                icon="trending-up-outline"
              >
                <View style={styles.progressList}>
                  {stats.incomeBreakdown.map((e) => (
                    <ProgressRow
                      key={e.name}
                      color={Colors.credit}
                      name={e.name}
                      amount={fmt(e.total)}
                      percent={e.percent}
                      rightText={`${e.percent.toFixed(0)}% · ${fmt(e.total)}`}
                    />
                  ))}
                </View>
              </SectionCard>
            )}

            {/* Top Expenses */}
            <SectionCard title="Largest Expenses" subtitle="Biggest outgoing transactions" icon="arrow-down-circle-outline">
              {stats.topExpenses.length ? (
                stats.topExpenses.map((t) => (
                  <TransactionItem
                    key={t.id}
                    transaction={t}
                    currencySymbol={currencySymbol}
                    onPress={() => router.push({ pathname: '/screens/TransactionDetailScreen', params: { id: t.id } })}
                  />
                ))
              ) : (
                <Text style={styles.emptyInline}>No expenses in this period.</Text>
              )}
            </SectionCard>

            {/* Top Income */}
            <SectionCard title="Largest Income" subtitle="Biggest incoming transactions" icon="arrow-up-circle-outline">
              {stats.topIncome.length ? (
                stats.topIncome.map((t) => (
                  <TransactionItem
                    key={t.id}
                    transaction={t}
                    currencySymbol={currencySymbol}
                    onPress={() => router.push({ pathname: '/screens/TransactionDetailScreen', params: { id: t.id } })}
                  />
                ))
              ) : (
                <Text style={styles.emptyInline}>No income in this period.</Text>
              )}
            </SectionCard>

            {/* Trends */}
            <SectionCard title="Recent Trends" subtitle="Income vs expenses, last 6 months" icon="trending-up-outline">
              {stats.trends.length > 1 ? (
                <>
                  <LineChart
                    width={chartWidth}
                    height={190}
                    yLabelFormatter={symbolFormatter}
                    lines={[
                      { data: stats.trends.map((m) => ({ label: m.label, value: m.income })), color: Colors.credit },
                      { data: stats.trends.map((m) => ({ label: m.label, value: m.expense })), color: Colors.error },
                    ]}
                  />
                  <View style={styles.legendInline}>
                    <View style={styles.legendInlineItem}>
                      <View style={[styles.legendInlineDot, { backgroundColor: Colors.credit }]} />
                      <Text style={styles.legendInlineText}>Income</Text>
                    </View>
                    <View style={styles.legendInlineItem}>
                      <View style={[styles.legendInlineDot, { backgroundColor: Colors.error }]} />
                      <Text style={styles.legendInlineText}>Expenses</Text>
                    </View>
                  </View>
                </>
              ) : (
                <Text style={styles.emptyInline}>Not enough data yet.</Text>
              )}
            </SectionCard>

            {/* Daily Spending */}
            <SectionCard title="Daily Spending" subtitle="Last 30 days" icon="bar-chart-outline" chartMode="daily">
              <BarChart
                width={chartWidth}
                height={140}
                data={stats.daily.map((d) => ({ label: String(d.day), value: d.expense, color: d.expense > 0 ? Colors.primary : Colors.border }))}
                formatValue={(v) => (v > 0 ? shortNumber(v) : '')}
                formatLabel={(d, i) => (i % 5 === 0 || i === stats.daily.length - 1 ? d.label : '')}
              />
            </SectionCard>

            {/* Spending by Weekday */}
            <SectionCard title="Spending by Day of Week" subtitle="Which days cost the most" icon="calendar-outline" chartMode="weekday">
              <BarChart
                width={chartWidth}
                height={150}
                data={stats.weekdays.map((d) => ({ label: d.label, value: d.total, color: d.total > 0 ? Colors.warning : Colors.border }))}
                formatValue={(v) => (v > 0 ? shortNumber(v) : '')}
              />
            </SectionCard>

            {/* Subcategories */}
            {stats.subcategoryBreakdown.length > 0 && (
              <SectionCard title="Top Subcategories" subtitle="Where expenses concentrate" icon="layers-outline">
                <View style={styles.progressList}>
                  {stats.subcategoryBreakdown.map((e) => (
                    <ProgressRow
                      key={e.name}
                      color={e.color}
                      name={e.name}
                      amount={fmt(e.total)}
                      percent={e.percent}
                      rightText={`${e.percent.toFixed(0)}% · ${fmt(e.total)}`}
                    />
                  ))}
                </View>
              </SectionCard>
            )}

            {/* Budgets */}
            {stats.budgets.length > 0 && (
              <SectionCard title="Budget Health" subtitle="Monthly budget utilization" icon="speedometer-outline">
                <View style={styles.progressList}>
                  {stats.budgets.map((b) => (
                    <ProgressRow
                      key={b.id}
                      color={b.color}
                      name={b.name}
                      amount={fmt(b.monthly)}
                      percent={b.percent}
                      rightText={`${fmt(b.monthly)} / ${fmt(b.budget)}`}
                    />
                  ))}
                </View>
              </SectionCard>
            )}

            {/* Accounts */}
            {stats.accountFlows.length > 0 && (
              <SectionCard title="Account Activity" subtitle="Money in & out per account" icon="wallet-outline">
                <View style={styles.accountList}>
                  {stats.accountFlows.map((a) => (
                    <View key={a.id} style={styles.accountRow}>
                      <View style={[styles.accountIcon, { backgroundColor: a.color }]}>
                        <Ionicons name={a.icon} size={18} color={Colors.surface} />
                      </View>
                      <View style={styles.accountInfo}>
                        <Text style={styles.accountName} numberOfLines={1}>{a.name}</Text>
                        <Text style={styles.accountMeta}>
                          <Text style={styles.incomeText}>+{fmt(a.income)}</Text>
                          {'  '}
                          <Text style={styles.expenseText}>-{fmt(a.expense)}</Text>
                        </Text>
                      </View>
                      <Text style={[styles.accountNet, a.income - a.expense < 0 && styles.accountNetNegative]}>
                        {fmt(a.income - a.expense)}
                      </Text>
                    </View>
                  ))}
                </View>
              </SectionCard>
            )}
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
    paddingHorizontal: theme.spacing.xxl,
    paddingBottom: theme.spacing.xxxl,
  },

  // Skeleton
  skeletonCard: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.xl,
    marginBottom: theme.spacing.lg,
    padding: CARD_PADDING_DEFAULT,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
  },
  skeletonLine: {
    height: 12,
    width: '80%',
    backgroundColor: Colors.borderLight,
    borderRadius: 6,
  },

  // Error
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xxxl,
  },
  errorTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  errorMessage: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: theme.spacing.xxl,
  },
  retryButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: theme.spacing.xxl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.pill,
  },
  retryButtonText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: Colors.surface,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: theme.typography.body.fontSize,
    color: Colors.textSecondary,
  },

  // Period chips
  periodRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xxl,
  },
  periodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm + 1,
    borderRadius: theme.radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  periodChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  periodChipText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  periodChipTextActive: {
    color: Colors.surface,
  },

  // Overview
  overviewCard: {
    borderRadius: theme.radius.xl,
    padding: CARD_PADDING_DEFAULT,
    marginBottom: theme.spacing.lg,
    ...theme.shadow.primary,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  overviewLabel: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.5,
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs,
  },
  savingsPillText: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: Colors.surface,
  },
  overviewAmount: {
    fontSize: theme.typography.display.fontSize + 4,
    fontWeight: '700',
    color: Colors.surface,
    marginBottom: theme.spacing.lg,
  },
  overviewBreakdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: theme.radius.lg,
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  overviewCol: {
    flex: 1,
  },
  overviewDivider: {
    width: 1,
    height: rs(28),
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginHorizontal: theme.spacing.lg,
  },
  overviewColLabel: {
    fontSize: theme.typography.micro.fontSize - 1,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  overviewIncome: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
    color: Colors.surface,
  },
  overviewExpense: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
    color: Colors.surface,
  },

  // Mini stats
  miniStatsGrid: {
    marginBottom: theme.spacing.lg,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm + 2,
    marginBottom: theme.spacing.sm + 2,
  },
  miniStat: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.sm,
  },
  miniStatIcon: {
    width: rs(28),
    height: rs(28),
    borderRadius: theme.radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  miniStatValue: {
    fontSize: theme.typography.caption.fontSize + 1,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  miniStatLabel: {
    fontSize: theme.typography.micro.fontSize,
    color: Colors.textSecondary,
  },

  // Section card
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.xl,
    padding: CARD_PADDING_DEFAULT,
    marginBottom: theme.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(15,23,42,0.06)',
    ...theme.shadow.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  sectionIcon: {
    width: rs(36),
    height: rs(36),
    borderRadius: theme.radius.md,
    backgroundColor: `${Colors.primary}1A`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: theme.typography.bodyMedium.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  // Donut
  donutWrap: {
    alignItems: 'center',
    marginBottom: theme.spacing.xxl,
  },
  donutTotal: {
    fontSize: theme.typography.title.fontSize - 8,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  donutLabel: {
    fontSize: theme.typography.micro.fontSize + 1,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  legendList: {
    gap: theme.spacing.sm + 2,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    marginRight: theme.spacing.sm + 2,
  },
  legendName: {
    flex: 1,
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  legendPercent: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textSecondary,
    marginRight: theme.spacing.sm + 2,
  },
  legendAmount: {
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '700',
    color: Colors.textPrimary,
  },

  // Legend inline (line chart)
  legendInline: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.spacing.xxl,
    marginTop: theme.spacing.md,
  },
  legendInlineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
  },
  legendInlineDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
  },
  legendInlineText: {
    fontSize: theme.typography.label.fontSize,
    fontWeight: '600',
    color: Colors.textSecondary,
  },

  // Progress rows
  progressList: {
    gap: theme.spacing.lg,
  },
  progressRow: {},
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressName: {
    flex: 1,
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginRight: theme.spacing.sm,
  },
  progressAmount: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  progressTrack: {
    height: rs(6),
    backgroundColor: Colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },

  // Accounts
  accountList: {
    gap: theme.spacing.xs,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  accountIcon: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  accountInfo: {
    flex: 1,
  },
  accountName: {
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  accountMeta: {
    fontSize: theme.typography.label.fontSize,
  },
  incomeText: {
    color: Colors.successDark,
    fontWeight: '600',
  },
  expenseText: {
    color: Colors.errorDark,
    fontWeight: '600',
  },
  accountNet: {
    fontSize: theme.typography.body.fontSize - 1,
    fontWeight: '700',
    color: Colors.successDark,
  },
  accountNetNegative: {
    color: Colors.errorDark,
  },

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    width: rs(72),
    height: rs(72),
    borderRadius: rs(36),
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    fontSize: theme.typography.heading.fontSize,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: theme.spacing.sm,
  },
  emptySubtitle: {
    fontSize: theme.typography.body.fontSize - 1,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.xxl,
    marginBottom: theme.spacing.xl,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: Colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.pill,
    ...theme.shadow.primary,
  },
  emptyCtaText: {
    fontSize: theme.typography.button.fontSize,
    fontWeight: '700',
    color: Colors.surface,
  },
  emptyInline: {
    fontSize: theme.typography.caption.fontSize,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: theme.spacing.md,
  },

  // AI CTA
  aiCardWrap: {
    marginBottom: theme.spacing.lg,
  },
  aiCard: {
    borderRadius: theme.radius.xl,
    padding: CARD_PADDING_DEFAULT,
    flexDirection: 'row',
    alignItems: 'center',
    ...theme.shadow.primary,
  },
  aiIcon: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.lg,
  },
  aiTextWrap: {
    flex: 1,
    marginRight: theme.spacing.sm + 2,
  },
  aiTitle: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.surface,
    marginBottom: 3,
  },
  aiSubtitle: {
    fontSize: theme.typography.label.fontSize,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: theme.spacing.lg,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  aiButtonText: {
    fontSize: theme.typography.caption.fontSize,
    fontWeight: '700',
    color: Colors.accentPurple,
  },
  aiCardDisabled: {
    opacity: 0.5,
  },
  aiTitleDisabled: {
    fontSize: theme.typography.subheading.fontSize,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 3,
  },
  aiSubtitleDisabled: {
    fontSize: theme.typography.label.fontSize,
    color: Colors.textMuted,
    lineHeight: theme.spacing.lg,
  },
});

export default StatsScreen;
