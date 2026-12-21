# IssueDeck — Implementation Guide

A practical engineering walkthrough of how IssueDeck works, file by file and
flow by flow. Written so the implementation can be understood, explained and
defended — including likely interview questions at the end.

---

## 1. How the application works (big picture)

IssueDeck is a single-page React application talking to a JSON REST API, backed
by MongoDB:

1. The browser loads `client/dist` (or the Vite dev server) and runs `App.tsx`.
2. `AuthContext` checks localStorage for a JWT and, if present, validates it via
   `GET /api/auth/me` to restore the session.
3. Protected routes render inside `AppShell` (sidebar + content). Unauthenticated
   navigation redirects to `/login`, preserving the target path.
4. Pages call the typed API client (`services/api.ts`), which attaches the JWT,
   sends JSON and normalizes errors into `ApiError`.
5. Express routes run the middleware pipeline (security headers → CORS → body
   parsing → rate limit → JWT auth → Zod validation) and delegate to
   controllers → services → Mongoose models.
6. MongoDB persists `users`, `issues` and `comments`; indexes back the common
   list queries.

## 2. Important files and folders

| Path | Why it matters |
|---|---|
| `server/src/app.ts` | `createApp()` — side-effect-free Express factory used by both `server.ts` and the tests |
| `server/src/server.ts` | Process entry: DB connect, listen, graceful shutdown |
| `server/src/config/env.ts` | Zod-validated environment; fails fast on misconfiguration |
| `server/src/middleware/error.middleware.ts` | Single error exit: AppError, Zod, Mongoose, duplicate keys, bad JSON |
| `server/src/middleware/validate.middleware.ts` | Runs Zod schemas; replaces `req.params/query/body` with parsed values |
| `server/src/middleware/auth.middleware.ts` | Bearer JWT → `req.user`; rejects tokens of deleted users |
| `server/src/services/issue.service.ts` | List query building, ownership rules, cascade delete |
| `server/src/services/stats.service.ts` | Dashboard aggregation (`$group`, counts) |
| `server/src/models/*.model.ts` | Schema-level integrity: types, enums, lengths, refs, indexes |
| `client/src/services/api.ts` | The only place HTTP happens; auth header + error mapping |
| `client/src/context/AuthContext.tsx` | Session lifecycle (restore/login/register/logout) |
| `client/src/pages/IssuesPage.tsx` | Filters + debounced search + sort + pagination composition |
| `client/src/pages/IssueDetailPage.tsx` | Issue view + comment thread (add/edit/delete + authz UX) |
| `client/src/styles/tokens.css` | The entire design system (color, type, spacing scales) |
| `scripts/e2e-walkthrough.mjs` | Playwright journey + screenshot capture |
| `scripts/seed-demo-data.mjs` | Seeds realistic demo content through the public API |

## 3. Main React components

- **`AppShell`** — persistent chrome: brand, nav (`NavLink` active states),
  user footer with sign-out; collapses to a slide-in drawer under 860 px.
- **`AuthLayout`** — split-screen for login/register (pitch + form).
- **`Button`, `Badge`, `Avatar`, `EmptyState`, `Pagination`, `Spinner`,
  `Skeletons`** — dumb display primitives; all styling via the CSS system.
- **`FormFields` (`Field`, `TextInput`, `TextArea`, `Select`)** — label + hint +
  error scaffolding with `aria-invalid`; one code path for every form.
- **`ConfirmDialog`** — accessible modal (`role="alertdialog"`, Escape closes,
  backdrop click cancels) used for destructive actions only.
- **`IssueFormPage`** — serves both create and edit (driven by route params);
  label chips with Enter-to-add; client validation mirrors server rules; server
  `details[]` are mapped back onto fields on 400.
- **`CommentSection` (in `IssueDetailPage`)** — thread rendering, inline edit,
  author-only actions, client-side body validation.

State philosophy: **server state is fetched per page with `useEffect` + local
`useState`** (with `AbortController` cleanup) rather than a cache library —
the app's update frequency and size don't justify a state library, and this
keeps dependencies minimal. Cross-cutting UI state (session, toasts) lives in
two small contexts.

## 4. Backend request lifecycle

`POST /api/issues` in detail:

1. **helmet** sets security headers; **cors** checks the `Origin` against
   `CORS_ORIGIN` (non-browser tools without an Origin header pass).
2. **express.json** parses the body (100 kB limit → 413 on abuse).
3. **Rate limiter** counts the request (skipped only under `NODE_ENV=test`).
4. **`requireAuth`** reads `Authorization: Bearer …`, `jwt.verify`s with issuer
   check, loads the user (`User.findById`), attaches `req.user`.
5. **`validate(createIssueSchema)`** — Zod trims strings, applies defaults
   (`status=open`, `priority=medium`, `type=task`), coerces/validates `dueDate`,
   checks `assignee` is a valid ObjectId or null; on failure → 400 with
   field-level `details`.
