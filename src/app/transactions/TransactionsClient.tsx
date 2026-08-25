'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, ChevronLeft, ChevronRight, Edit2, Trash2, ArrowLeftRight, SlidersHorizontal } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { TransactionRowSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, TRANSFER_CATEGORIES } from '@/lib/utils/categories';
import { formatTransactionDate } from '@/lib/utils/format';
import type { SessionData } from '@/lib/auth/session';

interface Account { _id: string; name: string; type: string; currency: string; }
interface Transaction {
  _id: string; type: string; amount: number; description: string;
  category?: string; date: string; notes?: string;
  accountId: { _id: string; name: string; currency: string };
  toAccountId?: { _id: string; name: string };
}

const TRANSACTION_TYPES = ['INCOME', 'EXPENSE', 'TRANSFER'];

import { TransactionForm, type TransactionData, type AccountOption } from '@/components/forms/TransactionForm';

export default function TransactionsClient({ user }: { user: SessionData }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [accountFilter, setAccountFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const { success, error: showError } = useToast();

  const fetchAccounts = useCallback(async () => {
    const res = await fetch('/api/accounts');
    const data = await res.json();
    if (data.success) setAccounts(data.data.accounts);
  }, []);

  const fetchTransactions = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams({
        page: page.toString(), limit: pageSize.toString(),
        ...(search && { search }),
        ...(typeFilter && { type: typeFilter }),
        ...(accountFilter && { accountId: accountFilter }),
        ...(dateFrom && { dateFrom }),
        ...(dateTo && { dateTo }),
      });
      const res = await fetch(`/api/transactions?${params}`);
      const data = await res.json();
      if (data.success) { setTransactions(data.data.transactions); setTotal(data.data.total); }
      else setError(data.error?.message || 'Failed to load transactions');
    } catch { setError('Failed to load transactions'); }
    finally { setLoading(false); }
  }, [page, search, typeFilter, accountFilter, dateFrom, dateTo]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);
  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);
  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, typeFilter, accountFilter, dateFrom, dateTo]);

  const handleCreate = async (formData: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await res.json();
      if (data.success) { success('Transaction added!'); setShowForm(false); fetchTransactions(); }
      else showError('Failed to add transaction', data.error?.message);
    } catch { showError('Failed to add transaction', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const handleUpdate = async (formData: Record<string, unknown>) => {
    if (!editTx) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/transactions/${editTx._id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await res.json();
      if (data.success) { success('Transaction updated!'); setEditTx(null); fetchTransactions(); }
      else showError('Failed to update', data.error?.message);
    } catch { showError('Failed to update', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTx) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/transactions/${deleteTx._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) { success('Transaction deleted!'); setDeleteTx(null); fetchTransactions(); }
      else showError('Failed to delete', data.error?.message);
    } catch { showError('Failed to delete', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const totalPages = Math.ceil(total / pageSize);
  const typeColors: Record<string, string> = { INCOME: 'var(--color-success)', EXPENSE: 'var(--color-danger)', TRANSFER: 'var(--color-primary)' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <Header user={user} showPeriod={false} title="Transactions" subtitle="All your income, expenses, and transfers"
        onAddTransaction={() => setShowForm(true)} />
      <div className="page-content">
        {/* Filters */}
        <div className="transactions-filters">
          <div className="transactions-filter-group">
            <div className="search-input-wrapper">
              <Search size={15} className="search-input-icon" />
              <input className="input-field" style={{ paddingLeft: 36, width: '100%', height: 38 }}
                placeholder="Search transactions…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <select className="select-field" style={{ width: 130, height: 38 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Types</option>
            {TRANSACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="select-field" style={{ width: 150, height: 38 }} value={accountFilter} onChange={(e) => setAccountFilter(e.target.value)}>
            <option value="">All Accounts</option>
            {accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
          </select>
          <button className={`btn btn-sm ${showFilters ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setShowFilters((v) => !v)}>
            <SlidersHorizontal size={14} /> Dates
          </button>
        </div>

        {showFilters && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <Input id="tx-date-from" label="From" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            <Input id="tx-date-to" label="To" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <Button variant="ghost" size="sm" onClick={() => { setDateFrom(''); setDateTo(''); }}>Clear dates</Button>
            </div>
          </div>
        )}

        {error && <ErrorState message={error} onRetry={fetchTransactions} />}

        {/* Table */}
        <div style={{ background: 'white', borderRadius: 'var(--radius-lg)', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
          {loading ? (
            <div>{[1,2,3,4,5,6,7,8].map((i) => <TransactionRowSkeleton key={i} />)}</div>
          ) : transactions.length === 0 ? (
            <EmptyState
              icon={<ArrowLeftRight size={28} />}
              title="No transactions found"
              description={search || typeFilter || accountFilter ? 'Try clearing your filters.' : 'Add your first transaction to get started.'}
              action={{ label: 'Add Transaction', onClick: () => setShowForm(true) }}
            />
          ) : (
            <>
              <table className="data-table" role="table" aria-label="Transactions list">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Category</th>
                    <th>Account</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const amount = fromMinorUnits(tx.amount);
                    const isIncome = tx.type === 'INCOME';
                    const isExpense = tx.type === 'EXPENSE';
                    return (
                      <tr key={tx._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className={`transaction-icon transaction-icon-${tx.type.toLowerCase()}`} style={{ width: 36, height: 36, fontSize: 14 }}>
                              {tx.type === 'INCOME' ? '↑' : tx.type === 'EXPENSE' ? '↓' : '↔'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--color-text-primary)' }}>{tx.description}</div>
                              {tx.notes && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-tertiary)' }}>{tx.notes}</div>}
                            </div>
                          </div>
                        </td>
                        <td>
                          {tx.category ? (
                            <span className="badge badge-inactive" style={{ fontSize: 11 }}>{tx.category}</span>
                          ) : (
                            <span style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--text-xs)' }}>—</span>
                          )}
                        </td>
                        <td style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
                          {tx.accountId?.name}
                          {tx.toAccountId && ` → ${tx.toAccountId.name}`}
                        </td>
                        <td style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', whiteSpace: 'nowrap' }}>
                          {formatTransactionDate(tx.date)}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, fontSize: 'var(--text-sm)', color: isIncome ? 'var(--color-success)' : isExpense ? 'var(--color-danger)' : 'var(--color-primary)' }}>
                            {isIncome ? '+' : isExpense ? '-' : ''}₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setEditTx(tx)} aria-label="Edit transaction"><Edit2 size={13} /></button>
                            <button className="btn btn-ghost btn-sm" style={{ color: 'var(--color-danger)' }} onClick={() => setDeleteTx(tx)} aria-label="Delete transaction"><Trash2 size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination-bar">
                  <span className="pagination-info">
                    Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total}
                  </span>
                  <div className="pagination-controls">
                    <button className="pagination-btn" onClick={() => setPage(1)} disabled={page === 1} aria-label="First page">«</button>
                    <button className="pagination-btn" onClick={() => setPage((p) => p - 1)} disabled={page === 1} aria-label="Previous page"><ChevronLeft size={14} /></button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const n = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                      return (
                        <button key={n} className={`pagination-btn ${page === n ? 'pagination-btn-active' : ''}`} onClick={() => setPage(n)} aria-label={`Page ${n}`} aria-current={page === n ? 'page' : undefined}>{n}</button>
                      );
                    })}
                    <button className="pagination-btn" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages} aria-label="Next page"><ChevronRight size={14} /></button>
                    <button className="pagination-btn" onClick={() => setPage(totalPages)} disabled={page >= totalPages} aria-label="Last page">»</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="Add Transaction" size="md">
        {accounts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>You need at least one account before adding transactions.</p>
            <a href="/accounts" className="btn btn-primary btn-md">Add Account First</a>
          </div>
        ) : (
          <TransactionForm accounts={accounts} onSave={handleCreate} onCancel={() => setShowForm(false)} isLoading={saving} />
        )}
      </Modal>

      <Modal isOpen={!!editTx} onClose={() => setEditTx(null)} title="Edit Transaction" size="md">
        {editTx && (
          <TransactionForm accounts={accounts} initial={editTx} onSave={handleUpdate} onCancel={() => setEditTx(null)} isLoading={saving} />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTx}
        onClose={() => setDeleteTx(null)}
        onConfirm={handleDelete}
        title="Delete Transaction"
        message={`Delete "${deleteTx?.description}"? This will reverse the balance change on the account. This cannot be undone.`}
        confirmLabel="Delete Transaction"
        isLoading={saving}
      />
    </div>
  );
}
