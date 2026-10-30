import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from '@/lib/date';
import type { TransactionFilter, TxKind } from '@/lib/schemas';

export type PeriodFilter = 'all' | 'today' | 'week' | 'month';

export interface TransactionFilters {
  kind: 'all' | TxKind;
  categoryId: string | null;
  walletId: string | null;
  period: PeriodFilter;
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilters = {
  kind: 'all',
  categoryId: null,
  walletId: null,
  period: 'all',
};

export function buildTransactionFilter(filters: TransactionFilters): TransactionFilter {
  const now = Date.now();
  const filter: TransactionFilter = {};
  if (filters.kind !== 'all') {
    filter.kind = filters.kind;
  }
  if (filters.categoryId) {
    filter.categoryId = filters.categoryId;
  }
  if (filters.walletId) {
    filter.walletId = filters.walletId;
  }
  if (filters.period === 'today') {
    filter.start = startOfDay(now);
    filter.end = endOfDay(now);
  } else if (filters.period === 'week') {
    filter.start = startOfWeek(now);
    filter.end = endOfWeek(now);
  } else if (filters.period === 'month') {
    filter.start = startOfMonth(now);
    filter.end = endOfMonth(now);
  }
  return filter;
}
