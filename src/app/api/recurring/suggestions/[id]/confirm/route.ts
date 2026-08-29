import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { RecurrenceDetectionEngine } from '@/lib/services/recurring/recurrence-detection.engine';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const { id } = await params;
    let body: Record<string, unknown> = {};
    try {
      body = await request.json();
    } catch {
      // Empty body is allowed
    }

    const recurring = await RecurrenceDetectionEngine.confirmSuggestion(
      session.userId,
      id,
      body as { name?: string; amount?: number; categoryId?: string; accountId?: string }
    );
    return successResponse(recurring, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
