'use client';

import React, { useState } from 'react';
import { Calendar, Filter, X, Check, ArrowRight } from 'lucide-react';
import { ALL_CATEGORIES, DASHBOARD_PERIODS } from '@/lib/utils/categories';

export interface FilterState {
  period: string;
  startDate: string;
  endDate: string;
  accountIds: string[];
  categories: string[];
  transactionType: 'ALL' | 'INCOME' | 'EXPENSE' | 'TRANSFER';
  granularity: 'auto' | 'daily' | 'weekly' | 'monthly';
}

interface AccountOption {
  _id: string;
  name: string;
}

interface AnalyticsFiltersProps {
  filters: FilterState;
  onFilterChange: (filters: Partial<FilterState>) => void;
  accounts: AccountOption[];
  isLoading: boolean;
}

export function AnalyticsFilters({
  filters,
  onFilterChange,
  accounts,
  isLoading,
}: AnalyticsFiltersProps) {
  const [showCustomDates, setShowCustomDates] = useState(filters.period === 'custom');
  const [customStart, setCustomStart] = useState(filters.startDate || '');
  const [customEnd, setCustomEnd] = useState(filters.endDate || '');
  const [dateError, setDateError] = useState('');

  const handlePeriodClick = (p: string) => {
    if (p === 'custom') {
      setShowCustomDates(true);
      if (!customStart || !customEnd) {
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);
        setCustomStart(thirtyDaysAgo.toISOString().slice(0, 10));
        setCustomEnd(today.toISOString().slice(0, 10));
      }
    } else {
      setShowCustomDates(false);
      setDateError('');
      onFilterChange({
        period: p,
        startDate: undefined,
        endDate: undefined,
      });
    }
  };

  const handleApplyCustomDates = () => {
    if (!customStart || !customEnd) {
      setDateError('Please select both start and end dates.');
      return;
    }
    if (new Date(customStart) > new Date(customEnd)) {
      setDateError('Start date must be before end date.');
      return;
    }
    setDateError('');
    onFilterChange({
      period: 'custom',
      startDate: customStart,
      endDate: customEnd,
    });
  };

  const hasActiveFilters =
    filters.period !== '30d' ||
    filters.accountIds.length > 0 ||
    filters.categories.length > 0 ||
    filters.transactionType !== 'ALL';

  const handleClearFilters = () => {
    setShowCustomDates(false);
    setDateError('');
    onFilterChange({
      period: '30d',
      startDate: undefined,
      endDate: undefined,
      accountIds: [],
      categories: [],
      transactionType: 'ALL',
      granularity: 'auto',
    });
  };

  return (
    <div className="analytics-filters-container">
      {/* Top Filter Bar */}
      <div className="analytics-filters-row">
        {/* Period Selector Pills */}
        <div className="period-selector" role="group" aria-label="Time period selection">
          {DASHBOARD_PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              className={`period-btn ${filters.period === p ? 'period-btn-active' : ''}`}
              onClick={() => handlePeriodClick(p)}
              disabled={isLoading}
              aria-pressed={filters.period === p}
            >
              {p.toUpperCase()}
            </button>
          ))}
          <button
            type="button"
            className={`period-btn ${filters.period === 'custom' ? 'period-btn-active' : ''}`}
            onClick={() => handlePeriodClick('custom')}
            disabled={isLoading}
            aria-pressed={filters.period === 'custom'}
          >
            Custom
          </button>
        </div>

        {/* Account Selector */}
        <div className="filter-select-wrapper">
          <select
            className="select-field filter-select"
            value={filters.accountIds[0] || ''}
            onChange={(e) =>
              onFilterChange({
                accountIds: e.target.value ? [e.target.value] : [],
              })
            }
            disabled={isLoading}
            aria-label="Filter by account"
          >
            <option value="">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc._id} value={acc._id}>
                {acc.name}
              </option>
            ))}
          </select>
        </div>

        {/* Category Selector */}
        <div className="filter-select-wrapper">
          <select
            className="select-field filter-select"
            value={filters.categories[0] || ''}
            onChange={(e) =>
              onFilterChange({
                categories: e.target.value ? [e.target.value] : [],
              })
            }
            disabled={isLoading}
            aria-label="Filter by category"
          >
            <option value="">All Categories</option>
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Transaction Type Filter */}
        <div className="filter-select-wrapper">
          <select
            className="select-field filter-select"
            value={filters.transactionType}
            onChange={(e) =>
              onFilterChange({
                transactionType: e.target.value as FilterState['transactionType'],
              })
            }
            disabled={isLoading}
            aria-label="Filter by transaction type"
          >
            <option value="ALL">All Types</option>
            <option value="EXPENSE">Expenses Only</option>
            <option value="INCOME">Income Only</option>
            <option value="TRANSFER">Transfers Only</option>
          </select>
        </div>

        {/* Clear Filters CTA */}
        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-ghost btn-sm clear-filters-btn"
            onClick={handleClearFilters}
            title="Reset to default 30-day view"
          >
            <X size={14} /> Clear Filters
          </button>
        )}
      </div>

      {/* Custom Date Range Picker Bar */}
      {showCustomDates && (
        <div className="custom-date-bar animate-fade-in">
          <div className="custom-date-inputs">
            <div className="custom-date-field">
              <label htmlFor="analytics-start-date" className="custom-date-label">
                Start Date
              </label>
              <input
                id="analytics-start-date"
                type="date"
                className="input-field custom-date-input"
                value={customStart}
                onChange={(e) => {
                  setCustomStart(e.target.value);
                  setDateError('');
                }}
              />
            </div>
            <ArrowRight size={14} className="custom-date-arrow" />
            <div className="custom-date-field">
              <label htmlFor="analytics-end-date" className="custom-date-label">
                End Date
              </label>
              <input
                id="analytics-end-date"
                type="date"
                className="input-field custom-date-input"
                value={customEnd}
                onChange={(e) => {
                  setCustomEnd(e.target.value);
                  setDateError('');
                }}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm custom-date-apply-btn"
              onClick={handleApplyCustomDates}
              disabled={isLoading}
            >
              <Check size={14} /> Apply Range
            </button>
          </div>
          {dateError && <p className="custom-date-error">{dateError}</p>}
        </div>
      )}
    </div>
  );
}
