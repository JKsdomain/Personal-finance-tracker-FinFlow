'use client';

import React from 'react';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Minus, Sparkles } from 'lucide-react';
import type { GrowthAnalysisResult, GrowthTrajectory } from '@/lib/services/analytics/growth-analysis.service';

interface GrowthAnalysisCardProps {
  growthData?: GrowthAnalysisResult;
}

function getTrajectoryBadge(trajectory: GrowthTrajectory, rate: number | null) {
  switch (trajectory) {
    case 'STRONGLY_INCREASING':
      return (
        <span className="badge badge-danger flex items-center gap-1 text-xs">
          <ArrowUpRight size={12} /> {rate !== null ? `+${rate}%` : 'New Spend'}
        </span>
      );
    case 'INCREASING':
      return (
        <span className="badge badge-warning flex items-center gap-1 text-xs">
          <TrendingUp size={12} /> +{rate}%
        </span>
      );
    case 'DECREASING':
      return (
        <span className="badge badge-success flex items-center gap-1 text-xs">
          <TrendingDown size={12} /> {rate}%
        </span>
      );
    case 'STRONGLY_DECREASING':
      return (
        <span className="badge badge-success flex items-center gap-1 text-xs font-semibold">
          <ArrowDownRight size={12} /> {rate}%
        </span>
      );
    default:
      return (
        <span className="badge badge-neutral flex items-center gap-1 text-xs">
          <Minus size={12} /> Stable
        </span>
      );
  }
}

export function GrowthAnalysisCard({ growthData }: GrowthAnalysisCardProps) {
  if (!growthData) return null;

  const { periodComparison, categoryGrowth, fastestGrowingCategories, fastestDecliningCategories } =
    growthData;

  return (
    <div className="card analytics-growth-card">
      <div className="card-header">
        <div className="card-title-group">
          <TrendingUp className="card-icon text-primary" size={20} />
          <div>
            <h3 className="card-title">Growth Rate & Category Trajectories</h3>
            <p className="card-subtitle">
              Comparing {periodComparison.currentPeriodLabel} vs {periodComparison.previousPeriodLabel}
            </p>
          </div>
        </div>
      </div>

      <div className="card-body">
        {/* KPI Strip */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Expense Growth</span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-foreground">
                {periodComparison.expenseGrowthPercentage !== null
                  ? `${periodComparison.expenseGrowthPercentage > 0 ? '+' : ''}${periodComparison.expenseGrowthPercentage}%`
                  : 'N/A'}
              </span>
              <span className="text-xs text-secondary">
                (₹{Math.abs(periodComparison.expenseChange).toLocaleString('en-IN')})
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Income Growth</span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-foreground">
                {periodComparison.incomeGrowthPercentage !== null
                  ? `${periodComparison.incomeGrowthPercentage > 0 ? '+' : ''}${periodComparison.incomeGrowthPercentage}%`
                  : 'N/A'}
              </span>
              <span className="text-xs text-secondary">
                (₹{Math.abs(periodComparison.incomeChange).toLocaleString('en-IN')})
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Net Savings Shift</span>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-foreground">
                {periodComparison.savingsGrowthPercentage !== null
                  ? `${periodComparison.savingsGrowthPercentage > 0 ? '+' : ''}${periodComparison.savingsGrowthPercentage}%`
                  : 'N/A'}
              </span>
              <span className="text-xs text-secondary">
                (₹{Math.abs(periodComparison.savingsChange).toLocaleString('en-IN')})
              </span>
            </div>
          </div>
        </div>

        {/* Category Trajectories Table */}
        <div className="table-responsive">
          <table className="table w-full text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-secondary">
                <th className="text-left py-2">Category</th>
                <th className="text-right py-2">Current Spend</th>
                <th className="text-right py-2">Previous Spend</th>
                <th className="text-right py-2">Change</th>
                <th className="text-right py-2">Trajectory</th>
              </tr>
            </thead>
            <tbody>
              {categoryGrowth.slice(0, 6).map((cat) => (
                <tr key={cat.category} className="border-b border-border-light hover:bg-surface-hover">
                  <td className="py-2.5 font-medium text-foreground">{cat.category}</td>
                  <td className="py-2.5 text-right font-medium">₹{cat.currentAmount.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 text-right text-secondary">₹{cat.previousAmount.toLocaleString('en-IN')}</td>
                  <td className="py-2.5 text-right">
                    <span className={cat.absoluteChange > 0 ? 'text-danger' : cat.absoluteChange < 0 ? 'text-success' : 'text-secondary'}>
                      {cat.absoluteChange > 0 ? '+' : ''}₹{cat.absoluteChange.toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {getTrajectoryBadge(cat.trajectory, cat.growthRatePercentage)}
                  </td>
                </tr>
              ))}
              {categoryGrowth.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-secondary">
                    No category comparison data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
