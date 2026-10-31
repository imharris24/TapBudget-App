export type SyncTable =
  | 'wallets'
  | 'categories'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'recurring_transactions'
  | 'receipts';

export type SyncOperation = 'upsert' | 'delete';

export interface SyncOp {
  table: SyncTable;
  operation: SyncOperation;
  recordId: string;
  updatedAt: number;
  deletedAt: number | null;
  ciphertext: string;
}

export interface PushRequest {
  userId: string;
  ops: SyncOp[];
}

export interface PushResponse {
  applied: number;
}

export interface PullRecord {
  table: SyncTable;
  recordId: string;
  updatedAt: number;
  deletedAt: number | null;
  ciphertext: string;
}

export interface PullResponse {
  records: PullRecord[];
  nextCursor: number;
}

export interface EntitlementState {
  isPro: boolean;
  productId: string | null;
  expiresAt: number | null;
  updatedAt: number;
}

export interface EntitlementRequest {
  userId: string;
  isPro: boolean;
  productId?: string | null;
  expiresAt?: number | null;
  source?: string;
}

export interface BackupRequest {
  userId: string;
  ciphertext: string;
}

export interface RestoreResponse {
  ciphertext: string;
}

export interface Env {
  DB: D1Database;
  SYNC: DurableObjectNamespace;
  SYNC_API_TOKEN?: string;
  WEBHOOK_SECRET?: string;
}
