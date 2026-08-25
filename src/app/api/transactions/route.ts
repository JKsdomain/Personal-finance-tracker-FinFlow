import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { TransactionService } from '@/lib/services/transaction.service';
import { transactionCreateSchema, transactionQuerySchema } from '@/lib/validation/transaction.schema';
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
    
    const parsed = transactionQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return errorResponse(Errors.validation('Invalid query parameters', parsed.error.issues));
    }

    const result = await TransactionService.listTransactions(session.userId, parsed.data);
    return successResponse(result);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(Errors.validation(
        parsed.error.issues[0]?.message || 'Validation failed',
        parsed.error.issues
      ));
    }
    const transaction = await TransactionService.createTransaction(session.userId, parsed.data);
    return successResponse({ transaction }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
