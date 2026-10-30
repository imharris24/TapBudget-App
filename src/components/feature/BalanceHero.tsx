import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export interface BalanceHeroProps {
  balance: number;
  income: number;
  expense: number;
  currency?: string;
}

export function BalanceHero({ balance, income, expense, currency = 'USD' }: BalanceHeroProps) {
  const { colors } = useTheme();

  return (
    <Card padded style={[styles.hero, { backgroundColor: colors.primarySubtle }]}>
      <Text style={[styles.label, { color: colors.textMuted }]}>Total balance</Text>
      <Text style={[styles.balance, { color: colors.text }]}>{formatMoney(balance, currency)}</Text>
      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Income</Text>
          <Text style={[styles.statValue, { color: colors.success }]}>
            {formatMoney(income, currency)}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.stat}>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Expense</Text>
          <Text style={[styles.statValue, { color: colors.danger }]}>
            {formatMoney(expense, currency)}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.xs,
  },
  label: {
    ...typeScale.label,
  },
  balance: {
    ...typeScale.display,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  statLabel: {
    ...typeScale.caption,
  },
  statValue: {
    ...typeScale.bodyStrong,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
  },
});
