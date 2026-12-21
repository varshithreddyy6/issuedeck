import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../utils/AppError';

/**
 * Validates req.params / req.query / req.body against a Zod schema.
 * Validated (and coerced) values replace the raw input so controllers can
 * trust their types. Failures return HTTP 400 with field-level details.
 */
export function validate(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse({
      params: req.params,
      query: req.query,
      body: req.body,
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || '(root)',
        message: issue.message,
      }));
      next(AppError.badRequest('Validation failed', details));
      return;
    }

    const { params, query, body } = result.data as {
      params?: unknown;
      query?: unknown;
      body?: unknown;
    };
    if (params !== undefined) req.params = params as Request['params'];
    if (query !== undefined) req.query = query as unknown as Request['query'];
    if (body !== undefined) req.body = body;
    next();
  };
}
