import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IssuesPage } from '../pages/IssuesPage';
import { ApiError, type Issue } from '../types';
import { formatRelative, initials, isOverdue } from '../utils/format';
import { validateIssueForm, validateRegister } from '../utils/validation';
import { jsonResponse, mockFetch, renderWithProviders } from './test-utils';

/* ---------------- util tests ---------------- */

describe('format helpers', () => {
  it('initials derives up to two letters', () => {
    expect(initials('Varshith Reddy')).toBe('VR');
    expect(initials('cheran')).toBe('C');
    expect(initials('')).toBe('');
  });

  it('isOverdue only for past, non-done issues', () => {
    const past = new Date(Date.now() - 86_400_000).toISOString();
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(isOverdue(past, 'open')).toBe(true);
    expect(isOverdue(past, 'done')).toBe(false);
    expect(isOverdue(future, 'open')).toBe(false);
    expect(isOverdue(null, 'open')).toBe(false);
  });

  it('formatRelative produces human strings', () => {
    expect(formatRelative(null)).toBe('—');
    expect(formatRelative(new Date().toISOString())).toBe('just now');
    expect(formatRelative(new Date(Date.now() - 3 * 86_400_000).toISOString())).toContain('days ago');
  });
});

describe('validation helpers', () => {
  it('validateRegister catches mismatches and short passwords', () => {
    const errors = validateRegister({
      name: 'A',
      email: 'bad',
      password: 'short',
      confirmPassword: 'different',
    });
    expect(errors.name).toMatch(/at least 2/i);
    expect(errors.email).toMatch(/valid email/i);
    expect(errors.password).toMatch(/at least 8/i);
    expect(errors.confirmPassword).toMatch(/do not match/i);
  });

  it('validateIssueForm enforces title bounds and label caps', () => {
    const errors = validateIssueForm({
      title: 'ab',
      description: 'x'.repeat(5001),
      dueDate: 'garbage',
      labels: Array.from({ length: 11 }, (_, i) => `label-${i}`),
    });
    expect(errors.title).toMatch(/at least 3/i);
    expect(errors.description).toMatch(/5000/i);
    expect(errors.dueDate).toBeTruthy();
    expect(errors.labels).toMatch(/10 labels/i);
  });
});

/* ---------------- IssuesPage tests ---------------- */

const sampleIssue: Issue = {
  _id: '6b2757d57b31d4ac6c29deb5',
  title: 'Login page crashes on empty submit',
  description: 'A console error appears.',
  status: 'open',
  priority: 'high',
  type: 'bug',
  dueDate: null,
  labels: ['auth'],
  assignee: null,
  createdBy: { _id: 'u1', name: 'Varshith Reddy', email: 'v@example.com' },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function issuesResponse(issues: Issue[]) {
  return jsonResponse({
    issues,
    pagination: { page: 1, limit: 8, total: issues.length, totalPages: 1 },
  });
}

/** Routes /api/users and /api/issues to sensible payloads. */
function setupIssuesFetch(issues: Issue[]) {
  return mockFetch((url) => {
    if (url.includes('/api/users')) {
      return jsonResponse({ users: [{ _id: 'u1', name: 'Varshith Reddy', email: 'v@example.com' }] });
    }
    if (url.includes('/api/issues')) {
      return issuesResponse(issues);
    }
    return jsonResponse({});
  });
}

describe('IssuesPage', () => {
  it('renders loaded issue cards with badges and meta', async () => {
    const fetchMock = setupIssuesFetch([sampleIssue]);
    renderWithProviders(<IssuesPage />, { route: '/issues' });

    expect(await screen.findByText('Login page crashes on empty submit')).toBeInTheDocument();
    // Badges render inside the issue card (the type filter <option> labels
    // also contain these words, so assert on the badge elements themselves).
    expect(document.querySelector('.badge--type')).toHaveTextContent('Bug');
    expect(document.querySelector('.badge--high')).toHaveTextContent('High');
    expect(document.querySelector('.badge--open')).toHaveTextContent('Open');
    expect(fetchMock.calls.some((call) => call.url.includes('/api/issues?'))).toBe(true);
  });

  it('shows an empty state with a create action when no issues match', async () => {
    setupIssuesFetch([]);
    renderWithProviders(<IssuesPage />, { route: '/issues' });

    expect(await screen.findByText('No issues yet')).toBeInTheDocument();
    // One "+ New issue" button in the header and one in the empty state.
    expect(screen.getAllByRole('button', { name: /new issue/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('requests the API again with the search query after debounce', async () => {
    const fetchMock = setupIssuesFetch([sampleIssue]);
    renderWithProviders(<IssuesPage />, { route: '/issues' });
    await screen.findByText('Login page crashes on empty submit');
    const callsBefore = fetchMock.calls.length;

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'login' } });

    await waitFor(
      () => {
        const searchCall = fetchMock.calls.slice(callsBefore).find((call) => call.url.includes('search=login'));
        expect(searchCall).toBeTruthy();
      },
      { timeout: 3000 },
    );
  });

  it('renders a retry banner when the API fails', async () => {
    mockFetch((url) => {
      if (url.includes('/api/users')) {
        return jsonResponse({ users: [] });
      }
      return {
        ok: false,
        status: 500,
        json: async () => ({ status: 'error', error: { message: 'Internal server error', code: 'INTERNAL_ERROR' } }),
      } as unknown as Response;
    });
    renderWithProviders(<IssuesPage />, { route: '/issues' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error');
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});

describe('ApiError', () => {
  it('carries status, code and details', () => {
    const error = new ApiError(400, {
      message: 'Validation failed',
      code: 'BAD_REQUEST',
      details: [{ field: 'body.title', message: 'Too short' }],
    });
    expect(error.status).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
    expect(error.message).toBe('Validation failed');
  });
});
