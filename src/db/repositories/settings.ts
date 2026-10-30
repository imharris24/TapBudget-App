import type { DbProvider } from '../client';
import { nowMs } from '@/lib/date';

export function createSettingsRepository(provider: DbProvider) {
  async function get(key: string): Promise<string | null> {
    const db = await provider();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM settings WHERE key = ?',
      key,
    );
    return row?.value ?? null;
  }

  async function set(key: string, value: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      key,
      value,
      now,
    );
  }

  async function getJson<T>(key: string): Promise<T | null> {
    const raw = await get(key);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async function setJson(key: string, value: unknown): Promise<void> {
    await set(key, JSON.stringify(value));
  }

  async function remove(key: string): Promise<void> {
    const db = await provider();
    await db.runAsync('DELETE FROM settings WHERE key = ?', key);
  }

  return { get, set, getJson, setJson, remove };
}

export type SettingsRepository = ReturnType<typeof createSettingsRepository>;
