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
import type { StatisticalDistribution } from '@/lib/services/analytics/behavioral.service';

interface TransactionDistributionSectionProps {
  distribution?: StatisticalDistribution;
  isLoading: boolean;
}

const CustomHistogramTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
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
      <p style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', marginBottom: 4 }}>
        Range: {label}
      </p>
      <p style={{ fontSize: 12, color: '#8B5CF6', fontWeight: 600, margin: 0 }}>
        {payload[0].value} {payload[0].value === 1 ? 'transaction' : 'transactions'}
      </p>
    </div>
  );
};

export function TransactionDistributionSection({
  distribution,
  isLoading,
}: TransactionDistributionSectionProps) {
  if (isLoading) {
    return (
      <div className="chart-card">
        <div className="chart-card-header">
          <div className="skeleton" style={{ height: 20, width: 180 }} />
        </div>
        <div style={{ height: 240, padding: 20 }}>
          <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
        </div>
      </div>
    );
  }

  const hasData = distribution && distribution.count >= 2;

  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div>
          <h2 className="chart-card-title">Transaction Size Distribution & Statistics</h2>
          <p className="chart-card-subtitle">
            Statistical dispersion, quartiles, and frequency brackets across expense amounts
          </p>
        </div>
      </div>

      <div className="chart-card-body" style={{ padding: '20px' }}>
        {!hasData ? (
          <div className="empty-state" style={{ padding: '30px 10px' }}>
            <p className="empty-state-title">Insufficient transaction data</p>
            <p className="empty-state-description">
              Record at least 3 expense transactions to generate statistical distribution and quartile analytics.
            </p>
          </div>
        ) : (
          <div className="distribution-container">
            {/* Top Stat Summary Grid */}
            <div className="stats-pills-grid">
              <div className="stat-pill">
                <span className="stat-pill-label">Mean (Avg)</span>
                <span className="stat-pill-value">₹{distribution.mean.toLocaleString('en-IN')}</span>
              </div>
              <div className="stat-pill">
                <span className="stat-pill-label">Median (P50)</span>
                <span className="stat-pill-value">₹{distribution.median.toLocaleString('en-IN')}</span>
              </div>
              <div className="stat-pill">
                <span className="stat-pill-label">Std Deviation</span>
                <span className="stat-pill-value">±₹{distribution.standardDeviation.toLocaleString('en-IN')}</span>
              </div>
              <div className="stat-pill">
                <span className="stat-pill-label">Min / Max</span>
                <span className="stat-pill-value">
                  ₹{distribution.minimum.toLocaleString('en-IN')} – ₹{distribution.maximum.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="grid-2col" style={{ marginTop: 20 }}>
              {/* Histogram Chart */}
              <div>
                <h3 className="section-subheading">Expense Size Frequency Histogram</h3>
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={distribution.histogram}
                      margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#94A3B8' }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip content={<CustomHistogramTooltip />} />
                      <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quartiles & Percentiles Breakdown */}
              <div>
                <h3 className="section-subheading">Quartiles & Key Percentiles</h3>
                <div className="percentiles-table-wrapper">
                  <div className="percentiles-row">
                    <span className="percentile-label">P25 (First Quartile / Q1)</span>
                    <span className="percentile-val">
                      ₹{distribution.quartiles.q1.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="percentiles-row">
                    <span className="percentile-label">P50 (Median / Q2)</span>
                    <span className="percentile-val highlight-val">
                      ₹{distribution.quartiles.q2.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="percentiles-row">
                    <span className="percentile-label">P75 (Third Quartile / Q3)</span>
                    <span className="percentile-val">
                      ₹{distribution.quartiles.q3.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="percentiles-row">
                    <span className="percentile-label">P90 (90th Percentile)</span>
                    <span className="percentile-val">
                      ₹{distribution.percentiles.p90.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="percentiles-row">
                    <span className="percentile-label">P99 (99th Percentile)</span>
                    <span className="percentile-val">
                      ₹{distribution.percentiles.p99.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="percentiles-row" style={{ borderBottom: 'none' }}>
                    <span className="percentile-label">IQR (Interquartile Range)</span>
                    <span className="percentile-val" style={{ color: '#64748B' }}>
                      ₹{distribution.quartiles.iqr.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
