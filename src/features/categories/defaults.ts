import type { SeedCategory } from '@/db/repositories/categories';
import type { CategoryKind } from '@/lib/schemas';

export interface DefaultCategorySeed {
  id: string;
  name: string;
  icon: string;
  color: string;
  kind: CategoryKind;
}

const EXPENSE: DefaultCategorySeed[] = [
  { id: 'default-expense-food', name: 'Food', icon: 'Utensils', color: '#00B549', kind: 'expense' },
  { id: 'default-expense-transport', name: 'Transport', icon: 'Bus', color: '#06B6D4', kind: 'expense' },
  { id: 'default-expense-rent', name: 'Rent', icon: 'Home', color: '#A855F7', kind: 'expense' },
  { id: 'default-expense-utilities', name: 'Utilities', icon: 'Zap', color: '#D97706', kind: 'expense' },
  { id: 'default-expense-shopping', name: 'Shopping', icon: 'ShoppingBag', color: '#EF4444', kind: 'expense' },
  { id: 'default-expense-health', name: 'Health', icon: 'HeartPulse', color: '#FACC15', kind: 'expense' },
  { id: 'default-expense-entertainment', name: 'Entertainment', icon: 'Gamepad2', color: '#A855F7', kind: 'expense' },
  { id: 'default-expense-education', name: 'Education', icon: 'GraduationCap', color: '#06B6D4', kind: 'expense' },
  { id: 'default-expense-travel', name: 'Travel', icon: 'Plane', color: '#00B549', kind: 'expense' },
  { id: 'default-expense-other', name: 'Other', icon: 'MoreHorizontal', color: '#64748B', kind: 'expense' },
];

const INCOME: DefaultCategorySeed[] = [
  { id: 'default-income-salary', name: 'Salary', icon: 'Banknote', color: '#00B549', kind: 'income' },
  { id: 'default-income-business', name: 'Business', icon: 'Briefcase', color: '#06B6D4', kind: 'income' },
  { id: 'default-income-investment', name: 'Investment', icon: 'TrendingUp', color: '#A855F7', kind: 'income' },
  { id: 'default-income-gift', name: 'Gift', icon: 'Gift', color: '#EF4444', kind: 'income' },
  { id: 'default-income-other', name: 'Other', icon: 'MoreHorizontal', color: '#64748B', kind: 'income' },
];

const LOCALE_NAMES: Record<string, Partial<Record<string, string>>> = {
  en: {},
  'en-IN': { 'default-expense-food': 'Food', 'default-expense-transport': 'Transport', 'default-expense-rent': 'Rent', 'default-expense-utilities': 'Utilities' },
  'en-US': {},
};

export function defaultCategories(locale = 'en'): SeedCategory[] {
  const names = LOCALE_NAMES[locale] ?? {};
  const toSeed = (list: DefaultCategorySeed[], startOrder: number): SeedCategory[] =>
    list.map((item, index) => ({
      id: item.id,
      name: names[item.id] ?? item.name,
      icon: item.icon,
      color: item.color,
      kind: item.kind,
      sortOrder: startOrder + index,
    }));

  return [...toSeed(EXPENSE, 0), ...toSeed(INCOME, 100)];
}
