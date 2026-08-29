'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from 'recharts';
import { Calendar, AlertCircle, Sparkles } from 'lucide-react';
import type { SeasonalityAnalysisResult } from '@/lib/services/analytics/seasonality.service';

interface SeasonalityChartProps {
  seasonalityData?: SeasonalityAnalysisResult;
}

export function SeasonalityChart({ seasonalityData }: SeasonalityChartProps) {
  if (!seasonalityData) return null;

  const { hasSufficientData, dataSufficiencyMessage, patterns, topSeasonalPeaks, confidence } =
    seasonalityData;

  const chartData = patterns.map((p) => ({
    name: p.monthName.slice(0, 3),
    fullName: p.monthName,
    deviation: p.deviationPercentage,
    spend: p.averageSpend,
    isPeak: p.isSeasonalPeak,
    isTrough: p.isSeasonalTrough,
    category: p.prominentCategory,
  }));

  return (
    <div className="card analytics-seasonality-card">
      <div className="card-header">
        <div className="card-title-group">
          <Calendar className="card-icon text-primary" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="card-title">Seasonality & Monthly Cyclical Variations</h3>
              <span className={`badge ${hasSufficientData ? 'badge-primary' : 'badge-warning'} text-xs`}>
                Confidence: {confidence}
              </span>
            </div>
            <p className="card-subtitle">{dataSufficiencyMessage}</p>
          </div>
        </div>
      </div>

      <div className="card-body">
        {!hasSufficientData && (
          <div className="p-4 rounded-lg bg-warning/10 border border-warning/20 mb-4 flex items-start gap-3">
            <AlertCircle className="text-warning shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-foreground">
              <span className="font-semibold block mb-0.5">Limited Seasonal Baseline</span>
              {dataSufficiencyMessage} As your transaction history matures over 6–12 months, FinFlow will automatically identify reliable recurring surges.
            </div>
          </div>
        )}

        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="name" stroke="var(--color-text-secondary)" fontSize={11} tickLine={false} />
              <YAxis
                stroke="var(--color-text-secondary)"
                fontSize={11}
                tickLine={false}
                tickFormatter={(val) => `${val > 0 ? '+' : ''}${val}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val: any, name: any, item: any) => [
                  `${Number(val) > 0 ? '+' : ''}${val}% vs Annual Avg (₹${item.payload.spend.toLocaleString('en-IN')})`,
                  'Cyclical Deviation',
                ]}
              />
              <ReferenceLine y={0} stroke="var(--color-border)" strokeWidth={1.5} />
              <Bar dataKey="deviation" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.deviation > 15 ? '#EF4444' : entry.deviation < -15 ? '#10B981' : '#6366F1'}
                    opacity={hasSufficientData ? 0.85 : 0.4}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {hasSufficientData && topSeasonalPeaks.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <h4 className="text-xs font-semibold text-secondary uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary" /> Prominent Seasonal Outlays
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {topSeasonalPeaks.slice(0, 2).map((peak) => (
                <div key={peak.monthName} className="p-3 rounded-lg bg-surface-hover border border-border text-xs">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-foreground">{peak.monthName}</span>
                    <span className="badge badge-danger text-xs">+{peak.deviationPercentage}% Surge</span>
                  </div>
                  <p className="text-secondary">{peak.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
