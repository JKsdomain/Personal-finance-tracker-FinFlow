'use client';

import React from 'react';
import { Filter, X, Check } from 'lucide-react';
import { DASHBOARD_PERIODS } from '@/lib/utils/categories';
import type { InsightCategory, InsightSeverity } from '@/lib/services/intelligence/types';

export interface InsightFilterState {
  period: string;
  category?: InsightCategory;
  severity?: InsightSeverity;
  status: 'ACTIVE' | 'DISMISSED' | 'ALL';
}

interface InsightFiltersProps {
  filters: InsightFilterState;
  onFilterChange: (filters: Partial<InsightFilterState>) => void;
  isLoading: boolean;
}

const CATEGORY_OPTIONS: { label: string; value: InsightCategory }[] = [
  { label: 'Anomalies & Spikes', value: 'ANOMALY' },
  { label: 'Category Spending', value: 'CATEGORY_CHANGE' },
  { label: 'Spending Trends', value: 'TREND' },
  { label: 'Spending Patterns', value: 'SPENDING_PATTERN' },
  { label: 'Savings & Goals', value: 'SAVINGS' },
  { label: 'Cash Flow', value: 'CASH_FLOW' },
  { label: 'Recurring Patterns', value: 'RECURRING' },
  { label: 'Behavioral Insights', value: 'BEHAVIOR' },
];

export function InsightFilters({
  filters,
  onFilterChange,
  isLoading,
}: InsightFiltersProps) {
  const hasActiveFilters =
    filters.period !== '30d' ||
    filters.category !== undefined ||
    filters.severity !== undefined ||
    filters.status !== 'ACTIVE';

  const handleClearFilters = () => {
    onFilterChange({
      period: '30d',
      category: undefined,
      severity: undefined,
      status: 'ACTIVE',
    });
  };

  return (
    <div className="analytics-filters-container">
      <div className="analytics-filters-row">
        {/* Period Selector Pills */}
        <div className="period-selector" role="group" aria-label="Time period selection">
          {DASHBOARD_PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              className={`period-btn ${filters.period === p ? 'period-btn-active' : ''}`}
              onClick={() => onFilterChange({ period: p })}
              disabled={isLoading}
              aria-pressed={filters.period === p}
            >
              {p.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Status Tab Toggle */}
        <div className="period-selector" role="group" aria-label="Status filter">
          <button
            type="button"
            className={`period-btn ${filters.status === 'ACTIVE' ? 'period-btn-active' : ''}`}
            onClick={() => onFilterChange({ status: 'ACTIVE' })}
            disabled={isLoading}
          >
            Active
          </button>
          <button
            type="button"
            className={`period-btn ${filters.status === 'DISMISSED' ? 'period-btn-active' : ''}`}
            onClick={() => onFilterChange({ status: 'DISMISSED' })}
            disabled={isLoading}
          >
            Dismissed
          </button>
          <button
            type="button"
            className={`period-btn ${filters.status === 'ALL' ? 'period-btn-active' : ''}`}
            onClick={() => onFilterChange({ status: 'ALL' })}
            disabled={isLoading}
          >
            All
          </button>
        </div>

        {/* Category Dropdown */}
        <div className="filter-select-wrapper">
          <select
            className="select-field filter-select"
            value={filters.category || ''}
            onChange={(e) =>
              onFilterChange({
                category: (e.target.value as InsightCategory) || undefined,
              })
            }
            disabled={isLoading}
            aria-label="Filter by intelligence category"
          >
            <option value="">All Intelligence Categories</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Severity Selector */}
        <div className="filter-select-wrapper">
          <select
            className="select-field filter-select"
            value={filters.severity || ''}
            onChange={(e) =>
              onFilterChange({
                severity: (e.target.value as InsightSeverity) || undefined,
              })
            }
            disabled={isLoading}
            aria-label="Filter by severity level"
          >
            <option value="">All Severity Levels</option>
            <option value="WARNING">Warnings Only</option>
            <option value="NOTICE">Notices Only</option>
            <option value="INFO">Informational Only</option>
          </select>
        </div>

        {/* Clear Filters button */}
        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm clear-filters-btn"
            onClick={handleClearFilters}
            title="Reset filters to default"
          >
            <X size={14} /> Clear Filters
          </button>
        )}
      </div>
    </div>
  );
}
