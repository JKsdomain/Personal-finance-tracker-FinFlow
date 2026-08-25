import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { AnalyticsClient } from './AnalyticsClient';
import connectDB from '@/lib/db';
import Account from '@/lib/db/models/Account';
import mongoose from 'mongoose';

export const metadata = {
  title: 'Analytics & Financial Behavior | FinFlow',
  description: 'Exploratory data analysis, spending habits, statistical distributions, and behavioral insights.',
};

export default async function AnalyticsPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/analytics');
  }

  await connectDB();
  const uid = new mongoose.Types.ObjectId(session.userId);
  const accounts = await Account.find({ userId: uid, isActive: true })
    .select('_id name')
    .sort({ name: 1 })
    .lean();

  const serializedAccounts = accounts.map((acc) => ({
    _id: String(acc._id),
    name: acc.name,
  }));

  return (
    <AnalyticsClient
      user={{
        name: session.name,
        email: session.email,
      }}
      accounts={serializedAccounts}
    />
  );
}
