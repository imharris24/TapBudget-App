import { addDays, addMonths, addYears } from './date';
import type { RecurringFrequency } from './schemas';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface NextRunRule {
  frequency: RecurringFrequency;
  interval: number;
  dayOfWeek?: number | null;
  dayOfMonth?: number | null;
}

export function computeReminderAt(nextRunAt: number, reminderDays: number): number {
  return nextRunAt - reminderDays * DAY_MS;
}

export function isReminderDue(nextRunAt: number, reminderDays: number, nowMs: number): boolean {
  if (reminderDays <= 0) {
    return false;
  }
  const remindAt = computeReminderAt(nextRunAt, reminderDays);
  return nowMs >= remindAt && nowMs < nextRunAt;
}

function setDayOfMonth(ms: number, day: number): number {
  const d = new Date(ms);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d.getTime();
}

function setDayOfWeek(ms: number, dayOfWeek: number): number {
  const d = new Date(ms);
  const current = d.getDay();
  const diff = (dayOfWeek - current + 7) % 7;
  d.setDate(d.getDate() + diff);
  return d.getTime();
}

export function computeNextRun(rule: NextRunRule, fromMs: number): number {
  const interval = rule.interval > 0 ? rule.interval : 1;
  switch (rule.frequency) {
    case 'daily':
      return addDays(fromMs, interval);
    case 'weekly':
      return addDays(fromMs, interval * 7);
    case 'monthly':
      if (rule.dayOfMonth) {
        return setDayOfMonth(addMonths(fromMs, interval), rule.dayOfMonth);
      }
      return addMonths(fromMs, interval);
    case 'yearly':
      return addYears(fromMs, interval);
    case 'custom':
      if (rule.dayOfMonth) {
        return setDayOfMonth(addMonths(fromMs, interval), rule.dayOfMonth);
      }
      if (rule.dayOfWeek !== undefined && rule.dayOfWeek !== null) {
        return setDayOfWeek(addDays(fromMs, interval * 7), rule.dayOfWeek);
      }
      return addDays(fromMs, interval * 7);
  }
}
