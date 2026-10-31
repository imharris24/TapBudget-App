import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import type {
  CreateTransactionInput,
  TransactionFilter,
  TxKind,
  TxStatus,
  UpdateTransactionInput,
} from '@/lib/schemas';

export interface Transaction {
  id: string;
  walletId: string;
  categoryId: string | null;
  amount: number;
  kind: TxKind;
  transferWalletId: string | null;
  currency: string;
  note: string | null;
  tags: string[];
  happenedAt: number;
  recurringId: string | null;
  receiptId: string | null;
  status: TxStatus;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface TransferPair {
  transfer: Transaction;
}

interface TransactionRow {
  id: string;
  wallet_id: string;
  category_id: string | null;
  amount: number;
  kind: TxKind;
  transfer_wallet_id: string | null;
  currency: string;
  note: string | null;
  tags: string | null;
  happened_at: number;
  recurring_id: string | null;
  receipt_id: string | null;
  status: TxStatus;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

const TX_COLUMNS = `id, wallet_id, category_id, amount, kind, transfer_wallet_id, currency, note, tags, happened_at, recurring_id, receipt_id, status, created_at, updated_at, deleted_at`;

function mapTransaction(row: TransactionRow): Transaction {
  let tags: string[] = [];
  if (row.tags) {
    try {
      const parsed: unknown = JSON.parse(row.tags);
      if (Array.isArray(parsed)) {
        tags = parsed.filter((t): t is string => typeof t === 'string');
      }
    } catch {
      tags = [];
    }
  }
  return {
    id: row.id,
    walletId: row.wallet_id,
    categoryId: row.category_id,
    amount: row.amount,
    kind: row.kind,
    transferWalletId: row.transfer_wallet_id,
    currency: row.currency,
    note: row.note,
    tags,
    happenedAt: row.happened_at,
    recurringId: row.recurring_id,
    receiptId: row.receipt_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function buildFilterWhere(filter: TransactionFilter): {
  where: string;
  params: (string | number)[];
} {
  const clauses: string[] = ['deleted_at IS NULL'];
  const params: (string | number)[] = [];
  if (filter.walletId) {
    clauses.push('wallet_id = ?');
    params.push(filter.walletId);
  }
  if (filter.categoryId) {
    clauses.push('category_id = ?');
    params.push(filter.categoryId);
  }
  if (filter.kind) {
    clauses.push('kind = ?');
    params.push(filter.kind);
  }
  if (filter.search && filter.search.trim()) {
    clauses.push('(note LIKE ? OR id LIKE ?)');
    const search = `%${filter.search.trim()}%`;
    params.push(search, search);
  }
  if (filter.tags && filter.tags.length > 0) {
    for (const tag of filter.tags) {
      clauses.push('tags LIKE ?');
      params.push(`%"${tag}"%`);
    }
  }
  if (filter.start !== undefined) {
    clauses.push('happened_at >= ?');
    params.push(filter.start);
  }
  if (filter.end !== undefined) {
    clauses.push('happened_at <= ?');
    params.push(filter.end);
  }
  return { where: clauses.join(' AND '), params };
}

export function createTransactionsRepository(provider: DbProvider) {
  async function list(filter: TransactionFilter = {}): Promise<Transaction[]> {
    const db = await provider();
    const { where, params } = buildFilterWhere(filter);
    const sql = `SELECT ${TX_COLUMNS} FROM transactions WHERE ${where} ORDER BY happened_at DESC, created_at DESC`;
    const rows =
      filter.limit !== undefined
        ? await db.getAllAsync<TransactionRow>(
            `${sql} LIMIT ? OFFSET ?`,
            ...params,
            filter.limit,
            filter.offset ?? 0,
          )
        : await db.getAllAsync<TransactionRow>(sql, ...params);
    return rows.map(mapTransaction);
  }

  async function get(id: string): Promise<Transaction | null> {
    const db = await provider();
    const row = await db.getFirstAsync<TransactionRow>(
      `SELECT ${TX_COLUMNS} FROM transactions WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapTransaction(row) : null;
  }

  async function create(input: CreateTransactionInput): Promise<Transaction> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    await db.runAsync(
      `INSERT INTO transactions (id, wallet_id, category_id, amount, kind, transfer_wallet_id, currency, note, tags, happened_at, recurring_id, receipt_id, status, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      input.walletId,
      input.categoryId ?? null,
      input.amount,
      input.kind,
      input.transferWalletId ?? null,
      input.currency ?? 'USD',
      input.note ?? null,
      JSON.stringify(input.tags ?? []),
      input.happenedAt,
      input.recurringId ?? null,
      input.receiptId ?? null,
      input.status ?? 'confirmed',
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create transaction');
    }
    await syncUpsert('transactions', created as unknown as Record<string, unknown>);
    return created;
  }

  async function createTransfer(input: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    currency?: string;
    note?: string | null;
    happenedAt?: number;
    tags?: string[];
  }): Promise<TransferPair> {
    const db = await provider();
    const now = nowMs();
    const happenedAt = input.happenedAt ?? now;
    const currency = input.currency ?? 'USD';
    const tags = input.tags ?? [];
    const id = newId();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO transactions (id, wallet_id, category_id, amount, kind, transfer_wallet_id, currency, note, tags, happened_at, recurring_id, receipt_id, status, created_at, updated_at, deleted_at)
         VALUES (?, ?, NULL, ?, 'transfer', ?, ?, ?, ?, ?, NULL, NULL, 'confirmed', ?, ?, NULL)`,
        id,
        input.fromWalletId,
        input.amount,
        input.toWalletId,
        currency,
        input.note ?? null,
        JSON.stringify(tags),
        happenedAt,
        now,
        now,
      );
    });
    const transfer = await get(id);
    if (!transfer) {
      throw new Error('Failed to create transfer');
    }
    await syncUpsert('transactions', transfer as unknown as Record<string, unknown>);
    return { transfer };
  }

  async function update(input: UpdateTransactionInput): Promise<Transaction> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Transaction not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE transactions SET wallet_id = ?, category_id = ?, amount = ?, kind = ?, transfer_wallet_id = ?, currency = ?, note = ?, tags = ?, happened_at = ?, recurring_id = ?, receipt_id = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      input.walletId ?? existing.walletId,
      input.categoryId !== undefined ? input.categoryId : existing.categoryId,
      input.amount ?? existing.amount,
      input.kind ?? existing.kind,
      input.transferWalletId !== undefined ? input.transferWalletId : existing.transferWalletId,
      input.currency ?? existing.currency,
      input.note !== undefined ? input.note : existing.note,
      JSON.stringify(input.tags ?? existing.tags),
      input.happenedAt ?? existing.happenedAt,
      input.recurringId !== undefined ? input.recurringId : existing.recurringId,
      input.receiptId !== undefined ? input.receiptId : existing.receiptId,
      input.status ?? existing.status,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Transaction not found after update');
    }
    await syncUpsert('transactions', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE transactions SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    await syncDelete('transactions', id, now, now);
  }

  async function sumByKind(kind: TxKind, range?: { start: number; end: number }): Promise<number> {
    const db = await provider();
    const row = range
      ? await db.getFirstAsync<{ total: number }>(
          'SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE kind = ? AND deleted_at IS NULL AND happened_at BETWEEN ? AND ?',
          kind,
          range.start,
          range.end,
        )
      : await db.getFirstAsync<{ total: number }>(
          'SELECT COALESCE(SUM(amount), 0) AS total FROM transactions WHERE kind = ? AND deleted_at IS NULL',
          kind,
        );
    return row?.total ?? 0;
  }

  async function categoryTotals(range?: {
    start: number;
    end: number;
  }): Promise<{ categoryId: string | null; total: number; count: number }[]> {
    const db = await provider();
    const rows = range
      ? await db.getAllAsync<{ category_id: string | null; total: number; count: number }>(
          'SELECT category_id, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM transactions WHERE kind = ? AND deleted_at IS NULL AND happened_at BETWEEN ? AND ? GROUP BY category_id ORDER BY total DESC',
          'expense',
          range.start,
          range.end,
        )
      : await db.getAllAsync<{ category_id: string | null; total: number; count: number }>(
          'SELECT category_id, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM transactions WHERE kind = ? AND deleted_at IS NULL GROUP BY category_id ORDER BY total DESC',
          'expense',
        );
    return rows.map((row) => ({
      categoryId: row.category_id,
      total: row.total,
      count: row.count,
    }));
  }

  async function count(): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM transactions WHERE deleted_at IS NULL',
    );
    return row?.count ?? 0;
  }

  return {
    list,
    get,
    create,
    createTransfer,
    update,
    softDelete,
    sumByKind,
    categoryTotals,
    count,
  };
}

export type TransactionsRepository = ReturnType<typeof createTransactionsRepository>;
