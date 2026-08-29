'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Modal } from '@/components/ui/Modal';
import {
  Target,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Scissors,
} from 'lucide-react';
import { GoalSimulationSection } from './GoalSimulationSection';
import { GoalContributionsList } from './GoalContributionsList';
import type { GoalWithProgress } from '@/lib/services/goals/goal.service';
import type { GoalAnalyticsDetail, GoalFeasibilityStatus } from '@/lib/services/goals/goal-analytics.service';
import type { IGoalContributionBase } from '@/lib/db/models/GoalContribution';

interface GoalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal: GoalWithProgress | null;
  onGoalUpdated: () => void;
}

function getFeasibilityBadge(status: GoalFeasibilityStatus) {
  switch (status) {
    case 'COMPLETED':
      return <span className="badge badge-success text-xs font-semibold">Completed</span>;
    case 'AHEAD_OF_SCHEDULE':
      return <span className="badge badge-success text-xs font-semibold">Ahead of Schedule</span>;
    case 'ON_TRACK':
      return <span className="badge badge-primary text-xs font-semibold">On Track</span>;
    case 'AT_RISK':
      return <span className="badge badge-warning text-xs font-semibold">Schedule At Risk</span>;
    case 'BEHIND_SCHEDULE':
      return <span className="badge badge-danger text-xs font-semibold">Behind Schedule</span>;
    case 'OVERDUE':
      return <span className="badge badge-danger text-xs font-semibold">Overdue</span>;
  }
}

export function GoalDetailModal({ isOpen, onClose, goal, onGoalUpdated }: GoalDetailModalProps) {
  const [analytics, setAnalytics] = useState<GoalAnalyticsDetail | null>(null);
  const [contributions, setContributions] = useState<IGoalContributionBase[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchGoalData = useCallback(async () => {
    if (!goal) return;
    setIsLoading(true);
    try {
      const [analyticsRes, contribRes] = await Promise.all([
        fetch(`/api/goals/${goal._id}/analytics`),
        fetch(`/api/goals/${goal._id}/contributions`),
      ]);
      const [analyticsJson, contribJson] = await Promise.all([
        analyticsRes.json(),
        contribRes.json(),
      ]);

      if (analyticsJson.success) setAnalytics(analyticsJson.data);
      if (contribJson.success) setContributions(contribJson.data);
    } catch (err) {
      console.error('Error fetching goal details:', err);
    } finally {
      setIsLoading(false);
    }
  }, [goal]);

  useEffect(() => {
    if (isOpen && goal) {
      fetchGoalData();
    }
  }, [isOpen, goal, fetchGoalData]);

  if (!goal) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${goal.name} — Feasibility & Analytics`}
      subtitle={`Target: ₹${goal.targetAmountDisplay.toLocaleString('en-IN')} by ${new Date(goal.targetDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`}
    >
      <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
        {/* Progress & Health Header */}
        <div className="p-4 rounded-xl bg-surface-hover border border-border">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-foreground">
                ₹{goal.currentAmountDisplay.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-secondary">
                / ₹{goal.targetAmountDisplay.toLocaleString('en-IN')} ({goal.progressPercentage}%)
              </span>
            </div>
            {analytics && getFeasibilityBadge(analytics.feasibilityStatus)}
          </div>

          <div className="w-full bg-surface h-3 rounded-full overflow-hidden border border-border mb-3">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, goal.progressPercentage))}%`,
                backgroundColor: goal.color || '#2563EB',
              }}
            />
          </div>

          {analytics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-secondary block text-[11px]">Required Savings</span>
                <span className="font-bold text-foreground">
                  ₹{analytics.requiredMonthlySavings.toLocaleString('en-IN')}/mo
                </span>
              </div>
              <div>
                <span className="text-secondary block text-[11px]">Savings Capacity</span>
                <span className="font-bold text-success">
                  ₹{analytics.estimatedMonthlySavingsCapacity.toLocaleString('en-IN')}/mo
                </span>
              </div>
              <div>
                <span className="text-secondary block text-[11px]">Projected Finish</span>
                <span className="font-bold text-foreground">{analytics.projectedCompletionDate}</span>
              </div>
              <div>
                <span className="text-secondary block text-[11px]">Likelihood Score</span>
                <span className="font-bold text-primary">{analytics.achievementLikelihoodScore}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Explainable Feasibility Factor Checklist */}
        {analytics && analytics.factors.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-secondary mb-2.5 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-primary" /> Goal Feasibility Evaluation
            </h4>
            <div className="space-y-2">
              {analytics.factors.map((f, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-lg bg-surface border border-border text-xs flex items-start gap-2.5"
                >
                  {f.status === 'POSITIVE' && (
                    <CheckCircle2 size={15} className="text-success shrink-0 mt-0.5" />
                  )}
                  {f.status === 'WARNING' && (
                    <AlertTriangle size={15} className="text-warning shrink-0 mt-0.5" />
                  )}
                  {f.status === 'NEUTRAL' && (
                    <Clock size={15} className="text-secondary shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-semibold text-foreground block mb-0.5">{f.label}</span>
                    <span className="text-secondary leading-relaxed">{f.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Spending Behavior Impact & Discretionary Category Trims */}
        {analytics && analytics.spendingImpact.hasCapacityDeficit && (
          <div className="p-4 rounded-xl bg-surface border border-warning/20">
            <div className="flex items-center gap-2 mb-2">
              <Scissors className="text-warning" size={18} />
              <h4 className="text-sm font-semibold text-foreground">Spending Behavior Impact</h4>
            </div>
            <p className="text-xs text-secondary leading-relaxed mb-3">
              {analytics.spendingImpact.recommendationSummary}
            </p>

            {analytics.spendingImpact.topDiscretionaryCategories.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {analytics.spendingImpact.topDiscretionaryCategories.map((c) => (
                  <div key={c.category} className="p-2.5 rounded bg-surface-hover border border-border text-xs">
                    <div className="flex justify-between font-medium text-foreground mb-1">
                      <span>{c.category}</span>
                      <span className="text-secondary">~₹{c.monthlyAverage.toLocaleString('en-IN')}/mo</span>
                    </div>
                    {c.recommendedReduction > 0 && (
                      <span className="text-success font-semibold text-[11px] block">
                        Trim by ~₹{c.recommendedReduction.toLocaleString('en-IN')}/mo
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Interactive What-If Scenario Simulator */}
        {analytics && (
          <GoalSimulationSection
            goalId={goal._id.toString()}
            currentProjectedDate={analytics.projectedCompletionDate}
          />
        )}

        {/* Contributions Audit & Logging */}
        <GoalContributionsList
          goalId={goal._id.toString()}
          contributions={contributions}
          onRefresh={() => {
            fetchGoalData();
            onGoalUpdated();
          }}
        />
      </div>
    </Modal>
  );
}
