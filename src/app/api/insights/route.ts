import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { IntelligenceService, type InsightQueryOptions } from '@/lib/services/intelligence.service';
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

    const options: InsightQueryOptions = {
      period: searchParams.get('period') || '30d',
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      category: (searchParams.get('category') as InsightQueryOptions['category']) || undefined,
      severity: (searchParams.get('severity') as InsightQueryOptions['severity']) || undefined,
      status: (searchParams.get('status') as InsightQueryOptions['status']) || 'ACTIVE',
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined,
    };

    const data = await IntelligenceService.getInsights(session.userId, options);
    return successResponse(data);
  } catch (err) {
    return errorResponse(err);
  }
}
