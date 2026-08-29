import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';
import type { TimeSeriesPoint } from './time-series.service';

export type VolatilityRating = 'LOW' | 'MODERATE' | 'HIGH';

export interface CategoryVolatility {
  category: string;
  meanSpend: number;
  standardDeviation: number;
  coefficientOfVariation: number; // CV = sigma / mu
  volatilityRating: VolatilityRating;
  sampleCount: number;
  explanation: string;
}

export interface VolatilityAnalysisResult {
  overallExpenseVolatility: {
    meanPeriodExpense: number;
    standardDeviation: number;
    coefficientOfVariation: number;
    volatilityRating: VolatilityRating;
    stabilitySummary: string;
  };
  dailySpendingVolatility: {
    meanDailyExpense: number;
    standardDeviation: number;
    coefficientOfVariation: number;
    volatilityRating: VolatilityRating;
  };
  categoryVolatilities: CategoryVolatility[];
  mostVolatileCategories: CategoryVolatility[];
  mostStableCategories: CategoryVolatility[];
}

export function classifyVolatility(cv: number): VolatilityRating {
  if (cv < 0.25) return 'LOW';
  if (cv <= 0.65) return 'MODERATE';
  return 'HIGH';
}

export const VolatilityService = {
  /**
   * Evaluates spending stability and volatility using standard deviation and coefficient of variation
   */
  analyzeVolatility(
    timeSeriesPoints: TimeSeriesPoint[],
    dailyTimeSeriesPoints: TimeSeriesPoint[],
    transactions: AnalyticsTransaction[]
  ): VolatilityAnalysisResult {
    // 1. Overall Periodic Spending Volatility
    const periodExpenses = timeSeriesPoints.map((p) => p.expenses).filter((e) => e > 0);
    const meanPeriodExpense =
      periodExpenses.length > 0 ? Math.round(Statistics.mean(periodExpenses) * 100) / 100 : 0;
    const stdDevPeriod =
      periodExpenses.length > 1
        ? Math.round(Statistics.standardDeviation(periodExpenses, true) * 100) / 100
        : 0;
    const cvPeriod =
      meanPeriodExpense > 0 ? Math.round((stdDevPeriod / meanPeriodExpense) * 1000) / 1000 : 0;
    const periodRating = classifyVolatility(cvPeriod);

    let stabilitySummary = 'Your overall spending is generally stable and predictable.';
    if (periodRating === 'HIGH') {
      stabilitySummary = 'Your periodic spending exhibits high volatility with wide fluctuations.';
    } else if (periodRating === 'MODERATE') {
      stabilitySummary = 'Your periodic spending exhibits moderate variance across time.';
    }

    // 2. Daily Spending Volatility
    const dailyExpenses = dailyTimeSeriesPoints.map((p) => p.expenses);
    const meanDaily =
      dailyExpenses.length > 0 ? Math.round(Statistics.mean(dailyExpenses) * 100) / 100 : 0;
    const stdDevDaily =
      dailyExpenses.length > 1
        ? Math.round(Statistics.standardDeviation(dailyExpenses, true) * 100) / 100
        : 0;
    const cvDaily = meanDaily > 0 ? Math.round((stdDevDaily / meanDaily) * 1000) / 1000 : 0;
    const dailyRating = classifyVolatility(cvDaily);

    // 3. Category Spending Volatility across transaction occurrences or periodic buckets
    const catAmounts = new Map<string, number[]>();

    for (const tx of transactions) {
      if (tx.type !== 'EXPENSE') continue;
      const cat = tx.category || 'Other Expense';
      if (!catAmounts.has(cat)) catAmounts.set(cat, []);
      catAmounts.get(cat)!.push(fromMinorUnits(tx.amount));
    }

    const categoryVolatilities: CategoryVolatility[] = [];

    for (const [catName, amounts] of catAmounts.entries()) {
      if (amounts.length < 2) {
        categoryVolatilities.push({
          category: catName,
          meanSpend: amounts.length ? Math.round(amounts[0] * 100) / 100 : 0,
          standardDeviation: 0,
          coefficientOfVariation: 0,
          volatilityRating: 'LOW',
          sampleCount: amounts.length,
          explanation: `${catName} has limited data points; volatility is currently low.`,
        });
        continue;
      }

      const mean = Math.round(Statistics.mean(amounts) * 100) / 100;
      const stdDev = Math.round(Statistics.standardDeviation(amounts, true) * 100) / 100;
      const cv = mean > 0 ? Math.round((stdDev / mean) * 1000) / 1000 : 0;
      const rating = classifyVolatility(cv);

      let explanation = '';
      if (rating === 'LOW') {
        explanation = `${catName} costs are consistent and predictable (CV ${cv.toFixed(2)}).`;
      } else if (rating === 'MODERATE') {
        explanation = `${catName} shows occasional variation around average ticket sizes.`;
      } else {
        explanation = `${catName} shows wide ticket variations with high unpredictability (CV ${cv.toFixed(2)}).`;
      }

      categoryVolatilities.push({
        category: catName,
        meanSpend: mean,
        standardDeviation: stdDev,
        coefficientOfVariation: cv,
        volatilityRating: rating,
        sampleCount: amounts.length,
        explanation,
      });
    }

    // Sort by CV descending
    categoryVolatilities.sort((a, b) => b.coefficientOfVariation - a.coefficientOfVariation);

    const mostVolatileCategories = categoryVolatilities
      .filter((c) => c.sampleCount >= 2 && c.volatilityRating === 'HIGH')
      .slice(0, 5);

    const mostStableCategories = categoryVolatilities
      .filter((c) => c.sampleCount >= 2 && c.volatilityRating === 'LOW')
      .slice(0, 5);

    return {
      overallExpenseVolatility: {
        meanPeriodExpense,
        standardDeviation: stdDevPeriod,
        coefficientOfVariation: cvPeriod,
        volatilityRating: periodRating,
        stabilitySummary,
      },
      dailySpendingVolatility: {
        meanDailyExpense: meanDaily,
        standardDeviation: stdDevDaily,
        coefficientOfVariation: cvDaily,
        volatilityRating: dailyRating,
      },
      categoryVolatilities,
      mostVolatileCategories,
      mostStableCategories,
    };
  },
};
