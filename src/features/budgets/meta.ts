import type { BudgetHealthStatus } from '@/lib/budget';
import type { BudgetPeriod } from '@/lib/schemas';

export const BUDGET_PERIOD_META: Record<BudgetPeriod, { label: string; short: string }> = {
  weekly: { label: 'Weekly', short: 'Week' },
  monthly: { label: 'Monthly', short: 'Month' },
  custom: { label: 'Custom', short: 'Custom' },
};

export const BUDGET_PERIOD_OPTIONS = (Object.keys(BUDGET_PERIOD_META) as BudgetPeriod[]).map(
  (value) => ({ value, label: BUDGET_PERIOD_META[value].label }),
);

export const BUDGET_STATUS_META: Record<
  BudgetHealthStatus,
  { label: string; colorKey: 'success' | 'warning' | 'danger' }
> = {
  'on-track': { label: 'On track', colorKey: 'success' },
  'near-limit': { label: 'Near limit', colorKey: 'warning' },
  'over-budget': { label: 'Over budget', colorKey: 'danger' },
};
