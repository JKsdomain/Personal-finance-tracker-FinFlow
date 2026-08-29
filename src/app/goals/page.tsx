import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalsClient } from './GoalsClient';

export const metadata = {
  title: 'Financial Goals & Goal Analytics | FinFlow',
  description:
    'Set savings milestones, analyze cash-flow feasibility, and simulate non-destructive financial scenarios.',
};

export default async function GoalsPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/goals');
  }

  return (
    <GoalsClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
