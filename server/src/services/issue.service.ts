import type { FilterQuery, PipelineStage, Types } from 'mongoose';
import { Comment } from '../models/comment.model';
import { Issue, type IIssue, type IssueDocument, ISSUE_PRIORITIES } from '../models/issue.model';
import { User } from '../models/user.model';
import { AppError } from '../utils/AppError';
import type { CreateIssueInput, ListIssuesInput, UpdateIssueInput } from '../validators/issue.validators';

export interface IssueListResult {
  issues: unknown[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const USER_SUMMARY_FIELDS = 'name email';

/** Build the Mongo filter for the issue list endpoint. */
export function buildIssueFilter(
  query: ListIssuesInput,
  currentUserId: string,
): FilterQuery<IIssue> {
  const filter: FilterQuery<IIssue> = {};

  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.type) filter.type = query.type;
  if (query.assignee) filter.assignee = query.assignee;
  if (query.createdBy) {
    filter.createdBy =
      query.createdBy === 'me'
        ? (currentUserId as unknown as Types.ObjectId)
        : (query.createdBy as unknown as Types.ObjectId);
  }

  if (query.search) {
    // Escape regex metacharacters to keep user input literal (injection-safe).
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }, { labels: regex }];
  }

  return filter;
}

/**
 * List issues with filtering, search, sorting and pagination.
 * Sorting by 'priority' uses an aggregation with a numeric rank so that
 * 'urgent' sorts above 'high' instead of alphabetical order.
 */
export async function listIssues(
  query: ListIssuesInput,
  currentUserId: string,
): Promise<IssueListResult> {
  const filter = buildIssueFilter(query, currentUserId);
  const { page, limit, sort, order } = query;
  const skip = (page - 1) * limit;
  const direction: 1 | -1 = order === 'asc' ? 1 : -1;

  if (sort === 'priority') {
    const pipeline: PipelineStage[] = [
      { $match: filter },
      {
        $addFields: {
          priorityRank: {
            $switch: {
              branches: ISSUE_PRIORITIES.map((priority, index) => ({
                case: { $eq: ['$priority', priority] },
                then: index,
              })),
              default: 99,
            },
          },
        },
      },
      { $sort: { priorityRank: direction, createdAt: -1 } },
      {
        $facet: {
          items: [{ $skip: skip }, { $limit: limit }],
          totalCount: [{ $count: 'count' }],
        },
      },
    ];

    const [result] = await Issue.aggregate(pipeline);
    const items = (result?.items ?? []) as unknown as IssueDocument[];
    const total = (result?.totalCount?.[0]?.count as number | undefined) ?? 0;

    // Populate user references on the plain objects returned by aggregation.
    // This preserves the aggregation's sort order.
    const populated = await Issue.populate(items, [
      { path: 'assignee', select: USER_SUMMARY_FIELDS },
      { path: 'createdBy', select: USER_SUMMARY_FIELDS },
    ]);

    return {
      issues: populated,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  const sortSpec: Record<string, 1 | -1> = { [sort]: direction, createdAt: -1 };

  const [issues, total] = await Promise.all([
    Issue.find(filter)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .populate('assignee', USER_SUMMARY_FIELDS)
      .populate('createdBy', USER_SUMMARY_FIELDS)
      .lean(),
    Issue.countDocuments(filter),
  ]);

  return {
    issues,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

/** Create an issue. If an assignee is given, the user must exist. */
export async function createIssue(input: CreateIssueInput, currentUserId: string) {
  if (input.assignee) {
    const assigneeExists = await User.exists({ _id: input.assignee });
    if (!assigneeExists) throw AppError.badRequest('Assignee user does not exist');
  }

  const issue = await Issue.create({
    title: input.title,
    description: input.description,
    status: input.status,
    priority: input.priority,
    type: input.type,
    dueDate: input.dueDate ?? null,
    labels: input.labels,
    assignee: input.assignee ?? null,
    createdBy: currentUserId,
  });

  return issue.populate([
    { path: 'assignee', select: USER_SUMMARY_FIELDS },
    { path: 'createdBy', select: USER_SUMMARY_FIELDS },
  ]);
}

/** Fetch a single issue by id, populated with user references. */
export async function getIssueById(id: string) {
  const issue = await Issue.findById(id)
    .populate('assignee', USER_SUMMARY_FIELDS)
    .populate('createdBy', USER_SUMMARY_FIELDS);
  if (!issue) throw AppError.notFound('Issue not found');
  return issue;
}

/**
 * Update an issue. Only the creator or the assignee may update it;
 * deletion is restricted to the creator (see assertCanModify).
 */
export async function updateIssue(id: string, input: UpdateIssueInput, currentUserId: string) {
  const issue = await Issue.findById(id);
  if (!issue) throw AppError.notFound('Issue not found');

  assertCanModify(issue, currentUserId, 'update');

  if (input.assignee !== undefined && input.assignee !== null) {
    const assigneeExists = await User.exists({ _id: input.assignee });
    if (!assigneeExists) throw AppError.badRequest('Assignee user does not exist');
  }

  const updatable = [
    'title',
    'description',
    'status',
    'priority',
    'type',
    'dueDate',
    'labels',
    'assignee',
  ] as const;
  for (const field of updatable) {
    const value = input[field];
    if (value !== undefined) {
      (issue as unknown as Record<string, unknown>)[field] = value;
    }
  }

  await issue.save();
  return issue.populate([
    { path: 'assignee', select: USER_SUMMARY_FIELDS },
    { path: 'createdBy', select: USER_SUMMARY_FIELDS },
  ]);
}

/** Delete an issue and its comments (creator only). */
export async function deleteIssue(id: string, currentUserId: string): Promise<void> {
  const issue = await Issue.findById(id);
  if (!issue) throw AppError.notFound('Issue not found');

  assertCanModify(issue, currentUserId, 'delete');

  await Promise.all([Comment.deleteMany({ issue: issue._id }), issue.deleteOne()]);
}

function assertCanModify(
  issue: IssueDocument,
  currentUserId: string,
  action: 'update' | 'delete',
): void {
  const isCreator = String(issue.createdBy) === currentUserId;
  const isAssignee = issue.assignee != null && String(issue.assignee) === currentUserId;

  if (action === 'delete' && !isCreator) {
    throw AppError.forbidden('Only the issue creator can delete an issue');
  }
  if (action === 'update' && !isCreator && !isAssignee) {
    throw AppError.forbidden('Only the issue creator or assignee can update an issue');
  }
}
