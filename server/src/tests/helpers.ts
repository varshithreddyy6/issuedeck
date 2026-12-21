import request from 'supertest';
import type { Express } from 'express';

/** Reusable helpers for API tests. */

export interface TestUser {
  name: string;
  email: string;
  password: string;
}

export function uniqueUser(overrides: Partial<TestUser> = {}): TestUser {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return {
    name: 'Test User',
    email: `user-${suffix}@example.com`,
    password: 'Password123',
    ...overrides,
  };
}

export async function registerUser(
  app: Express,
  overrides: Partial<TestUser> = {},
): Promise<{ user: TestUser; token: string; id: string }> {
  const user = uniqueUser(overrides);
  const response = await request(app)
    .post('/api/auth/register')
    .send(user)
    .expect(201);

  return {
    user,
    token: response.body.data.token,
    id: response.body.data.user.id,
  };
}

export function authHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

export async function createIssue(
  app: Express,
  token: string,
  overrides: Record<string, unknown> = {},
): Promise<Record<string, any>> {
  const response = await request(app)
    .post('/api/issues')
    .set(authHeader(token))
    .send({
      title: 'Sample issue title',
      description: 'Sample description',
      type: 'task',
      priority: 'medium',
      ...overrides,
    })
    .expect(201);

  return response.body.data.issue;
}