6. **`issueController.createIssue`** → **`issueService.createIssue`**: verifies
   the assignee exists (400 otherwise), creates the document, populates
   `assignee`/`createdBy`.
7. **`sendSuccess(res, 201, { issue })`** → `{ status: 'success', data: … }`.
8. Any throw is caught by **`asyncHandler`** and forwarded to
   **`errorMiddleware`**, which maps it to the correct status + envelope.

## 5. MongoDB schemas

- **User** — `name` (2–80), `email` (unique, lowercase, regex-validated),
  `password` (bcrypt hash, `select: false`), timestamps. The JSON transform
  strips `password`/`__v` defensively.
- **Issue** — `title` (3–150), `description` (≤5000), `status`/`priority`/`type`
  enums, `dueDate` (nullable), `labels` (≤10), `assignee`/`createdBy` refs,
  timestamps. Compound indexes for `{createdBy, createdAt}`, `{assignee, status}`,
  `{status, priority}`, plus `dueDate`.
- **Comment** — `issue` ref, `author` ref, `body` (1–2000), timestamps;
  index `{issue, createdAt}` for chronological thread reads.

Relationship integrity: refs are checked at the service layer (assignee must
exist) and cascade-enforced on delete (deleting an issue deletes its comments in
the same operation).

## 6. API integration (frontend)

`services/api.ts` is the single HTTP gateway:

- `request<T>()` builds headers (JSON + Bearer), encodes bodies, parses the
  envelope, and converts failures to `ApiError { status, code, details }`.
- Network failures produce a friendly `NETWORK_ERROR`; aborts propagate
  untouched so callers can ignore them.
- Domain clients (`authApi`, `usersApi`, `issuesApi`, `commentsApi`, `statsApi`)
  map 1:1 to endpoints and unwrap the `data` envelope.
- List queries are serialized with `URLSearchParams`, dropping empty values.

## 7. Authentication and authorization flow

- **Register:** bcrypt hash (10 rounds) → insert → sign JWT (`sub: userId`,
  issuer `issuedeck-api`, 1-day expiry) → return user + token.
- **Login:** lookup with `+password`, `bcrypt.compare`; both failure modes
  return the same 401 message.
- **Session:** the token lives in localStorage; `AuthContext` restores the
  session on load via `/auth/me`. The restore is abort-safe: only a real 401
  clears the token (this fixed a genuine StrictMode bug — see TESTING.md).
- **Authorization matrix:**

| Action | Rule |
|---|---|
| View issues/comments | any authenticated user (small-team workspace) |
| Create issue | any authenticated user |
| Update issue | creator or assignee |
| Delete issue | creator only (comments cascade) |
| Create comment | any authenticated user |
| Edit/delete comment | comment author only |

Enforced in `issue.service.assertCanModify` and `comment.service` with 403
responses; the UI additionally hides actions the user cannot perform.

## 8. Validation strategy

Three layers, one vocabulary:

1. **Client** (`utils/validation.ts`) — instant inline feedback; mirrors server
   rules but is never trusted.
2. **Zod** (`server/src/validators/*`) — authoritative per-route validation of
   params/query/body with coercion and `.strict()` update bodies (unknown
   fields are rejected — prevents mass-assignment-style surprises).
3. **Mongoose** — final integrity (types, enums, lengths, uniqueness) even for
   writes that don't come through HTTP.

Field errors always surface as `details: [{ field, message }]`, which both the
UI forms and the tests consume.

## 9. Error handling

- Controllers never `try/catch`: `asyncHandler` forwards rejections.
- Business errors are `AppError` instances (`badRequest/unauthorized/forbidden/
  notFound/conflict`) carrying a status + machine-readable `code`.
- `error.middleware.ts` additionally maps Zod errors, Mongoose
  ValidationError/CastError, duplicate-key 11000 and body-parser JSON errors.
- Unknown errors are logged server-side and returned as a generic 500 (with the
  message included only outside production).
- The frontend maps `ApiError` to: form field errors (`details`), banner
  messages (`message`), or toasts (mutations).

## 10. Testing approach

- **API tests** boot the real app via `createApp()` and hit it with Supertest
  against an ephemeral MongoDB (`mongodb-memory-server`); collections are
  dropped between tests. This exercises the full middleware pipeline,
  including validation and authorization.
- **Component tests** render pages/primitives with Testing Library and a
  URL-routing fetch mock; they assert user-visible behavior (labels, errors,
  callbacks), not implementation details.
- **E2E walkthrough** (Playwright) validates the true cross-tier journeys and
  produced every screenshot in `screenshots/`.
- Run everything: `cd server && npm test`, `cd client && npm test`, then
  `node scripts/e2e-walkthrough.mjs` with the stack running.

## 11. Important dependencies (and why)

