import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CashFlowService } from '@/lib/services/recurring/cash-flow.service';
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
    const { searchParams } = new URL(request.url);
    const daysAhead = searchParams.get('daysAhead')
      ? parseInt(searchParams.get('daysAhead')!, 10)
      : 30;

    const events = await CashFlowService.getUpcomingEvents(session.userId, daysAhead);
    return successResponse(events);
  } catch (err) {
    return errorResponse(err);
  }
}
