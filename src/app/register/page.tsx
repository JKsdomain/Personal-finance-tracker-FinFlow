'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TrendingUp, Mail, Lock, User, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { PasswordStrength, PasswordRequirements } from '@/components/ui/PasswordStrength';
import { SUPPORTED_CURRENCIES } from '@/lib/utils/categories';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    currency: 'INR', timezone: 'Asia/Kolkata',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showRequirements, setShowRequirements] = useState(false);

  const set = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    else if (!/[A-Z]/.test(form.password)) e.password = 'Password must contain at least one uppercase letter';
    else if (!/[a-z]/.test(form.password)) e.password = 'Password must contain at least one lowercase letter';
    else if (!/[0-9]/.test(form.password)) e.password = 'Password must contain at least one number';
    else if (!/[^A-Za-z0-9]/.test(form.password)) e.password = 'Password must contain at least one special character';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          confirmPassword: form.confirmPassword,
          currency: form.currency,
          timezone: form.timezone,
        }),
      });
      const data = await res.json();
      if (data.success) {
        router.push('/dashboard');
        router.refresh();
      } else {
        setServerError(data.error?.message || 'Registration failed. Please try again.');
      }
    } catch {
      setServerError("We couldn't complete that request. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const currencyOptions = SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }));

  return (
    <div className="auth-page" style={{ alignItems: 'flex-start', paddingTop: 40 }}>
      <div className="auth-card" role="main" style={{ maxWidth: 520 }}>
        <Link href="/" className="auth-back-link">
          <ArrowLeft size={16} /> Back to home
        </Link>

        <div className="auth-logo">
          <div className="auth-logo-icon"><TrendingUp size={22} color="white" /></div>
          <span className="auth-logo-text">FinFlow</span>
        </div>

        <h1 className="auth-heading">Create your account</h1>
        <p className="auth-subheading">Start tracking your finances in minutes</p>

        {serverError && (
          <div role="alert" style={{
            background: 'var(--color-danger-light)', border: '1px solid #FECACA',
            borderRadius: 'var(--radius-md)', padding: '12px 16px',
            color: 'var(--color-danger-dark)', fontSize: 'var(--text-sm)', fontWeight: 500, marginBottom: 16,
          }}>
            {serverError}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Registration form">
          <Input
            id="reg-name"
            label="Full Name"
            type="text"
            placeholder="Jeya Kumar"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            error={errors.name}
            leftIcon={<User size={16} />}
            required
            autoComplete="name"
            autoFocus
          />
          <Input
            id="reg-email"
            label="Email address"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            error={errors.email}
            leftIcon={<Mail size={16} />}
            required
            autoComplete="email"
          />
          <div>
            <Input
              id="reg-password"
              label="Password"
              type="password"
              placeholder="Create a strong password"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              onFocus={() => setShowRequirements(true)}
              error={errors.password}
              leftIcon={<Lock size={16} />}
              showPasswordToggle
              required
              autoComplete="new-password"
            />
            <PasswordStrength password={form.password} />
            {showRequirements && form.password && (
              <PasswordRequirements password={form.password} />
            )}
          </div>
          <Input
            id="reg-confirm-password"
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            value={form.confirmPassword}
            onChange={(e) => set('confirmPassword', e.target.value)}
            error={errors.confirmPassword}
            leftIcon={<Lock size={16} />}
            showPasswordToggle
            required
            autoComplete="new-password"
          />

          <div className="auth-divider">Optional preferences</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Select
              id="reg-currency"
              label="Currency"
              value={form.currency}
              onChange={(e) => set('currency', e.target.value)}
              options={currencyOptions}
            />
            <Select
              id="reg-timezone"
              label="Timezone"
              value={form.timezone}
              onChange={(e) => set('timezone', e.target.value)}
              options={[
                { value: 'Asia/Kolkata', label: 'IST (India)' },
                { value: 'America/New_York', label: 'EST (New York)' },
                { value: 'Europe/London', label: 'GMT (London)' },
                { value: 'Asia/Singapore', label: 'SGT (Singapore)' },
                { value: 'UTC', label: 'UTC' },
              ]}
            />
          </div>

          <Button type="submit" fullWidth isLoading={isLoading} size="lg" id="register-submit-btn">
            {isLoading ? 'Creating account…' : 'Create Account'}
          </Button>
        </form>

        <p className="auth-form-footer">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
