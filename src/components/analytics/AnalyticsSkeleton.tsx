'use client';

import React from 'react';

export function AnalyticsSkeleton() {
  return (
    <div className="analytics-page-container animate-pulse">
      {/* Overview Cards Skeleton */}
      <div className="analytics-metrics-grid">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="metric-card skeleton-card">
            <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 26, width: '65%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: '50%' }} />
          </div>
        ))}
      </div>

      {/* Main Chart Skeleton */}
      <div className="chart-card" style={{ marginTop: 24 }}>
        <div className="chart-card-header">
          <div className="skeleton" style={{ height: 20, width: 220 }} />
        </div>
        <div className="chart-card-body" style={{ height: 280, padding: 20 }}>
          <div className="skeleton" style={{ height: '100%', borderRadius: 8 }} />
        </div>
      </div>

      {/* Category Section Skeleton */}
      <div className="chart-card" style={{ marginTop: 24 }}>
        <div className="chart-card-header">
          <div className="skeleton" style={{ height: 20, width: 180 }} />
        </div>
        <div style={{ padding: 20 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 36, marginBottom: 12, borderRadius: 6 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
