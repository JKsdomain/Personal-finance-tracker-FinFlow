'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  X,
} from 'lucide-react';
import type { Insight } from '@/lib/services/intelligence/types';

interface AnomalyCardProps {
  anomaly: Insight;
  onInspect: (anomaly: Insight) => void;
  onDismiss: (fingerprint: string) => void;
  isDismissing?: boolean;
}

export function AnomalyCard({
  anomaly,
  onInspect,
  onDismiss,
  isDismissing = false,
}: AnomalyCardProps) {
  const evidence = anomaly.anomalyEvidence;

  return (
    <div className="anomaly-card">
      <div className="anomaly-card-top">
        <div className="anomaly-badge-group">
          <span className="anomaly-alert-badge">
            <AlertOctagon size={13} /> Unusual Transaction
          </span>
          {anomaly.confidence === 'HIGH' && (
            <span className="confidence-pill confidence-high">High Confidence</span>
          )}
          {evidence && (
            <span className="evidence-count-pill">
              {evidence.signalsCount} Statistical {evidence.signalsCount === 1 ? 'Signal' : 'Signals'}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn-icon-subtle"
          onClick={() => onDismiss(anomaly.fingerprint)}
          disabled={isDismissing}
          title="Dismiss anomaly alert"
          aria-label="Dismiss anomaly alert"
        >
          <X size={15} />
        </button>
      </div>

      <div className="anomaly-card-content">
        <div className="anomaly-amount-row">
          <div>
            <h3 className="anomaly-title">{anomaly.title}</h3>
            <p className="anomaly-message">{anomaly.message}</p>
          </div>
          <div className="anomaly-amount-tag">
            ₹{(anomaly.currentValue || 0).toLocaleString('en-IN')}
          </div>
        </div>

        {/* Evidence Chips */}
        {evidence && (
          <div className="anomaly-chips-list">
            {evidence.multiplierOfMedian > 1 && (
              <span className="anomaly-chip">
                {evidence.multiplierOfMedian}× Category Median
              </span>
            )}
            {evidence.isIqrOutlier && (
              <span className="anomaly-chip">Above IQR Upper Boundary</span>
            )}
            {evidence.isZScoreOutlier && (
              <span className="anomaly-chip">Z-Score: +{evidence.zScore}σ</span>
            )}
            {evidence.isDailySpike && (
              <span className="anomaly-chip">Daily Spike Threshold</span>
            )}
          </div>
        )}

        {/* Explainability Bullets */}
        {anomaly.explanation.length > 0 && (
          <div className="anomaly-reasons-box">
            <span className="anomaly-reasons-label">Why this was flagged:</span>
            <ul className="anomaly-reasons-list">
              {anomaly.explanation.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="anomaly-card-footer">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onInspect(anomaly)}
        >
          View Statistical Breakdown <ArrowRight size={13} />
        </button>

        {anomaly.relatedTransactionIds.length > 0 && (
          <Link
            href={`/transactions?search=${encodeURIComponent(anomaly.relatedCategory || '')}`}
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--color-primary)', fontSize: 12 }}
          >
            Find in Transactions <ExternalLink size={12} style={{ marginLeft: 4 }} />
          </Link>
        )}
      </div>
    </div>
  );
}
