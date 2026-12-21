import type { Request, Response } from 'express';
import { userId } from '../middleware/auth.middleware';
import * as authService from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendSuccess } from '../utils/response';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  sendSuccess(res, 201, result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  sendSuccess(res, 200, result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await authService.getProfile(userId(req));
  sendSuccess(res, 200, { user });
});
