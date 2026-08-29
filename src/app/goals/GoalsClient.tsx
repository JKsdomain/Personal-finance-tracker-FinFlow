'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Target,
  Plus,
  RefreshCw,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { useToast } from '@/components/ui/Toast';
import { PortfolioCapacityCard } from '@/components/goals/PortfolioCapacityCard';
import { GoalCard } from '@/components/goals/GoalCard';
import { GoalModal } from '@/components/goals/GoalModal';
import { GoalDetailModal } from '@/components/goals/GoalDetailModal';
import type { GoalWithProgress } from '@/lib/services/goals/goal.service';
import type { PortfolioGoalAnalytics } from '@/lib/services/goals/goal-analytics.service';
import type { GoalStatus } from '@/lib/db/models/Goal';

interface GoalsClientProps {
  user: { name: string; email: string };
}

export function GoalsClient({ user }: GoalsClientProps) {
  const { success, error } = useToast();
  const [goals, setGoals] = useState<GoalWithProgress[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioGoalAnalytics | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'PAUSED'>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Modals state
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [selectedGoalForEdit, setSelectedGoalForEdit] = useState<GoalWithProgress | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedGoalForDetail, setSelectedGoalForDetail] = useState<GoalWithProgress | null>(null);

  const fetchGoalsData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [goalsRes, portfolioRes] = await Promise.all([
        fetch('/api/goals'),
        fetch('/api/goals/portfolio/analytics'),
      ]);

      const [goalsJson, portfolioJson] = await Promise.all([
        goalsRes.json(),
        portfolioRes.json(),
      ]);

      if (goalsJson.success) setGoals(goalsJson.data);
      if (portfolioJson.success) setPortfolio(portfolioJson.data);
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Failed to load financial goals');
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    fetchGoalsData();
  }, [fetchGoalsData]);

  const handleOpenCreateModal = () => {
    setSelectedGoalForEdit(null);
    setIsGoalModalOpen(true);
  };

  const handleOpenEditModal = (goal: GoalWithProgress) => {
    setSelectedGoalForEdit(goal);
    setIsGoalModalOpen(true);
  };

  const handleOpenDetailModal = (goal: GoalWithProgress) => {
    setSelectedGoalForDetail(goal);
    setIsDetailModalOpen(true);
  };

  const handleDeleteGoal = async (goal: GoalWithProgress) => {
    if (!confirm(`Are you sure you want to delete "${goal.name}"? This action cannot be undone.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/goals/${goal._id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to delete goal');
      success(`"${goal.name}" deleted successfully`);
      fetchGoalsData();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Error deleting goal');
    }
  };

  const filteredGoals = goals.filter((g) => {
    if (activeTab === 'ALL') return true;
    return g.status === activeTab;
  });

  return (
    <AppLayout user={user}>
      <div className="space-y-6 pb-12">
        {/* Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-bold text-foreground">Financial Goals & Planning</h1>
              <span className="badge badge-primary text-xs flex items-center gap-1">
                <Sparkles size={12} /> AI Feasibility
              </span>
            </div>
            <p className="text-sm text-secondary">
              Set savings targets, project completion dates, and simulate financial scenarios with your actual cash flow
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="btn btn-outline btn-sm flex items-center gap-1.5"
              onClick={fetchGoalsData}
              disabled={isLoading}
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              className="btn btn-primary btn-sm flex items-center gap-1.5"
              onClick={handleOpenCreateModal}
            >
              <Plus size={16} /> New Goal
            </button>
          </div>
        </div>

        {/* Portfolio Capacity Overview Banner */}
        <PortfolioCapacityCard portfolio={portfolio} />

        {/* Filter Tabs */}
        <div className="flex items-center justify-between border-b border-border pb-2">
          <div className="flex items-center gap-2">
            {(['ALL', 'ACTIVE', 'COMPLETED', 'PAUSED'] as const).map((tab) => (
              <button
                key={tab}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  activeTab === tab
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-secondary hover:text-foreground hover:bg-surface-hover'
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'ALL' ? 'All Goals' : tab.charAt(0) + tab.slice(1).toLowerCase()} ({goals.filter((g) => tab === 'ALL' || g.status === tab).length})
              </button>
            ))}
          </div>
        </div>

        {/* Goals Grid */}
        {isLoading && goals.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-6 h-48 animate-pulse bg-surface-hover" />
            ))}
          </div>
        ) : filteredGoals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGoals.map((goal) => (
              <GoalCard
                key={goal._id.toString()}
                goal={goal}
                onContribute={handleOpenDetailModal}
                onViewAnalytics={handleOpenDetailModal}
                onEdit={handleOpenEditModal}
                onDelete={handleDeleteGoal}
              />
            ))}
          </div>
        ) : (
          <div className="card p-12 text-center empty-state flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
              <Target size={24} />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">
              {activeTab === 'ALL'
                ? 'No financial goals created yet'
                : `No ${activeTab.toLowerCase()} goals found`}
            </h3>
            <p className="text-xs text-secondary max-w-md mb-4">
              Define a financial target (like an Emergency Fund, New Laptop, or Vacation) to see projected completion dates and savings capacity analytics.
            </p>
            <button className="btn btn-primary btn-sm flex items-center gap-1.5" onClick={handleOpenCreateModal}>
              <Plus size={14} /> Create Your First Goal
            </button>
          </div>
        )}

        {/* Goal Create/Edit Modal */}
        <GoalModal
          isOpen={isGoalModalOpen}
          onClose={() => setIsGoalModalOpen(false)}
          goal={selectedGoalForEdit}
          onSuccess={fetchGoalsData}
        />

        {/* Goal Detail & Analytics Modal */}
        <GoalDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          goal={selectedGoalForDetail}
          onGoalUpdated={fetchGoalsData}
        />
      </div>
    </AppLayout>
  );
}
