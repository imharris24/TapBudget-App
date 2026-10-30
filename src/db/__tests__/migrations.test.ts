import { createMigratedTestDb } from '../testing';

describe('test db adapter', () => {
  it('applies migrations and exposes tables', async () => {
    const db = await createMigratedTestDb();
    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
    );
    const names = tables.map((t) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'wallets',
        'categories',
        'transactions',
        'budgets',
        'goals',
        'recurring_transactions',
        'receipts',
        'settings',
        'outbox',
        'sync_state',
      ]),
    );
  });

  it('reports user_version after migration', async () => {
    const db = await createMigratedTestDb();
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
    expect(row?.user_version).toBe(1);
  });
});
