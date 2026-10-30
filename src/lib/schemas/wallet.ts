import { z } from 'zod';

import { WALLET_TYPES } from './enums';

export const walletSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(64),
  type: z.enum(WALLET_TYPES),
  icon: z.string().max(64).nullable().optional(),
  color: z.string().max(32).nullable().optional(),
  currency: z.string().min(3).max(8).default('USD'),
  openingBalance: z.number().int().default(0),
  isArchived: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export const createWalletSchema = walletSchema.omit({ id: true, isArchived: true, sortOrder: true });

export const updateWalletSchema = walletSchema.partial().extend({
  id: z.string().min(1),
});

export type WalletInput = z.input<typeof walletSchema>;
export type CreateWalletInput = z.input<typeof createWalletSchema>;
export type UpdateWalletInput = z.input<typeof updateWalletSchema>;

