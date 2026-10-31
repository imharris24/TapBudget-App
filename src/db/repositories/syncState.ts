import type { DbProvider } from '../client';
import { nowMs } from '@/lib/date';
import { newId } from '@/lib/id';

export interface SyncState {
  id: string;
  lastPulledAt: number | null;
  deviceId: string;
  createdAt: number;
  updatedAt: number;
}

interface SyncStateRow {
  id: string;
  last_pulled_at: number | null;
  device_id: string;
  created_at: number;
  updated_at: number;
}

const SYNC_STATE_ID = 'local';

function mapSyncState(row: SyncStateRow): SyncState {
  return {
    id: row.id,
    lastPulledAt: row.last_pulled_at,
    deviceId: row.device_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSyncStateRepository(provider: DbProvider) {
  async function ensure(): Promise<SyncState> {
    const db = await provider();
    const existing = await db.getFirstAsync<SyncStateRow>(
      'SELECT id, last_pulled_at, device_id, created_at, updated_at FROM sync_state WHERE id = ?',
      SYNC_STATE_ID,
    );
    if (existing) {
      return mapSyncState(existing);
    }
    const now = nowMs();
    await db.runAsync(
      'INSERT INTO sync_state (id, last_pulled_at, device_id, created_at, updated_at) VALUES (?, NULL, ?, ?, ?)',
      SYNC_STATE_ID,
      newId(),
      now,
      now,
    );
    const created = await db.getFirstAsync<SyncStateRow>(
      'SELECT id, last_pulled_at, device_id, created_at, updated_at FROM sync_state WHERE id = ?',
      SYNC_STATE_ID,
    );
    if (!created) {
      throw new Error('Failed to initialize sync state');
    }
    return mapSyncState(created);
  }

  async function get(): Promise<SyncState | null> {
    const db = await provider();
    const row = await db.getFirstAsync<SyncStateRow>(
      'SELECT id, last_pulled_at, device_id, created_at, updated_at FROM sync_state WHERE id = ?',
      SYNC_STATE_ID,
    );
    return row ? mapSyncState(row) : null;
  }

  async function getCursor(): Promise<number> {
    const state = await get();
    return state?.lastPulledAt ?? 0;
  }

  async function setCursor(cursor: number): Promise<void> {
    const db = await provider();
    await ensure();
    await db.runAsync(
      'UPDATE sync_state SET last_pulled_at = ?, updated_at = ? WHERE id = ?',
      cursor,
      nowMs(),
      SYNC_STATE_ID,
    );
  }

  async function getDeviceId(): Promise<string> {
    const state = await ensure();
    return state.deviceId;
  }

  async function setDeviceId(deviceId: string): Promise<void> {
    const db = await provider();
    await ensure();
    await db.runAsync(
      'UPDATE sync_state SET device_id = ?, updated_at = ? WHERE id = ?',
      deviceId,
      nowMs(),
      SYNC_STATE_ID,
    );
  }

  return { get, ensure, getCursor, setCursor, getDeviceId, setDeviceId };
}

export type SyncStateRepository = ReturnType<typeof createSyncStateRepository>;
