'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Sparkles, AlertOctagon, CheckCircle2, RefreshCw, AlertTriangle, ArrowRight } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { InsightsHeader } from '@/components/insights/InsightsHeader';
import { InsightsSummaryCards } from '@/components/insights/InsightsSummaryCards';
import { InsightFilters, type InsightFilterState } from '@/components/insights/InsightFilters';
import { InsightCard } from '@/components/insights/InsightCard';
import { AnomalyCard } from '@/components/insights/AnomalyCard';
import { InsightDetailDrawer } from '@/components/insights/InsightDetailDrawer';
import { InsightsSkeleton } from '@/components/insights/InsightsSkeleton';
import { useToast } from '@/components/ui/Toast';
import type { Insight, InsightSummary, InsightCategory } from '@/lib/services/intelligence/types';

interface InsightsClientProps {
  user: { name: string; email: string };
}

export function InsightsClient({ user }: InsightsClientProps) {
  const [filters, setFilters] = useState<InsightFilterState>({
    period: '30d',
    category: undefined,
    severity: undefined,
    status: 'ACTIVE',
  });

  const [insights, setInsights] = useState<Insight[]>([]);
  const [summary, setSummary] = useState<InsightSummary | null>(null);
  const [selectedInsight, setSelectedInsight] = useState<Insight | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { success, error: toastError } = useToast();

  const fetchInsights = useCallback(async (currentFilters: InsightFilterState) => {
    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('period', currentFilters.period);
      params.set('status', currentFilters.status);

      if (currentFilters.category) params.set('category', currentFilters.category);
      if (currentFilters.severity) params.set('severity', currentFilters.severity);

      const res = await fetch(`/api/insights?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.error?.message || 'Failed to generate financial intelligence');
      }

      setInsights(json.data.insights);
      setSummary(json.data.summary);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights(filters);
  }, [filters, fetchInsights]);

  const handleFilterChange = (partial: Partial<InsightFilterState>) => {
    setFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleRefresh = () => {
    fetchInsights(filters);
  };

  const handleInspect = (insight: Insight) => {
    setSelectedInsight(insight);
    setDrawerOpen(true);
  };

  const handleDismiss = async (fingerprint: string) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/insights/${encodeURIComponent(fingerprint)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DISMISSED' }),
      });
      const data = await res.json();
      if (data.success) {
        success('Insight dismissed', 'This observation will not appear in your active feed.');
        // Remove locally or re-fetch
        setInsights((prev) => prev.filter((i) => i.fingerprint !== fingerprint));
      } else {
        toastError('Failed to dismiss insight', data.error?.message);
      }
    } catch {
      toastError('Failed to dismiss insight', 'Please check your connection.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleResolve = async (fingerprint: string) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/insights/${encodeURIComponent(fingerprint)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'RESOLVED' }),
      });
      const data = await res.json();
      if (data.success) {
        success('Insight resolved', 'Marked as reviewed and resolved.');
        setInsights((prev) => prev.filter((i) => i.fingerprint !== fingerprint));
      } else {
        toastError('Failed to resolve insight', data.error?.message);
      }
    } catch {
      toastError('Failed to resolve insight', 'Please check your connection.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const spendingChangeCount = insights.filter(
    (i) => i.category === 'CATEGORY_CHANGE' || i.category === 'TREND'
  ).length;
  const savingsCount = insights.filter(
    (i) => i.category === 'SAVINGS' || i.category === 'CASH_FLOW'
  ).length;

  const anomalies = insights.filter((i) => i.category === 'ANOMALY');
  const otherInsights = insights.filter((i) => i.category !== 'ANOMALY');

  return (
    <AppLayout user={user}>
      <div className="analytics-page-wrapper">
        {/* Intelligence Workspace Header */}
        <InsightsHeader
          summary={summary || undefined}
          onRefresh={handleRefresh}
          isLoading={isLoading}
        />

        {/* 4 Summary KPI Cards */}
        <InsightsSummaryCards
          summary={summary || undefined}
          spendingChangeCount={spendingChangeCount}
          savingsCount={savingsCount}
          isLoading={isLoading}
          onFilterClick={(cat) => handleFilterChange({ category: cat as InsightCategory | undefined })}
        />

        {/* Filter Toolbar */}
        <InsightFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          isLoading={isLoading}
        />

        {/* Error State */}
        {error && (
          <div className="analytics-error-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertTriangle size={20} color="#EF4444" />
              <div>
                <p style={{ fontWeight: 600, color: '#0F172A', margin: 0 }}>
                  Intelligence Generation Error
                </p>
                <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>{error}</p>
              </div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && !summary && <InsightsSkeleton />}

        {/* Empty State / No Significant Changes */}
        {!isLoading && !error && insights.length === 0 && (
          <div className="empty-state-card">
            <div className="empty-state-icon-box" style={{ background: '#F5F3FF' }}>
              <Sparkles size={32} color="#8B5CF6" />
            </div>
            <h2 className="empty-state-title">No significant changes or anomalies detected</h2>
            <p className="empty-state-description">
              Your spending is consistent and within expected statistical baselines for this period. We will notify you when unusual patterns or noteworthy trends occur.
            </p>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <Link href="/analytics" className="btn btn-primary btn-sm">
                View Detailed Analytics <ArrowRight size={14} />
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleFilterChange({
                    period: '30d',
                    category: undefined,
                    severity: undefined,
                    status: 'ACTIVE',
                  })
                }
              >
                Reset Filters
              </button>
            </div>
          </div>
        )}

        {/* Insights Content */}
        {!isLoading && insights.length > 0 && (
          <div className="insights-feed-container">
            {/* 1. Anomalies Section (if any present) */}
            {anomalies.length > 0 && (
              <div className="intelligence-group-section">
                <div className="intelligence-group-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertOctagon size={18} color="#EF4444" />
                    <h2 className="intelligence-group-title">
                      Unusual Outliers & Spikes ({anomalies.length})
                    </h2>
                  </div>
                  <span className="intelligence-group-sub">
                    Multi-signal statistical detections requiring review
                  </span>
                </div>

                <div className="insights-cards-grid">
                  {anomalies.map((anomaly) => (
                    <AnomalyCard
                      key={anomaly.id}
                      anomaly={anomaly}
                      onInspect={handleInspect}
                      onDismiss={handleDismiss}
                      isDismissing={isActionLoading}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* 2. Trends, Patterns & Observations */}
            {otherInsights.length > 0 && (
              <div className="intelligence-group-section" style={{ marginTop: anomalies.length > 0 ? 32 : 0 }}>
                <div className="intelligence-group-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Sparkles size={18} color="#2563EB" />
                    <h2 className="intelligence-group-title">
                      Key Observations & Trends ({otherInsights.length})
                    </h2>
                  </div>
                  <span className="intelligence-group-sub">
                    Ranked by statistical significance and financial impact
                  </span>
                </div>

                <div className="insights-cards-grid">
                  {otherInsights.map((insight) => (
                    <InsightCard
                      key={insight.id}
                      insight={insight}
                      onInspect={handleInspect}
                      onDismiss={handleDismiss}
                      isDismissing={isActionLoading}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Detail & Explainability Drawer */}
        <InsightDetailDrawer
          insight={selectedInsight}
          isOpen={drawerOpen}
          onClose={() => {
            setDrawerOpen(false);
            setSelectedInsight(null);
          }}
          onDismiss={handleDismiss}
          onResolve={handleResolve}
          isActionLoading={isActionLoading}
        />
      </div>
    </AppLayout>
  );
}
