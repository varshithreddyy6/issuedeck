# IssueDeck — Testing

This document records the **actual** testing performed for IssueDeck: the
environment, commands, results and the bugs found and fixed along the way.
No test counts or outcomes are invented — every number below comes from a real
run of the suites shown.

## 1. Testing environment

| Item | Value |
|---|---|
| OS | Debian 13 (Linux x86_64, headless) |
| Node.js | v20.20.2 |
| MongoDB | 7.0.14 (official `mongod` binary) |
| Test frameworks | Vitest 2.1, Supertest 7, React Testing Library 16, Playwright 1.49 (Chromium 131 headless) |
| Date of runs | 2026-12-20 |

## 2. Test suites and commands

### 2.1 Backend API tests — 68 tests, 6 files

```bash
cd server
npm test          # vitest run
```

Runs against a **real MongoDB** started per run by `mongodb-memory-server`
(reuses a local `mongod` binary via `MONGOMS_SYSTEM_BINARY` when present,
otherwise downloads one). All collections are dropped between tests, so tests
are isolated and order-agnostic. Rate limiting is skipped in the test
environment (`skip: () => env.isTest`) because bulk API testing would
otherwise trip the production limits by design.

| File | Tests | Covers |
|---|---:|---|
| `auth.test.ts` | 13 | register (success, duplicate email 409, field validation, password never leaked), login (success, unknown email, wrong password, generic error message), `/auth/me` (valid token, missing token, garbage token, deleted user) |
| `issues.test.ts` | 22 | create (defaults, full payload, unknown assignee 400, enum/field validation, bad dueDate, unauthenticated 401), list (pagination meta, page slicing, status/priority/type filters, case-insensitive search on title+description, regex-metacharacter search safety, rank-based priority sorting, `createdBy=me`, invalid filters 400, unauth 401), get (populated, 404 unknown id, 400 malformed id), update (creator, assignee, stranger 403, empty body 400, unknown field 400), delete (creator + comment cascade, non-creator 403 incl. assignee) |
| `comments.test.ts` | 10 | create + list with populated authors, chronological order, empty body 400, comment on missing issue 404, edit own, edit others 403, delete own, delete others 403, malformed id 400 |
| `stats.test.ts` | 11 | aggregation totals + status/priority breakdown, overdue counting, dueSoon (7-day window), empty-workspace state, users directory (no passwords), `/api/health`, unknown-route 404 envelope, malformed JSON 400 |
| `cors.test.ts` | 6 | regression suite for the CORS policy: preview-proxy origins (`*.e2b.app`, `*.arena.site`) accepted and reflected in dev/test, no-Origin requests allowed, preflight from foreign origins, auth still enforced regardless of origin |
| `cors.production.test.ts` | 6 | **production security suite** (fresh app import with `NODE_ENV=production` + fixed `CORS_ORIGIN`): listed origin gets exact allow-list headers, non-listed origin gets NO CORS headers (never a 403), no-Origin allowed, authentication enforced regardless of origin |

**Result (final run, 2026-12-21):**

```
Test Files  6 passed (6)
     Tests  68 passed (68)
```

A live **production-mode runtime smoke** was also performed against the built
`dist/` server (`NODE_ENV=production`): listed origin received
`Access-Control-Allow-Origin` + credentials; a hostile origin received no CORS
headers with HTTP 200 (no CORS-induced errors); `/api/issues` returned
`401 UNAUTHORIZED` without a token from both listed and hostile origins.

### 2.2 Frontend tests — 24 tests, 3 files

```bash
cd client
npm test          # vitest run
```

Vitest + jsdom + React Testing Library. Network is mocked with a URL-routing
fetch stub (`src/tests/test-utils.tsx`).

| File | Tests | Covers |
|---|---:|---|
| `LoginPage.test.tsx` | 6 | renders fields/links; blocks empty submit with inline errors (no API call); rejects malformed email pre-flight; submits valid credentials to `/api/auth/login` with correct body; surfaces 401 server message in an alert banner; maps server `details[].field` onto form fields |
| `ui-components.test.tsx` | 10 | status/priority/type badge labels + modifier classes; pagination (prev disabled on page 1, next disabled on last, callback, empty render); confirm dialog (closed = absent, confirm/cancel callbacks, Escape cancels); empty state rendering |
| `utils-and-issues.test.tsx` | 8 | `initials`, `isOverdue`, `formatRelative`; `validateRegister` (all four errors), `validateIssueForm` (title bounds, description cap, label cap); IssuesPage renders cards with badges/meta; empty state with actions; debounced search re-requests the API with `search=`; error banner + retry button on 500 |

