'use client';

import React from 'react';
import { PieChart, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import type { CategoryAnalyticsResult } from '@/lib/services/categories/category.service';

interface CategoryAnalyticsCardProps {
  analytics: CategoryAnalyticsResult | null;
  isLoading: boolean;
}

export function CategoryAnalyticsCard({ analytics, isLoading }: CategoryAnalyticsCardProps) {
  if (isLoading || !analytics) {
    return (
      <div className="card skeleton-card" style={{ padding: 24 }}>
        <div className="skeleton" style={{ height: 20, width: '40%', marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 16, width: '100%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 120, width: '100%' }} />
      </div>
    );
  }

  const {
    totalExpense,
    essentialSpending,
    discretionarySpending,
    essentialRatio,
    discretionaryRatio,
    topCategories,
  } = analytics;

  return (
    <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0F172A' }}>
            Category Spending Intelligence
          </h3>
          <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>
            Essential (needs) vs Discretionary (wants) allocation
          </p>
        </div>
        <div className="badge badge-neutral" style={{ gap: 4 }}>
          <PieChart size={12} /> Total ₹{totalExpense.toLocaleString('en-IN')}
        </div>
      </div>

      {/* Ratio Progress Bar */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
          <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={13} /> Essential: ₹{essentialSpending.toLocaleString('en-IN')} ({essentialRatio}%)
          </span>
          <span style={{ color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Sparkles size={13} /> Discretionary: ₹{discretionarySpending.toLocaleString('en-IN')} ({discretionaryRatio}%)
          </span>
        </div>

        <div style={{ height: 10, background: '#E2E8F0', borderRadius: 9999, overflow: 'hidden', display: 'flex' }}>
          <div
            style={{
              width: `${essentialRatio}%`,
              background: '#10B981',
              transition: 'width 0.4s ease',
            }}
            title={`Essential: ${essentialRatio}%`}
          />
          <div
            style={{
              width: `${discretionaryRatio}%`,
              background: '#F59E0B',
              transition: 'width 0.4s ease',
            }}
            title={`Discretionary: ${discretionaryRatio}%`}
          />
        </div>
      </div>

      {/* Top Spending Categories List */}
      <div>
        <h4 style={{ fontSize: 13, fontWeight: 700, textTransform: 'uppercase', color: '#64748B', marginBottom: 12 }}>
          Top Expense Categories
        </h4>

        {topCategories.length === 0 ? (
          <p style={{ fontSize: 13, color: '#94A3B8' }}>No expense transactions recorded yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topCategories.map((cat) => (
              <div key={cat.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: cat.color }} />
                    {cat.name}
                    <span className="badge badge-neutral" style={{ fontSize: 9, padding: '1px 4px' }}>
                      {cat.classification}
                    </span>
                  </span>
                  <span style={{ fontWeight: 700, color: '#0F172A' }}>
                    ₹{cat.amount.toLocaleString('en-IN')} ({cat.percentage}%)
                  </span>
                </div>

                <div style={{ height: 6, background: '#F1F5F9', borderRadius: 4, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${cat.percentage}%`,
                      background: cat.color,
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
