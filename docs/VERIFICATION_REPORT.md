# IssueDeck — Verification & Compliance Report

**Project:** IssueDeck — collaborative issue tracking (Frigga Cloud Labs Software Developer Intern assessment)
**Developer:** VARSHITH REDDY (VARSHITHREDDYY6@GMAIL.COM)
**Report date:** 2026-12-21 (final verification pass)
**Repository:** `/home/user/issuedeck` — git `main`, 13 commits

---

## A. Features implemented

| Feature | Status | Evidence |
|---|---|---|
| JWT auth (register/login/me) | ✅ complete | `auth.test.ts`, E2E 1–3 |
| Issue CRUD + validation | ✅ complete | `issues.test.ts`, E2E 4–7 |
| Comments + activity log | ✅ complete | `comments.test.ts`, E2E 8 |
| Filtering, search, sort, pagination | ✅ complete | `issues.test.ts`, E2E 5 |
| Dashboard statistics | ✅ complete | `stats.test.ts`, E2E 9 |
| Responsive UI + mobile drawer | ✅ complete | E2E 16–17, screenshots 11–12 |
| MongoDB persistence | ✅ verified | across restarts (8/8 issues survived) |

## B. Technologies used

MERN, all four meaningfully: **MongoDB** (real server + schema design + aggregation), **Express** (15 endpoints), **React** (SPA, hooks, context, charts), **Node.js** (TypeScript server + build tooling). Docker compose files included (untested — no Docker in the sandbox; documented).

## C. Verification performed (all real runs, final pass 2026-12-21)

| Layer | Result | Command |
|---|---|---|
| Backend unit/integration | **68/68** (6 files) | `cd server && MONGOMS_SYSTEM_BINARY=… npm test` |
| Frontend unit | **24/24** (3 files) | `cd client && npx vitest run` |
| End-to-end browser | **17/17** | Playwright walkthrough (`scripts/e2e-walkthrough.mjs`) |
| Type checks | ✅ clean | `tsc --noEmit` (both sides) |
| Production builds | ✅ clean | Vite build; `tsc` build |
| Total automated checks | **109 passed** | |
| Secrets scan | ✅ clean | no `.env`/keys/tokens tracked; full git history scanned |

## D. Bugs found, fixed and re-verified

1. Priority-sort CastError (aggregate + populate) — `issue.service.ts`
2. StrictMode double-effect cleared fresh JWTs — `AuthContext.tsx`
3. `/users` projected `id` instead of `_id` — `user.controller.ts`
4. Rate limiter blocked bulk test traffic (by design) — skip in test env
5. Duplicate Mongoose index on `users.email` — removed redundant declaration
6. **CORS 403 broke the app behind preview/proxy deployments** (reported from
   live preview, 2026-12-21): proxied same-origin traffic was hard-rejected.
   Fixed: dev/test reflect any origin; production enforces `CORS_ORIGIN` by
   withholding headers (never 403). Guarded by 12 CORS regression tests
   (6 dev + 6 production) and verified live (register flow via the preview
   URL: success toast, zero error banners).
7. Sandbox `/tmp` (992 MB tmpfs) exhaustion crashed test `mongod`
   (invariant failure / OOM) — cleared ~900 MB of orphaned debris; suite
   now runs in ~25 s.

### Production CORS security verification (reviewer check, 2026-12-21)

Run against a genuine production build (`NODE_ENV=production`, `dist/`):

| Case | Result |
|---|---|
| Listed origin (`CORS_ORIGIN`) | `Access-Control-Allow-Origin: <exact>` + `Allow-Credentials: true` |
| Non-listed (hostile) origin | **No CORS headers at all**; request processed (200) — not a CORS 403 |
| No `Origin` (curl, server-to-server) | Allowed |
| `/api/issues` without token, listed origin | `401 UNAUTHORIZED` |
| `/api/issues` without token, hostile origin | `401 UNAUTHORIZED` |

CORS grants browser access only to explicitly trusted origins; authentication
and authorization are enforced independently of origin in every case.

## E. Code0 status (honest)

**Requirement: 5 genuine AI-assisted development activities — INCOMPLETE (0/5
claimed).** The CodeZero extension (frigga.code0 2.3.5) is installed, activated
and working in the VS Code environment (evidence:
`screenshots/code0-evidence/01–06`), but the AI chat is gated on Frigga account
sign-in. Verified state on 2026-12-21: chat surface reports
**"Sign in to CodeZero to see your organisation's repositories."**
(`06-code0-chat-gate-state.png`); no session/auth state exists anywhere in the
environment; the port-8484 VS Code preview has had **no human client connect**
(server log). No activities will be fabricated. The moment `CodeZero: Sign In`
is completed in the 8484 preview, the 5 planned activities (architecture
review → client feature → backend endpoint → DB query → testing/debugging)
will be executed, verified, and documented per-activity in
`docs/CODE0_USAGE.md` (template and plan already prepared there).

## F. Deployment status

Local full stack running and verified live: mongod (27017), API (5000),
Vite dev server (5173). Registration workflow verified through the actual
preview URL after the CORS fix. Docker compose files provided but untested
(no Docker in sandbox) — stated in README.

## G. Repository status

The clean submission repository is on the `main` branch.

Public GitHub repository: https://github.com/varshithreddyy6/issuedeck

- Visibility: Public.
- Publication: successful on 2026-12-21.
- Initial commit: `8fd02bc` (`chore: prepare IssueDeck assessment submission`).
- The initial push uploaded 124 files and established `origin/main` tracking.
- The clean submission copy has a new Git history; it does not include the earlier sandbox development history.

## H. Remaining issues / limitations

1. **Code0 requirement incomplete:** 0 of the required 5 genuine AI-assisted development activities have been completed. The extension was installed and activated, but its assistant remained gated on authentication. See `docs/CODE0_USAGE.md`.
2. **Windows test execution limitation:** Windows Application Control blocked the Rollup native module. The Windows backend test suite and frontend production build could not be completed.
3. **Windows runtime not verified:** MongoDB was not installed during the final Windows copy checks, and a full-stack Windows walkthrough was not performed.
4. Docker Compose was not tested in the original development environment because Docker was unavailable.
5. No hosted live demo is included.

## I. Final readiness assessment

| Requirement | Status |
|---|---|
| Full-stack MERN application | Implemented in the development environment |
| Validation and error handling | Implemented and covered by recorded tests |
| Linux development-environment automated checks | 109 recorded passing checks: 68 backend, 24 frontend, 17 E2E |
| Windows backend and frontend TypeScript checks | Passed |
| Windows backend TypeScript build | Passed |
| Windows backend tests and frontend production build | Blocked by Windows Application Control |
| Professional documentation and screenshots | Included |
| Production CORS hardening | Implemented and covered by recorded regression tests |
| Code0 five genuine activities | Incomplete (0/5) |
| Public GitHub repository | Published |
| Submission email | Not sent |

## J. Additional Windows copy verification (2026-12-21)

The clean submission copy was checked on Windows using Node.js 24.19.0 and npm 11.17.0.

- Backend TypeScript typecheck: passed.
- Frontend TypeScript typecheck: passed.
- Backend TypeScript production compilation: passed.
- Backend Vitest startup: blocked before tests ran because Windows Application Control blocked `rollup.win32-x64-msvc.node` (`ERR_DLOPEN_FAILED`).
- Frontend production build: blocked by the same Rollup native-module restriction.
- MongoDB was uninstalled before this verification, so a Windows full-stack runtime test was not performed.

The Linux test results documented in sections A-F are results from the original development environment. They should not be interpreted as Windows test results.
