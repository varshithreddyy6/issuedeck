import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingBlock } from '../components/ui/Spinner';
import { statsApi } from '../services/api';
import type { DashboardStats, IssuePriority, IssueStatus } from '../types';
import { formatRelative, isOverdue, STATUS_LABELS, PRIORITY_LABELS } from '../utils/format';

export function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    statsApi
      .dashboard(controller.signal)
      .then((data) => setStats(data))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load statistics');
      });
    return () => controller.abort();
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="A live overview of your team's workload."
        actions={
          <Button variant="primary" onClick={() => navigate('/issues/new')}>
            + New issue
          </Button>
        }
      />
      <main className="content">
        {error && (
          <div className="banner banner--error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            {error}
          </div>
        )}

        {!stats && !error && <LoadingBlock label="Loading dashboard" />}

        {stats && (
          <>
            <section className="stats-grid" aria-label="Issue statistics">
              <StatCard
                kind="total"
                label="Total issues"
                value={stats.total}
                note={`${stats.myOpenIssues} open assigned to you`}
              />
              <StatCard
                kind="open"
                label="Open"
                value={stats.byStatus.open}
                note={`${stats.byStatus.in_review} in review`}
              />
              <StatCard
                kind="progress"
                label="In progress"
                value={stats.byStatus.in_progress}
                note={`${stats.byStatus.done} completed`}
              />
              <StatCard
                kind="overdue"
                label="Overdue"
                value={stats.overdue}
                note={`${stats.dueSoon} due within 7 days`}
              />
            </section>

            <div className="dashboard-columns">
              <section className="card">
                <div className="card__body">
                  <div className="panel-title">
                    <span>Recently updated</span>
                    <Link to="/issues" className="text-secondary" style={{ fontSize: 'var(--text-sm)' }}>
                      View all →
                    </Link>
                  </div>

                  {stats.recentIssues.length === 0 ? (
                    <EmptyState
                      title="No issues yet"
                      description="Create your first issue to start tracking work."
                      action={
                        <Button variant="primary" size="sm" onClick={() => navigate('/issues/new')}>
                          Create issue
                        </Button>
                      }
                    />
                  ) : (
                    <div className="issue-list">
                      {stats.recentIssues.map((issue) => (
                        <Link
                          key={issue._id}
                          to={`/issues/${issue._id}`}
                          className="card card--interactive issue-card"
                          style={{ textDecoration: 'none' }}
                        >
                          <div className="issue-card__main">
                            <span className="issue-card__title">{issue.title}</span>
                            <div className="issue-card__meta">
                              <span className="issue-card__meta-item">
                                Updated {formatRelative(issue.updatedAt)}
                              </span>
                              <span className="issue-card__meta-item">
                                by {issue.createdBy.name}
                              </span>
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
                                Due {formatRelative(issue.dueDate)}
                              </span>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <div className="stack gap-4">
                <section className="card">
                  <div className="card__body">
                    <div className="panel-title">By status</div>
                    {(Object.keys(stats.byStatus) as IssueStatus[]).map((status) => (
                      <DistributionRow
                        key={status}
                        label={STATUS_LABELS[status] ?? status}
                        count={stats.byStatus[status]}
                        total={stats.total}
                        fillClass={`dist-row__fill--${status}`}
                      />
                    ))}
                  </div>
                </section>

                <section className="card">
                  <div className="card__body">
                    <div className="panel-title">By priority</div>
                    {(Object.keys(stats.byPriority) as IssuePriority[]).map((priority) => (
                      <DistributionRow
                        key={priority}
                        label={PRIORITY_LABELS[priority] ?? priority}
                        count={stats.byPriority[priority]}
                        total={stats.total}
                        fillClass={`dist-row__fill--${priority}`}
                      />
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}

function StatCard({
  kind,
  label,
  value,
  note,
}: {
  kind: 'total' | 'open' | 'progress' | 'overdue';
  label: string;
  value: number;
  note: string;
}) {
  return (
    <div className="card stat-card">
      <div className="stat-card__label">
        <span className={`stat-card__icon stat-card__icon--${kind}`} aria-hidden="true">
          <StatIcon kind={kind} />
        </span>
        {label}
      </div>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__note">{note}</div>
    </div>
  );
}

function StatIcon({ kind }: { kind: 'total' | 'open' | 'progress' | 'overdue' }) {
  const props = { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 } as const;
  switch (kind) {
    case 'total':
      return (
        <svg {...props}>
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M5 6h6M5 9h4" strokeLinecap="round" />
        </svg>
      );
    case 'open':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 5.5v3" strokeLinecap="round" />
        </svg>
      );
    case 'progress':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="5.5" strokeDasharray="20 12" />
        </svg>
      );
    case 'overdue':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 5v3.2l2 1.3" strokeLinecap="round" />
        </svg>
      );
  }
}

function DistributionRow({
  label,
  count,
  total,
  fillClass,
}: {
  label: string;
  count: number;
  total: number;
  fillClass: string;
}) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="dist-row">
      <span className="dist-row__label">{label}</span>
      <div className="dist-row__bar">
        <div className={`dist-row__fill ${fillClass}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="dist-row__count">{count}</span>
    </div>
  );
}
