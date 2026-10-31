import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import type { CreateWalletInput, UpdateWalletInput, WalletType } from '@/lib/schemas';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  icon: string | null;
  color: string | null;
  currency: string;
  openingBalance: number;
  isArchived: boolean;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface WalletBalance extends Wallet {
  balance: number;
}

interface WalletRow {
  id: string;
  name: string;
  type: WalletType;
  icon: string | null;
  color: string | null;
  currency: string;
  opening_balance: number;
  is_archived: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

interface WalletBalanceRow extends WalletRow {
  balance: number;
}

const WALLET_COLUMNS = `id, name, type, icon, color, currency, opening_balance, is_archived, sort_order, created_at, updated_at, deleted_at`;

const WALLET_BALANCE_SELECT = `
SELECT w.*,
  w.opening_balance
  + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.wallet_id = w.id AND t.kind = 'income' AND t.deleted_at IS NULL), 0)
  - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.wallet_id = w.id AND t.kind = 'expense' AND t.deleted_at IS NULL), 0)
  + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.transfer_wallet_id = w.id AND t.kind = 'transfer' AND t.deleted_at IS NULL), 0)
  - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.wallet_id = w.id AND t.kind = 'transfer' AND t.deleted_at IS NULL), 0)
  AS balance
FROM wallets w
WHERE w.deleted_at IS NULL`;

function mapWallet(row: WalletRow): Wallet {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    currency: row.currency,
    openingBalance: row.opening_balance,
    isArchived: row.is_archived === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

function mapWalletBalance(row: WalletBalanceRow): WalletBalance {
  return { ...mapWallet(row), balance: row.balance };
}

export function createWalletsRepository(provider: DbProvider) {
  async function list(options?: { includeArchived?: boolean }): Promise<WalletBalance[]> {
    const db = await provider();
    const includeArchived = options?.includeArchived ?? false;
    const rows = await db.getAllAsync<WalletBalanceRow>(
      `${WALLET_BALANCE_SELECT}${includeArchived ? '' : ' AND w.is_archived = 0'} ORDER BY w.sort_order, w.created_at`,
    );
    return rows.map(mapWalletBalance);
  }

  async function get(id: string): Promise<Wallet | null> {
    const db = await provider();
    const row = await db.getFirstAsync<WalletRow>(
      `SELECT ${WALLET_COLUMNS} FROM wallets WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapWallet(row) : null;
  }

  async function getWithBalance(id: string): Promise<WalletBalance | null> {
    const db = await provider();
    const row = await db.getFirstAsync<WalletBalanceRow>(
      `${WALLET_BALANCE_SELECT} AND w.id = ?`,
      id,
    );
    return row ? mapWalletBalance(row) : null;
  }

  async function create(input: CreateWalletInput): Promise<Wallet> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    await db.runAsync(
      `INSERT INTO wallets (id, name, type, icon, color, currency, opening_balance, is_archived, sort_order, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      input.name,
      input.type,
      input.icon ?? null,
      input.color ?? null,
      input.currency ?? 'USD',
      input.openingBalance ?? 0,
      0,
      0,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to create wallet');
    }
    await syncUpsert('wallets', created as unknown as Record<string, unknown>);
    return created;
  }

  async function update(input: UpdateWalletInput): Promise<Wallet> {
    const db = await provider();
    const now = nowMs();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Wallet not found');
    }
    await db.runAsync(
      `UPDATE wallets SET name = ?, type = ?, icon = ?, color = ?, currency = ?, opening_balance = ?, is_archived = ?, sort_order = ?, updated_at = ?
       WHERE id = ?`,
      input.name ?? existing.name,
      input.type ?? existing.type,
      input.icon !== undefined ? input.icon : existing.icon,
      input.color !== undefined ? input.color : existing.color,
      input.currency ?? existing.currency,
      input.openingBalance ?? existing.openingBalance,
      input.isArchived !== undefined ? (input.isArchived ? 1 : 0) : existing.isArchived ? 1 : 0,
      input.sortOrder ?? existing.sortOrder,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Wallet not found after update');
    }
    await syncUpsert('wallets', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function setArchived(id: string, archived: boolean): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE wallets SET is_archived = ?, updated_at = ? WHERE id = ?',
      archived ? 1 : 0,
      now,
      id,
    );
    const updated = await get(id);
    if (updated) {
      await syncUpsert('wallets', updated as unknown as Record<string, unknown>);
    }
  }

  async function archive(id: string): Promise<void> {
    await setArchived(id, true);
  }

  async function unarchive(id: string): Promise<void> {
    await setArchived(id, false);
  }

  async function softDelete(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE wallets SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    await syncDelete('wallets', id, now, now);
  }

  async function totalBalance(): Promise<number> {
    const wallets = await list({ includeArchived: false });
    return wallets.reduce((sum, w) => sum + w.balance, 0);
  }

  async function balanceFor(id: string): Promise<number> {
    const wallet = await getWithBalance(id);
    return wallet?.balance ?? 0;
  }

  async function count(): Promise<number> {
    const db = await provider();
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM wallets WHERE deleted_at IS NULL AND is_archived = 0',
    );
    return row?.count ?? 0;
  }

  return {
    list,
    get,
    getWithBalance,
    create,
    update,
    archive,
    unarchive,
    setArchived,
    softDelete,
    totalBalance,
    balanceFor,
    count,
  };
}

export type WalletsRepository = ReturnType<typeof createWalletsRepository>;
