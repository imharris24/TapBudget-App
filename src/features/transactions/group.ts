import type { Transaction } from '@/db/repositories/transactions';
import { dateKey } from '@/lib/date';

export interface TransactionDayGroup {
  key: string;
  label: string;
  items: Transaction[];
}

export function formatDayLabel(ms: number): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(ms);
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const diffDays = Math.round((today - dayStart) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return 'Yesterday';
  }
  return day.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function groupByDay(transactions: Transaction[]): TransactionDayGroup[] {
  const groups = new Map<string, TransactionDayGroup>();
  for (const transaction of transactions) {
    const key = dateKey(transaction.happenedAt);
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(transaction);
    } else {
      groups.set(key, {
        key,
        label: formatDayLabel(transaction.happenedAt),
        items: [transaction],
      });
    }
  }
  return Array.from(groups.values());
}
