'use client';

import React from 'react';
import { CreditCard, Wallet } from 'lucide-react';
import type {
  AccountAnalyticsSummary,
  PaymentMethodAnalytics,
} from '@/lib/services/analytics/behavioral.service';

interface AccountPaymentSectionProps {
  accounts?: AccountAnalyticsSummary[];
  paymentMethods?: PaymentMethodAnalytics[];
  isLoading: boolean;
}

export function AccountPaymentSection({
  accounts = [],
  paymentMethods = [],
  isLoading,
}: AccountPaymentSectionProps) {
  if (isLoading) {
    return (
      <div className="grid-2col">
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 140 }} />
          </div>
          <div style={{ padding: 20 }}>
            <div className="skeleton" style={{ height: 140, borderRadius: 8 }} />
          </div>
        </div>
        <div className="chart-card">
          <div className="chart-card-header">
            <div className="skeleton" style={{ height: 20, width: 140 }} />
          </div>
          <div style={{ padding: 20 }}>
            <div className="skeleton" style={{ height: 140, borderRadius: 8 }} />
          </div>
        </div>
      </div>
    );
  }

  const hasAccounts = accounts.length > 0;
  const hasPayments = paymentMethods.length > 0;

  return (
    <div className="grid-2col">
      {/* 1. Account-Level Analytics */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Account Activity & Net Flow</h2>
            <p className="chart-card-subtitle">Spending and income broken down per account</p>
          </div>
        </div>

        <div className="chart-card-body" style={{ padding: '16px 20px' }}>
          {!hasAccounts ? (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
              <p className="empty-state-description">No account transaction activity recorded.</p>
            </div>
          ) : (
            <div className="table-wrapper" style={{ border: '1px solid #F1F5F9', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Inflow</th>
                    <th>Outflow</th>
                    <th style={{ textAlign: 'right' }}>Net Flow</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((acc) => (
                    <tr key={acc.accountId}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Wallet size={14} color="#64748B" />
                          <span style={{ fontWeight: 600 }}>{acc.accountName}</span>
                        </div>
                      </td>
                      <td style={{ color: '#10B981', fontWeight: 500 }}>
                        ₹{acc.totalIncome.toLocaleString('en-IN')}
                      </td>
                      <td style={{ color: '#EF4444', fontWeight: 500 }}>
                        ₹{acc.totalExpenses.toLocaleString('en-IN')}
                      </td>
                      <td
                        style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color: acc.netFlow >= 0 ? '#10B981' : '#EF4444',
                        }}
                      >
                        {acc.netFlow >= 0 ? '+' : ''}₹{acc.netFlow.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 2. Payment Method Distribution */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <h2 className="chart-card-title">Payment Method Share</h2>
            <p className="chart-card-subtitle">Spending distribution by instrument</p>
          </div>
        </div>

        <div className="chart-card-body" style={{ padding: '20px' }}>
          {!hasPayments ? (
            <div className="empty-state" style={{ padding: '30px 10px' }}>
              <p className="empty-state-description">No payment instrument data available.</p>
            </div>
          ) : (
            <div className="payment-methods-list">
              {paymentMethods.map((pm) => (
                <div key={pm.paymentMethod} className="payment-method-item">
                  <div className="pm-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CreditCard size={14} color="#64748B" />
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{pm.paymentMethod}</span>
                      <span style={{ color: '#64748B', fontSize: 12 }}>({pm.transactionCount} txs)</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, color: '#0F172A' }}>
                        ₹{pm.totalSpending.toLocaleString('en-IN')}
                      </span>
                      <span className="badge badge-neutral">{pm.percentageOfSpending.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="category-bar-track" style={{ marginTop: 6 }}>
                    <div
                      className="category-bar-fill"
                      style={{
                        width: `${Math.min(100, Math.max(2, pm.percentageOfSpending))}%`,
                        background: '#3B82F6',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
