import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/auth/session';
import { AppLayout } from '@/components/layout/AppLayout';
import TransactionsClient from './TransactionsClient';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Transactions' };

export default async function TransactionsPage() {
  const user = await getAuthUser();
  if (!user) redirect('/login');
  return (
    <AppLayout user={{ name: user.name, email: user.email }}>
      <TransactionsClient user={user} />
    </AppLayout>
  );
}
