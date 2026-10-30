import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import type { PeriodSummary } from '@/features/insights';
import { formatMoney } from '@/lib/money';
import { borderWidth, spacing, typeScale, useTheme } from '@/theme';

export interface SummaryCardsProps {
  summary: PeriodSummary;
  currency?: string;
}

type DeltaKind = 'income' | 'expense' | 'net';

function formatDelta(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(1)}%`;
}

function deltaColor(value: number, kind: DeltaKind, colors: ReturnType<typeof useTheme>['colors']) {
  if (value === 0) {
    return colors.textTertiary;
  }
  if (kind === 'expense') {
    return value > 0 ? colors.danger : colors.success;
  }
  return value > 0 ? colors.success : colors.danger;
}

function DeltaChip({
  value,
  kind,
}: {
  value: number;
  kind: DeltaKind;
}) {
  const { colors } = useTheme();
  const color = deltaColor(value, kind, colors);
  const arrow = value > 0 ? '▲' : value < 0 ? '▼' : '•';
  return (
    <View style={[styles.delta, { backgroundColor: colors.surfaceMuted }]}>
      <Text style={[styles.deltaText, { color }]}>
        {arrow} {formatDelta(value)}
      </Text>
    </View>
  );
}

function Column({
  label,
  value,
  delta,
  kind,
  currency,
}: {
  label: string;
  value: number;
  delta: number;
  kind: DeltaKind;
  currency: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.column}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>
        {formatMoney(value, currency)}
      </Text>
      <DeltaChip value={delta} kind={kind} />
    </View>
  );
}

export function SummaryCards({ summary, currency = 'USD' }: SummaryCardsProps) {
  const { colors } = useTheme();
  return (
    <Card padded style={styles.card}>
      <Column label="Income" value={summary.income} delta={summary.incomeDelta} kind="income" currency={currency} />
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      <Column label="Expense" value={summary.expense} delta={summary.expenseDelta} kind="expense" currency={currency} />
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      <Column label="Net" value={summary.net} delta={summary.netDelta} kind="net" currency={currency} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.md,
  },
  column: {
    flex: 1,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  label: {
    ...typeScale.caption,
  },
  value: {
    ...typeScale.bodyStrong,
  },
  delta: {
    borderRadius: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  deltaText: {
    ...typeScale.caption,
  },
  divider: {
    width: borderWidth.hairline,
  },
});
