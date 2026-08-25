import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/auth/session';
import { AppLayout } from '@/components/layout/AppLayout';
import DashboardClient from './DashboardClient';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const user = await getAuthUser();
  if (!user) redirect('/login');

  return (
    <AppLayout user={{ name: user.name, email: user.email }}>
      <DashboardClient user={user} />
    </AppLayout>
  );
}
