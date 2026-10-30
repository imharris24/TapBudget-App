import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { transactionsRepository, walletsRepository } from '@/db/repositories';
import type { CreateWalletInput, UpdateWalletInput } from '@/lib/schemas';
import { transactionKeys, walletKeys } from './keys';

export function useWallets(includeArchived = false) {
  return useQuery({
    queryKey: walletKeys.list(includeArchived),
    queryFn: () => walletsRepository.list({ includeArchived }),
  });
}

export function useWallet(id: string | null) {
  return useQuery({
    queryKey: walletKeys.one(id ?? ''),
    queryFn: () => (id ? walletsRepository.getWithBalance(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useTotalBalance() {
  return useQuery({
    queryKey: walletKeys.total,
    queryFn: () => walletsRepository.totalBalance(),
  });
}

export function useCreateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWalletInput) => walletsRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: walletKeys.all }),
  });
}

export function useUpdateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWalletInput) => walletsRepository.update(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: walletKeys.all }),
  });
}

export function useArchiveWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      walletsRepository.setArchived(id, archived),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: walletKeys.all }),
  });
}

export function useTransfer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      fromWalletId: string;
      toWalletId: string;
      amount: number;
      currency?: string;
      note?: string | null;
      happenedAt?: number;
      tags?: string[];
    }) => transactionsRepository.createTransfer(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}
