import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { budgetsRepository } from '@/db/repositories';
import type { CreateBudgetInput, UpdateBudgetInput } from '@/lib/schemas';
import { budgetKeys, transactionKeys } from './keys';

export function useBudgets() {
  return useQuery({
    queryKey: budgetKeys.list(),
    queryFn: () => budgetsRepository.listActive(),
  });
}

export function useBudgetHealth(id: string | null) {
  return useQuery({
    queryKey: budgetKeys.health(id ?? ''),
    queryFn: () => (id ? budgetsRepository.health(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useBudgetHealthList() {
  return useQuery({
    queryKey: budgetKeys.healthList(),
    queryFn: () => budgetsRepository.listWithHealth(),
  });
}

export function useBudgetRollover(id: string | null) {
  return useQuery({
    queryKey: budgetKeys.health(id ?? ''),
    queryFn: () => (id ? budgetsRepository.rolloverPreview(id) : Promise.resolve(null)),
    enabled: id !== null,
  });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBudgetInput) => budgetsRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateBudgetInput) => budgetsRepository.update(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: budgetKeys.all }),
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => budgetsRepository.softDelete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: budgetKeys.all });
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}
