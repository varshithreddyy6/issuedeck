import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { authHeader, createIssue, registerUser } from './helpers';

const app = createApp();

describe('GET /api/stats/dashboard', () => {
  it('aggregates totals, breakdowns and recent issues', async () => {
    const { token } = await registerUser(app);

    await createIssue(app, token, { title: 'Stats open issue', status: 'open', priority: 'high' });
    await createIssue(app, token, { title: 'Stats done issue', status: 'done', priority: 'low' });
    await createIssue(app, token, {
      title: 'Stats overdue issue',
      status: 'in_progress',
      dueDate: '2020-01-01T00:00:00.000Z',
    });

    const response = await request(app)
      .get('/api/stats/dashboard')
      .set(authHeader(token))
      .expect(200);

    const { stats } = response.body.data;
    expect(stats.total).toBe(3);
    expect(stats.byStatus).toMatchObject({ open: 1, done: 1, in_progress: 1, in_review: 0 });
    expect(stats.byPriority).toMatchObject({ high: 1, low: 1 });
    expect(stats.overdue).toBe(1); // only the 2020 due date that is not done
    expect(stats.myOpenIssues).toBe(2); // open + in_progress created by this user
    expect(stats.recentIssues).toHaveLength(3);
  });

  it('counts issues due within the next seven days as dueSoon', async () => {
    const { token } = await registerUser(app);
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    await createIssue(app, token, { title: 'Due soon issue', dueDate: soon });
    await createIssue(app, token, { title: 'Far future issue', dueDate: '2030-06-01T00:00:00.000Z' });

    const response = await request(app)
      .get('/api/stats/dashboard')
      .set(authHeader(token))
      .expect(200);

    expect(response.body.data.stats.dueSoon).toBe(1);
  });

  it('returns a coherent empty state for a fresh workspace', async () => {
    const { token } = await registerUser(app);
    const response = await request(app)
      .get('/api/stats/dashboard')
      .set(authHeader(token))
      .expect(200);

    const { stats } = response.body.data;
    expect(stats.total).toBe(0);
    expect(stats.overdue).toBe(0);
    expect(stats.recentIssues).toHaveLength(0);
  });

  it('requires authentication', async () => {
    await request(app).get('/api/stats/dashboard').expect(401);
  });
});

describe('GET /api/users', () => {
  it('lists workspace members without passwords', async () => {
    await registerUser(app, { name: 'Member One', email: 'member-one@example.com' });
    const { token } = await registerUser(app, { name: 'Member Two', email: 'member-two@example.com' });

    const response = await request(app).get('/api/users').set(authHeader(token)).expect(200);

    const users = response.body.data.users as Array<Record<string, unknown>>;
    expect(users.length).toBeGreaterThanOrEqual(2);
    expect(users[0].password).toBeUndefined();
    expect(users.map((user) => user.name)).toContain('Member One');
  });

  it('requires authentication', async () => {
    await request(app).get('/api/users').expect(401);
  });
});

describe('GET /api/health', () => {
  it('reports service health and database connectivity', async () => {
    const response = await request(app).get('/api/health').expect(200);

    expect(response.body.data).toMatchObject({
      service: 'issuedeck-api',
      database: { connected: true },
    });
    expect(response.body.data.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });
});

describe('Unknown routes and error envelope', () => {
  it('returns a 404 envelope for unknown API routes', async () => {
    const response = await request(app).get('/api/does-not-exist').expect(404);
    expect(response.body).toMatchObject({
      status: 'error',
      error: { code: 'NOT_FOUND' },
    });
  });

  it('returns 400 for malformed JSON bodies', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ')
      .expect(400);

    expect(response.body.error.message).toMatch(/malformed json/i);
  });
});
