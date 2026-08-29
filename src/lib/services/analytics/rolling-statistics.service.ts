import { Statistics } from '@/lib/utils/statistics';
import type { TimeSeriesPoint } from './time-series.service';

export type RollingTrendDirection = 'UPWARD' | 'STABLE' | 'DOWNWARD';

export interface RollingAveragePoint {
  periodKey: string;
  label: string;
  actualExpense: number;
  rollingAverageExpense: number | null;
  actualIncome: number;
  rollingAverageIncome: number | null;
}

export interface RollingStatisticsResult {
  windowSize: number; // e.g. 7 or 30
  points: RollingAveragePoint[];
  currentRollingAverageExpense: number | null;
  previousRollingAverageExpense: number | null;
  percentageChange: number | null;
  trendDirection: RollingTrendDirection;
  summaryText: string;
}

export const RollingStatisticsService = {
  /**
   * Computes moving averages across a sliding window of time-series points
   */
  calculateRollingAverages(
    timeSeriesPoints: TimeSeriesPoint[],
    windowSize = 7
  ): RollingStatisticsResult {
    if (!timeSeriesPoints.length) {
      return {
        windowSize,
        points: [],
        currentRollingAverageExpense: null,
        previousRollingAverageExpense: null,
        percentageChange: null,
        trendDirection: 'STABLE',
        summaryText: 'Insufficient historical periods to calculate rolling average.',
      };
    }

    const points: RollingAveragePoint[] = [];
    const expenseValues: number[] = [];
    const incomeValues: number[] = [];

    for (let i = 0; i < timeSeriesPoints.length; i++) {
      const p = timeSeriesPoints[i];
      expenseValues.push(p.expenses);
      incomeValues.push(p.income);

      // Window starts from Math.max(0, i - windowSize + 1) to i + 1
      const startIdx = Math.max(0, i - windowSize + 1);
      const currentExpenseWindow = expenseValues.slice(startIdx, i + 1);
      const currentIncomeWindow = incomeValues.slice(startIdx, i + 1);

      // We report rolling average once we have at least 2 points (or full window when available)
      const avgExpense =
        currentExpenseWindow.length >= 2
          ? Math.round(Statistics.mean(currentExpenseWindow) * 100) / 100
          : p.expenses;

      const avgIncome =
        currentIncomeWindow.length >= 2
          ? Math.round(Statistics.mean(currentIncomeWindow) * 100) / 100
          : p.income;

      points.push({
        periodKey: p.periodKey,
        label: p.label,
        actualExpense: p.expenses,
        rollingAverageExpense: avgExpense,
        actualIncome: p.income,
        rollingAverageIncome: avgIncome,
      });
    }

    // Compare current rolling average vs previous rolling average (shifted by window or mid-point)
    const validRollingExpenses = points
      .map((pt) => pt.rollingAverageExpense)
      .filter((v): v is number => v !== null);

    let currentRollingAverageExpense: number | null = null;
    let previousRollingAverageExpense: number | null = null;
    let percentageChange: number | null = null;
    let trendDirection: RollingTrendDirection = 'STABLE';
    let summaryText = 'Spending is remaining consistent across time.';

    if (validRollingExpenses.length >= 2) {
      currentRollingAverageExpense = validRollingExpenses[validRollingExpenses.length - 1];

      // Compare against point `windowSize` periods ago or first point
      const prevIdx = Math.max(0, validRollingExpenses.length - 1 - Math.min(windowSize, Math.floor(validRollingExpenses.length / 2)));
      previousRollingAverageExpense = validRollingExpenses[prevIdx];

      if (previousRollingAverageExpense > 0) {
        percentageChange =
          Math.round(
            ((currentRollingAverageExpense - previousRollingAverageExpense) /
              previousRollingAverageExpense) *
              1000
          ) / 10;

        if (percentageChange > 3.0) {
          trendDirection = 'UPWARD';
          summaryText = `Your ${windowSize}-period rolling average spending is trending upward (+${percentageChange}%).`;
        } else if (percentageChange < -3.0) {
          trendDirection = 'DOWNWARD';
          summaryText = `Your ${windowSize}-period rolling average spending is trending downward (${percentageChange}%).`;
        } else {
          trendDirection = 'STABLE';
          summaryText = `Your ${windowSize}-period rolling average spending is stable (±${Math.abs(percentageChange)}%).`;
        }
      }
    }

    return {
      windowSize,
      points,
      currentRollingAverageExpense,
      previousRollingAverageExpense,
      percentageChange,
      trendDirection,
      summaryText,
    };
  },
};
