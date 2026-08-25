import { NextRequest } from 'next/server';
import { loginSchema } from '@/lib/validation/auth.schema';
import { AuthService } from '@/lib/services/auth.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import { rateLimit, getClientIp } from '@/lib/auth/rate-limit';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = rateLimit(ip, 'auth/login');
  if (!limit.success) {
    return errorResponse(Errors.tooManyRequests());
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }

    const user = await AuthService.login(parsed.data);

    const response = successResponse({ user });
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
