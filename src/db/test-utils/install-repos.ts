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
import { setupRepos, type TestRepos } from './helpers';

function wire<T extends object>(target: T, source: Record<string, unknown>) {
  for (const key of Object.keys(source)) {
    const fn = source[key];
    if (typeof fn === 'function') {
      jest
        .spyOn(target as unknown as Record<string, unknown>, key as never)
        .mockImplementation(fn as never);
    }
  }
}

export async function installRealRepos(): Promise<TestRepos> {
  const repos = await setupRepos();
  wire(walletsRepository, repos.wallets);
  wire(categoriesRepository, repos.categories);
  wire(transactionsRepository, repos.transactions);
  wire(budgetsRepository, repos.budgets);
  wire(goalsRepository, repos.goals);
  wire(recurringRepository, repos.recurring);
  wire(receiptsRepository, repos.receipts);
  wire(settingsRepository, repos.settings);
  wire(outboxRepository, repos.outbox);
  wire(syncStateRepository, repos.syncState);
  wire(syncApplyRepository, repos.syncApply);
  return repos;
}
