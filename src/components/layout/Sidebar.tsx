'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CreditCard,
  ArrowLeftRight,
  BarChart2,
  Sparkles,
  PiggyBank,
  Tags,
  CalendarClock,
  Target,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  User,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  active: boolean;
  comingSoon?: boolean;
}

interface SidebarProps {
  user: { name: string; email: string };
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Sidebar({ user }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { success, error } = useToast();

  const navItems: NavItem[] = [
    {
      label: 'Overview',
      href: '/dashboard',
      icon: <LayoutDashboard size={20} />,
      active: pathname === '/dashboard',
    },
    {
      label: 'Accounts',
      href: '/accounts',
      icon: <CreditCard size={20} />,
      active: pathname.startsWith('/accounts'),
    },
    {
      label: 'Transactions',
      href: '/transactions',
      icon: <ArrowLeftRight size={20} />,
      active: pathname.startsWith('/transactions'),
    },
    {
      label: 'Budgets',
      href: '/budgets',
      icon: <PiggyBank size={20} />,
      active: pathname.startsWith('/budgets'),
    },
    {
      label: 'Categories',
      href: '/categories',
      icon: <Tags size={20} />,
      active: pathname.startsWith('/categories'),
    },
    {
      label: 'Recurring',
      href: '/recurring',
      icon: <CalendarClock size={20} />,
      active: pathname.startsWith('/recurring'),
    },
    {
      label: 'Analytics',
      href: '/analytics',
      icon: <BarChart2 size={20} />,
      active: pathname.startsWith('/analytics'),
    },
    {
      label: 'Insights',
      href: '/insights',
      icon: <Sparkles size={20} />,
      active: pathname.startsWith('/insights'),
    },
    {
      label: 'Goals',
      href: '/goals',
      icon: <Target size={20} />,
      active: pathname.startsWith('/goals'),
    },
  ];

  const bottomItems: NavItem[] = [
    {
      label: 'Profile',
      href: '/profile',
      icon: <User size={20} />,
      active: pathname.startsWith('/profile'),
    },
    {
      label: 'Settings',
      href: '#',
      icon: <Settings size={20} />,
      active: false,
      comingSoon: true,
    },
    {
      label: 'Support',
      href: '#',
      icon: <HelpCircle size={20} />,
      active: false,
      comingSoon: true,
    },
  ];

  const handleLogout = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        success('Signed out', 'You have been successfully signed out.');
        router.push('/');
      } else {
        error('Sign out failed', 'Please try again.');
      }
    } catch {
      error('Sign out failed', 'Please try again.');
    }
  }, [router, success, error]);

  return (
    <aside
      className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}
      role="navigation"
      aria-label="Main navigation"
    >
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <TrendingUp size={20} color="white" />
        </div>
        {!collapsed && <span className="sidebar-logo-text">FinFlow</span>}
      </div>

      {/* Main Nav */}
      <nav className="sidebar-nav">
        <div className="sidebar-nav-section">
          {!collapsed && <p className="sidebar-nav-label">MAIN MENU</p>}
          {navItems.map((item) => (
            <SidebarNavItem key={item.label} item={item} collapsed={collapsed} />
          ))}
        </div>

        <div className="sidebar-nav-section sidebar-nav-bottom">
          {!collapsed && <p className="sidebar-nav-label">ACCOUNT</p>}
          {bottomItems.map((item) => (
            <SidebarNavItem key={item.label} item={item} collapsed={collapsed} />
          ))}
        </div>
      </nav>

      {/* User Section */}
      <div className="sidebar-user">
        {!collapsed ? (
          <>
            <div className="sidebar-user-avatar">{getInitials(user.name)}</div>
            <div className="sidebar-user-info">
              <p className="sidebar-user-name">{user.name}</p>
              <p className="sidebar-user-email">{user.email}</p>
            </div>
            <button
              className="sidebar-logout-btn"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </>
        ) : (
          <button
            className="sidebar-logout-btn sidebar-logout-center"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        )}
      </div>

      {/* Collapse Toggle */}
      <button
        className="sidebar-collapse-btn"
        onClick={() => setCollapsed((v) => !v)}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
      >
        {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
      </button>
    </aside>
  );
}

function SidebarNavItem({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const content = (
    <span
      className={`sidebar-nav-item ${item.active ? 'sidebar-nav-item-active' : ''} ${
        item.comingSoon ? 'sidebar-nav-item-disabled' : ''
      }`}
      title={collapsed ? item.label : undefined}
      aria-current={item.active ? 'page' : undefined}
      aria-disabled={item.comingSoon}
    >
      <span className="sidebar-nav-icon">{item.icon}</span>
      {!collapsed && (
        <>
          <span className="sidebar-nav-label-text">{item.label}</span>
          {item.comingSoon && <span className="coming-soon-badge">Soon</span>}
        </>
      )}
    </span>
  );

  if (item.comingSoon) {
    return <div className="sidebar-nav-link">{content}</div>;
  }

  return (
    <Link href={item.href} className="sidebar-nav-link">
      {content}
    </Link>
  );
}
