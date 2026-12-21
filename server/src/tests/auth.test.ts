import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { authHeader, registerUser, uniqueUser } from './helpers';

const app = createApp();

describe('POST /api/auth/register', () => {
  it('registers a new user and returns a JWT + profile', async () => {
    const user = uniqueUser({ name: 'Varshith Reddy' });
    const response = await request(app).post('/api/auth/register').send(user).expect(201);

    expect(response.body.status).toBe('success');
    expect(response.body.data.user).toMatchObject({
      name: 'Varshith Reddy',
      email: user.email,
    });
    expect(response.body.data.user.id).toMatch(/^[0-9a-f]{24}$/);
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it('never returns the password in the response', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(uniqueUser())
      .expect(201);

    expect(response.body.data.user.password).toBeUndefined();
  });

  it('rejects duplicate emails with 409', async () => {
    const user = uniqueUser();
    await request(app).post('/api/auth/register').send(user).expect(201);
    const response = await request(app).post('/api/auth/register').send(user).expect(409);

    expect(response.body.status).toBe('error');
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('rejects invalid payloads with field-level details', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' })
      .expect(400);

    expect(response.body.error.code).toBe('BAD_REQUEST');
    const details = response.body.error.details as Array<{ field: string }>;
    const fields = details.map((detail) => detail.field);
    expect(fields).toContain('body.name');
    expect(fields).toContain('body.email');
    expect(fields).toContain('body.password');
  });

  it('rejects an empty body with 400', async () => {
    await request(app).post('/api/auth/register').send({}).expect(400);
  });
});

describe('POST /api/auth/login', () => {
  it('authenticates valid credentials', async () => {
    const { user } = await registerUser(app, { email: 'login-test@example.com' });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password })
      .expect(200);

    expect(response.body.data.user.email).toBe(user.email);
    expect(response.body.data.token).toEqual(expect.any(String));
  });

  it('rejects an unknown email with 401 and a generic message', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'Password123' })
      .expect(401);

    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects a wrong password with the same generic message', async () => {
    const { user } = await registerUser(app);

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'WrongPass999' })
      .expect(401);

    expect(response.body.error.message).toBe('Invalid email or password');
  });

  it('rejects a malformed body with 400', async () => {
    await request(app).post('/api/auth/login').send({ email: 'x' }).expect(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the profile for a valid token', async () => {
    const { token, user } = await registerUser(app, { name: 'Profile Check' });

    const response = await request(app).get('/api/auth/me').set(authHeader(token)).expect(200);

    expect(response.body.data.user).toMatchObject({
      name: 'Profile Check',
      email: user.email,
    });
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('rejects a missing token with 401', async () => {
    const response = await request(app).get('/api/auth/me').expect(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a garbage token with 401', async () => {
    await request(app).get('/api/auth/me').set(authHeader('not.a.jwt')).expect(401);
  });

  it('rejects a validly-signed token for a deleted user with 401', async () => {
    const { token, id } = await registerUser(app);
    // Simulate the user being removed while the token is still valid.
    const { User } = await import('../models/user.model');
    await User.deleteOne({ _id: id });

    const response = await request(app).get('/api/auth/me').set(authHeader(token)).expect(401);
    expect(response.body.error.message).toMatch(/no longer exists/i);
  });
});
