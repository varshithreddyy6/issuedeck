# IssueDeck — API Documentation

Base URL (development): `http://localhost:5000/api`

All endpoints return JSON. Every response uses one of two envelopes:

```jsonc
// success
{ "status": "success", "data": { ... } }

// error
{ "status": "error", "error": { "message": "...", "code": "BAD_REQUEST", "details": [ /* optional */ ] } }
```

`details`, when present, is an array of `{ "field": "body.title", "message": "..." }`
objects produced by validation.

**Authentication:** protected endpoints require an `Authorization: Bearer <JWT>`
header (token returned by register/login). Missing/invalid tokens return **401**.

**Rate limiting:** `AUTH_RATE_LIMIT_MAX_REQUESTS` (default 25) per 15 minutes on
`/auth/*`, `RATE_LIMIT_MAX_REQUESTS` (default 300) per 15 minutes on all other
`/api/*` routes. Exceeding the limit returns **429** `TOO_MANY_REQUESTS`.

---

## Health

### `GET /api/health`
Unauthenticated service health check.

**Response 200** (or **503** if the database is disconnected):

```json
{
  "status": "success",
  "data": {
    "service": "issuedeck-api",
    "version": "1.0.0",
    "environment": "development",
    "uptimeSeconds": 128,
    "database": { "connected": true, "name": "issuedeck" },
    "timestamp": "2026-12-20T04:21:35.470Z"
  }
}
```

---

## Authentication

### `POST /api/auth/register`
Create an account. Public. Rate-limited.

**Request body**

| Field | Type | Rules |
|---|---|---|
| `name` | string | required, 2–80 chars |
| `email` | string | required, valid format, stored lowercase |
| `password` | string | required, 8–72 chars |

**Response 201**

```json
{
  "status": "success",
  "data": {
    "user": { "id": "6b27…", "name": "Varshith Reddy", "email": "varshith@example.com" },
    "token": "<jwt>"
  }
}
```

**Errors**
- `400 BAD_REQUEST` — validation failed (`details` lists each field)
- `409 CONFLICT` — email already registered
- `429 TOO_MANY_REQUESTS` — rate limit exceeded

### `POST /api/auth/login`
Authenticate. Public. Rate-limited.

**Request body:** `{ "email": string, "password": string }`

**Response 200** — same shape as register (user + token).

**Errors**
- `400 BAD_REQUEST` — malformed body
- `401 UNAUTHORIZED` — `Invalid email or password` (same message for unknown
  email and wrong password — deliberate anti-enumeration measure)

### `GET /api/auth/me`
Return the authenticated user's profile. Requires auth.

**Response 200**

```json
{ "status": "success", "data": { "user": { "id": "…", "name": "…", "email": "…", "createdAt": "…" } } }
```

**Errors:** `401` (missing/invalid token, or user no longer exists).

---

## Users

### `GET /api/users`
Directory of workspace members (for assignee pickers). Requires auth.

**Response 200**

```json
{ "status": "success", "data": { "users": [ { "_id": "…", "name": "…", "email": "…" } ] } }
```

---

## Issues

User summaries (`assignee`, `createdBy`) are `{ "_id", "name", "email" }` objects
(or `null` for `assignee`).

### `GET /api/issues`
List issues with filtering, search, sorting and pagination. Requires auth.

**Query parameters** (all optional)

| Param | Type | Notes |
|---|---|---|
| `status` | enum | `open` \| `in_progress` \| `in_review` \| `done` |
| `priority` | enum | `low` \| `medium` \| `high` \| `urgent` |
| `type` | enum | `bug` \| `feature` \| `task` \| `chore` |
| `assignee` | ObjectId | filter by assignee |
| `createdBy` | ObjectId \| `me` | `me` = the authenticated user |
| `search` | string ≤100 | case-insensitive substring of title/description/labels |
| `sort` | enum | `createdAt` \| `updatedAt` \| `dueDate` \| `priority` (default `updatedAt`) |
| `order` | enum | `asc` \| `desc` (default `desc`) |
| `page` | int ≥1 | default `1` |
| `limit` | int 1–50 | default `10` |

Notes:
- `sort=priority` orders by **rank** (urgent ↔ low), not alphabetically.
- `search` treats input literally (regex metacharacters are escaped).

**Response 200**

```json
{
  "status": "success",
  "data": {
    "issues": [ { "_id": "…", "title": "…", "description": "…", "status": "open",
                  "priority": "high", "type": "bug", "dueDate": null,
                  "labels": ["auth"], "assignee": null,
                  "createdBy": { "_id": "…", "name": "…", "email": "…" },
                  "createdAt": "…", "updatedAt": "…" } ],
    "pagination": { "page": 1, "limit": 10, "total": 23, "totalPages": 3 }
  }
}
```

