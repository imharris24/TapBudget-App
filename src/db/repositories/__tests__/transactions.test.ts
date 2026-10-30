import { setupRepos } from '../../test-utils/helpers';

describe('transactions repository', () => {
  it('creates and reads a transaction with tags', async () => {
    const { wallets, transactions } = await setupRepos();
    const wallet = await wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({
      walletId: wallet.id,
      amount: 2500,
      kind: 'expense',
      currency: 'USD',
      note: 'Lunch',
      tags: ['food', 'work'],
      happenedAt: 1000,
    });
    expect(tx.note).toBe('Lunch');
    expect(tx.tags).toEqual(['food', 'work']);
    expect((await transactions.get(tx.id))?.amount).toBe(2500);
  });

  it('lists with filters (wallet, kind, search, range)', async () => {
    const { wallets, transactions } = await setupRepos();
    const w1 = await wallets.create({ name: 'W1', type: 'bank', currency: 'USD', openingBalance: 0 });
    const w2 = await wallets.create({ name: 'W2', type: 'bank', currency: 'USD', openingBalance: 0 });

    await transactions.create({ walletId: w1.id, amount: 100, kind: 'expense', currency: 'USD', note: 'coffee', happenedAt: 1000 });
    await transactions.create({ walletId: w1.id, amount: 200, kind: 'income', currency: 'USD', note: 'salary', happenedAt: 2000 });
    await transactions.create({ walletId: w2.id, amount: 300, kind: 'expense', currency: 'USD', note: 'rent', happenedAt: 3000 });

    const byWallet = await transactions.list({ walletId: w1.id });
    expect(byWallet.length).toBe(2);

    const byKind = await transactions.list({ kind: 'expense' });
    expect(byKind.length).toBe(2);

    const bySearch = await transactions.list({ search: 'coffee' });
    expect(bySearch.length).toBe(1);
    expect(bySearch[0]?.note).toBe('coffee');

    const byRange = await transactions.list({ start: 1500, end: 2500 });
    expect(byRange.length).toBe(1);
    expect(byRange[0]?.amount).toBe(200);
  });

  it('orders by happened_at descending', async () => {
    const { wallets, transactions } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    await transactions.create({ walletId: wallet.id, amount: 100, kind: 'expense', currency: 'USD', happenedAt: 1000 });
    await transactions.create({ walletId: wallet.id, amount: 200, kind: 'expense', currency: 'USD', happenedAt: 2000 });

    const list = await transactions.list();
    expect(list.map((t) => t.amount)).toEqual([200, 100]);
  });

  it('updates a transaction', async () => {
    const { wallets, transactions } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({ walletId: wallet.id, amount: 100, kind: 'expense', currency: 'USD', happenedAt: 1000 });
    const updated = await transactions.update({ id: tx.id, amount: 999, note: 'updated' });
    expect(updated.amount).toBe(999);
    expect(updated.note).toBe('updated');
  });

  it('soft deletes a transaction', async () => {
    const { wallets, transactions } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({ walletId: wallet.id, amount: 100, kind: 'expense', currency: 'USD', happenedAt: 1000 });
    await transactions.softDelete(tx.id);
    expect(await transactions.get(tx.id)).toBeNull();
    expect(await transactions.list()).toHaveLength(0);
  });

  it('creates an atomic transfer row', async () => {
    const { wallets, transactions } = await setupRepos();
    const a = await wallets.create({ name: 'A', type: 'bank', currency: 'USD', openingBalance: 0 });
    const b = await wallets.create({ name: 'B', type: 'bank', currency: 'USD', openingBalance: 0 });

    const pair = await transactions.createTransfer({ fromWalletId: a.id, toWalletId: b.id, amount: 5000 });
    expect(pair.transfer.kind).toBe('transfer');
    expect(pair.transfer.walletId).toBe(a.id);
    expect(pair.transfer.transferWalletId).toBe(b.id);

    const list = await transactions.list({ kind: 'transfer' });
    expect(list.length).toBe(1);
  });

  it('sums by kind within a range', async () => {
    const { wallets, transactions } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    await transactions.create({ walletId: wallet.id, amount: 100, kind: 'expense', currency: 'USD', happenedAt: 1000 });
    await transactions.create({ walletId: wallet.id, amount: 200, kind: 'expense', currency: 'USD', happenedAt: 2000 });
    await transactions.create({ walletId: wallet.id, amount: 300, kind: 'income', currency: 'USD', happenedAt: 1500 });

    expect(await transactions.sumByKind('expense', { start: 900, end: 1100 })).toBe(100);
    expect(await transactions.sumByKind('expense', { start: 0, end: 3000 })).toBe(300);
    expect(await transactions.sumByKind('income', { start: 0, end: 3000 })).toBe(300);
  });
});
