import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { AnalyticsService } from '@/lib/services/analytics.service';
import { analyticsQuerySchema } from '@/lib/validation/analytics.schema';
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
    const queryParams = Object.fromEntries(searchParams.entries());

    const parsed = analyticsQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return errorResponse(
        Errors.validation('Invalid analytics query parameters', parsed.error.issues)
      );
    }

    const windowSize = searchParams.get('window')
      ? parseInt(searchParams.get('window')!, 10)
      : 7;

    const data = await AnalyticsService.getTimeSeries(
      session.userId,
      parsed.data,
      isNaN(windowSize) ? 7 : windowSize
    );
    return successResponse(data);
  } catch (err) {
    return errorResponse(err);
  }
}
