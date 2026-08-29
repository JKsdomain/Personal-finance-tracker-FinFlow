import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';

export interface MonthlySeasonalityPattern {
  monthName: string; // 'January', 'December', etc.
  monthIndex: number; // 0 to 11
  averageSpend: number;
  overallMonthlyAverage: number;
  deviationPercentage: number; // e.g. +45.2% or -18.0%
  historicalObservations: number;
  prominentCategory: string;
  isSeasonalPeak: boolean;
  isSeasonalTrough: boolean;
  explanation: string;
}

export interface SeasonalityAnalysisResult {
  hasSufficientData: boolean;
  dataSufficiencyMessage: string;
  observedDistinctMonths: number;
  minimumRequiredMonths: number;
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  patterns: MonthlySeasonalityPattern[];
  topSeasonalPeaks: MonthlySeasonalityPattern[];
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const SeasonalityService = {
  /**
   * Identifies cyclical month-by-month financial variations and seasonal spikes
   */
  analyzeSeasonality(transactions: AnalyticsTransaction[]): SeasonalityAnalysisResult {
    // 1. Group expense transactions by distinct Year-Month and Month-of-Year index
    const yearMonthTotals = new Map<string, number>();
    const monthIndexTotals = new Map<number, number[]>(); // monthIndex (0..11) -> array of total spends for that month in different years
    const monthCategoryTotals = new Map<number, Map<string, number>>();

    for (let i = 0; i < 12; i++) {
      monthIndexTotals.set(i, []);
      monthCategoryTotals.set(i, new Map());
    }

    for (const tx of transactions) {
      if (tx.type !== 'EXPENSE') continue;
      const ymKey = tx.date.toISOString().slice(0, 7); // 'YYYY-MM'
      const mIdx = tx.date.getUTCMonth();
      const amount = fromMinorUnits(tx.amount);

      yearMonthTotals.set(ymKey, (yearMonthTotals.get(ymKey) || 0) + amount);

      const catMap = monthCategoryTotals.get(mIdx)!;
      const cat = tx.category || 'Other Expense';
      catMap.set(cat, (catMap.get(cat) || 0) + amount);
    }

    // Populate monthly occurrences
    for (const [ymKey, total] of yearMonthTotals.entries()) {
      const mIdx = parseInt(ymKey.split('-')[1], 10) - 1;
      if (monthIndexTotals.has(mIdx)) {
        monthIndexTotals.get(mIdx)!.push(total);
      }
    }

    const observedDistinctMonths = yearMonthTotals.size;
    const minimumRequiredMonths = 6;
    const hasSufficientData = observedDistinctMonths >= minimumRequiredMonths;

    let confidence: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
    if (observedDistinctMonths >= 18) confidence = 'HIGH';
    else if (observedDistinctMonths >= 6) confidence = 'MEDIUM';

    let dataSufficiencyMessage = '';
    if (!hasSufficientData) {
      dataSufficiencyMessage = `FinFlow has recorded ${observedDistinctMonths} month(s) of history. At least 6–12 months of financial history are required to detect reliable seasonal patterns.`;
    } else {
      dataSufficiencyMessage = `Seasonality analyzed across ${observedDistinctMonths} recorded monthly periods.`;
    }

    // Calculate baseline average across all recorded distinct months
    const allMonthlyTotals = Array.from(yearMonthTotals.values());
    const overallMonthlyAverage =
      allMonthlyTotals.length > 0 ? Math.round(Statistics.mean(allMonthlyTotals) * 100) / 100 : 0;

    const patterns: MonthlySeasonalityPattern[] = [];

    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const records = monthIndexTotals.get(mIdx) || [];
      const avgSpend =
        records.length > 0 ? Math.round(Statistics.mean(records) * 100) / 100 : 0;

      const deviationPercentage =
        overallMonthlyAverage > 0 && records.length > 0
          ? Math.round(((avgSpend - overallMonthlyAverage) / overallMonthlyAverage) * 1000) / 10
          : 0;

      // Identify prominent category in this month
      const catMap = monthCategoryTotals.get(mIdx)!;
      let prominentCategory = 'General';
      let maxCatSpend = 0;
      for (const [cat, spend] of catMap.entries()) {
        if (spend > maxCatSpend) {
          maxCatSpend = spend;
          prominentCategory = cat;
        }
      }

      const isSeasonalPeak = hasSufficientData && deviationPercentage >= 20.0;
      const isSeasonalTrough = hasSufficientData && deviationPercentage <= -20.0;

      let explanation = '';
      if (!hasSufficientData) {
        explanation = `Insufficient seasonal history for ${MONTH_NAMES[mIdx]}.`;
      } else if (isSeasonalPeak) {
        explanation = `${MONTH_NAMES[mIdx]} spending typically surges +${deviationPercentage}% above baseline, heavily driven by ${prominentCategory}.`;
      } else if (isSeasonalTrough) {
        explanation = `${MONTH_NAMES[mIdx]} spending is typically lower (-${Math.abs(deviationPercentage)}%) than your annual average.`;
      } else {
        explanation = `${MONTH_NAMES[mIdx]} spending is consistent with your typical monthly baseline.`;
      }

      patterns.push({
        monthName: MONTH_NAMES[mIdx],
        monthIndex: mIdx,
        averageSpend: avgSpend,
        overallMonthlyAverage,
        deviationPercentage,
        historicalObservations: records.length,
        prominentCategory,
        isSeasonalPeak,
        isSeasonalTrough,
        explanation,
      });
    }

    const topSeasonalPeaks = patterns
      .filter((p) => p.isSeasonalPeak && p.historicalObservations > 0)
      .sort((a, b) => b.deviationPercentage - a.deviationPercentage);

    return {
      hasSufficientData,
      dataSufficiencyMessage,
      observedDistinctMonths,
      minimumRequiredMonths,
      confidence,
      patterns,
      topSeasonalPeaks,
    };
  },
};
