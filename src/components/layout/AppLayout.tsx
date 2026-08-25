'use client';

import React from 'react';
import { Sidebar } from './Sidebar';
import { ToastProvider } from '@/components/ui/Toast';

interface AppLayoutProps {
  children: React.ReactNode;
  user: { name: string; email: string };
}

export function AppLayout({ children, user }: AppLayoutProps) {
  return (
    <ToastProvider>
      <div className="app-layout">
        <Sidebar user={user} />
        <main className="app-main" id="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
