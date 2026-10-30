import type { RecurringFrequency } from '@/lib/schemas';

export const RECURRING_FREQUENCY_META: Record<RecurringFrequency, { label: string; short: string }> = {
  daily: { label: 'Daily', short: 'Day' },
  weekly: { label: 'Weekly', short: 'Week' },
  monthly: { label: 'Monthly', short: 'Month' },
  yearly: { label: 'Yearly', short: 'Year' },
  custom: { label: 'Custom', short: 'Custom' },
};

export const RECURRING_FREQUENCY_OPTIONS = (
  Object.keys(RECURRING_FREQUENCY_META) as RecurringFrequency[]
).map((value) => ({ value, label: RECURRING_FREQUENCY_META[value].label }));

export const DAY_OF_WEEK_OPTIONS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export const DAY_OF_MONTH_OPTIONS = Array.from({ length: 31 }, (_, index) => ({
  value: index + 1,
  label: String(index + 1),
}));

export function formatNextRunLabel(ms: number | null): string {
  if (ms === null) {
    return 'Not scheduled';
  }
  return new Date(ms).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function frequencyDescription(
  frequency: RecurringFrequency,
  interval: number,
  dayOfWeek: number | null,
  dayOfMonth: number | null,
): string {
  const base = RECURRING_FREQUENCY_META[frequency].short;
  const count = interval > 1 ? `Every ${interval} ${base.toLowerCase()}s` : `Every ${base.toLowerCase()}`;
  if (frequency === 'weekly' && dayOfWeek !== null) {
    return `${count} on ${DAY_OF_WEEK_OPTIONS[dayOfWeek]?.label ?? 'day'}`;
  }
  if (frequency === 'monthly' && dayOfMonth !== null) {
    return `${count} on day ${dayOfMonth}`;
  }
  return count;
}
