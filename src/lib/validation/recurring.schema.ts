import { z } from 'zod';

export const recurringCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name cannot exceed 100 characters'),
  amount: z
    .number({ message: 'Amount must be a number' })
    .positive('Amount must be greater than 0')
    .finite('Amount must be finite')
    .max(100000000, 'Amount is too large'),
  type: z.enum(['INCOME', 'EXPENSE'], { message: 'Type must be INCOME or EXPENSE' }),
  categoryId: z.string().trim().optional().nullable(),
  subcategoryId: z.string().trim().optional().nullable(),
  accountId: z.string().trim().min(1, 'Account is required'),
  frequency: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  interval: z.number().int().min(1).default(1),
  startDate: z.string().or(z.date()).refine((v) => !isNaN(new Date(v).getTime()), 'Valid start date required'),
  nextExpectedDate: z.string().or(z.date()).optional(),
  endDate: z.string().or(z.date()).optional().nullable(),
  description: z.string().trim().max(255).optional().default(''),
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED']).default('ACTIVE'),
  notes: z.string().trim().max(500).optional(),
});

export const recurringUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  amount: z.number().positive().finite().max(100000000).optional(),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  categoryId: z.string().trim().optional().nullable(),
  subcategoryId: z.string().trim().optional().nullable(),
  accountId: z.string().trim().optional(),
  frequency: z.enum(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']).optional(),
  interval: z.number().int().min(1).optional(),
  startDate: z.string().or(z.date()).optional(),
  nextExpectedDate: z.string().or(z.date()).optional(),
  endDate: z.string().or(z.date()).optional().nullable(),
  description: z.string().trim().max(255).optional(),
  status: z.enum(['ACTIVE', 'PAUSED', 'CANCELLED']).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type RecurringCreateInput = z.infer<typeof recurringCreateSchema>;
export type RecurringUpdateInput = z.infer<typeof recurringUpdateSchema>;
