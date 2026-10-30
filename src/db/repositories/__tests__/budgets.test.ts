import { setupRepos } from '../../test-utils/helpers';
import { healthStatus } from '../budgets';

function ms(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d, 12).getTime();
}

describe('budgets repository', () => {
  it('creates and lists active budgets by period', async () => {
    const { wallets, categories, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });

    await budgets.create({
      categoryId: cat.id,
      walletId: wallet.id,
      period: 'monthly',
      amount: 50000,
    });
    await budgets.create({ categoryId: cat.id, period: 'weekly', amount: 10000 });

    const monthly = await budgets.listActive('monthly');
    expect(monthly.length).toBe(1);
    expect((await budgets.listActive()).length).toBe(2);
  });

  it('computes health from spent transactions', async () => {
    const { wallets, categories, transactions, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    const budget = await budgets.create({ categoryId: cat.id, period: 'monthly', amount: 10000 });

    const anchor = ms(2026, 10, 15);
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 4000,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 3),
    });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 4000,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 10),
    });

    const health = await budgets.health(budget.id, anchor);
    expect(health?.spent).toBe(8000);
    expect(health?.percent).toBe(80);
    expect(health?.status).toBe('near-limit');
  });

  it('marks over-budget at or above 100%', async () => {
    const { wallets, categories, transactions, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    const budget = await budgets.create({ categoryId: cat.id, period: 'monthly', amount: 5000 });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 5000,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 3),
    });

    const health = await budgets.health(budget.id, ms(2026, 10, 15));
    expect(health?.status).toBe('over-budget');
  });

  it('computes spentFor within range only', async () => {
    const { wallets, categories, transactions, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 100,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 3),
    });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 200,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 11, 3),
    });

    expect(await budgets.spentFor(cat.id, { start: ms(2026, 10, 1), end: ms(2026, 10, 31) })).toBe(
      100,
    );
  });

  it('derives health status thresholds', () => {
    expect(healthStatus(50)).toBe('on-track');
    expect(healthStatus(79.9)).toBe('on-track');
    expect(healthStatus(80)).toBe('near-limit');
    expect(healthStatus(99)).toBe('near-limit');
    expect(healthStatus(100)).toBe('over-budget');
    expect(healthStatus(120)).toBe('over-budget');
  });

  it('lists all active budgets with health', async () => {
    const { wallets, categories, transactions, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    await budgets.create({ categoryId: cat.id, period: 'monthly', amount: 10000 });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 2500,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 5),
    });

    const healthList = await budgets.listWithHealth(ms(2026, 10, 15));
    expect(healthList.length).toBe(1);
    expect(healthList[0]?.spent).toBe(2500);
    expect(healthList[0]?.status).toBe('on-track');
  });

  it('previews rollover carry into next period', async () => {
    const { wallets, categories, transactions, budgets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'W',
      type: 'bank',
      currency: 'USD',
      openingBalance: 0,
    });
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    const budget = await budgets.create({
      categoryId: cat.id,
      period: 'monthly',
      amount: 10000,
      rollover: true,
    });
    await transactions.create({
      walletId: wallet.id,
      categoryId: cat.id,
      amount: 4000,
      kind: 'expense',
      currency: 'USD',
      happenedAt: ms(2026, 10, 5),
    });

    const preview = await budgets.rolloverPreview(budget.id, ms(2026, 10, 15));
    expect(preview?.carry).toBe(6000);
    expect(preview?.nextAmount).toBe(16000);
    expect(preview?.nextRange.start).toBe(new Date(2026, 10, 1).getTime());
  });
});
