import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { syncService } from '@/services/sync/service';
import { syncKeys } from './keys';

export function useSyncStatus() {
  return useQuery({
    queryKey: syncKeys.status,
    queryFn: () => syncService.getStatus(),
    refetchInterval: 30_000,
  });
}

export function useSyncNow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => syncService.syncNow(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: syncKeys.all });
      queryClient.invalidateQueries();
    },
  });
}

export function useSetSyncEnabled() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) => syncService.setEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: syncKeys.all });
      queryClient.invalidateQueries();
    },
  });
}

export function useSyncBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => syncService.backup(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: syncKeys.all }),
  });
}

export function useSyncRestore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => syncService.restore(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: syncKeys.all });
      queryClient.invalidateQueries();
    },
  });
}
