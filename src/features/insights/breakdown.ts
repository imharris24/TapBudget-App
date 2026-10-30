import type { Category } from '@/db/repositories/categories';
import type { Transaction } from '@/db/repositories/transactions';

export interface CategoryBreakdownItem {
  categoryId: string | null;
  name: string;
  icon: string | null;
  color: string | null;
  total: number;
  count: number;
  percent: number;
}

export interface CategoryTotalRow {
  categoryId: string | null;
  total: number;
  count: number;
}

export function computeCategoryBreakdown(
  rows: CategoryTotalRow[],
  categories: Category[],
): CategoryBreakdownItem[] {
  const grandTotal = rows.reduce((sum, row) => sum + row.total, 0);
  return rows
    .map((row) => {
      const category = row.categoryId
        ? categories.find((entry) => entry.id === row.categoryId) ?? null
        : null;
      return {
        categoryId: row.categoryId,
        name: category?.name ?? 'Uncategorized',
        icon: category?.icon ?? null,
        color: category?.color ?? null,
        total: row.total,
        count: row.count,
        percent: grandTotal > 0 ? (row.total / grandTotal) * 100 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}
