import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Select, TextArea, TextInput } from '../components/ui/FormFields';
import { LoadingBlock } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { issuesApi, usersApi } from '../services/api';
import { ApiError, ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES, type UserSummary } from '../types';
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
} from '../utils/format';
import { validateIssueForm, type FieldErrors } from '../utils/validation';

/** Create or edit an issue (same form; behaviour depends on the route). */
export function IssueFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string>('open');
  const [priority, setPriority] = useState<string>('medium');
  const [type, setType] = useState<string>('task');
  const [dueDate, setDueDate] = useState('');
  const [assignee, setAssignee] = useState('');
  const [labels, setLabels] = useState<string[]>([]);
  const [labelDraft, setLabelDraft] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Load users (assignee picker) and, in edit mode, the issue itself.
  useEffect(() => {
    const controller = new AbortController();

    usersApi
      .list()
      .then(setUsers)
      .catch(() => {
        // Assignee picker degrades to "Unassigned" only.
      });

    if (isEdit && id) {
      issuesApi
        .get(id, controller.signal)
        .then((issue) => {
          setTitle(issue.title);
          setDescription(issue.description);
          setStatus(issue.status);
          setPriority(issue.priority);
          setType(issue.type);
          setDueDate(issue.dueDate ? issue.dueDate.slice(0, 10) : '');
          setAssignee(issue.assignee?._id ?? '');
          setLabels(issue.labels);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setLoadError(err instanceof Error ? err.message : 'Failed to load issue');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => controller.abort();
  }, [id, isEdit]);

  const addLabel = () => {
    const value = labelDraft.trim().toLowerCase();
    if (!value) return;
    if (labels.includes(value)) {
      setLabelDraft('');
      return;
    }
    if (labels.length >= 10) {
      setErrors((current) => ({ ...current, labels: 'An issue can have at most 10 labels' }));
      return;
    }
    setLabels((current) => [...current, value]);
    setLabelDraft('');
    setErrors((current) => ({ ...current, labels: undefined as unknown as string }));
  };

  const removeLabel = (label: string) => {
    setLabels((current) => current.filter((item) => item !== label));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const validation = validateIssueForm({ title, description, dueDate, labels });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const payload = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      type,
      dueDate: dueDate ? new Date(`${dueDate}T23:59:59`).toISOString() : null,
      labels,
      assignee: assignee || null,
    };

    setSubmitting(true);
    try {
      if (isEdit && id) {
        const updated = await issuesApi.update(id, payload);
        pushToast('success', 'Issue updated.');
        navigate(`/issues/${updated._id}`);
      } else {
        const created = await issuesApi.create(payload);
        pushToast('success', 'Issue created.');
        navigate(`/issues/${created._id}`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (Array.isArray(error.details)) {
          const fieldErrors: FieldErrors = {};
          for (const detail of error.details) {
            if (typeof detail === 'object' && 'field' in detail && detail.field.startsWith('body.')) {
              fieldErrors[detail.field.replace('body.', '')] = detail.message;
            }
          }
          setErrors((current) => ({ ...current, ...fieldErrors }));
        }
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading issue" />;

  if (loadError) {
    return (
      <>
        <PageHeader title={isEdit ? 'Edit issue' : 'New issue'} />
        <main className="content">
          <div className="banner banner--error" role="alert">
            {loadError}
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

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit issue' : 'Create a new issue'}
        subtitle={
          isEdit
            ? 'Update the details of this issue.'
            : 'Capture a bug, feature, task or chore for your team.'
        }
      />

      <main className="content">
        <section className="card">
          <div className="card__body">
            {formError && (
              <div className="banner banner--error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <TextInput
                  className="field--full"
                  label="Title"
                  name="title"
                  placeholder="Short, specific summary of the issue"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  error={errors.title}
                  hint={`${title.length}/150 characters`}
                  required
                />

                <TextArea
                  className="field--full"
                  label="Description"
                  name="description"
                  placeholder="Steps to reproduce, expected vs. actual behaviour, context…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  error={errors.description}
                  hint="Optional. Up to 5000 characters."
                />

                <Select
                  label="Type"
                  name="type"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  options={ISSUE_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] ?? value }))}
                />

                <Select
                  label="Priority"
                  name="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  options={ISSUE_PRIORITIES.map((value) => ({
                    value,
                    label: PRIORITY_LABELS[value] ?? value,
                  }))}
                />

                {isEdit && (
                  <Select
                    label="Status"
                    name="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    options={ISSUE_STATUSES.map((value) => ({
                      value,
                      label: STATUS_LABELS[value] ?? value,
                    }))}
                  />
                )}

                <Select
                  label="Assignee"
                  name="assignee"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  options={[
                    { value: '', label: 'Unassigned' },
                    ...users.map((user) => ({ value: user._id, label: `${user.name} (${user.email})` })),
                  ]}
                />

                <TextInput
                  label="Due date"
                  name="dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  error={errors.dueDate}
                  hint="Optional."
                />

                <div className="field">
                  <label className="field__label" htmlFor="label-input">
                    Labels
                  </label>
                  <div className="label-input-row">
                    <input
                      id="label-input"
                      className="input"
                      placeholder="e.g. frontend"
                      value={labelDraft}
                      maxLength={30}
                      onChange={(e) => setLabelDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addLabel();
                        }
                      }}
                    />
                    <Button variant="secondary" onClick={addLabel}>
                      Add
                    </Button>
                  </div>
                  {errors.labels && (
                    <span className="field__error" role="alert">
                      {errors.labels}
                    </span>
                  )}
                  {labels.length > 0 && (
                    <div className="label-chips">
                      {labels.map((label) => (
                        <span key={label} className="label-chip">
                          {label}
                          <button
                            type="button"
                            className="label-chip__remove"
                            aria-label={`Remove label ${label}`}
                            onClick={() => removeLabel(label)}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="field__hint">Press Enter or click Add. Up to 10 labels.</span>
                </div>
              </div>

              <div className="form-actions">
                <Button variant="secondary" onClick={() => navigate(-1)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={submitting}>
                  {isEdit ? 'Save changes' : 'Create issue'}
                </Button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </>
  );
}
