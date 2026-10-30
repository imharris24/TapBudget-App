import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { z } from 'zod';

import { getDbAsync, type Db, type DbProvider } from '@/db/client';

export const BACKUP_VERSION = 1;

const SOFT_DELETE_TABLES = [
  'wallets',
  'categories',
  'transactions',
  'budgets',
  'goals',
  'recurring_transactions',
  'receipts',
] as const;

const FULL_TABLES = ['settings', 'outbox', 'sync_state'] as const;

const BACKUP_TABLES = [...SOFT_DELETE_TABLES, ...FULL_TABLES] as const;

const rowSchema = z.record(z.string(), z.unknown());

const backupDataSchema = z.object({
  wallets: z.array(rowSchema),
  categories: z.array(rowSchema),
  transactions: z.array(rowSchema),
  budgets: z.array(rowSchema),
  goals: z.array(rowSchema),
  recurring_transactions: z.array(rowSchema),
  receipts: z.array(rowSchema),
  settings: z.array(rowSchema),
  outbox: z.array(rowSchema),
  sync_state: z.array(rowSchema),
});

const backupFileSchema = z.object({
  version: z.number().int().min(1),
  exportedAt: z.number().int(),
  data: backupDataSchema,
});

export type BackupData = z.infer<typeof backupDataSchema>;
export type BackupFile = z.infer<typeof backupFileSchema>;

export type { Db };

function conflictColumn(table: string): string {
  return table === 'settings' ? 'key' : 'id';
}

async function readTable(db: Db, table: string): Promise<Record<string, unknown>[]> {
  if (SOFT_DELETE_TABLES.includes(table as (typeof SOFT_DELETE_TABLES)[number])) {
    return db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM ${table} WHERE deleted_at IS NULL`,
    );
  }
  return db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table}`);
}

async function upsertTable(db: Db, table: string, rows: Record<string, unknown>[]): Promise<void> {
  if (rows.length === 0) {
    return;
  }
  const conflict = conflictColumn(table);
  for (const row of rows) {
    const columns = Object.keys(row);
    if (!columns.includes(conflict)) {
      continue;
    }
    const placeholders = columns.map(() => '?').join(', ');
    const updates = columns
      .filter((column) => column !== conflict)
      .map((column) => `${column} = excluded.${column}`)
      .join(', ');
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})
                 ON CONFLICT(${conflict}) DO UPDATE SET ${updates}`;
    await db.runAsync(sql, ...columns.map((column) => row[column] as never));
  }
}

export async function buildBackup(provider: DbProvider = getDbAsync): Promise<BackupFile> {
  const db = await provider();
  const data = {} as BackupData;
  for (const table of BACKUP_TABLES) {
    (data as Record<string, unknown>)[table] = await readTable(db, table);
  }
  return {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    data,
  };
}

export function parseBackup(raw: string): BackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Backup file is not valid JSON');
  }
  if (typeof parsed === 'object' && parsed !== null) {
    const version = (parsed as { version?: unknown }).version;
    if (typeof version === 'number' && version > BACKUP_VERSION) {
      throw new Error(`Backup version ${version} is newer than supported`);
    }
  }
  const result = backupFileSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('Backup file is missing required sections');
  }
  return result.data;
}

export async function restoreBackup(
  backup: BackupFile,
  provider: DbProvider = getDbAsync,
): Promise<number> {
  const db = await provider();
  let restored = 0;
  await db.withTransactionAsync(async () => {
    for (const table of BACKUP_TABLES) {
      const rows = (backup.data as Record<string, unknown>)[table];
      if (Array.isArray(rows)) {
        await upsertTable(db, table, rows as Record<string, unknown>[]);
        restored += rows.length;
      }
    }
  });
  return restored;
}

export async function importBackup(
  raw: string,
  provider: DbProvider = getDbAsync,
): Promise<number> {
  return restoreBackup(parseBackup(raw), provider);
}

export async function saveAndShareBackup(
  backup: BackupFile,
  filename = 'tapbudget-backup.json',
): Promise<void> {
  const file = new File(Paths.cache, filename);
  file.write(JSON.stringify(backup));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Export backup',
      UTI: 'public.json',
    });
  }
}
