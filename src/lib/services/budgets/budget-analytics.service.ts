import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Budget, { IBudget } from '@/lib/db/models/Budget';
import Category, { ICategory } from '@/lib/db/models/Category';
import Transaction from '@/lib/db/models/Transaction';
import { fromMinorUnits } from '@/lib/utils/decimal';

export type BudgetHealthStatus = 'SAFE' | 'WARNING' | 'CRITICAL' | 'OVER_BUDGET';

export interface CategoryBudgetAnalysis {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  categoryClassification: string;
  budgetAmount: number;
  actualSpent: number;
  remainingAmount: number;
  utilizationPercentage: number;
  spendingVelocity: number; // daily average spend
  projectedEndSpend: number;
  projectedVariance: number; // projected - budget
  daysInPeriod: number;
  daysElapsed: number;
  daysRemaining: number;
  percentTimeElapsed: number;
  healthStatus: BudgetHealthStatus;
  insights: string[];
}

export interface BudgetAnalyticsSummary {
  month: string;
  totalAllocatedBudget: number;
  totalActualSpent: number;
  totalRemainingBudget: number;
  overallUtilizationPercentage: number;
  overallHealthStatus: BudgetHealthStatus;
  budgetCount: number;
  safeCount: number;
  warningCount: number;
  criticalCount: number;
  overBudgetCount: number;
  budgets: CategoryBudgetAnalysis[];
}

