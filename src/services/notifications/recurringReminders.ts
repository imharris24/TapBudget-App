import {
  AndroidImportance,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { recurringRepository, settingsRepository } from '@/db/repositories';
import { nowMs } from '@/lib/date';
import { isReminderDue } from '@/lib/recurring';
import { formatMoney } from '@/lib/money';

const CHANNEL_ID = 'recurring-reminders';
const REMINDER_KEYS_SETTING = 'recurring-reminder-keys';

export async function ensureRecurringChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Recurring reminders',
      importance: AndroidImportance.HIGH,
    });
  }
}

function reminderKey(id: string, nextRunAt: number): string {
  return `${id}:${nextRunAt}`;
}

export async function scheduleRecurringReminders(now = nowMs()): Promise<number> {
  const rules = await recurringRepository.list();
  const already = (await settingsRepository.getJson<string[]>(REMINDER_KEYS_SETTING)) ?? [];
  const reminded = new Set(already);
  let scheduled = 0;

  for (const rule of rules) {
    if (!rule.isActive || rule.reminderDays <= 0 || rule.nextRunAt === null) {
      continue;
    }
    if (!isReminderDue(rule.nextRunAt, rule.reminderDays, now)) {
      continue;
    }
    const key = reminderKey(rule.id, rule.nextRunAt);
    if (reminded.has(key)) {
      continue;
    }
    const amount = rule.kind === 'income' ? `+${formatMoney(rule.amount)}` : `-${formatMoney(rule.amount)}`;
    const due = new Date(rule.nextRunAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    await scheduleNotificationAsync({
      content: {
        title: 'Upcoming recurring transaction',
        body: `${amount} is due on ${due}`,
        data: { recurringId: rule.id },
      },
      trigger: null,
    });
    reminded.add(key);
    scheduled += 1;
  }

  await settingsRepository.setJson(REMINDER_KEYS_SETTING, Array.from(reminded));
  return scheduled;
}
