import { setupRepos } from '../../test-utils/helpers';

describe('receipts repository', () => {
  it('attaches and reads a receipt', async () => {
    const { wallets, transactions, receipts } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({
      walletId: wallet.id,
      amount: 1200,
      kind: 'expense',
      currency: 'USD',
      happenedAt: 1000,
    });

    const receipt = await receipts.attach({
      transactionId: tx.id,
      uri: 'file:///receipts/a.jpg',
      mimeType: 'image/jpeg',
    });

    expect(receipt.transactionId).toBe(tx.id);
    expect(receipt.uri).toBe('file:///receipts/a.jpg');
    expect(receipt.mimeType).toBe('image/jpeg');
    expect((await receipts.get(receipt.id))?.amount).toBeNull();
  });

  it('lists receipts by transaction and applies soft deletes', async () => {
    const { wallets, transactions, receipts } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({
      walletId: wallet.id,
      amount: 1200,
      kind: 'expense',
      currency: 'USD',
      happenedAt: 1000,
    });

    const a = await receipts.attach({ transactionId: tx.id, uri: 'file:///r/a.jpg' });
    const b = await receipts.attach({ transactionId: tx.id, uri: 'file:///r/b.jpg' });

    const list = await receipts.listByTransaction(tx.id);
    expect(list.map((r) => r.id).sort()).toEqual([a.id, b.id].sort());

    await receipts.detach(a.id);
    const after = await receipts.listByTransaction(tx.id);
    expect(after.map((r) => r.id)).toEqual([b.id]);
  });

  it('updates OCR fields on a receipt', async () => {
    const { wallets, transactions, receipts } = await setupRepos();
    const wallet = await wallets.create({ name: 'W', type: 'bank', currency: 'USD', openingBalance: 0 });
    const tx = await transactions.create({
      walletId: wallet.id,
      amount: 1200,
      kind: 'expense',
      currency: 'USD',
      happenedAt: 1000,
    });
    const receipt = await receipts.attach({ transactionId: tx.id, uri: 'file:///r/a.jpg' });

    const updated = await receipts.update({
      id: receipt.id,
      amount: 450,
      merchant: 'Cafe',
      ocrText: 'Cafe 4.50',
    });
    expect(updated.amount).toBe(450);
    expect(updated.merchant).toBe('Cafe');
    expect(updated.ocrText).toBe('Cafe 4.50');
  });
});
