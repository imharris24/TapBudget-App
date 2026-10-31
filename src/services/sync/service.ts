import { buildBackup, importBackup } from '@/services/backup/json';
import type { OutboxRepository } from '@/db/repositories/outbox';
import type { SettingsRepository } from '@/db/repositories/settings';
import type { SyncApplyRepository } from '@/db/repositories/syncApply';
import type { SyncStateRepository } from '@/db/repositories/syncState';
import { isSyncTable } from '@/db/syncSchema';
import { setOutboxWriter, type OutboxWrite } from '@/db/outbox-hook';
import { SyncApiError, createSyncApi, type SyncApi } from './client';
import {
  SYNC_LAST_ERROR_KEY,
  SYNC_LAST_SYNC_KEY,
  getSyncUrl,
  getSyncUserId,
  isSyncEnabled,
  setSyncEnabled,
} from './config';
import { decryptSyncPayload, encryptSyncPayload } from './crypto';
import type { EntitlementState, SyncOp, SyncTable } from './protocol';
import { setPurchasesAppUserId } from '@/services/payments/revenuecat';
import {
  PREMIUM_EXPIRES_KEY,
  PREMIUM_PRODUCT_KEY,
  PREMIUM_SOURCE_KEY,
  setPro,
} from '@/services/premium/gate';
import {
  budgetsRepository,
  categoriesRepository,
  goalsRepository,
  outboxRepository,
  receiptsRepository,
  recurringRepository,
  settingsRepository,
  syncApplyRepository,
  syncStateRepository,
  transactionsRepository,
  walletsRepository,
} from '@/db/repositories';

export interface SyncServiceDeps {
  outbox: OutboxRepository;
  syncState: SyncStateRepository;
  syncApply: SyncApplyRepository;
  settings: SettingsRepository;
  api?: SyncApi;
  getUserId: () => Promise<string>;
  getEnabledFlag: () => Promise<boolean>;
  setEnabledFlag: (enabled: boolean) => Promise<void>;
  getUrl: () => string | null;
  encrypt: (plaintext: string) => Promise<string>;
  decrypt: (ciphertext: string) => Promise<string>;
  snapshot: () => Promise<OutboxWrite[]>;
  buildBackup: () => Promise<string>;
  importBackup: (raw: string) => Promise<number>;
  applyEntitlement: (state: EntitlementState) => Promise<void>;
  onEnable?: () => Promise<void>;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  applied: number;
  lastSyncAt: number;
  userId: string;
  url: string;
}

export interface SyncStatus {
  enabled: boolean;
  pendingCount: number;
  lastSyncAt: number | null;
  lastError: string | null;
  url: string | null;
  userId: string | null;
}

function parseOpMeta(
  payload: string,
  fallbackCreatedAt: number,
): { updatedAt: number; deletedAt: number | null } {
  try {
    const parsed = JSON.parse(payload) as { updatedAt?: number; deletedAt?: number | null };
    return {
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : fallbackCreatedAt,
      deletedAt: typeof parsed.deletedAt === 'number' ? parsed.deletedAt : null,
    };
  } catch {
    return { updatedAt: fallbackCreatedAt, deletedAt: null };
  }
}

