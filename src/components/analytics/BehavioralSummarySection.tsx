'use client';

import React from 'react';
import { Repeat, Zap, Award, Tag } from 'lucide-react';
import type {
  BehavioralProfile,
  PotentialRecurringPattern,
} from '@/lib/services/analytics/behavioral.service';

interface LargeTransactionItem {
  id: string;
  description: string;
  category: string;
  amount: number;
  date: string;
  accountName: string;
  paymentMethod: string;
}

interface BehavioralSummarySectionProps {
  profile?: BehavioralProfile;
  recurringPatterns?: PotentialRecurringPattern[];
  largeTransactions?: LargeTransactionItem[];
  isLoading: boolean;
}

export function BehavioralSummarySection({
  profile,
  recurringPatterns = [],
  largeTransactions = [],
  isLoading,
}: BehavioralSummarySectionProps) {
  if (isLoading) {
    return (
      <div className="grid-2col">
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 160 }} />
          </div>
          <div style={{ padding: 20 }}>
            <div className="skeleton" style={{ height: 120, borderRadius: 8 }} />
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 160 }} />
          </div>
          <div style={{ padding: 20 }}>
            <div className="skeleton" style={{ height: 120, borderRadius: 8 }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid-2col">
      {/* 1. Data-Driven Behavioral Profile */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Behavioral Spending Profile</h2>
            <p className="chart-card-subtitle">
              Factual statistical observations from your spending history
            </p>
          </div>
        </div>

        <div className="chart-card-body" style={{ padding: '20px' }}>
          {profile && profile.summaryBullets.length > 0 ? (
            <div className="behavioral-bullets-list">
              {profile.summaryBullets.map((bullet, idx) => (
                <div key={idx} className="behavioral-bullet-item">
                  <span className="behavioral-bullet-icon">
                    <Zap size={14} color="#2563EB" />
                  </span>
                  <p className="behavioral-bullet-text">{bullet}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
              <p className="empty-state-description">
                Insufficient transaction activity to build a behavioral profile.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 2. Potential Recurring Patterns Detector */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Potential Recurring Patterns</h2>
            <p className="chart-card-subtitle">
              Identified repetitive transactions (bills, subscriptions, transfers)
            </p>
          </div>
        </div>

        <div className="chart-card-body" style={{ padding: '20px' }}>
          {recurringPatterns.length > 0 ? (
            <div className="recurring-patterns-list">
              {recurringPatterns.slice(0, 4).map((rec) => (
                <div key={rec.id} className="recurring-pattern-card">
                  <div className="recurring-header">
                    <div className="recurring-title-box">
                      <Repeat size={14} color="#8B5CF6" />
                      <span className="recurring-name">{rec.description}</span>
                    </div>
                    <span className="recurring-amount">
                      ₹{rec.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="recurring-meta">
                    <span className="badge badge-neutral">{rec.category}</span>
                    <span className="recurring-interval">
                      {rec.occurrences} occurrences · {rec.label}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
              <p className="empty-state-description">
                No repeated recurring pattern detected in this time period.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Top Large-Value Transactions (Full width if spanning) */}
      {largeTransactions.length > 0 && (
        <div className="chart-card" style={{ gridColumn: '1 / -1' }}>
          <div className="chart-card-header">
            <div>
              <h2 className="chart-card-title">Largest Transactions</h2>
              <p className="chart-card-subtitle">
                High-value expense outlays recorded during the selected period
              </p>
            </div>
          </div>

          <div className="chart-card-body" style={{ padding: '16px 20px' }}>
            <div className="table-wrapper" style={{ border: '1px solid #F1F5F9', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th>Account</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {largeTransactions.slice(0, 5).map((tx, idx) => (
                    <tr key={tx.id}>
                      <td style={{ fontWeight: 600, color: '#64748B' }}>#{idx + 1}</td>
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
        </div>
      )}
    </div>
  );
}
