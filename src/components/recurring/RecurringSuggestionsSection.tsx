'use client';

import React from 'react';
import { Sparkles, Check, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { fromMinorUnits } from '@/lib/utils/decimal';
import type { IRecurringSuggestion } from '@/lib/db/models/RecurringSuggestion';

interface RecurringSuggestionsSectionProps {
  suggestions: IRecurringSuggestion[];
  onConfirm: (suggestionId: string) => void;
  onReject: (suggestionId: string) => void;
  isActionLoading?: boolean;
}

export function RecurringSuggestionsSection({
  suggestions,
  onConfirm,
  onReject,
  isActionLoading = false,
}: RecurringSuggestionsSectionProps) {
  if (!suggestions.length) return null;

  return (
    <div
      style={{
        background: '#F5F3FF',
        border: '1px solid #DDD6FE',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={18} color="#7C3AED" />
          <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#4C1D95' }}>
            Detected Recurring Patterns ({suggestions.length})
          </h3>
        </div>
        <span className="badge badge-neutral" style={{ fontSize: 11, background: 'white' }}>
          Historical Analysis
        </span>
      </div>

      <p style={{ fontSize: 13, color: '#6D28D9', margin: 0 }}>
        FinFlow detected repeated payments from your transaction history. Confirm to add them to your recurring cash flow.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {suggestions.map((s) => {
          const displayAmount = fromMinorUnits(s.estimatedAmount);

          return (
            <div
              key={s._id.toString()}
              style={{
                background: 'white',
                border: '1px solid #E9D5FF',
                borderRadius: 8,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                boxShadow: '0 2px 6px rgba(124, 58, 237, 0.05)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: '#0F172A' }}>
                    {s.sampleDescription}
                  </h4>
                  <span style={{ fontSize: 12, color: '#64748B' }}>
                    {s.suggestedCategoryName} · {s.frequency.toLowerCase()}
                  </span>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: s.type === 'INCOME' ? '#10B981' : '#EF4444' }}>
                    {s.type === 'INCOME' ? '+' : '-'}₹{displayAmount.toLocaleString('en-IN')}
                  </span>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#7C3AED' }}>
                    {s.confidenceScore}% Confidence
                  </div>
                </div>
              </div>

              {/* Explanations */}
              {s.explanation.length > 0 && (
                <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11, color: '#64748B', lineHeight: 1.4 }}>
                  {s.explanation.slice(0, 2).map((exp, idx) => (
                    <li key={idx}>{exp}</li>
                  ))}
                </ul>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => onConfirm(s._id.toString())}
                  disabled={isActionLoading}
                >
                  <Check size={13} /> Confirm
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onReject(s._id.toString())}
                  disabled={isActionLoading}
                  title="Dismiss suggestion"
                >
                  <X size={13} /> Ignore
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
