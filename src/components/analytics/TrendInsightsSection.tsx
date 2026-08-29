'use client';

import React from 'react';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Activity,
  Calendar,
  Zap,
  ArrowRight,
} from 'lucide-react';
import type { TrendInsightItem, TrendInsightType } from '@/lib/services/analytics/trend-insights-generator.service';

interface TrendInsightsSectionProps {
  insights: TrendInsightItem[];
}

function getInsightIcon(type: TrendInsightType) {
  switch (type) {
    case 'GROWTH_SPIKE':
      return <TrendingUp className="text-warning" size={18} />;
    case 'SAVINGS_GROWTH':
      return <TrendingUp className="text-success" size={18} />;
    case 'SAVINGS_DECLINE':
      return <TrendingDown className="text-danger" size={18} />;
    case 'VOLATILITY_ALERT':
      return <AlertTriangle className="text-warning" size={18} />;
    case 'ROLLING_TREND':
      return <Activity className="text-primary" size={18} />;
    case 'SEASONAL_PEAK':
      return <Calendar className="text-purple-400" size={18} />;
    case 'MOMENTUM_ALERT':
      return <Zap className="text-amber-400" size={18} />;
    default:
      return <Sparkles className="text-primary" size={18} />;
  }
}

export function TrendInsightsSection({ insights }: TrendInsightsSectionProps) {
  if (!insights || insights.length === 0) return null;

  return (
    <div className="card analytics-trend-insights-card">
      <div className="card-header">
        <div className="card-title-group">
          <Sparkles className="card-icon text-primary" size={20} />
          <div>
            <h3 className="card-title">Prioritized Time-Series Intelligence</h3>
            <p className="card-subtitle">
              Key financial trajectories and behavioral signals detected across your timeline
            </p>
          </div>
        </div>
      </div>

      <div className="card-body">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-lg bg-surface-hover border border-border flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {getInsightIcon(item.type)}
                    <h4 className="text-sm font-semibold text-foreground">{item.title}</h4>
                  </div>
                  <span className={`badge ${item.confidence === 'HIGH' ? 'badge-primary' : 'badge-neutral'} text-[11px]`}>
                    {item.confidence} Confidence
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed mb-3">{item.message}</p>
              </div>

              {item.recommendation && (
                <div className="mt-2 pt-2 border-t border-border-light text-[11px] text-foreground font-medium flex items-center gap-1.5">
                  <ArrowRight size={12} className="text-primary shrink-0" />
                  <span>{item.recommendation}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
