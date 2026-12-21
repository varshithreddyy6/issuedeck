import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { LabelBadge, PriorityBadge, StatusBadge, TypeBadge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { LoadingBlock } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { commentsApi, issuesApi } from '../services/api';
import { ApiError, type Comment, type Issue } from '../types';
import {
  formatDate,
  formatDateTime,
  formatRelative,
  isOverdue,
} from '../utils/format';
import { validateComment } from '../utils/validation';

export function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { pushToast } = useToast();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadIssue = useCallback(
    (signal?: AbortSignal) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      Promise.all([issuesApi.get(id, signal), commentsApi.list(id, signal)])
        .then(([loadedIssue, loadedComments]) => {
          setIssue(loadedIssue);
          setComments(loadedComments);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError(err instanceof Error ? err.message : 'Failed to load issue');
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadIssue(controller.signal);
    return () => controller.abort();
  }, [loadIssue]);

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await issuesApi.remove(id);
      pushToast('success', 'Issue deleted.');
      navigate('/issues');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to delete issue');
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading issue" />;

  if (error || !issue) {
    return (
      <>
        <PageHeader title="Issue" />
        <main className="content">
          <div className="banner banner--error" role="alert">
            {error ?? 'Issue not found.'}
          </div>
          <div style={{ marginTop: 'var(--space-4)' }}>
            <Button variant="secondary" onClick={() => navigate('/issues')}>
              ← Back to issues
            </Button>
          </div>
        </main>
      </>
    );
  }

  const isCreator = user?.id === issue.createdBy._id;
  const canEdit = isCreator || (user?.id === issue.assignee?._id);

  return (
    <>
      <PageHeader
        title="Issue details"
        subtitle={`#${issue._id.slice(-6).toUpperCase()} · updated ${formatRelative(issue.updatedAt)}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/issues')}>
              ← Back
            </Button>
            {canEdit && (
              <Button variant="primary" onClick={() => navigate(`/issues/${issue._id}/edit`)}>
                Edit issue
              </Button>
            )}
            {isCreator && (
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />

      <main className="content">
        <div className="issue-detail__header">
          <div>
            <h2 className="issue-detail__title">{issue.title}</h2>
            <div className="issue-detail__badges">
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              <TypeBadge type={issue.type} />
              {isOverdue(issue.dueDate, issue.status) && (
                <span className="badge badge--urgent">Overdue</span>
              )}
            </div>
          </div>
        </div>

        <div className="issue-detail__grid">
          <div className="stack gap-4">
            <section className="card">
              <div className="card__body">
                <h3 style={{ marginBottom: 'var(--space-3)' }}>Description</h3>
                <div className="issue-detail__description">
                  {issue.description || <span className="muted">No description provided.</span>}
                </div>

                {issue.labels.length > 0 && (
                  <>
                    <hr style={{ margin: 'var(--space-5) 0' }} />
                    <h3 style={{ marginBottom: 'var(--space-3)' }}>Labels</h3>
                    <div className="label-chips">
                      {issue.labels.map((label) => (
                        <LabelBadge key={label} label={label} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </section>

            <CommentSection
              comments={comments}
              issueId={issue._id}
              currentUserId={user?.id ?? null}
              onAdded={(comment) => setComments((current) => [...current, comment])}
              onUpdated={(comment) =>
                setComments((current) =>
                  current.map((item) => (item._id === comment._id ? comment : item)),
                )
              }
              onRemoved={(commentId) =>
                setComments((current) => current.filter((item) => item._id !== commentId))
              }
            />
          </div>

          <aside className="card">
            <div className="card__body">
              <div className="meta-list">
                <MetaRow label="Reporter">
                  <Avatar name={issue.createdBy.name} size="sm" />
                  {issue.createdBy.name}
                </MetaRow>
                <MetaRow label="Assignee">
                  {issue.assignee ? (
                    <>
                      <Avatar name={issue.assignee.name} size="sm" />
                      {issue.assignee.name}
                    </>
                  ) : (
                    <span className="muted">Unassigned</span>
                  )}
                </MetaRow>
                <MetaRow label="Status">
                  <StatusBadge status={issue.status} />
                </MetaRow>
                <MetaRow label="Priority">
                  <PriorityBadge priority={issue.priority} />
                </MetaRow>
                <MetaRow label="Due date">
                  {issue.dueDate ? (
                    <span className={isOverdue(issue.dueDate, issue.status) ? 'issue-card__due--overdue' : ''}>
                      {formatDate(issue.dueDate)}
                    </span>
                  ) : (
                    <span className="muted">No due date</span>
                  )}
                </MetaRow>
                <MetaRow label="Created">
                  <span title={formatDateTime(issue.createdAt)}>{formatRelative(issue.createdAt)}</span>
                </MetaRow>
                <MetaRow label="Last updated">
                  <span title={formatDateTime(issue.updatedAt)}>{formatRelative(issue.updatedAt)}</span>
                </MetaRow>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this issue?"
        message={`"${issue.title}" and all of its comments will be permanently removed. This action cannot be undone.`}
        confirmLabel="Delete issue"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="meta-list__row">
      <span className="meta-list__label">{label}</span>
      <span className="meta-list__value">{children}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Comments                                                            */
/* ------------------------------------------------------------------ */

interface CommentSectionProps {
  comments: Comment[];
  issueId: string;
  currentUserId: string | null;
  onAdded: (comment: Comment) => void;
  onUpdated: (comment: Comment) => void;
  onRemoved: (commentId: string) => void;
}

function CommentSection({
  comments,
  issueId,
  currentUserId,
  onAdded,
  onUpdated,
  onRemoved,
}: CommentSectionProps) {
  const { pushToast } = useToast();
  const [body, setBody] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationError = validateComment(body);
    setFieldError(validationError);
    if (validationError) return;

    setSubmitting(true);
    try {
      const comment = await commentsApi.create(issueId, body.trim());
      onAdded(comment);
      setBody('');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (commentId: string) => {
    const validationError = validateComment(editBody);
    if (validationError) {
      pushToast('error', validationError);
      return;
    }
    try {
      const updated = await commentsApi.update(commentId, editBody.trim());
      onUpdated(updated);
      setEditingId(null);
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to update comment');
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await commentsApi.remove(commentId);
      onRemoved(commentId);
      pushToast('success', 'Comment deleted.');
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Failed to delete comment');
    }
  };

  return (
    <section className="card">
      <div className="card__body">
        <h3 style={{ marginBottom: 'var(--space-2)' }}>
          Comments <span className="muted">({comments.length})</span>
        </h3>

        {comments.length === 0 && (
          <p className="muted" style={{ padding: 'var(--space-2) 0' }}>
            No comments yet. Be the first to share context or an update.
          </p>
        )}

        {comments.map((comment) => {
          const isAuthor = currentUserId === comment.author._id;
          return (
            <div key={comment._id} className="comment">
              <Avatar name={comment.author.name} size="sm" />
              <div className="comment__body">
                <div className="comment__head">
                  <span className="comment__author">{comment.author.name}</span>
                  <span className="comment__time" title={formatDateTime(comment.createdAt)}>
                    {formatRelative(comment.createdAt)}
                  </span>
                </div>

                {editingId === comment._id ? (
                  <div>
                    <textarea
                      className="textarea"
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      aria-label="Edit comment"
                      style={{ minHeight: '80px' }}
                    />
                    <div className="comment-form__actions">
                      <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => handleUpdate(comment._id)}>
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="comment__text">{comment.body}</p>
                    {isAuthor && (
                      <div className="comment__actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingId(comment._id);
                            setEditBody(comment.body);
                          }}
                        >
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(comment._id)}>
                          Delete
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}

        <form className="comment-form" onSubmit={handleSubmit}>
          <div className="flex-1">
            <label className="visually-hidden" htmlFor="new-comment">
              Add a comment
            </label>
            <textarea
              id="new-comment"
              className={`textarea ${fieldError ? 'textarea--invalid' : ''}`.trim()}
              placeholder="Add a comment…"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (fieldError) setFieldError(undefined);
              }}
              style={{ minHeight: '80px' }}
            />
            {fieldError && (
              <span className="field__error" role="alert">
                {fieldError}
              </span>
            )}
            <div className="comment-form__actions">
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Post comment
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
