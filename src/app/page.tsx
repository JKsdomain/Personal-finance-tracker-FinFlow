'use client';

import React from 'react';
import Link from 'next/link';
import {
  TrendingUp, Shield, BarChart2, CreditCard, ArrowLeftRight,
  Lock, Eye, Server, UserCheck, ArrowRight, CheckCircle,
  PieChart, Target, Zap,
} from 'lucide-react';

// A static dashboard preview shown in hero
function DashboardPreview() {
  return (
    <div className="landing-hero-visual">
      {/* Mini dashboard mockup */}
      <div style={{ padding: '16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', gap: '8px' }}>
        {['#3B82F6', '#10B981', '#F59E0B'].map((c, i) => (
          <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
        ))}
      </div>
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Metric row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          {[
            { label: 'Total Balance', value: '₹2,84,250', color: '#2563EB', bg: '#EFF6FF' },
            { label: 'Income', value: '₹64,500', color: '#10B981', bg: '#ECFDF5' },
            { label: 'Expenses', value: '₹28,300', color: '#EF4444', bg: '#FEF2F2' },
            { label: 'Savings', value: '₹36,200', color: '#8B5CF6', bg: '#F5F3FF' },
          ].map((m) => (
            <div key={m.label} style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: 10, padding: '12px' }}>
              <div style={{ fontSize: 10, color: '#64748B', marginBottom: 4 }}>{m.label}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: m.color, letterSpacing: '-0.03em' }}>{m.value}</div>
              <div style={{ width: '40%', height: 3, background: m.bg, borderRadius: 2, marginTop: 6 }}>
                <div style={{ width: '70%', height: '100%', background: m.color, borderRadius: 2 }} />
              </div>
            </div>
          ))}
        </div>
        {/* Chart area */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: 10, padding: '14px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#0F172A', marginBottom: 10 }}>Income vs Expenses</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 60 }}>
            {[45, 60, 40, 75, 55, 80, 50, 65, 48, 72, 58, 85].map((h, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
                <div style={{ width: '100%', height: `${h * 0.6}%`, background: '#2563EB', borderRadius: '2px 2px 0 0', opacity: 0.8 }} />
                <div style={{ width: '100%', height: `${h * 0.35}%`, background: '#EF4444', borderRadius: '2px 2px 0 0', opacity: 0.7 }} />
              </div>
            ))}
          </div>
        </div>
        {/* Recent transactions */}
        <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: 10 }}>
          <div style={{ padding: '12px 14px', borderBottom: '1px solid #E2E8F0', fontSize: 11, fontWeight: 700, color: '#0F172A' }}>
            Recent Transactions
          </div>
          {[
            { icon: '🛒', name: 'Groceries', cat: 'Food', amount: '-₹2,400', color: '#EF4444' },
            { icon: '💰', name: 'Salary', cat: 'Income', amount: '+₹64,500', color: '#10B981' },
            { icon: '⚡', name: 'Electricity Bill', cat: 'Utilities', amount: '-₹1,800', color: '#EF4444' },
          ].map((tx) => (
            <div key={tx.name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid #F1F5F9' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{tx.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#0F172A' }}>{tx.name}</div>
                <div style={{ fontSize: 10, color: '#94A3B8' }}>{tx.cat}</div>
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: tx.color }}>{tx.amount}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <>
      {/* Navigation */}
      <nav className="landing-nav">
        <div className="landing-nav-logo">
          <div style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={18} color="white" />
          </div>
          FinFlow
        </div>
        <ul className="landing-nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#how-it-works">How it works</a></li>
          <li><a href="#security">Security</a></li>
        </ul>
        <div className="landing-nav-cta">
          <Link href="/login" className="btn btn-ghost btn-md">Sign In</Link>
          <Link href="/register" className="btn btn-primary btn-md">Get Started</Link>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section className="landing-hero" aria-labelledby="hero-heading">
          <div className="landing-hero-content">
            <div>
              <div className="landing-hero-badge">
                <Zap size={12} /> Intelligent Finance Tracking
              </div>
              <h1 id="hero-heading" className="landing-hero-title">
                Take control of<br />your <span>money</span>
              </h1>
              <p className="landing-hero-subtitle">
                FinFlow gives you a complete picture of your finances — track accounts, manage every transaction, and understand exactly where your money goes.
              </p>
              <div className="landing-hero-cta">
                <Link href="/register" className="btn btn-primary btn-lg">
                  Get Started Free <ArrowRight size={16} />
                </Link>
                <Link href="/login" className="btn btn-secondary btn-lg">
                  Sign In
                </Link>
              </div>
              <div className="landing-stats">
                {[
                  { value: '100%', label: 'Secure & Private' },
                  { value: 'Real-time', label: 'Balance Updates' },
                  { value: '∞', label: 'Transactions' },
                ].map((s, i) => (
                  <React.Fragment key={s.label}>
                    {i > 0 && <div className="landing-stat-divider" />}
                    <div className="landing-stat">
                      <span className="landing-stat-value">{s.value}</span>
                      <span className="landing-stat-label">{s.label}</span>
                    </div>
                  </React.Fragment>
                ))}
              </div>
            </div>
            <DashboardPreview />
          </div>
        </section>

        {/* Finance Overview section */}
        <section className="landing-section landing-section-alt" aria-labelledby="overview-heading">
          <div className="landing-section-inner">
            <div className="landing-section-header">
              <div className="landing-section-badge"><BarChart2 size={12} /> Financial Overview</div>
              <h2 id="overview-heading" className="landing-section-title">Everything at a glance</h2>
              <p className="landing-section-subtitle">Get a crystal-clear view of your income, expenses, savings, and cash flow — all calculated from your real data.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
              {[
                { label: 'Total Balance', icon: '💳', color: '#2563EB', bg: '#EFF6FF', desc: 'Across all your accounts combined' },
                { label: 'Monthly Income', icon: '📈', color: '#10B981', bg: '#ECFDF5', desc: 'Track every source of income' },
                { label: 'Monthly Expenses', icon: '📉', color: '#EF4444', bg: '#FEF2F2', desc: 'See exactly where money goes' },
                { label: 'Net Savings', icon: '🏦', color: '#8B5CF6', bg: '#F5F3FF', desc: 'Your income minus expenses' },
              ].map((card) => (
                <div key={card.label} className="card" style={{ padding: 24, textAlign: 'center' }}>
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: card.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, margin: '0 auto 14px' }}>{card.icon}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 6 }}>{card.label}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{card.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="landing-section" aria-labelledby="features-heading">
          <div className="landing-section-inner">
            <div className="landing-section-header">
              <div className="landing-section-badge"><Target size={12} /> Features</div>
              <h2 id="features-heading" className="landing-section-title">Built for serious finance management</h2>
              <p className="landing-section-subtitle">Everything you need to understand and control your financial life.</p>
            </div>
            <div className="feature-grid">
              {[
                {
                  icon: <CreditCard size={24} />, color: '#2563EB', bg: '#EFF6FF',
                  title: 'Account Management',
                  desc: 'Manage cash, bank accounts, UPI wallets, and credit cards in one place. Real-time balance tracking across all accounts.',
                },
                {
                  icon: <ArrowLeftRight size={24} />, color: '#10B981', bg: '#ECFDF5',
                  title: 'Transaction Tracking',
                  desc: 'Record income, expenses, and transfers with categories, subcategories, tags, and notes. Full search and filtering.',
                },
                {
                  icon: <BarChart2 size={24} />, color: '#8B5CF6', bg: '#F5F3FF',
                  title: 'Financial Dashboard',
                  desc: 'Visualize income vs expenses, spending categories, and balance trends with beautiful interactive charts.',
                },
                {
                  icon: <PieChart size={24} />, color: '#F59E0B', bg: '#FFFBEB',
                  title: 'Spending Analytics',
                  desc: 'Understand your spending patterns with category breakdowns, trend analysis, and period comparisons.',
                  comingSoon: true,
                },
                {
                  icon: <Target size={24} />, color: '#EF4444', bg: '#FEF2F2',
                  title: 'Financial Goals',
                  desc: 'Set savings targets and track your progress toward achieving your financial milestones.',
                  comingSoon: true,
                },
                {
                  icon: <TrendingUp size={24} />, color: '#06B6D4', bg: '#ECFEFF',
                  title: 'Insights & Reports',
                  desc: 'Get intelligent insights about your spending habits and personalized recommendations.',
                  comingSoon: true,
                },
              ].map((f) => (
                <div key={f.title} className="feature-card" style={{ position: 'relative' }}>
                  {f.comingSoon && (
                    <div style={{ position: 'absolute', top: 16, right: 16, background: '#F1F5F9', color: '#64748B', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 4, letterSpacing: '0.05em' }}>SOON</div>
                  )}
                  <div className="feature-card-icon" style={{ background: f.bg, color: f.color }}>
                    {f.icon}
                  </div>
                  <h3 className="feature-card-title">{f.title}</h3>
                  <p className="feature-card-desc">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="landing-section landing-section-alt" aria-labelledby="hiw-heading">
          <div className="landing-section-inner">
            <div className="landing-section-header">
              <div className="landing-section-badge"><CheckCircle size={12} /> Simple Process</div>
              <h2 id="hiw-heading" className="landing-section-title">Up and running in minutes</h2>
              <p className="landing-section-subtitle">No complex setup. Start tracking your finances in three simple steps.</p>
            </div>
            <div className="how-it-works">
              {[
                { num: '1', title: 'Create Your Account', desc: 'Sign up securely with just your name, email, and a strong password. No credit card needed.' },
                { num: '2', title: 'Add Your Accounts', desc: 'Connect your bank accounts, wallets, and cash balances to get a complete financial picture.' },
                { num: '3', title: 'Track & Understand', desc: 'Record transactions, view your dashboard, and gain powerful insights into your money.' },
              ].map((step) => (
                <div key={step.num} className="how-step">
                  <div className="how-step-number">{step.num}</div>
                  <h3 className="how-step-title">{step.title}</h3>
                  <p className="how-step-desc">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="landing-section" aria-labelledby="security-heading">
          <div className="landing-section-inner">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
              <div>
                <div className="landing-section-badge"><Shield size={12} /> Bank-grade Security</div>
                <h2 id="security-heading" className="landing-section-title" style={{ textAlign: 'left' }}>Your data is protected</h2>
                <p style={{ fontSize: 'var(--text-base)', color: 'var(--color-text-secondary)', lineHeight: 1.7, marginBottom: 32 }}>
                  We built security into every layer of FinFlow. Your financial data is isolated, encrypted, and protected by multiple layers of verification.
                </p>
                <Link href="/register" className="btn btn-primary btn-md">
                  Start Securely <ArrowRight size={16} />
                </Link>
              </div>
              <div className="security-grid">
                {[
                  { icon: <Lock size={18} />, title: 'Encrypted Sessions', desc: 'HttpOnly cookies with SameSite protection. No tokens in localStorage.' },
                  { icon: <UserCheck size={18} />, title: 'Secure Authentication', desc: 'Passwords hashed with bcrypt. Rate limiting on all auth endpoints.' },
                  { icon: <Eye size={18} />, title: 'Data Isolation', desc: 'Every query is scoped to your user ID. Other users cannot access your data.' },
                  { icon: <Server size={18} />, title: 'Server-side Authorization', desc: 'Identity always verified server-side. Client-supplied user IDs are never trusted.' },
                ].map((s) => (
                  <div key={s.title} className="security-item">
                    <div className="security-item-icon">{s.icon}</div>
                    <div>
                      <div className="security-item-title">{s.title}</div>
                      <div className="security-item-desc">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="landing-cta-section" aria-labelledby="cta-heading">
          <h2 id="cta-heading" className="landing-cta-title">Ready to take control?</h2>
          <p className="landing-cta-subtitle">Join and start making smarter financial decisions today.</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
            <Link href="/register" className="btn btn-lg" style={{ background: 'white', color: 'var(--color-primary)', fontWeight: 700 }}>
              Get Started Free <ArrowRight size={16} />
            </Link>
            <Link href="/login" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.15)', color: 'white', border: '1.5px solid rgba(255,255,255,0.3)' }}>
              Sign In
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <p className="landing-footer-text">© 2026 FinFlow. All rights reserved. Secure. Private. Yours.</p>
      </footer>
    </>
  );
}
