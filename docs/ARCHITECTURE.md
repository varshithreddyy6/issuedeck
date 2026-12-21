# IssueDeck — Architecture

This document explains how the application is structured, how data flows
through it, and why the key design decisions were made.

## 1. System overview

IssueDeck is a classic three-tier MERN application:

| Tier | Technology | Responsibility |
|---|---|---|
| Presentation | React 18 + Vite (TypeScript) | Rendering, client state, form validation, routing |
| Application | Node.js + Express 4 (TypeScript) | HTTP API, authentication, validation, business rules |
| Data | MongoDB 7 + Mongoose 8 | Persistent storage, schema constraints, indexing |

```text
Browser ──▶ React SPA ──HTTP/JSON──▶ Express API ──Mongoose──▶ MongoDB
              │                          │
   AuthContext + ToastContext     routes → validators → middleware
   services/api.ts (fetch)        → controllers → services → models
```

## 2. Repository layout

```text
client/src/
├── components/
│   ├── layout/        AppShell (sidebar+topbar), AuthLayout, PageHeader
│   └── ui/            Button, Badge, Avatar, FormFields, Pagination,
│                      ConfirmDialog, EmptyState, Skeletons, Spinner
├── context/           AuthContext (session), ToastContext (notifications)
├── pages/             Login, Register, Dashboard, Issues, IssueForm,
│                      IssueDetail, Profile, NotFound
├── services/api.ts    Typed fetch client (auth header, error normalization)
├── styles/            tokens.css, base.css, components.css, layout.css, pages.css
├── types/             Domain types mirroring the API
├── utils/             format.ts (dates/labels), validation.ts (client rules)
└── tests/             Vitest + Testing Library

server/src/
├── config/            env.ts (Zod-validated env), database.ts (Mongoose)
├── controllers/       Thin HTTP adapters over the service layer
├── middleware/        auth.middleware, validate.middleware, error.middleware
├── models/            user.model, issue.model, comment.model
├── routes/            auth, users, issues, comments, stats + /api/health
├── services/          auth.service, issue.service, comment.service, stats.service
├── validators/        Zod schemas: common, auth, issue, comment
├── utils/             AppError, asyncHandler, jwt, response
├── app.ts             Express app factory (importable by tests)
├── server.ts          Entry point (connect DB, listen, graceful shutdown)
└── tests/             Vitest + Supertest suite against real MongoDB
```

## 3. Modules and responsibilities

### Backend

- **`config/env.ts`** — parses environment variables with Zod **once at
  startup**. Misconfiguration exits immediately with a clear message instead of
  failing later at runtime.
- **`models/`** — Mongoose schemas are the final integrity boundary:
  required fields, enum values, length limits, uniqueness (email), timestamps
  and indexes. Model-level validation runs even if a request bypasses Zod.
- **`validators/`** — Zod schemas validate `params`, `query` and `body` per
  route. The `validate` middleware replaces raw input with parsed (and coerced)
  values, so controllers receive trustworthy types. Failures produce 400 with
  `details: [{ field, message }]`.
- **`middleware/auth.middleware.ts`** — extracts the Bearer JWT, verifies
  signature/issuer/expiry, loads the user, and attaches it to the request.
  A token whose user has been deleted is rejected.
- **`services/`** — all business logic: registration (bcrypt hashing), login
  (constant generic error to prevent user enumeration), issue queries
  (filter/search/sort/pagination), ownership rules, comment moderation,
  dashboard aggregation.
- **`controllers/`** — HTTP-only concerns: parse → call service →
  `sendSuccess`/`sendNoContent`. No database logic.
- **`middleware/error.middleware.ts`** — single exit point for errors. Maps
  `AppError`, Zod errors, Mongoose validation/cast errors, duplicate-key
  errors (11000) and malformed JSON to accurate statuses and one envelope.
  Unexpected errors are logged server-side and returned as a generic 500.
- **`app.ts` vs `server.ts`** — `createApp()` builds the Express app with no
  side effects so tests can import it; `server.ts` owns the DB connection,
  listening socket and graceful shutdown.

### Frontend

