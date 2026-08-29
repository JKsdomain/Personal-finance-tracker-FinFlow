'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  PlusCircle,
  AlertTriangle,
  RefreshCw,
  BarChart2,
  Activity,
  TrendingUp,
  Gauge,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { AnalyticsHeader } from '@/components/analytics/AnalyticsHeader';
import { AnalyticsFilters, type FilterState } from '@/components/analytics/AnalyticsFilters';
import { AnalyticsOverviewCards } from '@/components/analytics/AnalyticsOverviewCards';
import { SpendingTrendChart } from '@/components/analytics/SpendingTrendChart';
import { CategoryAnalysisSection } from '@/components/analytics/CategoryAnalysisSection';
import { TimePatternsSection } from '@/components/analytics/TimePatternsSection';
import { TransactionDistributionSection } from '@/components/analytics/TransactionDistributionSection';
import { BehavioralSummarySection } from '@/components/analytics/BehavioralSummarySection';
import { AccountPaymentSection } from '@/components/analytics/AccountPaymentSection';
import { AnalyticsSkeleton } from '@/components/analytics/AnalyticsSkeleton';

// Module 9 Specialized Analytics Components
import { RollingAveragesChart } from '@/components/analytics/RollingAveragesChart';
import { GrowthAnalysisCard } from '@/components/analytics/GrowthAnalysisCard';
import { VolatilityMatrixCard } from '@/components/analytics/VolatilityMatrixCard';
import { SeasonalityChart } from '@/components/analytics/SeasonalityChart';
import { SpendingMomentumCard } from '@/components/analytics/SpendingMomentumCard';
import { TrendInsightsSection } from '@/components/analytics/TrendInsightsSection';

import type { DescriptiveOverview, CategorySummary } from '@/lib/services/analytics/descriptive.service';
import type {
  TrendPoint,
  WeekdayWeekendAnalysis,
  DayOfWeekPoint,
  PeriodComparisonResult,
} from '@/lib/services/analytics/temporal.service';
import type {
  StatisticalDistribution,
  BehavioralProfile,
  PotentialRecurringPattern,
  PaymentMethodAnalytics,
  AccountAnalyticsSummary,
} from '@/lib/services/analytics/behavioral.service';
import type { DataQualityReport } from '@/lib/services/analytics/preprocessing.service';
import type { TimeSeriesResult } from '@/lib/services/analytics/time-series.service';
import type { RollingStatisticsResult } from '@/lib/services/analytics/rolling-statistics.service';
import type { GrowthAnalysisResult } from '@/lib/services/analytics/growth-analysis.service';
import type { VolatilityAnalysisResult } from '@/lib/services/analytics/volatility.service';
import type { SeasonalityAnalysisResult } from '@/lib/services/analytics/seasonality.service';
import type { SpendingMomentumResult } from '@/lib/services/analytics/spending-momentum.service';
import type { TrendInsightItem } from '@/lib/services/analytics/trend-insights-generator.service';

interface AnalyticsPayload {
  overview: DescriptiveOverview;
  comparison: PeriodComparisonResult;
  trends: TrendPoint[];
  granularity: 'daily' | 'weekly' | 'monthly';
  categories: CategorySummary[];
  weekdayWeekend: WeekdayWeekendAnalysis;
  dayOfWeek: DayOfWeekPoint[];
  distribution: StatisticalDistribution;
  profile: BehavioralProfile;
  recurringPatterns: PotentialRecurringPattern[];
  paymentMethods: PaymentMethodAnalytics[];
  accountAnalytics: AccountAnalyticsSummary[];
  largeTransactions: {
    id: string;
    description: string;
    category: string;
    amount: number;
    date: string;
    accountName: string;
    paymentMethod: string;
  }[];
  dataQuality: DataQualityReport;
}

interface AdvancedTimeSeriesData {
  timeSeries: TimeSeriesResult;
  rollingStats: RollingStatisticsResult;
}

interface AnalyticsClientProps {
  user: { name: string; email: string };
  accounts: { _id: string; name: string }[];
}

