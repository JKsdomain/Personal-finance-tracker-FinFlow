import { NextRequest } from 'next/server';
import { successResponse } from '@/lib/utils/errors';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  const response = successResponse({ message: 'Logged out successfully' });
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  session.destroy();
  return response;
}
