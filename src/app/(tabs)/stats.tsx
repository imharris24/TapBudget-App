import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { SegmentedControl } from '@/components/ui';
import { CategoryBreakdownChart } from '@/components/feature/CategoryBreakdownChart';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { InsightsDrillDownSheet } from '@/components/feature/InsightsDrillDownSheet';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import { SummaryCards } from '@/components/feature/SummaryCards';
import { TrendChart } from '@/components/feature/TrendChart';
import { useCategories } from '@/hooks/useCategories';
import {
  useInsightsBreakdown,
  useInsightsSummary,
  useInsightsTrend,
  type InsightRange,
} from '@/hooks/useInsights';
import { useIsPro, usePremiumUpsell } from '@/hooks/usePremium';
import { useWallets } from '@/hooks/useWallets';
import type { CategoryBreakdownItem, TrendGranularity } from '@/features/insights';
import { currentRange, formatRangeLabel, shiftRange } from '@/features/insights';
import { spacing, typeScale, useTheme } from '@/theme';

type Period = 'weekly' | 'monthly';

const PERIOD_OPTIONS = [
  { label: 'Week', value: 'weekly' as const },
  { label: 'Month', value: 'monthly' as const },
];

const GRANULARITY_OPTIONS = [
  { label: 'Daily', value: 'daily' as const },
  { label: 'Weekly', value: 'weekly' as const },
];

export default function StatsScreen() {
  const { colors } = useTheme();
  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();

  const [period, setPeriod] = useState<Period>('monthly');
  const [range, setRange] = useState(() => currentRange('monthly'));
  const [granularity, setGranularity] = useState<TrendGranularity>('weekly');
  const [drillDown, setDrillDown] = useState<CategoryBreakdownItem | null>(null);
  const { data: isPro = false } = useIsPro();
  const upsell = usePremiumUpsell();

  const currency = wallets[0]?.currency ?? 'USD';

  const insightRange = useMemo<InsightRange>(() => ({ ...range, period }), [range, period]);

  const { data: summary } = useInsightsSummary(insightRange);
  const { data: breakdown = [] } = useInsightsBreakdown(range);
  const { data: trend = [] } = useInsightsTrend(range, granularity);

  function selectCategory(item: CategoryBreakdownItem) {
    if (!isPro) {
      upsell.show('insights');
      return;
    }
    setDrillDown(item);
  }

  function changePeriod(next: Period) {
    setPeriod(next);
    setRange(currentRange(next));
    setGranularity(next === 'monthly' ? 'weekly' : 'daily');
  }

  function shift(direction: -1 | 1) {
    setRange(shiftRange(range, period, direction));
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Stats</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          See where your money goes.
        </Text>
      </View>

      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={changePeriod} />

      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous period"
          testID="stats-prev-period"
          onPress={() => shift(-1)}
          style={[styles.navButton, { borderColor: colors.border }]}
        >
          <FeatureIcon name="ChevronLeft" size={18} color={colors.textMuted} />
        </Pressable>
        <Text style={[styles.navLabel, { color: colors.text }]}>
          {formatRangeLabel(range, period)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next period"
          testID="stats-next-period"
          onPress={() => shift(1)}
          style={[styles.navButton, { borderColor: colors.border }]}
        >
          <FeatureIcon name="ChevronRight" size={18} color={colors.textMuted} />
        </Pressable>
      </View>

      {summary ? <SummaryCards summary={summary} currency={currency} /> : null}

      <View style={styles.trendHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Trend</Text>
        <View style={styles.granularity}>
          {GRANULARITY_OPTIONS.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{ selected: granularity === option.value }}
              onPress={() => setGranularity(option.value)}
              style={[
                styles.granularityButton,
                {
                  borderColor: granularity === option.value ? colors.primary : colors.border,
                  backgroundColor:
                    granularity === option.value ? colors.primarySubtle : colors.surfaceMuted,
                },
              ]}
            >
              <Text
                style={[
                  styles.granularityLabel,
                  { color: granularity === option.value ? colors.primary : colors.textMuted },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <TrendChart points={trend} currency={currency} />

      <CategoryBreakdownChart
        items={breakdown}
        currency={currency}
        onSelect={selectCategory}
      />

      <InsightsDrillDownSheet
        visible={drillDown !== null}
        onClose={() => setDrillDown(null)}
        item={drillDown}
        start={range.start}
        end={range.end}
        currency={currency}
        wallets={wallets}
        categories={categories}
      />

      <PremiumUpsellSheet visible={upsell.visible} onClose={upsell.hide} context={upsell.context ?? undefined} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    ...typeScale.title1,
  },
  subtitle: {
    ...typeScale.body,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    ...typeScale.bodyStrong,
    flex: 1,
    textAlign: 'center',
  },
  trendHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -spacing.sm,
  },
  sectionTitle: {
    ...typeScale.label,
  },
  granularity: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  granularityButton: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  granularityLabel: {
    ...typeScale.caption,
  },
});
