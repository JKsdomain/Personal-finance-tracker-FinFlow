import type { PreprocessedAnalyticsDataset } from '../analytics/preprocessing.service';
import type { DescriptiveOverview, CategorySummary } from '../analytics/descriptive.service';
import type { WeekdayWeekendAnalysis, DayOfWeekPoint, PeriodComparisonResult } from '../analytics/temporal.service';
import type { PotentialRecurringPattern } from '../analytics/behavioral.service';
import type { Insight, InsightSummary, InsightStatus } from './types';
import { BaselineService } from './baseline.service';
import { TrendInsightService } from './trend-insight.service';
import { AnomalyService } from './anomaly.service';
import { BehavioralInsightService } from './behavioral-insight.service';

export interface InsightGeneratorInput {
  userId: string;
  dataset: PreprocessedAnalyticsDataset;
  prevDataset: PreprocessedAnalyticsDataset;
  overview: DescriptiveOverview;
  prevOverview?: DescriptiveOverview;
  comparison: PeriodComparisonResult;
  categories: CategorySummary[];
  prevCategories: CategorySummary[];
  weekdayWeekend: WeekdayWeekendAnalysis;
  dayOfWeek: DayOfWeekPoint[];
  recurringPatterns: PotentialRecurringPattern[];
  periodKey: string;
  lifecycleStates?: Map<string, { status: InsightStatus; viewedAt?: Date; dismissedAt?: Date }>;
}

export const InsightGeneratorService = {
  /**
   * Run full deterministic financial intelligence pipeline
   */
  generateInsights(input: InsightGeneratorInput): Insight[] {
    const {
      dataset,
      overview,
      comparison,
      categories,
      prevCategories,
      weekdayWeekend,
      dayOfWeek,
      recurringPatterns,
      periodKey,
      lifecycleStates = new Map(),
    } = input;

    // Data sufficiency check
    if (dataset.transactions.length === 0) {
      return [];
    }

    const candidateInsights: Insight[] = [];

    // 1. Construct Personalized Baselines
    const overallBaseline = BaselineService.getOverallExpenseBaseline(dataset.transactions);
    const categoryBaselines = BaselineService.getCategoryBaselines(dataset.transactions);
    const dailyBaseline = BaselineService.getDailyExpenseBaseline(dataset.transactions);

    // 2. Anomaly Detection
    if (dataset.dataQuality.sufficiency.hasEnoughForDistributions) {
      const transactionAnomalies = AnomalyService.detectTransactionAnomalies(
        dataset.transactions,
        overallBaseline,
        categoryBaselines,
        periodKey
      );
      candidateInsights.push(...transactionAnomalies);

      const dailySpikes = AnomalyService.detectDailySpikes(
        dataset.transactions,
        dailyBaseline,
        periodKey
      );
      candidateInsights.push(...dailySpikes);
    }

    // 3. Category Spending Trends & Changes
    if (dataset.dataQuality.sufficiency.hasEnoughForTrends && prevCategories.length > 0) {
      const categoryTrends = TrendInsightService.detectCategoryTrends(
        categories,
        prevCategories,
        periodKey
      );
      candidateInsights.push(...categoryTrends);
    }

    // 4. Savings & Cash Flow Insights
    if (dataset.dataQuality.sufficiency.hasEnoughForTrends) {
      const savingsCashFlow = TrendInsightService.detectSavingsAndCashFlow(
        overview,
        comparison,
        periodKey
      );
      candidateInsights.push(...savingsCashFlow);
    }

    // 5. Behavioral & Temporal Insights
    if (dataset.dataQuality.sufficiency.hasEnoughForBehavior) {
      const weekendDisparity = BehavioralInsightService.detectWeekendDisparity(
        weekdayWeekend,
        periodKey
      );
      if (weekendDisparity) candidateInsights.push(weekendDisparity);

      const dominantDay = BehavioralInsightService.detectDominantDayOfWeek(dayOfWeek, periodKey);
      if (dominantDay) candidateInsights.push(dominantDay);

      const recurringInsights = BehavioralInsightService.detectRecurringInsights(
        recurringPatterns,
        periodKey
      );
      candidateInsights.push(...recurringInsights);
    }

    // 6. Duplicate Alerts
    const duplicateAlerts = BehavioralInsightService.detectDuplicateAlerts(dataset.transactions);
    candidateInsights.push(...duplicateAlerts);

    // 7. Deduplication & Lifecycle State Mapping
    const fingerprintMap = new Map<string, Insight>();

    for (const item of candidateInsights) {
      if (!fingerprintMap.has(item.fingerprint)) {
        // Merge user lifecycle state if persisted
        const savedState = lifecycleStates.get(item.fingerprint);
        if (savedState) {
          item.status = savedState.status;
        }

        fingerprintMap.set(item.fingerprint, item);
      }
    }

    // 8. Priority Sorting (Highest priority score first)
    const sortedInsights = Array.from(fingerprintMap.values()).sort(
      (a, b) => b.priorityScore - a.priorityScore
    );

    return sortedInsights;
  },

  /**
   * Aggregate high-level summary KPIs and top prioritized insights
   */
  generateSummary(insights: Insight[]): InsightSummary {
    const activeInsights = insights.filter((i) => i.status !== 'DISMISSED' && i.status !== 'RESOLVED');

    const warningCount = activeInsights.filter((i) => i.severity === 'WARNING').length;
    const noticeCount = activeInsights.filter((i) => i.severity === 'NOTICE').length;
    const infoCount = activeInsights.filter((i) => i.severity === 'INFO').length;
    const anomalyCount = activeInsights.filter((i) => i.category === 'ANOMALY').length;

    // Top 3-5 prioritized active insights for dashboard preview
    const topInsights = activeInsights.slice(0, 4);

    return {
      totalActive: activeInsights.length,
      warningCount,
      noticeCount,
      infoCount,
      anomalyCount,
      topInsights,
    };
  },
};
