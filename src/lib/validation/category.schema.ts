import { z } from 'zod';

export const categoryCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Category name is required')
    .max(60, 'Category name cannot exceed 60 characters'),
  type: z.enum(['INCOME', 'EXPENSE'], { message: 'Type must be INCOME or EXPENSE' }),
  classification: z
    .enum(['ESSENTIAL', 'DISCRETIONARY', 'OTHER'], {
      message: 'Classification must be ESSENTIAL, DISCRETIONARY, or OTHER',
    })
    .default('ESSENTIAL'),
  color: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color must be a valid hex code (e.g. #2563EB)')
    .default('#2563EB'),
  icon: z.string().trim().min(1).default('Tag'),
  parentId: z.string().trim().optional().nullable(),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  type: z.enum(['INCOME', 'EXPENSE']).optional(),
  classification: z.enum(['ESSENTIAL', 'DISCRETIONARY', 'OTHER']).optional(),
  color: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color must be a valid hex code')
    .optional(),
  icon: z.string().trim().min(1).optional(),
  parentId: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const categoryRuleCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Rule name is required')
    .max(100, 'Rule name cannot exceed 100 characters'),
  priority: z.number().int().min(1).max(100).default(10),
  field: z.enum(['DESCRIPTION', 'NOTES', 'PAYMENT_METHOD']).default('DESCRIPTION'),
  condition: z.enum(['CONTAINS', 'EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'REGEX']).default('CONTAINS'),
  matchValue: z.string().trim().min(1, 'Match value is required').max(200),
  targetCategoryId: z.string().trim().min(1, 'Target category is required'),
  targetSubcategoryId: z.string().trim().optional().nullable(),
});

export const categoryRuleUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  priority: z.number().int().min(1).max(100).optional(),
  field: z.enum(['DESCRIPTION', 'NOTES', 'PAYMENT_METHOD']).optional(),
  condition: z.enum(['CONTAINS', 'EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'REGEX']).optional(),
  matchValue: z.string().trim().min(1).max(200).optional(),
  targetCategoryId: z.string().trim().min(1).optional(),
  targetSubcategoryId: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional(),
});

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type CategoryRuleCreateInput = z.infer<typeof categoryRuleCreateSchema>;
export type CategoryRuleUpdateInput = z.infer<typeof categoryRuleUpdateSchema>;
