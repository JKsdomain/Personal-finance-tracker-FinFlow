'use client';

import React from 'react';
import { TrendingUp, TrendingDown, Wallet, AlertCircle, CalendarClock } from 'lucide-react';
import type { CashFlowSummaryResult } from '@/lib/services/recurring/cash-flow.service';

interface CashFlowSummaryCardsProps {
  summary: CashFlowSummaryResult | null;
  isLoading: boolean;
}

export function CashFlowSummaryCards({ summary, isLoading }: CashFlowSummaryCardsProps) {
  if (isLoading || !summary) {
    return (
      <div className="analytics-metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="metric-card skeleton-card">
            <div className="skeleton" style={{ height: 14, width: '45%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 26, width: '65%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: '50%' }} />
          </div>
        ))}
      </div>
    );
  }

  const {
    horizonDays,
    expectedIncome,
    expectedExpenses,
    netExpectedCashFlow,
    commitmentsNext7Days,
    commitmentsNext30Days,
    recurringExpenseBurdenRatio,
    daysUntilNextExpense,
  } = summary;

  return (
    <div className="analytics-metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
      {/* 1. Expected Income */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Expected Inflow ({horizonDays}d)</span>
          <div className="metric-card-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="metric-card-value" style={{ color: '#10B981' }}>
          ₹{expectedIncome.toLocaleString('en-IN')}
        </div>
        <div className="metric-card-change metric-card-change-neutral">
          Scheduled recurring income
        </div>
      </div>

      {/* 2. Expected Expenses */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Expected Outflow ({horizonDays}d)</span>
          <div className="metric-card-icon" style={{ background: '#FEF2F2', color: '#EF4444' }}>
            <TrendingDown size={18} />
          </div>
        </div>
        <div className="metric-card-value" style={{ color: '#EF4444' }}>
          ₹{expectedExpenses.toLocaleString('en-IN')}
        </div>
        <div className="metric-card-change metric-card-change-neutral">
          {commitmentsNext7Days > 0
            ? `₹${commitmentsNext7Days.toLocaleString('en-IN')} due in next 7 days`
            : 'No expenses due in 7 days'}
        </div>
      </div>

      {/* 3. Net Cash Flow */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Net Projected Flow</span>
          <div
            className="metric-card-icon"
            style={{
              background: netExpectedCashFlow >= 0 ? '#F5F3FF' : '#FEF2F2',
              color: netExpectedCashFlow >= 0 ? '#8B5CF6' : '#EF4444',
            }}
          >
            <Wallet size={18} />
          </div>
        </div>
        <div
          className="metric-card-value"
          style={{ color: netExpectedCashFlow >= 0 ? '#0F172A' : '#EF4444' }}
        >
          {netExpectedCashFlow >= 0 ? '+' : ''}₹{netExpectedCashFlow.toLocaleString('en-IN')}
        </div>
        <div className="metric-card-change metric-card-change-neutral">
          Projected net cash margin
        </div>
      </div>

      {/* 4. Recurring Burden Ratio */}
      <div className="metric-card">
        <div className="metric-card-header">
          <span className="metric-card-label">Recurring Burden Ratio</span>
          <div className="metric-card-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <CalendarClock size={18} />
          </div>
        </div>
        <div className="metric-card-value">{recurringExpenseBurdenRatio.toFixed(1)}%</div>
        <div className="metric-card-change metric-card-change-neutral">
          {daysUntilNextExpense !== null
            ? `Next bill in ${daysUntilNextExpense} ${daysUntilNextExpense === 1 ? 'day' : 'days'}`
            : 'No upcoming commitments'}
        </div>
      </div>
    </div>
  );
}
