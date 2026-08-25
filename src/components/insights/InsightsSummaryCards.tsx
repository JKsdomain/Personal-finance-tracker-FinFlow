'use client';

import React from 'react';
import { Sparkles, AlertOctagon, TrendingUp, PiggyBank } from 'lucide-react';
import type { InsightSummary } from '@/lib/services/intelligence/types';

interface InsightsSummaryCardsProps {
  summary?: InsightSummary;
  spendingChangeCount?: number;
  savingsCount?: number;
  isLoading: boolean;
  onFilterClick?: (category?: string) => void;
}

export function InsightsSummaryCards({
  summary,
  spendingChangeCount = 0,
  savingsCount = 0,
  isLoading,
  onFilterClick,
}: InsightsSummaryCardsProps) {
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

  return (
    <div className="analytics-metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
      {/* 1. Total Active Insights */}
      <div
        className="metric-card clickable-card"
        onClick={() => onFilterClick?.(undefined)}
        title="View all active insights"
      >
        <div className="metric-card-header">
          <span className="metric-card-label">Active Insights</span>
          <div className="metric-card-icon" style={{ background: '#F5F3FF', color: '#8B5CF6' }}>
            <Sparkles size={18} />
          </div>
        </div>
        <div className="metric-card-value">{summary.totalActive}</div>
        <div className="metric-card-change metric-card-change-neutral">
          {summary.warningCount} warnings · {summary.noticeCount} notices · {summary.infoCount} info
        </div>
      </div>

      {/* 2. Unusual Outliers / Anomalies */}
      <div
        className="metric-card clickable-card"
        onClick={() => onFilterClick?.('ANOMALY')}
        title="Filter by anomalies"
      >
        <div className="metric-card-header">
          <span className="metric-card-label">Anomalies & Spikes</span>
          <div
            className="metric-card-icon"
            style={{
              background: summary.anomalyCount > 0 ? '#FEF2F2' : '#F8FAFC',
              color: summary.anomalyCount > 0 ? '#EF4444' : '#64748B',
            }}
          >
            <AlertOctagon size={18} />
          </div>
        </div>
        <div className="metric-card-value" style={{ color: summary.anomalyCount > 0 ? '#EF4444' : 'inherit' }}>
          {summary.anomalyCount}
        </div>
        <div className="metric-card-change metric-card-change-neutral">
          {summary.anomalyCount > 0 ? 'Multi-signal statistical outliers' : 'No unusual transactions detected'}
        </div>
      </div>

      {/* 3. Category & Spending Changes */}
      <div
        className="metric-card clickable-card"
        onClick={() => onFilterClick?.('CATEGORY_CHANGE')}
        title="Filter by category changes"
      >
        <div className="metric-card-header">
          <span className="metric-card-label">Spending Shifts</span>
          <div className="metric-card-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <TrendingUp size={18} />
          </div>
        </div>
        <div className="metric-card-value">{spendingChangeCount}</div>
        <div className="metric-card-change metric-card-change-neutral">
          Period-over-period category fluctuations
        </div>
      </div>

      {/* 4. Savings & Cash Flow */}
      <div
        className="metric-card clickable-card"
        onClick={() => onFilterClick?.('SAVINGS')}
        title="Filter by savings and cash flow"
      >
        <div className="metric-card-header">
          <span className="metric-card-label">Savings & Flow</span>
          <div className="metric-card-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
            <PiggyBank size={18} />
          </div>
        </div>
        <div className="metric-card-value">{savingsCount}</div>
        <div className="metric-card-change metric-card-change-neutral">
          Net margin and savings trajectory
        </div>
      </div>
    </div>
  );
}
