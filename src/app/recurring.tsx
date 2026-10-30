import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { RecurringFormSheet } from '@/components/feature/RecurringFormSheet';
import { RecurringItem } from '@/components/feature/RecurringItem';
import type { RecurringTransaction } from '@/db/repositories/recurring';
import { useCategories } from '@/hooks/useCategories';
import {
  useCreateRecurring,
  useDeleteRecurring,
  useRecurring,
  useRecurringLifecycle,
  useSkipRecurring,
  useToggleRecurringActive,
  useUpdateRecurring,
} from '@/hooks/useRecurring';
import { useWallets } from '@/hooks/useWallets';
import { spacing, typeScale, useTheme } from '@/theme';

export default function RecurringScreen() {
  const { colors } = useTheme();
  useRecurringLifecycle();

  const { data: recurring = [], isLoading } = useRecurring();
  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();

  const createRecurring = useCreateRecurring();
  const updateRecurring = useUpdateRecurring();
  const deleteRecurring = useDeleteRecurring();
  const skipRecurring = useSkipRecurring();
  const toggleActive = useToggleRecurringActive();

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<RecurringTransaction | undefined>(undefined);

  const currency = wallets[0]?.currency ?? 'USD';
  const isBusy =
    createRecurring.isPending ||
    updateRecurring.isPending ||
    deleteRecurring.isPending ||
    skipRecurring.isPending ||
    toggleActive.isPending;

  function categoryFor(id: string | null) {
    return id ? categories.find((category) => category.id === id) ?? null : null;
  }

  function walletName(id: string) {
    return wallets.find((wallet) => wallet.id === id)?.name ?? 'Wallet';
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Recurring</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Bills and salaries log themselves.
        </Text>
      </View>

      {recurring.length === 0 ? (
        <View style={styles.empty}>
          <FeatureIcon name="Repeat" size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {isLoading ? 'Loading rules…' : 'No recurring rules yet. Add one to automate a bill or income.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {recurring.map((rule) => (
            <RecurringItem
              key={rule.id}
              recurring={rule}
              category={categoryFor(rule.categoryId)}
              walletName={walletName(rule.walletId)}
              currency={currency}
              isBusy={isBusy}
              onEdit={() => {
                setEditing(rule);
                setFormVisible(true);
              }}
              onDelete={() => deleteRecurring.mutate(rule.id)}
              onSkip={() => skipRecurring.mutate(rule.id)}
              onToggleActive={(isActive) => toggleActive.mutate({ id: rule.id, isActive })}
            />
          ))}
        </View>
      )}

      <Button
        variant="primary"
        fullWidth
        disabled={isBusy}
        onPress={() => {
          setEditing(undefined);
          setFormVisible(true);
        }}
      >
        Add rule
      </Button>

      <RecurringFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        recurring={editing}
        wallets={wallets}
        categories={categories}
        onSubmit={(input) =>
          editing
            ? updateRecurring.mutateAsync({ id: editing.id, ...input })
            : createRecurring.mutateAsync(input)
        }
        submitLabel={editing ? 'Save changes' : 'Create rule'}
      />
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
});