- **`services/api.ts`** — one typed `request()` implementation: attaches the
  JWT from localStorage, JSON-encodes bodies, normalizes non-2xx responses into
  `ApiError` (with `status`, `code`, `details`), and treats network failures
  distinctly. Thin domain clients (`authApi`, `issuesApi`, `commentsApi`,
  `statsApi`, `usersApi`) cover the API surface.
- **`context/AuthContext`** — owns the session: restores it on load via
  `GET /auth/me` (abort-safe; only clears the token on a real 401), exposes
  `login/register/logout`, and drives route protection.
- **`context/ToastContext`** — app-wide notifications with auto-dismiss; used
  for success/error feedback on every mutation.
- **`components/ui/`** — small, uncontrolled, reusable primitives (buttons,
  badges, form fields, dialog, pagination) with a single CSS design system
  (`styles/tokens.css` defines the entire visual vocabulary).
- **`pages/`** — route-level composition only: data fetching, local form state,
  mapping API `details` onto fields. Reusable rendering stays in components.
- **Routing** — `RequireAuth` wraps the app shell; unauthenticated users are
  redirected to `/login` preserving their destination. `RedirectIfAuthed`
  keeps signed-in users off the auth pages.

## 4. Data model

```text
User                          Issue
├── _id                       ├── _id
├── name        (2–80)        ├── title        (3–150)
├── email       (unique)      ├── description  (≤5000)
├── password    (bcrypt,      ├── status       open|in_progress|in_review|done
│               select:false) ├── priority     low|medium|high|urgent
├── createdAt                 ├── type         bug|feature|task|chore
└── updatedAt                 ├── dueDate      Date|null
                              ├── labels[]     (≤10 strings)
        Comment               ├── assignee     → User (nullable)
        ├── _id               ├── createdBy    → User (required)
        ├── issue   → Issue   ├── createdAt
        ├── author  → User    └── updatedAt
        ├── body    (1–2000)
        └── timestamps
```

Relationships:
- `Issue.createdBy` / `Issue.assignee` → `User` (many-to-one, populated on read)
- `Comment.issue` → `Issue` (many-to-one, cascade-deleted with the issue)
- `Comment.author` → `User`

Indexes:
- `users`: unique `email`
- `issues`: `status`, `priority`, `assignee`, `dueDate`,
  compound `{createdBy, createdAt}`, `{assignee, status}`, `{status, priority}`
- `comments`: `{issue, createdAt}` (thread reads)

## 5. API-to-database flow

Example — `GET /api/issues?status=open&priority=high&search=login&sort=priority&page=2`:

1. `requireAuth` verifies the JWT → user attached to `req`.
2. `validate(listIssuesSchema)` (Zod) checks enum values, pagination bounds and
   sort field, then coerces `page`/`limit` to numbers.
3. `issueService.listIssues` builds a `FilterQuery`:
   - exact matches for `status`/`priority`/`type`/`assignee`,
   - `createdBy=me` resolves to the caller's id,
   - `search` becomes a case-insensitive regex with escaped metacharacters.
4. For `sort=priority`, an aggregation pipeline ranks priorities numerically
   (`$switch`) then paginates with `$facet`; otherwise a find/count pair runs
   with skip/limit. User references are populated (`name`, `email`).
5. The controller responds `{ status: 'success', data: { issues, pagination } }`.

## 6. Authentication architecture

```text
register ─▶ bcrypt.hash(password, 10) ─▶ users collection
login    ─▶ bcrypt.compare ─▶ JWT.sign({ sub: userId }, secret, { issuer, 1d })
                                │
client stores token in localStorage
                                │
API request ─▶ Authorization: Bearer <jwt>
                ─▶ verify (signature + issuer + expiry)
                ─▶ User.findById(sub)   // deleted users are rejected
                ─▶ req.user
```

Decisions and trade-offs:
- **JWT (stateless)** — no server-side session store; works behind any number of
  API instances. Trade-off: no server-side revocation (documented limitation;
  short 1-day expiry mitigates).
- **bcryptjs** — pure-JS bcrypt; avoids native build steps across platforms.
- **`select: false`** on the password field — passwords are excluded from every
  query unless explicitly requested by the login path.
