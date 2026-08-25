'use client';

import React from 'react';
import {
  AlertTriangle,
  Info,
  Bell,
  ArrowRight,
  X,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Repeat,
  ShieldAlert,
} from 'lucide-react';
import type { Insight } from '@/lib/services/intelligence/types';

interface InsightCardProps {
  insight: Insight;
  onInspect: (insight: Insight) => void;
  onDismiss: (fingerprint: string) => void;
  isDismissing?: boolean;
}

export function InsightCard({
  insight,
  onInspect,
  onDismiss,
  isDismissing = false,
}: InsightCardProps) {
  const getSeverityBadge = () => {
    if (insight.severity === 'WARNING') {
      return (
        <span className="badge badge-danger" style={{ gap: 4 }}>
          <AlertTriangle size={12} /> Warning
        </span>
      );
    }
    if (insight.severity === 'NOTICE') {
      return (
        <span className="badge badge-warning" style={{ gap: 4 }}>
          <Bell size={12} /> Notice
        </span>
      );
    }
    return (
      <span className="badge badge-neutral" style={{ gap: 4 }}>
        <Info size={12} /> Info
      </span>
    );
  };

  const getConfidenceBadge = () => {
    if (insight.confidence === 'HIGH') {
      return <span className="confidence-pill confidence-high">High Confidence</span>;
    }
    if (insight.confidence === 'MEDIUM') {
      return <span className="confidence-pill confidence-medium">Moderate Confidence</span>;
    }
    return <span className="confidence-pill confidence-low">Preliminary Evidence</span>;
  };

  const getCategoryIcon = () => {
    switch (insight.category) {
      case 'ANOMALY':
        return <ShieldAlert size={16} color="#EF4444" />;
      case 'CATEGORY_CHANGE':
        return insight.percentageChange && insight.percentageChange > 0 ? (
          <TrendingUp size={16} color="#EF4444" />
        ) : (
          <TrendingDown size={16} color="#10B981" />
        );
      case 'RECURRING':
        return <Repeat size={16} color="#8B5CF6" />;
      default:
        return <Sparkles size={16} color="#2563EB" />;
    }
  };

  return (
    <div className={`intelligence-card ${insight.severity === 'WARNING' ? 'card-border-warning' : ''}`}>
      <div className="intelligence-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="intelligence-cat-icon">{getCategoryIcon()}</div>
          <span className="intelligence-cat-label">{insight.category.replace('_', ' ')}</span>
          {getSeverityBadge()}
          {getConfidenceBadge()}
        </div>

        {/* Quick Dismiss button */}
        <button
          type="button"
          className="btn-icon-subtle"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(insight.fingerprint);
          }}
          disabled={isDismissing}
          title="Dismiss insight"
          aria-label="Dismiss insight"
        >
          <X size={15} />
        </button>
      </div>

      <div className="intelligence-card-body">
        <h3 className="intelligence-card-title">{insight.title}</h3>
        <p className="intelligence-card-message">{insight.message}</p>

        {/* Supporting Metric Summary */}
        {insight.currentValue !== undefined && (
          <div className="insight-metric-box">
            <div>
              <span className="insight-metric-label">{insight.metricLabel || 'Current Metric'}</span>
              <p className="insight-metric-val">
                ₹{insight.currentValue.toLocaleString('en-IN')}
                {insight.previousValue !== undefined && insight.previousValue > 0 && (
                  <span className="insight-metric-prev">
                    vs ₹{insight.previousValue.toLocaleString('en-IN')} prior
                  </span>
                )}
              </p>
            </div>
            {insight.percentageChange !== null && insight.percentageChange !== undefined && (
              <div
                className={`badge ${
                  insight.percentageChange > 0 ? 'badge-danger' : 'badge-success'
                }`}
                style={{ fontSize: 13, fontWeight: 700 }}
              >
                {insight.percentageChange > 0 ? '+' : ''}
                {insight.percentageChange.toFixed(1)}%
              </div>
            )}
          </div>
        )}

        {/* Explanations preview */}
        {insight.explanation.length > 0 && (
          <ul className="insight-explanation-list">
            {insight.explanation.slice(0, 2).map((bullet, idx) => (
              <li key={idx} className="insight-explanation-bullet">
                {bullet}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="intelligence-card-footer">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onInspect(insight)}
          style={{ color: 'var(--color-primary)', fontWeight: 600, padding: 0 }}
        >
          Why this was detected & evidence <ArrowRight size={14} style={{ marginLeft: 4 }} />
        </button>

        <span className="insight-date-text">
          Detected {new Date(insight.detectedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
        </span>
      </div>
    </div>
  );
}
