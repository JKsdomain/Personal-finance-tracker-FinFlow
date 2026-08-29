import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { RecurringService } from '@/lib/services/recurring/recurring.service';
import { recurringCreateSchema } from '@/lib/validation/recurring.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import type { RecurrenceStatus } from '@/lib/db/models/RecurringTransaction';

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
    const status = searchParams.get('status') as RecurrenceStatus | undefined;
    const type = searchParams.get('type') as 'INCOME' | 'EXPENSE' | undefined;

    const list = await RecurringService.listRecurring(session.userId, { status, type });
    return successResponse(list);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = recurringCreateSchema.parse(body);

    const recurring = await RecurringService.createRecurring(session.userId, parsed);
    return successResponse(recurring, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
