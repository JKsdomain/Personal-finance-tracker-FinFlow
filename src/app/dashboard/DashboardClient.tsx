'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  ArrowUpRight, ArrowDownRight, Plus, CreditCard,
  ArrowLeftRight, RefreshCw, PieChart as PieIcon,
  Sparkles, AlertOctagon, ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { MetricCardSkeleton, ChartSkeleton, TransactionRowSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { TransactionForm } from '@/components/forms/TransactionForm';
import { useToast } from '@/components/ui/Toast';
import { formatAmount, formatTransactionDate, formatPercentage, getGreeting } from '@/lib/utils/format';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { CURRENCY_SYMBOLS } from '@/lib/utils/categories';
import type { SessionData } from '@/lib/auth/session';
import type { InsightSummary } from '@/lib/services/intelligence/types';

interface DashboardClientProps {
  user: SessionData;
}

const CHART_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316', '#06B6D4', '#EC4899'];

function MetricCard({
  label, value, icon, iconBg, iconColor, change, changeLabel, loading,
}: {
  label: string; value: string; icon: React.ReactNode;
  iconBg: string; iconColor: string;
  change?: number | null; changeLabel?: string; loading: boolean;
}) {
  if (loading) return <MetricCardSkeleton />;
  const hasChange = change !== null && change !== undefined && isFinite(change);
  const up = (change ?? 0) >= 0;

  return (
    <div className="metric-card">
      <div className="metric-card-header">
        <span className="metric-card-label">{label}</span>
        <div className="metric-card-icon" style={{ background: iconBg, color: iconColor }}>
          {icon}
        </div>
      </div>
      <div className="metric-card-value">{value}</div>
      {hasChange ? (
        <div className={`metric-card-change ${up ? 'metric-card-change-up' : 'metric-card-change-down'}`}>
          {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(change!).toFixed(1)}% vs previous period
        </div>
      ) : (
        <div className="metric-card-change metric-card-change-neutral">{changeLabel || 'No comparison data'}</div>
      )}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px 16px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', minWidth: 160 }}>
      <p style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', marginBottom: 8 }}>{label}</p>
      {payload.map((p) => (
        <div key={p.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 20, fontSize: 12 }}>
          <span style={{ color: '#64748B' }}>{p.name}</span>
          <span style={{ fontWeight: 700, color: p.color }}>₹{p.value.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
        </div>
      ))}
    </div>
  );
};

export default function DashboardClient({ user }: DashboardClientProps) {
  const [period, setPeriod] = useState('30d');
  const [overview, setOverview] = useState<{
    totalBalance: number; income: number; expenses: number;
    savings: number; savingsRate: number | null;
    comparison: { income: number | null; expenses: number | null; savings: number | null };
  } | null>(null);
  const [trends, setTrends] = useState<{ data: { period: string; income: number; expenses: number }[]; granularity: string } | null>(null);
  const [categories, setCategories] = useState<{ category: string; amount: number; percentage: number; count: number }[]>([]);
  const [accounts, setAccounts] = useState<{ _id: string; name: string; type: string; currentBalance: number; currency: string }[]>([]);
  const [recentTx, setRecentTx] = useState<{ _id: string; description: string; type: string; amount: number; date: string; category?: string; accountId: { name: string } }[]>([]);
  const [insightsSummary, setInsightsSummary] = useState<InsightSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTxModal, setShowTxModal] = useState(false);
  const [savingTx, setSavingTx] = useState(false);
  const { success, error: showError } = useToast();

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [overviewRes, trendsRes, catsRes, accsRes, insightsRes] = await Promise.all([
        fetch(`/api/dashboard/overview?period=${period}`),
        fetch(`/api/dashboard/trends?period=${period}`),
        fetch(`/api/dashboard/categories?period=${period}`),
        fetch(`/api/dashboard/accounts`),
        fetch(`/api/insights/summary?period=${period}`),
      ]);
      const [ov, tr, cat, acc, ins] = await Promise.all([
        overviewRes.json(), trendsRes.json(), catsRes.json(), accsRes.json(), insightsRes.json(),
      ]);
      if (ov.success) setOverview(ov.data.overview);
      if (tr.success) setTrends(tr.data.trends);
      if (cat.success) setCategories(cat.data.categories);
      if (acc.success) {
        setAccounts(acc.data.accounts);
        setRecentTx(acc.data.recentTransactions);
      }
      if (ins.success) setInsightsSummary(ins.data);
    } catch {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  const handleCreateTransaction = async (formData: Record<string, unknown>) => {
    setSavingTx(true);
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        success('Transaction added!', `${formData.description} was recorded successfully.`);
        setShowTxModal(false);
        fetchDashboard();
      } else {
        showError('Failed to add transaction', data.error?.message);
      }
    } catch {
      showError('Failed to add transaction', 'Please check your connection and try again.');
    } finally {
      setSavingTx(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  const hasData = accounts.length > 0;

  const currency = 'INR';
  const fmt = (v: number) => `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const getTypeIcon = (type: string) => {
    if (type === 'INCOME') return '↑';
    if (type === 'EXPENSE') return '↓';
    return '↔';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <Header
        user={user}
        period={period}
        onPeriodChange={setPeriod}
        onAddTransaction={() => setShowTxModal(true)}
        showPeriod
      />

      <div className="dashboard-content">
        {error && (
          <div className="card">
            <ErrorState title="Couldn't load your financial overview" message={error} onRetry={fetchDashboard} />
          </div>
        )}

        {!error && !loading && !hasData && (
          <div className="dashboard-onboarding animate-fade-in">
            <div style={{ fontSize: 48, marginBottom: 12 }}>🚀</div>
            <h2 className="dashboard-onboarding-title">Your financial dashboard is ready</h2>
            <p className="dashboard-onboarding-subtitle">Start by adding your first account, then record a transaction to see your dashboard come alive.</p>
            <div className="dashboard-onboarding-steps">
              {[
                { num: '1', label: 'Add your first account' },
                { num: '2', label: 'Record a transaction' },
                { num: '3', label: 'View your insights' },
              ].map((s) => (
                <div key={s.num} className="dashboard-onboarding-step">
                  <div className="dashboard-onboarding-step-num">{s.num}</div>
                  <div className="dashboard-onboarding-step-label">{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <a href="/accounts" className="btn btn-primary btn-md"><Plus size={16} /> Add Account</a>
              <button className="btn btn-secondary btn-md" onClick={() => setShowTxModal(true)}>
                <ArrowLeftRight size={16} /> Add Transaction
              </button>
            </div>
          </div>
        )}

        {/* Metric Cards */}
        <div className="metric-grid">
          <MetricCard
            label="Total Balance" loading={loading}
            value={overview ? fmt(overview.totalBalance) : '—'}
            icon={<Wallet size={20} />} iconBg="#EFF6FF" iconColor="#2563EB"
            change={null} changeLabel="Across all accounts"
          />
          <MetricCard
            label="Income" loading={loading}
            value={overview ? fmt(overview.income) : '—'}
            icon={<TrendingUp size={20} />} iconBg="#ECFDF5" iconColor="#10B981"
            change={overview?.comparison?.income}
          />
          <MetricCard
            label="Expenses" loading={loading}
            value={overview ? fmt(overview.expenses) : '—'}
            icon={<TrendingDown size={20} />} iconBg="#FEF2F2" iconColor="#EF4444"
            change={overview?.comparison?.expenses}
          />
          <MetricCard
            label="Net Savings" loading={loading}
            value={overview ? fmt(overview.savings) : '—'}
            icon={<PiggyBank size={20} />} iconBg="#F5F3FF" iconColor="#8B5CF6"
            change={overview?.comparison?.savings}
            changeLabel={overview?.savingsRate !== null && overview?.savingsRate !== undefined
              ? `${overview.savingsRate.toFixed(1)}% savings rate`
              : 'No income data'}
          />
        </div>

        {/* Financial Intelligence Preview Widget */}
        {!loading && insightsSummary && insightsSummary.topInsights.length > 0 && (
          <div className="dashboard-insights-widget animate-fade-in">
            <div className="dashboard-insights-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="#8B5CF6" />
                <h2 className="dashboard-insights-title">Financial Intelligence & Key Signals</h2>
                {insightsSummary.warningCount > 0 && (
                  <span className="badge badge-warning" style={{ fontSize: 11, padding: '2px 6px' }}>
                    {insightsSummary.warningCount} Alerts
                  </span>
                )}
              </div>
              <Link href="/insights" className="dashboard-insights-link">
                View All {insightsSummary.totalActive} Insights <ArrowRight size={14} />
              </Link>
            </div>

            <div className="dashboard-insights-grid">
              {insightsSummary.topInsights.slice(0, 3).map((insight) => (
                <Link
                  key={insight.id}
                  href="/insights"
                  className={`dashboard-insight-item ${
                    insight.severity === 'WARNING' ? 'item-border-warning' : ''
                  }`}
                >
                  <div className="dashboard-insight-meta">
                    <span className="badge badge-neutral" style={{ fontSize: 10 }}>
                      {insight.category.replace('_', ' ')}
                    </span>
                    {insight.severity === 'WARNING' && (
                      <span className="badge badge-danger" style={{ fontSize: 10 }}>Warning</span>
                    )}
                  </div>
                  <h3 className="dashboard-insight-title">{insight.title}</h3>
                  <p className="dashboard-insight-msg">{insight.message}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Charts Row */}
        <div className="chart-grid">
          {/* Income vs Expense Chart */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <p className="chart-card-title">Income vs Expenses</p>
                <p className="chart-card-subtitle">Cash flow overview for selected period</p>
              </div>
            </div>
            <div className="chart-card-body">
              {loading ? (
                <ChartSkeleton height="240px" />
              ) : trends?.data?.length ? (
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={trends.data} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="income" name="Income" stroke="#10B981" strokeWidth={2} fill="url(#incomeGrad)" />
                    <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#EF4444" strokeWidth={2} fill="url(#expenseGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <p className="empty-state-description">No transaction data for this period</p>
                </div>
              )}
            </div>
          </div>

          {/* Category Chart */}
          <div className="chart-card">
            <div className="chart-card-header">
              <div>
                <p className="chart-card-title">Spending by Category</p>
                <p className="chart-card-subtitle">Expense distribution</p>
              </div>
            </div>
            <div className="chart-card-body">
              {loading ? (
                <ChartSkeleton height="240px" />
              ) : categories.length ? (
                <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                  <ResponsiveContainer width={160} height={160}>
                    <PieChart>
                      <Pie data={categories} cx="50%" cy="50%" innerRadius={45} outerRadius={72} paddingAngle={2} dataKey="amount">
                        {categories.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: unknown) => [typeof v === 'number' ? `₹${v.toLocaleString('en-IN')}` : String(v ?? ''), 'Amount']} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="category-legend" style={{ flex: 1, maxHeight: 200, overflowY: 'auto' }}>
                    {categories.slice(0, 8).map((cat, i) => (
                      <div key={cat.category} className="category-legend-item">
                        <div className="category-legend-dot" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="category-legend-name">{cat.category}</span>
                        <span className="category-legend-amount">₹{cat.amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                        <span className="category-legend-pct">{cat.percentage.toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '40px 20px' }}>
                  <p className="empty-state-description">No expense data for this period</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="bottom-grid">
          {/* Recent Transactions */}
          <div className="chart-card">
            <div className="chart-card-header" style={{ padding: '20px 24px' }}>
              <div>
                <p className="chart-card-title">Recent Transactions</p>
                <p className="chart-card-subtitle">Your latest financial activity</p>
              </div>
              <a href="/transactions" className="btn btn-ghost btn-sm" style={{ fontSize: 12, color: 'var(--color-primary)' }}>View all →</a>
            </div>
            {loading ? (
              <div>
                {[1, 2, 3, 4, 5].map((i) => <TransactionRowSkeleton key={i} />)}
              </div>
            ) : recentTx.length ? (
              <div className="recent-tx-list">
                {recentTx.map((tx) => (
                  <div key={tx._id} className="recent-tx-item">
                    <div className={`transaction-icon transaction-icon-${tx.type.toLowerCase()}`}>
                      {getTypeIcon(tx.type)}
                    </div>
                    <div className="recent-tx-info">
                      <div className="recent-tx-desc">{tx.description}</div>
                      <div className="recent-tx-meta">
                        {tx.category && `${tx.category} · `}{formatTransactionDate(tx.date)}
                        {tx.accountId?.name && ` · ${tx.accountId.name}`}
                      </div>
                    </div>
                    <div className={`recent-tx-amount ${tx.type === 'INCOME' ? 'amount-positive' : tx.type === 'EXPENSE' ? 'amount-negative' : 'amount-neutral'}`}>
                      {tx.type === 'INCOME' ? '+' : tx.type === 'EXPENSE' ? '-' : ''}
                      {fmt(fromMinorUnits(tx.amount))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <p className="empty-state-description">No transactions yet. Add your first one!</p>
              </div>
            )}
          </div>

          {/* Accounts Overview */}
          <div className="chart-card">
            <div className="chart-card-header" style={{ padding: '20px 24px' }}>
              <div>
                <p className="chart-card-title">Your Accounts</p>
                <p className="chart-card-subtitle">Balance overview</p>
              </div>
              <a href="/accounts" className="btn btn-ghost btn-sm" style={{ fontSize: 12, color: 'var(--color-primary)' }}>Manage →</a>
            </div>
            {loading ? (
              <div>
                {[1, 2, 3].map((i) => <TransactionRowSkeleton key={i} />)}
              </div>
            ) : accounts.length ? (
              <div>
                {accounts.map((acc) => {
                  const typeIcons: Record<string, string> = { CASH: '💵', BANK: '🏦', WALLET: '📱', CREDIT_CARD: '💳', OTHER: '📦' };
                  const balance = fromMinorUnits(acc.currentBalance);
                  return (
                    <div key={acc._id} className="account-list-item">
                      <div className="account-list-icon" style={{ background: 'var(--color-primary-light)' }}>
                        {typeIcons[acc.type] || '📦'}
                      </div>
                      <div className="account-list-info">
                        <div className="account-list-name">{acc.name}</div>
                        <div className="account-list-type">{acc.type.replace('_', ' ')}</div>
                      </div>
                      <div className={`account-list-balance ${balance < 0 ? 'amount-negative' : 'amount-positive'}`}>
                        {fmt(balance)}
                      </div>
                    </div>
                  );
                })}
                <div style={{ padding: '12px 24px', borderTop: '1px solid var(--color-border-light)' }}>
                  <a href="/accounts" className="btn btn-outline btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                    <Plus size={14} /> Add Account
                  </a>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <p className="empty-state-description">No accounts yet.</p>
                <a href="/accounts" className="btn btn-primary btn-sm"><Plus size={14} /> Add Account</a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Add Transaction Modal */}
      <Modal
        isOpen={showTxModal}
        onClose={() => setShowTxModal(false)}
        title="Add Transaction"
        size="md"
      >
        {accounts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>
              You need at least one account before recording transactions.
            </p>
            <a href="/accounts" className="btn btn-primary btn-md">
              <Plus size={16} /> Add Your First Account
            </a>
          </div>
        ) : (
          <TransactionForm
            accounts={accounts}
            onSave={handleCreateTransaction}
            onCancel={() => setShowTxModal(false)}
            isLoading={savingTx}
          />
        )}
      </Modal>
    </div>
  );
}
