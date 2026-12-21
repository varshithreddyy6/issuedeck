import type { Request, Response } from 'express';
import { userId } from '../middleware/auth.middleware';
import * as statsService from '../services/stats.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await statsService.getDashboardStats(userId(req));
  sendSuccess(res, 200, { stats });
});
