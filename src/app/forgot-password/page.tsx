'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { TrendingUp, Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setIsLoading(true);
    // Simulate API call (email service will be wired in a future increment)
    await new Promise((r) => setTimeout(r, 1200));
    setIsLoading(false);
    setSubmitted(true);
  };

  return (
    <div className="auth-page">
      <div className="auth-card" role="main">
        <Link href="/login" className="auth-back-link">
          <ArrowLeft size={16} /> Back to sign in
        </Link>

        <div className="auth-logo">
          <div className="auth-logo-icon"><TrendingUp size={22} color="white" /></div>
          <span className="auth-logo-text">FinFlow</span>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--color-success-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <CheckCircle size={32} color="var(--color-success)" />
            </div>
            <h1 className="auth-heading" style={{ marginBottom: 8 }}>Check your email</h1>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginBottom: 24, lineHeight: 1.7 }}>
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link. Check your inbox and spam folder.
            </p>
            <Link href="/login" className="btn btn-primary btn-md" style={{ display: 'inline-flex' }}>
              Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            <h1 className="auth-heading">Reset your password</h1>
            <p className="auth-subheading">Enter your email and we&apos;ll send you a reset link</p>
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <Input
                id="forgot-email"
                label="Email address"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                error={error}
                leftIcon={<Mail size={16} />}
                required
                autoFocus
              />
              <Button type="submit" fullWidth isLoading={isLoading} size="lg" id="forgot-submit-btn">
                {isLoading ? 'Sending…' : 'Send Reset Link'}
              </Button>
            </form>
            <p className="auth-form-footer">
              Remember your password? <Link href="/login">Sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