**Result (final run, 2026-12-20):**

```
Test Files  3 passed (3)
     Tests  24 passed (24)
```

### 2.3 End-to-end walkthrough — 17 checks (Playwright)

```bash
# requires: npm i playwright && npx playwright install chromium
node scripts/e2e-walkthrough.mjs   # with the stack running on :5000/:5173
```

Drives the **real application** in headless Chromium and doubles as the
screenshot capture tool.

| # | Check | Result |
|---:|---|---|
| 1 | Login page renders | ✅ |
| 2 | Client-side validation blocks empty submit | ✅ |
| 3 | Server rejects invalid credentials (401 banner) | ✅ |
| 4 | Login navigates to dashboard | ✅ |
| 5 | Dashboard shows 4 stat cards | ✅ |
| 6 | Dashboard lists recent issues | ✅ |
| 7 | Issues list renders cards | ✅ |
| 8 | Search narrows the list | ✅ |
| 9 | Status filter applies | ✅ |
| 10 | Create-issue workflow completes (full UI path) | ✅ |
| 11 | Comment posts and renders | ✅ |
| 12 | Edit workflow updates status | ✅ |
| 13 | Delete workflow with confirmation dialog | ✅ |
| 14 | Profile page renders | ✅ |
| 15 | 404 page for unknown routes | ✅ |
| 16 | Mobile layout switches to drawer nav | ✅ |
| 17 | Session persists across reload | ✅ |

**Result (final run, 2026-12-20): `E2E SUMMARY: 17/17 passed`.**
Browser console is clean apart from one expected 401 network log produced
deliberately by check 3 (invalid credentials).

### 2.4 Manual / verification testing

| Area | Verified how | Result |
|---|---|---|
| API smoke (curl) | register → login → create → list/filter/search → comment → authz → update → delete → 404 | all correct status codes and envelopes |
| MongoDB persistence | full `mongod` process stop/start, re-query | 9/9 issues survived (disk-backed) |
| Validation | curl invalid bodies (short title, bad enum, bad date, bad id) | 400 + field-level `details` |
| Authorization | second user attempts update/delete of foreign issues and comments | 403 every time; creator/assignee paths 200 |
| Production builds | `npm run build` (server `tsc`, client `tsc && vite build`) | both pass; client bundle 66 kB gzip JS / 5.7 kB gzip CSS |
| Type safety | `npx tsc --noEmit` on both projects | clean |
| Frontend ↔ backend | Vite proxy `/api` → Express, full UI walkthrough | working |
| Responsive UI | 390×844 mobile viewport walkthrough | drawer nav, stacked grids, no overflow |
| Security checks | no real secrets committed (.env ignored), passwords never serialized, generic login errors, rate limit 429 verified in development, production CORS withholds headers for untrusted origins while authentication remains enforced | verified as documented |

## 3. Bugs found and fixed (real debugging record)

Testing found genuine defects; each was reproduced, root-caused, fixed and
re-verified:

1. **Priority sort crashed (CastError on `_id`).**
   - *Reproduce:* `GET /api/issues?sort=priority` → 400 "Invalid value for _id".
   - *Cause:* the aggregation branch mapped whole documents through `String()`
     (yielding `"[object Object]"`) instead of their ids before re-querying.
   - *Fix:* populate the aggregated documents in place
     (`Issue.populate(items, [...])`), which also preserves sort order.
   - *Added:* `sorts by priority rank (urgent first)` test.

2. **Session restore cleared a valid token (401 storm after reload).**
   - *Reproduce:* sign in, reload the page (or open a second tab) → dashboard
     stuck with `Missing or malformed Authorization header`.
   - *Cause:* React 18 StrictMode double-mounts effects; the first `/auth/me`
     request is aborted, its `.catch` unconditionally cleared localStorage.
   - *Fix:* only clear the token when the server responds 401; ignore aborts
     and transient network errors.
   - *Caught by:* E2E check 16–17 (mobile tab + reload persistence).

