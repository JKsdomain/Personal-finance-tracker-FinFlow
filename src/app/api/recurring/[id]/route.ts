import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { RecurringService } from '@/lib/services/recurring/recurring.service';
import { recurringUpdateSchema } from '@/lib/validation/recurring.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const { id } = await params;
    const body = await request.json();
    const parsed = recurringUpdateSchema.parse(body);

    const recurring = await RecurringService.updateRecurring(session.userId, id, parsed);
    return successResponse(recurring);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const { id } = await params;

    const result = await RecurringService.deleteRecurring(session.userId, id);
    return successResponse({ success: result });
  } catch (err) {
    return errorResponse(err);
  }
}
