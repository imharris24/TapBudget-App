import type { TxKind } from '@/lib/schemas';

export const TX_KIND_META: Record<TxKind, { label: string; icon: string }> = {
  expense: { label: 'Expense', icon: 'ArrowDownLeft' },
  income: { label: 'Income', icon: 'ArrowUpRight' },
  transfer: { label: 'Transfer', icon: 'ArrowRightLeft' },
};

export const TX_KIND_OPTIONS = (
  Object.keys(TX_KIND_META) as TxKind[]
).map((value) => ({ value, label: TX_KIND_META[value].label }));

export const TX_QUICK_KIND_OPTIONS = (
  ['expense', 'income'] as TxKind[]
).map((value) => ({ value, label: TX_KIND_META[value].label }));
