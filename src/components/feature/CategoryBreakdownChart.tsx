import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import type { CategoryBreakdownItem } from '@/features/insights';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface CategoryBreakdownChartProps {
  items: CategoryBreakdownItem[];
  currency?: string;
  onSelect?: (item: CategoryBreakdownItem) => void;
}

const CHART_COLORS = ['#00B549', '#06B6D4', '#A855F7', '#D97706', '#EF4444', '#FACC15', '#64748B', '#0EA5E9'];

export function CategoryBreakdownChart({
  items,
  currency = 'USD',
  onSelect,
}: CategoryBreakdownChartProps) {
  const { colors } = useTheme();
  const total = items.reduce((sum, item) => sum + item.total, 0);

  return (
    <Card padded style={styles.card}>
      <Text style={[styles.title, { color: colors.textMuted }]}>By category</Text>
      {items.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textTertiary }]}>No expenses in this period.</Text>
      ) : (
        <>
          <View style={[styles.bar, { backgroundColor: colors.surfaceMuted }]}>
            {items.map((item, index) => (
              <View
                key={item.categoryId ?? 'uncategorized'}
                style={{
                  flex: Math.max(item.total, 1),
                  backgroundColor: item.color ?? CHART_COLORS[index % CHART_COLORS.length],
                  height: 12,
                }}
              />
            ))}
          </View>
          <View style={styles.list}>
            {items.map((item, index) => (
              <Pressable
                key={item.categoryId ?? 'uncategorized'}
                accessibilityRole="button"
                accessibilityLabel={`View transactions for ${item.name}`}
                disabled={!onSelect}
                onPress={() => onSelect?.(item)}
                style={styles.item}
              >
                <View style={styles.row}>
                  <View style={styles.rowLeft}>
                    <View
                      style={[
                        styles.dot,
                        { backgroundColor: item.color ?? CHART_COLORS[index % CHART_COLORS.length] },
                      ]}
                    />
                    {item.icon ? <FeatureIcon name={item.icon} size={16} color={colors.textMuted} /> : null}
                    <Text style={[styles.rowName, { color: colors.text }]}>{item.name}</Text>
                  </View>
                  <Text style={[styles.rowAmount, { color: colors.text }]}>
                    {formatMoney(item.total, currency)}
                  </Text>
                </View>
                <View style={styles.rowMeta}>
                  <Text style={[styles.rowPercent, { color: colors.textTertiary }]}>
                    {Math.round(item.percent)}% · {item.count} {item.count === 1 ? 'txn' : 'txns'}
                  </Text>
                  {onSelect ? (
                    <Text style={[styles.rowHint, { color: colors.primary }]}>View →</Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.total, { color: colors.textMuted }]}>
            Total: {formatMoney(total, currency)}
          </Text>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  title: {
    ...typeScale.label,
  },
  empty: {
    ...typeScale.body,
  },
  bar: {
    flexDirection: 'row',
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
  },
  list: {
    gap: spacing.sm,
  },
  item: {
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowName: {
    ...typeScale.bodyStrong,
  },
  rowAmount: {
    ...typeScale.bodyStrong,
  },
  rowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  rowPercent: {
    ...typeScale.caption,
  },
  rowHint: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  total: {
    ...typeScale.caption,
  },
});
