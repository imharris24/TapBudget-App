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
