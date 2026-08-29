'use client';

import React from 'react';
import { Gauge, ShieldCheck, AlertTriangle, HelpCircle } from 'lucide-react';
import type { VolatilityAnalysisResult, VolatilityRating } from '@/lib/services/analytics/volatility.service';

interface VolatilityMatrixCardProps {
  volatilityData?: VolatilityAnalysisResult;
}

function getRatingBadge(rating: VolatilityRating, cv: number) {
  switch (rating) {
    case 'LOW':
      return (
        <span className="badge badge-success flex items-center gap-1 text-xs">
          <ShieldCheck size={12} /> Low Volatility (CV: {cv.toFixed(2)})
        </span>
      );
    case 'MODERATE':
      return (
        <span className="badge badge-warning flex items-center gap-1 text-xs">
          Moderate (CV: {cv.toFixed(2)})
        </span>
      );
    case 'HIGH':
      return (
        <span className="badge badge-danger flex items-center gap-1 text-xs font-semibold">
          <AlertTriangle size={12} /> High Volatility (CV: {cv.toFixed(2)})
        </span>
      );
  }
}

export function VolatilityMatrixCard({ volatilityData }: VolatilityMatrixCardProps) {
  if (!volatilityData) return null;

  const { overallExpenseVolatility, categoryVolatilities, mostVolatileCategories, mostStableCategories } =
    volatilityData;

  return (
    <div className="card analytics-volatility-card">
      <div className="card-header">
        <div className="card-title-group">
          <Gauge className="card-icon text-primary" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="card-title">Spending Volatility & Predictability</h3>
              {getRatingBadge(
                overallExpenseVolatility.volatilityRating,
                overallExpenseVolatility.coefficientOfVariation
              )}
            </div>
            <p className="card-subtitle">{overallExpenseVolatility.stabilitySummary}</p>
          </div>
        </div>
      </div>

      <div className="card-body">
        {/* Core Volatility Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Mean Period Spend</span>
            <span className="text-lg font-bold text-foreground">
              ₹{overallExpenseVolatility.meanPeriodExpense.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Standard Deviation (σ)</span>
            <span className="text-lg font-bold text-foreground">
              ±₹{overallExpenseVolatility.standardDeviation.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-surface-hover border border-border">
            <span className="text-xs text-secondary block mb-1">Coefficient of Variation</span>
            <span className="text-lg font-bold text-foreground">
              {overallExpenseVolatility.coefficientOfVariation.toFixed(3)}
            </span>
          </div>
        </div>

        {/* Dual Column: Most Volatile vs Most Stable Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Volatile Categories */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary mb-3 flex items-center gap-1.5">
              <AlertTriangle size={14} className="text-warning" /> High Volatility Outlays
            </h4>
            <div className="space-y-2">
              {mostVolatileCategories.length > 0 ? (
                mostVolatileCategories.map((c) => (
                  <div key={c.category} className="p-2.5 rounded-md bg-surface-hover border border-border">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{c.category}</span>
                      <span className="text-xs font-mono font-semibold text-danger">CV {c.coefficientOfVariation.toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-secondary">{c.explanation}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-secondary italic p-3 bg-surface-hover rounded">No categories currently exhibit high volatility.</p>
              )}
            </div>
          </div>

          {/* Stable Categories */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary mb-3 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-success" /> Consistent & Predictable Outlays
            </h4>
            <div className="space-y-2">
              {mostStableCategories.length > 0 ? (
                mostStableCategories.map((c) => (
                  <div key={c.category} className="p-2.5 rounded-md bg-surface-hover border border-border">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{c.category}</span>
                      <span className="text-xs font-mono font-semibold text-success">CV {c.coefficientOfVariation.toFixed(2)}</span>
                    </div>
                    <p className="text-xs text-secondary">{c.explanation}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-secondary italic p-3 bg-surface-hover rounded">Insufficient data points to determine baseline stability.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
