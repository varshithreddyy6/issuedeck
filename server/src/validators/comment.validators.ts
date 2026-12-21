import { z } from 'zod';
import { objectIdSchema } from './common';

export const createCommentSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z.object({
    body: z
      .string()
      .trim()
      .min(1, 'Comment cannot be empty')
      .max(2000, 'Comment must be at most 2000 characters'),
  }),
});

export const updateCommentSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      body: z
        .string()
        .trim()
        .min(1, 'Comment cannot be empty')
        .max(2000, 'Comment must be at most 2000 characters'),
    })
    .strict(),
});

export const commentIdSchema = z.object({
  params: z.object({ id: objectIdSchema }),
});

export const issueCommentsSchema = z.object({
  params: z.object({ id: objectIdSchema }),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>['body'];
export type UpdateCommentInput = z.infer<typeof updateCommentSchema>['body'];
