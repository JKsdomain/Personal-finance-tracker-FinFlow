import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { GoalService } from '@/lib/services/goals/goal.service';
import { goalCreateSchema } from '@/lib/validation/goal.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import type { GoalStatus, GoalCategory } from '@/lib/db/models/Goal';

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
    const status = searchParams.get('status') as GoalStatus | null;
    const category = searchParams.get('category') as GoalCategory | null;

    const goals = await GoalService.listGoals(session.userId, {
      status: status || undefined,
      category: category || undefined,
    });

    return successResponse(goals);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();

    const parsed = goalCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation('Invalid goal data', parsed.error.issues));
    }

    const goal = await GoalService.createGoal(session.userId, parsed.data);
    return successResponse(goal, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
