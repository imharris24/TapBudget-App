import { groupByDay } from '@/features/transactions/group';

function tx(id: string, happenedAt: number) {
  return {
    id,
    walletId: 'w1',
    categoryId: null,
    amount: 100,
    kind: 'expense' as const,
    transferWalletId: null,
    currency: 'USD',
    note: null,
    tags: [],
    happenedAt,
    recurringId: null,
    receiptId: null,
    status: 'confirmed' as const,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  };
}

describe('groupByDay', () => {
  it('groups transactions by calendar day in stable order', () => {
    const day = new Date(2026, 9, 28, 12, 0, 0).getTime();
    const later = new Date(2026, 9, 28, 18, 0, 0).getTime();
    const nextDay = new Date(2026, 9, 29, 9, 0, 0).getTime();

    const groups = groupByDay([tx('a', later), tx('b', nextDay), tx('c', day)]);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.items.map((t) => t.id)).toEqual(['a', 'c']);
    expect(groups[1]?.items.map((t) => t.id)).toEqual(['b']);
  });
});
