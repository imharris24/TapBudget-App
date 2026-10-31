import type { Db } from '../client';
import { createMigratedTestDb } from '../testing';
import { createWalletsRepository } from '../repositories/wallets';
import { createCategoriesRepository } from '../repositories/categories';
import { createTransactionsRepository } from '../repositories/transactions';
import { createBudgetsRepository } from '../repositories/budgets';
import { createGoalsRepository } from '../repositories/goals';
import { createRecurringRepository } from '../repositories/recurring';
import { createReceiptsRepository } from '../repositories/receipts';
import { createSettingsRepository } from '../repositories/settings';
import { createOutboxRepository } from '../repositories/outbox';
import { createSyncStateRepository } from '../repositories/syncState';
import { createSyncApplyRepository } from '../repositories/syncApply';

export interface TestRepos {
  db: Db;
  wallets: ReturnType<typeof createWalletsRepository>;
  categories: ReturnType<typeof createCategoriesRepository>;
  transactions: ReturnType<typeof createTransactionsRepository>;
  budgets: ReturnType<typeof createBudgetsRepository>;
  goals: ReturnType<typeof createGoalsRepository>;
  recurring: ReturnType<typeof createRecurringRepository>;
  receipts: ReturnType<typeof createReceiptsRepository>;
  settings: ReturnType<typeof createSettingsRepository>;
  outbox: ReturnType<typeof createOutboxRepository>;
  syncState: ReturnType<typeof createSyncStateRepository>;
  syncApply: ReturnType<typeof createSyncApplyRepository>;
}

export async function setupRepos(): Promise<TestRepos> {
  const db = await createMigratedTestDb();
  const provider = async () => db;
  return {
    db,
    wallets: createWalletsRepository(provider),
    categories: createCategoriesRepository(provider),
    transactions: createTransactionsRepository(provider),
    budgets: createBudgetsRepository(provider),
    goals: createGoalsRepository(provider),
    recurring: createRecurringRepository(provider),
    receipts: createReceiptsRepository(provider),
    settings: createSettingsRepository(provider),
    outbox: createOutboxRepository(provider),
    syncState: createSyncStateRepository(provider),
    syncApply: createSyncApplyRepository(provider),
  };
}
