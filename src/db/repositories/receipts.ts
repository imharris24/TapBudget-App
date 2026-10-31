import type { DbProvider } from '../client';
import { newId } from '@/lib/id';
import { nowMs } from '@/lib/date';
import { syncDelete, syncUpsert } from '../sync-outbox';
import type { CreateReceiptInput, UpdateReceiptInput } from '@/lib/schemas';

export interface Receipt {
  id: string;
  transactionId: string | null;
  uri: string;
  mimeType: string | null;
  ocrText: string | null;
  amount: number | null;
  merchant: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

interface ReceiptRow {
  id: string;
  transaction_id: string | null;
  uri: string;
  mime_type: string | null;
  ocr_text: string | null;
  amount: number | null;
  merchant: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

const RECEIPT_COLUMNS = `id, transaction_id, uri, mime_type, ocr_text, amount, merchant, created_at, updated_at, deleted_at`;

function mapReceipt(row: ReceiptRow): Receipt {
  return {
    id: row.id,
    transactionId: row.transaction_id,
    uri: row.uri,
    mimeType: row.mime_type,
    ocrText: row.ocr_text,
    amount: row.amount,
    merchant: row.merchant,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function createReceiptsRepository(provider: DbProvider) {
  async function get(id: string): Promise<Receipt | null> {
    const db = await provider();
    const row = await db.getFirstAsync<ReceiptRow>(
      `SELECT ${RECEIPT_COLUMNS} FROM receipts WHERE id = ? AND deleted_at IS NULL`,
      id,
    );
    return row ? mapReceipt(row) : null;
  }

  async function attach(input: CreateReceiptInput): Promise<Receipt> {
    const db = await provider();
    const now = nowMs();
    const id = newId();
    await db.runAsync(
      `INSERT INTO receipts (id, transaction_id, uri, mime_type, ocr_text, amount, merchant, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      id,
      input.transactionId ?? null,
      input.uri,
      input.mimeType ?? null,
      input.ocrText ?? null,
      input.amount ?? null,
      input.merchant ?? null,
      now,
      now,
    );
    const created = await get(id);
    if (!created) {
      throw new Error('Failed to attach receipt');
    }
    await syncUpsert('receipts', created as unknown as Record<string, unknown>);
    return created;
  }

  async function update(input: UpdateReceiptInput): Promise<Receipt> {
    const db = await provider();
    const existing = await get(input.id);
    if (!existing) {
      throw new Error('Receipt not found');
    }
    const now = nowMs();
    await db.runAsync(
      `UPDATE receipts SET transaction_id = ?, uri = ?, mime_type = ?, ocr_text = ?, amount = ?, merchant = ?, updated_at = ? WHERE id = ?`,
      input.transactionId !== undefined ? input.transactionId : existing.transactionId,
      input.uri ?? existing.uri,
      input.mimeType !== undefined ? input.mimeType : existing.mimeType,
      input.ocrText !== undefined ? input.ocrText : existing.ocrText,
      input.amount !== undefined ? input.amount : existing.amount,
      input.merchant !== undefined ? input.merchant : existing.merchant,
      now,
      input.id,
    );
    const updated = await get(input.id);
    if (!updated) {
      throw new Error('Receipt not found after update');
    }
    await syncUpsert('receipts', updated as unknown as Record<string, unknown>);
    return updated;
  }

  async function listByTransaction(transactionId: string): Promise<Receipt[]> {
    const db = await provider();
    const rows = await db.getAllAsync<ReceiptRow>(
      `SELECT ${RECEIPT_COLUMNS} FROM receipts WHERE transaction_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
      transactionId,
    );
    return rows.map(mapReceipt);
  }

  async function listAll(): Promise<Receipt[]> {
    const db = await provider();
    const rows = await db.getAllAsync<ReceiptRow>(
      `SELECT ${RECEIPT_COLUMNS} FROM receipts WHERE deleted_at IS NULL ORDER BY created_at DESC`,
    );
    return rows.map(mapReceipt);
  }

  async function detach(id: string): Promise<void> {
    const db = await provider();
    const now = nowMs();
    await db.runAsync(
      'UPDATE receipts SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id,
    );
    await syncDelete('receipts', id, now, now);
  }

  return { get, attach, update, detach, listByTransaction, listAll };
}

export type ReceiptsRepository = ReturnType<typeof createReceiptsRepository>;
