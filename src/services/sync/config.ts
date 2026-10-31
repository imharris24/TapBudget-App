import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

import { settingsRepository } from '@/db/repositories';
import { newId } from '@/lib/id';

const SYNC_ENABLED_KEY = 'sync_enabled';
const SYNC_USER_ID_KEY = 'tapbudget.sync.userId';
export const SYNC_LAST_SYNC_KEY = 'sync_last_synced_at';
export const SYNC_LAST_ERROR_KEY = 'sync_last_error';

export function getSyncUrl(): string | null {
  const extra = Constants.expoConfig?.extra as { syncUrl?: string } | undefined;
  const url = extra?.syncUrl ?? process.env.EXPO_PUBLIC_SYNC_URL ?? null;
  return url && url.length > 0 ? url.replace(/\/$/, '') : null;
}

export async function isSyncEnabled(): Promise<boolean> {
  const value = await settingsRepository.get(SYNC_ENABLED_KEY);
  return value === 'true';
}

export async function setSyncEnabled(enabled: boolean): Promise<void> {
  if (enabled) {
    await settingsRepository.set(SYNC_ENABLED_KEY, 'true');
  } else {
    await settingsRepository.remove(SYNC_ENABLED_KEY);
  }
}

export async function getSyncUserId(): Promise<string> {
  const existing = await SecureStore.getItemAsync(SYNC_USER_ID_KEY);
  if (existing) {
    return existing;
  }
  const id = newId();
  await SecureStore.setItemAsync(SYNC_USER_ID_KEY, id);
  return id;
}

export async function getLastSyncAt(): Promise<number | null> {
  const raw = await settingsRepository.get(SYNC_LAST_SYNC_KEY);
  if (!raw) {
    return null;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export async function setLastSyncAt(ms: number): Promise<void> {
  await settingsRepository.set(SYNC_LAST_SYNC_KEY, String(ms));
}

export async function getLastSyncError(): Promise<string | null> {
  return settingsRepository.get(SYNC_LAST_ERROR_KEY);
}

export async function setLastSyncError(message: string | null): Promise<void> {
  if (message) {
    await settingsRepository.set(SYNC_LAST_ERROR_KEY, message);
  } else {
    await settingsRepository.remove(SYNC_LAST_ERROR_KEY);
  }
}
