import { useMutation, useQueryClient } from '@tanstack/react-query';

import { importStatementRows, type ImportStatementOptions } from '@/services/statement/importTransactions';
import type { StatementRow } from '@/services/statement/parseCsv';
import { transactionKeys, walletKeys } from './keys';

export function useImportStatement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rows, options }: { rows: StatementRow[]; options: ImportStatementOptions }) =>
      importStatementRows(rows, options),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    },
  });
}
