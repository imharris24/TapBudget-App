import { z } from 'zod';

import { CATEGORY_KINDS } from './enums';

export const categorySchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1).max(64),
  icon: z.string().max(64).nullable().optional(),
  color: z.string().max(32).nullable().optional(),
  kind: z.enum(CATEGORY_KINDS),
  isDefault: z.boolean().default(false),
  sortOrder: z.number().int().default(0),
});

export const createCategorySchema = categorySchema.omit({ id: true, isDefault: true, sortOrder: true });

export const updateCategorySchema = categorySchema.partial().extend({
  id: z.string().min(1),
});

export type CategoryInput = z.input<typeof categorySchema>;
export type CreateCategoryInput = z.input<typeof createCategorySchema>;
export type UpdateCategoryInput = z.input<typeof updateCategorySchema>;

