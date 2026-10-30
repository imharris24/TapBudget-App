import { useMutation, useQueryClient } from '@tanstack/react-query';

import { exportTransactionsCsv, saveAndShareCsv } from '@/services/backup/csv';
import { buildBackup, importBackup, saveAndShareBackup } from '@/services/backup/json';

function invalidateAll(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries();
}

export function useExportCsv() {
  return useMutation({
    mutationFn: async () => {
      const csv = await exportTransactionsCsv();
      await saveAndShareCsv(csv);
    },
  });
}

export function useExportBackup() {
  return useMutation({
    mutationFn: async () => {
      const backup = await buildBackup();
      await saveAndShareBackup(backup);
    },
  });
}

export function useImportBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (raw: string) => importBackup(raw),
    onSuccess: () => invalidateAll(queryClient),
  });
}
