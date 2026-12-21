import type { NextFunction, Request, Response } from 'express';
import { User, type UserDocument } from '../models/user.model';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';
import { verifyToken } from '../utils/jwt';

export interface AuthenticatedRequest extends Request {
  user: Pick<UserDocument, '_id' | 'name' | 'email'>;
}

/**
 * Requires a valid Bearer token and attaches the authenticated user to req.
 */
export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw AppError.unauthorized('Missing or malformed Authorization header');
    }

    const token = header.slice('Bearer '.length).trim();
    const payload = verifyToken(token);

    const user = await User.findById(payload.sub).select('_id name email').lean();
    if (!user) {
      throw AppError.unauthorized('User for this token no longer exists');
    }

    (req as AuthenticatedRequest).user = {
      _id: user._id,
      name: user.name,
      email: user.email,
    };
    next();
  },
);

/** Returns the authenticated user's id as a string. */
export function userId(req: Request): string {
  return String((req as AuthenticatedRequest).user._id);
}
