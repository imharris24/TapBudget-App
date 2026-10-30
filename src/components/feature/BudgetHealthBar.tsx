import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ui';
import type { BudgetHealth } from '@/db/repositories/budgets';
import { BUDGET_STATUS_META } from '@/features/budgets';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export interface BudgetHealthBarProps {
  health: BudgetHealth;
  currency?: string;
  compact?: boolean;
}

export function BudgetHealthBar({
  health,
  currency = 'USD',
  compact = false,
}: BudgetHealthBarProps) {
  const { colors } = useTheme();
  const meta = BUDGET_STATUS_META[health.status];
  const statusColor = colors[meta.colorKey];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: colors.textMuted }]}>
          {formatMoney(health.spent, currency)} / {formatMoney(health.limit, currency)}
        </Text>
        <Text style={[styles.percent, { color: statusColor }]}>{Math.round(health.percent)}%</Text>
      </View>
      <ProgressBar progress={health.percent} color={statusColor} height={compact ? 6 : 8} />
      {!compact ? (
        <View style={styles.footer}>
          <Text style={[styles.status, { color: statusColor }]}>{meta.label}</Text>
          <Text style={[styles.remaining, { color: colors.textTertiary }]}>
            {health.spent > health.limit
              ? `${formatMoney(health.spent - health.limit, currency)} over`
              : `${formatMoney(health.limit - health.spent, currency)} left`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...typeScale.caption,
  },
  percent: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  remaining: {
    ...typeScale.caption,
  },
});
