import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';
import type { TimeSeriesPoint } from './time-series.service';

export type GrowthTrajectory =
  | 'STRONGLY_INCREASING'
  | 'INCREASING'
  | 'STABLE'
  | 'DECREASING'
  | 'STRONGLY_DECREASING';

export interface CategoryGrowthItem {
  category: string;
  currentAmount: number;
  previousAmount: number;
  absoluteChange: number;
  growthRatePercentage: number | null;
  averageMonthlyGrowth: number;
  trajectory: GrowthTrajectory;
  isSignificantChange: boolean;
  explanation: string;
}

export interface GrowthAnalysisResult {
  periodComparison: {
    currentPeriodLabel: string;
    previousPeriodLabel: string;
    incomeGrowthPercentage: number | null;
    expenseGrowthPercentage: number | null;
    savingsGrowthPercentage: number | null;
    incomeChange: number;
    expenseChange: number;
    savingsChange: number;
    expenseTrajectory: GrowthTrajectory;
  };
  categoryGrowth: CategoryGrowthItem[];
  fastestGrowingCategories: CategoryGrowthItem[];
  fastestDecliningCategories: CategoryGrowthItem[];
}

export function classifyTrajectory(growthPercentage: number | null): GrowthTrajectory {
  if (growthPercentage === null) return 'STABLE';
  if (growthPercentage >= 25.0) return 'STRONGLY_INCREASING';
  if (growthPercentage > 5.0) return 'INCREASING';
  if (growthPercentage >= -5.0) return 'STABLE';
  if (growthPercentage > -25.0) return 'DECREASING';
  return 'STRONGLY_DECREASING';
}

