import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { sessionOptions, type SessionData } from '@/lib/auth/session';
import { CategoryService } from '@/lib/services/categories/category.service';
import { categoryUpdateSchema } from '@/lib/validation/category.schema';
import { successResponse, errorResponse, Errors } from '@/lib/utils/errors';

async function getAuth(request: NextRequest, response: NextResponse) {
  const session = await getIronSession<SessionData>(request, response, sessionOptions);
  if (!session.userId) throw Errors.unauthorized();
  return session;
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
    const parsed = categoryUpdateSchema.parse(body);

    const category = await CategoryService.updateCategory(session.userId, id, parsed);
    return successResponse(category);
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

    const result = await CategoryService.deleteCategory(session.userId, id);
    return successResponse(result);
  } catch (err) {
    return errorResponse(err);
  }
}