| Dependency | Why |
|---|---|
| express, mongoose | core MERN requirements |
| zod | declarative validation with TypeScript inference |
| jsonwebtoken + bcryptjs | stateless auth + password hashing (bcryptjs avoids native builds) |
| helmet, cors, express-rate-limit | baseline API hardening |
| react-router-dom | routing + protected routes |
| vitest, supertest, @testing-library/react | fast, modern test tooling |
| mongodb-memory-server | real-Mongo semantics in tests without external services |
| playwright (scripts only) | E2E verification + genuine screenshots |

Nothing else: no UI framework, no state library, no ORM beyond Mongoose.

## 12. Key technical decisions (defensible)

1. **Service layer over "fat controllers"** — business rules are testable and
   reusable; controllers stay HTTP-only.
2. **JWT without refresh tokens** — right-sized for the scope; the trade-off
   (no revocation) is documented as a limitation with a mitigation (1-day expiry).
3. **Rank-based priority sort** (aggregation `$switch`) — correct semantics
   without denormalized fields; used only when requested.
4. **Escaped-regex search instead of `$text`** — substring UX users expect;
   escaping prevents injection/ReDoS; documented trade-off for large datasets.
5. **Strict Zod update bodies** — updates reject unknown fields.
6. **CSS design system over Tailwind/MUI** — full control, tiny bundle
   (66 kB gzip JS total), nothing heavy to audit or configure.
7. **Abort-safe fetching everywhere** — prevents state updates after unmount
   and fixed a real StrictMode session bug.
8. **`skip: () => env.isTest` on rate limiters** — bulk automated tests vs.
   production throttling, resolved the standard way.

## 13. Potential interview questions (with answers)

**Q: How does a request flow from the React form to MongoDB?**
A: Form → client validation → `api.ts` (JSON + Bearer JWT) → Express pipeline
(helmet, cors, json, rate limit, `requireAuth`, Zod `validate`) → controller →
service (business rules, existence checks) → Mongoose model (schema
validation) → MongoDB. Responses use one envelope; errors funnel through
`error.middleware.ts`.

**Q: How is authentication implemented and what are its trade-offs?**
A: bcrypt-hashed passwords (10 rounds, `select: false`), JWT HS256 with issuer
and 1-day expiry, verified per request with the user re-loaded (deleted users
are rejected). Stateless: scales horizontally with no session store, but no
server-side revocation — accepted for scope; refresh tokens are a future item.
Login errors are generic to prevent account enumeration.

**Q: How do you prevent injection attacks?**
A: Request bodies/queries are strictly typed by Zod (values become primitives
or validated ObjectIds — no raw operators reach Mongo filters); update bodies
are `.strict()`; search input is regex-escaped before building a `RegExp`;
Mongoose schemas constrain types further; `helmet` and body-size limits reduce
the attack surface.

**Q: Why is `sort=priority` handled with an aggregation?**
A: Priority is stored as an enum string; alphabetical order would sort "urgent"
below "high". The aggregation maps each priority to a numeric rank with
`$switch`, sorts by that rank plus `createdAt`, and paginates with `$facet`.
Only the route that needs it pays that cost.

**Q: Why regex search instead of a MongoDB text index?**
A: `$text` matches whole words/stems; users expect substrings ("login" matches
"Login page crashes"). For team-sized datasets an escaped case-insensitive
regex is fast and gives the right UX. At large scale I'd move to Atlas Search
or a dedicated engine — documented as a limitation.

**Q: How is authorization enforced?**
A: Server-side in services: update requires creator-or-assignee; delete
requires creator; comment edit/delete requires author — 403 otherwise. The UI
mirrors this by hiding inapplicable actions, but the server is authoritative
(covered by tests with three distinct users).

**Q: How do the tests get a real MongoDB?**
A: `mongodb-memory-server` boots an ephemeral `mongod` per test run (reusing a
local binary when `MONGOMS_SYSTEM_BINARY` points at one), `mongoose.connect`s
to it, and collections are dropped between tests. Supertest then drives the
real Express app (`createApp()`), so middleware, validation and error handling
are all exercised.

**Q: What bug are you proudest of finding?**
A: The StrictMode session-restore bug: React 18 double-mounts effects in dev,
the first `/auth/me` request aborts, and my catch handler cleared a perfectly
valid token, causing 401s after any reload. The E2E reload check caught it; the
fix distinguishes aborts and real 401s. It taught me to treat aborted requests
as a first-class outcome.

**Q: How would you extend this?**
A: Teams/projects with membership and visibility, refresh-token rotation with
logout-all-devices, email verification + password reset, attachments, realtime
updates, an activity audit log, and CI running the three test layers.

**Q: Why IssueDeck for this assessment?**
A: After comparing several ideas, it packs the most genuine full-stack
engineering into the time available: auth, relational data, complex list
queries, aggregation reporting, authorization rules and a product-grade UI —
all verifiable and demonstrable, not a thin CRUD wrapper.
