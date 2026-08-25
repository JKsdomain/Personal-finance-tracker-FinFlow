import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import InsightState, { type InsightStatus } from '@/lib/db/models/InsightState';
import Transaction from '@/lib/db/models/Transaction';
import { AnalyticsService } from './analytics.service';
import { PreprocessingService, type RawTransactionDoc } from './analytics/preprocessing.service';
import { DescriptiveAnalyticsService } from './analytics/descriptive.service';
import { TemporalAnalyticsService } from './analytics/temporal.service';
import { BehavioralAnalyticsService } from './analytics/behavioral.service';
import { InsightGeneratorService } from './intelligence/insight-generator.service';
import type { Insight, InsightSummary, InsightCategory, InsightSeverity } from './intelligence/types';
import { Errors } from '@/lib/utils/errors';
import type { AnalyticsQueryInput } from '@/lib/validation/analytics.schema';

export interface InsightQueryOptions {
  period?: string;
  startDate?: string;
  endDate?: string;
  category?: InsightCategory;
  severity?: InsightSeverity;
  status?: 'ACTIVE' | 'DISMISSED' | 'RESOLVED' | 'ALL';
  limit?: number;
}

export const IntelligenceService = {
  /**
   * Fetch all generated insights for authenticated user
   */
  async getInsights(userId: string, options: InsightQueryOptions = {}) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const analyticsQuery: AnalyticsQueryInput = {
      period: (options.period as AnalyticsQueryInput['period']) || '30d',
      startDate: options.startDate,
      endDate: options.endDate,
      transactionType: 'ALL',
      granularity: 'auto',
      accountIds: [],
      categories: [],
    };

    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, analyticsQuery);

    // Fetch previous period dataset for trend detection
    const prevFilter = await AnalyticsService.buildFilter(userId, analyticsQuery, {
      from: dateRange.prevFrom,
      to: dateRange.prevTo,
    });
    const prevRawTxns = (await Transaction.find(prevFilter)
      .select('_id userId accountId destinationAccountId type amount date category subcategory paymentMethod description isDeleted')
      .populate('accountId', 'name type currency')
      .lean()) as unknown as RawTransactionDoc[];
    const prevDataset = PreprocessingService.process(prevRawTxns);

    // Module 4 analytical features
    const overview = DescriptiveAnalyticsService.calculateOverview(dataset.transactions, dateRange.from, dateRange.to);
    const prevOverview = DescriptiveAnalyticsService.calculateOverview(prevDataset.transactions, dateRange.prevFrom, dateRange.prevTo);
    const comparison = TemporalAnalyticsService.calculateComparison(dataset.transactions, prevDataset.transactions);
    const categories = DescriptiveAnalyticsService.calculateCategoryBreakdown(dataset.transactions);
    const prevCategories = DescriptiveAnalyticsService.calculateCategoryBreakdown(prevDataset.transactions);
    const weekdayWeekend = TemporalAnalyticsService.calculateWeekdayVsWeekend(dataset.transactions, dateRange.from, dateRange.to);
    const dayOfWeek = TemporalAnalyticsService.calculateDayOfWeekDistribution(dataset.transactions);
    const recurringPatterns = BehavioralAnalyticsService.detectRecurringPatterns(dataset.transactions);

    // Fetch persisted user lifecycle states
    const states = await InsightState.find({ userId: uid }).lean();
    const lifecycleStates = new Map<string, { status: InsightStatus; viewedAt?: Date; dismissedAt?: Date }>();
    for (const s of states) {
      lifecycleStates.set(s.fingerprint, {
        status: s.status,
        viewedAt: s.viewedAt,
        dismissedAt: s.dismissedAt,
      });
    }

    const periodKey = `${options.period || '30d'}-${dateRange.from.toISOString().slice(0, 10)}`;

    const allInsights = InsightGeneratorService.generateInsights({
      userId,
      dataset,
      prevDataset,
      overview,
      prevOverview,
      comparison,
      categories,
      prevCategories,
      weekdayWeekend,
      dayOfWeek,
      recurringPatterns,
      periodKey,
      lifecycleStates,
    });

    const summary = InsightGeneratorService.generateSummary(allInsights);

    // Apply filtering
    let filtered = allInsights;

    if (options.status === 'DISMISSED') {
      filtered = filtered.filter((i) => i.status === 'DISMISSED');
    } else if (options.status === 'RESOLVED') {
      filtered = filtered.filter((i) => i.status === 'RESOLVED');
    } else if (options.status === 'ALL') {
      // Keep all
    } else {
      // Default: ACTIVE (NEW or VIEWED)
      filtered = filtered.filter((i) => i.status !== 'DISMISSED' && i.status !== 'RESOLVED');
    }

    if (options.category) {
      filtered = filtered.filter((i) => i.category === options.category);
    }
    if (options.severity) {
      filtered = filtered.filter((i) => i.severity === options.severity);
    }

    if (options.limit && options.limit > 0) {
      filtered = filtered.slice(0, options.limit);
    }

    return {
      insights: filtered,
      summary,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Fetch summary counts and top prioritized insights for Dashboard preview
   */
  async getSummary(userId: string, period = '30d'): Promise<InsightSummary> {
    const { summary } = await IntelligenceService.getInsights(userId, { period, limit: 4 });
    return summary;
  },

  /**
   * Fetch anomaly alerts specifically
   */
  async getAnomalies(userId: string, period = '30d') {
    const { insights, summary } = await IntelligenceService.getInsights(userId, {
      period,
      category: 'ANOMALY',
    });
    return { anomalies: insights, summary };
  },

  /**
   * Fetch single insight by ID or fingerprint with complete explainability details
   */
  async getInsightById(userId: string, id: string): Promise<Insight> {
    const { insights } = await IntelligenceService.getInsights(userId, { status: 'ALL' });
    const match = insights.find((i) => i.id === id || i.fingerprint === id);

    if (!match) {
      throw Errors.notFound('Insight not found or expired.');
    }

    return match;
  },

  /**
   * Update insight lifecycle status (VIEWED, DISMISSED, RESOLVED)
   */
  async updateInsightStatus(
    userId: string,
    fingerprint: string,
    status: InsightStatus
  ): Promise<{ success: boolean; fingerprint: string; status: InsightStatus }> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const updateFields: Record<string, unknown> = { status };
    const now = new Date();
    if (status === 'VIEWED') updateFields.viewedAt = now;
    if (status === 'DISMISSED') updateFields.dismissedAt = now;
    if (status === 'RESOLVED') updateFields.resolvedAt = now;

    await InsightState.findOneAndUpdate(
      { userId: uid, fingerprint },
      { $set: updateFields },
      { upsert: true, new: true }
    );

    return { success: true, fingerprint, status };
  },
};
