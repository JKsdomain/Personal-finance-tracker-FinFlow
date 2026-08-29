import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Goal, { IGoal, IGoalBase, GoalCategory, GoalPriority, GoalStatus } from '@/lib/db/models/Goal';
import GoalContribution, {
  IGoalContribution,
  IGoalContributionBase,
} from '@/lib/db/models/GoalContribution';
import { Errors } from '@/lib/utils/errors';
import { toMinorUnits, fromMinorUnits } from '@/lib/utils/decimal';
import type {
  GoalCreateInput,
  GoalUpdateInput,
  GoalContributionCreateInput,
} from '@/lib/validation/goal.schema';

export interface GoalWithProgress extends IGoalBase {
  targetAmountDisplay: number;
  currentAmountDisplay: number;
  remainingAmountDisplay: number;
  progressPercentage: number;
  daysRemaining: number;
  contributionCount: number;
}

export const GoalService = {
  /**
   * List goals for user with calculated progress metadata
   */
  async listGoals(
    userId: string,
    options: { status?: GoalStatus; category?: GoalCategory } = {}
  ): Promise<GoalWithProgress[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const filter: Record<string, unknown> = { userId: uid };
    if (options.status) filter.status = options.status;
    if (options.category) filter.category = options.category;

    const goals = (await Goal.find(filter)
      .sort({ priority: -1, targetDate: 1, createdAt: -1 })
      .lean()) as unknown as IGoalBase[];

    const goalIds = goals.map((g) => g._id);
    const contributionCounts = await GoalContribution.aggregate([
      { $match: { goalId: { $in: goalIds } } },
      { $group: { _id: '$goalId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map<string, number>();
    for (const c of contributionCounts) {
      countMap.set(c._id.toString(), c.count);
    }

    const now = new Date();

    return goals.map((g) => {
      const targetDisplay = fromMinorUnits(g.targetAmount);
      const currentDisplay = fromMinorUnits(g.currentAmount);
      const remainingDisplay = Math.max(0, Math.round((targetDisplay - currentDisplay) * 100) / 100);
      const progressPercentage =
        targetDisplay > 0
          ? Math.min(100, Math.round((currentDisplay / targetDisplay) * 1000) / 10)
          : 0;

      const diffMs = new Date(g.targetDate).getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));

      return {
        ...g,
        targetAmountDisplay: targetDisplay,
        currentAmountDisplay: currentDisplay,
        remainingAmountDisplay: remainingDisplay,
        progressPercentage,
        daysRemaining,
        contributionCount: countMap.get(g._id.toString()) || 0,
      };
    });
  },

  /**
   * Get single goal by ID
   */
  async getGoalById(userId: string, goalId: string): Promise<IGoal> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const goal = await Goal.findOne({ _id: goalId, userId: uid });
    if (!goal) throw Errors.notFound('Goal');
    return goal;
  },

  /**
   * Create a new financial goal
   */
  async createGoal(userId: string, input: GoalCreateInput): Promise<IGoal> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const targetAmountMinor = toMinorUnits(input.targetAmount);
    const initialAmountMinor = input.initialAmount ? toMinorUnits(input.initialAmount) : 0;

    const isCompleted = initialAmountMinor >= targetAmountMinor;

    const goal = await Goal.create({
      userId: uid,
      name: input.name.trim(),
      description: input.description?.trim(),
      targetAmount: targetAmountMinor,
      currentAmount: initialAmountMinor,
      currency: 'INR',
      targetDate: new Date(input.targetDate),
      category: input.category || 'SAVINGS',
      priority: input.priority || 'MEDIUM',
      status: isCompleted ? 'COMPLETED' : 'ACTIVE',
      color: input.color || '#2563EB',
      icon: input.icon || 'Target',
      completedAt: isCompleted ? new Date() : undefined,
    });

    if (initialAmountMinor > 0) {
      await GoalContribution.create({
        goalId: goal._id,
        userId: uid,
        amount: initialAmountMinor,
        currency: 'INR',
        date: new Date(),
        source: 'MANUAL',
        notes: 'Initial starting amount',
      });
    }

    return goal;
  },

  /**
   * Update an existing goal
   */
  async updateGoal(userId: string, goalId: string, input: GoalUpdateInput): Promise<IGoal> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const goal = await Goal.findOne({ _id: goalId, userId: uid });
    if (!goal) throw Errors.notFound('Goal');

    if (input.name) goal.name = input.name.trim();
    if (input.description !== undefined) goal.description = input.description.trim();
    if (input.targetAmount !== undefined) goal.targetAmount = toMinorUnits(input.targetAmount);
    if (input.targetDate) goal.targetDate = new Date(input.targetDate);
    if (input.category) goal.category = input.category;
    if (input.priority) goal.priority = input.priority;
    if (input.color) goal.color = input.color;
    if (input.icon) goal.icon = input.icon;

    if (input.status) {
      goal.status = input.status;
      if (input.status === 'COMPLETED' && !goal.completedAt) {
        goal.completedAt = new Date();
      } else if (input.status !== 'COMPLETED') {
        goal.completedAt = undefined;
      }
    }

    await goal.save();
    return goal;
  },

  /**
   * Delete goal and associated contributions
   */
  async deleteGoal(userId: string, goalId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const res = await Goal.deleteOne({ _id: goalId, userId: uid });
    if (res.deletedCount === 0) throw Errors.notFound('Goal');

    await GoalContribution.deleteMany({ goalId: new mongoose.Types.ObjectId(goalId), userId: uid });
    return true;
  },

  /**
   * Log a new contribution toward a goal
   */
  async addContribution(
    userId: string,
    goalId: string,
    input: GoalContributionCreateInput
  ): Promise<IGoalContribution> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const goal = await Goal.findOne({ _id: goalId, userId: uid });
    if (!goal) throw Errors.notFound('Goal');

    const amountMinor = toMinorUnits(input.amount, goal.currency as 'INR');

    const contribution = await GoalContribution.create({
      goalId: goal._id,
      userId: uid,
      amount: amountMinor,
      currency: goal.currency || 'INR',
      date: input.date ? new Date(input.date) : new Date(),
      source: input.source || 'MANUAL',
      notes: input.notes?.trim(),
    });

    goal.currentAmount += amountMinor;
    if (goal.currentAmount >= goal.targetAmount && goal.status === 'ACTIVE') {
      goal.status = 'COMPLETED';
      goal.completedAt = new Date();
    }

    await goal.save();
    return contribution;
  },

  /**
   * List contributions for a goal
   */
  async listContributions(userId: string, goalId: string): Promise<IGoalContributionBase[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    return (await GoalContribution.find({
      goalId: new mongoose.Types.ObjectId(goalId),
      userId: uid,
    })
      .sort({ date: -1, createdAt: -1 })
      .lean()) as unknown as IGoalContributionBase[];
  },

  /**
   * Delete a contribution
   */
  async deleteContribution(
    userId: string,
    goalId: string,
    contributionId: string
  ): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const contribution = await GoalContribution.findOne({
      _id: contributionId,
      goalId,
      userId: uid,
    });
    if (!contribution) throw Errors.notFound('Contribution');

    const goal = await Goal.findOne({ _id: goalId, userId: uid });
    if (goal) {
      goal.currentAmount = Math.max(0, goal.currentAmount - contribution.amount);
      if (goal.currentAmount < goal.targetAmount && goal.status === 'COMPLETED') {
        goal.status = 'ACTIVE';
        goal.completedAt = undefined;
      }
      await goal.save();
    }

    await GoalContribution.deleteOne({ _id: contribution._id });
    return true;
  },
};
