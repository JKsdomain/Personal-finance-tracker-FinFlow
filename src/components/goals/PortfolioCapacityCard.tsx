'use client';

import React from 'react';
import { Target, TrendingUp, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { PortfolioGoalAnalytics } from '@/lib/services/goals/goal-analytics.service';

interface PortfolioCapacityCardProps {
  portfolio?: PortfolioGoalAnalytics | null;
}

export function PortfolioCapacityCard({ portfolio }: PortfolioCapacityCardProps) {
  if (!portfolio || portfolio.totalActiveGoals === 0) return null;

  const {
    totalActiveGoals,
    totalTargetAmount,
    totalCurrentSaved,
    totalRemainingToSave,
    overallPortfolioProgress,
    totalRequiredMonthlySavings,
    estimatedMonthlySavingsCapacity,
    capacityStatus,
    capacityCoverageRatio,
    priorityInsights,
  } = portfolio;

  return (
    <div className="card goals-portfolio-card mb-6">
      <div className="card-header">
        <div className="card-title-group">
          <Target className="card-icon text-primary" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="card-title">Goals Portfolio & Savings Capacity</h3>
              {capacityStatus === 'CAPACITY_SURPLUS' && (
                <span className="badge badge-success flex items-center gap-1 text-xs">
                  <CheckCircle2 size={12} /> Capacity Surplus ({capacityCoverageRatio}%)
                </span>
              )}
              {capacityStatus === 'CAPACITY_DEFICIT' && (
                <span className="badge badge-warning flex items-center gap-1 text-xs">
                  <ShieldAlert size={12} /> Capacity Deficit ({capacityCoverageRatio}%)
                </span>
              )}
              {capacityStatus === 'CAPACITY_BALANCED' && (
                <span className="badge badge-primary flex items-center gap-1 text-xs">
                  Balanced Capacity
                </span>
              )}
            </div>
            <p className="card-subtitle">
              Tracking {totalActiveGoals} active goal{totalActiveGoals !== 1 ? 's' : ''} across your financial timeline
            </p>
          </div>
        </div>
      </div>

      <div className="card-body">
        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-secondary font-medium mb-1.5">
            <span>Portfolio Progress</span>
            <span className="text-foreground font-semibold">
              ₹{totalCurrentSaved.toLocaleString('en-IN')} / ₹{totalTargetAmount.toLocaleString('en-IN')} ({overallPortfolioProgress}%)
            </span>
          </div>
          <div className="w-full bg-surface-hover h-3 rounded-full overflow-hidden border border-border">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, overallPortfolioProgress))}%` }}
            />
          </div>
        </div>

        {/* Capacity vs Demand stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Required Monthly Savings</span>
            <span className="text-base font-bold text-foreground">
              ₹{totalRequiredMonthlySavings.toLocaleString('en-IN')}/mo
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Estimated Savings Capacity</span>
            <span className="text-base font-bold text-success">
              ₹{estimatedMonthlySavingsCapacity.toLocaleString('en-IN')}/mo
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Remaining to Fund</span>
            <span className="text-base font-bold text-foreground">
              ₹{totalRemainingToSave.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Priority Insights */}
        {priorityInsights.length > 0 && (
          <div className="text-xs text-secondary p-3 rounded bg-surface border border-border-light flex items-start gap-2">
            <AlertCircle size={15} className="text-primary shrink-0 mt-0.5" />
            <span>{priorityInsights[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
