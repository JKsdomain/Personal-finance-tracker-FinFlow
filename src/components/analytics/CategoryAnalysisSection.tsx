'use client';

import React, { useState } from 'react';
import { PieChart, ArrowUpDown, ChevronDown, ChevronRight, Layers } from 'lucide-react';
import type { CategorySummary } from '@/lib/services/analytics/descriptive.service';

interface CategoryAnalysisSectionProps {
  categories?: CategorySummary[];
  concentrationSummary?: string;
  isLoading: boolean;
}

type SortField = 'amount' | 'count' | 'percentage' | 'avg';

const CATEGORY_COLORS = [
  '#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#64748B'
];

export function CategoryAnalysisSection({
  categories = [],
  concentrationSummary,
  isLoading,
}: CategoryAnalysisSectionProps) {
  const [sortField, setSortField] = useState<SortField>('amount');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  if (isLoading) {
    return (
      <div className="chart-card">
        <div className="chart-card-header">
          <div className="skeleton" style={{ height: 20, width: 160 }} />
        </div>
        <div style={{ padding: 20 }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 32, marginBottom: 12, borderRadius: 6 }} />
          ))}
        </div>
      </div>
    );
  }

  const toggleCategoryExpand = (cat: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const sortedCategories = [...categories].sort((a, b) => {
    let diff = 0;
    if (sortField === 'amount') diff = b.totalAmount - a.totalAmount;
    else if (sortField === 'count') diff = b.count - a.count;
    else if (sortField === 'percentage') diff = b.percentage - a.percentage;
    else if (sortField === 'avg') diff = b.avgTransaction - a.avgTransaction;
    return sortAsc ? -diff : diff;
  });

  const hasData = categories.length > 0;

  return (
    <div className="chart-card">
      <div className="chart-card-header">
        <div>
          <h2 className="chart-card-title">Category Spending & Concentration</h2>
          <p className="chart-card-subtitle">
            {concentrationSummary || 'Distribution and ranking of expenses across all categories'}
          </p>
        </div>
      </div>

      <div className="chart-card-body" style={{ padding: '16px 20px' }}>
        {!hasData ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <p className="empty-state-title">No category data</p>
            <p className="empty-state-description">Add expense transactions with categories to view detailed breakdowns.</p>
          </div>
        ) : (
          <>
            {/* Visual Ranking Bars */}
            <div className="category-bars-list" style={{ marginBottom: 24 }}>
              {categories.slice(0, 5).map((cat, idx) => (
                <div key={cat.category} className="category-bar-item">
                  <div className="category-bar-header">
                    <div className="category-bar-name">
                      <span
                        className="category-bar-dot"
                        style={{ background: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                      />
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{cat.category}</span>
                      <span style={{ color: '#64748B', fontSize: 12, marginLeft: 6 }}>
                        ({cat.count} {cat.count === 1 ? 'tx' : 'txs'})
                      </span>
                    </div>
                    <div className="category-bar-values">
                      <span style={{ fontWeight: 700, color: '#0F172A' }}>
                        ₹{cat.totalAmount.toLocaleString('en-IN')}
                      </span>
                      <span className="category-bar-pct">{cat.percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="category-bar-track">
                    <div
                      className="category-bar-fill"
                      style={{
                        width: `${Math.min(100, Math.max(2, cat.percentage))}%`,
                        background: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Sortable Category Data Table */}
            <div className="table-wrapper" style={{ border: '1px solid #F1F5F9', borderRadius: 8 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '35%' }}>Category</th>
                    <th onClick={() => handleSort('amount')} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        Total Spent <ArrowUpDown size={12} />
                      </div>
                    </th>
                    <th onClick={() => handleSort('percentage')} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        % Share <ArrowUpDown size={12} />
                      </div>
                    </th>
                    <th onClick={() => handleSort('count')} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        Count <ArrowUpDown size={12} />
                      </div>
                    </th>
                    <th onClick={() => handleSort('avg')} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        Avg / Tx <ArrowUpDown size={12} />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedCategories.map((cat, idx) => {
                    const isExpanded = expandedCategories.has(cat.category);
                    const hasSubcats = cat.subcategories && cat.subcategories.length > 0;

                    return (
                      <React.Fragment key={cat.category}>
                        <tr
                          className={hasSubcats ? 'clickable-row' : ''}
                          onClick={() => hasSubcats && toggleCategoryExpand(cat.category)}
                        >
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {hasSubcats && (
                                <button
                                  type="button"
                                  className="btn-icon-subtle"
                                  aria-label={isExpanded ? 'Collapse' : 'Expand'}
                                >
                                  {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                </button>
                              )}
                              <span
                                className="category-indicator-dot"
                                style={{ background: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                              />
                              <span style={{ fontWeight: 600 }}>{cat.category}</span>
                            </div>
                          </td>
                          <td style={{ fontWeight: 600, color: '#0F172A' }}>
                            ₹{cat.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td>
                            <span className="badge badge-neutral">{cat.percentage.toFixed(1)}%</span>
                          </td>
                          <td style={{ color: '#64748B' }}>{cat.count}</td>
                          <td style={{ color: '#64748B' }}>₹{cat.avgTransaction.toLocaleString('en-IN')}</td>
                        </tr>

                        {/* Subcategory Accordion Rows */}
                        {isExpanded &&
                          hasSubcats &&
                          cat.subcategories.map((sub) => (
                            <tr key={sub.subcategory} className="subcategory-row">
                              <td style={{ paddingLeft: 40, color: '#64748B', fontSize: 12 }}>
                                └ {sub.subcategory}
                              </td>
                              <td style={{ fontSize: 12, color: '#475569' }}>
                                ₹{sub.amount.toLocaleString('en-IN')}
                              </td>
                              <td style={{ fontSize: 12, color: '#64748B' }}>{sub.percentage.toFixed(1)}% of cat</td>
                              <td style={{ fontSize: 12, color: '#64748B' }}>{sub.count}</td>
                              <td style={{ fontSize: 12, color: '#94A3B8' }}>—</td>
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
