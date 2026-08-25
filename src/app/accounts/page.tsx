import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/auth/session';
import { AppLayout } from '@/components/layout/AppLayout';
import AccountsClient from './AccountsClient';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Accounts' };

export default async function AccountsPage() {
  const user = await getAuthUser();
  if (!user) redirect('/login');
  return (
    <AppLayout user={{ name: user.name, email: user.email }}>
      <AccountsClient user={user} />
    </AppLayout>
  );
}
