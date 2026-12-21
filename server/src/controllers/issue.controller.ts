import type { Request, Response } from 'express';
import { userId } from '../middleware/auth.middleware';
import * as issueService from '../services/issue.service';
import { asyncHandler } from '../utils/asyncHandler';
import { sendNoContent, sendSuccess } from '../utils/response';

export const listIssues = asyncHandler(async (req: Request, res: Response) => {
  const result = await issueService.listIssues(req.query as never, userId(req));
  sendSuccess(res, 200, result);
});

export const createIssue = asyncHandler(async (req: Request, res: Response) => {
  const issue = await issueService.createIssue(req.body, userId(req));
  sendSuccess(res, 201, { issue });
});

export const getIssue = asyncHandler(async (req: Request, res: Response) => {
  const issue = await issueService.getIssueById(req.params.id as string);
  sendSuccess(res, 200, { issue });
});

export const updateIssue = asyncHandler(async (req: Request, res: Response) => {
  const issue = await issueService.updateIssue(req.params.id as string, req.body, userId(req));
  sendSuccess(res, 200, { issue });
});

export const deleteIssue = asyncHandler(async (req: Request, res: Response) => {
  await issueService.deleteIssue(req.params.id as string, userId(req));
  sendNoContent(res);
});
