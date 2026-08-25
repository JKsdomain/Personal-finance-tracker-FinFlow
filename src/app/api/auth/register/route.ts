import { NextRequest, NextResponse } from 'next/server';
import { registerSchema } from '@/lib/validation/auth.schema';
import { AuthService } from '@/lib/services/auth.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import { rateLimit, getClientIp } from '@/lib/auth/rate-limit';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = rateLimit(ip, 'auth/register');
  if (!limit.success) {
    return errorResponse(Errors.tooManyRequests());
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }

    const user = await AuthService.register(parsed.data);

    // Auto-login after registration
    const response = successResponse({ user }, 201);
    const session = await getIronSession<SessionData>(request, response, sessionOptions);
    session.userId = user.id;
    session.email = user.email;
    session.name = user.name;
    await session.save();

    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
