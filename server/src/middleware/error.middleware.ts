import type { NextFunction, Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

interface ErrorEnvelope {
  status: 'error';
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

/**
 * Centralized error handler. Maps known error shapes (Zod, Mongoose,
 * JWT, duplicate keys) to accurate status codes and a consistent envelope.
 * Unexpected errors are logged and reported as a generic 500 so internal
 * details never leak to clients.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response<ErrorEnvelope> | void {
  // 1. Application errors raised via AppError.
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      error: { message: err.message, code: err.code, details: err.details },
    });
  }

  // 2. Zod validation errors escaping a validator (defensive).
  if (err instanceof ZodError) {
    return res.status(400).json({
      status: 'error',
      error: {
        message: 'Validation failed',
        code: 'BAD_REQUEST',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.') || '(root)',
          message: issue.message,
        })),
      },
    });
  }

  // 3. Mongoose schema validation errors (database-level constraints).
  if (err instanceof MongooseError.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      status: 'error',
      error: { message: 'Validation failed', code: 'BAD_REQUEST', details },
    });
  }

  // 4. Invalid ObjectId cast from raw route params (should be caught by Zod first).
  if (err instanceof MongooseError.CastError) {
    return res.status(400).json({
      status: 'error',
      error: {
        message: `Invalid value for ${err.path}`,
        code: 'BAD_REQUEST',
      },
    });
  }

  // 5. Duplicate key errors (e.g. email uniqueness).
  if (isDuplicateKeyError(err)) {
    return res.status(409).json({
      status: 'error',
      error: {
        message: 'A record with that value already exists',
        code: 'CONFLICT',
        details: Object.keys(err.keyPattern ?? {}),
      },
    });
  }

  // 6. Malformed JSON body.
  if (isBodyParserError(err)) {
    return res.status(400).json({
      status: 'error',
      error: { message: 'Malformed JSON in request body', code: 'BAD_REQUEST' },
    });
  }

  // 7. Anything else: log internally, respond generically.
  // eslint-disable-next-line no-console
  console.error('[issuedeck-api] Unhandled error:', err);
  return res.status(500).json({
    status: 'error',
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
      ...(env.isProduction ? {} : { details: err instanceof Error ? err.message : String(err) }),
    },
  });
}

interface DuplicateKeyError {
  code: 11000;
  keyPattern?: Record<string, unknown>;
}

function isDuplicateKeyError(err: unknown): err is DuplicateKeyError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 11000
  );
}

function isBodyParserError(err: unknown): err is Error & { type?: string; status?: number } {
  return (
    err instanceof Error &&
    'type' in err &&
    typeof (err as { type?: unknown }).type === 'string' &&
    (err as { type: string }).type.startsWith('entity.parse')
  );
}
