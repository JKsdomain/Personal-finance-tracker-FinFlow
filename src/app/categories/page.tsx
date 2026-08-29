import { redirect } from 'next/navigation';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CategoriesClient } from './CategoriesClient';

export const metadata = {
  title: 'Category Management & Rules | FinFlow',
  description: 'Manage custom categories, subcategories, essential vs discretionary classifications, and auto-categorization rules.',
};

export default async function CategoriesPage() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.userId) {
    redirect('/login?redirect=/categories');
  }

  return (
    <CategoriesClient
      user={{
        name: session.name,
        email: session.email,
      }}
    />
  );
}
