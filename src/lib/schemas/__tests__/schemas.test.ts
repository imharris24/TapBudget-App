import {
  walletSchema,
  categorySchema,
  transactionSchema,
  budgetSchema,
  goalSchema,
  recurringSchema,
  receiptSchema,
} from '../index';

describe('schemas', () => {
  it('accepts valid wallet input', () => {
    const result = walletSchema.safeParse({
      name: 'Cash',
      type: 'cash',
      currency: 'USD',
      openingBalance: 10000,
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid wallet type', () => {
    const result = walletSchema.safeParse({ name: 'Cash', type: 'crypto' });
    expect(result.success).toBe(false);
  });

  it('accepts valid category input', () => {
    const result = categorySchema.safeParse({ name: 'Food', kind: 'expense' });
    expect(result.success).toBe(true);
  });

  it('requires amount > 0 for transactions', () => {
    expect(transactionSchema.safeParse({ walletId: 'w1', amount: 0, kind: 'expense', happenedAt: 1 }).success).toBe(false);
    expect(transactionSchema.safeParse({ walletId: 'w1', amount: -5, kind: 'expense', happenedAt: 1 }).success).toBe(false);
    expect(transactionSchema.safeParse({ walletId: 'w1', amount: 100, kind: 'expense', happenedAt: 1 }).success).toBe(true);
  });

  it('requires transferWalletId for transfers and rejects same-wallet', () => {
    const missing = transactionSchema.safeParse({ walletId: 'w1', amount: 100, kind: 'transfer', happenedAt: 1 });
    expect(missing.success).toBe(false);

    const same = transactionSchema.safeParse({
      walletId: 'w1',
      transferWalletId: 'w1',
      amount: 100,
      kind: 'transfer',
      happenedAt: 1,
    });
    expect(same.success).toBe(false);

    const ok = transactionSchema.safeParse({
      walletId: 'w1',
      transferWalletId: 'w2',
      amount: 100,
      kind: 'transfer',
      happenedAt: 1,
    });
    expect(ok.success).toBe(true);
  });

  it('accepts valid budget input', () => {
    const result = budgetSchema.safeParse({
      categoryId: 'c1',
      period: 'monthly',
      amount: 50000,
    });
    expect(result.success).toBe(true);
    expect(budgetSchema.safeParse({ categoryId: 'c1', period: 'weekly', amount: 0 }).success).toBe(false);
  });

  it('accepts valid goal input', () => {
    const result = goalSchema.safeParse({ name: 'Emergency', targetAmount: 100000 });
    expect(result.success).toBe(true);
  });

  it('accepts valid recurring input', () => {
    const result = recurringSchema.safeParse({
      walletId: 'w1',
      amount: 1000,
      kind: 'expense',
      frequency: 'monthly',
      startOn: 1000,
    });
    expect(result.success).toBe(true);
    expect(
      recurringSchema.safeParse({
        walletId: 'w1',
        amount: 1000,
        kind: 'expense',
        frequency: 'hourly',
        startOn: 1000,
      }).success,
    ).toBe(false);
  });

  it('accepts valid receipt input', () => {
    const result = receiptSchema.safeParse({ uri: 'file:///a.jpg' });
    expect(result.success).toBe(true);
  });
});
