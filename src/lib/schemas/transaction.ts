import { z } from 'zod';

import { TX_KINDS, TX_STATUSES } from './enums';

const transactionBase = z.object({
  id: z.string().min(1).optional(),
  walletId: z.string().min(1),
  categoryId: z.string().min(1).nullable().optional(),
  amount: z.number().int().positive(),
  kind: z.enum(TX_KINDS),
  transferWalletId: z.string().min(1).nullable().optional(),
  currency: z.string().min(3).max(8).default('USD'),
  note: z.string().max(500).nullable().optional(),
  tags: z.array(z.string().min(1).max(64)).max(20).default([]),
  happenedAt: z.number().int(),
  recurringId: z.string().min(1).nullable().optional(),
  receiptId: z.string().min(1).nullable().optional(),
  status: z.enum(TX_STATUSES).default('confirmed'),
});

function checkTransfer<T extends z.ZodTypeAny>(schema: T): T {
  return schema.superRefine((value: unknown, ctx) => {
    const v = value as { kind?: string; walletId?: string; transferWalletId?: string | null };
    if (v.kind === 'transfer') {
      if (!v.transferWalletId) {
        ctx.addIssue({
          code: 'custom',
          path: ['transferWalletId'],
          message: 'transferWalletId is required for transfers',
        });
      } else if (v.transferWalletId === v.walletId) {
        ctx.addIssue({
          code: 'custom',
          path: ['transferWalletId'],
          message: 'Transfer source and destination must differ',
        });
      }
    }
  }) as T;
}

export const transactionSchema = checkTransfer(transactionBase);
export const createTransactionSchema = checkTransfer(transactionBase.omit({ id: true }));
export const updateTransactionSchema = checkTransfer(
  transactionBase.partial().extend({ id: z.string().min(1) }),
);

export const transactionFilterSchema = z.object({
  walletId: z.string().min(1).optional(),
  categoryId: z.string().min(1).optional(),
  kind: z.enum(TX_KINDS).optional(),
  search: z.string().max(200).optional(),
  tags: z.array(z.string().min(1).max(64)).max(20).optional(),
  start: z.number().int().optional(),
  end: z.number().int().optional(),
  limit: z.number().int().positive().max(500).optional(),
  offset: z.number().int().nonnegative().optional(),
});

export type TransactionInput = z.input<typeof transactionSchema>;
export type CreateTransactionInput = z.input<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.input<typeof updateTransactionSchema>;
export type TransactionFilter = z.infer<typeof transactionFilterSchema>;
