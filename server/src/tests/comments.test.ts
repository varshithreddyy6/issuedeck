import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { authHeader, createIssue, registerUser } from './helpers';

const app = createApp();

describe('Issue comments', () => {
  it('creates and lists comments with authors populated', async () => {
    const alice = await registerUser(app, { name: 'Alice Commenter' });
    const issue = await createIssue(app, alice.token, { title: 'Issue with comments' });

    await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(alice.token))
      .send({ body: 'First comment here' })
      .expect(201);

    const response = await request(app)
      .get(`/api/issues/${issue._id}/comments`)
      .set(authHeader(alice.token))
      .expect(200);

    expect(response.body.data.comments).toHaveLength(1);
    expect(response.body.data.comments[0]).toMatchObject({ body: 'First comment here' });
    expect(response.body.data.comments[0].author.name).toBe('Alice Commenter');
  });

  it('lists comments in chronological order', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Chronological comments' });

    await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .send({ body: 'The first message' })
      .expect(201);
    await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .send({ body: 'The second message' })
      .expect(201);

    const response = await request(app)
      .get(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .expect(200);

    const bodies = response.body.data.comments.map((comment: { body: string }) => comment.body);
    expect(bodies).toEqual(['The first message', 'The second message']);
  });

  it('rejects an empty comment body', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Validation for comments' });

    const response = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .send({ body: '   ' })
      .expect(400);

    expect(response.body.error.code).toBe('BAD_REQUEST');
  });

  it('returns 404 when commenting on a nonexistent issue', async () => {
    const { token } = await registerUser(app);
    await request(app)
      .post('/api/issues/6b0000000000000000000000/comments')
      .set(authHeader(token))
      .send({ body: 'Into the void' })
      .expect(404);
  });

  it('lets the author edit their own comment', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Editable comment issue' });

    const created = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .send({ body: 'Original wording' })
      .expect(201);

    const response = await request(app)
      .patch(`/api/comments/${created.body.data.comment._id}`)
      .set(authHeader(token))
      .send({ body: 'Revised wording' })
      .expect(200);

    expect(response.body.data.comment.body).toBe('Revised wording');
  });

  it('forbids editing another user\'s comment', async () => {
    const alice = await registerUser(app);
    const bob = await registerUser(app);
    const issue = await createIssue(app, alice.token, { title: 'Comment ownership' });

    const created = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(alice.token))
      .send({ body: 'Alice speaks' })
      .expect(201);

    const response = await request(app)
      .patch(`/api/comments/${created.body.data.comment._id}`)
      .set(authHeader(bob.token))
      .send({ body: 'Bob tries to overwrite' })
      .expect(403);

    expect(response.body.error.message).toMatch(/your own comments/i);
  });

  it('lets the author delete their own comment', async () => {
    const { token } = await registerUser(app);
    const issue = await createIssue(app, token, { title: 'Deletable comment issue' });

    const created = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .send({ body: 'Soon to vanish' })
      .expect(201);

    await request(app)
      .delete(`/api/comments/${created.body.data.comment._id}`)
      .set(authHeader(token))
      .expect(204);

    const response = await request(app)
      .get(`/api/issues/${issue._id}/comments`)
      .set(authHeader(token))
      .expect(200);
    expect(response.body.data.comments).toHaveLength(0);
  });

  it('forbids deleting another user\'s comment', async () => {
    const alice = await registerUser(app);
    const bob = await registerUser(app);
    const issue = await createIssue(app, alice.token, { title: 'Comment delete authz' });

    const created = await request(app)
      .post(`/api/issues/${issue._id}/comments`)
      .set(authHeader(alice.token))
      .send({ body: 'Protected comment' })
      .expect(201);

    await request(app)
      .delete(`/api/comments/${created.body.data.comment._id}`)
      .set(authHeader(bob.token))
      .expect(403);
  });

  it('rejects malformed comment ids with 400', async () => {
    const { token } = await registerUser(app);
    await request(app)
      .delete('/api/comments/bogus-id')
      .set(authHeader(token))
      .expect(400);
  });
});
