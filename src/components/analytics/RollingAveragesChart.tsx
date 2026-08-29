'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Activity, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { RollingStatisticsResult } from '@/lib/services/analytics/rolling-statistics.service';
import type { TimeSeriesResult } from '@/lib/services/analytics/time-series.service';

interface RollingAveragesChartProps {
  timeSeries?: TimeSeriesResult;
  rollingStats?: RollingStatisticsResult;
  windowSize: number;
  onWindowChange: (size: number) => void;
}

export function RollingAveragesChart({
  timeSeries,
  rollingStats,
  windowSize,
  onWindowChange,
}: RollingAveragesChartProps) {
  const [showIncome, setShowIncome] = useState(true);

  if (!rollingStats || !rollingStats.points || rollingStats.points.length === 0) {
    return (
      <div className="card analytics-chart-card">
        <div className="card-header">
          <div className="card-title-group">
            <Activity className="card-icon text-primary" size={20} />
            <div>
              <h3 className="card-title">Rolling Spending Averages & Trend Direction</h3>
              <p className="card-subtitle">Smoothing short-term volatility</p>
            </div>
          </div>
        </div>
        <div className="empty-state p-6 text-center text-secondary">
          No historical time-series data available for the selected period.
        </div>
      </div>
    );
  }

  const { trendDirection, percentageChange, summaryText } = rollingStats;

  return (
    <div className="card analytics-chart-card">
      <div className="card-header flex-wrap gap-4">
        <div className="card-title-group">
          <Activity className="card-icon text-primary" size={20} />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="card-title">Rolling Spending Average & Trend Smoothing</h3>
              {trendDirection === 'UPWARD' && (
                <span className="badge badge-warning flex items-center gap-1 text-xs">
                  <TrendingUp size={12} /> Upward Trend {percentageChange ? `(+${percentageChange}%)` : ''}
                </span>
              )}
              {trendDirection === 'DOWNWARD' && (
                <span className="badge badge-success flex items-center gap-1 text-xs">
                  <TrendingDown size={12} /> Downward Trend {percentageChange ? `(${percentageChange}%)` : ''}
                </span>
              )}
              {trendDirection === 'STABLE' && (
                <span className="badge badge-neutral flex items-center gap-1 text-xs">
                  <Minus size={12} /> Stable
                </span>
              )}
            </div>
            <p className="card-subtitle">{summaryText}</p>
          </div>
        </div>

        {/* Window controls */}
        <div className="flex items-center gap-2">
          <div className="btn-group">
            <button
              className={`btn btn-sm ${windowSize === 7 ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onWindowChange(7)}
            >
              7-Day Window
            </button>
            <button
              className={`btn btn-sm ${windowSize === 14 ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onWindowChange(14)}
            >
              14-Day Window
            </button>
            <button
              className={`btn btn-sm ${windowSize === 30 ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => onWindowChange(30)}
            >
              30-Day Window
            </button>
          </div>

          <button
            className={`btn btn-sm ${showIncome ? 'btn-outline' : 'btn-ghost text-secondary'}`}
            onClick={() => setShowIncome(!showIncome)}
          >
            {showIncome ? 'Hide Income' : 'Show Income'}
          </button>
        </div>
      </div>

      <div className="card-body">
        <div style={{ width: '100%', height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rollingStats.points} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="expenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="incomeAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis
                dataKey="label"
                stroke="var(--color-text-secondary)"
                fontSize={11}
                tickLine={false}
              />
              <YAxis
                stroke="var(--color-text-secondary)"
                fontSize={11}
                tickLine={false}
                tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val: any, name: any) => [
                  `₹${Number(val || 0).toLocaleString('en-IN')}`,
                  name === 'actualExpense'
                    ? 'Actual Spend'
                    : name === 'rollingAverageExpense'
                    ? `${windowSize}-Period Rolling Avg`
                    : name === 'actualIncome'
                    ? 'Actual Income'
                    : name,
                ]}
              />
              <Legend
                verticalAlign="top"
                align="right"
                wrapperStyle={{ fontSize: '11px', paddingBottom: '8px' }}
              />

              {showIncome && (
                <Area
                  type="monotone"
                  dataKey="actualIncome"
                  name="Actual Income"
                  fill="url(#incomeAreaGrad)"
                  stroke="#10B981"
                  strokeWidth={1}
                  dot={false}
                />
              )}

              <Area
                type="monotone"
                dataKey="actualExpense"
                name="Actual Spend"
                fill="url(#expenseAreaGrad)"
                stroke="#EF4444"
                strokeWidth={1}
                strokeDasharray="2 2"
                dot={false}
              />

              <Line
                type="monotone"
                dataKey="rollingAverageExpense"
                name={`${windowSize}-Period Rolling Avg`}
                stroke="#6366F1"
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
