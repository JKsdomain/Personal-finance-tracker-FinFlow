import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

export async function GET(request: NextRequest) {
  try {
    const response = NextResponse.next();
    const session = await getIronSession<SessionData>(request, response, sessionOptions);
    if (!session.userId) {
      return errorResponse(Errors.unauthorized());
    }
    return successResponse({
      user: {
        id: session.userId,
        email: session.email,
        name: session.name,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
