'use client';

import React from 'react';
import { Gauge, Zap, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { SpendingMomentumResult, MomentumDirection } from '@/lib/services/analytics/spending-momentum.service';

interface SpendingMomentumCardProps {
  momentumData?: SpendingMomentumResult;
}

function getMomentumBadge(direction: MomentumDirection, pct: number | null) {
  switch (direction) {
    case 'INCREASING':
      return (
        <span className="badge badge-warning flex items-center gap-1 text-xs">
          <TrendingUp size={12} /> Accelerating {pct !== null ? `(+${pct}%)` : ''}
        </span>
      );
    case 'DECREASING':
      return (
        <span className="badge badge-success flex items-center gap-1 text-xs">
          <TrendingDown size={12} /> Decelerating {pct !== null ? `(${pct}%)` : ''}
        </span>
      );
    default:
      return (
        <span className="badge badge-neutral flex items-center gap-1 text-xs">
          <Minus size={12} /> Stable Pace
        </span>
      );
  }
}

export function SpendingMomentumCard({ momentumData }: SpendingMomentumCardProps) {
  if (!momentumData) return null;

  const {
    recent30dTotalExpense,
    prior30dTotalExpense,
    totalMomentumPercentage,
    totalDirection,
    recent30dDiscretionary,
    prior30dDiscretionary,
    discretionaryMomentumPercentage,
    discretionaryDirection,
    categoryMomentums,
    summaryText,
  } = momentumData;

  return (
    <div className="card analytics-momentum-card">
      <div className="card-header">
        <div className="card-title-group">
          <Zap className="card-icon text-primary" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="card-title">Spending Momentum</h3>
              {getMomentumBadge(totalDirection, totalMomentumPercentage)}
            </div>
            <p className="card-subtitle">{summaryText}</p>
          </div>
        </div>
      </div>

      <div className="card-body">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Total Spend Momentum */}
          <div className="p-3.5 rounded-lg bg-surface-hover border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Total Spending</span>
              {getMomentumBadge(totalDirection, totalMomentumPercentage)}
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs text-secondary block">Recent 30 Days</span>
                <span className="text-base font-bold text-foreground">₹{recent30dTotalExpense.toLocaleString('en-IN')}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-secondary block">Prior 30 Days</span>
                <span className="text-sm text-secondary font-medium">₹{prior30dTotalExpense.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          {/* Discretionary Momentum */}
          <div className="p-3.5 rounded-lg bg-surface-hover border border-border">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-secondary uppercase tracking-wider">Discretionary Spend</span>
              {getMomentumBadge(discretionaryDirection, discretionaryMomentumPercentage)}
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs text-secondary block">Recent 30 Days</span>
                <span className="text-base font-bold text-foreground">₹{recent30dDiscretionary.toLocaleString('en-IN')}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-secondary block">Prior 30 Days</span>
                <span className="text-sm text-secondary font-medium">₹{prior30dDiscretionary.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top Category Velocity Shifts */}
        {categoryMomentums.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-secondary uppercase tracking-wider block mb-2">
              Category Velocity Highlights
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {categoryMomentums.slice(0, 3).map((cat) => (
                <div key={cat.category} className="p-2.5 rounded bg-surface border border-border text-xs">
                  <div className="flex items-center justify-between font-medium text-foreground mb-1">
                    <span>{cat.category}</span>
                    <span className={cat.direction === 'INCREASING' ? 'text-danger' : cat.direction === 'DECREASING' ? 'text-success' : 'text-secondary'}>
                      {cat.momentumPercentage !== null ? `${cat.momentumPercentage > 0 ? '+' : ''}${cat.momentumPercentage}%` : 'N/A'}
                    </span>
                  </div>
                  <span className="text-secondary text-[11px]">
                    ₹{cat.recent30dSpend.toLocaleString('en-IN')} vs ₹{cat.prior30dSpend.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
