import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { authHeader, createIssue, registerUser } from './helpers';

const app = createApp();

describe('POST /api/issues', () => {
  it('creates an issue with defaults and populates the creator', async () => {
    const { token, user } = await registerUser(app, { name: 'Creator Person' });

    const response = await request(app)
      .post('/api/issues')
      .set(authHeader(token))
      .send({ title: 'First issue here' })
      .expect(201);

    const issue = response.body.data.issue;
    expect(issue).toMatchObject({
      title: 'First issue here',
      status: 'open',
      priority: 'medium',
      type: 'task',
      assignee: null,
    });
    expect(issue.createdBy.name).toBe('Creator Person');
    expect(issue.createdBy.email).toBe(user.email);
  });

  it('creates a fully-specified issue', async () => {
    const { token } = await registerUser(app);
    const dueDate = '2027-01-15T00:00:00.000Z';

    const issue = await createIssue(app, token, {
      title: 'Fully specified issue',
      description: 'A longer description with details.',
      type: 'bug',
      priority: 'urgent',
      status: 'in_progress',
      dueDate,
      labels: ['api', 'security'],
    });

    expect(issue).toMatchObject({
      type: 'bug',
      priority: 'urgent',
      status: 'in_progress',
    });
    expect(issue.labels).toEqual(['api', 'security']);
    expect(new Date(issue.dueDate).toISOString()).toBe(dueDate);
  });

  it('rejects an unknown assignee id with 400', async () => {
    const { token } = await registerUser(app);
    const response = await request(app)
      .post('/api/issues')
      .set(authHeader(token))
      .send({ title: 'Assignee check issue', assignee: '6b0000000000000000000000' })
      .expect(400);

    expect(response.body.error.message).toMatch(/assignee/i);
  });

  it('validates required fields and enum values', async () => {
    const { token } = await registerUser(app);
    const response = await request(app)
      .post('/api/issues')
      .set(authHeader(token))
      .send({ title: 'x', priority: 'critical', type: 'epic', status: 'closed' })
      .expect(400);

    const fields = (response.body.error.details as Array<{ field: string }>).map((d) => d.field);
    expect(fields).toContain('body.title');
    expect(fields).toContain('body.priority');
    expect(fields).toContain('body.type');
  });

  it('rejects an invalid dueDate', async () => {
    const { token } = await registerUser(app);
    await request(app)
      .post('/api/issues')
      .set(authHeader(token))
      .send({ title: 'Bad due date issue', dueDate: 'not-a-date' })
      .expect(400);
  });

  it('rejects unauthenticated creation with 401', async () => {
    await request(app).post('/api/issues').send({ title: 'No auth issue' }).expect(401);
  });
});

describe('GET /api/issues', () => {
  it('lists issues with pagination metadata', async () => {
    const { token } = await registerUser(app);
    for (let i = 0; i < 3; i += 1) {
      await createIssue(app, token, { title: `Bulk issue number ${i}` });
    }

    const response = await request(app)
      .get('/api/issues')
      .set(authHeader(token))
      .expect(200);

    expect(response.body.data.issues).toHaveLength(3);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      limit: 10,
      total: 3,
      totalPages: 1,
    });
    expect(response.body.data.issues[0].createdBy.name).toBeTruthy();
  });

  it('paginates results', async () => {
    const { token } = await registerUser(app);
    for (let i = 0; i < 5; i += 1) {
      await createIssue(app, token, { title: `Paginated issue ${i}` });
    }

    const page2 = await request(app)
      .get('/api/issues?page=2&limit=2')
      .set(authHeader(token))
      .expect(200);

    expect(page2.body.data.issues).toHaveLength(2);
    expect(page2.body.data.pagination).toMatchObject({ page: 2, totalPages: 3, total: 5 });
  });

  it('filters by status, priority and type', async () => {
    const { token } = await registerUser(app);
    await createIssue(app, token, { title: 'Filter bug urgent', type: 'bug', priority: 'urgent', status: 'open' });
    await createIssue(app, token, { title: 'Filter feature low', type: 'feature', priority: 'low', status: 'done' });

    const response = await request(app)
      .get('/api/issues?status=open&type=bug&priority=urgent')
      .set(authHeader(token))
      .expect(200);

    expect(response.body.data.pagination.total).toBe(1);
    expect(response.body.data.issues[0].title).toBe('Filter bug urgent');
  });

  it('searches title and description case-insensitively', async () => {
    const { token } = await registerUser(app);
    await createIssue(app, token, {
      title: 'Payment webhook retries',
      description: 'Stripe callback times out under load',
    });
    await createIssue(app, token, { title: 'Unrelated chore' });

    const byTitle = await request(app)
      .get('/api/issues?search=webhook')
      .set(authHeader(token))
      .expect(200);
    expect(byTitle.body.data.pagination.total).toBe(1);

    const byDescription = await request(app)
      .get('/api/issues?search=stripe')
      .set(authHeader(token))
      .expect(200);
    expect(byDescription.body.data.pagination.total).toBe(1);
  });

  it('treats regex metacharacters in search as literals', async () => {
    const { token } = await registerUser(app);
    await createIssue(app, token, { title: 'Issue with (parens) in title' });
    await createIssue(app, token, { title: 'Plain issue' });

    // "(" is a regex metacharacter; a naive implementation would 500.
    const response = await request(app)
      .get('/api/issues?search=(parens)')
      .set(authHeader(token))
      .expect(200);

    expect(response.body.data.pagination.total).toBe(1);
  });

  it('sorts by priority rank (urgent first) with order=desc', async () => {
    const { token } = await registerUser(app);
    await createIssue(app, token, { title: 'Low priority one', priority: 'low' });
    await createIssue(app, token, { title: 'Urgent one here', priority: 'urgent' });
    await createIssue(app, token, { title: 'Medium priority one', priority: 'medium' });

    const response = await request(app)
      .get('/api/issues?sort=priority&order=desc')
      .set(authHeader(token))
      .expect(200);

    const titles = response.body.data.issues.map((issue: { title: string }) => issue.title);
    expect(titles[0]).toBe('Urgent one here');
    expect(titles[2]).toBe('Low priority one');
  });

  it('filters by createdBy=me', async () => {
    const alice = await registerUser(app, { name: 'Alice' });
    const bob = await registerUser(app, { name: 'Bob' });
    await createIssue(app, alice.token, { title: 'Alice issue one' });
    await createIssue(app, bob.token, { title: 'Bob issue one' });

    const response = await request(app)
      .get('/api/issues?createdBy=me')
      .set(authHeader(alice.token))
      .expect(200);

    expect(response.body.data.pagination.total).toBe(1);
    expect(response.body.data.issues[0].title).toBe('Alice issue one');
  });

  it('rejects invalid filter values with 400', async () => {
    const { token } = await registerUser(app);
    await request(app).get('/api/issues?status=bogus').set(authHeader(token)).expect(400);
    await request(app).get('/api/issues?page=0').set(authHeader(token)).expect(400);
    await request(app).get('/api/issues?sort=nonsense').set(authHeader(token)).expect(400);
  });

  it('requires authentication', async () => {
    await request(app).get('/api/issues').expect(401);
  });
});

