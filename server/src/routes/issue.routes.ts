import { Router } from 'express';
import * as commentController from '../controllers/comment.controller';
import * as issueController from '../controllers/issue.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createCommentSchema,
  issueCommentsSchema,
} from '../validators/comment.validators';
import {
  createIssueSchema,
  issueIdSchema,
  listIssuesSchema,
  updateIssueSchema,
} from '../validators/issue.validators';

const router = Router();

router.use(requireAuth);

router
  .route('/')
  .get(validate(listIssuesSchema), issueController.listIssues)
  .post(validate(createIssueSchema), issueController.createIssue);

router
  .route('/:id')
  .get(validate(issueIdSchema), issueController.getIssue)
  .patch(validate(updateIssueSchema), issueController.updateIssue)
  .delete(validate(issueIdSchema), issueController.deleteIssue);

router
  .route('/:id/comments')
  .get(validate(issueCommentsSchema), commentController.listComments)
  .post(validate(createCommentSchema), commentController.createComment);

export default router;
