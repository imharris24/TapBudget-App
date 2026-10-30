import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Sheet } from '@/components/ui';
import type { Category } from '@/db/repositories/categories';
import { CATEGORY_KIND_META } from '@/features/categories/meta';
import {
  useCreateCategory,
  useDeleteCategory,
  useReorderCategories,
  useUpdateCategory,
  useCategories,
} from '@/hooks/useCategories';
import type { CategoryKind } from '@/lib/schemas';
import { radius, spacing, typeScale, useTheme } from '@/theme';
import { CategoryFormSheet } from './CategoryFormSheet';
import { FeatureIcon } from './FeatureIcon';

export interface CategoryManagerSheetProps {
  visible: boolean;
  onClose: () => void;
}

function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) {
    return items;
  }
  const current = items[index];
  const targetValue = items[target];
  if (current === undefined || targetValue === undefined) {
    return items;
  }
  const copy = [...items];
  copy[index] = targetValue;
  copy[target] = current;
  return copy;
}

export function CategoryManagerSheet({ visible, onClose }: CategoryManagerSheetProps) {
  const { colors } = useTheme();
  const { data: categories = [] } = useCategories();

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const reorderCategories = useReorderCategories();

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Category | undefined>(undefined);

  const kinds: CategoryKind[] = ['expense', 'income'];

  function byKind(kind: CategoryKind) {
    return categories.filter((category) => category.kind === kind);
  }

  function handleMove(kind: CategoryKind, index: number, direction: -1 | 1) {
    const expense = byKind('expense');
    const income = byKind('income');
    const source = kind === 'expense' ? expense : income;
    const next = move(source, index, direction);
    const expenseIds = kind === 'expense' ? next.map((c) => c.id) : expense.map((c) => c.id);
    const incomeIds = kind === 'income' ? next.map((c) => c.id) : income.map((c) => c.id);
    reorderCategories.mutate([...expenseIds, ...incomeIds]);
  }

  function openCreate() {
    setEditing(undefined);
    setFormVisible(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setFormVisible(true);
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="Categories">
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {kinds.map((kind) => {
          const list = byKind(kind);
          return (
            <View key={kind} style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
                {CATEGORY_KIND_META[kind].label}
              </Text>
              {list.length === 0 ? (
                <Text style={[styles.empty, { color: colors.textTertiary }]}>None yet</Text>
              ) : (
                list.map((category, index) => (
                  <View key={category.id} style={styles.row}>
                    <View
                      style={[
                        styles.rowIcon,
                        { backgroundColor: category.color ?? colors.primarySubtle },
                      ]}
                    >
                      <FeatureIcon name={category.icon ?? 'Tag'} size={16} color={colors.textOnPrimary} />
                    </View>
                    <Text style={[styles.rowName, { color: colors.text }]}>{category.name}</Text>
                    <View style={styles.rowActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Move ${category.name} up`}
                        disabled={index === 0}
                        onPress={() => handleMove(kind, index, -1)}
                        style={styles.iconButton}
                      >
                        <FeatureIcon name="ChevronUp" size={16} color={colors.textMuted} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Move ${category.name} down`}
                        disabled={index === list.length - 1}
                        onPress={() => handleMove(kind, index, 1)}
                        style={styles.iconButton}
                      >
                        <FeatureIcon name="ChevronDown" size={16} color={colors.textMuted} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${category.name}`}
                        onPress={() => openEdit(category)}
                        style={styles.iconButton}
                      >
                        <FeatureIcon name="Pencil" size={16} color={colors.textMuted} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${category.name}`}
                        onPress={() => deleteCategory.mutate(category.id)}
                        style={styles.iconButton}
                      >
                        <FeatureIcon name="Trash2" size={16} color={colors.danger} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>
          );
        })}
      </ScrollView>

      <Button variant="primary" fullWidth onPress={openCreate}>
        Add category
      </Button>

      <CategoryFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        category={editing}
        onSubmit={(input) =>
          editing
            ? updateCategory.mutateAsync({ id: editing.id, ...input })
            : createCategory.mutateAsync(input)
        }
        submitLabel={editing ? 'Save changes' : 'Create category'}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 360,
  },
  content: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typeScale.label,
  },
  empty: {
    ...typeScale.caption,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowName: {
    ...typeScale.body,
    flex: 1,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  iconButton: {
    padding: spacing.xs,
  },
});
