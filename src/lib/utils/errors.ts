import { NextResponse } from 'next/server';

// ─── Error Codes ───────────────────────────────────────────────────────────────
export const ErrorCodes = {
  // Auth
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_EXISTS: 'EMAIL_EXISTS',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',

  // Authorization
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',

  // Business
  CONFLICT: 'CONFLICT',
  SAME_ACCOUNT_TRANSFER: 'SAME_ACCOUNT_TRANSFER',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',

  // Server
  SERVER_ERROR: 'SERVER_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// ─── App Error Class ───────────────────────────────────────────────────────────
export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public message: string,
    public statusCode: number = 400,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

// ─── Common Error Factories ────────────────────────────────────────────────────
export const Errors = {
  unauthorized: (msg = 'Authentication required') =>
    new AppError(ErrorCodes.UNAUTHORIZED, msg, 401),

  invalidCredentials: () =>
    new AppError(ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password', 401),

  emailExists: () =>
    new AppError(ErrorCodes.EMAIL_EXISTS, 'An account with this email already exists', 409),

  forbidden: (msg = "You don't have permission to access this resource") =>
    new AppError(ErrorCodes.FORBIDDEN, msg, 403),

  notFound: (resource = 'Resource') =>
    new AppError(ErrorCodes.NOT_FOUND, `${resource} not found`, 404),

  validation: (message: string, details?: unknown) =>
    new AppError(ErrorCodes.VALIDATION_ERROR, message, 422, details),

  conflict: (message: string) =>
    new AppError(ErrorCodes.CONFLICT, message, 409),

  sameAccountTransfer: () =>
    new AppError(
      ErrorCodes.SAME_ACCOUNT_TRANSFER,
      'Source and destination accounts must be different',
      400
    ),

  tooManyRequests: () =>
    new AppError(
      ErrorCodes.TOO_MANY_REQUESTS,
      'Too many attempts. Please wait before trying again.',
      429
    ),

  server: (msg = 'Something went wrong on our side. Please try again later.') =>
    new AppError(ErrorCodes.SERVER_ERROR, msg, 500),
};

// ─── API Response Helpers ──────────────────────────────────────────────────────
export function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(process.env.NODE_ENV === 'development' && error.details
            ? { details: error.details }
            : {}),
        },
      },
      { status: error.statusCode }
    );
  }

  // Log unexpected errors server-side only
  console.error('[Server Error]', error);

  return NextResponse.json(
    {
      success: false,
      error: {
        code: ErrorCodes.SERVER_ERROR,
        message: 'Something went wrong on our side. Please try again later.',
      },
    },
    { status: 500 }
  );
}

// ─── Type Guard ────────────────────────────────────────────────────────────────
export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}