function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export const BudgetAnalyticsService = {
  /**
   * Calculate real-time budget performance, utilization, velocity, projections, and health status
   */
  async getBudgetAnalytics(
    userId: string,
    monthStr?: string
  ): Promise<BudgetAnalyticsSummary> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const now = new Date();
    const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const targetMonth = monthStr || currentMonthStr;

    const [yearStr, mStr] = targetMonth.split('-');
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(mStr, 10) - 1;

    const daysInPeriod = getDaysInMonth(year, monthIndex);
    const isCurrentMonth = targetMonth === currentMonthStr;
    const daysElapsed = isCurrentMonth ? Math.min(now.getDate(), daysInPeriod) : daysInPeriod;
    const daysRemaining = Math.max(0, daysInPeriod - daysElapsed);
    const percentTimeElapsed = Math.round((daysElapsed / daysInPeriod) * 1000) / 10;

    const startDate = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));

    // Fetch active budgets for the period
    const budgets = (await Budget.find({
      userId: uid,
      month: targetMonth,
      isActive: true,
    })
      .populate('categoryId', 'name color icon classification')
      .lean()) as unknown as Array<
      IBudget & { categoryId: { _id: unknown; name: string; color?: string; icon?: string; classification?: string } }
    >;

    // Fetch subcategories for mapping child category transactions to parent budgets
    const userCategories = (await Category.find({ userId: uid }).lean()) as unknown as ICategory[];
    const subcategoryToParentMap = new Map<string, string>();
    for (const c of userCategories) {
      if (c.parentId) {
        const parent = userCategories.find((p) => p._id.toString() === c.parentId!.toString());
        if (parent) {
          subcategoryToParentMap.set(c.name.toLowerCase(), parent.name.toLowerCase());
        }
      }
    }

    // Fetch all user expense transactions in the period
    const txns = await Transaction.find({
      userId: uid,
      type: 'EXPENSE',
      isDeleted: false,
      date: { $gte: startDate, $lte: endDate },
    }).lean();

    // Map spending per category
    const categorySpendingMap = new Map<string, number>();
    for (const tx of txns) {
      const catName = (tx.category || '').toLowerCase();
      const parentName = subcategoryToParentMap.get(catName);

      // Add to direct category
      categorySpendingMap.set(catName, (categorySpendingMap.get(catName) || 0) + tx.amount);

      // Add to parent category if applicable
      if (parentName && parentName !== catName) {
        categorySpendingMap.set(parentName, (categorySpendingMap.get(parentName) || 0) + tx.amount);
      }
    }

    let totalAllocatedMinor = 0;
    let totalSpentMinor = 0;
    let safeCount = 0;
    let warningCount = 0;
    let criticalCount = 0;
    let overBudgetCount = 0;

    const analyzedBudgets: CategoryBudgetAnalysis[] = [];

    for (const b of budgets) {
      const budgetAmount = fromMinorUnits(b.amount);
      totalAllocatedMinor += b.amount;

      const catKey = (b.categoryName || '').toLowerCase();
      const spentMinor = categorySpendingMap.get(catKey) || 0;
      const actualSpent = fromMinorUnits(spentMinor);
      totalSpentMinor += spentMinor;

      const remainingAmount = Math.round((budgetAmount - actualSpent) * 100) / 100;
      const utilizationPercentage =
        budgetAmount > 0 ? Math.round((actualSpent / budgetAmount) * 1000) / 10 : 0;

      const spendingVelocity =
        daysElapsed > 0 ? Math.round((actualSpent / daysElapsed) * 100) / 100 : 0;
      const projectedEndSpend = Math.round(spendingVelocity * daysInPeriod);
      const projectedVariance = Math.round(projectedEndSpend - budgetAmount);

      // Health Classification
      let healthStatus: BudgetHealthStatus = 'SAFE';
      const insights: string[] = [];

      if (actualSpent > budgetAmount) {
        healthStatus = 'OVER_BUDGET';
        overBudgetCount++;
        insights.push(
          `Exceeded budget by ₹${Math.abs(remainingAmount).toLocaleString('en-IN')}. (Used ${utilizationPercentage.toFixed(1)}%)`
        );
      } else if (
        (utilizationPercentage >= 85 && daysRemaining >= 5) ||
        projectedEndSpend >= budgetAmount * 1.15
      ) {
        healthStatus = 'CRITICAL';
        criticalCount++;
        insights.push(
          `You have used ${utilizationPercentage.toFixed(1)}% of your ${b.categoryName} budget while ${daysRemaining} days remain.`
        );
        if (projectedVariance > 0) {
          insights.push(
            `At your current spending rate of ₹${Math.round(spendingVelocity).toLocaleString('en-IN')}/day, you may exceed your budget by ₹${projectedVariance.toLocaleString('en-IN')}.`
          );
        }
      } else if (
        utilizationPercentage > percentTimeElapsed + 10 ||
        projectedEndSpend > budgetAmount * 0.95
      ) {
        healthStatus = 'WARNING';
        warningCount++;
        insights.push(
          `${b.categoryName} spending is pacing faster than your monthly timeframe (${utilizationPercentage.toFixed(1)}% used vs ${percentTimeElapsed.toFixed(0)}% of month elapsed).`
        );
      } else {
        healthStatus = 'SAFE';
        safeCount++;
        insights.push(
          `On track. Projected end-of-month spend is ₹${projectedEndSpend.toLocaleString('en-IN')} (within ₹${budgetAmount.toLocaleString('en-IN')} limit).`
        );
      }

      analyzedBudgets.push({
        budgetId: b._id.toString(),
        categoryId: b.categoryId?._id ? b.categoryId._id.toString() : b.categoryId?.toString(),
        categoryName: b.categoryName,
        categoryColor: b.categoryId?.color || '#2563EB',
        categoryIcon: b.categoryId?.icon || 'Tag',
        categoryClassification: b.categoryId?.classification || 'ESSENTIAL',
        budgetAmount,
        actualSpent,
        remainingAmount,
        utilizationPercentage,
        spendingVelocity,
        projectedEndSpend,
        projectedVariance,
        daysInPeriod,
        daysElapsed,
        daysRemaining,
        percentTimeElapsed,
        healthStatus,
        insights,
      });
    }

    // Sort: OVER_BUDGET & CRITICAL first, then by utilization % descending
    const statusPriority: Record<BudgetHealthStatus, number> = {
      OVER_BUDGET: 4,
      CRITICAL: 3,
      WARNING: 2,
      SAFE: 1,
    };

    analyzedBudgets.sort(
      (a, b) =>
        statusPriority[b.healthStatus] - statusPriority[a.healthStatus] ||
        b.utilizationPercentage - a.utilizationPercentage
    );

    const totalAllocatedBudget = fromMinorUnits(totalAllocatedMinor);
    const totalActualSpent = fromMinorUnits(totalSpentMinor);
    const totalRemainingBudget = Math.round((totalAllocatedBudget - totalActualSpent) * 100) / 100;
    const overallUtilizationPercentage =
      totalAllocatedBudget > 0
        ? Math.round((totalActualSpent / totalAllocatedBudget) * 1000) / 10
        : 0;

    let overallHealthStatus: BudgetHealthStatus = 'SAFE';
    if (overBudgetCount > 0) overallHealthStatus = 'OVER_BUDGET';
    else if (criticalCount > 0) overallHealthStatus = 'CRITICAL';
    else if (warningCount > 0) overallHealthStatus = 'WARNING';

    return {
      month: targetMonth,
      totalAllocatedBudget,
      totalActualSpent,
      totalRemainingBudget,
      overallUtilizationPercentage,
      overallHealthStatus,
      budgetCount: analyzedBudgets.length,
      safeCount,
      warningCount,
      criticalCount,
      overBudgetCount,
      budgets: analyzedBudgets,
    };
  },
};
