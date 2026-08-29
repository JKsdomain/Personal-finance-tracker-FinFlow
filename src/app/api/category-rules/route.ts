import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CategoryRuleService } from '@/lib/services/categories/category-rule.service';
import { categoryRuleCreateSchema } from '@/lib/validation/category.schema';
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
    const rules = await CategoryRuleService.listRules(session.userId);
    return successResponse(rules);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = categoryRuleCreateSchema.parse(body);

    const rule = await CategoryRuleService.createRule(session.userId, parsed);
    return successResponse(rule, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
