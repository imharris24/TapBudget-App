export type SyncTable =
  | 'wallets'
  | 'categories'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'recurring_transactions'
  | 'receipts';

export const SYNC_TABLES: readonly SyncTable[] = [
  'wallets',
  'categories',
  'transactions',
  'budgets',
  'goals',
  'recurring_transactions',
  'receipts',
];

export interface SyncTableMeta {
  table: string;
  columns: readonly string[];
  booleanColumns: readonly string[];
  jsonColumns: readonly string[];
}

export const SYNC_TABLE_META: Record<SyncTable, SyncTableMeta> = {
  wallets: {
    table: 'wallets',
    columns: [
      'id',
      'name',
      'type',
      'icon',
      'color',
      'currency',
      'opening_balance',
      'is_archived',
      'sort_order',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: ['is_archived'],
    jsonColumns: [],
  },
  categories: {
    table: 'categories',
    columns: [
      'id',
      'name',
      'icon',
      'color',
      'kind',
      'is_default',
      'sort_order',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: ['is_default'],
    jsonColumns: [],
  },
  transactions: {
    table: 'transactions',
    columns: [
      'id',
      'wallet_id',
      'category_id',
      'amount',
      'kind',
      'transfer_wallet_id',
      'currency',
      'note',
      'tags',
      'happened_at',
      'recurring_id',
      'receipt_id',
      'status',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: [],
    jsonColumns: ['tags'],
  },
  budgets: {
    table: 'budgets',
    columns: [
      'id',
      'category_id',
      'wallet_id',
      'period',
      'amount',
      'rollover',
      'starts_on',
      'ends_on',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: ['rollover'],
    jsonColumns: [],
  },
  goals: {
    table: 'goals',
    columns: [
      'id',
      'name',
      'target_amount',
      'saved_amount',
      'monthly_target',
      'target_date',
      'wallet_id',
      'icon',
      'color',
      'achieved_at',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: [],
    jsonColumns: [],
  },
  recurring_transactions: {
    table: 'recurring_transactions',
    columns: [
      'id',
      'wallet_id',
      'category_id',
      'amount',
      'kind',
      'frequency',
      'interval',
      'day_of_week',
      'day_of_month',
      'start_on',
      'end_on',
      'next_run_at',
      'reminder_days',
      'note',
      'is_active',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: ['is_active'],
    jsonColumns: [],
  },
  receipts: {
    table: 'receipts',
    columns: [
      'id',
      'transaction_id',
      'uri',
      'mime_type',
      'ocr_text',
      'amount',
      'merchant',
      'created_at',
      'updated_at',
      'deleted_at',
    ],
    booleanColumns: [],
    jsonColumns: [],
  },
};

export function isSyncTable(value: string): value is SyncTable {
  return (SYNC_TABLES as readonly string[]).includes(value);
}
