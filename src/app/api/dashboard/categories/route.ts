import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { DashboardService } from '@/lib/services/dashboard.service';
import { dashboardQuerySchema } from '@/lib/validation/transaction.schema';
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
    const parsed = dashboardQuerySchema.safeParse({ period: searchParams.get('period') || '30d' });
    if (!parsed.success) return errorResponse(Errors.validation('Invalid period'));

    const categories = await DashboardService.getCategories(session.userId, parsed.data.period);
    return successResponse({ categories });
  } catch (err) {
    return errorResponse(err);
  }
}
