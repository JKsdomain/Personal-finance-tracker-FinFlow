'use client';

import React, { useState, useEffect } from 'react';
import { User, Lock, Check, Shield, Bell, Globe } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { PasswordStrength, PasswordRequirements } from '@/components/ui/PasswordStrength';
import { useToast } from '@/components/ui/Toast';
import { SUPPORTED_CURRENCIES } from '@/lib/utils/categories';
import type { SessionData } from '@/lib/auth/session';

interface Profile {
  name: string; email: string; currency: string; timezone: string;
  createdAt?: string; totalAccounts?: number; totalTransactions?: number;
}

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function ProfileClient({ user }: { user: SessionData }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', currency: 'INR', timezone: 'Asia/Kolkata' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [showPasswordReqs, setShowPasswordReqs] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const { success, error: showError } = useToast();

  useEffect(() => {
    const fetch_ = async () => {
      const res = await fetch('/api/profile');
      const data = await res.json();
      if (data.success) {
        setProfile(data.data.profile);
        setProfileForm({
          name: data.data.profile.name,
          currency: data.data.profile.currency || 'INR',
          timezone: data.data.profile.timezone || 'Asia/Kolkata',
        });
      }
      setLoading(false);
    };
    fetch_();
  }, []);

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (data.success) { success('Profile updated!', 'Your changes have been saved.'); setProfile((p) => p ? { ...p, ...profileForm } : p); }
      else showError('Failed to update profile', data.error?.message);
    } catch { showError('Failed to update', 'Please try again.'); }
    finally { setSaving(false); }
  };

  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!passwordForm.currentPassword) errs.currentPassword = 'Current password is required';
    if (passwordForm.newPassword.length < 8) errs.newPassword = 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(passwordForm.newPassword)) errs.newPassword = 'Must include an uppercase letter';
    if (!/[0-9]/.test(passwordForm.newPassword)) errs.newPassword = 'Must include a number';
    if (!/[^A-Za-z0-9]/.test(passwordForm.newPassword)) errs.newPassword = 'Must include a special character';
    if (passwordForm.newPassword !== passwordForm.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setPasswordErrors(errs);
    if (Object.keys(errs).length) return;

    setSavingPassword(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        success('Password changed!', 'Your new password is active.');
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else showError('Failed to change password', data.error?.message);
    } catch { showError('Failed to change password', 'Please try again.'); }
    finally { setSavingPassword(false); }
  };

  const memberSince = profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
      <Header user={user} showPeriod={false} title="Profile & Settings" subtitle="Manage your account settings and preferences" />
      <div className="page-content">
        <div className="profile-layout">
          {/* Left sidebar card */}
          <div>
            <div className="profile-sidebar-card">
              <div className="profile-avatar-large">{initials(profile?.name || user.name)}</div>
              <div className="profile-name">{profile?.name || user.name}</div>
              <div className="profile-email">{profile?.email || user.email}</div>
              <div className="profile-since">Member since {memberSince}</div>
              <div style={{ marginTop: 20, borderTop: '1px solid var(--color-border)', paddingTop: 20, display: 'flex', justifyContent: 'center', gap: 24 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-primary)' }}>{loading ? '…' : (profile?.totalAccounts ?? 0)}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Accounts</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--color-primary)' }}>{loading ? '…' : (profile?.totalTransactions ?? 0)}</div>
                  <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Transactions</div>
                </div>
              </div>
            </div>

            <div className="profile-section" style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--color-success)' }}>
                <Shield size={18} />
                <span style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>Account Security</span>
              </div>
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'Email verified', status: true },
                  { label: 'Strong password', status: true },
                  { label: 'Two-factor auth', status: false },
                ].map((item) => (
                  <div key={item.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-text-secondary)' }}>
                    <span>{item.label}</span>
                    {item.status ? <span style={{ color: 'var(--color-success)', fontWeight: 700 }}><Check size={14} /></span> : <span style={{ color: 'var(--color-text-tertiary)', fontSize: 10 }}>OFF</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column */}
          <div>
            {/* Personal Info */}
            <div className="profile-section">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <User size={18} color="var(--color-primary)" />
                <h2 className="profile-section-title" style={{ margin: 0 }}>Personal Information</h2>
              </div>
              <form onSubmit={handleProfileSave}>
                <div className="profile-form-grid">
                  <Input
                    id="profile-name"
                    label="Full Name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                    disabled={loading}
                    required
                  />
                  <div>
                    <label className="form-label" htmlFor="profile-email">Email Address</label>
                    <input id="profile-email" className="input-field" value={profile?.email || user.email} disabled style={{ marginTop: 6 }} readOnly title="Email cannot be changed" />
                    <p className="form-hint">Email address cannot be changed</p>
                  </div>
                  <Select
                    id="profile-currency"
                    label="Default Currency"
                    value={profileForm.currency}
                    onChange={(e) => setProfileForm((f) => ({ ...f, currency: e.target.value }))}
                    options={SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))}
                    disabled={loading}
                    leftIcon={<Globe size={15} />}
                  />
                  <Select
                    id="profile-timezone"
                    label="Timezone"
                    value={profileForm.timezone}
                    onChange={(e) => setProfileForm((f) => ({ ...f, timezone: e.target.value }))}
                    disabled={loading}
                    options={[
                      { value: 'Asia/Kolkata', label: 'IST — Asia/Kolkata' },
                      { value: 'America/New_York', label: 'EST — New York' },
                      { value: 'America/Los_Angeles', label: 'PST — Los Angeles' },
                      { value: 'Europe/London', label: 'GMT — London' },
                      { value: 'Europe/Paris', label: 'CET — Paris' },
                      { value: 'Asia/Singapore', label: 'SGT — Singapore' },
                      { value: 'Asia/Tokyo', label: 'JST — Tokyo' },
                      { value: 'Australia/Sydney', label: 'AEST — Sydney' },
                      { value: 'UTC', label: 'UTC' },
                    ]}
                  />
                </div>
                <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                  <Button type="submit" isLoading={saving} disabled={loading}>Save Changes</Button>
                </div>
              </form>
            </div>

            {/* Change Password */}
            <div className="profile-section">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
                <Lock size={18} color="var(--color-primary)" />
                <h2 className="profile-section-title" style={{ margin: 0 }}>Change Password</h2>
              </div>
              <form onSubmit={handlePasswordSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Input
                  id="profile-current-pw"
                  label="Current Password"
                  type="password"
                  showPasswordToggle
                  value={passwordForm.currentPassword}
                  onChange={(e) => { setPasswordForm((f) => ({ ...f, currentPassword: e.target.value })); setPasswordErrors((er) => ({ ...er, currentPassword: '' })); }}
                  error={passwordErrors.currentPassword}
                  autoComplete="current-password"
                />
                <div>
                  <Input
                    id="profile-new-pw"
                    label="New Password"
                    type="password"
                    showPasswordToggle
                    value={passwordForm.newPassword}
                    onChange={(e) => { setPasswordForm((f) => ({ ...f, newPassword: e.target.value })); setPasswordErrors((er) => ({ ...er, newPassword: '' })); }}
                    onFocus={() => setShowPasswordReqs(true)}
                    error={passwordErrors.newPassword}
                    autoComplete="new-password"
                  />
                  <PasswordStrength password={passwordForm.newPassword} />
                  {showPasswordReqs && passwordForm.newPassword && (
                    <PasswordRequirements password={passwordForm.newPassword} />
                  )}
                </div>
                <Input
                  id="profile-confirm-pw"
                  label="Confirm New Password"
                  type="password"
                  showPasswordToggle
                  value={passwordForm.confirmPassword}
                  onChange={(e) => { setPasswordForm((f) => ({ ...f, confirmPassword: e.target.value })); setPasswordErrors((er) => ({ ...er, confirmPassword: '' })); }}
                  error={passwordErrors.confirmPassword}
                  autoComplete="new-password"
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button type="submit" variant="outline" isLoading={savingPassword}>Change Password</Button>
                </div>
              </form>
            </div>

            {/* Notification prefs placeholder */}
            <div className="profile-section" style={{ opacity: 0.6, pointerEvents: 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Bell size={18} color="var(--color-primary)" />
                <h2 className="profile-section-title" style={{ margin: 0 }}>Notification Preferences</h2>
                <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 4, padding: '2px 8px', color: 'var(--color-text-tertiary)', letterSpacing: '0.05em' }}>COMING SOON</span>
              </div>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>Email summaries, budget alerts, and more will be available in the next release.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
