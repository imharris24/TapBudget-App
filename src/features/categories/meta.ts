import type { CategoryKind } from '@/lib/schemas';

export const CATEGORY_KIND_META: Record<CategoryKind, { label: string; icon: string }> = {
  expense: { label: 'Expense', icon: 'TrendingDown' },
  income: { label: 'Income', icon: 'TrendingUp' },
};

export const CATEGORY_KIND_OPTIONS = (
  Object.keys(CATEGORY_KIND_META) as CategoryKind[]
).map((value) => ({ value, label: CATEGORY_KIND_META[value].label }));

export const CATEGORY_ICON_PRESETS = [
  'Utensils',
  'Bus',
  'Home',
  'Zap',
  'ShoppingBag',
  'HeartPulse',
  'Gamepad2',
  'GraduationCap',
  'Plane',
  'Banknote',
  'Briefcase',
  'TrendingUp',
  'Gift',
  'MoreHorizontal',
] as const;
