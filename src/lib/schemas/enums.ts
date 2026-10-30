export const WALLET_TYPES = ['cash', 'bank', 'credit_card', 'upi', 'digital'] as const;
export type WalletType = (typeof WALLET_TYPES)[number];

export const TX_KINDS = ['expense', 'income', 'transfer'] as const;
export type TxKind = (typeof TX_KINDS)[number];

export const CATEGORY_KINDS = ['expense', 'income'] as const;
export type CategoryKind = (typeof CATEGORY_KINDS)[number];

export const BUDGET_PERIODS = ['weekly', 'monthly', 'custom'] as const;
export type BudgetPeriod = (typeof BUDGET_PERIODS)[number];

export const RECURRING_FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly', 'custom'] as const;
export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export const TX_STATUSES = ['pending', 'confirmed', 'cleared'] as const;
export type TxStatus = (typeof TX_STATUSES)[number];
