import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalService } from '@/lib/services/goals/goal.service';
import { goalContributionCreateSchema } from '@/lib/validation/goal.schema';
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
    const contributions = await GoalService.listContributions(session.userId, params.id);
    return successResponse(contributions);
  } catch (err) {
    return errorResponse(err);
  }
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

    const parsed = goalContributionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        Errors.validation('Invalid contribution data', parsed.error.issues)
      );
    }

    const contribution = await GoalService.addContribution(
      session.userId,
      params.id,
      parsed.data
    );
    return successResponse(contribution, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
