import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction from '@/lib/db/models/Transaction';
import Account from '@/lib/db/models/Account';
import { Errors } from '@/lib/utils/errors';
import { getPeriodDateRange } from '@/lib/utils/format';
import type { AnalyticsQueryInput } from '@/lib/validation/analytics.schema';
import { PreprocessingService, type RawTransactionDoc } from './analytics/preprocessing.service';
import { DescriptiveAnalyticsService } from './analytics/descriptive.service';
import { TemporalAnalyticsService } from './analytics/temporal.service';
import { BehavioralAnalyticsService } from './analytics/behavioral.service';
import { TimeSeriesService, type TimeSeriesGranularity } from './analytics/time-series.service';
import { RollingStatisticsService } from './analytics/rolling-statistics.service';
import { GrowthAnalysisService } from './analytics/growth-analysis.service';
import { VolatilityService } from './analytics/volatility.service';
import { SeasonalityService } from './analytics/seasonality.service';
import { SpendingMomentumService } from './analytics/spending-momentum.service';
import { TrendInsightsGeneratorService } from './analytics/trend-insights-generator.service';

export const AnalyticsService = {
  /**
   * Determine exact analytical date boundaries and comparison date boundaries
   */
  resolveDateRanges(query: AnalyticsQueryInput): {
    from: Date;
    to: Date;
    prevFrom: Date;
    prevTo: Date;
    periodDays: number;
  } {
    let from: Date;
    let to: Date;

    if (query.period === 'custom' && query.startDate && query.endDate) {
      from = new Date(query.startDate);
      // Include the entire end date until 23:59:59.999
      to = new Date(query.endDate);
      if (query.endDate.length === 10) {
        to.setHours(23, 59, 59, 999);
      }
    } else {
      const range = getPeriodDateRange(query.period);
      from = range.from;
      to = range.to;
    }

    const periodMs = Math.max(1000 * 60 * 60 * 24, to.getTime() - from.getTime());
    const periodDays = Math.max(1, Math.round(periodMs / (1000 * 60 * 60 * 24)));

    const prevTo = new Date(from.getTime() - 1);
    const prevFrom = new Date(prevTo.getTime() - periodMs);

    return { from, to, prevFrom, prevTo, periodDays };
  },

  /**
   * Verify all requested account IDs strictly belong to the authenticated user
   */
  async verifyAccountsOwnership(userId: string, accountIds?: string[]): Promise<mongoose.Types.ObjectId[]> {
    if (!accountIds || accountIds.length === 0) return [];

    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    // Validate ObjectId format
    const validObjectIds: mongoose.Types.ObjectId[] = [];
    for (const id of accountIds) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw Errors.validation(`Invalid account ID format: ${id}`);
      }
      validObjectIds.push(new mongoose.Types.ObjectId(id));
    }

    const count = await Account.countDocuments({
      _id: { $in: validObjectIds },
      userId: uid,
    });

    if (count !== validObjectIds.length) {
      throw Errors.forbidden('One or more requested accounts do not belong to your account.');
    }

    return validObjectIds;
  },

  /**
   * Build strict user-scoped MongoDB query filter
   */
  async buildFilter(
    userId: string,
    query: AnalyticsQueryInput,
    dateRange: { from: Date; to: Date }
  ): Promise<Record<string, unknown>> {
    const uid = new mongoose.Types.ObjectId(userId);
    const filter: Record<string, unknown> = {
      userId: uid,
      isDeleted: false,
      date: { $gte: dateRange.from, $lte: dateRange.to },
    };

    if (query.accountIds && query.accountIds.length > 0) {
      const verifiedAccIds = await AnalyticsService.verifyAccountsOwnership(userId, query.accountIds);
      filter.accountId = { $in: verifiedAccIds };
    }

    if (query.categories && query.categories.length > 0) {
      filter.category = { $in: query.categories };
    }

    if (query.transactionType && query.transactionType !== 'ALL') {
      filter.type = query.transactionType;
    }

    return filter;
  },

  /**
   * Fetch and preprocess user transactions for the given analytical query
   */
  async getPreprocessedDataset(userId: string, query: AnalyticsQueryInput) {
    await connectDB();
    const dateRange = AnalyticsService.resolveDateRanges(query);
    const filter = await AnalyticsService.buildFilter(userId, query, dateRange);

    // Optimized projection query
    const rawTxns = (await Transaction.find(filter)
      .select('_id userId accountId destinationAccountId type amount date category subcategory paymentMethod description isDeleted')
      .populate('accountId', 'name type currency')
      .populate('destinationAccountId', 'name type currency')
      .lean()) as unknown as RawTransactionDoc[];

    const dataset = PreprocessingService.process(rawTxns);

    return {
      dataset,
      dateRange,
    };
  },

  /**
   * 1. High-level Overview & Descriptive Metrics
   */
  async getOverview(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    // Fetch previous period dataset for delta comparison
    const prevFilter = await AnalyticsService.buildFilter(userId, query, {
      from: dateRange.prevFrom,
      to: dateRange.prevTo,
    });
    const prevRawTxns = (await Transaction.find(prevFilter)
      .select('_id userId accountId destinationAccountId type amount date category subcategory paymentMethod description isDeleted')
      .populate('accountId', 'name type currency')
      .lean()) as unknown as RawTransactionDoc[];
    const prevDataset = PreprocessingService.process(prevRawTxns);

    const overview = DescriptiveAnalyticsService.calculateOverview(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );

    const comparison = TemporalAnalyticsService.calculateComparison(
      dataset.transactions,
      prevDataset.transactions
    );

    return {
      overview,
      comparison,
      dataQuality: dataset.dataQuality,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * 2. Time-series Trends & Moving Averages
   */
  async getTrends(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);
    const result = TemporalAnalyticsService.calculateTrends(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      query.granularity
    );

    return {
      ...result,
      dataQuality: dataset.dataQuality,
    };
  },

  /**
   * 3. Category Breakdown & Concentration
   */
  async getCategories(userId: string, query: AnalyticsQueryInput) {
    const { dataset } = await AnalyticsService.getPreprocessedDataset(userId, query);
    const categories = DescriptiveAnalyticsService.calculateCategoryBreakdown(dataset.transactions);

    return {
      categories,
      dataQuality: dataset.dataQuality,
    };
  },

  /**
   * 4. Time Patterns: Weekday vs Weekend & Day of Week
   */
  async getTimePatterns(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);
    const weekdayWeekend = TemporalAnalyticsService.calculateWeekdayVsWeekend(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );
    const dayOfWeek = TemporalAnalyticsService.calculateDayOfWeekDistribution(dataset.transactions);

    return {
      weekdayWeekend,
      dayOfWeek,
      dataQuality: dataset.dataQuality,
    };
  },

  /**
   * 5. Transaction Size Statistical Distribution & Histogram
   */
  async getDistribution(userId: string, query: AnalyticsQueryInput) {
    const { dataset } = await AnalyticsService.getPreprocessedDataset(userId, query);
    const distribution = BehavioralAnalyticsService.calculateDistribution(dataset.transactions);

    return {
      distribution,
      dataQuality: dataset.dataQuality,
    };
  },

  /**
   * 6. Behavioral Patterns & Account/Payment Analytics
   */
  async getBehavior(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);
    const { profile, features } = BehavioralAnalyticsService.calculateBehavioralProfile(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );
    const recurringPatterns = BehavioralAnalyticsService.detectRecurringPatterns(dataset.transactions);
    const paymentMethods = BehavioralAnalyticsService.calculatePaymentMethods(dataset.transactions);
    const accountAnalytics = BehavioralAnalyticsService.calculateAccountAnalytics(dataset.transactions);

    // Top 10 largest expenses
    const largeTransactions = dataset.expenseTransactions
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map((t) => ({
        id: t.transactionId,
        description: t.description,
        category: t.category,
        amount: t.displayAmount,
        date: t.dateString,
        accountName: t.accountName,
        paymentMethod: t.paymentMethod,
      }));

    return {
      profile,
      features,
      recurringPatterns,
      paymentMethods,
      accountAnalytics,
      largeTransactions,
      dataQuality: dataset.dataQuality,
    };
  },

  /**
   * Complete unified analytical payload for dashboard rendering
   */
  async getCompleteAnalytics(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    // Previous period for comparison
    const prevFilter = await AnalyticsService.buildFilter(userId, query, {
      from: dateRange.prevFrom,
      to: dateRange.prevTo,
    });
    const prevRawTxns = (await Transaction.find(prevFilter)
      .select('_id userId accountId destinationAccountId type amount date category subcategory paymentMethod description isDeleted')
      .populate('accountId', 'name type currency')
      .lean()) as unknown as RawTransactionDoc[];
    const prevDataset = PreprocessingService.process(prevRawTxns);

    const overview = DescriptiveAnalyticsService.calculateOverview(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );
    const comparison = TemporalAnalyticsService.calculateComparison(
      dataset.transactions,
      prevDataset.transactions
    );
    const trends = TemporalAnalyticsService.calculateTrends(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      query.granularity
    );
    const categories = DescriptiveAnalyticsService.calculateCategoryBreakdown(dataset.transactions);
    const weekdayWeekend = TemporalAnalyticsService.calculateWeekdayVsWeekend(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );
    const dayOfWeek = TemporalAnalyticsService.calculateDayOfWeekDistribution(dataset.transactions);
    const distribution = BehavioralAnalyticsService.calculateDistribution(dataset.transactions);
    const { profile, features } = BehavioralAnalyticsService.calculateBehavioralProfile(
      dataset.transactions,
      dateRange.from,
      dateRange.to
    );
    const recurringPatterns = BehavioralAnalyticsService.detectRecurringPatterns(dataset.transactions);
    const paymentMethods = BehavioralAnalyticsService.calculatePaymentMethods(dataset.transactions);
    const accountAnalytics = BehavioralAnalyticsService.calculateAccountAnalytics(dataset.transactions);

    const largeTransactions = dataset.expenseTransactions
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10)
      .map((t) => ({
        id: t.transactionId,
        description: t.description,
        category: t.category,
        amount: t.displayAmount,
        date: t.dateString,
        accountName: t.accountName,
        paymentMethod: t.paymentMethod,
      }));

    return {
      overview,
      comparison,
      trends: trends.trends,
      granularity: trends.granularity,
      categories,
      weekdayWeekend,
      dayOfWeek,
      distribution,
      profile,
      features,
      recurringPatterns,
      paymentMethods,
      accountAnalytics,
      largeTransactions,
      dataQuality: dataset.dataQuality,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: Continuous Time-Series with Rolling Averages
   */
  async getTimeSeries(userId: string, query: AnalyticsQueryInput, windowSize = 7) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    let granularity: TimeSeriesGranularity = 'daily';
    if (query.granularity && query.granularity !== 'auto') {
      granularity = query.granularity as TimeSeriesGranularity;
    } else {
      if (dateRange.periodDays <= 31) granularity = 'daily';
      else if (dateRange.periodDays <= 180) granularity = 'weekly';
      else granularity = 'monthly';
    }

    const timeSeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      granularity
    );

    const rollingStats = RollingStatisticsService.calculateRollingAverages(
      timeSeries.points,
      windowSize
    );

    return {
      timeSeries,
      rollingStats,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: Period-over-Period & Category Growth Trajectories
   */
  async getGrowthAnalysis(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    const timeSeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      'monthly'
    );

    const growth = GrowthAnalysisService.analyzeGrowth(timeSeries.points, dataset.transactions);

    return {
      growth,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: Spending Volatility & Predictability Analysis
   */
  async getVolatilityAnalysis(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    const monthlySeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      'monthly'
    );

    const dailySeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      'daily'
    );

    const volatility = VolatilityService.analyzeVolatility(
      monthlySeries.points,
      dailySeries.points,
      dataset.transactions
    );

    return {
      volatility,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: Cyclical Seasonality Analysis
   */
  async getSeasonalityAnalysis(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    const seasonality = SeasonalityService.analyzeSeasonality(dataset.transactions);

    return {
      seasonality,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: 30-Day Spending Momentum
   */
  async getSpendingMomentum(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    const momentum = SpendingMomentumService.calculateMomentum(dataset.transactions);

    return {
      momentum,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },

  /**
   * Module 9: Comprehensive Prioritized Trend Insights
   */
  async getTrendInsights(userId: string, query: AnalyticsQueryInput) {
    const { dataset, dateRange } = await AnalyticsService.getPreprocessedDataset(userId, query);

    const dailySeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      'daily'
    );

    const monthlySeries = TimeSeriesService.generateTimeSeries(
      dataset.transactions,
      dateRange.from,
      dateRange.to,
      'monthly'
    );

    const rollingStats = RollingStatisticsService.calculateRollingAverages(dailySeries.points, 7);
    const growth = GrowthAnalysisService.analyzeGrowth(monthlySeries.points, dataset.transactions);
    const volatility = VolatilityService.analyzeVolatility(
      monthlySeries.points,
      dailySeries.points,
      dataset.transactions
    );
    const seasonality = SeasonalityService.analyzeSeasonality(dataset.transactions);
    const momentum = SpendingMomentumService.calculateMomentum(dataset.transactions);

    const insights = TrendInsightsGeneratorService.generateTrendInsights({
      timeSeries: dailySeries,
      rollingStats,
      growth,
      volatility,
      seasonality,
      momentum,
    });

    return {
      insights,
      rollingStats,
      momentum,
      period: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
        periodDays: dateRange.periodDays,
      },
    };
  },
};
