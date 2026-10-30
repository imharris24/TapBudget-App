import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';
import { buildBackup, importBackup, parseBackup, restoreBackup } from '@/services/backup/json';
import { exportTransactionsCsv } from '@/services/backup/csv';
import { decryptBackup, encryptBackup } from '@/services/backup/crypto';

let repos: TestRepos;
let provider: () => Promise<TestRepos['db']>;

beforeEach(async () => {
  repos = await installRealRepos();
  provider = async () => repos.db;
  await repos.wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 5000 });
  const wallet = (await repos.wallets.list())[0]!;
  const category = await repos.categories.create({
    name: 'Food',
    kind: 'expense',
    icon: 'Utensils',
    color: '#00B549',
  });
  await repos.transactions.create({
    walletId: wallet.id,
    categoryId: category.id,
    amount: 1200,
    kind: 'expense',
    happenedAt: Date.now(),
    currency: 'USD',
    note: 'Lunch, coffee',
    tags: ['meal'],
  });
  await repos.transactions.create({
    walletId: wallet.id,
    amount: 500000,
    kind: 'income',
    happenedAt: Date.now(),
    currency: 'USD',
    note: 'Salary',
  });
});

describe('exportTransactionsCsv', () => {
  it('exports transactions with headers and escaped fields', async () => {
    const csv = await exportTransactionsCsv(provider);
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toContain('id');
    expect(lines[0]).toContain('amount');
    expect(lines[0]).toContain('category');
    expect(lines.some((line) => line.includes('"Lunch, coffee"'))).toBe(true);
    expect(lines.some((line) => line.includes('Salary'))).toBe(true);
  });
});

describe('backup round-trip', () => {
  it('preserves data across build and restore', async () => {
    const backup = await buildBackup(provider);
    expect(backup.version).toBe(1);
    expect(backup.data.transactions).toHaveLength(2);
    expect(backup.data.wallets).toHaveLength(1);

    const restored = await restoreBackup(backup, provider);
    expect(restored).toBeGreaterThan(0);

    expect((await repos.transactions.list()).length).toBe(2);
    expect((await repos.wallets.list()).length).toBe(1);
    expect((await repos.categories.list()).length).toBe(1);
  });

  it('is idempotent across repeated restores', async () => {
    const backup = await buildBackup(provider);
    await restoreBackup(backup, provider);
    await restoreBackup(backup, provider);

    expect((await repos.transactions.list()).length).toBe(2);
    expect((await repos.wallets.list()).length).toBe(1);
  });

  it('imports from a raw JSON string', async () => {
    const backup = await buildBackup(provider);
    const raw = JSON.stringify(backup);
    const parsed = parseBackup(raw);
    expect(parsed.data.transactions).toHaveLength(2);
    const imported = await importBackup(raw, provider);
    expect(imported).toBeGreaterThan(0);
  });

  it('rejects invalid or newer backups', () => {
    expect(() => parseBackup('not json')).toThrow();
    expect(() =>
      parseBackup(JSON.stringify({ version: 99, exportedAt: 0, data: {} })),
    ).toThrow('newer');
  });
});

describe('backup encryption', () => {
  it('round-trips through a passphrase', () => {
    const json = JSON.stringify({ hello: 'world', n: 42 });
    const encrypted = encryptBackup(json, 'hunter2');
    expect(encrypted.version).toBe(1);
    expect(encrypted.salt).toBeTruthy();
    expect(encrypted.payload).not.toContain('world');
    expect(decryptBackup(encrypted, 'hunter2')).toBe(json);
  });

  it('fails with the wrong passphrase', () => {
    const encrypted = encryptBackup('secret', 'correct');
    expect(() => decryptBackup(encrypted, 'wrong')).toThrow();
  });
});
