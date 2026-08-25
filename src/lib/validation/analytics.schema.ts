import { z } from 'zod';
import { ALL_CATEGORIES, DASHBOARD_PERIODS } from '@/lib/utils/categories';

export const ANALYTICS_PERIODS = [...DASHBOARD_PERIODS, 'custom'] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

export const ANALYTICS_GRANULARITIES = ['auto', 'daily', 'weekly', 'monthly'] as const;
export type AnalyticsGranularity = (typeof ANALYTICS_GRANULARITIES)[number];

export const ANALYTICS_TX_TYPES = ['ALL', 'INCOME', 'EXPENSE', 'TRANSFER'] as const;
export type AnalyticsTxType = (typeof ANALYTICS_TX_TYPES)[number];

export const analyticsQuerySchema = z
  .object({
    period: z.enum(ANALYTICS_PERIODS, { message: 'Invalid analytics period' }).default('30d'),
    startDate: z
      .string()
      .optional()
      .refine((val) => {
        if (!val) return true;
        const d = new Date(val);
        return !isNaN(d.getTime());
      }, 'Start date must be a valid date'),
    endDate: z
      .string()
      .optional()
      .refine((val) => {
        if (!val) return true;
        const d = new Date(val);
        return !isNaN(d.getTime());
      }, 'End date must be a valid date'),
    accountIds: z
      .string()
      .optional()
      .transform((val) => (val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [])),
    categories: z
      .string()
      .optional()
      .transform((val) => (val ? val.split(',').map((s) => s.trim()).filter(Boolean) : [])),
    transactionType: z.enum(ANALYTICS_TX_TYPES).default('ALL'),
    granularity: z.enum(ANALYTICS_GRANULARITIES).default('auto'),
  })
  .superRefine((data, ctx) => {
    if (data.period === 'custom') {
      if (!data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Start date is required for custom period',
          path: ['startDate'],
        });
      }
      if (!data.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'End date is required for custom period',
          path: ['endDate'],
        });
      }
      if (data.startDate && data.endDate) {
        const start = new Date(data.startDate);
        const end = new Date(data.endDate);
        if (start > end) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Start date must be before or equal to end date',
            path: ['startDate'],
          });
        }
        // Protect database load by capping maximum custom range to 5 years
        const maxRangeMs = 5 * 365.25 * 24 * 60 * 60 * 1000;
        if (end.getTime() - start.getTime() > maxRangeMs) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Custom date range cannot exceed 5 years',
            path: ['endDate'],
          });
        }
      }
    }
  });

export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
