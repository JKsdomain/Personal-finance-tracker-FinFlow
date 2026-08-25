'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { PlusCircle, AlertTriangle, ArrowRight, RefreshCw, BarChart2 } from 'lucide-react';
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
import type { DescriptiveOverview, CategorySummary } from '@/lib/services/analytics/descriptive.service';
import type { TrendPoint, WeekdayWeekendAnalysis, DayOfWeekPoint, PeriodComparisonResult } from '@/lib/services/analytics/temporal.service';
import type {
  StatisticalDistribution,
  BehavioralProfile,
  PotentialRecurringPattern,
  PaymentMethodAnalytics,
  AccountAnalyticsSummary,
} from '@/lib/services/analytics/behavioral.service';
import type { DataQualityReport } from '@/lib/services/analytics/preprocessing.service';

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

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async (currentFilters: FilterState) => {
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

      const res = await fetch(`/api/analytics?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to load financial analytics');
      }

      setData(json.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(filters);
  }, [filters, fetchAnalytics]);

  const handleFilterChange = (partial: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleRefresh = () => {
    fetchAnalytics(filters);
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
          <div className="analytics-sections-container">
            {/* 1. Overview Metric Cards */}
            <AnalyticsOverviewCards
              overview={data.overview}
              comparison={data.comparison}
              isLoading={isLoading}
            />

            {/* 2. Spending & Cash Flow Trend Chart */}
            <SpendingTrendChart
              trends={data.trends}
              granularity={data.granularity}
              isLoading={isLoading}
            />

            {/* 3. Category Spending Breakdown & Concentration */}
            <CategoryAnalysisSection
              categories={data.categories}
              concentrationSummary={data.overview.categoryConcentration.summaryText}
              isLoading={isLoading}
            />

            {/* 4. Time Patterns: Weekday vs Weekend & Day of Week */}
            <TimePatternsSection
              weekdayWeekend={data.weekdayWeekend}
              dayOfWeek={data.dayOfWeek}
              isLoading={isLoading}
            />

            {/* 5. Statistical Distribution & Quartiles */}
            <TransactionDistributionSection
              distribution={data.distribution}
              isLoading={isLoading}
            />

            {/* 6. Behavioral Summary & Recurring Patterns */}
            <BehavioralSummarySection
              profile={data.profile}
              recurringPatterns={data.recurringPatterns}
              largeTransactions={data.largeTransactions}
              isLoading={isLoading}
            />

            {/* 7. Account Activity & Payment Instruments */}
            <AccountPaymentSection
              accounts={data.accountAnalytics}
              paymentMethods={data.paymentMethods}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