export function AnalyticsClient({ user, accounts }: AnalyticsClientProps) {
  const [filters, setFilters] = useState<FilterState>({
    period: '30d',
    startDate: '',
    endDate: '',
    accountIds: [],
    categories: [],
    transactionType: 'ALL',
    granularity: 'auto',
  });

  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'TIME_SERIES' | 'GROWTH' | 'SEASONALITY' | 'ALL'>('ALL');
  const [rollingWindow, setRollingWindow] = useState<number>(7);

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [timeSeriesData, setTimeSeriesData] = useState<AdvancedTimeSeriesData | null>(null);
  const [growthData, setGrowthData] = useState<GrowthAnalysisResult | null>(null);
  const [volatilityData, setVolatilityData] = useState<VolatilityAnalysisResult | null>(null);
  const [seasonalityData, setSeasonalityData] = useState<SeasonalityAnalysisResult | null>(null);
  const [momentumData, setMomentumData] = useState<SpendingMomentumResult | null>(null);
  const [trendInsights, setTrendInsights] = useState<TrendInsightItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(
    async (currentFilters: FilterState, windowSize: number) => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set('period', currentFilters.period);

        if (currentFilters.period === 'custom') {
          if (currentFilters.startDate) params.set('startDate', currentFilters.startDate);
          if (currentFilters.endDate) params.set('endDate', currentFilters.endDate);
        }

        if (currentFilters.accountIds.length > 0) {
          params.set('accountIds', currentFilters.accountIds.join(','));
        }
        if (currentFilters.categories.length > 0) {
          params.set('categories', currentFilters.categories.join(','));
        }
        if (currentFilters.transactionType !== 'ALL') {
          params.set('transactionType', currentFilters.transactionType);
        }
        if (currentFilters.granularity !== 'auto') {
          params.set('granularity', currentFilters.granularity);
        }

        const queryStr = params.toString();

        const [
          mainRes,
          tsRes,
          growthRes,
          volatilityRes,
          seasonalityRes,
          momentumRes,
          insightsRes,
        ] = await Promise.all([
          fetch(`/api/analytics?${queryStr}`),
          fetch(`/api/analytics/time-series?${queryStr}&window=${windowSize}`),
          fetch(`/api/analytics/growth?${queryStr}`),
          fetch(`/api/analytics/volatility?${queryStr}`),
          fetch(`/api/analytics/seasonality?${queryStr}`),
          fetch(`/api/analytics/momentum?${queryStr}`),
          fetch(`/api/analytics/trend-insights?${queryStr}`),
        ]);

        const [
          mainJson,
          tsJson,
          growthJson,
          volatilityJson,
          seasonalityJson,
          momentumJson,
          insightsJson,
        ] = await Promise.all([
          mainRes.json(),
          tsRes.json(),
          growthRes.json(),
          volatilityRes.json(),
          seasonalityRes.json(),
          momentumRes.json(),
          insightsRes.json(),
        ]);

        if (!mainRes.ok || !mainJson.success) {
          throw new Error(mainJson.error?.message || 'Failed to load financial analytics');
        }

        setData(mainJson.data);
        if (tsJson.success) setTimeSeriesData(tsJson.data);
        if (growthJson.success) setGrowthData(growthJson.data.growth);
        if (volatilityJson.success) setVolatilityData(volatilityJson.data.volatility);
        if (seasonalityJson.success) setSeasonalityData(seasonalityJson.data.seasonality);
        if (momentumJson.success) setMomentumData(momentumJson.data.momentum);
        if (insightsJson.success) setTrendInsights(insightsJson.data.insights || []);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchAnalytics(filters, rollingWindow);
  }, [filters, rollingWindow, fetchAnalytics]);

  const handleFilterChange = (partial: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleRefresh = () => {
    fetchAnalytics(filters, rollingWindow);
  };

  const hasZeroTransactions = !isLoading && data && data.overview.transactionCount === 0;

  return (
    <AppLayout user={user}>
      <div className="analytics-page-wrapper">
        {/* Workspace Header */}
        <AnalyticsHeader
          dataQuality={data?.dataQuality}
          onRefresh={handleRefresh}
          isLoading={isLoading}
        />

        {/* Global Filter Toolbar */}
        <AnalyticsFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          accounts={accounts}
          isLoading={isLoading}
        />

        {/* View Selection Tabs */}
        {data && !hasZeroTransactions && (
          <div className="flex items-center gap-2 mb-6 border-b border-border pb-2 overflow-x-auto">
            <button
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'ALL'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:text-foreground hover:bg-surface-hover'
              }`}
              onClick={() => setActiveTab('ALL')}
            >
              All Analytics
            </button>
            <button
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'OVERVIEW'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:text-foreground hover:bg-surface-hover'
              }`}
              onClick={() => setActiveTab('OVERVIEW')}
            >
              <BarChart2 size={14} /> Overview & Breakdown
            </button>
            <button
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'TIME_SERIES'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:text-foreground hover:bg-surface-hover'
              }`}
              onClick={() => setActiveTab('TIME_SERIES')}
            >
              <Activity size={14} /> Rolling Averages & Momentum
            </button>
            <button
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'GROWTH'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:text-foreground hover:bg-surface-hover'
              }`}
              onClick={() => setActiveTab('GROWTH')}
            >
              <TrendingUp size={14} /> Growth & Volatility
            </button>
            <button
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === 'SEASONALITY'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-secondary hover:text-foreground hover:bg-surface-hover'
              }`}
              onClick={() => setActiveTab('SEASONALITY')}
            >
              <Sparkles size={14} /> Seasonality & Insights
            </button>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="analytics-error-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} color="#EF4444" />
              <div>
                <p style={{ fontWeight: 600, color: '#0F172A', margin: 0 }}>Analytics Load Error</p>
                <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>{error}</p>
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {/* Zero Data Empty State */}
        {hasZeroTransactions && !error && (
          <div className="empty-state-card">
            <div className="empty-state-icon-box">
              <BarChart2 size={32} color="#2563EB" />
            </div>
            <h2 className="empty-state-title">No transactions found for this period</h2>
            <p className="empty-state-description">
              Adjust your date filter, account selection, or add transactions to begin uncovering behavioral patterns and statistical trends.
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <Link href="/transactions" className="btn btn-primary btn-sm">
                <PlusCircle size={14} /> Add Transaction
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleFilterChange({
                    period: '30d',
                    accountIds: [],
                    categories: [],
                    transactionType: 'ALL',
                  })
                }
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* Initial Loading Skeleton */}
        {isLoading && !data && <AnalyticsSkeleton />}

        {/* Main Analytics Content */}
        {data && !hasZeroTransactions && (
          <div className="analytics-sections-container space-y-6">
            {/* Top Prioritized Trend Insights */}
            {(activeTab === 'ALL' || activeTab === 'SEASONALITY') && trendInsights.length > 0 && (
              <TrendInsightsSection insights={trendInsights} />
            )}

            {/* 1. Overview Metric Cards */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <>
                <AnalyticsOverviewCards
                  overview={data.overview}
                  comparison={data.comparison}
                  isLoading={isLoading}
                />
                <SpendingTrendChart
                  trends={data.trends}
                  granularity={data.granularity}
                  isLoading={isLoading}
                />
              </>
            )}

            {/* 2. Module 9: Rolling Averages & Spending Momentum */}
            {(activeTab === 'ALL' || activeTab === 'TIME_SERIES') && (
              <>
                <RollingAveragesChart
                  timeSeries={timeSeriesData?.timeSeries}
                  rollingStats={timeSeriesData?.rollingStats}
                  windowSize={rollingWindow}
                  onWindowChange={setRollingWindow}
                />
                <SpendingMomentumCard momentumData={momentumData || undefined} />
              </>
            )}

            {/* 3. Module 9: Growth & Volatility Analysis */}
            {(activeTab === 'ALL' || activeTab === 'GROWTH') && (
              <>
                <GrowthAnalysisCard growthData={growthData || undefined} />
                <VolatilityMatrixCard volatilityData={volatilityData || undefined} />
              </>
            )}

            {/* 4. Module 9: Seasonality */}
            {(activeTab === 'ALL' || activeTab === 'SEASONALITY') && (
              <SeasonalityChart seasonalityData={seasonalityData || undefined} />
            )}

            {/* 5. Category Spending Breakdown & Concentration */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <CategoryAnalysisSection
                categories={data.categories}
                concentrationSummary={data.overview.categoryConcentration.summaryText}
                isLoading={isLoading}
              />
            )}

            {/* 6. Time Patterns: Weekday vs Weekend & Day of Week */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <TimePatternsSection
                weekdayWeekend={data.weekdayWeekend}
                dayOfWeek={data.dayOfWeek}
                isLoading={isLoading}
              />
            )}

            {/* 7. Statistical Distribution & Quartiles */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <TransactionDistributionSection
                distribution={data.distribution}
                isLoading={isLoading}
              />
            )}

            {/* 8. Behavioral Summary & Recurring Patterns */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <BehavioralSummarySection
                profile={data.profile}
                recurringPatterns={data.recurringPatterns}
                largeTransactions={data.largeTransactions}
                isLoading={isLoading}
              />
            )}

            {/* 9. Account Activity & Payment Instruments */}
            {(activeTab === 'ALL' || activeTab === 'OVERVIEW') && (
              <AccountPaymentSection
                accounts={data.accountAnalytics}
                paymentMethods={data.paymentMethods}
                isLoading={isLoading}
              />
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
