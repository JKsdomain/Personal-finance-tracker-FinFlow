'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, CreditCard, Search } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { AccountCardSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { ACCOUNT_TYPES, SUPPORTED_CURRENCIES } from '@/lib/utils/categories';
import type { SessionData } from '@/lib/auth/session';

interface Account {
  _id: string; name: string; type: string; currency: string;
  currentBalance: number; initialBalance: number;
  institutionName?: string; lastFourDigits?: string; isActive: boolean;
}

const TYPE_ICONS: Record<string, string> = { CASH: '💵', BANK: '🏦', WALLET: '📱', CREDIT_CARD: '💳', OTHER: '📦' };
const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
  CASH: { bg: '#ECFDF5', color: '#10B981' }, BANK: { bg: '#EFF6FF', color: '#2563EB' },
  WALLET: { bg: '#F5F3FF', color: '#8B5CF6' }, CREDIT_CARD: { bg: '#FEF2F2', color: '#EF4444' },
  OTHER: { bg: '#F1F5F9', color: '#64748B' },
};
import { AccountForm, type AccountData } from '@/components/forms/AccountForm';

export default function AccountsClient({ user }: { user: SessionData }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editAccount, setEditAccount] = useState<Account | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  const fetchAccounts = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/accounts');
      const data = await res.json();
      if (data.success) setAccounts(data.data.accounts);
      else setError(data.error?.message || 'Failed to load accounts');
    } catch { setError('Failed to load accounts'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const handleCreate = async (formData: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        success('Account created!', `${formData.name} has been added to your accounts.`);
        setShowForm(false); fetchAccounts();
      } else showError('Failed to create account', data.error?.message);
    } catch { showError('Failed to create account', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (formData: Record<string, unknown>) => {
    if (!editAccount) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/accounts/${editAccount._id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        success('Account updated!'); setEditAccount(null); fetchAccounts();
      } else showError('Failed to update account', data.error?.message);
    } catch { showError('Failed to update account', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/accounts/${deleteTarget._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        success('Account deactivated', `${deleteTarget.name} has been deactivated.`);
        setDeleteTarget(null); fetchAccounts();
      } else showError('Failed to deactivate account', data.error?.message);
    } catch { showError('Failed to deactivate account', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const filtered = accounts.filter((a) => {
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.institutionName?.toLowerCase().includes(search.toLowerCase());
    const matchType = !typeFilter || a.type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <Header user={user} showPeriod={false} title="Accounts" subtitle="Manage your financial accounts" />
      <div className="page-content">
        {/* Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-tertiary)' }} />
            <input className="input-field" style={{ paddingLeft: 40, width: '100%' }} placeholder="Search accounts…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="select-field" style={{ width: 160 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
          <Button onClick={() => setShowForm(true)} leftIcon={<Plus size={16} />} id="add-account-btn">Add Account</Button>
        </div>

        {error && <ErrorState message={error} onRetry={fetchAccounts} />}

        {loading ? (
          <div className="accounts-grid">{[1,2,3,4].map((i) => <AccountCardSkeleton key={i} />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<CreditCard size={28} />}
            title={search || typeFilter ? 'No accounts match your filters' : 'No accounts yet'}
            description={search || typeFilter ? 'Try adjusting your filters.' : 'Add your first account to start tracking your finances.'}
            action={!search && !typeFilter ? { label: 'Add Account', onClick: () => setShowForm(true) } : undefined}
          />
        ) : (
          <div className="accounts-grid">
            {filtered.map((acc) => {
              const balance = fromMinorUnits(acc.currentBalance);
              const tc = TYPE_COLORS[acc.type] || TYPE_COLORS.OTHER;
              return (
                <div key={acc._id} className="account-card animate-fade-in">
                  {!acc.isActive && (
                    <div style={{ position: 'absolute', top: 10, right: 10 }}>
                      <span className="badge badge-inactive">Inactive</span>
                    </div>
                  )}
                  <div className="account-card-header">
                    <div className="account-card-icon" style={{ background: tc.bg, color: tc.color }}>
                      {TYPE_ICONS[acc.type] || '📦'}
                    </div>
                    <div className="account-card-info">
                      <div className="account-card-name">{acc.name}</div>
                      <div className="account-card-type">{acc.institutionName || acc.type.replace('_', ' ')}</div>
                    </div>
                  </div>
                  <div className="account-card-divider" />
                  <div className="account-card-balance-label">Current Balance</div>
                  <div className={`account-card-balance ${balance < 0 ? 'account-card-balance-negative' : 'account-card-balance-positive'}`}>
                    {acc.currency === 'INR' ? '₹' : acc.currency}{Math.abs(balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="account-card-footer">
                    <div className="account-card-masked">
                      {acc.lastFourDigits ? `•••• ${acc.lastFourDigits}` : acc.currency}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditAccount(acc)} aria-label={`Edit ${acc.name}`}>
                        <Edit2 size={14} />
                      </button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => setDeleteTarget(acc)} aria-label={`Delete ${acc.name}`}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Account">
        <AccountForm accounts={accounts} onSave={handleCreate} onCancel={() => setShowForm(false)} isLoading={saving} />
      </Modal>

      <Modal isOpen={!!editAccount} onClose={() => setEditAccount(null)} title="Edit Account">
        {editAccount && (
          <AccountForm initial={editAccount} accounts={accounts} onSave={handleUpdate} onCancel={() => setEditAccount(null)} isLoading={saving} />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Deactivate Account"
        message={`Are you sure you want to deactivate "${deleteTarget?.name}"? This will hide it from your dashboard but preserve all transaction history.`}
        confirmLabel="Deactivate Account"
        isLoading={saving}
      />
    </div>
  );
}
