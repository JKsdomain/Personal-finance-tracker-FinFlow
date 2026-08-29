import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Budget, { IBudget } from '@/lib/db/models/Budget';
import Category from '@/lib/db/models/Category';
import { Errors } from '@/lib/utils/errors';
import { toMinorUnits } from '@/lib/utils/decimal';
import type { BudgetCreateInput, BudgetUpdateInput } from '@/lib/validation/budget.schema';

function getCurrentMonthString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMonthDateRange(monthStr: string): { startDate: Date; endDate: Date; year: number } {
  const [yearStr, mStr] = monthStr.split('-');
  const year = parseInt(yearStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;

  const startDate = new Date(Date.UTC(year, monthIdx, 1, 0, 0, 0, 0));
  // Last day of month
  const endDate = new Date(Date.UTC(year, monthIdx + 1, 0, 23, 59, 59, 999));

  return { startDate, endDate, year };
}

export const BudgetService = {
  /**
   * List budgets for user
   */
  async listBudgets(
    userId: string,
    options: { month?: string; includeInactive?: boolean } = {}
  ): Promise<IBudget[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const month = options.month || getCurrentMonthString();

    const filter: Record<string, unknown> = {
      userId: uid,
      month,
    };
    if (!options.includeInactive) filter.isActive = true;

    return (await Budget.find(filter)
      .sort({ createdAt: -1 })
      .populate('categoryId', 'name type color icon classification')
      .lean()) as unknown as IBudget[];
  },

  /**
   * Create a new category budget
   */
  async createBudget(userId: string, input: BudgetCreateInput): Promise<IBudget> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const category = await Category.findOne({
      _id: new mongoose.Types.ObjectId(input.categoryId),
      userId: uid,
    });
    if (!category) throw Errors.notFound('Category');

    const month = input.month || getCurrentMonthString();
    const { startDate, endDate, year } = getMonthDateRange(month);

    const existing = await Budget.findOne({
      userId: uid,
      categoryId: category._id,
      month,
      period: input.period || 'MONTHLY',
      isActive: true,
    });
    if (existing) {
      throw Errors.conflict(`An active budget for ${category.name} already exists for ${month}`);
    }

    const amountMinor = toMinorUnits(input.amount);

    const budget = await Budget.create({
      userId: uid,
      categoryId: category._id,
      categoryName: category.name,
      amount: amountMinor,
      currency: 'INR',
      period: input.period || 'MONTHLY',
      month,
      year,
      startDate,
      endDate,
      isActive: true,
      notes: input.notes,
    });

    return budget;
  },

  /**
   * Update budget
   */
  async updateBudget(
    userId: string,
    budgetId: string,
    input: BudgetUpdateInput
  ): Promise<IBudget> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const budget = await Budget.findOne({ _id: budgetId, userId: uid });
    if (!budget) throw Errors.notFound('Budget');

    if (input.amount !== undefined) {
      budget.amount = toMinorUnits(input.amount, budget.currency as 'INR');
    }
    if (input.period) budget.period = input.period;
    if (input.notes !== undefined) budget.notes = input.notes;
    if (input.isActive !== undefined) budget.isActive = input.isActive;

    await budget.save();
    return budget;
  },

  /**
   * Delete budget
   */
  async deleteBudget(userId: string, budgetId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const res = await Budget.deleteOne({ _id: budgetId, userId: uid });
    if (res.deletedCount === 0) throw Errors.notFound('Budget');
    return true;
  },
};
