import { Comment } from '../models/comment.model';
import { Issue } from '../models/issue.model';
import { AppError } from '../utils/AppError';
import type { CreateCommentInput, UpdateCommentInput } from '../validators/comment.validators';

/** List all comments on an issue, oldest first, with authors populated. */
export async function listComments(issueId: string) {
  const issueExists = await Issue.exists({ _id: issueId });
  if (!issueExists) throw AppError.notFound('Issue not found');

  return Comment.find({ issue: issueId })
    .sort({ createdAt: 1 })
    .populate('author', 'name email')
    .lean();
}

/** Add a comment to an issue. */
export async function createComment(issueId: string, input: CreateCommentInput, currentUserId: string) {
  const issueExists = await Issue.exists({ _id: issueId });
  if (!issueExists) throw AppError.notFound('Issue not found');

  const comment = await Comment.create({
    issue: issueId,
    author: currentUserId,
    body: input.body,
  });

  return comment.populate('author', 'name email');
}

/** Update a comment (author only). */
export async function updateComment(commentId: string, input: UpdateCommentInput, currentUserId: string) {
  const comment = await Comment.findById(commentId);
  if (!comment) throw AppError.notFound('Comment not found');

  if (String(comment.author) !== currentUserId) {
    throw AppError.forbidden('You can only edit your own comments');
  }

  comment.body = input.body;
  await comment.save();
  return comment.populate('author', 'name email');
}

/** Delete a comment (author only). */
export async function deleteComment(commentId: string, currentUserId: string): Promise<void> {
  const comment = await Comment.findById(commentId);
  if (!comment) throw AppError.notFound('Comment not found');

  if (String(comment.author) !== currentUserId) {
    throw AppError.forbidden('You can only delete your own comments');
  }

  await comment.deleteOne();
}
