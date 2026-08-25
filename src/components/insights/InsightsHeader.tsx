'use client';

import React from 'react';
import { RefreshCw, Sparkles, AlertTriangle } from 'lucide-react';
import type { InsightSummary } from '@/lib/services/intelligence/types';

interface InsightsHeaderProps {
  summary?: InsightSummary;
  onRefresh: () => void;
  isLoading: boolean;
}

export function InsightsHeader({
  summary,
  onRefresh,
  isLoading,
}: InsightsHeaderProps) {
  const warningCount = summary?.warningCount || 0;

  return (
    <div className="insights-header">
      <div className="insights-header-left">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h1 className="app-header-title">Financial Intelligence & Insights</h1>
          {warningCount > 0 && (
            <span className="badge badge-warning" style={{ gap: 4, display: 'inline-flex', alignItems: 'center' }}>
              <AlertTriangle size={12} /> {warningCount} {warningCount === 1 ? 'Action Required' : 'Actions Required'}
            </span>
          )}
        </div>
        <p className="app-header-subtitle">
          Statistically explainable trend observations, spending-change detection, and multi-signal anomalies
        </p>
      </div>

      <div className="insights-header-right">
        {summary && (
          <div className="intelligence-health-pill">
            <Sparkles size={14} color="#8B5CF6" />
            <span>{summary.totalActive} Active Observations</span>
          </div>
        )}

        <button
          className="btn btn-secondary btn-sm"
          onClick={onRefresh}
          disabled={isLoading}
          title="Recalculate financial intelligence"
          aria-label="Refresh financial intelligence"
        >
          <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          <span>Refresh Analysis</span>
        </button>
      </div>
    </div>
  );
}
