import { z } from 'zod';

export const budgetCreateSchema = z.object({
  categoryId: z.string().trim().min(1, 'Category is required'),
  amount: z
    .number({ message: 'Budget amount must be a number' })
    .positive('Budget amount must be greater than 0')
    .finite('Budget amount must be finite')
    .max(100000000, 'Budget amount is too large'),
  period: z.enum(['MONTHLY', 'WEEKLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, 'Month format must be YYYY-MM')
    .optional(),
  notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
});

export const budgetUpdateSchema = z.object({
  amount: z
    .number()
    .positive('Budget amount must be greater than 0')
    .finite()
    .max(100000000)
    .optional(),
  period: z.enum(['MONTHLY', 'WEEKLY', 'QUARTERLY', 'YEARLY']).optional(),
  notes: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
});

export type BudgetCreateInput = z.infer<typeof budgetCreateSchema>;
export type BudgetUpdateInput = z.infer<typeof budgetUpdateSchema>;
