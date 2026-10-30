import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';

export type OutboxOperation = 'upsert' | 'delete';

export interface OutboxRow {
  id: string;
  tableName: string;
  operation: OutboxOperation;
  recordId: string;
  payload: string;
  createdAt: number;
  syncedAt: number | null;
}

interface OutboxRowRaw {
  id: string;
  table_name: string;
  operation: OutboxOperation;
  record_id: string;
  payload: string;
  created_at: number;
  synced_at: number | null;
}

const OUTBOX_COLUMNS = `id, table_name, operation, record_id, payload, created_at, synced_at`;

function mapOutbox(row: OutboxRowRaw): OutboxRow {
  return {
    id: row.id,
    tableName: row.table_name,
    operation: row.operation,
    recordId: row.record_id,
    payload: row.payload,
    createdAt: row.created_at,
    syncedAt: row.synced_at,
  };
}

export function createOutboxRepository(provider: DbProvider) {
  async function enqueue(op: {
    tableName: string;
    operation: OutboxOperation;
    recordId: string;
    payload?: string;
  }): Promise<OutboxRow> {
    const db = await provider();
    const id = newId();
    const now = nowMs();
    const payload = op.payload ?? JSON.stringify({ id: op.recordId });
    await db.runAsync(
      `INSERT INTO outbox (id, table_name, operation, record_id, payload, created_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL)`,
      id,
      op.tableName,
      op.operation,
      op.recordId,
      payload,
      now,
    );
    const row = await db.getFirstAsync<OutboxRowRaw>(
      `SELECT ${OUTBOX_COLUMNS} FROM outbox WHERE id = ?`,
      id,
    );
    if (!row) {
      throw new Error('Failed to enqueue outbox row');
    }
    return mapOutbox(row);
  }

  async function drain(limit = 50): Promise<OutboxRow[]> {
    const db = await provider();
    const rows = await db.getAllAsync<OutboxRowRaw>(
      `SELECT ${OUTBOX_COLUMNS} FROM outbox WHERE synced_at IS NULL ORDER BY created_at LIMIT ?`,
      limit,
    );
    return rows.map(mapOutbox);
  }

  async function ack(id: string): Promise<void> {
    const db = await provider();
    await db.runAsync('UPDATE outbox SET synced_at = ? WHERE id = ?', nowMs(), id);
  }

  async function fail(id: string): Promise<void> {
    const db = await provider();
    await db.runAsync('UPDATE outbox SET synced_at = ? WHERE id = ?', -1, id);
  }

  async function pendingCount(): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM outbox WHERE synced_at IS NULL',
    );
    return row?.count ?? 0;
  }

  return { enqueue, drain, ack, fail, pendingCount };
}

export type OutboxRepository = ReturnType<typeof createOutboxRepository>;
