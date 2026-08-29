import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalService } from '@/lib/services/goals/goal.service';
import { goalUpdateSchema } from '@/lib/validation/goal.schema';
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
    const goal = await GoalService.getGoalById(session.userId, params.id);
    return successResponse(goal);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();

    const parsed = goalUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation('Invalid goal update data', parsed.error.issues));
    }

    const updated = await GoalService.updateGoal(session.userId, params.id, parsed.data);
    return successResponse(updated);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    await GoalService.deleteGoal(session.userId, params.id);
    return successResponse({ deleted: true });
  } catch (err) {
    return errorResponse(err);
  }
}
