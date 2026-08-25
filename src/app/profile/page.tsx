import { redirect } from 'next/navigation';
import { getAuthUser } from '@/lib/auth/session';
import { AppLayout } from '@/components/layout/AppLayout';
import ProfileClient from './ProfileClient';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const user = await getAuthUser();
  if (!user) redirect('/login');
  return (
    <AppLayout user={{ name: user.name, email: user.email }}>
      <ProfileClient user={user} />
    </AppLayout>
  );
}
