import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { UserService } from '@/lib/services/user.service';
import { profileUpdateSchema } from '@/lib/validation/auth.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function GET(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const profile = await UserService.getProfile(session.userId);
    return successResponse({ profile });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }
    const profile = await UserService.updateProfile(session.userId, parsed.data);
    return successResponse({ profile });
  } catch (err) {
    return errorResponse(err);
  }
}
