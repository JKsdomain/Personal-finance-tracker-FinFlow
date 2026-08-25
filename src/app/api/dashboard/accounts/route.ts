import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { DashboardService } from '@/lib/services/dashboard.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const accounts = await DashboardService.getAccountsOverview(session.userId);
    const recent = await DashboardService.getRecentTransactions(session.userId);
    return successResponse({ accounts, recentTransactions: recent });
  } catch (err) {
    return errorResponse(err);
  }
}
