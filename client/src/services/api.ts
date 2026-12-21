import {
  ApiError,
  type ApiErrorPayload,
  type Comment,
  type CurrentUser,
  type DashboardStats,
  type Issue,
  type IssueFilters,
  type Pagination,
  type UserSummary,
} from '../types';

/**
 * Thin typed HTTP client for the IssueDeck API.
 * - Attaches the JWT from localStorage on every request.
 * - Normalises errors into ApiError with message/code/details.
 * - Uses relative /api URLs (Vite dev proxy in development).
 */

const TOKEN_KEY = 'issuedeck_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, {
      message: 'Cannot reach the server. Check your connection and try again.',
      code: 'NETWORK_ERROR',
    });
  }

  if (response.status === 204) return undefined as T;

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ApiError(response.status, {
      message: `Unexpected response from server (${response.status})`,
      code: 'BAD_RESPONSE',
    });
  }

  if (!response.ok) {
    const envelope = json as { error?: ApiErrorPayload };
    throw new ApiError(response.status, {
      message: envelope.error?.message ?? `Request failed (${response.status})`,
      code: envelope.error?.code ?? 'UNKNOWN_ERROR',
      details: envelope.error?.details,
    });
  }

  const envelope = json as { data: T };
  return envelope.data;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

export interface AuthResult {
  user: CurrentUser;
  token: string;
}

export const authApi = {
  register(input: { name: string; email: string; password: string }) {
    return request<AuthResult>('/auth/register', { method: 'POST', body: input });
  },
  login(input: { email: string; password: string }) {
    return request<AuthResult>('/auth/login', { method: 'POST', body: input });
  },
  me(signal?: AbortSignal) {
    return request<{ user: CurrentUser }>('/auth/me', { signal }).then((r) => r.user);
  },
};

/* ------------------------------------------------------------------ */
/* Users                                                               */
/* ------------------------------------------------------------------ */

export const usersApi = {
  list() {
    return request<{ users: UserSummary[] }>('/users').then((r) => r.users);
  },
};

/* ------------------------------------------------------------------ */
/* Issues                                                              */
/* ------------------------------------------------------------------ */

export interface IssueListResult {
  issues: Issue[];
  pagination: Pagination;
}

export interface IssueInput {
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  type?: string;
  dueDate?: string | null;
  labels?: string[];
  assignee?: string | null;
}

function toQuery(filters: IssueFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const issuesApi = {
  list(filters: IssueFilters = {}, signal?: AbortSignal) {
    return request<IssueListResult>(`/issues${toQuery(filters)}`, { signal });
  },
  get(id: string, signal?: AbortSignal) {
    return request<{ issue: Issue }>(`/issues/${id}`, { signal }).then((r) => r.issue);
  },
  create(input: IssueInput) {
    return request<{ issue: Issue }>('/issues', { method: 'POST', body: input }).then((r) => r.issue);
  },
  update(id: string, input: Partial<IssueInput>) {
    return request<{ issue: Issue }>(`/issues/${id}`, { method: 'PATCH', body: input }).then((r) => r.issue);
  },
  remove(id: string) {
    return request<void>(`/issues/${id}`, { method: 'DELETE' });
  },
};

/* ------------------------------------------------------------------ */
/* Comments                                                            */
/* ------------------------------------------------------------------ */

export const commentsApi = {
  list(issueId: string, signal?: AbortSignal) {
    return request<{ comments: Comment[] }>(`/issues/${issueId}/comments`, { signal }).then(
      (r) => r.comments,
    );
  },
  create(issueId: string, body: string) {
    return request<{ comment: Comment }>(`/issues/${issueId}/comments`, {
      method: 'POST',
      body: { body },
    }).then((r) => r.comment);
  },
  update(commentId: string, body: string) {
    return request<{ comment: Comment }>(`/comments/${commentId}`, {
      method: 'PATCH',
      body: { body },
    }).then((r) => r.comment);
  },
  remove(commentId: string) {
    return request<void>(`/comments/${commentId}`, { method: 'DELETE' });
  },
};

/* ------------------------------------------------------------------ */
/* Stats                                                               */
/* ------------------------------------------------------------------ */

export const statsApi = {
  dashboard(signal?: AbortSignal) {
    return request<{ stats: DashboardStats }>('/stats/dashboard', { signal }).then((r) => r.stats);
  },
};
