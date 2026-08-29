import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalService } from '@/lib/services/goals/goal.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string; contribId: string }> }
) {
  const params = await props.params;
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    await GoalService.deleteContribution(session.userId, params.id, params.contribId);
    return successResponse({ deleted: true });
  } catch (err) {
    return errorResponse(err);
  }
}
