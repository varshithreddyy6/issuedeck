import { Router } from 'express';
import * as commentController from '../controllers/comment.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { commentIdSchema, updateCommentSchema } from '../validators/comment.validators';

const router = Router();

router.use(requireAuth);

router
  .route('/:id')
  .patch(validate(updateCommentSchema), commentController.updateComment)
  .delete(validate(commentIdSchema), commentController.deleteComment);

export default router;
