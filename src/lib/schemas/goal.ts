import { z } from 'zod';

export const goalSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(64),
  targetAmount: z.number().int().positive(),
  savedAmount: z.number().int().nonnegative().default(0),
  monthlyTarget: z.number().int().positive().nullable().optional(),
  targetDate: z.number().int().nullable().optional(),
  walletId: z.string().min(1).nullable().optional(),
  icon: z.string().max(64).nullable().optional(),
  color: z.string().max(32).nullable().optional(),
});

export const createGoalSchema = goalSchema.omit({ id: true, savedAmount: true });

export const updateGoalSchema = goalSchema.partial().extend({
  id: z.string().min(1),
});

export const goalContributionSchema = z.object({
  goalId: z.string().min(1),
  amount: z.number().int().positive(),
  walletId: z.string().min(1).nullable().optional(),
});

export type GoalInput = z.input<typeof goalSchema>;
export type CreateGoalInput = z.input<typeof createGoalSchema>;
export type UpdateGoalInput = z.input<typeof updateGoalSchema>;
export type GoalContributionInput = z.infer<typeof goalContributionSchema>;

