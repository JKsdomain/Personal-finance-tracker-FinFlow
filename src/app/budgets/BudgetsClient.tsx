'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, RefreshCw, Calendar, PiggyBank, ArrowRight, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { AppLayout } from '@/components/layout/AppLayout';
import { BudgetOverviewCard } from '@/components/budgets/BudgetOverviewCard';
import { CategoryBudgetCard } from '@/components/budgets/CategoryBudgetCard';
import { BudgetVsActualChart } from '@/components/budgets/BudgetVsActualChart';
import { BudgetModal } from '@/components/budgets/BudgetModal';
import { useToast } from '@/components/ui/Toast';
import type {
  BudgetAnalyticsSummary,
  CategoryBudgetAnalysis,
} from '@/lib/services/budgets/budget-analytics.service';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';

interface BudgetsClientProps {
  user: { name: string; email: string };
}

function getCurrentMonthString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function BudgetsClient({ user }: BudgetsClientProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthString());
  const [analytics, setAnalytics] = useState<BudgetAnalyticsSummary | null>(null);
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<CategoryBudgetAnalysis | null>(null);

  const { success, error: showError } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [analyticsRes, catRes] = await Promise.all([
        fetch(`/api/budgets/analytics?month=${selectedMonth}`),
        fetch('/api/categories?type=EXPENSE'),
      ]);

      const [anaData, catData] = await Promise.all([
        analyticsRes.json(),
        catRes.json(),
      ]);

      if (anaData.success) setAnalytics(anaData.data);
      if (catData.success) setCategories(catData.data);
    } catch {
      showError('Error', 'Failed to load budget analytics');
    } finally {
      setIsLoading(false);
    }
  }, [selectedMonth, showError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddBudget = () => {
    setEditingBudget(null);
    setIsModalOpen(true);
  };

  const handleEditBudget = (budget: CategoryBudgetAnalysis) => {
    setEditingBudget(budget);
    setIsModalOpen(true);
  };

  const handleDeleteBudget = async (budgetId: string, categoryName: string) => {
    if (!confirm(`Delete monthly budget for "${categoryName}"?`)) return;
    try {
      const res = await fetch(`/api/budgets/${budgetId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        success('Budget deleted', `Budget for "${categoryName}" was removed.`);
        fetchData();
      } else {
        showError('Delete failed', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection.');
    }
  };

  const budgets = analytics?.budgets || [];

  return (
    <AppLayout user={user}>
      <div className="analytics-page-wrapper">
        {/* Header */}
        <div className="insights-header">
          <div className="insights-header-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 className="app-header-title">Budget Management & Analytics</h1>
              {analytics && analytics.overBudgetCount > 0 && (
                <span className="badge badge-danger" style={{ fontSize: 11, gap: 4 }}>
                  <AlertTriangle size={12} /> {analytics.overBudgetCount} Over Budget
                </span>
              )}
            </div>
            <p className="app-header-subtitle">
              Intelligent spending velocity, category-level tracking, and month-end projections
            </p>
          </div>

          <div className="insights-header-right">
            <input
              type="month"
              className="input-field"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              style={{ width: 160, padding: '6px 10px', fontSize: 13 }}
            />

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleAddBudget}
            >
              <Plus size={14} /> Set Category Budget
            </button>
          </div>
        </div>

        {/* Overview Card */}
        <BudgetOverviewCard summary={analytics} isLoading={isLoading} />

        {/* Visual Chart */}
        {budgets.length > 0 && <BudgetVsActualChart budgets={budgets} />}

        {/* Category Budget Cards */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: '#0F172A' }}>
              Category Budgets ({budgets.length})
            </h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fetchData}
              disabled={isLoading}
              title="Refresh budget analytics"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          {budgets.length === 0 && !isLoading ? (
            <div className="empty-state-card" style={{ padding: 48 }}>
              <div className="empty-state-icon-box" style={{ background: '#EFF6FF' }}>
                <PiggyBank size={32} color="#2563EB" />
              </div>
              <h3 className="empty-state-title">No category budgets for {selectedMonth}</h3>
              <p className="empty-state-description">
                Establish monthly spending limits on categories like Food, Transport, and Shopping to track daily velocity and avoid overspending.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAddBudget}
                style={{ marginTop: 12 }}
              >
                <Plus size={14} /> Create Your First Budget
              </button>
            </div>
          ) : (
            <div className="insights-cards-grid">
              {budgets.map((b) => (
                <CategoryBudgetCard
                  key={b.budgetId}
                  budget={b}
                  onEdit={handleEditBudget}
                  onDelete={handleDeleteBudget}
                />
              ))}
            </div>
          )}
        </div>

        {/* Budget Modal */}
        <BudgetModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={fetchData}
          categories={categories}
          editingBudget={editingBudget}
          currentMonth={selectedMonth}
        />
      </div>
    </AppLayout>
  );
}
