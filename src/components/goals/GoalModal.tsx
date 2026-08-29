'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import type { GoalWithProgress } from '@/lib/services/goals/goal.service';
import type { GoalCategory, GoalPriority, GoalStatus } from '@/lib/db/models/Goal';

interface GoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal?: GoalWithProgress | null;
  onSuccess: () => void;
}

const COLOR_OPTIONS = [
  '#2563EB', // Blue
  '#10B981', // Green
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#EF4444', // Red
  '#64748B', // Slate
];

const CATEGORY_OPTIONS: { label: string; value: GoalCategory }[] = [
  { label: 'Emergency Fund', value: 'EMERGENCY_FUND' },
  { label: 'Savings & Buffer', value: 'SAVINGS' },
  { label: 'Major Purchase', value: 'PURCHASE' },
  { label: 'Travel & Vacation', value: 'TRAVEL' },
  { label: 'Education & Career', value: 'EDUCATION' },
  { label: 'Investment & Wealth', value: 'INVESTMENT' },
  { label: 'Debt Payoff', value: 'DEBT_PAYOFF' },
  { label: 'Other Goal', value: 'OTHER' },
];

export function GoalModal({ isOpen, onClose, goal, onSuccess }: GoalModalProps) {
  const { success, error } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialAmount, setInitialAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [category, setCategory] = useState<GoalCategory>('SAVINGS');
  const [priority, setPriority] = useState<GoalPriority>('MEDIUM');
  const [status, setStatus] = useState<GoalStatus>('ACTIVE');
  const [color, setColor] = useState('#2563EB');

  useEffect(() => {
    if (goal) {
      setName(goal.name);
      setDescription(goal.description || '');
      setTargetAmount(goal.targetAmountDisplay.toString());
      setInitialAmount('');
      setTargetDate(new Date(goal.targetDate).toISOString().slice(0, 10));
      setCategory(goal.category);
      setPriority(goal.priority);
      setStatus(goal.status);
      setColor(goal.color || '#2563EB');
    } else {
      setName('');
      setDescription('');
      setTargetAmount('');
      setInitialAmount('');
      // Default 6 months from now
      const d = new Date();
      d.setMonth(d.getMonth() + 6);
      setTargetDate(d.toISOString().slice(0, 10));
      setCategory('SAVINGS');
      setPriority('MEDIUM');
      setStatus('ACTIVE');
      setColor('#2563EB');
    }
  }, [goal, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return error('Please enter a goal name');
    const targetNum = parseFloat(targetAmount);
    if (isNaN(targetNum) || targetNum <= 0) return error('Please enter a valid target amount');

    setIsSubmitting(true);
    try {
      if (goal) {
        // Update existing
        const res = await fetch(`/api/goals/${goal._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || undefined,
            targetAmount: targetNum,
            targetDate,
            category,
            priority,
            status,
            color,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to update goal');
        success('Goal updated successfully');
      } else {
        // Create new
        const initialNum = parseFloat(initialAmount) || 0;
        const res = await fetch('/api/goals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || undefined,
            targetAmount: targetNum,
            initialAmount: initialNum,
            targetDate,
            category,
            priority,
            color,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error?.message || 'Failed to create goal');
        success('Financial goal created successfully');
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={goal ? 'Edit Financial Goal' : 'Create Financial Goal'}
      subtitle={
        goal
          ? 'Modify your goal targets and deadline'
          : 'Define a savings milestone to unlock personalized feasibility analytics'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Goal Name */}
        <div>
          <label className="form-label block text-xs font-semibold text-foreground mb-1">
            Goal Name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className="input w-full"
            placeholder="e.g. Emergency Fund, Laptop, Europe Trip"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        {/* Category & Priority */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="form-label block text-xs font-semibold text-foreground mb-1">Category</label>
            <select
              className="select w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value as GoalCategory)}
            >
              {CATEGORY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label block text-xs font-semibold text-foreground mb-1">Priority</label>
            <select
              className="select w-full"
              value={priority}
              onChange={(e) => setPriority(e.target.value as GoalPriority)}
            >
              <option value="CRITICAL">Critical Priority</option>
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="LOW">Low Priority</option>
            </select>
          </div>
        </div>

        {/* Target Amount & Target Date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="form-label block text-xs font-semibold text-foreground mb-1">
              Target Amount (₹) <span className="text-danger">*</span>
            </label>
            <input
              type="number"
              step="any"
              min="1"
              className="input w-full"
              placeholder="e.g. 50000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="form-label block text-xs font-semibold text-foreground mb-1">
              Target Deadline <span className="text-danger">*</span>
            </label>
            <input
              type="date"
              className="input w-full"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Initial Amount (Only when creating) */}
        {!goal && (
          <div>
            <label className="form-label block text-xs font-semibold text-foreground mb-1">
              Starting / Already Saved Amount (₹) <span className="text-secondary text-[11px]">(Optional)</span>
            </label>
            <input
              type="number"
              step="any"
              min="0"
              className="input w-full"
              placeholder="e.g. 10000"
              value={initialAmount}
              onChange={(e) => setInitialAmount(e.target.value)}
            />
          </div>
        )}

        {/* Color Palette */}
        <div>
          <label className="form-label block text-xs font-semibold text-foreground mb-1.5">Goal Color Theme</label>
          <div className="flex items-center gap-2">
            {COLOR_OPTIONS.map((c) => (
              <button
                key={c}
                type="button"
                className={`w-7 h-7 rounded-full transition-transform ${color === c ? 'ring-2 ring-primary scale-110' : 'opacity-80 hover:opacity-100'}`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="form-label block text-xs font-semibold text-foreground mb-1">
            Notes / Details <span className="text-secondary text-[11px]">(Optional)</span>
          </label>
          <textarea
            className="input w-full h-16 py-1.5 text-xs"
            placeholder="Why this goal matters, specific target requirements..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : goal ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
