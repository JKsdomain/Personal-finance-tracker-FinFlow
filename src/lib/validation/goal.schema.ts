import { z } from 'zod';

export const goalCategoryEnum = z.enum([
  'EMERGENCY_FUND',
  'SAVINGS',
  'PURCHASE',
  'TRAVEL',
  'EDUCATION',
  'INVESTMENT',
  'DEBT_PAYOFF',
  'OTHER',
]);

export const goalPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const goalStatusEnum = z.enum(['ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED']);
export const contributionSourceEnum = z.enum(['MANUAL', 'SAVINGS', 'AUTOMATIC', 'OTHER']);

export const goalCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Goal name is required')
    .max(100, 'Goal name cannot exceed 100 characters'),
  description: z.string().trim().max(500, 'Description cannot exceed 500 characters').optional(),
  targetAmount: z
    .number({ message: 'Target amount must be a number' })
    .positive('Target amount must be greater than 0')
    .finite('Target amount must be finite')
    .max(100000000, 'Target amount is too large'),
  initialAmount: z
    .number()
    .nonnegative('Initial amount cannot be negative')
    .finite()
    .max(100000000)
    .optional()
    .default(0),
  targetDate: z
    .string()
    .or(z.date())
    .refine((val) => {
      const d = new Date(val);
      return !isNaN(d.getTime());
    }, 'Please enter a valid target date'),
  category: goalCategoryEnum.default('SAVINGS'),
  priority: goalPriorityEnum.default('MEDIUM'),
  color: z.string().trim().default('#2563EB'),
  icon: z.string().trim().default('Target'),
});

export const goalUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  targetAmount: z.number().positive().finite().max(100000000).optional(),
  targetDate: z
    .string()
    .or(z.date())
    .refine((val) => !isNaN(new Date(val).getTime()), 'Please enter a valid target date')
    .optional(),
  category: goalCategoryEnum.optional(),
  priority: goalPriorityEnum.optional(),
  status: goalStatusEnum.optional(),
  color: z.string().trim().optional(),
  icon: z.string().trim().optional(),
});

export const goalContributionCreateSchema = z.object({
  amount: z
    .number({ message: 'Contribution amount must be a number' })
    .positive('Contribution amount must be greater than 0')
    .finite('Contribution amount must be finite')
    .max(100000000, 'Contribution amount is too large'),
  date: z
    .string()
    .or(z.date())
    .refine((val) => !isNaN(new Date(val).getTime()), 'Valid date required')
    .optional(),
  source: contributionSourceEnum.default('MANUAL'),
  notes: z.string().trim().max(500).optional(),
});

export const goalSimulationSchema = z.object({
  additionalMonthlySavings: z.number().nonnegative().optional().default(0),
  lumpSumContribution: z.number().nonnegative().optional().default(0),
  newTargetDate: z
    .string()
    .or(z.date())
    .refine((val) => !isNaN(new Date(val).getTime()), 'Valid date required')
    .optional(),
});

export type GoalCreateInput = z.infer<typeof goalCreateSchema>;
export type GoalUpdateInput = z.infer<typeof goalUpdateSchema>;
export type GoalContributionCreateInput = z.infer<typeof goalContributionCreateSchema>;
export type GoalSimulationInput = z.infer<typeof goalSimulationSchema>;
