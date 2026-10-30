import { setupRepos } from '../../test-utils/helpers';

describe('wallets repository', () => {
  it('creates and reads a wallet', async () => {
    const { wallets } = await setupRepos();
    const wallet = await wallets.create({
      name: 'Cash',
      type: 'cash',
      currency: 'USD',
      openingBalance: 10000,
    });
    expect(wallet.id).toBeTruthy();
    expect(wallet.name).toBe('Cash');
    expect(wallet.openingBalance).toBe(10000);

    const found = await wallets.get(wallet.id);
    expect(found?.name).toBe('Cash');
  });

  it('lists wallets excluding archived by default', async () => {
    const { wallets } = await setupRepos();
    const a = await wallets.create({ name: 'A', type: 'bank', currency: 'USD', openingBalance: 0 });
    const b = await wallets.create({ name: 'B', type: 'bank', currency: 'USD', openingBalance: 0 });
    await wallets.archive(b.id);

    const all = await wallets.list();
    expect(all.map((w) => w.id)).toEqual([a.id]);

    const withArchived = await wallets.list({ includeArchived: true });
    expect(withArchived.length).toBe(2);
  });

  it('updates a wallet', async () => {
    const { wallets } = await setupRepos();
    const wallet = await wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
    const updated = await wallets.update({ id: wallet.id, name: 'Wallet', openingBalance: 500 });
    expect(updated.name).toBe('Wallet');
    expect(updated.openingBalance).toBe(500);
  });

  it('soft deletes a wallet', async () => {
    const { wallets } = await setupRepos();
    const wallet = await wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
    await wallets.softDelete(wallet.id);
    expect(await wallets.get(wallet.id)).toBeNull();
    expect((await wallets.list()).map((w) => w.id)).not.toContain(wallet.id);
  });

  it('aggregates balances from transactions and transfers', async () => {
    const { wallets, transactions } = await setupRepos();
    const a = await wallets.create({ name: 'A', type: 'bank', currency: 'USD', openingBalance: 10000 });
    const b = await wallets.create({ name: 'B', type: 'bank', currency: 'USD', openingBalance: 0 });

    await transactions.create({ walletId: a.id, amount: 5000, kind: 'income', currency: 'USD', happenedAt: 1000 });
    await transactions.create({ walletId: a.id, amount: 2000, kind: 'expense', currency: 'USD', happenedAt: 1001 });
    await transactions.createTransfer({ fromWalletId: a.id, toWalletId: b.id, amount: 3000, happenedAt: 1002 });

    const balanceA = await wallets.balanceFor(a.id);
    const balanceB = await wallets.balanceFor(b.id);
    expect(balanceA).toBe(10000 + 5000 - 2000 - 3000);
    expect(balanceB).toBe(3000);
  });

  it('computes total balance across active wallets', async () => {
    const { wallets, transactions } = await setupRepos();
    const a = await wallets.create({ name: 'A', type: 'bank', currency: 'USD', openingBalance: 1000 });
    const b = await wallets.create({ name: 'B', type: 'bank', currency: 'USD', openingBalance: 2000 });
    await transactions.create({ walletId: a.id, amount: 500, kind: 'income', currency: 'USD', happenedAt: 1000 });

    expect(await wallets.totalBalance()).toBe(1000 + 2000 + 500);
  });

  it('counts only active wallets', async () => {
    const { wallets } = await setupRepos();
    await wallets.create({ name: 'A', type: 'bank', currency: 'USD', openingBalance: 0 });
    const b = await wallets.create({ name: 'B', type: 'bank', currency: 'USD', openingBalance: 0 });
    await wallets.archive(b.id);
    expect(await wallets.count()).toBe(1);
  });
});
