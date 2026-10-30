import { setupRepos } from '../../test-utils/helpers';

function ms(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d).getTime();
}

describe('recurring repository', () => {
  it('creates a rule and computes next run from start', async () => {
    const { wallets, recurring } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const rule = await recurring.create({
      walletId: wallet.id,
      amount: 1000,
      kind: 'expense',
      frequency: 'monthly',
      startOn: ms(2026, 1, 15),
    });
    expect(rule.nextRunAt).toBe(ms(2026, 2, 15));
  });

  it('returns due jobs and advances next run', async () => {
    const { wallets, recurring } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const rule = await recurring.create({
      walletId: wallet.id,
      amount: 1000,
      kind: 'expense',
      frequency: 'daily',
      startOn: ms(2026, 1, 1),
    });

    const due = await recurring.dueJobs(ms(2026, 1, 5));
    expect(due.length).toBe(1);
    expect(due[0]?.id).toBe(rule.id);

    await recurring.advanceNextRun(rule.id, ms(2026, 1, 5));
    const advanced = await recurring.get(rule.id);
    expect(advanced?.nextRunAt).toBeGreaterThan(ms(2026, 1, 5));
    expect(await recurring.dueJobs(ms(2026, 1, 5))).toHaveLength(0);
  });

  it('excludes inactive rules from due jobs', async () => {
    const { wallets, recurring } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const rule = await recurring.create({
      walletId: wallet.id,
      amount: 1000,
      kind: 'expense',
      frequency: 'daily',
      startOn: ms(2026, 1, 1),
    });
    await recurring.update({ id: rule.id, isActive: false });
    expect(await recurring.dueJobs(ms(2026, 1, 5))).toHaveLength(0);
  });

  it('soft deletes a rule', async () => {
    const { wallets, recurring } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const rule = await recurring.create({
      walletId: wallet.id,
      amount: 1000,
      kind: 'expense',
      frequency: 'monthly',
      startOn: ms(2026, 1, 1),
    });
    await recurring.softDelete(rule.id);
    expect(await recurring.get(rule.id)).toBeNull();
  });
});
