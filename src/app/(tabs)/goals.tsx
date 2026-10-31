import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { GoalContributeSheet } from '@/components/feature/GoalContributeSheet';
import { GoalFormSheet } from '@/components/feature/GoalFormSheet';
import { GoalProgressRing } from '@/components/feature/GoalProgressRing';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import type { Goal, GoalProgress } from '@/db/repositories/goals';
import { milestoneFor } from '@/features/goals';
import {
  useContributeToGoal,
  useCreateGoal,
  useDeleteGoal,
  useGoals,
  useGoalProgress,
  useUpdateGoal,
  useWithdrawFromGoal,
} from '@/hooks/useGoals';
import { useFreeLimit, usePremiumUpsell } from '@/hooks/usePremium';
import { useWallets } from '@/hooks/useWallets';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export default function GoalsScreen() {
  const { colors } = useTheme();
  const { data: goals = [], isLoading } = useGoals();
  const { data: wallets = [] } = useWallets(false);

  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();
  const contribute = useContributeToGoal();
  const withdraw = useWithdrawFromGoal();

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Goal | undefined>(undefined);
  const [contributing, setContributing] = useState<{
    goal: Goal;
    mode: 'contribute' | 'withdraw';
  } | null>(null);
  const limit = useFreeLimit('goals', goals.length);
  const upsell = usePremiumUpsell();

  const currency = wallets[0]?.currency ?? 'USD';

  function openCreate() {
    if (!limit.allowed) {
      upsell.show('goals');
      return;
    }
    setEditing(undefined);
    setFormVisible(true);
  }

  function progressFor(goal: Goal): GoalProgress {
    const percent = goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;
    return {
      goal,
      percent,
      remaining: Math.max(0, goal.targetAmount - goal.savedAmount),
      isAchieved: goal.savedAmount >= goal.targetAmount,
    };
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Goals</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Save toward what matters.
        </Text>
      </View>

      {goals.length === 0 ? (
        <View style={styles.empty}>
          <FeatureIcon name="Target" size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {isLoading ? 'Loading goals…' : 'No goals yet. Create one to start saving.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {goals.map((goal) => {
            const progress = progressFor(goal);
            const milestone = milestoneFor(progress.percent);
            const achieved = progress.isAchieved;
            return (
              <Card key={goal.id} onPress={() => setEditing(goal)} style={styles.row}>
                <View style={styles.rowHeader}>
                  <GoalProgressRing progress={progress.percent} size={92} strokeWidth={9}>
                    <Text style={[styles.ringPercent, { color: colors.primary }]}>
                      {Math.round(progress.percent)}%
                    </Text>
                  </GoalProgressRing>
                  <View style={styles.rowBody}>
                    <View style={styles.rowTitle}>
                      <FeatureIcon
                        name={goal.icon ?? 'Target'}
                        size={18}
                        color={goal.color ?? colors.primary}
                      />
                      <Text style={[styles.rowName, { color: colors.text }]}>{goal.name}</Text>
                    </View>
                    <Text style={[styles.rowSaved, { color: colors.textMuted }]}>
                      {formatMoney(goal.savedAmount, currency)} of{' '}
                      {formatMoney(goal.targetAmount, currency)}
                    </Text>
                    {progress.remaining > 0 ? (
                      <Text style={[styles.rowRemaining, { color: colors.textTertiary }]}>
                        {formatMoney(progress.remaining, currency)} to go
                      </Text>
                    ) : null}
                    {milestone.reached ? (
                      <Text
                        style={[
                          styles.milestone,
                          { color: achieved ? colors.success : colors.info },
                        ]}
                      >
                        {milestone.message}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <View style={styles.actions}>
                  <Button
                    variant="secondary"
                    size="sm"
                    onPress={() => setContributing({ goal, mode: 'contribute' })}
                  >
                    Add
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={goal.savedAmount <= 0}
                    onPress={() => setContributing({ goal, mode: 'withdraw' })}
                  >
                    Withdraw
                  </Button>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${goal.name}`}
                    onPress={() => deleteGoal.mutate(goal.id)}
                    style={styles.deleteButton}
                  >
                    <FeatureIcon name="Trash2" size={18} color={colors.textTertiary} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <Button
        variant="primary"
        fullWidth
        onPress={openCreate}
        disabled={createGoal.isPending || updateGoal.isPending}
      >
        New goal
      </Button>

      <GoalFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        goal={editing}
        wallets={wallets}
        onSubmit={(input) =>
          editing
            ? updateGoal.mutateAsync({ id: editing.id, ...input })
            : createGoal.mutateAsync(input)
        }
        submitLabel={editing ? 'Save changes' : 'Create goal'}
      />

      <GoalContributeSheet
        visible={contributing !== null}
        onClose={() => setContributing(null)}
        mode={contributing?.mode ?? 'contribute'}
        currency={currency}
        onSubmit={(amount) => {
          if (!contributing) {
            return Promise.resolve();
          }
          return contributing.mode === 'contribute'
            ? contribute.mutateAsync({ id: contributing.goal.id, amount })
            : withdraw.mutateAsync({ id: contributing.goal.id, amount });
        }}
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
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typeScale.body,
    textAlign: 'center',
  },
  list: {
    gap: spacing.md,
  },
  row: {
    gap: spacing.md,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowBody: {
    flex: 1,
    gap: spacing.xs,
  },
  rowTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowName: {
    ...typeScale.bodyStrong,
  },
  rowSaved: {
    ...typeScale.caption,
  },
  rowRemaining: {
    ...typeScale.caption,
  },
  milestone: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  ringPercent: {
    ...typeScale.title3,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  deleteButton: {
    padding: spacing.xs,
  },
});
