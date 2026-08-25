import { z } from 'zod';
import {
  TRANSACTION_TYPES,
  PAYMENT_METHODS,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  DASHBOARD_PERIODS,
} from '@/lib/utils/categories';

const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

// ─── Transaction Create ────────────────────────────────────────────────────────
export const transactionCreateSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES, { message: 'Invalid transaction type' }),
    amount: z
      .number({ message: 'Amount must be a number' })
      .positive('Amount must be greater than 0')
      .finite('Amount must be a finite number')
      .max(100000000, 'Amount is too large'),
    date: z
      .string()
      .or(z.date())
      .refine((val) => {
        const d = new Date(val);
        return !isNaN(d.getTime());
      }, 'Please enter a valid date'),
    accountId: z.string().min(1, 'Account is required'),
    destinationAccountId: z.string().optional(),
    category: z.enum(ALL_CATEGORIES as [string, ...string[]]).optional(),
    subcategory: z.string().trim().max(100).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(255, 'Description must be at most 255 characters'),
    tags: z.array(z.string().trim().max(30)).max(10, 'Maximum 10 tags allowed').default([]),
    notes: z.string().trim().max(1000, 'Notes must be at most 1000 characters').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'TRANSFER') {
      if (!data.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Destination account is required for transfers',
          path: ['destinationAccountId'],
        });
      }
      if (data.accountId === data.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Source and destination accounts must be different',
          path: ['destinationAccountId'],
        });
      }
    }
  });

export type TransactionCreateInput = z.infer<typeof transactionCreateSchema>;

// ─── Transaction Update ────────────────────────────────────────────────────────
export const transactionUpdateSchema = z.object({
  amount: z
    .number()
    .positive('Amount must be greater than 0')
    .finite()
    .max(100000000)
    .optional(),
  date: z
    .string()
    .or(z.date())
    .refine((val) => {
      const d = new Date(val);
      return !isNaN(d.getTime());
    }, 'Please enter a valid date')
    .optional(),
  category: z.enum(ALL_CATEGORIES as [string, ...string[]]).optional(),
  subcategory: z.string().trim().max(100).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  description: z.string().trim().min(1).max(255).optional(),
  tags: z.array(z.string().trim().max(30)).max(10).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export type TransactionUpdateInput = z.infer<typeof transactionUpdateSchema>;

// ─── Transaction Query (list/filter) ──────────────────────────────────────────
export const transactionQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  type: z.enum(TRANSACTION_TYPES).optional(),
  category: z.string().optional(),
  accountId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  amountMin: z.coerce.number().nonnegative().optional(),
  amountMax: z.coerce.number().nonnegative().optional(),
  sortBy: z.enum(['date', 'amount', 'createdAt']).default('date'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
}).transform((d) => ({ ...d, pageSize: d.limit ?? d.pageSize }));

export type TransactionQueryInput = z.infer<typeof transactionQuerySchema>;

// ─── Dashboard Query ───────────────────────────────────────────────────────────
export const dashboardQuerySchema = z.object({
  period: z.enum(DASHBOARD_PERIODS).default('30d'),
});
