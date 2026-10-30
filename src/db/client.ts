import { openDatabaseSync } from 'expo-sqlite';

import { runMigrations } from './migrations';

export type BindValue = string | number | null | Uint8Array;

export interface SqlRunResult {
  lastInsertRowId: number;
  changes: number;
}

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: BindValue[]): Promise<SqlRunResult>;
  getAllAsync<T = unknown>(sql: string, ...params: BindValue[]): Promise<T[]>;
  getFirstAsync<T = unknown>(sql: string, ...params: BindValue[]): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

export type DbProvider = () => Promise<Db>;

const DB_NAME = 'tapbudget.db';

let dbInstance: Db | null = null;
let readyPromise: Promise<void> | null = null;

export function getDb(): Db {
  if (!dbInstance) {
    dbInstance = openDatabaseSync(DB_NAME) as unknown as Db;
  }
  return dbInstance;
}

export function getDbAsync(): Promise<Db> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const db = getDb();
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await db.execAsync('PRAGMA secure_delete = ON;');
      await runMigrations(db);
    })();
  }
  return readyPromise.then(() => getDb());
}

export function resetDbForTests(): void {
  dbInstance = null;
  readyPromise = null;
}
