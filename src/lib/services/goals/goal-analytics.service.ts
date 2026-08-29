import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Goal, { IGoal, IGoalBase, GoalPriority } from '@/lib/db/models/Goal';
import GoalContribution from '@/lib/db/models/GoalContribution';
import Transaction from '@/lib/db/models/Transaction';
import Category, { ICategory } from '@/lib/db/models/Category';
import RecurringTransaction from '@/lib/db/models/RecurringTransaction';
import { Errors } from '@/lib/utils/errors';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { GoalSimulationInput } from '@/lib/validation/goal.schema';

export type GoalFeasibilityStatus =
  | 'AHEAD_OF_SCHEDULE'
  | 'ON_TRACK'
  | 'AT_RISK'
  | 'BEHIND_SCHEDULE'
  | 'OVERDUE'
  | 'COMPLETED';

export interface FeasibilityFactor {
  label: string;
  status: 'POSITIVE' | 'WARNING' | 'NEUTRAL';
  description: string;
}

export interface SpendingBehaviorImpact {
  savingsGapMonthly: number;
  hasCapacityDeficit: boolean;
  topDiscretionaryCategories: {
    category: string;
    monthlyAverage: number;
    recommendedReduction: number;
  }[];
  recommendationSummary: string;
}

export interface GoalAnalyticsDetail {
  goalId: string;
  goalName: string;
  targetAmount: number;
  currentAmount: number;
  remainingAmount: number;
  progressPercentage: number;
  targetDate: string;
  daysRemaining: number;
  remainingMonths: number;
  requiredMonthlySavings: number;
  estimatedMonthlySavingsCapacity: number;
  effectiveMonthlySavingsRate: number;
  projectedCompletionDate: string;
  projectedDaysVariance: number; // projectedDate - targetDate in days (negative = ahead, positive = late)
  feasibilityStatus: GoalFeasibilityStatus;
  achievementLikelihoodScore: number; // 0-100%
  likelihoodConfidence: 'LOW' | 'MEDIUM' | 'HIGH';
  factors: FeasibilityFactor[];
  spendingImpact: SpendingBehaviorImpact;
  insights: string[];
}

export interface GoalSimulationResult {
  currentProjectedDate: string;
  simulatedProjectedDate: string;
  daysSaved: number;
  currentFeasibilityStatus: GoalFeasibilityStatus;
  simulatedFeasibilityStatus: GoalFeasibilityStatus;
  simulatedRequiredMonthlySavings: number;
  explanation: string;
}

export interface PortfolioGoalAnalytics {
  totalActiveGoals: number;
  totalTargetAmount: number;
  totalCurrentSaved: number;
  totalRemainingToSave: number;
  overallPortfolioProgress: number;
  totalRequiredMonthlySavings: number;
  estimatedMonthlySavingsCapacity: number;
  capacityStatus: 'CAPACITY_SURPLUS' | 'CAPACITY_DEFICIT' | 'CAPACITY_BALANCED';
  capacityCoverageRatio: number; // (capacity / required) * 100
  priorityInsights: string[];
}

