import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Switch } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import type { RecurringTransaction } from '@/db/repositories/recurring';
import { frequencyDescription, formatNextRunLabel } from '@/features/recurring';
import { formatMoney } from '@/lib/money';
import { radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';

export interface RecurringItemProps {
  recurring: RecurringTransaction;
  category?: Category | null;
  walletName: string;
  currency: string;
  onEdit: () => void;
  onDelete: () => void;
  onSkip: () => void;
  onToggleActive: (isActive: boolean) => void;
  isBusy?: boolean;
}

export function RecurringItem({
  recurring,
  category,
  walletName,
  currency,
  onEdit,
  onDelete,
  onSkip,
  onToggleActive,
  isBusy,
}: RecurringItemProps) {
  const { colors } = useTheme();
  const isIncome = recurring.kind === 'income';
  const amountColor = isIncome ? colors.success : colors.danger;
  const signedAmount = isIncome
    ? `+${formatMoney(recurring.amount, currency)}`
    : `-${formatMoney(recurring.amount, currency)}`;

  return (
    <Card padded style={styles.card}>
      <View style={styles.header}>
        <View
          style={[
            styles.icon,
            {
              backgroundColor: isIncome ? colors.primarySubtle : category?.color ?? colors.surfaceMuted,
            },
          ]}
        >
          <FeatureIcon
            name={isIncome ? 'ArrowUpRight' : category?.icon ?? 'ArrowDownLeft'}
            size={18}
            color={isIncome ? colors.success : colors.textOnPrimary}
          />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {category?.name ?? (isIncome ? 'Income' : 'Expense')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
            {frequencyDescription(
              recurring.frequency,
              recurring.interval,
              recurring.dayOfWeek,
              recurring.dayOfMonth,
            )}
            {' · '}
            {walletName}
          </Text>
        </View>
        <Text style={[styles.amount, { color: amountColor }]}>{signedAmount}</Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={[styles.meta, { color: colors.textTertiary }]}>
          Next: {formatNextRunLabel(recurring.nextRunAt)}
          {recurring.reminderDays > 0 ? ` · remind ${recurring.reminderDays}d before` : ''}
        </Text>
        {recurring.isActive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Skip ${category?.name ?? 'this occurrence'}`}
            testID={`skip-recurring-${recurring.id}`}
            disabled={isBusy}
            onPress={onSkip}
            style={styles.skipButton}
          >
            <FeatureIcon name="Forward" size={16} color={colors.primary} />
            <Text style={[styles.skipText, { color: colors.primary }]}>Skip</Text>
          </Pressable>
        ) : (
          <Text style={[styles.paused, { color: colors.warning }]}>Paused</Text>
        )}
      </View>

      <View style={styles.footer}>
        <Switch
          label="Active"
          value={recurring.isActive}
          onValueChange={onToggleActive}
          disabled={isBusy}
        />
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${category?.name ?? 'recurring rule'}`}
            testID={`edit-recurring-${recurring.id}`}
            disabled={isBusy}
            onPress={onEdit}
            style={styles.actionButton}
          >
            <FeatureIcon name="Pencil" size={18} color={colors.textMuted} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${category?.name ?? 'recurring rule'}`}
            testID={`delete-recurring-${recurring.id}`}
            disabled={isBusy}
            onPress={onDelete}
            style={styles.actionButton}
          >
            <FeatureIcon name="Trash2" size={18} color={colors.textTertiary} />
          </Pressable>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typeScale.bodyStrong,
  },
  subtitle: {
    ...typeScale.caption,
  },
  amount: {
    ...typeScale.bodyStrong,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  meta: {
    ...typeScale.caption,
    flex: 1,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },
  skipText: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  paused: {
    ...typeScale.caption,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    padding: spacing.xs,
  },
});
