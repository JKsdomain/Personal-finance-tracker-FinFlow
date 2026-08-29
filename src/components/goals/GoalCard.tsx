'use client';

import React from 'react';
import {
  Target,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Plus,
  BarChart2,
  MoreVertical,
  Edit2,
  Trash2,
} from 'lucide-react';
import type { GoalWithProgress } from '@/lib/services/goals/goal.service';
import type { GoalFeasibilityStatus } from '@/lib/services/goals/goal-analytics.service';

interface GoalCardProps {
  goal: GoalWithProgress;
  onContribute: (goal: GoalWithProgress) => void;
  onViewAnalytics: (goal: GoalWithProgress) => void;
  onEdit: (goal: GoalWithProgress) => void;
  onDelete: (goal: GoalWithProgress) => void;
}

function getPriorityBadge(priority: string) {
  switch (priority) {
    case 'CRITICAL':
      return <span className="badge badge-danger text-[10px]">Critical</span>;
    case 'HIGH':
      return <span className="badge badge-warning text-[10px]">High</span>;
    case 'LOW':
      return <span className="badge badge-neutral text-[10px]">Low</span>;
    default:
      return <span className="badge badge-primary text-[10px]">Medium</span>;
  }
}

export function GoalCard({ goal, onContribute, onViewAnalytics, onEdit, onDelete }: GoalCardProps) {
  const isCompleted = goal.status === 'COMPLETED' || goal.progressPercentage >= 100;
  const isOverdue = goal.daysRemaining <= 0 && !isCompleted;

  return (
    <div className={`card goal-card ${isCompleted ? 'goal-card-completed' : ''}`}>
      <div className="card-header pb-2">
        <div className="flex items-start justify-between w-full">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
              style={{ backgroundColor: goal.color || '#2563EB' }}
            >
              <Target size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground text-sm">{goal.name}</h4>
                {getPriorityBadge(goal.priority)}
                {isCompleted && (
                  <span className="badge badge-success text-[10px] flex items-center gap-1">
                    <CheckCircle2 size={10} /> Completed
                  </span>
                )}
                {isOverdue && (
                  <span className="badge badge-danger text-[10px] flex items-center gap-1">
                    <AlertTriangle size={10} /> Overdue
                  </span>
                )}
              </div>
              <span className="text-xs text-secondary capitalize">{goal.category.toLowerCase().replace('_', ' ')}</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              className="btn btn-ghost btn-icon btn-sm text-secondary hover:text-foreground"
              onClick={() => onEdit(goal)}
              title="Edit Goal"
            >
              <Edit2 size={14} />
            </button>
            <button
              className="btn btn-ghost btn-icon btn-sm text-secondary hover:text-danger"
              onClick={() => onDelete(goal)}
              title="Delete Goal"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="card-body pt-2">
        {/* Progress Bar & Amounts */}
        <div className="mb-4">
          <div className="flex justify-between items-baseline mb-1 text-xs">
            <span className="text-foreground font-bold text-base">
              ₹{goal.currentAmountDisplay.toLocaleString('en-IN')}
            </span>
            <span className="text-secondary font-medium">
              Target: ₹{goal.targetAmountDisplay.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="w-full bg-surface-hover h-2.5 rounded-full overflow-hidden border border-border">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.max(0, goal.progressPercentage))}%`,
                backgroundColor: isCompleted ? '#10B981' : goal.color || '#2563EB',
              }}
            />
          </div>

          <div className="flex justify-between text-[11px] text-secondary mt-1">
            <span>{goal.progressPercentage}% saved</span>
            <span>
              {goal.remainingAmountDisplay > 0
                ? `₹${goal.remainingAmountDisplay.toLocaleString('en-IN')} remaining`
                : 'Fully funded!'}
            </span>
          </div>
        </div>

        {/* Timeline & Metadata */}
        <div className="grid grid-cols-2 gap-2 p-2.5 rounded bg-surface-hover border border-border-light text-xs mb-4">
          <div className="flex items-center gap-1.5 text-secondary">
            <Calendar size={13} className="shrink-0" />
            <span className="truncate">{new Date(goal.targetDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-secondary">
            <Clock size={13} className="shrink-0" />
            <span>{goal.daysRemaining > 0 ? `${goal.daysRemaining} days left` : 'Due'}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {!isCompleted && (
            <button
              className="btn btn-primary btn-sm flex-1 flex items-center justify-center gap-1"
              onClick={() => onContribute(goal)}
            >
              <Plus size={14} /> Add Funds
            </button>
          )}
          <button
            className={`btn ${isCompleted ? 'btn-primary flex-1' : 'btn-outline btn-sm'} flex items-center justify-center gap-1`}
            onClick={() => onViewAnalytics(goal)}
          >
            <BarChart2 size={14} /> Analytics & Simulation
          </button>
        </div>
      </div>
    </div>
  );
}
