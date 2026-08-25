import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from '../analytics/preprocessing.service';
import type { Baseline } from './types';

export const BaselineService = {
  /**
   * Build statistical baseline from an array of numeric values
   */
  calculateBaseline(values: number[], label = 'Baseline'): Baseline {
    const valid = values.filter((v) => typeof v === 'number' && isFinite(v) && v > 0);
    const sampleSize = valid.length;

    if (sampleSize === 0) {
      return {
        mean: 0,
        median: 0,
        standardDeviation: 0,
        quartiles: { q1: 0, q2: 0, q3: 0, iqr: 0 },
        min: 0,
        max: 0,
        p90: 0,
        sampleSize: 0,
        label,
      };
    }

    const mean = Math.round(Statistics.mean(valid) * 100) / 100;
    const median = Math.round(Statistics.median(valid) * 100) / 100;
    const standardDeviation = Math.round(Statistics.standardDeviation(valid, sampleSize > 1) * 100) / 100;
    const quartiles = Statistics.quartiles(valid);
    const min = Math.min(...valid);
    const max = Math.max(...valid);
    const p90 = Math.round(Statistics.percentile(valid, 90) * 100) / 100;

    return {
      mean,
      median,
      standardDeviation,
      quartiles: {
        q1: Math.round(quartiles.q1 * 100) / 100,
        q2: Math.round(quartiles.q2 * 100) / 100,
        q3: Math.round(quartiles.q3 * 100) / 100,
        iqr: Math.round(quartiles.iqr * 100) / 100,
      },
      min,
      max,
      p90,
      sampleSize,
      label,
    };
  },

  /**
   * Build baseline for overall user expense transactions
   */
  getOverallExpenseBaseline(transactions: AnalyticsTransaction[]): Baseline {
    const expenseAmounts = transactions
      .filter((t) => t.type === 'EXPENSE')
      .map((t) => t.displayAmount);
    return BaselineService.calculateBaseline(expenseAmounts, 'Overall Expense Baseline');
  },

  /**
   * Build baselines for each expense category
   */
  getCategoryBaselines(transactions: AnalyticsTransaction[]): Map<string, Baseline> {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const categoryGroups = new Map<string, number[]>();

    for (const tx of expenseTxns) {
      const cat = tx.category || 'Other';
      if (!categoryGroups.has(cat)) {
        categoryGroups.set(cat, []);
      }
      categoryGroups.get(cat)!.push(tx.displayAmount);
    }

    const result = new Map<string, Baseline>();
    for (const [category, amounts] of categoryGroups.entries()) {
      result.set(category, BaselineService.calculateBaseline(amounts, `${category} Baseline`));
    }

    return result;
  },

  /**
   * Build baseline for daily expense amounts
   */
  getDailyExpenseBaseline(transactions: AnalyticsTransaction[]): Baseline {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const dayMap = new Map<string, number>();

    for (const tx of expenseTxns) {
      const current = dayMap.get(tx.dateString) || 0;
      dayMap.set(tx.dateString, current + tx.displayAmount);
    }

    const dailyTotals = Array.from(dayMap.values());
    return BaselineService.calculateBaseline(dailyTotals, 'Daily Spending Baseline');
  },
};
