'use client';

import React from 'react';
import { PiggyBank, AlertTriangle, AlertOctagon, CheckCircle2, TrendingUp, Calendar } from 'lucide-react';
import type { BudgetAnalyticsSummary, BudgetHealthStatus } from '@/lib/services/budgets/budget-analytics.service';

interface BudgetOverviewCardProps {
  summary: BudgetAnalyticsSummary | null;
  isLoading: boolean;
}

export function BudgetOverviewCard({ summary, isLoading }: BudgetOverviewCardProps) {
  if (isLoading || !summary) {
    return (
      <div className="card skeleton-card" style={{ padding: 24 }}>
        <div className="skeleton" style={{ height: 24, width: '35%', marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 40, width: '60%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 16, width: '100%' }} />
      </div>
    );
  }

  const {
    totalAllocatedBudget,
    totalActualSpent,
    totalRemainingBudget,
    overallUtilizationPercentage,
    overallHealthStatus,
    budgetCount,
    criticalCount,
    overBudgetCount,
    warningCount,
    safeCount,
  } = summary;

  const getHealthBadge = (status: BudgetHealthStatus) => {
    switch (status) {
      case 'OVER_BUDGET':
        return (
          <span className="badge badge-danger" style={{ gap: 4 }}>
            <AlertOctagon size={12} /> Over Budget
          </span>
        );
      case 'CRITICAL':
        return (
          <span className="badge badge-danger" style={{ gap: 4 }}>
            <AlertTriangle size={12} /> Critical Risk
          </span>
        );
      case 'WARNING':
        return (
          <span className="badge badge-warning" style={{ gap: 4 }}>
            <AlertTriangle size={12} /> Pacing Fast
          </span>
        );
      default:
        return (
          <span className="badge badge-success" style={{ gap: 4 }}>
            <CheckCircle2 size={12} /> On Track
          </span>
        );
    }
  };

  const getProgressBarColor = () => {
    if (overallUtilizationPercentage > 100) return '#EF4444';
    if (overallUtilizationPercentage >= 85) return '#EF4444';
    if (overallUtilizationPercentage >= 70) return '#F59E0B';
    return '#10B981';
  };

  return (
    <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#64748B' }}>
            Monthly Budget Overview ({summary.month})
          </span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: '#0F172A', margin: 0 }}>
              ₹{totalActualSpent.toLocaleString('en-IN')}
            </h2>
            <span style={{ fontSize: 15, color: '#64748B', fontWeight: 500 }}>
              spent of ₹{totalAllocatedBudget.toLocaleString('en-IN')} budgeted
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {getHealthBadge(overallHealthStatus)}
          <span className="badge badge-neutral" style={{ fontSize: 12 }}>
            {budgetCount} {budgetCount === 1 ? 'Category Budget' : 'Category Budgets'}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
          <span style={{ color: getProgressBarColor() }}>
            {overallUtilizationPercentage.toFixed(1)}% Utilized
          </span>
          <span style={{ color: totalRemainingBudget >= 0 ? '#10B981' : '#EF4444' }}>
            {totalRemainingBudget >= 0
              ? `₹${totalRemainingBudget.toLocaleString('en-IN')} remaining`
              : `₹${Math.abs(totalRemainingBudget).toLocaleString('en-IN')} over budget`}
          </span>
        </div>

        <div style={{ height: 10, background: '#E2E8F0', borderRadius: 9999, overflow: 'hidden' }}>
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, overallUtilizationPercentage)}%`,
              background: getProgressBarColor(),
              borderRadius: 9999,
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>

      {/* 4 Micro KPI Pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: 11, color: '#64748B', display: 'block' }}>Safe Categories</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#10B981' }}>{safeCount}</span>
        </div>
        <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: 11, color: '#64748B', display: 'block' }}>Pacing Warning</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#F59E0B' }}>{warningCount}</span>
        </div>
        <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: 11, color: '#64748B', display: 'block' }}>Critical Risk</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#EF4444' }}>{criticalCount}</span>
        </div>
        <div style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
          <span style={{ fontSize: 11, color: '#64748B', display: 'block' }}>Over Budget</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#DC2626' }}>{overBudgetCount}</span>
        </div>
      </div>
    </div>
  );
}
