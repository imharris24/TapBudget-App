import { create } from 'zustand';

import { settingsRepository } from '@/db/repositories';

export type LockReason = 'startup' | 'timeout' | 'manual';

export const DEFAULT_IDLE_TIMEOUT_MS = 30_000;
const IDLE_TIMEOUT_KEY = 'security.lock.idleMs';

export interface AppLockState {
  isLocked: boolean;
  lockReason: LockReason | null;
  lastActivityAt: number;
  lock: (reason?: LockReason) => void;
  unlock: () => void;
  registerActivity: () => void;
  maybeLockAfterIdle: (idleMs: number) => boolean;
}

export const useAppLockStore = create<AppLockState>((set, get) => ({
  isLocked: false,
  lockReason: null,
  lastActivityAt: Date.now(),
  lock: (reason: LockReason = 'manual') => set({ isLocked: true, lockReason: reason }),
  unlock: () => set({ isLocked: false, lockReason: null, lastActivityAt: Date.now() }),
  registerActivity: () => set({ lastActivityAt: Date.now() }),
  maybeLockAfterIdle: (idleMs: number) => {
    const { isLocked, lastActivityAt } = get();
    if (isLocked) {
      return false;
    }
    if (Date.now() - lastActivityAt >= idleMs) {
      set({ isLocked: true, lockReason: 'timeout' });
      return true;
    }
    return false;
  },
}));

export async function getIdleTimeoutMs(): Promise<number> {
  const raw = await settingsRepository.get(IDLE_TIMEOUT_KEY);
  if (!raw) {
    return DEFAULT_IDLE_TIMEOUT_MS;
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_IDLE_TIMEOUT_MS;
}

export async function setIdleTimeoutMs(ms: number): Promise<void> {
  await settingsRepository.set(IDLE_TIMEOUT_KEY, String(Math.max(0, ms)));
}