describe('GET /api/issues/:id', () => {
  it('returns a single populated issue', async () => {
    const { token } = await registerUser(app, { name: 'Finder' });
    const created = await createIssue(app, token, { title: 'Findable issue' });

    const response = await request(app)
      .get(`/api/issues/${created._id}`)
      .set(authHeader(token))
      .expect(200);

    expect(response.body.data.issue.title).toBe('Findable issue');
    expect(response.body.data.issue.createdBy.name).toBe('Finder');
  });

  it('returns 404 for a well-formed but nonexistent id', async () => {
    const { token } = await registerUser(app);
    await request(app)
      .get('/api/issues/6b0000000000000000000000')
      .set(authHeader(token))
      .expect(404);
  });

  it('returns 400 for a malformed id', async () => {
    const { token } = await registerUser(app);
    const response = await request(app)
      .get('/api/issues/not-an-objectid')
      .set(authHeader(token))
      .expect(400);

    expect(response.body.error.message).toBe('Validation failed');
    const details = response.body.error.details as Array<{ field: string; message: string }>;
    expect(details[0]?.field).toBe('params.id');
    expect(details[0]?.message).toMatch(/valid id/i);
  });
});

describe('PATCH /api/issues/:id', () => {
  it('updates fields when called by the creator', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Updatable issue' });

    const response = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(authHeader(token))
      .send({ status: 'in_review', priority: 'high', title: 'Updated title here' })
      .expect(200);

    expect(response.body.data.issue).toMatchObject({
      status: 'in_review',
      priority: 'high',
      title: 'Updated title here',
    });
  });

  it('allows the assignee to update', async () => {
    const creator = await registerUser(app, { name: 'Creator' });
    const assignee = await registerUser(app, { name: 'Assignee' });
    const issue = await createIssue(app, creator.token, {
      title: 'Assignee can update',
      assignee: assignee.id,
    });

    await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(authHeader(assignee.token))
      .send({ status: 'done' })
      .expect(200);
  });

  it('forbids unrelated users from updating (403)', async () => {
    const creator = await registerUser(app);
    const stranger = await registerUser(app);
    const issue = await createIssue(app, creator.token, { title: 'Private to team' });

    const response = await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(authHeader(stranger.token))
      .send({ status: 'done' })
      .expect(403);

    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects an empty update body', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Nothing to change' });

    await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(authHeader(token))
      .send({})
      .expect(400);
  });

  it('rejects unknown fields (strict schema)', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Strict schema issue' });

    await request(app)
      .patch(`/api/issues/${issue._id}`)
      .set(authHeader(token))
      .send({ hackerField: 'nope' })
      .expect(400);
  });
});

describe('DELETE /api/issues/:id', () => {
  it('deletes an issue with its comments (creator only)', async () => {
    const creator = await registerUser(app);
    const issue = await createIssue(app, creator.token, { title: 'Deletable issue' });

    await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(creator.token))
      .send({ body: 'comment to be cascaded' })
      .expect(201);

    await request(app)
      .delete(`/api/issues/${issue._id}`)
      .set(authHeader(creator.token))
      .expect(204);

    await request(app).get(`/api/issues/${issue._id}`).set(authHeader(creator.token)).expect(404);

    const { Comment } = await import('../models/comment.model');
    expect(await Comment.countDocuments({ issue: issue._id })).toBe(0);
  });

  it('forbids deletion by non-creators, including the assignee', async () => {
    const creator = await registerUser(app);
    const assignee = await registerUser(app);
    const issue = await createIssue(app, creator.token, {
      title: 'Only creator deletes',
      assignee: assignee.id,
    });

    await request(app)
      .delete(`/api/issues/${issue._id}`)
      .set(authHeader(assignee.token))
      .expect(403);
  });
});
