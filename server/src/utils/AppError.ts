/**
 * Application error with an HTTP status code and optional machine-readable
 * error code / validation details. Handled centrally by error.middleware.ts.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    options?: { code?: string; details?: unknown; isOperational?: boolean },
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = options?.code ?? defaultCodeForStatus(statusCode);
    this.details = options?.details;
    this.isOperational = options?.isOperational ?? true;
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Bad request', details?: unknown): AppError {
    return new AppError(400, message, { code: 'BAD_REQUEST', details });
  }

  static unauthorized(message = 'Authentication required'): AppError {
    return new AppError(401, message, { code: 'UNAUTHORIZED' });
  }

  static forbidden(message = 'You do not have permission to perform this action'): AppError {
    return new AppError(403, message, { code: 'FORBIDDEN' });
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError(404, message, { code: 'NOT_FOUND' });
  }

  static conflict(message = 'Resource already exists', details?: unknown): AppError {
    return new AppError(409, message, { code: 'CONFLICT', details });
  }
}

function defaultCodeForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'BAD_REQUEST';
    case 401:
      return 'UNAUTHORIZED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 429:
      return 'TOO_MANY_REQUESTS';
    default:
      return 'INTERNAL_ERROR';
  }
}
