import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { BudgetFormSheet } from '@/components/feature/BudgetFormSheet';
import { BudgetHealthBar } from '@/components/feature/BudgetHealthBar';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import type { Budget, BudgetHealth } from '@/db/repositories/budgets';
import { BUDGET_PERIOD_META } from '@/features/budgets';
import { useBudgetAlerts } from '@/hooks/useBudgetAlerts';
import {
  useBudgetHealthList,
  useBudgets,
  useCreateBudget,
  useDeleteBudget,
  useUpdateBudget,
} from '@/hooks/useBudgets';
import { useCategories } from '@/hooks/useCategories';
import { useFreeLimit, usePremiumUpsell } from '@/hooks/usePremium';
import { useWallets } from '@/hooks/useWallets';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export default function BudgetsScreen() {
  const { colors } = useTheme();
  const { data: budgets = [], isLoading } = useBudgets();
  const { data: healthList = [] } = useBudgetHealthList();
  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();

  const createBudget = useCreateBudget();
  const updateBudget = useUpdateBudget();
  const deleteBudget = useDeleteBudget();

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Budget | undefined>(undefined);
  const limit = useFreeLimit('budgets', budgets.length);
  const upsell = usePremiumUpsell();

  const currency = wallets[0]?.currency ?? 'USD';
  useBudgetAlerts(healthList, categories, currency);

  function openCreate() {
    if (!limit.allowed) {
      upsell.show('budgets');
      return;
    }
    setEditing(undefined);
    setFormVisible(true);
  }

  function categoryName(id: string) {
    return categories.find((category) => category.id === id)?.name ?? 'Category';
  }

  function walletName(id: string | null) {
    if (!id) {
      return 'All wallets';
    }
    return wallets.find((wallet) => wallet.id === id)?.name ?? 'Wallet';
  }

  function healthFor(budget: Budget): BudgetHealth | null {
    return healthList.find((entry) => entry.budget.id === budget.id) ?? null;
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Budgets</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Set limits, track health, roll over.
        </Text>
      </View>

      {budgets.length === 0 ? (
        <View style={styles.empty}>
          <FeatureIcon name="PieChart" size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {isLoading
              ? 'Loading budgets…'
              : 'No budgets yet. Set one up to keep spending in check.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {budgets.map((budget) => {
            const health = healthFor(budget);
            return (
              <Card key={budget.id} onPress={() => setEditing(budget)} style={styles.row}>
                <View style={styles.rowHeader}>
                  <View style={styles.rowTitle}>
                    <Text style={[styles.rowName, { color: colors.text }]}>
                      {categoryName(budget.categoryId)}
                    </Text>
                    <Text style={[styles.rowMeta, { color: colors.textMuted }]}>
                      {BUDGET_PERIOD_META[budget.period]?.label ?? budget.period} ·{' '}
                      {walletName(budget.walletId)}
                    </Text>
                  </View>
                  <Text style={[styles.rowLimit, { color: colors.text }]}>
                    {formatMoney(budget.amount, currency)}
                  </Text>
                </View>
                {health ? <BudgetHealthBar health={health} currency={currency} /> : null}
                <View style={styles.rowFooter}>
                  {budget.rollover ? (
                    <Text style={[styles.rolloverTag, { color: colors.info }]}>Rollover on</Text>
                  ) : (
                    <Text style={[styles.rolloverTag, { color: colors.textTertiary }]}>
                      No rollover
                    </Text>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete budget for ${categoryName(budget.categoryId)}`}
                    testID={`delete-budget-${budget.id}`}
                    onPress={() => deleteBudget.mutate(budget.id)}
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
        disabled={createBudget.isPending || updateBudget.isPending}
      >
        Add budget
      </Button>

      <BudgetFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        budget={editing}
        wallets={wallets}
        categories={categories}
        onSubmit={(input) =>
          editing
            ? updateBudget.mutateAsync({ id: editing.id, ...input })
            : createBudget.mutateAsync(input)
        }
        submitLabel={editing ? 'Save changes' : 'Create budget'}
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
    gap: spacing.sm,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowTitle: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    ...typeScale.bodyStrong,
  },
  rowMeta: {
    ...typeScale.caption,
  },
  rowLimit: {
    ...typeScale.bodyStrong,
  },
  rowFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rolloverTag: {
    ...typeScale.caption,
  },
  deleteButton: {
    padding: spacing.xs,
  },
});
