import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { registerUser, uniqueUser } from './helpers';

const app = createApp();

/**
 * Regression tests for the CORS policy. The bug being guarded against:
 * proxied same-origin traffic (Vite dev proxy / sandbox preview proxies such
 * as https://5173-xxxx.e2b.app) carries a browser Origin header that is not
 * in any static allow-list; the API must NOT reject these requests.
 */
describe('CORS policy', () => {
  it('accepts a preview-proxy origin and reflects it (development/test)', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .set('Origin', 'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app')
      .send(uniqueUser())
      .expect(201);

    // The origin is reflected with credentials support.
    expect(response.headers['access-control-allow-origin']).toBe(
      'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app',
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('accepts an arbitrary origin in development/test (no 403)', async () => {
    await request(app)
      .post('/api/auth/register')
      .set('Origin', 'https://sbx-2jimh6vacmb3fclu.arena.site')
      .send(uniqueUser())
      .expect(201);
  });

  it('allows requests without an Origin header (curl, server-to-server)', async () => {
    await request(app).post('/api/auth/register').send(uniqueUser()).expect(201);
  });

  it('sends CORS headers for preflight OPTIONS from any origin in development/test', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app',
    );
  });

  it('still enforces auth on endpoints regardless of origin', async () => {
    await request(app)
      .get('/api/issues')
      .set('Origin', 'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app')
      .expect(401);
  });

  it('keeps the auth rate limiter active shape (sanity)', async () => {
    const { token } = await registerUser(app);
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .set('Origin', 'https://5173-in88wqmkv9yov9cqdjqm5.e2b.app')
      .expect(200);
    expect(response.body.data.user.email).toBeTruthy();
  });
});
