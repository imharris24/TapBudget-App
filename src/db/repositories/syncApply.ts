import type { DbProvider } from '../client';
import { isSyncTable, SYNC_TABLE_META, type SyncTable } from '../syncSchema';

function camelToSnake(key: string): string {
  return key.replace(/[A-Z]/g, (match) => `_${match.toLowerCase()}`);
}

function normalizeValue(table: SyncTable, column: string, value: unknown): string | number | null {
  const meta = SYNC_TABLE_META[table];
  if (value === undefined || value === null) {
    return null;
  }
  if (meta.booleanColumns.includes(column)) {
    return value === true || value === 1 ? 1 : 0;
  }
  if (meta.jsonColumns.includes(column)) {
    return JSON.stringify(value);
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (Array.isArray(value)) {
    return JSON.stringify(value);
  }
  return value as string | number;
}

function recordToRow(
  table: SyncTable,
  record: Record<string, unknown>,
): {
  columns: string[];
  values: (string | number | null)[];
} {
  const meta = SYNC_TABLE_META[table];
  const columns: string[] = [];
  const values: (string | number | null)[] = [];
  for (const [key, value] of Object.entries(record)) {
    const column = camelToSnake(key);
    if (!meta.columns.includes(column)) {
      continue;
    }
    columns.push(column);
    values.push(normalizeValue(table, column, value));
  }
  return { columns, values };
}

export function createSyncApplyRepository(provider: DbProvider) {
  async function applyUpsert(table: SyncTable, record: Record<string, unknown>): Promise<boolean> {
    const db = await provider();
    if (!isSyncTable(table) || typeof record.id !== 'string') {
      return false;
    }
    const { columns, values } = recordToRow(table, record);
    if (!columns.includes('id') || !columns.includes('updated_at')) {
      return false;
    }
    const placeholders = columns.map(() => '?').join(', ');
    const updates = columns
      .filter((column) => column !== 'id')
      .map((column) => `${column} = excluded.${column}`)
      .join(', ');
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})
                 ON CONFLICT(id) DO UPDATE SET ${updates}
                 WHERE excluded.updated_at > ${table}.updated_at`;
    const result = await db.runAsync(sql, ...values);
    return result.changes > 0;
  }

  async function applyDelete(
    table: SyncTable,
    recordId: string,
    updatedAt: number,
    deletedAt: number | null,
  ): Promise<boolean> {
    const db = await provider();
    if (!isSyncTable(table)) {
      return false;
    }
    const result = await db.runAsync(
      `UPDATE ${table} SET deleted_at = ?, updated_at = ? WHERE id = ? AND (updated_at IS NULL OR updated_at < ?)`,
      deletedAt ?? updatedAt,
      updatedAt,
      recordId,
      updatedAt,
    );
    return result.changes > 0;
  }

  return { applyUpsert, applyDelete };
}

export type SyncApplyRepository = ReturnType<typeof createSyncApplyRepository>;
