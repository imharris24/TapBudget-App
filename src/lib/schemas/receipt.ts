import { z } from 'zod';

export const receiptSchema = z.object({
  id: z.string().min(1).optional(),
  transactionId: z.string().min(1).nullable().optional(),
  uri: z.string().min(1),
  mimeType: z.string().max(64).nullable().optional(),
  ocrText: z.string().nullable().optional(),
  amount: z.number().int().positive().nullable().optional(),
  merchant: z.string().max(128).nullable().optional(),
});

export const createReceiptSchema = receiptSchema.omit({ id: true });

export const updateReceiptSchema = receiptSchema.partial().extend({
  id: z.string().min(1),
});

export type ReceiptInput = z.input<typeof receiptSchema>;
export type CreateReceiptInput = z.input<typeof createReceiptSchema>;
export type UpdateReceiptInput = z.input<typeof updateReceiptSchema>;

