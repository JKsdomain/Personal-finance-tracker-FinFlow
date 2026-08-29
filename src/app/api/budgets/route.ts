import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { BudgetService } from '@/lib/services/budgets/budget.service';
import { budgetCreateSchema } from '@/lib/validation/budget.schema';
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
    const month = searchParams.get('month') || undefined;
    const includeInactive = searchParams.get('includeInactive') === 'true';

    const budgets = await BudgetService.listBudgets(session.userId, {
      month,
      includeInactive,
    });
    return successResponse(budgets);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = budgetCreateSchema.parse(body);

    const budget = await BudgetService.createBudget(session.userId, parsed);
    return successResponse(budget, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
