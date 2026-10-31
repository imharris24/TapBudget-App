import { getDbAsync } from '../client';
import { createWalletsRepository } from './wallets';
import { createCategoriesRepository } from './categories';
import { createTransactionsRepository } from './transactions';
import { createBudgetsRepository } from './budgets';
import { createGoalsRepository } from './goals';
import { createRecurringRepository } from './recurring';
import { createReceiptsRepository } from './receipts';
import { createSettingsRepository } from './settings';
import { createOutboxRepository } from './outbox';
import { createSyncStateRepository } from './syncState';
import { createSyncApplyRepository } from './syncApply';

export const walletsRepository = createWalletsRepository(getDbAsync);
export const categoriesRepository = createCategoriesRepository(getDbAsync);
export const transactionsRepository = createTransactionsRepository(getDbAsync);
export const budgetsRepository = createBudgetsRepository(getDbAsync);
export const goalsRepository = createGoalsRepository(getDbAsync);
export const recurringRepository = createRecurringRepository(getDbAsync);
export const receiptsRepository = createReceiptsRepository(getDbAsync);
export const settingsRepository = createSettingsRepository(getDbAsync);
export const outboxRepository = createOutboxRepository(getDbAsync);
export const syncStateRepository = createSyncStateRepository(getDbAsync);
export const syncApplyRepository = createSyncApplyRepository(getDbAsync);

export { createWalletsRepository, createCategoriesRepository, createTransactionsRepository };
export { createBudgetsRepository, createGoalsRepository, createRecurringRepository };
export { createReceiptsRepository, createSettingsRepository, createOutboxRepository };
export { createSyncStateRepository, createSyncApplyRepository };