**Errors:** `400` (invalid filter/sort/page values), `401`.

### `POST /api/issues`
Create an issue. Requires auth.

**Request body**

| Field | Type | Rules |
|---|---|---|
| `title` | string | required, 3–150 chars |
| `description` | string | optional, ≤5000 chars |
| `status` | enum | optional, default `open` |
| `priority` | enum | optional, default `medium` |
| `type` | enum | optional, default `task` |
| `dueDate` | ISO date string \| null | optional; year must be 2000–2100 |
| `labels` | string[] | optional, ≤10 items, each 1–30 chars |
| `assignee` | ObjectId \| null | optional; must reference an existing user |

**Response 201** — `{ "data": { "issue": { … } } }` (populated `createdBy`).

**Errors:** `400` (validation, unknown assignee), `401`.

### `GET /api/issues/:id`
Fetch one issue. Requires auth.

**Response 200** — `{ "data": { "issue": { … } } }`
**Errors:** `400` (malformed id), `404` (no such issue), `401`.

### `PATCH /api/issues/:id`
Update an issue (partial). Requires auth. **Only the creator or the assignee
may update.** Unknown fields are rejected.

**Request body** — any subset of: `title`, `description`, `status`, `priority`,
`type`, `dueDate`, `labels`, `assignee` (same rules as create; at least one
field required).

**Response 200** — `{ "data": { "issue": { … } } }`
**Errors:** `400` (validation / empty body / unknown field / bad id),
`403` (not creator or assignee), `404`, `401`.

### `DELETE /api/issues/:id`
Delete an issue **and all of its comments**. Requires auth. **Creator only.**

**Response:** `204 No Content`
**Errors:** `400`, `403` (non-creators, including assignees), `404`, `401`.

---

## Comments

### `GET /api/issues/:id/comments`
List comments on an issue (chronological). Requires auth.

**Response 200**

```json
{ "status": "success", "data": { "comments": [
  { "_id": "…", "issue": "…", "body": "…",
    "author": { "_id": "…", "name": "…", "email": "…" },
    "createdAt": "…", "updatedAt": "…" } ] } }
```

**Errors:** `400` (bad issue id), `404` (issue not found), `401`.

### `POST /api/issues/:id/comments`
Add a comment. Requires auth.

**Request body:** `{ "body": string }` (1–2000 chars after trimming)

**Response 201** — `{ "data": { "comment": { … } } }` (populated `author`).
**Errors:** `400`, `404` (issue not found), `401`.

### `PATCH /api/comments/:id`
Edit a comment. Requires auth. **Author only.**

**Request body:** `{ "body": string }`

**Response 200** — `{ "data": { "comment": { … } } }`
**Errors:** `400`, `403` ("You can only edit your own comments"), `404`, `401`.

### `DELETE /api/comments/:id`
Delete a comment. Requires auth. **Author only.**

**Response:** `204 No Content`
**Errors:** `400`, `403`, `404`, `401`.

---

## Statistics

### `GET /api/stats/dashboard`
Aggregated workspace statistics. Requires auth.

**Response 200**

```json
{
  "status": "success",
  "data": {
    "stats": {
      "total": 8,
      "byStatus": { "open": 4, "in_progress": 1, "in_review": 1, "done": 2 },
      "byPriority": { "low": 1, "medium": 3, "high": 3, "urgent": 1 },
      "overdue": 1,
      "dueSoon": 2,
      "myOpenIssues": 5,
      "recentIssues": [ /* 5 most recently updated issues */ ],
      "generatedAt": "…"
    }
  }
}
}
```

Definitions: `overdue` = due date in the past and status ≠ done;
`dueSoon` = due within the next 7 days and status ≠ done;
`myOpenIssues` = not done and (created by me or assigned to me).

**Errors:** `401`.

---

## Error reference

| HTTP | `code` | When |
|---|---|---|
| 400 | `BAD_REQUEST` | Zod validation, Mongoose validation, malformed ids/JSON |
| 401 | `UNAUTHORIZED` | Missing/invalid/expired token, deleted user |
| 403 | `FORBIDDEN` | Authorization rule violated (update/delete ownership) |
| 404 | `NOT_FOUND` | Unknown route or resource |
| 409 | `CONFLICT` | Duplicate email |
| 429 | `TOO_MANY_REQUESTS` | Rate limit exceeded |
| 500 | `INTERNAL_ERROR` | Unexpected server error (details only in development) |

Unknown routes return the 404 envelope, e.g. `GET /api/does-not-exist`.
