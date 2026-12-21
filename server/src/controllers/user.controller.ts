import type { Request, Response } from 'express';
import { User } from '../models/user.model';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

/**
 * Minimal directory of workspace members. Used by the frontend to populate
 * assignee pickers. Returns _id, name and email (same shape as the user
 * summaries embedded in issue/comment payloads).
 */
export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await User.find({})
    .select('_id name email')
    .sort({ name: 1 })
    .lean();

  sendSuccess(res, 200, {
    users: users.map((user) => ({
      _id: user._id,
      name: user.name,
      email: user.email,
    })),
  });
});