export function createSyncService(deps: SyncServiceDeps) {
  async function drainAndPush(api: SyncApi): Promise<number> {
    const userId = await deps.getUserId();
    const rows = await deps.outbox.drain(100);
    if (rows.length === 0) {
      return 0;
    }
    const ops: SyncOp[] = [];
    for (const row of rows) {
      if (!isSyncTable(row.tableName)) {
        continue;
      }
      const { updatedAt, deletedAt } = parseOpMeta(row.payload, row.createdAt);
      const ciphertext = await deps.encrypt(row.payload);
      ops.push({
        table: row.tableName as SyncTable,
        operation: row.operation,
        recordId: row.recordId,
        updatedAt,
        deletedAt,
        ciphertext,
      });
    }
    if (ops.length === 0) {
      for (const row of rows) {
        await deps.outbox.ack(row.id);
      }
      return 0;
    }
    await api.push({ userId, ops });
    for (const row of rows) {
      await deps.outbox.ack(row.id);
    }
    return rows.length;
  }

  async function pullAndApply(
    api: SyncApi,
    maxPages = 10,
  ): Promise<{ pulled: number; applied: number }> {
    const userId = await deps.getUserId();
    let cursor = await deps.syncState.getCursor();
    let pulled = 0;
    let applied = 0;
    for (let page = 0; page < maxPages; page += 1) {
      const response = await api.pull(userId, cursor);
      if (response.records.length === 0) {
        break;
      }
      for (const record of response.records) {
        if (!isSyncTable(record.table)) {
          continue;
        }
        const plaintext = await deps.decrypt(record.ciphertext);
        const parsed = JSON.parse(plaintext) as Record<string, unknown> & {
          updatedAt?: number;
          deletedAt?: number | null;
        };
        const updatedAt =
          typeof parsed.updatedAt === 'number' ? parsed.updatedAt : record.updatedAt;
        const deletedAt = parsed.deletedAt != null ? parsed.deletedAt : record.deletedAt;
        pulled += 1;
        try {
          if (deletedAt != null) {
            const ok = await deps.syncApply.applyDelete(
              record.table,
              record.recordId,
              updatedAt,
              deletedAt,
            );
            if (ok) {
              applied += 1;
            }
          } else {
            const ok = await deps.syncApply.applyUpsert(record.table, parsed);
            if (ok) {
              applied += 1;
            }
          }
        } catch (error) {
          console.warn(
            '[sync] failed to apply remote record',
            record.table,
            record.recordId,
            error,
          );
        }
      }
      cursor = response.nextCursor;
      await deps.syncState.setCursor(cursor);
      if (response.records.length < 500) {
        break;
      }
    }
    return { pulled, applied };
  }

  async function syncNow(): Promise<SyncResult> {
    const userId = await deps.getUserId();
    const enabled = await deps.getEnabledFlag();
    const url = deps.getUrl();
    if (!enabled) {
      throw new SyncApiError('Cloud sync is disabled', 0);
    }
    if (!url) {
      throw new SyncApiError('Sync server URL is not configured', 0);
    }
    const api = deps.api ?? createSyncApi(url);
    try {
      const pushed = await drainAndPush(api);
      const pull = await pullAndApply(api);
      await syncEntitlementFromCloud(api).catch(() => undefined);
      const lastSyncAt = Date.now();
      await deps.settings.set(SYNC_LAST_SYNC_KEY, String(lastSyncAt));
      await deps.settings.remove(SYNC_LAST_ERROR_KEY);
      return { pushed, pulled: pull.pulled, applied: pull.applied, lastSyncAt, userId, url };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync failed';
      await deps.settings.set(SYNC_LAST_ERROR_KEY, message);
      throw error;
    }
  }

  async function syncEntitlementFromCloud(api: SyncApi): Promise<EntitlementState | null> {
    const userId = await deps.getUserId();
    const state = await api.getEntitlement(userId);
    if (state.updatedAt > 0) {
      await deps.applyEntitlement(state);
    }
    return state;
  }

  async function setEnabled(enabled: boolean): Promise<void> {
    await deps.setEnabledFlag(enabled);
    if (enabled) {
      await deps.onEnable?.();
      const writes = await deps.snapshot();
      for (const write of writes) {
        await deps.outbox.enqueue(write);
      }
    }
  }

  async function getStatus(): Promise<SyncStatus> {
    const [enabled, pendingCount, lastSyncAtRaw, lastError, url, userId] = await Promise.all([
      deps.getEnabledFlag(),
      deps.outbox.pendingCount(),
      deps.settings.get(SYNC_LAST_SYNC_KEY),
      deps.settings.get(SYNC_LAST_ERROR_KEY),
      deps.getUrl(),
      deps.getUserId(),
    ]);
    const lastSyncAt = lastSyncAtRaw ? Number(lastSyncAtRaw) : null;
    return {
      enabled,
      pendingCount,
      lastSyncAt: lastSyncAt && Number.isFinite(lastSyncAt) ? lastSyncAt : null,
      lastError,
      url,
      userId,
    };
  }

  async function backup(): Promise<void> {
    const userId = await deps.getUserId();
    const backupRaw = await deps.buildBackup();
    const ciphertext = await deps.encrypt(backupRaw);
    const api = deps.api ?? createSyncApi(deps.getUrl() ?? '');
    await api.backup({ userId, ciphertext });
  }

  async function restore(): Promise<number> {
    const userId = await deps.getUserId();
    const api = deps.api ?? createSyncApi(deps.getUrl() ?? '');
    const response = await api.restore(userId);
    const backupRaw = await deps.decrypt(response.ciphertext);
    return deps.importBackup(backupRaw);
  }

  return {
    syncNow,
    setEnabled,
    getStatus,
    backup,
    restore,
    drainAndPush,
    pullAndApply,
    syncEntitlementFromCloud,
  };
}

