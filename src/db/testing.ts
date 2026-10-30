import { DatabaseSync } from 'node:sqlite';

import type { BindValue, Db, SqlRunResult } from './client';
import { runMigrations } from './migrations';
import { ALL_DDL_SQL } from './schema';

export function createTestDb(): Db {
  const sqlite = new DatabaseSync(':memory:');

  const adapter: Db = {
    async execAsync(sql: string): Promise<void> {
      sqlite.exec(sql);
    },
    async runAsync(sql: string, ...params: BindValue[]): Promise<SqlRunResult> {
      const stmt = sqlite.prepare(sql);
      const result = stmt.run(...params);
      return {
        lastInsertRowId: Number(result.lastInsertRowid),
        changes: Number(result.changes),
      };
    },
    async getAllAsync<T = unknown>(sql: string, ...params: BindValue[]): Promise<T[]> {
      const stmt = sqlite.prepare(sql);
      return stmt.all(...params) as T[];
    },
    async getFirstAsync<T = unknown>(sql: string, ...params: BindValue[]): Promise<T | null> {
      const stmt = sqlite.prepare(sql);
      const row = stmt.get(...params);
      return (row ?? null) as T | null;
    },
    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      sqlite.exec('BEGIN;');
      try {
        await task();
        sqlite.exec('COMMIT;');
      } catch (error) {
        sqlite.exec('ROLLBACK;');
        throw error;
      }
    },
  };

  return adapter;
}

export async function createMigratedTestDb(): Promise<Db> {
  const db = createTestDb();
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA secure_delete = ON;');
  await runMigrations(db);
  return db;
}

export function createEmptyTestDb(): Db {
  return createTestDb();
}

export { ALL_DDL_SQL };
