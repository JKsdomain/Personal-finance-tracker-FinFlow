import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { AccountService } from '@/lib/services/account.service';
import { accountUpdateSchema } from '@/lib/validation/account.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const { id } = await params;
    const account = await AccountService.getAccount(session.userId, id);
    return successResponse({ account });
  } catch (err) {
    return errorResponse(err);
  }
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
    const parsed = accountUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }
    const account = await AccountService.updateAccount(session.userId, id, parsed.data);
    return successResponse({ account });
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
    await AccountService.deleteAccount(session.userId, id);
    return successResponse({ message: 'Account deactivated successfully' });
  } catch (err) {
    return errorResponse(err);
  }
}
