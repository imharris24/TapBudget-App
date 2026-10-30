import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { transactionsRepository } from '@/db/repositories';
import type { CreateTransactionInput, TransactionFilter, TxKind, UpdateTransactionInput } from '@/lib/schemas';
import { transactionKeys, walletKeys } from './keys';

export function useTransactions(filter: TransactionFilter = {}) {
  return useQuery({
    queryKey: transactionKeys.list(JSON.stringify(filter)),
    queryFn: () => transactionsRepository.list(filter),
  });
}

export function useTransaction(id: string | null) {
  return useQuery({
    queryKey: transactionKeys.one(id ?? ''),
    queryFn: () => (id ? transactionsRepository.get(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTransactionInput) => transactionsRepository.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateTransactionInput) => transactionsRepository.update(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionsRepository.softDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}

export function useQuickAddTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      walletId: string;
      amount: number;
      kind: TxKind;
      categoryId?: string | null;
      note?: string | null;
      happenedAt?: number;
      currency?: string;
    }) =>
      transactionsRepository.create({
        walletId: input.walletId,
        amount: input.amount,
        kind: input.kind,
        categoryId: input.categoryId ?? null,
        note: input.note ?? null,
        happenedAt: input.happenedAt ?? Date.now(),
        currency: input.currency ?? 'USD',
        tags: [],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}
