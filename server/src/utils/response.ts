import type { Response } from 'express';

/**
 * Consistent success envelope: { status: 'success', data: ... }
 * Every controller responds through these helpers so clients can rely on
 * a single response structure.
 */
export function sendSuccess<T>(res: Response, statusCode: number, data: T): Response {
  return res.status(statusCode).json({ status: 'success', data });
}

export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}
