'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Plus, ChevronDown, User, LogOut, Settings } from 'lucide-react';
import { getGreeting, getPeriodLabel } from '@/lib/utils/format';
import { DASHBOARD_PERIODS } from '@/lib/utils/categories';

interface HeaderProps {
  user: { name: string; email: string };
  period?: string;
  onPeriodChange?: (period: string) => void;
  onAddTransaction?: () => void;
  showPeriod?: boolean;
  title?: string;
  subtitle?: string;
}

export function Header({
  user,
  period = '30d',
  onPeriodChange,
  onAddTransaction,
  showPeriod = true,
  title,
  subtitle,
}: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const router = useRouter();

  const greeting = getGreeting();
  const displayTitle = title || `${greeting}, ${user.name.split(' ')[0]}`;
  const displaySubtitle = subtitle || "Here's your financial overview.";

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
  };

  return (
    <header className="app-header">
      <div className="app-header-left">
        <div>
          <h1 className="app-header-title">{displayTitle}</h1>
          <p className="app-header-subtitle">{displaySubtitle}</p>
        </div>
      </div>

      <div className="app-header-right">
        {showPeriod && onPeriodChange && (
          <div className="period-selector">
            {DASHBOARD_PERIODS.map((p) => (
              <button
                key={p}
                className={`period-btn ${period === p ? 'period-btn-active' : ''}`}
                onClick={() => onPeriodChange(p)}
                aria-pressed={period === p}
              >
                {p.toUpperCase()}
              </button>
            ))}
          </div>
        )}

        {onAddTransaction && (
          <button className="btn btn-primary btn-md" onClick={onAddTransaction} id="add-transaction-btn">
            <Plus size={16} />
            Add Transaction
          </button>
        )}

        <button className="header-icon-btn" aria-label="Notifications">
          <Bell size={18} />
        </button>

        <div className="header-profile">
          <button
            className="header-profile-btn"
            onClick={() => setProfileOpen((v) => !v)}
            aria-label="Profile menu"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <div className="header-avatar">
              {user.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2)}
            </div>
            <ChevronDown size={14} className={`header-chevron ${profileOpen ? 'rotated' : ''}`} />
          </button>

          {profileOpen && (
            <>
              <div className="header-dropdown-overlay" onClick={() => setProfileOpen(false)} />
              <div className="header-dropdown" role="menu">
                <div className="header-dropdown-user">
                  <p className="header-dropdown-name">{user.name}</p>
                  <p className="header-dropdown-email">{user.email}</p>
                </div>
                <div className="header-dropdown-divider" />
                <button
                  className="header-dropdown-item"
                  role="menuitem"
                  onClick={() => { setProfileOpen(false); router.push('/profile'); }}
                >
                  <User size={15} /> Profile
                </button>
                <button className="header-dropdown-item" role="menuitem" onClick={() => setProfileOpen(false)}>
                  <Settings size={15} /> Settings
                </button>
                <div className="header-dropdown-divider" />
                <button
                  className="header-dropdown-item header-dropdown-danger"
                  role="menuitem"
                  onClick={handleLogout}
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
