import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CategoryService } from '@/lib/services/categories/category.service';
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
    const { searchParams } = new URL(request.url);

    const startDate = searchParams.get('startDate') || undefined;
    const endDate = searchParams.get('endDate') || undefined;

    const data = await CategoryService.getCategoryAnalytics(session.userId, {
      startDate,
      endDate,
    });
    return successResponse(data);
  } catch (err) {
    return errorResponse(err);
  }
}
