import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import CategoryRule, { ICategoryRule } from '@/lib/db/models/CategoryRule';
import Category from '@/lib/db/models/Category';
import { Errors } from '@/lib/utils/errors';
import type { CategoryRuleCreateInput, CategoryRuleUpdateInput } from '@/lib/validation/category.schema';

export const CategoryRuleService = {
  /**
   * List categorization rules for user sorted by priority descending
   */
  async listRules(userId: string): Promise<ICategoryRule[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    return (await CategoryRule.find({ userId: uid })
      .sort({ priority: -1, createdAt: -1 })
      .populate('targetCategoryId', 'name type color icon')
      .populate('targetSubcategoryId', 'name type color icon')
      .lean()) as unknown as ICategoryRule[];
  },

  /**
   * Create rule with target category validation
   */
  async createRule(userId: string, input: CategoryRuleCreateInput): Promise<ICategoryRule> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const category = await Category.findOne({
      _id: new mongoose.Types.ObjectId(input.targetCategoryId),
      userId: uid,
    });
    if (!category) throw Errors.notFound('Target category');

    let subcategoryName: string | undefined = undefined;
    let subcategoryIdObj: mongoose.Types.ObjectId | undefined = undefined;

    if (input.targetSubcategoryId) {
      subcategoryIdObj = new mongoose.Types.ObjectId(input.targetSubcategoryId);
      const sub = await Category.findOne({ _id: subcategoryIdObj, userId: uid });
      if (!sub) throw Errors.notFound('Target subcategory');
      subcategoryName = sub.name;
    }

    const rule = await CategoryRule.create({
      userId: uid,
      name: input.name,
      priority: input.priority ?? 10,
      field: input.field || 'DESCRIPTION',
      condition: input.condition || 'CONTAINS',
      matchValue: input.matchValue.trim(),
      targetCategoryId: category._id,
      targetCategoryName: category.name,
      targetSubcategoryId: subcategoryIdObj,
      targetSubcategoryName: subcategoryName,
      isActive: true,
    });

    return rule;
  },

  /**
   * Update categorization rule
   */
  async updateRule(
    userId: string,
    ruleId: string,
    input: CategoryRuleUpdateInput
  ): Promise<ICategoryRule> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const rule = await CategoryRule.findOne({ _id: ruleId, userId: uid });
    if (!rule) throw Errors.notFound('Rule');

    if (input.name) rule.name = input.name;
    if (input.priority !== undefined) rule.priority = input.priority;
    if (input.field) rule.field = input.field;
    if (input.condition) rule.condition = input.condition;
    if (input.matchValue) rule.matchValue = input.matchValue.trim();
    if (input.isActive !== undefined) rule.isActive = input.isActive;

    if (input.targetCategoryId) {
      const cat = await Category.findOne({
        _id: new mongoose.Types.ObjectId(input.targetCategoryId),
        userId: uid,
      });
      if (!cat) throw Errors.notFound('Target category');
      rule.targetCategoryId = cat._id;
      rule.targetCategoryName = cat.name;
    }

    if (input.targetSubcategoryId !== undefined) {
      if (input.targetSubcategoryId) {
        const sub = await Category.findOne({
          _id: new mongoose.Types.ObjectId(input.targetSubcategoryId),
          userId: uid,
        });
        if (!sub) throw Errors.notFound('Target subcategory');
        rule.targetSubcategoryId = sub._id;
        rule.targetSubcategoryName = sub.name;
      } else {
        rule.targetSubcategoryId = undefined;
        rule.targetSubcategoryName = undefined;
      }
    }

    await rule.save();
    return rule;
  },

  /**
   * Delete rule
   */
  async deleteRule(userId: string, ruleId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const res = await CategoryRule.deleteOne({ _id: ruleId, userId: uid });
    if (res.deletedCount === 0) throw Errors.notFound('Rule');
    return true;
  },
};
