'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { ACCOUNT_TYPES, SUPPORTED_CURRENCIES } from '@/lib/utils/categories';

export interface AccountData {
  _id: string;
  name: string;
  type: string;
  currency: string;
  currentBalance: number;
  initialBalance: number;
  institutionName?: string;
  lastFourDigits?: string;
  isActive: boolean;
}

interface AccountFormProps {
  initial?: Partial<AccountData>;
  accounts?: AccountData[];
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
  isLoading: boolean;
}

const TYPE_ICONS: Record<string, string> = {
  CASH: '💵',
  BANK: '🏦',
  WALLET: '📱',
  CREDIT_CARD: '💳',
  OTHER: '📦',
};

export function AccountForm({
  initial,
  onSave,
  onCancel,
  isLoading,
}: AccountFormProps) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    type: initial?.type || 'BANK',
    currency: initial?.currency || 'INR',
    initialBalance: initial ? fromMinorUnits(initial.initialBalance || 0).toString() : '0',
    institutionName: initial?.institutionName || '',
    lastFourDigits: initial?.lastFourDigits || '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: string, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Account name is required';
    const bal = parseFloat(form.initialBalance);
    if (isNaN(bal) || bal < 0) e.initialBalance = 'Please enter a valid non-negative amount';
    if (form.lastFourDigits && !/^\d{4}$/.test(form.lastFourDigits)) {
      e.lastFourDigits = 'Must be exactly 4 digits';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      ...form,
      initialBalance: parseFloat(form.initialBalance),
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Input
        id="acc-name"
        label="Account Name"
        placeholder="e.g. HDFC Savings, Cash Wallet"
        value={form.name}
        onChange={(e) => set('name', e.target.value)}
        error={errors.name}
        required
        autoFocus
      />
      <div className="form-row">
        <Select
          id="acc-type"
          label="Account Type"
          value={form.type}
          onChange={(e) => set('type', e.target.value)}
          options={ACCOUNT_TYPES.map((t) => ({
            value: t,
            label: `${TYPE_ICONS[t]} ${t.replace('_', ' ')}`,
          }))}
        />
        <Select
          id="acc-currency"
          label="Currency"
          value={form.currency}
          onChange={(e) => set('currency', e.target.value)}
          options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
        />
      </div>
      {!initial && (
        <Input
          id="acc-balance"
          label="Initial Balance"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={form.initialBalance}
          onChange={(e) => set('initialBalance', e.target.value)}
          error={errors.initialBalance}
          hint="Starting balance for this account"
        />
      )}
      <Input
        id="acc-institution"
        label="Institution Name (optional)"
        placeholder="e.g. HDFC Bank, SBI, ICICI"
        value={form.institutionName}
        onChange={(e) => set('institutionName', e.target.value)}
      />
      {(form.type === 'BANK' || form.type === 'CREDIT_CARD') && (
        <Input
          id="acc-last4"
          label="Last 4 Digits (optional)"
          placeholder="1234"
          maxLength={4}
          value={form.lastFourDigits}
          onChange={(e) => set('lastFourDigits', e.target.value.replace(/\D/g, ''))}
          error={errors.lastFourDigits}
          hint="Only the last 4 digits for display purposes"
        />
      )}
      <div className="modal-footer" style={{ padding: 0, marginTop: 8 }}>
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isLoading}>
          {initial ? 'Save Changes' : 'Create Account'}
        </Button>
      </div>
    </form>
  );
}