export function calculateSafeGrowthRate(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null; // null represents new activity from zero baseline
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export const GrowthAnalysisService = {
  /**
   * Analyzes growth across aggregate time series and per-category historical spending
   */
  analyzeGrowth(
    timeSeriesPoints: TimeSeriesPoint[],
    transactions: AnalyticsTransaction[]
  ): GrowthAnalysisResult {
    // 1. Overall Period-over-Period Growth from last two time series points
    let currentPeriodLabel = 'Current';
    let previousPeriodLabel = 'Previous';
    let currentIncome = 0;
    let previousIncome = 0;
    let currentExpense = 0;
    let previousExpense = 0;
    let currentSavings = 0;
    let previousSavings = 0;

    if (timeSeriesPoints.length >= 2) {
      const curr = timeSeriesPoints[timeSeriesPoints.length - 1];
      const prev = timeSeriesPoints[timeSeriesPoints.length - 2];

      currentPeriodLabel = curr.label;
      previousPeriodLabel = prev.label;
      currentIncome = curr.income;
      previousIncome = prev.income;
      currentExpense = curr.expenses;
      previousExpense = prev.expenses;
      currentSavings = curr.netCashFlow;
      previousSavings = prev.netCashFlow;
    } else if (timeSeriesPoints.length === 1) {
      const curr = timeSeriesPoints[0];
      currentPeriodLabel = curr.label;
      currentIncome = curr.income;
      currentExpense = curr.expenses;
      currentSavings = curr.netCashFlow;
    }

    const incomeGrowthPercentage = calculateSafeGrowthRate(currentIncome, previousIncome);
    const expenseGrowthPercentage = calculateSafeGrowthRate(currentExpense, previousExpense);
    const savingsGrowthPercentage = calculateSafeGrowthRate(currentSavings, previousSavings);

    const incomeChange = Math.round((currentIncome - previousIncome) * 100) / 100;
    const expenseChange = Math.round((currentExpense - previousExpense) * 100) / 100;
    const savingsChange = Math.round((currentSavings - previousSavings) * 100) / 100;
    const expenseTrajectory = classifyTrajectory(expenseGrowthPercentage);

    // 2. Category-level growth across distinct historical months
    // Group expense transactions by Category and Month Key
    const monthSet = new Set<string>();
    const catMonthSpend = new Map<string, Map<string, number>>();

    for (const tx of transactions) {
      if (tx.type !== 'EXPENSE') continue;
      const monthKey = tx.date.toISOString().slice(0, 7); // 'YYYY-MM'
      monthSet.add(monthKey);

      const cat = tx.category || 'Other Expense';
      if (!catMonthSpend.has(cat)) {
        catMonthSpend.set(cat, new Map());
      }
      const mEntry = catMonthSpend.get(cat)!;
      mEntry.set(monthKey, (mEntry.get(monthKey) || 0) + tx.amount);
    }

    const sortedMonths = Array.from(monthSet).sort();
    const latestMonth = sortedMonths.length ? sortedMonths[sortedMonths.length - 1] : null;
    const prevMonth = sortedMonths.length >= 2 ? sortedMonths[sortedMonths.length - 2] : null;

    const categoryGrowth: CategoryGrowthItem[] = [];

    for (const [catName, monthMap] of catMonthSpend.entries()) {
      const currentMinor = latestMonth ? monthMap.get(latestMonth) || 0 : 0;
      const previousMinor = prevMonth ? monthMap.get(prevMonth) || 0 : 0;

      const currentAmount = fromMinorUnits(currentMinor);
      const previousAmount = fromMinorUnits(previousMinor);
      const absoluteChange = Math.round((currentAmount - previousAmount) * 100) / 100;
      const growthRatePercentage = calculateSafeGrowthRate(currentAmount, previousAmount);

      // Compute average monthly growth across all recorded consecutive months
      const monthlyGrowthRates: number[] = [];
      for (let i = 1; i < sortedMonths.length; i++) {
        const m1 = fromMinorUnits(monthMap.get(sortedMonths[i - 1]) || 0);
        const m2 = fromMinorUnits(monthMap.get(sortedMonths[i]) || 0);
        const rate = calculateSafeGrowthRate(m2, m1);
        if (rate !== null) monthlyGrowthRates.push(rate);
      }

      const averageMonthlyGrowth =
        monthlyGrowthRates.length > 0
          ? Math.round(Statistics.mean(monthlyGrowthRates) * 10) / 10
          : growthRatePercentage || 0;

      const trajectory = classifyTrajectory(growthRatePercentage);
      const isSignificantChange =
        Math.abs(absoluteChange) >= 1500 ||
        (growthRatePercentage !== null && Math.abs(growthRatePercentage) >= 20.0);

      let explanation = '';
      if (growthRatePercentage !== null) {
        if (growthRatePercentage > 0) {
          explanation = `${catName} increased by ${growthRatePercentage}% (+₹${Math.abs(absoluteChange).toLocaleString('en-IN')}) compared to previous period.`;
        } else if (growthRatePercentage < 0) {
          explanation = `${catName} decreased by ${Math.abs(growthRatePercentage)}% (-₹${Math.abs(absoluteChange).toLocaleString('en-IN')}) compared to previous period.`;
        } else {
          explanation = `${catName} spending remained stable with zero net change.`;
        }
      } else {
        explanation = `${catName} recorded new spending of ₹${currentAmount.toLocaleString('en-IN')} with no spend in the previous period.`;
      }

      categoryGrowth.push({
        category: catName,
        currentAmount,
        previousAmount,
        absoluteChange,
        growthRatePercentage,
        averageMonthlyGrowth,
        trajectory,
        isSignificantChange,
        explanation,
      });
    }

    // Sort by absolute spend and growth rate
    categoryGrowth.sort((a, b) => b.currentAmount - a.currentAmount);

    const fastestGrowingCategories = [...categoryGrowth]
      .filter((c) => (c.growthRatePercentage !== null ? c.growthRatePercentage > 5 : c.currentAmount > 0))
      .sort((a, b) => (b.growthRatePercentage ?? 999) - (a.growthRatePercentage ?? 999))
      .slice(0, 5);

    const fastestDecliningCategories = [...categoryGrowth]
      .filter((c) => c.growthRatePercentage !== null && c.growthRatePercentage < -5)
      .sort((a, b) => (a.growthRatePercentage ?? 0) - (b.growthRatePercentage ?? 0))
      .slice(0, 5);

    return {
      periodComparison: {
        currentPeriodLabel,
        previousPeriodLabel,
        incomeGrowthPercentage,
        expenseGrowthPercentage,
        savingsGrowthPercentage,
        incomeChange,
        expenseChange,
        savingsChange,
        expenseTrajectory,
      },
      categoryGrowth,
      fastestGrowingCategories,
      fastestDecliningCategories,
    };
  },
};
