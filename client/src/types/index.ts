/** Shared domain types mirroring the IssueDeck API. */

export const ISSUE_STATUSES = ['open', 'in_progress', 'in_review', 'done'] as const;
export const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export const ISSUE_TYPES = ['bug', 'feature', 'task', 'chore'] as const;

export type IssueStatus = (typeof ISSUE_STATUSES)[number];
export type IssuePriority = (typeof ISSUE_PRIORITIES)[number];
export type IssueType = (typeof ISSUE_TYPES)[number];

export interface UserSummary {
  _id: string;
  name: string;
  email: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface Issue {
  _id: string;
  title: string;
  description: string;
  status: IssueStatus;
  priority: IssuePriority;
  type: IssueType;
  dueDate: string | null;
  labels: string[];
  assignee: UserSummary | null;
  createdBy: UserSummary;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  issue: string;
  author: UserSummary;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DashboardStats {
  total: number;
  byStatus: Record<IssueStatus, number>;
  byPriority: Record<IssuePriority, number>;
  overdue: number;
  dueSoon: number;
  myOpenIssues: number;
  recentIssues: Issue[];
  generatedAt: string;
}

export interface IssueFilters {
  status?: IssueStatus | '';
  priority?: IssuePriority | '';
  type?: IssueType | '';
  assignee?: string;
  search?: string;
  sort?: 'createdAt' | 'updatedAt' | 'dueDate' | 'priority';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

/** Error payload returned by the API on failure. */
export interface ApiErrorPayload {
  message: string;
  code: string;
  details?: Array<{ field: string; message: string }> | string[];
}

/** Thrown by the API client for any non-2xx response. */
export class ApiError extends Error {
  status: number;
  code: string;
  details?: ApiErrorPayload['details'];

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.details = payload.details;
  }
}
