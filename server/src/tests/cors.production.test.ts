import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Express } from 'express';

/**
 * Production CORS policy — security regression tests.
 *
 * In production the allow-list (CORS_ORIGIN) must be the ONLY way a browser
 * origin receives CORS headers, and CORS must never substitute for backend
 * authentication/authorization:
 *
 *  - listed origin   -> exact allow-list headers
 *  - non-listed      -> NO CORS headers, but never a CORS-induced 403
 *  - no Origin       -> allowed (curl / server-to-server)
 *  - auth            -> enforced regardless of which origin is presented
 *
 * The app is imported fresh with NODE_ENV=production and a fixed CORS_ORIGIN
 * so the real production code path is exercised.
 */

const TRUSTED = 'https://app.example.com';
const HOSTILE = 'https://evil.example.net';

let app: Express;

beforeAll(async () => {
  vi.resetModules();
  process.env.NODE_ENV = 'production';
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/issuedeck-cors-prod-test';
  process.env.JWT_SECRET = 'production-cors-test-secret-0123456789abcdef';
  process.env.CORS_ORIGIN = TRUSTED;
  const mod = await import('../app');
  app = mod.createApp();
});

describe('CORS policy (production, strict allow-list)', () => {
  it('grants CORS headers to an explicitly listed origin only', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', TRUSTED)
      .set('Access-Control-Request-Method', 'POST')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(TRUSTED);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('withholds ALL CORS headers from a non-listed origin (no leak)', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', HOSTILE)
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    expect(response.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('never turns an unknown origin into a CORS 403 — request is processed', async () => {
    // A non-listed origin is denied browser access via missing headers, not
    // via an error status; the endpoint itself behaves normally.
    const response = await request(app).get('/api/health').set('Origin', HOSTILE);
    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows requests without an Origin header (server-to-server)', async () => {
    await request(app).get('/api/health').expect(200);
  });

  it('enforces authentication regardless of origin — even for listed origins', async () => {
    await request(app).get('/api/issues').set('Origin', TRUSTED).expect(401);
  });

  it('a non-listed origin gets no CORS headers AND no auth bypass', async () => {
    const response = await request(app).get('/api/issues').set('Origin', HOSTILE);
    expect(response.status).toBe(401);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
    // The error envelope is intact; CORS is not what is enforcing auth.
    expect(response.body?.status).toBe('error');
    expect(response.body?.error?.code).toBe('UNAUTHORIZED');
  });
});
