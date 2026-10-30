import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { goalsRepository } from '@/db/repositories';
import type { CreateGoalInput, UpdateGoalInput } from '@/lib/schemas';
import { goalKeys, transactionKeys, walletKeys } from './keys';

export function useGoals() {
  return useQuery({
    queryKey: goalKeys.list(),
    queryFn: () => goalsRepository.list(),
  });
}

export function useGoal(id: string | null) {
  return useQuery({
    queryKey: goalKeys.one(id ?? ''),
    queryFn: () => (id ? goalsRepository.get(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useGoalProgress(id: string | null) {
  return useQuery({
    queryKey: goalKeys.progress(id ?? ''),
    queryFn: () => (id ? goalsRepository.progress(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateGoalInput) => goalsRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.all }),
  });
}

export function useUpdateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateGoalInput) => goalsRepository.update(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.all }),
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => goalsRepository.softDelete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: goalKeys.all }),
  });
}

export function useContributeToGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      goalsRepository.contribute(id, amount),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: goalKeys.all });
      queryClient.invalidateQueries({ queryKey: goalKeys.progress(variables.id) });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

export function useWithdrawFromGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, amount }: { id: string; amount: number }) =>
      goalsRepository.withdraw(id, amount),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: goalKeys.all });
      queryClient.invalidateQueries({ queryKey: goalKeys.progress(variables.id) });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}
