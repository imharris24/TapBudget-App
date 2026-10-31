import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { receiptsRepository, transactionsRepository } from '@/db/repositories';
import type { Receipt } from '@/db/repositories/receipts';
import type { UpdateReceiptInput } from '@/lib/schemas';
import { copyReceiptImage, deleteReceiptFile } from '@/services/receipts/storage';
import { pickReceiptImage, type ReceiptSource } from '@/services/receipts/picker';
import { receiptKeys, transactionKeys } from './keys';

export function useReceiptsForTransaction(transactionId: string | null) {
  return useQuery({
    queryKey: transactionId ? receiptKeys.byTransaction(transactionId) : receiptKeys.all,
    queryFn: () => (transactionId ? receiptsRepository.listByTransaction(transactionId) : []),
    enabled: transactionId !== null,
  });
}

export function useAttachReceipt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ transactionId, source }: { transactionId: string; source: ReceiptSource }) => {
      const picked = await pickReceiptImage(source);
      if (!picked) {
        throw new Error('No image selected');
      }
      const stored = await copyReceiptImage(picked.uri, picked.mimeType);
      const receipt = await receiptsRepository.attach({
        transactionId,
        uri: stored.uri,
        mimeType: stored.mimeType,
      });
      const transaction = await transactionsRepository.get(transactionId);
      if (transaction && !transaction.receiptId) {
        await transactionsRepository.update({ id: transactionId, receiptId: receipt.id });
      }
      return receipt;
    },
    onSuccess: (receipt) => {
      queryClient.invalidateQueries({ queryKey: receiptKeys.all });
      if (receipt.transactionId) {
        queryClient.invalidateQueries({ queryKey: receiptKeys.byTransaction(receipt.transactionId) });
      }
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

export function useDetachReceipt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (receipt: Receipt) => {
      await receiptsRepository.detach(receipt.id);
      await deleteReceiptFile(receipt.uri);
      const transaction = receipt.transactionId
        ? await transactionsRepository.get(receipt.transactionId)
        : null;
      if (transaction && transaction.receiptId === receipt.id) {
        await transactionsRepository.update({ id: transaction.id, receiptId: null });
      }
    },
    onSuccess: (_data, receipt) => {
      queryClient.invalidateQueries({ queryKey: receiptKeys.all });
      if (receipt.transactionId) {
        queryClient.invalidateQueries({ queryKey: receiptKeys.byTransaction(receipt.transactionId) });
      }
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

export function useSaveReceiptData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateReceiptInput) => receiptsRepository.update(input),
    onSuccess: (receipt) => {
      queryClient.invalidateQueries({ queryKey: receiptKeys.all });
      if (receipt.transactionId) {
        queryClient.invalidateQueries({ queryKey: receiptKeys.byTransaction(receipt.transactionId) });
      }
    },
  });
}
