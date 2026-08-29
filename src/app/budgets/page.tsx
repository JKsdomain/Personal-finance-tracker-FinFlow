import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { BudgetsClient } from './BudgetsClient';

export const metadata = {
  title: 'Budget Management & Analytics | FinFlow',
  description: 'Track category spending limits, utilization, daily spending velocity, and projected month-end budget health.',
};

export default async function BudgetsPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/budgets');
  }

  return (
    <BudgetsClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
