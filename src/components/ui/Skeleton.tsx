'use client';

import React from 'react';

interface SkeletonProps {
  width?: string;
  height?: string;
  className?: string;
  rounded?: boolean;
}

export function Skeleton({ width = '100%', height = '20px', className = '', rounded = false }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${rounded ? 'skeleton-rounded' : ''} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="card" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
        <Skeleton width="120px" height="16px" />
        <Skeleton width="36px" height="36px" rounded />
      </div>
      <Skeleton width="160px" height="32px" />
      <div style={{ marginTop: '8px' }}>
        <Skeleton width="80px" height="14px" />
      </div>
    </div>
  );
}

export function ChartSkeleton({ height = '280px' }: { height?: string }) {
  return (
    <div style={{ height, display: 'flex', alignItems: 'flex-end', gap: '8px', padding: '16px' }}>
      {[60, 40, 75, 50, 85, 45, 65, 55, 70, 48, 80, 55].map((h, i) => (
        <div key={i} className="skeleton" style={{ flex: 1, height: `${h}%` }} />
      ))}
    </div>
  );
}

export function TransactionRowSkeleton() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px' }}>
      <Skeleton width="40px" height="40px" rounded />
      <div style={{ flex: 1 }}>
        <Skeleton width="60%" height="14px" />
        <div style={{ marginTop: '6px' }}>
          <Skeleton width="40%" height="12px" />
        </div>
      </div>
      <Skeleton width="80px" height="16px" />
    </div>
  );
}

export function AccountCardSkeleton() {
  return (
    <div className="card" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <Skeleton width="44px" height="44px" rounded />
        <div style={{ flex: 1 }}>
          <Skeleton width="120px" height="16px" />
          <div style={{ marginTop: '6px' }}>
            <Skeleton width="80px" height="13px" />
          </div>
        </div>
      </div>
      <Skeleton width="100%" height="1px" />
      <div style={{ marginTop: '16px' }}>
        <Skeleton width="140px" height="28px" />
      </div>
    </div>
  );
}
