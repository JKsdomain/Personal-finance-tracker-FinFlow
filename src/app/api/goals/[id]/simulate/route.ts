import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalAnalyticsService } from '@/lib/services/goals/goal-analytics.service';
import { goalSimulationSchema } from '@/lib/validation/goal.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();

    const parsed = goalSimulationSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        Errors.validation('Invalid simulation parameters', parsed.error.issues)
      );
    }

    const simulation = await GoalAnalyticsService.simulateScenario(
      session.userId,
      params.id,
      parsed.data
    );
    return successResponse(simulation);
  } catch (err) {
    return errorResponse(err);
  }
}
