import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import { computeNextRun } from '@/lib/recurring';
import type {
  CreateRecurringInput,
  RecurringFrequency,
  TxKind,
  UpdateRecurringInput,
} from '@/lib/schemas';

export interface RecurringTransaction {
  id: string;
  walletId: string;
  categoryId: string | null;
  amount: number;
  kind: TxKind;
  frequency: RecurringFrequency;
  interval: number;
  dayOfWeek: number | null;
  dayOfMonth: number | null;
  startOn: number;
  endOn: number | null;
  nextRunAt: number | null;
  reminderDays: number;
  note: string | null;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

interface RecurringRow {
  id: string;
  wallet_id: string;
  category_id: string | null;
  amount: number;
  kind: TxKind;
  frequency: RecurringFrequency;
  interval: number;
  day_of_week: number | null;
  day_of_month: number | null;
  start_on: number;
  end_on: number | null;
  next_run_at: number | null;
  reminder_days: number;
  note: string | null;
  is_active: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

const RECURRING_COLUMNS = `id, wallet_id, category_id, amount, kind, frequency, interval, day_of_week, day_of_month, start_on, end_on, next_run_at, reminder_days, note, is_active, created_at, updated_at, deleted_at`;

function mapRecurring(row: RecurringRow): RecurringTransaction {
  return {
    id: row.id,
    walletId: row.wallet_id,
    categoryId: row.category_id,
    amount: row.amount,
    kind: row.kind,
    frequency: row.frequency,
    interval: row.interval,
    dayOfWeek: row.day_of_week,
    dayOfMonth: row.day_of_month,
    startOn: row.start_on,
    endOn: row.end_on,
    nextRunAt: row.next_run_at,
    reminderDays: row.reminder_days,
    note: row.note,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function createRecurringRepository(provider: DbProvider) {
  async function list(): Promise<RecurringTransaction[]> {
    const db = await provider();
    const rows = await db.getAllAsync<RecurringRow>(
      `SELECT ${RECURRING_COLUMNS} FROM recurring_transactions WHERE deleted_at IS NULL ORDER BY next_run_at IS NULL, next_run_at, created_at`,
    );
    return rows.map(mapRecurring);
  }

  async function get(id: string): Promise<RecurringTransaction | null> {
    const db = await provider();
    const row = await db.getFirstAsync<RecurringRow>(
      `SELECT ${RECURRING_COLUMNS} FROM recurring_transactions WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapRecurring(row) : null;
  }

  async function dueJobs(now = nowMs()): Promise<RecurringTransaction[]> {
    const db = await provider();
    const rows = await db.getAllAsync<RecurringRow>(
      `SELECT ${RECURRING_COLUMNS} FROM recurring_transactions
       WHERE deleted_at IS NULL AND is_active = 1 AND next_run_at IS NOT NULL AND next_run_at <= ?
       ORDER BY next_run_at`,
      now,
    );
    return rows.map(mapRecurring);
  }

  async function create(input: CreateRecurringInput): Promise<RecurringTransaction> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    const nextRunAt = computeNextRun({ ...input, interval: input.interval ?? 1 }, input.startOn);
    await db.runAsync(
      `INSERT INTO recurring_transactions (id, wallet_id, category_id, amount, kind, frequency, interval, day_of_week, day_of_month, start_on, end_on, next_run_at, reminder_days, note, is_active, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, NULL)`,
      id,
      input.walletId,
      input.categoryId ?? null,
      input.amount,
      input.kind,
      input.frequency,
      input.interval ?? 1,
      input.dayOfWeek ?? null,
      input.dayOfMonth ?? null,
      input.startOn,
      input.endOn ?? null,
      nextRunAt,
      input.reminderDays ?? 0,
      input.note ?? null,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create recurring transaction');
    }
    await syncUpsert('recurring_transactions', created as unknown as Record<string, unknown>);
    return created;
  }

  async function update(input: UpdateRecurringInput): Promise<RecurringTransaction> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Recurring transaction not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE recurring_transactions SET wallet_id = ?, category_id = ?, amount = ?, kind = ?, frequency = ?, interval = ?, day_of_week = ?, day_of_month = ?, start_on = ?, end_on = ?, reminder_days = ?, note = ?, is_active = ?, updated_at = ? WHERE id = ?`,
      input.walletId ?? existing.walletId,
      input.categoryId !== undefined ? input.categoryId : existing.categoryId,
      input.amount ?? existing.amount,
      input.kind ?? existing.kind,
      input.frequency ?? existing.frequency,
      input.interval ?? existing.interval,
      input.dayOfWeek !== undefined ? input.dayOfWeek : existing.dayOfWeek,
      input.dayOfMonth !== undefined ? input.dayOfMonth : existing.dayOfMonth,
      input.startOn ?? existing.startOn,
      input.endOn !== undefined ? input.endOn : existing.endOn,
      input.reminderDays !== undefined ? input.reminderDays : existing.reminderDays,
      input.note !== undefined ? input.note : existing.note,
      input.isActive !== undefined ? (input.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Recurring transaction not found after update');
    }
    await syncUpsert('recurring_transactions', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE recurring_transactions SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    await syncDelete('recurring_transactions', id, now, now);
  }

  async function advanceNextRun(id: string, referenceMs = nowMs()): Promise<void> {
    const db = await provider();
    const rule = await get(id);
    if (!rule) {
      return;
    }
    let next = rule.nextRunAt ?? rule.startOn;
    let guard = 0;
    while (next <= referenceMs && guard < 1000) {
      next = computeNextRun(rule, next);
      guard += 1;
    }
    await db.runAsync(
      'UPDATE recurring_transactions SET next_run_at = ?, updated_at = ? WHERE id = ?',
      next,
      nowMs(),
      id,
    );
    const updated = await get(id);
    if (updated) {
      await syncUpsert('recurring_transactions', updated as unknown as Record<string, unknown>);
    }
  }

  async function skipOccurrence(id: string): Promise<void> {
    const db = await provider();
    const rule = await get(id);
    if (!rule) {
      return;
    }
    const base = rule.nextRunAt ?? rule.startOn;
    const next = computeNextRun(rule, base);
    await db.runAsync(
      'UPDATE recurring_transactions SET next_run_at = ?, updated_at = ? WHERE id = ?',
      next,
      nowMs(),
      id,
    );
    const updated = await get(id);
    if (updated) {
      await syncUpsert('recurring_transactions', updated as unknown as Record<string, unknown>);
    }
  }

  async function deactivate(id: string): Promise<void> {
    const db = await provider();
    await db.runAsync(
      'UPDATE recurring_transactions SET is_active = 0, updated_at = ? WHERE id = ?',
      nowMs(),
      id,
    );
    const updated = await get(id);
    if (updated) {
      await syncUpsert('recurring_transactions', updated as unknown as Record<string, unknown>);
    }
  }

  return {
    list,
    get,
    dueJobs,
    create,
    update,
    softDelete,
    advanceNextRun,
    skipOccurrence,
    deactivate,
  };
}

export type RecurringRepository = ReturnType<typeof createRecurringRepository>;
