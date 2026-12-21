import type { Request, Response } from 'express';
import { userId } from '../middleware/auth.middleware';
import * as commentService from '../services/comment.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/response';

export const listComments = asyncHandler(async (req: Request, res: Response) => {
  const comments = await commentService.listComments(req.params.id as string);
  sendSuccess(res, 200, { comments });
});

export const createComment = asyncHandler(async (req: Request, res: Response) => {
  const comment = await commentService.createComment(
    req.params.id as string,
    req.body,
    userId(req),
  );
  sendSuccess(res, 201, { comment });
});

export const updateComment = asyncHandler(async (req: Request, res: Response) => {
  const comment = await commentService.updateComment(
    req.params.id as string,
    req.body,
    userId(req),
  );
  sendSuccess(res, 200, { comment });
});

export const deleteComment = asyncHandler(async (req: Request, res: Response) => {
  await commentService.deleteComment(req.params.id as string, userId(req));
  sendNoContent(res);
});
