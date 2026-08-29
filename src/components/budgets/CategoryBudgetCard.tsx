'use client';

import React from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Edit2,
  Trash2,
  TrendingUp,
  Clock,
  ArrowRight,
} from 'lucide-react';
import type { CategoryBudgetAnalysis, BudgetHealthStatus } from '@/lib/services/budgets/budget-analytics.service';

interface CategoryBudgetCardProps {
  budget: CategoryBudgetAnalysis;
  onEdit: (budget: CategoryBudgetAnalysis) => void;
  onDelete: (budgetId: string, categoryName: string) => void;
}

export function CategoryBudgetCard({
  budget,
  onEdit,
  onDelete,
}: CategoryBudgetCardProps) {
  const getHealthBadge = (status: BudgetHealthStatus) => {
    switch (status) {
      case 'OVER_BUDGET':
        return (
          <span className="badge badge-danger" style={{ gap: 3, fontSize: 10 }}>
            <AlertOctagon size={11} /> Over Budget
          </span>
        );
      case 'CRITICAL':
        return (
          <span className="badge badge-danger" style={{ gap: 3, fontSize: 10 }}>
            <AlertTriangle size={11} /> Critical
          </span>
        );
      case 'WARNING':
        return (
          <span className="badge badge-warning" style={{ gap: 3, fontSize: 10 }}>
            <AlertTriangle size={11} /> Warning
          </span>
        );
      default:
        return (
          <span className="badge badge-success" style={{ gap: 3, fontSize: 10 }}>
            <CheckCircle2 size={11} /> On Track
          </span>
        );
    }
  };

  const getProgressColor = (status: BudgetHealthStatus) => {
    if (status === 'OVER_BUDGET' || status === 'CRITICAL') return '#EF4444';
    if (status === 'WARNING') return '#F59E0B';
    return '#10B981';
  };

  return (
    <div
      className={`card ${
        budget.healthStatus === 'OVER_BUDGET' || budget.healthStatus === 'CRITICAL'
          ? 'card-border-warning'
          : ''
      }`}
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: budget.categoryColor || '#2563EB',
            }}
          />
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0F172A' }}>
            {budget.categoryName}
          </h3>
          <span className="badge badge-neutral" style={{ fontSize: 9, padding: '1px 5px' }}>
            {budget.categoryClassification}
          </span>
          {getHealthBadge(budget.healthStatus)}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="btn-icon-subtle"
            onClick={() => onEdit(budget)}
            title="Edit budget"
          >
            <Edit2 size={13} />
          </button>
          <button
            type="button"
            className="btn-icon-subtle btn-icon-danger"
            onClick={() => onDelete(budget.budgetId, budget.categoryName)}
            title="Delete budget"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Amounts */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div>
          <span style={{ fontSize: 20, fontWeight: 800, color: '#0F172A' }}>
            ₹{budget.actualSpent.toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: 13, color: '#64748B', marginLeft: 4 }}>
            / ₹{budget.budgetAmount.toLocaleString('en-IN')}
          </span>
        </div>
        <span
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: getProgressColor(budget.healthStatus),
          }}
        >
          {budget.utilizationPercentage.toFixed(1)}%
        </span>
      </div>

      {/* Progress Bar */}
      <div style={{ height: 8, background: '#F1F5F9', borderRadius: 9999, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${Math.min(100, budget.utilizationPercentage)}%`,
            background: getProgressColor(budget.healthStatus),
            borderRadius: 9999,
            transition: 'width 0.3s ease',
          }}
        />
      </div>

      {/* Velocity and Projections */}
      <div
        style={{
          background: '#F8FAFC',
          borderRadius: 8,
          padding: '8px 12px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          fontSize: 12,
        }}
      >
        <div>
          <span style={{ color: '#64748B', display: 'block' }}>Daily Velocity</span>
          <span style={{ fontWeight: 700, color: '#0F172A' }}>
            ₹{Math.round(budget.spendingVelocity).toLocaleString('en-IN')}/day
          </span>
        </div>
        <div>
          <span style={{ color: '#64748B', display: 'block' }}>Projected Month-End</span>
          <span
            style={{
              fontWeight: 700,
              color: budget.projectedVariance > 0 ? '#EF4444' : '#10B981',
            }}
          >
            ₹{budget.projectedEndSpend.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Insights */}
      {budget.insights.length > 0 && (
        <p style={{ fontSize: 12, color: '#64748B', margin: 0, lineHeight: 1.4 }}>
          {budget.insights[0]}
        </p>
      )}
    </div>
  );
}
