import type { Db } from './client';
import { ALL_DDL_SQL } from './schema';

export const MIGRATIONS: string[] = [
  `-- 001: initial schema + indexes
${ALL_DDL_SQL.join('\n')}`,
  `-- 002: add reminder lead time to recurring transactions
ALTER TABLE recurring_transactions ADD COLUMN reminder_days INTEGER NOT NULL DEFAULT 0;`,
];

export async function runMigrations(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  const current = row?.user_version ?? 0;
  if (current >= MIGRATIONS.length) {
    return;
  }
  for (let i = current; i < MIGRATIONS.length; i += 1) {
    const sql = MIGRATIONS[i] as string;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    await db.execAsync(`PRAGMA user_version = ${i + 1};`);
  }
}
