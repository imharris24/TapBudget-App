import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { periodRange } from '@/lib/date';
import type { BudgetPeriod, CreateBudgetInput, UpdateBudgetInput } from '@/lib/schemas';

export type BudgetHealthStatus = 'on-track' | 'near-limit' | 'over-budget';

export interface Budget {
  id: string;
  categoryId: string;
  walletId: string | null;
  period: BudgetPeriod;
  amount: number;
  rollover: boolean;
  startsOn: number | null;
  endsOn: number | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface BudgetHealth {
  budget: Budget;
  limit: number;
  spent: number;
  percent: number;
  status: BudgetHealthStatus;
}

interface BudgetRow {
  id: string;
  category_id: string;
  wallet_id: string | null;
  period: BudgetPeriod;
  amount: number;
  rollover: number;
  starts_on: number | null;
  ends_on: number | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

interface SpentRow {
  id: string;
  limit_minor: number;
  spent_minor: number;
}

const BUDGET_COLUMNS = `id, category_id, wallet_id, period, amount, rollover, starts_on, ends_on, created_at, updated_at, deleted_at`;

function mapBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    categoryId: row.category_id,
    walletId: row.wallet_id,
    period: row.period,
    amount: row.amount,
    rollover: row.rollover === 1,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function healthStatus(percent: number): BudgetHealthStatus {
  if (percent >= 100) {
    return 'over-budget';
  }
  if (percent >= 80) {
    return 'near-limit';
  }
  return 'on-track';
}

export function createBudgetsRepository(provider: DbProvider) {
  async function listActive(period?: BudgetPeriod): Promise<Budget[]> {
    const db = await provider();
    const rows = period
      ? await db.getAllAsync<BudgetRow>(
          `SELECT ${BUDGET_COLUMNS} FROM budgets WHERE deleted_at IS NULL AND period = ? ORDER BY created_at`,
          period,
        )
      : await db.getAllAsync<BudgetRow>(
          `SELECT ${BUDGET_COLUMNS} FROM budgets WHERE deleted_at IS NULL ORDER BY created_at`,
        );
    return rows.map(mapBudget);
  }

  async function get(id: string): Promise<Budget | null> {
    const db = await provider();
    const row = await db.getFirstAsync<BudgetRow>(
      `SELECT ${BUDGET_COLUMNS} FROM budgets WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapBudget(row) : null;
  }

  async function spentFor(categoryId: string, range: { start: number; end: number }): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ total: number }>(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE category_id = ? AND kind = ? AND deleted_at IS NULL AND happened_at BETWEEN ? AND ?',
      categoryId,
      'expense',
      range.start,
      range.end,
    );
    return row?.total ?? 0;
  }

  async function create(input: CreateBudgetInput): Promise<Budget> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    await db.runAsync(
      `INSERT INTO budgets (id, category_id, wallet_id, period, amount, rollover, starts_on, ends_on, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      input.categoryId,
      input.walletId ?? null,
      input.period,
      input.amount,
      input.rollover ? 1 : 0,
      input.startsOn ?? null,
      input.endsOn ?? null,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create budget');
    }
    return created;
  }

  async function update(input: UpdateBudgetInput): Promise<Budget> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Budget not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE budgets SET category_id = ?, wallet_id = ?, period = ?, amount = ?, rollover = ?, starts_on = ?, ends_on = ?, updated_at = ? WHERE id = ?`,
      input.categoryId ?? existing.categoryId,
      input.walletId !== undefined ? input.walletId : existing.walletId,
      input.period ?? existing.period,
      input.amount ?? existing.amount,
      input.rollover !== undefined ? (input.rollover ? 1 : 0) : existing.rollover ? 1 : 0,
      input.startsOn !== undefined ? input.startsOn : existing.startsOn,
      input.endsOn !== undefined ? input.endsOn : existing.endsOn,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Budget not found after update');
    }
    return updated;
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE budgets SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
  }

  async function health(id: string, anchorMs = nowMs()): Promise<BudgetHealth | null> {
    const db = await provider();
    const budget = await get(id);
    if (!budget) {
      return null;
    }
    const range = periodRange(budget.period, anchorMs, budget.startsOn ?? undefined, budget.endsOn ?? undefined);
    const row = await db.getFirstAsync<SpentRow>(
      `SELECT b.id, b.amount AS limit_minor,
              COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.category_id = b.category_id AND t.kind = 'expense' AND t.deleted_at IS NULL AND t.happened_at BETWEEN ? AND ?), 0) AS spent_minor
       FROM budgets b WHERE b.id = ? AND b.deleted_at IS NULL`,
      range.start,
      range.end,
      id,
    );
    const limit = row?.limit_minor ?? budget.amount;
    const spent = row?.spent_minor ?? 0;
    const percent = limit > 0 ? (spent / limit) * 100 : 0;
    return {
      budget,
      limit,
      spent,
      percent,
      status: healthStatus(percent),
    };
  }

  async function count(): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM budgets WHERE deleted_at IS NULL',
    );
    return row?.count ?? 0;
  }

  return { listActive, get, spentFor, create, update, softDelete, health, count };
}

export type BudgetsRepository = ReturnType<typeof createBudgetsRepository>;