- **Generic login errors** — "Invalid email or password" for both unknown email
  and wrong password (prevents account enumeration).
- **Rate limiting** — auth endpoints: 25 requests / 15 min / IP; general API:
  300 / 15 min / IP. Both emit the standard error envelope on 429.

## 7. Validation and error-handling strategy

Validation runs in **three layers**:

1. **Client** (`utils/validation.ts`) — instant inline feedback mirroring
   server rules (UX only; never trusted).
2. **Zod validators** (`server/src/validators/`) — authoritative request
   validation; strict object schemas reject unknown fields on updates.
3. **Mongoose schemas** — final data-integrity guard (types, lengths, enums,
   uniqueness) independent of the transport.

Error handling: every failure path funnels into `error.middleware.ts` and the
single envelope:

```json
{ "status": "error", "error": { "message": "...", "code": "BAD_REQUEST", "details": [...] } }
```

Success responses use `{ "status": "success", "data": ... }` (204 for deletes).

## 8. Security measures

| Concern | Measure |
|---|---|
| Password storage | bcrypt (10 rounds), `select: false`, never serialized |
| Transport auth | Bearer JWT with issuer + expiry validation |
| Brute force | Rate limits on `/api/auth/*` and the general API |
| Injection (NoSQL) | Zod type coercion to primitives; ObjectId regex checks; filters built from validated enums only |
| Injection (regex) | User search input is regex-escaped before use |
| XSS (API) | JSON API with `helmet` headers; React escapes rendered text |
| CORS | Production: strict allow-list from `CORS_ORIGIN`; non-listed origins receive no CORS headers (browser-enforced denial) rather than errors. Development/test: any origin is reflected so sandbox/preview proxies work. CORS only gates browser cross-origin reads — authentication and authorization are enforced server-side on every request, independently of origin. |
| Payload abuse | `express.json` limited to 100 kB |
| Error leakage | Internal details logged; generic 500 in production |
| Secrets | `.env` git-ignored; `.env.example` documents required keys |
| Headers | `helmet` defaults (X-Frame-Options, X-Content-Type-Options, HSTS in prod, etc.) |

## 9. Testing architecture

- **Backend (56 tests)** — Vitest + Supertest against a real MongoDB started by
  `mongodb-memory-server` (uses a local `mongod` binary when
  `MONGOMS_SYSTEM_BINARY` is available). Collections are dropped between tests
  for isolation. Coverage: auth flows, issue CRUD, filtering/search/sort/
  pagination, authorization rules, comment moderation, stats aggregation,
  validation failures, error envelopes.
- **Frontend (24 tests)** — Vitest + jsdom + React Testing Library with a
  URL-routing fetch mock. Coverage: login validation/submission/error mapping,
  badges, pagination controls, confirm dialog (incl. Escape), empty states,
  IssuesPage loading/search/debounce/error-retry behavior, utility functions.
- **E2E (17 checks)** — Playwright + headless Chromium against the running
  stack: full user journey through the real UI with genuine screenshots.
  This is how the session-restore bug and the `_id`/`id` mismatch were found
  and fixed (see `docs/TESTING.md`).

Details and full results in [`TESTING.md`](TESTING.md).

## 10. Important design decisions (summary)

1. **Service layer** — keeps business rules testable and controllers thin.
2. **Consistent response envelopes** — one parse path in the client.
3. **Zod + Mongoose double validation** — fast feedback + data integrity.
4. **Rank-based priority sorting** — correct semantics via a small aggregation
   instead of denormalized fields.
5. **Escaped-regex search** — substring UX with injection safety; documented
   trade-off vs. `$text` indexes for very large datasets.
6. **`createApp()` factory** — the app is importable by tests without sockets
   or DB connections.
7. **CSS design system over a UI framework** — full visual control, small
   bundle (28 kB CSS / 66 kB gzipped JS), zero UI dependencies to audit.
8. **Abort-safe data fetching** — every page cancels in-flight requests on
   unmount; the session restore specifically ignores aborts to survive React
   StrictMode double-mounts (a real bug caught by E2E testing).
