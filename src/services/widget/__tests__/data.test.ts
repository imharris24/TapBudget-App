import type { Transaction } from '@/db/repositories/transactions';
import type { WalletBalance } from '@/db/repositories/wallets';
import { buildWidgetPayload } from '../data';

const wallets = [
  { id: 'w1', balance: 10000, currency: 'USD' },
  { id: 'w2', balance: 5000, currency: 'USD' },
] as WalletBalance[];

const tx = (id: string, amount: number): Transaction =>
  ({
    id,
    walletId: 'w1',
    categoryId: null,
    amount,
    kind: 'expense',
    transferWalletId: null,
    currency: 'USD',
    note: null,
    tags: [],
    happenedAt: 1000,
    recurringId: null,
    receiptId: null,
    status: 'confirmed',
    createdAt: 1000,
    updatedAt: 1000,
    deletedAt: null,
  }) as Transaction;

describe('buildWidgetPayload', () => {
  it('sums wallet balances into a single total', () => {
    const payload = buildWidgetPayload(wallets, [tx('t1', 250)], 'USD');
    expect(payload.balance).toBe(15000);
    expect(payload.currency).toBe('USD');
    expect(payload.recent).toHaveLength(1);
  });

  it('caps the recent transaction list at five entries', () => {
    const transactions = Array.from({ length: 8 }, (_, i) => tx(`t${i}`, i * 100));
    const payload = buildWidgetPayload(wallets, transactions, 'USD');
    expect(payload.recent).toHaveLength(5);
    expect(payload.recent[0]?.id).toBe('t0');
  });

  it('maps only the fields a widget needs', () => {
    const payload = buildWidgetPayload(wallets, [tx('t1', 250)], 'USD');
    expect(payload.recent[0]).toEqual({
      id: 't1',
      amount: 250,
      kind: 'expense',
      note: null,
      happenedAt: 1000,
    });
  });

  it('uses USD as the fallback currency', () => {
    const payload = buildWidgetPayload([], [], 'USD');
    expect(payload.balance).toBe(0);
    expect(payload.currency).toBe('USD');
    expect(payload.recent).toHaveLength(0);
  });
});
