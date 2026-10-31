import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import type { CreateGoalInput, UpdateGoalInput } from '@/lib/schemas';

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  monthlyTarget: number | null;
  targetDate: number | null;
  walletId: string | null;
  icon: string | null;
  color: string | null;
  achievedAt: number | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface GoalProgress {
  goal: Goal;
  percent: number;
  remaining: number;
  isAchieved: boolean;
}

interface GoalRow {
  id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  monthly_target: number | null;
  target_date: number | null;
  wallet_id: string | null;
  icon: string | null;
  color: string | null;
  achieved_at: number | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

const GOAL_COLUMNS = `id, name, target_amount, saved_amount, monthly_target, target_date, wallet_id, icon, color, achieved_at, created_at, updated_at, deleted_at`;

function mapGoal(row: GoalRow): Goal {
  return {
    id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    savedAmount: row.saved_amount,
    monthlyTarget: row.monthly_target,
    targetDate: row.target_date,
    walletId: row.wallet_id,
    icon: row.icon,
    color: row.color,
    achievedAt: row.achieved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function createGoalsRepository(provider: DbProvider) {
  async function list(): Promise<Goal[]> {
    const db = await provider();
    const rows = await db.getAllAsync<GoalRow>(
      `SELECT ${GOAL_COLUMNS} FROM goals WHERE deleted_at IS NULL ORDER BY created_at`,
    );
    return rows.map(mapGoal);
  }

  async function get(id: string): Promise<Goal | null> {
    const db = await provider();
    const row = await db.getFirstAsync<GoalRow>(
      `SELECT ${GOAL_COLUMNS} FROM goals WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapGoal(row) : null;
  }

  async function create(input: CreateGoalInput): Promise<Goal> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    await db.runAsync(
      `INSERT INTO goals (id, name, target_amount, saved_amount, monthly_target, target_date, wallet_id, icon, color, achieved_at, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?, NULL, ?, ?, NULL)`,
      id,
      input.name,
      input.targetAmount,
      input.monthlyTarget ?? null,
      input.targetDate ?? null,
      input.walletId ?? null,
      input.icon ?? null,
      input.color ?? null,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create goal');
    }
    await syncUpsert('goals', created as unknown as Record<string, unknown>);
    return created;
  }

  async function update(input: UpdateGoalInput): Promise<Goal> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Goal not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE goals SET name = ?, target_amount = ?, saved_amount = ?, monthly_target = ?, target_date = ?, wallet_id = ?, icon = ?, color = ?, achieved_at = ?, updated_at = ? WHERE id = ?`,
      input.name ?? existing.name,
      input.targetAmount ?? existing.targetAmount,
      input.savedAmount ?? existing.savedAmount,
      input.monthlyTarget !== undefined ? input.monthlyTarget : existing.monthlyTarget,
      input.targetDate !== undefined ? input.targetDate : existing.targetDate,
      input.walletId !== undefined ? input.walletId : existing.walletId,
      input.icon !== undefined ? input.icon : existing.icon,
      input.color !== undefined ? input.color : existing.color,
      input.savedAmount !== undefined && input.savedAmount >= existing.targetAmount
        ? now
        : existing.achievedAt,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Goal not found after update');
    }
    await syncUpsert('goals', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function contribute(id: string, amount: number): Promise<Goal> {
    const db = await provider();
    const goal = await get(id);
    if (!goal) {
      throw new Error('Goal not found');
    }
    const newSaved = goal.savedAmount + amount;
    const now = nowMs();
    await db.runAsync(
      'UPDATE goals SET saved_amount = ?, achieved_at = ?, updated_at = ? WHERE id = ?',
      newSaved,
      newSaved >= goal.targetAmount ? now : goal.achievedAt,
      now,
      id,
    );
    const updated = await get(id);
    if (!updated) {
      throw new Error('Goal not found after contribution');
    }
    await syncUpsert('goals', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function withdraw(id: string, amount: number): Promise<Goal> {
    const db = await provider();
    const goal = await get(id);
    if (!goal) {
      throw new Error('Goal not found');
    }
    const newSaved = Math.max(0, goal.savedAmount - amount);
    const now = nowMs();
    await db.runAsync(
      'UPDATE goals SET saved_amount = ?, updated_at = ? WHERE id = ?',
      newSaved,
      now,
      id,
    );
    const updated = await get(id);
    if (!updated) {
      throw new Error('Goal not found after withdrawal');
    }
    await syncUpsert('goals', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function markAchieved(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE goals SET achieved_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    const updated = await get(id);
    if (updated) {
      await syncUpsert('goals', updated as unknown as Record<string, unknown>);
    }
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync('UPDATE goals SET deleted_at = ?, updated_at = ? WHERE id = ?', now, now, id);
    await syncDelete('goals', id, now, now);
  }

  async function progress(id: string): Promise<GoalProgress | null> {
    const goal = await get(id);
    if (!goal) {
      return null;
    }
    const percent = goal.targetAmount > 0 ? (goal.savedAmount / goal.targetAmount) * 100 : 0;
    return {
      goal,
      percent,
      remaining: Math.max(0, goal.targetAmount - goal.savedAmount),
      isAchieved: goal.savedAmount >= goal.targetAmount,
    };
  }

  async function count(): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM goals WHERE deleted_at IS NULL',
    );
    return row?.count ?? 0;
  }

  return {
    list,
    get,
    create,
    update,
    contribute,
    withdraw,
    markAchieved,
    softDelete,
    progress,
    count,
  };
}

export type GoalsRepository = ReturnType<typeof createGoalsRepository>;
