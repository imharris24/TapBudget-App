import { transactionsRepository } from '@/db/repositories';
import { importStatementRows } from '../importTransactions';
import type { StatementRow } from '../parseCsv';

const validRow: StatementRow = {
  index: 0,
  date: new Date(2024, 1, 1).getTime(),
  note: 'Coffee',
  amountMinor: -450,
  kind: 'expense',
  valid: true,
  error: null,
};

describe('importStatementRows', () => {
  beforeEach(() => {
    jest.spyOn(transactionsRepository, 'create').mockResolvedValue({} as never);
  });

  it('creates a transaction for each valid row', async () => {
    const result = await importStatementRows([validRow], {
      walletId: 'w1',
      categoryId: 'c1',
      currency: 'USD',
      kindMode: 'auto',
    });
    expect(result.created).toBe(1);
    expect(result.failed).toBe(0);
    expect(transactionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        walletId: 'w1',
        categoryId: 'c1',
        amount: 450,
        kind: 'expense',
        happenedAt: validRow.date,
      }),
    );
  });

  it('forces the kind when kindMode is set', async () => {
    await importStatementRows([validRow], {
      walletId: 'w1',
      categoryId: null,
      currency: 'USD',
      kindMode: 'income',
    });
    expect(transactionsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'income' }),
    );
  });

  it('reports invalid rows without creating them', async () => {
    const invalid: StatementRow = {
      index: 1,
      date: null,
      note: '',
      amountMinor: null,
      kind: null,
      valid: false,
      error: 'Missing or invalid date',
    };
    const result = await importStatementRows([invalid], {
      walletId: 'w1',
      categoryId: null,
      currency: 'USD',
      kindMode: 'auto',
    });
    expect(result.created).toBe(0);
    expect(result.failed).toBe(1);
    expect(result.errors[0]).toMatchObject({ index: 1 });
    expect(transactionsRepository.create).not.toHaveBeenCalled();
  });

  it('catches repository errors per row', async () => {
    (transactionsRepository.create as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    const result = await importStatementRows([validRow], {
      walletId: 'w1',
      categoryId: null,
      currency: 'USD',
      kindMode: 'auto',
    });
    expect(result.created).toBe(0);
    expect(result.failed).toBe(1);
    expect(result.errors[0]?.message).toBe('boom');
  });
});
