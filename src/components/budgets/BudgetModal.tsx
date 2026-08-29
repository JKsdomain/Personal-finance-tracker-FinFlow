'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';
import type { CategoryBudgetAnalysis } from '@/lib/services/budgets/budget-analytics.service';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: CategoryWithSubcategories[];
  editingBudget?: CategoryBudgetAnalysis | null;
  currentMonth: string;
}

export function BudgetModal({
  isOpen,
  onClose,
  onSuccess,
  categories,
  editingBudget,
  currentMonth,
}: BudgetModalProps) {
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');

  useEffect(() => {
    if (editingBudget) {
      setCategoryId(editingBudget.categoryId);
      setAmount(String(editingBudget.budgetAmount));
      setNotes('');
    } else {
      setCategoryId(expenseCategories.length ? expenseCategories[0]._id.toString() : '');
      setAmount('');
      setNotes('');
    }
  }, [editingBudget, categories, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showError('Validation Error', 'Please enter a valid positive budget amount');
      return;
    }
    if (!categoryId) {
      showError('Validation Error', 'Please select a category');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        categoryId,
        amount: numAmount,
        month: currentMonth,
        notes: notes.trim() || undefined,
      };

      const url = editingBudget ? `/api/budgets/${editingBudget.budgetId}` : '/api/budgets';
      const method = editingBudget ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        success(editingBudget ? 'Budget updated' : 'Budget created', `Budget of ₹${numAmount.toLocaleString('en-IN')} saved.`);
        onSuccess();
        onClose();
      } else {
        showError('Failed to save budget', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingBudget ? `Edit ${editingBudget.categoryName} Budget` : 'Create Category Budget'}
      subtitle={`Set target monthly spending limit for ${currentMonth}`}
      size="md"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={expenseCategories.map((c) => ({
            label: `${c.name} (${c.classification})`,
            value: c._id.toString(),
          }))}
          disabled={!!editingBudget}
          required
        />

        <Input
          label="Monthly Budget Amount (₹)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="e.g. 5000"
          required
          min="1"
          step="any"
        />

        <Input
          label="Notes / Strategy (Optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Trying to cut down restaurant spending this month"
          maxLength={500}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-md" disabled={saving}>
            {saving ? 'Saving...' : editingBudget ? 'Save Changes' : 'Create Budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
