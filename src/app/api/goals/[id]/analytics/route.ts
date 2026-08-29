import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalAnalyticsService } from '@/lib/services/goals/goal-analytics.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const analytics = await GoalAnalyticsService.getGoalAnalytics(session.userId, params.id);
    return successResponse(analytics);
  } catch (err) {
    return errorResponse(err);
  }
}
