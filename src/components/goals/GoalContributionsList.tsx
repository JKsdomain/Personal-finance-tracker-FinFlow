'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Calendar, DollarSign, Tag } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { fromMinorUnits } from '@/lib/utils/decimal';
import type { IGoalContributionBase, ContributionSource } from '@/lib/db/models/GoalContribution';

interface GoalContributionsListProps {
  goalId: string;
  contributions: IGoalContributionBase[];
  onRefresh: () => void;
}

export function GoalContributionsList({ goalId, contributions, onRefresh }: GoalContributionsListProps) {
  const { success, error } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<ContributionSource>('MANUAL');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (isNaN(num) || num <= 0) return error('Please enter a valid contribution amount');

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/goals/${goalId}/contributions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: num,
          source,
          notes: notes.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to add contribution');

      success(`Logged ₹${num.toLocaleString('en-IN')} contribution!`);
      setAmount('');
      setNotes('');
      setShowAddForm(false);
      onRefresh();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Failed to add contribution');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (contribId: string) => {
    if (!confirm('Are you sure you want to remove this contribution?')) return;
    try {
      const res = await fetch(`/api/goals/${goalId}/contributions/${contribId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to delete contribution');
      success('Contribution removed');
      onRefresh();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Error deleting contribution');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">Contribution History ({contributions.length})</h4>
        <button
          className="btn btn-primary btn-sm flex items-center gap-1"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <Plus size={14} /> {showAddForm ? 'Cancel' : 'Log Contribution'}
        </button>
      </div>

      {/* Add Contribution Form */}
      {showAddForm && (
        <form onSubmit={handleAddContribution} className="p-3.5 rounded-lg bg-surface-hover border border-border space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-secondary font-medium block mb-1">Amount (₹) *</label>
              <input
                type="number"
                step="any"
                min="1"
                placeholder="e.g. 5000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input w-full text-xs"
                required
              />
            </div>

            <div>
              <label className="text-xs text-secondary font-medium block mb-1">Source</label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as ContributionSource)}
                className="select w-full text-xs"
              >
                <option value="MANUAL">Manual Deposit</option>
                <option value="SAVINGS">Monthly Savings</option>
                <option value="AUTOMATIC">Auto-Transfer</option>
                <option value="OTHER">Other Source</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-secondary font-medium block mb-1">Notes</label>
              <input
                type="text"
                placeholder="e.g. Bonus deposit"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input w-full text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Logging...' : 'Save Contribution'}
            </button>
          </div>
        </form>
      )}

      {/* Contributions List */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {contributions.map((c) => {
          const displayAmount = fromMinorUnits(c.amount);
          return (
            <div
              key={c._id.toString()}
              className="p-2.5 rounded-md bg-surface border border-border flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="font-bold text-success text-sm">+₹{displayAmount.toLocaleString('en-IN')}</span>
                <div>
                  <span className="text-secondary text-[11px] block">
                    {new Date(c.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {c.source}
                  </span>
                  {c.notes && <span className="text-foreground text-[11px]">{c.notes}</span>}
                </div>
              </div>

              <button
                className="btn btn-ghost btn-icon btn-sm text-secondary hover:text-danger"
                onClick={() => handleDelete(c._id.toString())}
                title="Remove Contribution"
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}

        {contributions.length === 0 && (
          <p className="text-xs text-secondary text-center py-4 bg-surface-hover rounded border border-border">
            No contributions recorded yet. Log your first deposit to start building progress!
          </p>
        )}
      </div>
    </div>
  );
}
