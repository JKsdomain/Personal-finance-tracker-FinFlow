'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { TrendPoint } from '@/lib/services/analytics/temporal.service';

interface SpendingTrendChartProps {
  trends?: TrendPoint[];
  granularity?: 'daily' | 'weekly' | 'monthly';
  isLoading: boolean;
}

const CustomTrendTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'white',
        border: '1px solid #E2E8F0',
        borderRadius: 10,
        padding: '12px 16px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
        minWidth: 180,
      }}
    >
      <p style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>{label}</p>
      {payload.map((p) => (
        <div
          key={p.name}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: 12,
            marginBottom: 4,
          }}
        >
          <span style={{ color: '#64748B' }}>{p.name}:</span>
          <span style={{ fontWeight: 700, color: p.color }}>
            ₹{typeof p.value === 'number' ? p.value.toLocaleString('en-IN') : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export function SpendingTrendChart({
  trends = [],
  granularity = 'daily',
  isLoading,
}: SpendingTrendChartProps) {
  const [showMovingAvg, setShowMovingAvg] = useState(true);
  const [showIncome, setShowIncome] = useState(true);
  const [showSavings, setShowSavings] = useState(false);

  if (isLoading) {
    return (
      <div className="chart-card">
        <div className="chart-card-header">
          <div className="skeleton" style={{ height: 20, width: 180 }} />
        </div>
        <div className="chart-card-body" style={{ height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="skeleton" style={{ height: '80%', width: '90%', borderRadius: 8 }} />
        </div>
      </div>
    );
  }

  const hasData = trends.length > 0 && trends.some((t) => t.expenses > 0 || t.income > 0);

  return (
    <div className="chart-card">
      <div className="chart-card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="chart-card-title">Spending & Cash Flow Trend</h2>
          <p className="chart-card-subtitle">
            {granularity === 'daily'
              ? 'Daily spending with 7-day rolling moving average'
              : granularity === 'weekly'
              ? 'Weekly aggregated cash flow'
              : 'Monthly cash flow progression'}
          </p>
        </div>

        {/* Series Toggles */}
        {hasData && (
          <div className="chart-toggles">
            <button
              type="button"
              className={`chart-toggle-btn ${showMovingAvg ? 'chart-toggle-active' : ''}`}
              onClick={() => setShowMovingAvg((v) => !v)}
              title="Toggle moving average trendline"
            >
              <span className="chart-toggle-dot" style={{ background: '#F59E0B' }} />
              Moving Avg
            </button>
            <button
              type="button"
              className={`chart-toggle-btn ${showIncome ? 'chart-toggle-active' : ''}`}
              onClick={() => setShowIncome((v) => !v)}
              title="Toggle income series"
            >
              <span className="chart-toggle-dot" style={{ background: '#10B981' }} />
              Income
            </button>
            <button
              type="button"
              className={`chart-toggle-btn ${showSavings ? 'chart-toggle-active' : ''}`}
              onClick={() => setShowSavings((v) => !v)}
              title="Toggle savings series"
            >
              <span className="chart-toggle-dot" style={{ background: '#8B5CF6' }} />
              Savings
            </button>
          </div>
        )}
      </div>

      <div className="chart-card-body">
        {!hasData ? (
          <div className="empty-state" style={{ padding: '60px 20px' }}>
            <p className="empty-state-title" style={{ fontSize: 16 }}>
              No trend data available
            </p>
            <p className="empty-state-description">
              Record transactions across multiple days to view financial trends and moving averages.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="analyticsExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="analyticsIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="dateLabel"
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
              />
              <Tooltip content={<CustomTrendTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                formatter={(val) => <span style={{ color: '#475569', fontWeight: 500 }}>{val}</span>}
              />

              {showIncome && (
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#analyticsIncomeGrad)"
                />
              )}

              <Area
                type="monotone"
                dataKey="expenses"
                name="Expenses"
                stroke="#EF4444"
                strokeWidth={2}
                fill="url(#analyticsExpenseGrad)"
              />

              {showSavings && (
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Net Savings"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              )}

              {showMovingAvg && (
                <Line
                  type="monotone"
                  dataKey="movingAverageExpenses"
                  name="7-Day Moving Avg"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
