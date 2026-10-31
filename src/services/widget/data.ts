import type { Transaction } from '@/db/repositories/transactions';
import type { WalletBalance } from '@/db/repositories/wallets';
import { nowMs } from '@/lib/date';

export interface WidgetTransaction {
  id: string;
  amount: number;
  kind: 'income' | 'expense' | 'transfer';
  note: string | null;
  happenedAt: number;
}

export interface WidgetPayload {
  balance: number;
  currency: string;
  updatedAt: number;
  recent: WidgetTransaction[];
}

export const WIDGET_PAYLOAD_KEY = 'widget-payload';
export const WIDGET_RECENT_LIMIT = 5;

export function buildWidgetPayload(
  wallets: WalletBalance[],
  transactions: Transaction[],
  currency: string,
): WidgetPayload {
  const balance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);
  return {
    balance,
    currency,
    updatedAt: nowMs(),
    recent: transactions.slice(0, WIDGET_RECENT_LIMIT).map((transaction) => ({
      id: transaction.id,
      amount: transaction.amount,
      kind: transaction.kind,
      note: transaction.note,
      happenedAt: transaction.happenedAt,
    })),
  };
}
