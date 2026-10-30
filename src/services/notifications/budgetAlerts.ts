import {
  AndroidImportance,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { settingsRepository } from '@/db/repositories';
import type { BudgetHealth } from '@/db/repositories/budgets';
import type { Category } from '@/db/repositories/categories';
import { formatMoney } from '@/lib/money';

const CHANNEL_ID = 'budget-alerts';
const ALERT_KEYS_SETTING = 'budget-alert-keys';

export interface BudgetAlertPayload {
  budgetId: string;
  categoryName: string;
  percent: number;
  status: BudgetHealth['status'];
  currency: string;
  spent: number;
  limit: number;
}

export function alertKeyFor(health: BudgetHealth): string | null {
  if (health.status === 'on-track') {
    return null;
  }
  return `${health.budget.id}:${health.status}`;
}

export async function ensureBudgetChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Budget alerts',
      importance: AndroidImportance.HIGH,
    });
  }
}

export async function scheduleBudgetAlert(payload: BudgetAlertPayload): Promise<void> {
  const body =
    payload.status === 'over-budget'
      ? `${payload.categoryName} is over budget by ${formatMoney(payload.spent - payload.limit, payload.currency)}`
      : `${payload.categoryName} is at ${Math.round(payload.percent)}% of its budget`;
  await scheduleNotificationAsync({
    content: { title: 'Budget alert', body, data: { budgetId: payload.budgetId } },
    trigger: null,
  });
}

export async function scheduleBudgetAlerts(
  healthList: BudgetHealth[],
  categories: Category[],
  currency: string,
): Promise<number> {
  const already = (await settingsRepository.getJson<string[]>(ALERT_KEYS_SETTING)) ?? [];
  const notified = new Set(already);
  let scheduled = 0;
  for (const health of healthList) {
    const key = alertKeyFor(health);
    if (!key || notified.has(key)) {
      continue;
    }
    const category = categories.find((c) => c.id === health.budget.categoryId);
    await scheduleBudgetAlert({
      budgetId: health.budget.id,
      categoryName: category?.name ?? 'A category',
      percent: health.percent,
      status: health.status,
      currency,
      spent: health.spent,
      limit: health.limit,
    });
    notified.add(key);
    scheduled += 1;
  }
  await settingsRepository.setJson(ALERT_KEYS_SETTING, Array.from(notified));
  return scheduled;
}
