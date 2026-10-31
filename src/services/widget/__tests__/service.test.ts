import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';
import { readWidgetData, refreshWidgetData } from '../service';

let repos: TestRepos;

beforeEach(async () => {
  repos = await installRealRepos();
});

describe('widget service', () => {
  it('persists a widget payload snapshot from the repositories', async () => {
    const wallet = await repos.wallets.create({
      name: 'Cash',
      type: 'cash',
      currency: 'USD',
      openingBalance: 20000,
    });
    const category = await repos.categories.create({
      name: 'Food',
      kind: 'expense',
      icon: 'Utensils',
      color: '#00B549',
    });
    await repos.transactions.create({
      walletId: wallet.id,
      categoryId: category.id,
      amount: 2500,
      kind: 'expense',
      happenedAt: Date.now(),
      currency: 'USD',
    });

    const payload = await refreshWidgetData();

    expect(payload.balance).toBe(17500);
    expect(payload.currency).toBe('USD');
    expect(payload.recent).toHaveLength(1);

    const cached = await readWidgetData();
    expect(cached?.balance).toBe(17500);
    expect(cached?.recent).toHaveLength(1);
  });

  it('returns null when no payload has been cached yet', async () => {
    await expect(readWidgetData()).resolves.toBeNull();
  });
});
