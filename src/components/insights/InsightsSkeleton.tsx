'use client';

import React from 'react';

export function InsightsSkeleton() {
  return (
    <div className="insights-feed animate-pulse" style={{ marginTop: 24 }}>
      {/* 4 Summary Cards Skeleton */}
      <div className="analytics-metrics-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 24 }}>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="metric-card skeleton-card">
            <div className="skeleton" style={{ height: 14, width: '45%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 26, width: '65%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: '50%' }} />
          </div>
        ))}
      </div>

      {/* Cards List Skeleton */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="intelligence-card skeleton-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="skeleton" style={{ height: 18, width: 140 }} />
              <div className="skeleton" style={{ height: 18, width: 80 }} />
            </div>
            <div className="skeleton" style={{ height: 22, width: '60%', marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 14, width: '85%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 14, width: '70%', marginBottom: 16 }} />
            <div className="skeleton" style={{ height: 32, width: '30%' }} />
          </div>
        ))}
      </div>
    </div>
  );
}
