import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { recurringRepository } from '@/db/repositories';
import type { CreateRecurringInput, UpdateRecurringInput } from '@/lib/schemas';
import { runRecurringCatchUp } from '@/services/recurring/runner';
import { ensureRecurringChannel, scheduleRecurringReminders } from '@/services/notifications/recurringReminders';
import { recurringKeys, transactionKeys, walletKeys } from './keys';

function invalidateRecurring(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: recurringKeys.all });
  queryClient.invalidateQueries({ queryKey: transactionKeys.all });
  queryClient.invalidateQueries({ queryKey: walletKeys.all });
}

export function useRecurring() {
  return useQuery({
    queryKey: recurringKeys.list(),
    queryFn: () => recurringRepository.list(),
  });
}

export function useCreateRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRecurringInput) => recurringRepository.create(input),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useUpdateRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateRecurringInput) => recurringRepository.update(input),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useDeleteRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recurringRepository.softDelete(id),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useSkipRecurring() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recurringRepository.skipOccurrence(id),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useToggleRecurringActive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      recurringRepository.update({ id, isActive }),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useRunRecurringCatchUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => runRecurringCatchUp(),
    onSuccess: () => invalidateRecurring(queryClient),
  });
}

export function useRecurringLifecycle() {
  const catchUp = useRunRecurringCatchUp();

  useEffect(() => {
    void ensureRecurringChannel();
    void catchUp.mutateAsync().catch(() => undefined);
    void scheduleRecurringReminders().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
