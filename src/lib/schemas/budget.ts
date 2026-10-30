import { z } from 'zod';

import { BUDGET_PERIODS } from './enums';

export const budgetSchema = z.object({
  id: z.string().min(1).optional(),
  categoryId: z.string().min(1),
  walletId: z.string().min(1).nullable().optional(),
  period: z.enum(BUDGET_PERIODS),
  amount: z.number().int().positive(),
  rollover: z.boolean().default(false),
  startsOn: z.number().int().nullable().optional(),
  endsOn: z.number().int().nullable().optional(),
});

export const createBudgetSchema = budgetSchema.omit({ id: true });

export const updateBudgetSchema = budgetSchema.partial().extend({
  id: z.string().min(1),
});

export type BudgetInput = z.input<typeof budgetSchema>;
export type CreateBudgetInput = z.input<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.input<typeof updateBudgetSchema>;

