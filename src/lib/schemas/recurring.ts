import { z } from 'zod';

import { RECURRING_FREQUENCIES, TX_KINDS } from './enums';

export const recurringSchema = z.object({
  id: z.string().min(1).optional(),
  walletId: z.string().min(1),
  categoryId: z.string().min(1).nullable().optional(),
  amount: z.number().int().positive(),
  kind: z.enum(TX_KINDS),
  frequency: z.enum(RECURRING_FREQUENCIES),
  interval: z.number().int().positive().default(1),
  dayOfWeek: z.number().int().min(0).max(6).nullable().optional(),
  dayOfMonth: z.number().int().min(1).max(31).nullable().optional(),
  startOn: z.number().int(),
  endOn: z.number().int().nullable().optional(),
  reminderDays: z.number().int().min(0).max(60).default(0),
  note: z.string().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const createRecurringSchema = recurringSchema.omit({ id: true, isActive: true });

export const updateRecurringSchema = recurringSchema.partial().extend({
  id: z.string().min(1),
});

export type RecurringInput = z.input<typeof recurringSchema>;
export type CreateRecurringInput = z.input<typeof createRecurringSchema>;
export type UpdateRecurringInput = z.input<typeof updateRecurringSchema>;

