export const walletKeys = {
  all: ['wallets'] as const,
  list: (includeArchived: boolean) => ['wallets', 'list', includeArchived] as const,
  one: (id: string) => ['wallets', 'one', id] as const,
  total: ['wallets', 'total'] as const,
};

export const categoryKeys = {
  all: ['categories'] as const,
  list: (kind: string) => ['categories', 'list', kind] as const,
  one: (id: string) => ['categories', 'one', id] as const,
};

export const transactionKeys = {
  all: ['transactions'] as const,
  list: (filterKey: string) => ['transactions', 'list', filterKey] as const,
  one: (id: string) => ['transactions', 'one', id] as const,
};

export const budgetKeys = {
  all: ['budgets'] as const,
  list: () => ['budgets', 'list'] as const,
  one: (id: string) => ['budgets', 'one', id] as const,
  health: (id: string) => ['budgets', 'health', id] as const,
  healthList: () => ['budgets', 'health-list'] as const,
};

export const goalKeys = {
  all: ['goals'] as const,
  list: () => ['goals', 'list'] as const,
  one: (id: string) => ['goals', 'one', id] as const,
  progress: (id: string) => ['goals', 'progress', id] as const,
};

export const insightKeys = {
  all: ['insights'] as const,
  summary: (rangeKey: string) => ['insights', 'summary', rangeKey] as const,
  breakdown: (rangeKey: string) => ['insights', 'breakdown', rangeKey] as const,
  trend: (rangeKey: string, granularity: string) =>
    ['insights', 'trend', rangeKey, granularity] as const,
};

export const recurringKeys = {
  all: ['recurring'] as const,
  list: () => ['recurring', 'list'] as const,
  one: (id: string) => ['recurring', 'one', id] as const,
};

export const receiptKeys = {
  all: ['receipts'] as const,
  list: () => ['receipts', 'list'] as const,
  byTransaction: (transactionId: string) => ['receipts', 'transaction', transactionId] as const,
  one: (id: string) => ['receipts', 'one', id] as const,
};

export const settingsKeys = {
  all: ['settings'] as const,
  entitlement: ['settings', 'premium'] as const,
  entitlementStatus: ['settings', 'premium-status'] as const,
};

export const paymentKeys = {
  all: ['payments'] as const,
  products: ['payments', 'products'] as const,
};

export const syncKeys = {
  all: ['sync'] as const,
  status: ['sync', 'status'] as const,
};

export const widgetKeys = {
  all: ['widget'] as const,
  payload: ['widget', 'payload'] as const,
};
