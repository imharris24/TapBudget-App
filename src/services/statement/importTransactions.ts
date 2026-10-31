import { transactionsRepository } from '@/db/repositories';
import type { StatementRow } from './parseCsv';

export type StatementKindMode = 'auto' | 'expense' | 'income';

export interface ImportStatementOptions {
  walletId: string;
  categoryId: string | null;
  currency: string;
  kindMode: StatementKindMode;
}

export interface ImportStatementResult {
  created: number;
  failed: number;
  errors: { index: number; message: string }[];
}

export async function importStatementRows(
  rows: StatementRow[],
  options: ImportStatementOptions,
): Promise<ImportStatementResult> {
  const errors: { index: number; message: string }[] = [];
  let created = 0;
  let failed = 0;

  for (const row of rows) {
    if (!row.valid || row.amountMinor === null || row.kind === null || row.date === null) {
      failed += 1;
      errors.push({ index: row.index, message: row.error ?? 'Invalid row' });
      continue;
    }

    let kind = row.kind;
    if (options.kindMode === 'expense') {
      kind = 'expense';
    } else if (options.kindMode === 'income') {
      kind = 'income';
    }

    try {
      await transactionsRepository.create({
        walletId: options.walletId,
        categoryId: options.categoryId,
        amount: Math.abs(row.amountMinor),
        kind,
        currency: options.currency,
        note: row.note || null,
        happenedAt: row.date,
      });
      created += 1;
    } catch (error) {
      failed += 1;
      errors.push({
        index: row.index,
        message: error instanceof Error ? error.message : 'Failed to create transaction',
      });
    }
  }

  return { created, failed, errors };
}
