import { getIronSession, IronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// ─── Session Data Shape ────────────────────────────────────────────────────────
export interface SessionData {
  userId: string;
  email: string;
  name: string;
}

// ─── Iron Session Options ──────────────────────────────────────────────────────
export const sessionOptions = {
  password: process.env.SESSION_SECRET!,
  cookieName: 'pft_session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  },
};

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must be at least 32 characters long');
}

// ─── Session Helpers ──────────────────────────────────────────────────────────
/**
 * Get session from server component (uses cookies())
 */
export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

/**
 * Get session from API route handler
 */
export async function getApiSession(
  req: NextRequest,
  res: NextResponse
): Promise<IronSession<SessionData>> {
  return getIronSession<SessionData>(req, res, sessionOptions);
}

/**
 * Get authenticated user from session (server component)
 * Returns null if not authenticated
 */
export async function getAuthUser(): Promise<SessionData | null> {
  const session = await getSession();
  if (!session.userId) return null;
  return {
    userId: session.userId,
    email: session.email,
    name: session.name,
  };
}

/**
 * Get authenticated user from API request/response pair
 * Returns null if not authenticated
 */
export async function getApiAuthUser(
  req: NextRequest,
  res: NextResponse
): Promise<SessionData | null> {
  const session = await getApiSession(req, res);
  if (!session.userId) return null;
  return {
    userId: session.userId,
    email: session.email,
    name: session.name,
  };
}
