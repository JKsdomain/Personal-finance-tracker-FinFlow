import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { IntelligenceService } from '@/lib/services/intelligence.service';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import type { InsightStatus } from '@/lib/db/models/InsightState';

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

    const insight = await IntelligenceService.getInsightById(session.userId, id);
    return successResponse(insight);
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

    const status = body.status as InsightStatus;
    if (!status || !['VIEWED', 'DISMISSED', 'RESOLVED', 'NEW'].includes(status)) {
      return errorResponse(Errors.validation('Invalid insight lifecycle status'));
    }

    const result = await IntelligenceService.updateInsightStatus(session.userId, id, status);
    return successResponse(result);
  } catch (err) {
    return errorResponse(err);
  }
}
