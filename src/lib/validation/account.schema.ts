import { z } from 'zod';
import {
  ACCOUNT_TYPES,
  SUPPORTED_CURRENCIES,
} from '@/lib/utils/categories';

// ─── Account Create ────────────────────────────────────────────────────────────
export const accountCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Account name is required')
    .max(100, 'Account name must be at most 100 characters')
    .regex(/^[a-zA-Z0-9\s\-_'.&]+$/, 'Account name contains invalid characters'),
  type: z.enum(ACCOUNT_TYPES, { message: 'Please select a valid account type' }),
  currency: z.enum(SUPPORTED_CURRENCIES, { message: 'Please select a valid currency' }).default('INR'),
  initialBalance: z
    .number({ message: 'Initial balance must be a number' })
    .nonnegative('Initial balance cannot be negative')
    .finite('Initial balance must be a finite number')
    .max(10000000, 'Initial balance is too large'),
  institutionName: z
    .string()
    .trim()
    .max(100, 'Institution name must be at most 100 characters')
    .optional()
    .or(z.literal('')),
  lastFourDigits: z
    .string()
    .regex(/^\d{4}$/, 'Must be exactly 4 digits')
    .optional()
    .or(z.literal('')),
});

export type AccountCreateInput = z.infer<typeof accountCreateSchema>;

// ─── Account Update ────────────────────────────────────────────────────────────
export const accountUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Account name is required')
    .max(100)
    .regex(/^[a-zA-Z0-9\s\-_'.&]+$/, 'Account name contains invalid characters')
    .optional(),
  institutionName: z.string().trim().max(100).optional().or(z.literal('')),
  lastFourDigits: z
    .string()
    .regex(/^\d{4}$/, 'Must be exactly 4 digits')
    .optional()
    .or(z.literal('')),
  isActive: z.boolean().optional(),
});

export type AccountUpdateInput = z.infer<typeof accountUpdateSchema>;
