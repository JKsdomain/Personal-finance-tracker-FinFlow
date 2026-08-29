import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { RecurringClient } from './RecurringClient';

export const metadata = {
  title: 'Recurring Transactions & Cash Flow | FinFlow',
  description: 'Manage recurring subscriptions, bills, salaries, detect recurring patterns, and plan upcoming cash-flow timeline.',
};

export default async function RecurringPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/recurring');
  }

  return (
    <RecurringClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
