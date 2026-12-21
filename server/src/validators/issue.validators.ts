import { z } from 'zod';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from '../models/issue.model';
import { objectIdSchema, paginationSchema } from './common';

const labelSchema = z
  .string()
  .trim()
  .min(1, 'Label cannot be empty')
  .max(30, 'Label must be at most 30 characters');

const dueDateSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'dueDate must be a valid ISO date string',
  })
  .transform((value) => new Date(value))
  .refine((date) => date.getFullYear() >= 2000 && date.getFullYear() <= 2100, {
    message: 'dueDate must be between years 2000 and 2100',
  });

const optionalAssignee = z
  .union([objectIdSchema, z.null()])
  .optional();

export const createIssueSchema = z.object({
  body: z.object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must be at most 150 characters'),
    description: z
      .string()
      .trim()
      .max(5000, 'Description must be at most 5000 characters')
      .optional()
      .default(''),
    status: z.enum(ISSUE_STATUSES).optional().default('open'),
    priority: z.enum(ISSUE_PRIORITIES).optional().default('medium'),
    type: z.enum(ISSUE_TYPES).optional().default('task'),
    dueDate: dueDateSchema.nullable().optional(),
    labels: z.array(labelSchema).max(10, 'An issue can have at most 10 labels').optional().default([]),
    assignee: optionalAssignee.default(null),
  }),
});

export const updateIssueSchema = z
  .object({
    body: z
      .object({
        title: z
          .string()
          .trim()
          .min(3, 'Title must be at least 3 characters')
          .max(150, 'Title must be at most 150 characters')
          .optional(),
        description: z
          .string()
          .trim()
          .max(5000, 'Description must be at most 5000 characters')
          .optional(),
        status: z.enum(ISSUE_STATUSES).optional(),
        priority: z.enum(ISSUE_PRIORITIES).optional(),
        type: z.enum(ISSUE_TYPES).optional(),
        dueDate: dueDateSchema.nullable().optional(),
        labels: z
          .array(labelSchema)
          .max(10, 'An issue can have at most 10 labels')
          .optional(),
        assignee: optionalAssignee,
      })
      .strict(),
  })
  .refine((value) => Object.keys(value.body).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listIssuesSchema = z.object({
  query: paginationSchema.extend({
    status: z.enum(ISSUE_STATUSES).optional(),
    priority: z.enum(ISSUE_PRIORITIES).optional(),
    type: z.enum(ISSUE_TYPES).optional(),
    assignee: objectIdSchema.optional(),
    /** 'me' resolves to the authenticated user's id. */
    createdBy: z.union([objectIdSchema, z.literal('me')]).optional(),
    search: z.string().trim().max(100).optional(),
    sort: z
      .enum(['createdAt', 'updatedAt', 'dueDate', 'priority'])
      .default('updatedAt'),
    order: z.enum(['asc', 'desc']).default('desc'),
  }),
});

export const issueIdSchema = z.object({
  params: z.object({ id: objectIdSchema }),
});

export type CreateIssueInput = z.infer<typeof createIssueSchema>['body'];
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>['body'];
export type ListIssuesInput = z.infer<typeof listIssuesSchema>['query'];
