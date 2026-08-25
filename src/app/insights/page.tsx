import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { InsightsClient } from './InsightsClient';

export const metadata = {
  title: 'Financial Intelligence & Insights | FinFlow',
  description: 'Explainable financial intelligence, spending-change detection, trend observations, and statistical anomalies.',
};

export default async function InsightsPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/insights');
  }

  return (
    <InsightsClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
