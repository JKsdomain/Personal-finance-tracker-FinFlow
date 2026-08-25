'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { fromMinorUnits } from '@/lib/utils/decimal';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TRANSFER_CATEGORIES,
  PAYMENT_METHODS,
} from '@/lib/utils/categories';

export interface AccountOption {
  _id: string;
  name: string;
  type?: string;
  currency?: string;
}

export interface TransactionData {
  _id?: string;
  type: string;
  amount: number;
  description: string;
  category?: string;
  subcategory?: string;
  paymentMethod?: string;
  date: string;
  notes?: string;
  tags?: string[];
  accountId: { _id: string; name?: string; currency?: string } | string;
  destinationAccountId?: { _id: string; name?: string } | string;
}

interface TransactionFormProps {
  accounts: AccountOption[];
  initial?: Partial<TransactionData>;
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
  isLoading: boolean;
}

const TRANSACTION_TYPES = ['EXPENSE', 'INCOME', 'TRANSFER'] as const;

export function TransactionForm({
  accounts,
  initial,
  onSave,
  onCancel,
  isLoading,
}: TransactionFormProps) {
  const getAccountId = (acc: TransactionData['accountId'] | undefined) => {
    if (!acc) return accounts[0]?._id || '';
    if (typeof acc === 'string') return acc;
    return acc._id || accounts[0]?._id || '';
  };

  const getDestId = (acc: TransactionData['destinationAccountId'] | undefined) => {
    if (!acc) return '';
    if (typeof acc === 'string') return acc;
    return acc._id || '';
  };

  const [type, setType] = useState<'INCOME' | 'EXPENSE' | 'TRANSFER'>(
    (initial?.type as 'INCOME' | 'EXPENSE' | 'TRANSFER') || 'EXPENSE'
  );

  const [form, setForm] = useState({
    description: initial?.description || '',
    amount: initial?.amount ? fromMinorUnits(initial.amount).toString() : '',
    category: initial?.category || '',
    subcategory: initial?.subcategory || '',
    paymentMethod: initial?.paymentMethod || 'UPI',
    accountId: getAccountId(initial?.accountId),
    destinationAccountId: getDestId(initial?.destinationAccountId),
    date: initial?.date
      ? new Date(initial.date).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    notes: initial?.notes || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const getCats = () => {
    if (type === 'INCOME') return INCOME_CATEGORIES;
    if (type === 'EXPENSE') return EXPENSE_CATEGORIES;
    return TRANSFER_CATEGORIES;
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.description.trim()) e.description = 'Description is required';
    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt <= 0) e.amount = 'Enter a valid positive amount';
    if (!form.accountId) e.accountId = 'Select an account';
    if (type === 'TRANSFER') {
      if (!form.destinationAccountId) e.destinationAccountId = 'Select a destination account';
      else if (form.accountId === form.destinationAccountId) {
        e.destinationAccountId = 'Source and destination must be different';
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...form,
      type,
      amount: parseFloat(form.amount),
      destinationAccountId: type === 'TRANSFER' ? form.destinationAccountId : undefined,
      category: type === 'TRANSFER' ? 'Transfer' : form.category || undefined,
    });
  };

  const typeConfig: Record<string, { label: string; icon: string; activeClass: string }> = {
    EXPENSE: { label: 'Expense', icon: '↓', activeClass: 'type-btn-expense' },
    INCOME: { label: 'Income', icon: '↑', activeClass: 'type-btn-income' },
    TRANSFER: { label: 'Transfer', icon: '↔', activeClass: 'type-btn-transfer' },
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Type Selector Tabs */}
      <div>
        <div className="form-label" style={{ marginBottom: 8 }}>
          Transaction Type
        </div>
        <div className="type-selector">
          {TRANSACTION_TYPES.map((t) => {
            const cfg = typeConfig[t];
            const isActive = type === t;
            return (
              <button
                key={t}
                type="button"
                className={`type-btn ${cfg.activeClass} ${isActive ? 'type-btn-active' : ''}`}
                onClick={() => {
                  setType(t);
                  set('category', '');
                  set('subcategory', '');
                }}
              >
                <span className="type-btn-icon">{cfg.icon}</span>
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

      <Input
        id="tx-desc"
        label="Description"
        placeholder="e.g. Groceries at DMart, Salary, Coffee"
        value={form.description}
        onChange={(e) => set('description', e.target.value)}
        error={errors.description}
        required
        autoFocus
      />

      <div className="form-row">
        <Input
          id="tx-amount"
          label="Amount"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="0.00"
          value={form.amount}
          onChange={(e) => set('amount', e.target.value)}
          error={errors.amount}
          leftIcon={<span style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-primary)' }}>₹</span>}
          required
        />
        <Input
          id="tx-date"
          label="Date"
          type="date"
          value={form.date}
          onChange={(e) => set('date', e.target.value)}
          required
        />
      </div>

      <div className="form-row">
        <Select
          id="tx-account"
          label={type === 'TRANSFER' ? 'From Account' : 'Account'}
          value={form.accountId}
          onChange={(e) => set('accountId', e.target.value)}
          error={errors.accountId}
          options={accounts.map((a) => ({ value: a._id, label: a.name }))}
          placeholder="Select account"
          required
        />
        {type === 'TRANSFER' ? (
          <Select
            id="tx-dest-account"
            label="To Account"
            value={form.destinationAccountId}
            onChange={(e) => set('destinationAccountId', e.target.value)}
            error={errors.destinationAccountId}
            options={accounts
              .filter((a) => a._id !== form.accountId)
              .map((a) => ({ value: a._id, label: a.name }))}
            placeholder="Select destination"
            required
          />
        ) : (
          <Select
            id="tx-category"
            label="Category"
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
            options={getCats().map((c) => ({ value: c, label: c }))}
            placeholder="Select category"
          />
        )}
      </div>

      <div className="form-row">
        <Select
          id="tx-payment-method"
          label="Payment Method"
          value={form.paymentMethod}
          onChange={(e) => set('paymentMethod', e.target.value)}
          options={PAYMENT_METHODS.map((m) => ({
            value: m,
            label: m.replace('_', ' '),
          }))}
        />
        <Input
          id="tx-notes"
          label="Notes (optional)"
          placeholder="Optional notes or references"
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
        />
      </div>

      <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isLoading}>
          {initial ? 'Update Transaction' : 'Save Transaction'}
        </Button>
      </div>
    </form>
  );
}
