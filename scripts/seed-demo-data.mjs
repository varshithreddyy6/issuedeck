/**
 * Seeds realistic demo data through the public IssueDeck API.
 * Usage: node scripts/seed-demo-data.mjs [apiBaseUrl]
 * The script registers two demo users (if needed) and creates a set of
 * issues with comments, so the UI has meaningful content on first run.
 */
import { setTimeout as delay } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://localhost:5000';

async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = res.status === 204 ? {} : await res.json();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(json)}`);
  return json.data;
}

async function ensureUser(name, email, password) {
  try {
    const { token, user } = await api('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    console.log(`login ok: ${user.name}`);
    return { token, user };
  } catch {
    const { token, user } = await api('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    console.log(`registered: ${user.name}`);
    return { token, user };
  }
}

const day = 24 * 60 * 60 * 1000;
const iso = (offsetDays) => new Date(Date.now() + offsetDays * day).toISOString();

const issues = [
  {
    title: 'Login page crashes on empty submit',
    description:
      'Steps to reproduce:\n1. Open /login\n2. Leave all fields empty\n3. Click "Sign in"\n\nExpected: inline validation errors.\nActual: uncaught TypeError in the console and the form freezes.',
    type: 'bug',
    priority: 'urgent',
    status: 'in_progress',
    dueDate: iso(2),
    labels: ['auth', 'frontend'],
  },
  {
    title: 'Add keyboard shortcuts for the issue list',
    description:
      'Power users want j/k navigation between issues and "c" to create a new one. Add a small shortcut layer that is discoverable via a "?" help popover.',
    type: 'feature',
    priority: 'medium',
    status: 'open',
    dueDate: iso(12),
    labels: ['ux', 'productivity'],
  },
  {
    title: 'Set up nightly database backups',
    description:
      'Configure automated MongoDB backups with 14-day retention and verify the restore procedure end to end. Document the runbook in the ops folder.',
    type: 'chore',
    priority: 'high',
    status: 'open',
    dueDate: iso(-1),
    labels: ['infra', 'database'],
  },
  {
    title: 'Search results lose the active filter',
    description:
      'When a status filter is active and a search term is entered, the status filter silently resets after the debounce fires. Filters should compose predictably.',
    type: 'bug',
    priority: 'high',
    status: 'in_review',
    dueDate: iso(4),
    labels: ['frontend', 'search'],
  },
  {
    title: 'Onboarding checklist for new team members',
    description:
      'Add a lightweight checklist widget on the dashboard covering: create an issue, comment on an issue, update a status. Dismissible, per user.',
    type: 'feature',
    priority: 'low',
    status: 'open',
    dueDate: null,
    labels: ['ux', 'onboarding'],
  },
  {
    title: 'Upgrade Node.js runtime to 20 LTS',
    description:
      'Move the API and tooling to Node 20 LTS. Verify the CI pipeline, tsx toolchain and Docker images all work on the new version.',
    type: 'chore',
    priority: 'medium',
    status: 'done',
    dueDate: iso(-6),
    labels: ['infra'],
  },
  {
    title: 'Rate-limit the comment endpoint',
    description:
      'The comment creation endpoint is currently only covered by the global limiter. Add a stricter per-user limit to prevent spam.',
    type: 'task',
    priority: 'medium',
    status: 'done',
    dueDate: iso(-3),
    labels: ['security', 'api'],
  },
  {
    title: 'Mobile sidebar overlaps the content area',
    description:
      'On screens below 860px the slide-in drawer stays mounted over the content after navigating. Reproduced on iOS Safari and Chrome Android.',
    type: 'bug',
    priority: 'high',
    status: 'open',
    dueDate: iso(6),
    labels: ['frontend', 'mobile'],
  },
];

const commentBodies = [
  'I can reproduce this consistently on Chrome 141 and Firefox 133.',
  'Picked this up — working on a fix in `fix/login-validation`.',
  'Added a failing test for this case first, then the fix.',
  'Deployed to staging, please re-test.',
  'Nice catch. Let’s also cover the empty-state variant in the same pass.',
];

async function main() {
  console.log(`Seeding demo data against ${BASE}`);
  const alice = await ensureUser(
    'Varshith Reddy',
    'varshith.demo@example.com',
    'SecurePass123',
  );
  const bob = await ensureUser('Arushi Sharma', 'arushi@example.com', 'TestPass123');

  const existing = await api('/issues?limit=50', { token: alice.token });
  if (existing.pagination.total >= issues.length) {
    console.log(`Already seeded (${existing.pagination.total} issues). Nothing to do.`);
    return;
  }

  const created = [];
  for (const [index, issue] of issues.entries()) {
    const token = index % 3 === 0 ? bob.token : alice.token;
    const doc = await api('/issues', {
      method: 'POST',
      token,
      body: {
        ...issue,
        assignee: index % 2 === 0 ? bob.user.id : alice.user.id,
      },
    });
    created.push(doc.issue);
    console.log(`created issue: ${doc.issue.title}`);
    await delay(30);
  }

  // Add a couple of comments to the first few issues.
  for (const [index, issue] of created.slice(0, 4).entries()) {
    await api(`/issues/${issue._id}/comments`, {
      method: 'POST',
      token: alice.token,
      body: { body: commentBodies[index % commentBodies.length] },
    });
    await api(`/issues/${issue._id}/comments`, {
      method: 'POST',
      token: bob.token,
      body: { body: commentBodies[(index + 2) % commentBodies.length] },
    });
    console.log(`commented on: ${issue.title}`);
    await delay(30);
  }

  console.log('SEED_OK');
}

main().catch((error) => {
  console.error('SEED_FAILED:', error.message);
  process.exit(1);
});
