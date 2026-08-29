import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CategoryService } from '@/lib/services/categories/category.service';
import { categoryCreateSchema } from '@/lib/validation/category.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';
import type { CategoryType } from '@/lib/db/models/Category';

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
    const type = searchParams.get('type') as CategoryType | undefined;
    const includeInactive = searchParams.get('includeInactive') === 'true';

    const categories = await CategoryService.listCategories(session.userId, {
      type,
      includeInactive,
    });
    return successResponse(categories);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  const response = NextResponse.next();
  try {
    const session = await getAuth(request, response);
    const body = await request.json();
    const parsed = categoryCreateSchema.parse(body);

    const category = await CategoryService.createCategory(session.userId, parsed);
    return successResponse(category, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