export type SyncService = ReturnType<typeof createSyncService>;

export async function buildSnapshot(): Promise<OutboxWrite[]> {
  const [wallets, categories, transactions, budgets, goals, recurring, receipts] =
    await Promise.all([
      walletsRepository.list({ includeArchived: true }),
      categoriesRepository.list(),
      transactionsRepository.list(),
      budgetsRepository.listActive(),
      goalsRepository.list(),
      recurringRepository.list(),
      receiptsRepository.listAll(),
    ]);
  const writes: OutboxWrite[] = [];
  for (const wallet of wallets) {
    writes.push({
      tableName: 'wallets',
      operation: 'upsert',
      recordId: wallet.id,
      payload: JSON.stringify(wallet),
    });
  }
  for (const category of categories) {
    writes.push({
      tableName: 'categories',
      operation: 'upsert',
      recordId: category.id,
      payload: JSON.stringify(category),
    });
  }
  for (const transaction of transactions) {
    writes.push({
      tableName: 'transactions',
      operation: 'upsert',
      recordId: transaction.id,
      payload: JSON.stringify(transaction),
    });
  }
  for (const budget of budgets) {
    writes.push({
      tableName: 'budgets',
      operation: 'upsert',
      recordId: budget.id,
      payload: JSON.stringify(budget),
    });
  }
  for (const goal of goals) {
    writes.push({
      tableName: 'goals',
      operation: 'upsert',
      recordId: goal.id,
      payload: JSON.stringify(goal),
    });
  }
  for (const rule of recurring) {
    writes.push({
      tableName: 'recurring_transactions',
      operation: 'upsert',
      recordId: rule.id,
      payload: JSON.stringify(rule),
    });
  }
  for (const receipt of receipts) {
    writes.push({
      tableName: 'receipts',
      operation: 'upsert',
      recordId: receipt.id,
      payload: JSON.stringify(receipt),
    });
  }
  return writes;
}

export function configureSyncWiring(): void {
  setOutboxWriter(async (op) => {
    if (await isSyncEnabled()) {
      await outboxRepository.enqueue(op);
    }
  });
}

const defaultDeps: SyncServiceDeps = {
  outbox: outboxRepository,
  syncState: syncStateRepository,
  syncApply: syncApplyRepository,
  settings: settingsRepository,
  getUserId: getSyncUserId,
  getEnabledFlag: isSyncEnabled,
  setEnabledFlag: setSyncEnabled,
  getUrl: getSyncUrl,
  encrypt: encryptSyncPayload,
  decrypt: decryptSyncPayload,
  snapshot: buildSnapshot,
  buildBackup: async () => JSON.stringify(await buildBackup()),
  importBackup: async (raw) => importBackup(raw),
  applyEntitlement: async (state) => {
    await setPro(state.isPro);
    await settingsRepository.set(PREMIUM_SOURCE_KEY, 'cloud');
    if (state.productId) {
      await settingsRepository.set(PREMIUM_PRODUCT_KEY, state.productId);
    } else {
      await settingsRepository.remove(PREMIUM_PRODUCT_KEY);
    }
    if (state.expiresAt) {
      await settingsRepository.set(PREMIUM_EXPIRES_KEY, String(state.expiresAt));
    } else {
      await settingsRepository.remove(PREMIUM_EXPIRES_KEY);
    }
  },
  onEnable: async () => {
    await setPurchasesAppUserId(await getSyncUserId());
  },
};

export const syncService: SyncService = createSyncService(defaultDeps);
