'use client';

import React from 'react';
import Link from 'next/link';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle,
  ExternalLink,
  Layers,
  Calendar,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import type { Insight } from '@/lib/services/intelligence/types';

interface InsightDetailDrawerProps {
  insight: Insight | null;
  isOpen: boolean;
  onClose: () => void;
  onDismiss: (fingerprint: string) => void;
  onResolve: (fingerprint: string) => void;
  isActionLoading?: boolean;
}

export function InsightDetailDrawer({
  insight,
  isOpen,
  onClose,
  onDismiss,
  onResolve,
  isActionLoading = false,
}: InsightDetailDrawerProps) {
  if (!isOpen || !insight) return null;

  const evidence = insight.anomalyEvidence;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="drawer-panel animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="badge badge-neutral">{insight.category.replace('_', ' ')}</span>
              {insight.severity === 'WARNING' && (
                <span className="badge badge-danger">Warning</span>
              )}
              {insight.severity === 'NOTICE' && (
                <span className="badge badge-warning">Notice</span>
              )}
              <span className="confidence-pill confidence-high">{insight.confidence} Confidence</span>
            </div>
            <h2 className="drawer-title">{insight.title}</h2>
          </div>

          <button
            type="button"
            className="btn-icon-subtle"
            onClick={onClose}
            aria-label="Close detail panel"
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="drawer-body">
          {/* Section 1: Overview Description */}
          <div className="drawer-section">
            <h3 className="drawer-section-title">Observation Summary</h3>
            <p className="drawer-text">{insight.message}</p>

            {insight.currentValue !== undefined && (
              <div className="insight-metric-box" style={{ marginTop: 12 }}>
                <div>
                  <span className="insight-metric-label">{insight.metricLabel || 'Primary Metric'}</span>
                  <p className="insight-metric-val">
                    ₹{insight.currentValue.toLocaleString('en-IN')}
                    {insight.previousValue !== undefined && insight.previousValue > 0 && (
                      <span className="insight-metric-prev">
                        (Baseline / Previous: ₹{insight.previousValue.toLocaleString('en-IN')})
                      </span>
                    )}
                  </p>
                </div>
                {insight.percentageChange !== null && insight.percentageChange !== undefined && (
                  <div
                    className={`badge ${
                      insight.percentageChange > 0 ? 'badge-danger' : 'badge-success'
                    }`}
                    style={{ fontSize: 14, fontWeight: 700 }}
                  >
                    {insight.percentageChange > 0 ? '+' : ''}
                    {insight.percentageChange.toFixed(1)}%
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Statistical Explainability */}
          <div className="drawer-section">
            <h3 className="drawer-section-title">Why This Was Flagged</h3>
            <div className="explainability-box">
              <ul className="drawer-reasons-list">
                {insight.explanation.map((reason, idx) => (
                  <li key={idx} className="drawer-reason-item">
                    <ShieldCheck size={16} color="#2563EB" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Section 3: Detailed Statistical Evidence Matrix (for Anomalies) */}
          {evidence && (
            <div className="drawer-section">
              <h3 className="drawer-section-title">Statistical Evidence Breakdown</h3>
              <div className="evidence-grid">
                <div className="evidence-card">
                  <span className="evidence-card-label">Category Median Comparison</span>
                  <p className="evidence-card-val">
                    {evidence.multiplierOfMedian > 1
                      ? `${evidence.multiplierOfMedian}× higher`
                      : 'Within normal range'}
                  </p>
                  <span className="evidence-card-sub">
                    Category Median: ₹{evidence.categoryMedian.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="evidence-card">
                  <span className="evidence-card-label">IQR Outlier Test</span>
                  <p className="evidence-card-val">
                    {evidence.isIqrOutlier ? 'Exceeds Upper Bound' : 'Within IQR Range'}
                  </p>
                  <span className="evidence-card-sub">
                    Threshold (Q3 + 1.5×IQR): ₹{evidence.iqrUpperBound.toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="evidence-card">
                  <span className="evidence-card-label">Z-Score Significance</span>
                  <p className="evidence-card-val">
                    {evidence.zScore > 0 ? `+${evidence.zScore}σ deviations` : 'Normal range'}
                  </p>
                  <span className="evidence-card-sub">
                    {evidence.isZScoreOutlier ? 'Statistically rare outlier' : 'Standard variance'}
                  </span>
                </div>

                <div className="evidence-card">
                  <span className="evidence-card-label">Overall Evidence Score</span>
                  <p className="evidence-card-val" style={{ color: 'var(--color-primary)' }}>
                    {evidence.signalsCount} / 3 Confirmatory Signals
                  </p>
                  <span className="evidence-card-sub">Multi-signal validation model</span>
                </div>
              </div>
            </div>
          )}

          {/* Section 4: Related Transactions */}
          {insight.relatedTransactions && insight.relatedTransactions.length > 0 && (
            <div className="drawer-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <h3 className="drawer-section-title" style={{ margin: 0 }}>
                  Related Source Transactions ({insight.relatedTransactions.length})
                </h3>
                {insight.relatedCategory && (
                  <Link
                    href={`/transactions?search=${encodeURIComponent(insight.relatedCategory)}`}
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: 12, color: 'var(--color-primary)' }}
                  >
                    Open in Transactions <ExternalLink size={12} style={{ marginLeft: 4 }} />
                  </Link>
                )}
              </div>

              <div className="table-wrapper" style={{ border: '1px solid var(--color-border)', borderRadius: 8 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Category</th>
                      <th>Account</th>
                      <th>Date</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {insight.relatedTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td style={{ fontWeight: 600, color: '#0F172A' }}>{tx.description}</td>
                        <td>
                          <span className="badge badge-neutral">{tx.category}</span>
                        </td>
                        <td style={{ color: '#64748B' }}>{tx.accountName}</td>
                        <td style={{ color: '#64748B' }}>{tx.date}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700, color: '#EF4444' }}>
                          ₹{tx.amount.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer Actions */}
        <div className="drawer-footer">
          <div style={{ display: 'flex', gap: 10 }}>
            {insight.status !== 'RESOLVED' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onResolve(insight.fingerprint);
                  onClose();
                }}
                disabled={isActionLoading}
              >
                <CheckCircle size={14} /> Mark as Resolved
              </button>
            )}

            {insight.status !== 'DISMISSED' && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  onDismiss(insight.fingerprint);
                  onClose();
                }}
                disabled={isActionLoading}
              >
                <X size={14} /> Dismiss
              </button>
            )}
          </div>

          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
