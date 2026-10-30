import { recurringRepository, transactionsRepository, walletsRepository } from '@/db/repositories';
import { nowMs } from '@/lib/date';
import type { RecurringTransaction } from '@/db/repositories/recurring';

export interface RecurringRunResult {
  created: number;
  skipped: number;
  deactivated: number;
}

async function logOccurrence(rule: RecurringTransaction, atMs: number): Promise<unknown> {
  const wallet = await walletsRepository.get(rule.walletId);
  return transactionsRepository.create({
    walletId: rule.walletId,
    categoryId: rule.categoryId,
    amount: rule.amount,
    kind: rule.kind,
    currency: wallet?.currency ?? 'USD',
    note: rule.note,
    happenedAt: atMs,
    recurringId: rule.id,
    tags: [],
    status: 'confirmed',
  });
}

export async function runRecurringCatchUp(now = nowMs()): Promise<RecurringRunResult> {
  const due = await recurringRepository.dueJobs(now);
  const result: RecurringRunResult = { created: 0, skipped: 0, deactivated: 0 };

  for (const rule of due) {
    if (rule.endOn !== null && rule.nextRunAt !== null && rule.nextRunAt > rule.endOn) {
      await recurringRepository.deactivate(rule.id);
      result.deactivated += 1;
      continue;
    }
    const occurredAt = rule.nextRunAt ?? rule.startOn;
    await logOccurrence(rule, occurredAt);
    await recurringRepository.advanceNextRun(rule.id, now);
    result.created += 1;
  }

  return result;
}