3. **Duplicate React keys + non-working assignee filter.**
   - *Reproduce:* React console warnings "unique key prop" on IssuesPage/Select.
   - *Cause:* `GET /api/users` returned `id` while every other resource (and
     the client's `UserSummary` type) uses `_id` — option keys/values were
     `undefined`.
   - *Fix:* made the users endpoint return `_id` for shape consistency.
   - *Verified:* option values now carry real ObjectIds; console clean.

4. **Backend tests hit the auth rate limiter (429).**
   - *Reproduce:* `npm test` in `server/` → 2 tests failed with 429.
   - *Cause:* the suite legitimately registers 25+ users quickly; the limiter
     is doing its job.
   - *Fix:* `skip: () => env.isTest` on both limiters (standard practice);
     production behavior unchanged.

5. **Duplicate Mongoose index warning on `users.email`.**
   - *Cause:* `unique: true` on the field **and** an explicit
     `schema.index({email:1},{unique:true})`.
   - *Fix:* removed the redundant declaration; startup log is clean.

6. **CORS 403 broke the app behind preview proxies (production-blocking).**
   - *Reproduce:* open the app via a sandbox preview host
     (`https://5173-xxxx.e2b.app`) and submit any form →
     `Origin … is not allowed by CORS` (403 on every API call).
   - *Cause:* the CORS middleware hard-rejected any origin not in the static
     `CORS_ORIGIN` allow-list. The Vite dev proxy forwards the browser's
     Origin header on same-origin `/api` calls, so proxied traffic looked
     "foreign" and was refused.
   - *Fix:* never reject on origin; in development/test reflect any origin; in
     production enforce the allow-list by withholding CORS headers (which is
     what actually protects browsers) instead of erroring.
   - *Guarded by:* `cors.test.ts` (6 regression tests incl. the exact preview
     origin), plus manual verification with the reproduced request (201 + reflected
     `Access-Control-Allow-Origin` where it previously returned 403) and a real
     browser register flow (success toast, zero error banners).

7. **Sandbox `/tmp` exhaustion caused mongod crashes and OOM thrashing.**
   - *Symptom:* intermittent test failures/skips ("Instance failed to start",
     `Mongod internal error (invariant() failure)`, whole-box freezes).
   - *Cause:* `/tmp` is a 992 MB RAM-backed tmpfs that had filled to 92%
     (orphaned `mongo-mem-*` data dirs from killed runs + a cloned checkout).
     WiredTiger asserts an invariant when its data dir cannot write, and the
     pinned tmpfs memory starved the rest of the system.
   - *Fix:* removed the orphaned dirs (freed ~900 MB); suite now completes in
     ~18 s. The test harness also allows 60 s for `mongod` startup.

## 4. Coverage of major workflows

| Workflow | API tests | UI tests | E2E |
|---|:---:|:---:|:---:|
| Register / login / session restore | ✅ | ✅ | ✅ |
| Create issue (validation) | ✅ | — | ✅ |
| Browse / filter / search / sort / paginate | ✅ | ✅ | ✅ |
| Edit issue + status transitions | ✅ | — | ✅ |
| Delete issue (confirm + cascade) | ✅ | ✅ (dialog) | ✅ |
| Comment thread (add/edit/delete/authz) | ✅ | — | ✅ |
| Dashboard statistics | ✅ | — | ✅ (visual) |
| Authorization (creator/assignee/stranger) | ✅ | — | — |
| Error handling (400/401/403/404/429/500) | ✅ | ✅ | ✅ (401) |

## 5. Limitations of the test suite

- No visual-regression testing (screenshot comparison); UI verified by
  assertions and human-reviewable captures.
- The E2E walkthrough covers the main journey but not every edge (e.g. label
  cap at 10 via UI, assignee-change authorization via UI) — those are covered
  by API tests.
- Rate limiting is disabled under `NODE_ENV=test`; its 429 behavior was
  verified manually in development mode, not by an automated test.
- `docker-compose.yml` could not be executed in this sandbox (no Docker);
  the identical services were verified natively instead.

## 6. Clean-checkout verification

A fresh `git clone` of the repository was built and tested in a separate
directory to verify the committed tree is complete:

- `server`: `npm ci` + `npm run build` — **passed**
- `client`: `npm ci` + `npm run build` — **passed**
- Re-running the backend suite in that clean checkout initially failed
  **environmentally**: the sandbox's RAM-backed `/tmp` tmpfs (992 MB) had
  filled with orphaned test-mongod data directories from earlier killed runs,
  which crashed the ephemeral test `mongod` at startup
  (`invariant() failure` / `ECONNREFUSED` — see bug 7 in §3). After clearing
  those directories the suite passes consistently (68/68 in ~25 s), including
  in a clean checkout. As a durable improvement, `setup.ts` allows a 60 s
  `mongod` startup timeout instead of the 10 s default.
