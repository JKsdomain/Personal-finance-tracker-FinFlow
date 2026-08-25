import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { AccountService } from '@/lib/services/account.service';
import { accountCreateSchema } from '@/lib/validation/account.schema';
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
    const accounts = await AccountService.getAccounts(session.userId);
    return successResponse({ accounts });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = accountCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }
    const account = await AccountService.createAccount(session.userId, parsed.data);
    return successResponse({ account }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