export const GoalAnalyticsService = {
  /**
   * Conservative estimation of user's realistic monthly savings capacity
   */
  async estimateSavingsCapacity(userId: string): Promise<{
    estimatedMonthlyCapacity: number;
    averageMonthlyIncome: number;
    averageMonthlyEssentialExpense: number;
    monthlyRecurringCommitments: number;
  }> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 6);

    // Fetch user categories for essential vs discretionary mapping
    const categories = (await Category.find({ userId: uid }).lean()) as unknown as ICategory[];
    const essentialCategorySet = new Set<string>();
    for (const c of categories) {
      if (c.classification === 'ESSENTIAL') {
        essentialCategorySet.add(c.name.toLowerCase());
      }
    }

    // Default essential categories fallback if unseeded
    if (!essentialCategorySet.size) {
      ['food', 'housing', 'utilities', 'healthcare', 'transport', 'education', 'finance'].forEach((c) =>
        essentialCategorySet.add(c)
      );
    }

    // Fetch past 6 months transactions
    const txns = await Transaction.find({
      userId: uid,
      isDeleted: false,
      date: { $gte: sixMonthsAgo },
    }).lean();

    const monthIncomeMap = new Map<string, number>();
    const monthEssentialMap = new Map<string, number>();

    for (const tx of txns) {
      if (tx.type === 'TRANSFER') continue;
      const monthKey = tx.date.toISOString().slice(0, 7);

      if (tx.type === 'INCOME') {
        monthIncomeMap.set(monthKey, (monthIncomeMap.get(monthKey) || 0) + tx.amount);
      } else if (tx.type === 'EXPENSE') {
        const cat = (tx.category || '').toLowerCase();
        if (essentialCategorySet.has(cat)) {
          monthEssentialMap.set(monthKey, (monthEssentialMap.get(monthKey) || 0) + tx.amount);
        }
      }
    }

    const incomeValues = Array.from(monthIncomeMap.values()).map((v) => fromMinorUnits(v));
    const essentialValues = Array.from(monthEssentialMap.values()).map((v) => fromMinorUnits(v));

    const averageMonthlyIncome =
      incomeValues.length > 0 ? Math.round(Statistics.mean(incomeValues)) : 0;
    const averageMonthlyEssentialExpense =
      essentialValues.length > 0 ? Math.round(Statistics.mean(essentialValues)) : 0;

    // Fetch active recurring monthly commitments
    const recurringList = await RecurringTransaction.find({
      userId: uid,
      status: 'ACTIVE',
      type: 'EXPENSE',
    }).lean();

    let monthlyRecurringMinor = 0;
    for (const r of recurringList) {
      const interval = r.interval || 1;
      let monthlyMinor = r.amount;
      if (r.frequency === 'WEEKLY') monthlyMinor = (r.amount * 52) / 12;
      else if (r.frequency === 'QUARTERLY') monthlyMinor = r.amount / (3 * interval);
      else if (r.frequency === 'YEARLY') monthlyMinor = r.amount / (12 * interval);
      else monthlyMinor = r.amount / interval;
      monthlyRecurringMinor += monthlyMinor;
    }

    const monthlyRecurringCommitments = Math.round(fromMinorUnits(monthlyRecurringMinor));

    // Estimated Savings Capacity = Income - Max(Essential Expense, Recurring Commitments)
    const baselineOutflow = Math.max(averageMonthlyEssentialExpense, monthlyRecurringCommitments);
    const rawCapacity = averageMonthlyIncome - baselineOutflow;
    const estimatedMonthlyCapacity = Math.max(0, Math.round(rawCapacity * 0.85)); // 15% conservative safety buffer

    return {
      estimatedMonthlyCapacity,
      averageMonthlyIncome,
      averageMonthlyEssentialExpense,
      monthlyRecurringCommitments,
    };
  },

  /**
   * Detailed goal performance, timeline projections, feasibility, and likelihood
   */
  async getGoalAnalytics(userId: string, goalId: string): Promise<GoalAnalyticsDetail> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const goal = await Goal.findOne({ _id: goalId, userId: uid });
    if (!goal) throw Errors.notFound('Goal');

    const targetAmount = fromMinorUnits(goal.targetAmount);
    const currentAmount = fromMinorUnits(goal.currentAmount);
    const remainingAmount = Math.max(0, Math.round((targetAmount - currentAmount) * 100) / 100);
    const progressPercentage =
      targetAmount > 0
        ? Math.min(100, Math.round((currentAmount / targetAmount) * 1000) / 10)
        : 0;

    const now = new Date();
    const targetDate = new Date(goal.targetDate);
    const diffMs = targetDate.getTime() - now.getTime();
    const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    const remainingMonths = Math.max(0.1, Math.round((daysRemaining / 30.4375) * 10) / 10);

    const requiredMonthlySavings =
      remainingAmount > 0 ? Math.round(remainingAmount / remainingMonths) : 0;

    // Fetch contributions toward this goal
    const contributions = await GoalContribution.find({ goalId: goal._id, userId: uid }).sort({
      date: 1,
    });

    let historicalMonthlyContributionRate = 0;
    if (contributions.length >= 2) {
      const firstDate = new Date(contributions[0].date);
      const spanMonths = Math.max(1, (now.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4375));
      const totalContributed = contributions.reduce((s, c) => s + fromMinorUnits(c.amount), 0);
      historicalMonthlyContributionRate = Math.round(totalContributed / spanMonths);
    }

    const { estimatedMonthlyCapacity } = await GoalAnalyticsService.estimateSavingsCapacity(userId);

    // Effective monthly rate toward this goal
    const effectiveMonthlySavingsRate = Math.max(
      historicalMonthlyContributionRate > 0 ? historicalMonthlyContributionRate : 0,
      Math.round(estimatedMonthlyCapacity * 0.75),
      1
    );

    // Projected completion
    const projectedMonthsToComplete = remainingAmount / effectiveMonthlySavingsRate;
    const projectedDaysToComplete = Math.round(projectedMonthsToComplete * 30.4375);

    const projectedCompletionDateObj = new Date(now.getTime() + projectedDaysToComplete * 24 * 60 * 60 * 1000);
    const projectedCompletionDate = projectedCompletionDateObj.toISOString().slice(0, 10);

    const projectedDaysVariance = Math.round(
      (projectedCompletionDateObj.getTime() - targetDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // Feasibility Classification
    let feasibilityStatus: GoalFeasibilityStatus = 'ON_TRACK';
    if (currentAmount >= targetAmount || goal.status === 'COMPLETED') {
      feasibilityStatus = 'COMPLETED';
    } else if (daysRemaining <= 0) {
      feasibilityStatus = 'OVERDUE';
    } else if (projectedDaysVariance <= -14) {
      feasibilityStatus = 'AHEAD_OF_SCHEDULE';
    } else if (projectedDaysVariance <= 7) {
      feasibilityStatus = 'ON_TRACK';
    } else if (projectedDaysVariance <= 45) {
      feasibilityStatus = 'AT_RISK';
    } else {
      feasibilityStatus = 'BEHIND_SCHEDULE';
    }

    // Achievement Likelihood Score (0 - 100%)
    const factors: FeasibilityFactor[] = [];
    let score = 0;

    // Factor 1: Savings Capacity Coverage (40 pts)
    const capacityRatio =
      requiredMonthlySavings > 0 ? estimatedMonthlyCapacity / requiredMonthlySavings : 1;
    if (capacityRatio >= 1.2) {
      score += 40;
      factors.push({
        label: 'Savings Capacity Surplus',
        status: 'POSITIVE',
        description: `Your estimated monthly savings capacity (₹${estimatedMonthlyCapacity.toLocaleString('en-IN')}) comfortably exceeds the required ₹${requiredMonthlySavings.toLocaleString('en-IN')}/mo.`,
      });
    } else if (capacityRatio >= 0.9) {
      score += 30;
      factors.push({
        label: 'Savings Capacity Adequate',
        status: 'POSITIVE',
        description: `Monthly savings capacity matches your required contribution pace.`,
      });
    } else if (capacityRatio >= 0.6) {
      score += 18;
      factors.push({
        label: 'Savings Capacity Tight',
        status: 'WARNING',
        description: `Estimated monthly capacity (₹${estimatedMonthlyCapacity.toLocaleString('en-IN')}) is lower than the required ₹${requiredMonthlySavings.toLocaleString('en-IN')}/mo.`,
      });
    } else {
      score += 8;
      factors.push({
        label: 'Significant Capacity Deficit',
        status: 'WARNING',
        description: `Required monthly contribution exceeds your typical disposable cash flow.`,
      });
    }

    // Factor 2: Contribution Consistency (25 pts)
    if (contributions.length >= 3) {
      score += 25;
      factors.push({
        label: 'Regular Contribution History',
        status: 'POSITIVE',
        description: `${contributions.length} recorded contributions demonstrate active commitment.`,
      });
    } else if (contributions.length >= 1) {
      score += 15;
      factors.push({
        label: 'Initial Contributions Active',
        status: 'NEUTRAL',
        description: 'Goal has started receiving contributions.',
      });
    } else {
      score += 8;
      factors.push({
        label: 'No Contribution History',
        status: 'WARNING',
        description: 'No recurring contributions have been logged for this goal yet.',
      });
    }

    // Factor 3: Deadline Feasibility Buffer (20 pts)
    if (feasibilityStatus === 'AHEAD_OF_SCHEDULE') {
      score += 20;
      factors.push({
        label: 'Ahead of Target Schedule',
        status: 'POSITIVE',
        description: `Projected to reach target ${Math.abs(projectedDaysVariance)} days before deadline.`,
      });
    } else if (feasibilityStatus === 'ON_TRACK') {
      score += 16;
      factors.push({
        label: 'Pacing on Schedule',
        status: 'POSITIVE',
        description: 'Estimated completion date aligns closely with target date.',
      });
    } else if (feasibilityStatus === 'AT_RISK') {
      score += 8;
      factors.push({
        label: 'Schedule At Risk',
        status: 'WARNING',
        description: `Projected to reach target ~${projectedDaysVariance} days after deadline.`,
      });
    } else if (feasibilityStatus === 'BEHIND_SCHEDULE') {
      score += 3;
      factors.push({
        label: 'Behind Schedule',
        status: 'WARNING',
        description: `Projected completion date is significantly past your deadline.`,
      });
    }

    // Factor 4: Progress Distance (15 pts)
    if (progressPercentage >= 75) score += 15;
    else if (progressPercentage >= 50) score += 12;
    else if (progressPercentage >= 25) score += 8;
    else score += 5;

    const achievementLikelihoodScore = Math.min(99, Math.max(10, score));
    const likelihoodConfidence: 'LOW' | 'MEDIUM' | 'HIGH' =
      contributions.length >= 3 ? 'HIGH' : contributions.length >= 1 ? 'MEDIUM' : 'LOW';

    // Spending Behavior Impact Analysis (Discretionary category reductions)
    const savingsGapMonthly = Math.max(0, requiredMonthlySavings - estimatedMonthlyCapacity);
    const hasCapacityDeficit = savingsGapMonthly > 0;

    // Fetch user's discretionary expense categories from recent transactions
    const discretionaryCategories = (
      await Category.find({ userId: uid, classification: 'DISCRETIONARY', isActive: true }).lean()
    ) as unknown as ICategory[];

    const discCatNames = new Set(
      discretionaryCategories.map((c) => c.name.toLowerCase())
    );
    if (!discCatNames.size) {
      ['shopping', 'entertainment', 'personal', 'travel'].forEach((c) => discCatNames.add(c));
    }

    const sixMonthsTx = await Transaction.find({
      userId: uid,
      type: 'EXPENSE',
      isDeleted: false,
      date: { $gte: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) }, // 90 days
    }).lean();

    const discSpendMap = new Map<string, number>();
    for (const tx of sixMonthsTx) {
      const cat = tx.category || 'Other Expense';
      if (discCatNames.has(cat.toLowerCase())) {
        discSpendMap.set(cat, (discSpendMap.get(cat) || 0) + tx.amount);
      }
    }

    const topDiscretionaryCategories = Array.from(discSpendMap.entries())
      .map(([cat, totalMinor]) => {
        const monthlyAvg = Math.round(fromMinorUnits(totalMinor) / 3);
        const recommendedReduction =
          hasCapacityDeficit && monthlyAvg > 0
            ? Math.min(Math.round(monthlyAvg * 0.25), Math.round(savingsGapMonthly * 0.5))
            : 0;
        return {
          category: cat,
          monthlyAverage: monthlyAvg,
          recommendedReduction,
        };
      })
      .sort((a, b) => b.monthlyAverage - a.monthlyAverage)
      .slice(0, 3);

    let recommendationSummary = '';
    if (feasibilityStatus === 'COMPLETED') {
      recommendationSummary = 'Goal has been successfully completed!';
    } else if (!hasCapacityDeficit) {
      recommendationSummary = `Your current monthly savings capacity is sufficient to reach this goal on time.`;
    } else {
      const totalPossibleReduction = topDiscretionaryCategories.reduce(
        (s, c) => s + c.recommendedReduction,
        0
      );
      recommendationSummary = `Trimming discretionary spending in ${topDiscretionaryCategories.map((c) => c.category).join(', ')} by ~₹${totalPossibleReduction.toLocaleString('en-IN')}/mo could close your monthly savings gap.`;
    }

    const insights: string[] = [];
    if (feasibilityStatus === 'AHEAD_OF_SCHEDULE') {
      insights.push(
        `You are on track to finish this goal ${Math.abs(projectedDaysVariance)} days ahead of schedule.`
      );
    } else if (feasibilityStatus === 'AT_RISK' || feasibilityStatus === 'BEHIND_SCHEDULE') {
      insights.push(
        `Saving an additional ₹${savingsGapMonthly.toLocaleString('en-IN')}/month will bring this goal back on track.`
      );
    } else if (feasibilityStatus === 'ON_TRACK') {
      insights.push(
        `Maintain your current savings pace of ₹${requiredMonthlySavings.toLocaleString('en-IN')}/month to meet your ${goal.targetDate.toISOString().slice(0, 10)} target.`
      );
    }

    return {
      goalId: goal._id.toString(),
      goalName: goal.name,
      targetAmount,
      currentAmount,
      remainingAmount,
      progressPercentage,
      targetDate: goal.targetDate.toISOString().slice(0, 10),
      daysRemaining,
      remainingMonths,
      requiredMonthlySavings,
      estimatedMonthlySavingsCapacity: estimatedMonthlyCapacity,
      effectiveMonthlySavingsRate,
      projectedCompletionDate,
      projectedDaysVariance,
      feasibilityStatus,
      achievementLikelihoodScore,
      likelihoodConfidence,
      factors,
      spendingImpact: {
        savingsGapMonthly,
        hasCapacityDeficit,
        topDiscretionaryCategories,
        recommendationSummary,
      },
      insights,
    };
  },

  /**
   * Non-destructive What-If scenario simulation
   */
  async simulateScenario(
    userId: string,
    goalId: string,
    params: GoalSimulationInput
  ): Promise<GoalSimulationResult> {
    const base = await GoalAnalyticsService.getGoalAnalytics(userId, goalId);

    const now = new Date();
    const effectiveTargetDate = params.newTargetDate
      ? new Date(params.newTargetDate)
      : new Date(base.targetDate);

    // Apply simulated lump sum contribution
    const simulatedCurrentAmount = base.currentAmount + (params.lumpSumContribution || 0);
    const simulatedRemaining = Math.max(0, base.targetAmount - simulatedCurrentAmount);

    // Apply simulated additional monthly savings
    const simulatedMonthlyRate =
      base.effectiveMonthlySavingsRate + (params.additionalMonthlySavings || 0);

    const simulatedMonthsToComplete = simulatedRemaining / Math.max(1, simulatedMonthlyRate);
    const simulatedDaysToComplete = Math.round(simulatedMonthsToComplete * 30.4375);

    const simulatedCompletionDateObj = new Date(
      now.getTime() + simulatedDaysToComplete * 24 * 60 * 60 * 1000
    );
    const simulatedProjectedDate = simulatedCompletionDateObj.toISOString().slice(0, 10);

    const currentProjectedDateObj = new Date(base.projectedCompletionDate);
    const daysSaved = Math.max(
      0,
      Math.round((currentProjectedDateObj.getTime() - simulatedCompletionDateObj.getTime()) / (1000 * 60 * 60 * 24))
    );

    const simulatedVariance = Math.round(
      (simulatedCompletionDateObj.getTime() - effectiveTargetDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    let simulatedFeasibilityStatus: GoalFeasibilityStatus = 'ON_TRACK';
    if (simulatedRemaining === 0) simulatedFeasibilityStatus = 'COMPLETED';
    else if (simulatedVariance <= -14) simulatedFeasibilityStatus = 'AHEAD_OF_SCHEDULE';
    else if (simulatedVariance <= 7) simulatedFeasibilityStatus = 'ON_TRACK';
    else if (simulatedVariance <= 45) simulatedFeasibilityStatus = 'AT_RISK';
    else simulatedFeasibilityStatus = 'BEHIND_SCHEDULE';

    const simDiffMonths = Math.max(
      0.1,
      (effectiveTargetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.4375)
    );
    const simulatedRequiredMonthlySavings = Math.round(simulatedRemaining / simDiffMonths);

    let explanation = '';
    if (daysSaved > 0) {
      explanation = `Saving ₹${(params.additionalMonthlySavings || 0).toLocaleString('en-IN')} more per month allows you to achieve "${base.goalName}" ${daysSaved} days earlier (${simulatedProjectedDate}).`;
    } else {
      explanation = `Simulated adjustments maintain your target completion date of ${simulatedProjectedDate}.`;
    }

    return {
      currentProjectedDate: base.projectedCompletionDate,
      simulatedProjectedDate,
      daysSaved,
      currentFeasibilityStatus: base.feasibilityStatus,
      simulatedFeasibilityStatus,
      simulatedRequiredMonthlySavings,
      explanation,
    };
  },

  /**
   * Portfolio-wide multi-goal capacity and priority analysis
   */
  async getPortfolioGoalAnalytics(userId: string): Promise<PortfolioGoalAnalytics> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const activeGoals = (await Goal.find({
      userId: uid,
      status: 'ACTIVE',
    }).lean()) as unknown as IGoalBase[];

    const { estimatedMonthlyCapacity } = await GoalAnalyticsService.estimateSavingsCapacity(userId);

    let totalTargetMinor = 0;
    let totalCurrentMinor = 0;
    let totalRequiredMonthly = 0;

    const now = new Date();

    for (const g of activeGoals) {
      totalTargetMinor += g.targetAmount;
      totalCurrentMinor += g.currentAmount;

      const target = fromMinorUnits(g.targetAmount);
      const current = fromMinorUnits(g.currentAmount);
      const remaining = Math.max(0, target - current);

      const diffMonths = Math.max(
        0.1,
        (new Date(g.targetDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30.4375)
      );
      const req = Math.round(remaining / diffMonths);
      totalRequiredMonthly += req;
    }

    const totalTargetAmount = fromMinorUnits(totalTargetMinor);
    const totalCurrentSaved = fromMinorUnits(totalCurrentMinor);
    const totalRemainingToSave = Math.max(0, Math.round((totalTargetAmount - totalCurrentSaved) * 100) / 100);
    const overallPortfolioProgress =
      totalTargetAmount > 0
        ? Math.min(100, Math.round((totalCurrentSaved / totalTargetAmount) * 1000) / 10)
        : 0;

    const capacityCoverageRatio =
      totalRequiredMonthly > 0
        ? Math.round((estimatedMonthlyCapacity / totalRequiredMonthly) * 1000) / 10
        : 100;

    let capacityStatus: PortfolioGoalAnalytics['capacityStatus'] = 'CAPACITY_BALANCED';
    if (capacityCoverageRatio >= 115) capacityStatus = 'CAPACITY_SURPLUS';
    else if (capacityCoverageRatio < 90) capacityStatus = 'CAPACITY_DEFICIT';

    const priorityInsights: string[] = [];
    if (capacityStatus === 'CAPACITY_DEFICIT') {
      priorityInsights.push(
        `Total monthly demand (₹${totalRequiredMonthly.toLocaleString('en-IN')}/mo) exceeds your estimated savings capacity (₹${estimatedMonthlyCapacity.toLocaleString('en-IN')}/mo). Prioritize CRITICAL and HIGH priority goals first.`
      );
    } else if (capacityStatus === 'CAPACITY_SURPLUS') {
      priorityInsights.push(
        `Your monthly savings capacity supports all ${activeGoals.length} active goals simultaneously with an estimated monthly buffer of ₹${(estimatedMonthlyCapacity - totalRequiredMonthly).toLocaleString('en-IN')}.`
      );
    } else {
      priorityInsights.push(
        `Your savings capacity matches your combined goal requirements. Maintain consistent monthly contributions to stay on track.`
      );
    }

    return {
      totalActiveGoals: activeGoals.length,
      totalTargetAmount,
      totalCurrentSaved,
      totalRemainingToSave,
      overallPortfolioProgress,
      totalRequiredMonthlySavings: totalRequiredMonthly,
      estimatedMonthlySavingsCapacity: estimatedMonthlyCapacity,
      capacityStatus,
      capacityCoverageRatio,
      priorityInsights,
    };
  },
};
