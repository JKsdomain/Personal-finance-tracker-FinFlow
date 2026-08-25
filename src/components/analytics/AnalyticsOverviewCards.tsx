'use client';

import React from 'react';
import {
  TrendingDown,
  TrendingUp,
  Calendar,
  Layers,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type { DescriptiveOverview } from '@/lib/services/analytics/descriptive.service';
import type { PeriodComparisonResult } from '@/lib/services/analytics/temporal.service';

interface AnalyticsOverviewCardsProps {
  overview?: DescriptiveOverview;
  comparison?: PeriodComparisonResult;
  isLoading: boolean;
}

function formatINR(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export function AnalyticsOverviewCards({
  overview,
  comparison,
  isLoading,
}: AnalyticsOverviewCardsProps) {
  if (isLoading || !overview) {
    return (
      <div className="analytics-metrics-grid">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="metric-card skeleton-card">
            <div className="skeleton" style={{ height: 16, width: '45%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 28, width: '70%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: '55%' }} />
          </div>
        ))}
      </div>
    );
  }

  const expChange = comparison?.changes?.expenses;
  const incChange = comparison?.changes?.income;
  const savChange = comparison?.changes?.savings;

  return (
    <div className="analytics-metrics-grid">
      {/* 1. Total Spending */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Total Spending</span>
          <div className="metric-card-icon" style={{ background: '#FEF2F2', color: '#EF4444' }}>
            <TrendingDown size={18} />
          </div>
        </div>
        <div className="metric-card-value">{formatINR(overview.totalExpenses)}</div>
        {expChange !== null && expChange !== undefined ? (
          <div
            className={`metric-card-change ${
              expChange <= 0 ? 'metric-card-change-up' : 'metric-card-change-down'
            }`}
          >
            {expChange >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(expChange).toFixed(1)}% vs previous period
          </div>
        ) : (
          <div className="metric-card-change metric-card-change-neutral">
            {overview.expenseTransactionCount} expense transactions
          </div>
        )}
      </div>

      {/* 2. Average Daily Spending */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Avg Daily Spend</span>
          <div className="metric-card-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Calendar size={18} />
          </div>
        </div>
        <div className="metric-card-value">{formatINR(overview.averageDailySpendActiveDays)}</div>
        <div className="metric-card-change metric-card-change-neutral">
          Across {overview.activeSpendingDaysCount} active days ({formatINR(overview.averageDailySpendPeriodDays)}/cal day)
        </div>
      </div>

      {/* 3. Transaction Count */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Transactions</span>
          <div className="metric-card-icon" style={{ background: '#F8FAFC', color: '#64748B' }}>
            <Layers size={18} />
          </div>
        </div>
        <div className="metric-card-value">{overview.transactionCount}</div>
        <div className="metric-card-change metric-card-change-neutral">
          Avg {formatINR(overview.averageTransaction)} (Median {formatINR(overview.medianTransaction)})
        </div>
      </div>

      {/* 4. Net Cash Flow */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Net Cash Flow</span>
          <div
            className="metric-card-icon"
            style={{
              background: overview.netCashFlow >= 0 ? '#ECFDF5' : '#FEF2F2',
              color: overview.netCashFlow >= 0 ? '#10B981' : '#EF4444',
            }}
          >
            {overview.netCashFlow >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
          </div>
        </div>
        <div
          className={`metric-card-value ${
            overview.netCashFlow >= 0 ? 'amount-positive' : 'amount-negative'
          }`}
        >
          {overview.netCashFlow >= 0 ? '+' : ''}
          {formatINR(overview.netCashFlow)}
        </div>
        <div className="metric-card-change metric-card-change-neutral">
          Income {formatINR(overview.totalIncome)} · Outflow {formatINR(overview.totalExpenses)}
        </div>
      </div>

      {/* 5. Savings Rate */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Savings Rate</span>
          <div className="metric-card-icon" style={{ background: '#F5F3FF', color: '#8B5CF6' }}>
            <PiggyBank size={18} />
          </div>
        </div>
        <div className="metric-card-value">
          {overview.savingsRate !== null ? `${overview.savingsRate.toFixed(1)}%` : '—'}
        </div>
        {savChange !== null && savChange !== undefined ? (
          <div
            className={`metric-card-change ${
              savChange >= 0 ? 'metric-card-change-up' : 'metric-card-change-down'
            }`}
          >
            {savChange >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(savChange).toFixed(1)}% savings delta
          </div>
        ) : (
          <div className="metric-card-change metric-card-change-neutral">
            {overview.totalIncome > 0 ? `${formatINR(overview.netCashFlow)} saved` : 'No income recorded'}
          </div>
        )}
      </div>
    </div>
  );
}
