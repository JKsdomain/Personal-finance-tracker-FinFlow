'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, CalendarClock, Sparkles, Repeat, Layers } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { CashFlowSummaryCards } from '@/components/recurring/CashFlowSummaryCards';
import { CashFlowTimeline } from '@/components/recurring/CashFlowTimeline';
import { RecurringList } from '@/components/recurring/RecurringList';
import { RecurringSuggestionsSection } from '@/components/recurring/RecurringSuggestionsSection';
import { RecurringModal } from '@/components/recurring/RecurringModal';
import { useToast } from '@/components/ui/Toast';
import type { CashFlowSummaryResult } from '@/lib/services/recurring/cash-flow.service';
import type { IRecurringTransaction } from '@/lib/db/models/RecurringTransaction';
import type { IRecurringSuggestion } from '@/lib/db/models/RecurringSuggestion';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';

interface RecurringClientProps {
  user: { name: string; email: string };
}

export function RecurringClient({ user }: RecurringClientProps) {
  const [horizonDays, setHorizonDays] = useState<number>(30);
  const [cashFlowSummary, setCashFlowSummary] = useState<CashFlowSummaryResult | null>(null);
  const [recurringItems, setRecurringItems] = useState<IRecurringTransaction[]>([]);
  const [suggestions, setSuggestions] = useState<IRecurringSuggestion[]>([]);
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [accounts, setAccounts] = useState<Array<{ _id: string; name: string; type: string; currency: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecurring, setEditingRecurring] = useState<IRecurringTransaction | null>(null);

  const { success, error: showError } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [summaryRes, recRes, suggRes, catRes, accRes] = await Promise.all([
        fetch(`/api/cash-flow/summary?daysAhead=${horizonDays}`),
        fetch('/api/recurring'),
        fetch('/api/recurring/detect'),
        fetch('/api/categories'),
        fetch('/api/accounts'),
      ]);

      const [summaryData, recData, suggData, catData, accData] = await Promise.all([
        summaryRes.json(),
        recRes.json(),
        suggRes.json(),
        catRes.json(),
        accRes.json(),
      ]);

      if (summaryData.success) setCashFlowSummary(summaryData.data);
      if (recData.success) setRecurringItems(recData.data);
      if (suggData.success) setSuggestions(suggData.data);
      if (catData.success) setCategories(catData.data);
      if (accData.success) setAccounts(accData.data);
    } catch {
      showError('Error', 'Failed to load recurring data');
    } finally {
      setIsLoading(false);
    }
  }, [horizonDays, showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddRecurring = () => {
    setEditingRecurring(null);
    setIsModalOpen(true);
  };

  const handleEditRecurring = (item: IRecurringTransaction) => {
    setEditingRecurring(item);
    setIsModalOpen(true);
  };

  const handleDeleteRecurring = async (id: string, name: string) => {
    if (!confirm(`Delete recurring commitment "${name}"?`)) return;
    try {
      const res = await fetch(`/api/recurring/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        success('Commitment deleted', `"${name}" removed.`);
        fetchData();
      } else {
        showError('Delete failed', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection.');
    }
  };

  const handleToggleStatus = async (item: IRecurringTransaction) => {
    const nextStatus = item.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    try {
      const res = await fetch(`/api/recurring/${item._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        success(
          nextStatus === 'ACTIVE' ? 'Resumed' : 'Paused',
          `"${item.name}" is now ${nextStatus.toLowerCase()}.`
        );
        fetchData();
      }
    } catch {
      showError('Error', 'Failed to update status');
    }
  };

  const handleConfirmSuggestion = async (suggestionId: string) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/recurring/suggestions/${suggestionId}/confirm`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        success('Pattern confirmed', 'Added to your recurring commitments.');
        fetchData();
      } else {
        showError('Confirm failed', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection.');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRejectSuggestion = async (suggestionId: string) => {
    setIsActionLoading(true);
    try {
      const res = await fetch(`/api/recurring/suggestions/${suggestionId}/reject`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        success('Suggestion dismissed', 'Ignored recurring pattern.');
        setSuggestions((prev) => prev.filter((s) => s._id.toString() !== suggestionId));
      }
    } catch {
      showError('Error', 'Please check your connection.');
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <AppLayout user={user}>
      <div className="analytics-page-wrapper">
        {/* Header */}
        <div className="insights-header">
          <div className="insights-header-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 className="app-header-title">Recurring & Cash-Flow Planning</h1>
              <span className="badge badge-neutral" style={{ fontSize: 11 }}>
                {recurringItems.length} Commitments
              </span>
            </div>
            <p className="app-header-subtitle">
              Upcoming financial timelines, recurring pattern detection, and projected cash flow burden
            </p>
          </div>

          <div className="insights-header-right">
            {/* Horizon Filter Tabs */}
            <div className="period-selector" role="group" aria-label="Horizon Selector">
              {[30, 60, 90].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`period-btn ${horizonDays === d ? 'period-btn-active' : ''}`}
                  onClick={() => setHorizonDays(d)}
                >
                  Next {d}d
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleAddRecurring}
            >
              <Plus size={14} /> New Commitment
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <CashFlowSummaryCards summary={cashFlowSummary} isLoading={isLoading} />

        {/* Suggestions Section */}
        {suggestions.length > 0 && (
          <RecurringSuggestionsSection
            suggestions={suggestions}
            onConfirm={handleConfirmSuggestion}
            onReject={handleRejectSuggestion}
            isActionLoading={isActionLoading}
          />
        )}

        {/* Two-Column Workspace Layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20 }}>
          {/* Left Column: Upcoming Timeline */}
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0F172A' }}>
                  Upcoming Cash-Flow Timeline ({cashFlowSummary?.upcomingEvents.length || 0})
                </h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>
                  Chronological schedule of anticipated inflows and outflows
                </p>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={fetchData}
                disabled={isLoading}
                title="Refresh timeline"
              >
                <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
              </button>
            </div>

            <CashFlowTimeline
              events={cashFlowSummary?.upcomingEvents || []}
              isLoading={isLoading}
            />
          </div>

          {/* Right Column: Recurring Commitments Management */}
          <div className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0F172A' }}>
                  Recurring Items ({recurringItems.length})
                </h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: '2px 0 0 0' }}>
                  Active subscriptions and income
                </p>
              </div>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleAddRecurring}
              >
                <Plus size={13} /> Add
              </button>
            </div>

            <RecurringList
              recurringItems={recurringItems}
              onEdit={handleEditRecurring}
              onDelete={handleDeleteRecurring}
              onToggleStatus={handleToggleStatus}
            />
          </div>
        </div>

        {/* Recurring Modal */}
        <RecurringModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchData}
          categories={categories}
          accounts={accounts}
          editingRecurring={editingRecurring}
        />
      </div>
    </AppLayout>
  );
}
