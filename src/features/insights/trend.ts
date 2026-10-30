import { startOfDay, startOfWeek, type DateRange } from '@/lib/date';
import type { Transaction } from '@/db/repositories/transactions';

export interface TrendPoint {
  key: string;
  label: string;
  value: number;
  date: number;
}

export type TrendGranularity = 'daily' | 'weekly';

function dayLabel(ms: number): string {
  const d = new Date(ms);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${month}/${day}`;
}

export function computeTrend(
  transactions: Transaction[],
  range: DateRange,
  granularity: TrendGranularity,
): TrendPoint[] {
  const points = new Map<string, TrendPoint>();
  const expenses = transactions.filter((transaction) => transaction.kind === 'expense');

  for (const transaction of expenses) {
    const bucket =
      granularity === 'daily'
        ? startOfDay(transaction.happenedAt)
        : startOfWeek(transaction.happenedAt);
    const existing = points.get(String(bucket));
    if (existing) {
      existing.value += transaction.amount;
    } else {
      points.set(String(bucket), {
        key: String(bucket),
        label: dayLabel(bucket),
        value: transaction.amount,
        date: bucket,
      });
    }
  }

  return Array.from(points.values())
    .filter((point) => point.date >= range.start && point.date <= range.end)
    .sort((a, b) => a.date - b.date);
}
