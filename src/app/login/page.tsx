'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TrendingUp, Mail, Lock, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Enter a valid email address';
    if (!form.password) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim().toLowerCase(), password: form.password }),
      });
      const data = await res.json();
      if (data.success) {
        router.push('/dashboard');
        router.refresh();
      } else {
        setServerError(data.error?.message || 'Invalid email or password.');
      }
    } catch {
      setServerError("We couldn't complete that request. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" role="main">
        <Link href="/" className="auth-back-link" aria-label="Back to home">
          <ArrowLeft size={16} /> Back to home
        </Link>

        <div className="auth-logo">
          <div className="auth-logo-icon">
            <TrendingUp size={22} color="white" />
          </div>
          <span className="auth-logo-text">FinFlow</span>
        </div>

        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-subheading">Sign in to your account to continue</p>

        {serverError && (
          <div role="alert" style={{
            background: 'var(--color-danger-light)', border: '1px solid #FECACA',
            borderRadius: 'var(--radius-md)', padding: '12px 16px',
            color: 'var(--color-danger-dark)', fontSize: 'var(--text-sm)',
            fontWeight: 500, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10A8 8 0 11 2 10a8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {serverError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Sign in form">
          <Input
            id="login-email"
            label="Email address"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); setErrors((er) => ({ ...er, email: '' })); }}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
            autoFocus
          />
          <div>
            <Input
              id="login-password"
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => { setForm((f) => ({ ...f, password: e.target.value })); setErrors((er) => ({ ...er, password: '' })); }}
              error={errors.password}
              leftIcon={<Lock size={16} />}
              showPasswordToggle
              required
              autoComplete="current-password"
            />
            <div style={{ textAlign: 'right', marginTop: 6 }}>
              <Link href="/forgot-password" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" fullWidth isLoading={isLoading} size="lg" id="login-submit-btn">
            {isLoading ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>

        <p className="auth-form-footer">
          Don&apos;t have an account?{' '}
          <Link href="/register">Create one free</Link>
        </p>
      </div>
    </div>
  );
}
