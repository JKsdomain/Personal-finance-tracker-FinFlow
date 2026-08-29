'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import { fromMinorUnits } from '@/lib/utils/decimal';
import type { CategoryWithSubcategories } from '@/lib/services/categories/category.service';
import type { IRecurringTransaction, RecurrenceFrequency } from '@/lib/db/models/RecurringTransaction';

interface AccountOption {
  _id: string;
  name: string;
  type: string;
  currency: string;
}

interface RecurringModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: CategoryWithSubcategories[];
  accounts: AccountOption[];
  editingRecurring?: IRecurringTransaction | null;
}

export function RecurringModal({
  isOpen,
  onClose,
  onSuccess,
  categories,
  accounts,
  editingRecurring,
}: RecurringModalProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<'INCOME' | 'EXPENSE'>('EXPENSE');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('MONTHLY');
  const [interval, setInterval] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [nextExpectedDate, setNextExpectedDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    if (editingRecurring) {
      setName(editingRecurring.name);
      setAmount(String(fromMinorUnits(editingRecurring.amount)));
      setType(editingRecurring.type);
      setCategoryId(editingRecurring.categoryId ? String(editingRecurring.categoryId) : '');
      setSubcategoryId(editingRecurring.subcategoryId ? String(editingRecurring.subcategoryId) : '');
      const accId = editingRecurring.accountId
        ? typeof editingRecurring.accountId === 'object' && '_id' in editingRecurring.accountId
          ? String((editingRecurring.accountId as { _id: unknown })._id)
          : String(editingRecurring.accountId)
        : '';
      setAccountId(accId);
      setFrequency(editingRecurring.frequency);
      setInterval(editingRecurring.interval || 1);
      setStartDate(new Date(editingRecurring.startDate).toISOString().slice(0, 10));
      setNextExpectedDate(new Date(editingRecurring.nextExpectedDate).toISOString().slice(0, 10));
      setEndDate(editingRecurring.endDate ? new Date(editingRecurring.endDate).toISOString().slice(0, 10) : '');
      setDescription(editingRecurring.description || '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setName('');
      setAmount('');
      setType('EXPENSE');
      setCategoryId(categories.length ? categories[0]._id.toString() : '');
      setSubcategoryId('');
      setAccountId(accounts.length ? accounts[0]._id : '');
      setFrequency('MONTHLY');
      setInterval(1);
      setStartDate(today);
      setNextExpectedDate(today);
      setEndDate('');
      setDescription('');
    }
  }, [editingRecurring, categories, accounts, isOpen]);

  const selectedCategory = categories.find((c) => c._id.toString() === categoryId);
  const availableSubcategories = selectedCategory?.subcategories || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!name.trim() || isNaN(numAmount) || numAmount <= 0 || !accountId || !startDate) {
      showError('Validation Error', 'Please complete all required fields.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        amount: numAmount,
        type,
        categoryId: categoryId || undefined,
        subcategoryId: subcategoryId || undefined,
        accountId,
        frequency,
        interval: Number(interval) || 1,
        startDate,
        nextExpectedDate: nextExpectedDate || undefined,
        endDate: endDate || undefined,
        description: description.trim(),
      };

      const url = editingRecurring
        ? `/api/recurring/${editingRecurring._id}`
        : '/api/recurring';
      const method = editingRecurring ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        success(
          editingRecurring ? 'Recurring item updated' : 'Recurring item created',
          `"${name}" was saved.`
        );
        onSuccess();
        onClose();
      } else {
        showError('Failed to save recurring transaction', data.error?.message);
      }
    } catch {
      showError('Error', 'Please check your connection.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingRecurring ? 'Edit Recurring Transaction' : 'New Recurring Transaction'}
      subtitle="Define repeating subscriptions, rent, salaries, or bills"
      size="md"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Input
          label="Transaction Name / Merchant"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Netflix Premium, House Rent, Salary"
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input
            label="Amount (₹)"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 649"
            required
            min="1"
            step="any"
          />

          <Select
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as 'INCOME' | 'EXPENSE')}
            options={[
              { label: 'Expense (Outflow)', value: 'EXPENSE' },
              { label: 'Income (Inflow)', value: 'INCOME' },
            ]}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSubcategoryId('');
            }}
            options={categories.map((c) => ({
              label: `${c.name} (${c.type})`,
              value: c._id.toString(),
            }))}
          />

          <Select
            label="Subcategory (Optional)"
            value={subcategoryId}
            onChange={(e) => setSubcategoryId(e.target.value)}
            options={[
              { label: 'None', value: '' },
              ...availableSubcategories.map((s) => ({
                label: s.name,
                value: s._id.toString(),
              })),
            ]}
          />
        </div>

        <Select
          label="Payment Account"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          options={accounts.map((a) => ({
            label: `${a.name} (${a.type})`,
            value: a._id,
          }))}
          required
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Select
            label="Frequency"
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as RecurrenceFrequency)}
            options={[
              { label: 'Weekly', value: 'WEEKLY' },
              { label: 'Monthly', value: 'MONTHLY' },
              { label: 'Quarterly (Every 3 Mo)', value: 'QUARTERLY' },
              { label: 'Yearly', value: 'YEARLY' },
            ]}
          />

          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input
            label="Next Expected Date"
            type="date"
            value={nextExpectedDate}
            onChange={(e) => setNextExpectedDate(e.target.value)}
          />

          <Input
            label="End Date (Optional)"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button type="button" className="btn btn-secondary btn-md" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-md" disabled={saving}>
            {saving ? 'Saving...' : editingRecurring ? 'Save Changes' : 'Create Commitment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
