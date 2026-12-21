import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { SkeletonIssueList } from '../components/ui/Skeletons';
import { issuesApi, usersApi } from '../services/api';
import type { Issue, IssueFilters, Pagination as PaginationType, UserSummary } from '../types';
import {
  formatRelative,
  isOverdue,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
} from '../utils/format';
import { Avatar } from '../components/ui/Avatar';

const PAGE_SIZE = 8;

export function IssuesPage() {
  const navigate = useNavigate();

  const [issues, setIssues] = useState<Issue[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [type, setType] = useState('');
  const [assignee, setAssignee] = useState('');
  const [sort, setSort] = useState<IssueFilters['sort']>('updatedAt');
  const [order, setOrder] = useState<IssueFilters['order']>('desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Debounce the search box to avoid a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Reset to page 1 whenever filters change.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setPage(1);
  }, [debouncedSearch, status, priority, type, assignee, sort, order]);

  // Load the user directory once (assignee filter).
  useEffect(() => {
    const controller = new AbortController();
    usersApi
      .list()
      .then(setUsers)
      .catch(() => {
        // Non-fatal: the filter just stays unpopulated.
      });
    return () => controller.abort();
  }, []);

  // Fetch the issue list whenever filters or page change.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    issuesApi
      .list(
        {
          search: debouncedSearch || undefined,
          status: (status || undefined) as IssueFilters['status'],
          priority: (priority || undefined) as IssueFilters['priority'],
          type: (type || undefined) as IssueFilters['type'],
          assignee: assignee || undefined,
          sort,
          order,
          page,
          limit: PAGE_SIZE,
        },
        controller.signal,
      )
      .then((result) => {
        setIssues(result.issues);
        setPagination(result.pagination);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load issues');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedSearch, status, priority, type, assignee, sort, order, page, reloadKey]);

  const clearFilters = useCallback(() => {
    setSearch('');
    setDebouncedSearch('');
    setStatus('');
    setPriority('');
    setType('');
    setAssignee('');
    setSort('updatedAt');
    setOrder('desc');
  }, []);

  const hasFilters =
    search !== '' || status !== '' || priority !== '' || type !== '' || assignee !== '';

  return (
    <>
      <PageHeader
        title="Issues"
        subtitle={
          pagination
            ? `${pagination.total} issue${pagination.total === 1 ? '' : 's'} in the workspace`
            : 'All bugs, features and tasks in one place.'
        }
        actions={
          <Button variant="primary" onClick={() => navigate('/issues/new')}>
            + New issue
          </Button>
        }
      />

      <main className="content">
        {/* Filter bar */}
        <div className="filters-bar" role="search">
          <div className="filters-bar__search">
            <span className="filters-bar__search-icon" aria-hidden="true">
              <SearchIcon />
            </span>
            <input
              className="input"
              type="search"
              placeholder="Search by title, description or label…"
              aria-label="Search issues"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All statuses</option>
            {(Object.keys(STATUS_LABELS) as Array<keyof typeof STATUS_LABELS>).map((key) => (
              <option key={key} value={key}>
                {STATUS_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="">All priorities</option>
            {(Object.keys(PRIORITY_LABELS) as Array<keyof typeof PRIORITY_LABELS>).map((key) => (
              <option key={key} value={key}>
                {PRIORITY_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All types</option>
            {(Object.keys(TYPE_LABELS) as Array<keyof typeof TYPE_LABELS>).map((key) => (
              <option key={key} value={key}>
                {TYPE_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Filter by assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          >
            <option value="">All assignees</option>
            {users.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label="Sort issues"
            value={`${sort}:${order}`}
            onChange={(e) => {
              const [nextSort, nextOrder] = e.target.value.split(':');
              setSort(nextSort as IssueFilters['sort']);
              setOrder(nextOrder as IssueFilters['order']);
            }}
          >
            <option value="updatedAt:desc">Recently updated</option>
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="dueDate:asc">Due date (soonest)</option>
            <option value="priority:desc">Priority (highest)</option>
          </select>
        </div>

        {hasFilters && !loading && (
          <div className="row gap-2" style={{ marginBottom: 'var(--space-4)' }}>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="banner banner--error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            {error}{' '}
            <Button variant="ghost" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
              Retry
            </Button>
          </div>
        )}

        {/* Loading */}
        {loading && <SkeletonIssueList />}

        {/* Empty */}
        {!loading && !error && issues.length === 0 && (
          <div className="card">
            <EmptyState
              title={hasFilters ? 'No issues match your filters' : 'No issues yet'}
              description={
                hasFilters
                  ? 'Try adjusting your search or clearing the filters.'
                  : 'Create your first issue to start tracking work for your team.'
              }
              action={
                hasFilters ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button variant="primary" onClick={() => navigate('/issues/new')}>
                    + New issue
                  </Button>
                )
              }
            />
          </div>
        )}

        {/* List */}
        {!loading && !error && issues.length > 0 && (
          <>
            <div className="issue-list">
              {issues.map((issue) => (
                <Link
                  key={issue._id}
                  to={`/issues/${issue._id}`}
                  className="card card--interactive issue-card"
                  style={{ textDecoration: 'none' }}
                >
                  <div className="issue-card__main">
                    <span className="issue-card__title">{issue.title}</span>
                    {issue.description && <p className="issue-card__excerpt">{issue.description}</p>}
                    <div className="issue-card__meta">
                      <span className="issue-card__meta-item">#{issue._id.slice(-6).toUpperCase()}</span>
                      <span className="issue-card__meta-item">Updated {formatRelative(issue.updatedAt)}</span>
                      <span className="issue-card__meta-item row gap-1">
                        <Avatar name={issue.createdBy.name} size="sm" />
                        {issue.createdBy.name}
                      </span>
                      {issue.labels.slice(0, 3).map((label) => (
                        <span key={label} className="badge badge--label">
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="issue-card__side">
                    <div className="issue-card__badges">
                      <TypeBadge type={issue.type} />
                      <PriorityBadge priority={issue.priority} />
                      <StatusBadge status={issue.status} />
                    </div>
                    {issue.dueDate && (
                      <span
                        className={`issue-card__meta-item ${
                          isOverdue(issue.dueDate, issue.status) ? 'issue-card__due--overdue' : ''
                        }`}
                        style={{ fontSize: 'var(--text-xs)' }}
                      >
                        {isOverdue(issue.dueDate, issue.status) ? 'Overdue · ' : 'Due '}
                        {formatRelative(issue.dueDate)}
                      </span>
                    )}
                    {issue.assignee && (
                      <span className="issue-card__meta-item row gap-1" style={{ fontSize: 'var(--text-xs)' }}>
                        <Avatar name={issue.assignee.name} size="sm" />
                        {issue.assignee.name}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>

            {pagination && (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={pagination.limit}
                onChange={setPage}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="7" cy="7" r="4.5" />
      <path d="m13.5 13.5-3-3" strokeLinecap="round" />
    </svg>
  );
}
