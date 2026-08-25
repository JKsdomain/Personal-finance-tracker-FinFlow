'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Calendar, Sun, Clock } from 'lucide-react';
import type {
  WeekdayWeekendAnalysis,
  DayOfWeekPoint,
} from '@/lib/services/analytics/temporal.service';

interface TimePatternsSectionProps {
  weekdayWeekend?: WeekdayWeekendAnalysis;
  dayOfWeek?: DayOfWeekPoint[];
  isLoading: boolean;
}

const CustomDayTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; payload: DayOfWeekPoint }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;
  return (
    <div
      style={{
        background: 'white',
        border: '1px solid #E2E8F0',
        borderRadius: 8,
        padding: '10px 14px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
      }}
    >
      <p style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>{label}</p>
      <p style={{ fontSize: 12, color: '#2563EB', fontWeight: 600, margin: 0 }}>
        Total Spent: ₹{data.totalSpending.toLocaleString('en-IN')} ({data.percentageOfSpending.toFixed(1)}%)
      </p>
      <p style={{ fontSize: 12, color: '#64748B', margin: '2px 0 0 0' }}>
        {data.transactionCount} transactions · Avg ₹{data.averageTransaction.toLocaleString('en-IN')}/tx
      </p>
    </div>
  );
};

export function TimePatternsSection({
  weekdayWeekend,
  dayOfWeek = [],
  isLoading,
}: TimePatternsSectionProps) {
  if (isLoading) {
    return (
      <div className="grid-2col">
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 140 }} />
          </div>
          <div style={{ height: 220, padding: 20 }}>
            <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 140 }} />
          </div>
          <div style={{ height: 220, padding: 20 }}>
            <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
          </div>
        </div>
      </div>
    );
  }

  const hasDayData = dayOfWeek.length > 0 && dayOfWeek.some((d) => d.totalSpending > 0);

  return (
    <div className="grid-2col">
      {/* 1. Weekday vs Weekend Comparison */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Weekday vs. Weekend Behavior</h2>
            <p className="chart-card-subtitle">Normalized daily spend comparison</p>
          </div>
        </div>

        <div className="chart-card-body" style={{ padding: '20px' }}>
          {weekdayWeekend ? (
            <div className="weekday-weekend-container">
              <div className="weekday-weekend-split">
                {/* Weekdays */}
                <div className="weekday-card">
                  <div className="split-header">
                    <Clock size={16} color="#2563EB" />
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>Weekdays (Mon–Fri)</span>
                  </div>
                  <div className="split-amount">
                    ₹{weekdayWeekend.weekdayTotal.toLocaleString('en-IN')}
                  </div>
                  <div className="split-metric">
                    <span>Daily Avg:</span>
                    <strong>₹{weekdayWeekend.weekdayAverageDaily.toLocaleString('en-IN')}/day</strong>
                  </div>
                  <div className="split-sub">
                    {weekdayWeekend.weekdayCount} txs · Avg ₹{weekdayWeekend.weekdayAverageTransaction.toLocaleString('en-IN')}/tx
                  </div>
                </div>

                {/* Weekends */}
                <div className="weekend-card">
                  <div className="split-header">
                    <Sun size={16} color="#F59E0B" />
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>Weekends (Sat–Sun)</span>
                  </div>
                  <div className="split-amount">
                    ₹{weekdayWeekend.weekendTotal.toLocaleString('en-IN')}
                  </div>
                  <div className="split-metric">
                    <span>Daily Avg:</span>
                    <strong>₹{weekdayWeekend.weekendAverageDaily.toLocaleString('en-IN')}/day</strong>
                  </div>
                  <div className="split-sub">
                    {weekdayWeekend.weekendCount} txs · Avg ₹{weekdayWeekend.weekendAverageTransaction.toLocaleString('en-IN')}/tx
                  </div>
                </div>
              </div>

              {/* Summary Pill */}
              <div className="pattern-insight-box">
                <p className="pattern-insight-text">{weekdayWeekend.summaryText}</p>
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
              <p className="empty-state-description">No temporal pattern data available.</p>
            </div>
          )}
        </div>
      </div>

      {/* 2. Day of Week Distribution */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Day-of-Week Distribution</h2>
            <p className="chart-card-subtitle">Aggregated spending by day of the week</p>
          </div>
        </div>

        <div className="chart-card-body">
          {!hasDayData ? (
            <div className="empty-state" style={{ padding: '40px 10px' }}>
              <p className="empty-state-description">No day-of-week data available.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dayOfWeek} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="dayName"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tickFormatter={(name) => name.slice(0, 3)}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                />
                <Tooltip content={<CustomDayTooltip />} />
                <Bar dataKey="totalSpending" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
