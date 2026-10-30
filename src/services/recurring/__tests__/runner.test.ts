import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';
import { runRecurringCatchUp } from '@/services/recurring/runner';

let repos: TestRepos;
let walletId: string;
let categoryId: string;

beforeEach(async () => {
  repos = await installRealRepos();
  const wallet = await repos.wallets.create({
    name: 'Cash',
    type: 'cash',
    currency: 'USD',
    openingBalance: 0,
  });
  walletId = wallet.id;
  const category = await repos.categories.create({
    name: 'Rent',
    kind: 'expense',
    icon: 'Home',
    color: '#00B549',
  });
  categoryId = category.id;
});

describe('runRecurringCatchUp', () => {
  it('logs a due occurrence and advances the next run', async () => {
    const now = Date.now();
    const rule = await repos.recurring.create({
      walletId,
      categoryId,
      amount: 120000,
      kind: 'expense',
      frequency: 'monthly',
      startOn: now - 40 * 24 * 60 * 60 * 1000,
      reminderDays: 0,
    });

    const result = await runRecurringCatchUp(now);
    expect(result.created).toBe(1);

    const transactions = await repos.transactions.list();
    expect(transactions.filter((tx) => tx.recurringId === rule.id)).toHaveLength(1);
    const logged = transactions.find((tx) => tx.recurringId === rule.id);
    expect(logged?.amount).toBe(120000);

    const advanced = await repos.recurring.get(rule.id);
    expect(advanced?.nextRunAt).not.toBeNull();
    expect(advanced?.nextRunAt ?? 0).toBeGreaterThan(now);
  });

  it('deactivates a rule whose occurrence falls after its end date', async () => {
    const now = Date.now();
    const rule = await repos.recurring.create({
      walletId,
      categoryId,
      amount: 5000,
      kind: 'expense',
      frequency: 'daily',
      startOn: now - 2 * 24 * 60 * 60 * 1000,
      endOn: now - 2 * 24 * 60 * 60 * 1000,
      reminderDays: 0,
    });

    const result = await runRecurringCatchUp(now);
    expect(result.deactivated).toBe(1);
    const updated = await repos.recurring.get(rule.id);
    expect(updated?.isActive).toBe(false);
  });

  it('does not log occurrences for inactive rules', async () => {
    const now = Date.now();
    const rule = await repos.recurring.create({
      walletId,
      categoryId,
      amount: 5000,
      kind: 'expense',
      frequency: 'daily',
      startOn: now - 24 * 60 * 60 * 1000,
      reminderDays: 0,
    });
    await repos.recurring.update({ id: rule.id, isActive: false });

    const result = await runRecurringCatchUp(now);
    expect(result.created).toBe(0);
  });
});
