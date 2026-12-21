# IssueDeck

**Issue and task tracking for small development teams â€” built with the MERN stack.**

IssueDeck helps small software teams create, prioritise, assign and track bugs,
features and tasks in one place. It replaces scattered spreadsheets and chat
threads with a single, fast workspace: a live dashboard, powerful filtering and
search, per-issue comment threads, and clear ownership through assignment and
status tracking.

> **Submission for:** Software Developer Intern â€” Frigga Cloud Labs technical assessment
> **Developer:** VARSHITH REDDY (VARSHITHREDDYY6@GMAIL.COM)

---

## Table of contents

1. [Project name and description](#1-project-name-and-description)
2. [Features and functionality](#2-features-and-functionality)
3. [Technologies used](#3-technologies-used)
4. [Application architecture](#4-application-architecture)
5. [Setup and installation](#5-setup-and-installation)
6. [Running the application](#6-running-the-application)
7. [Screenshots and demonstration](#7-screenshots-and-demonstration)
8. [AI development experience (Code0)](#8-ai-development-experience-code0)
9. [Specific Code0 development activities](#9-specific-code0-development-activities)
10. [Developer details](#10-developer-details)
11. [Known limitations](#11-known-limitations)
12. [Future improvements](#12-future-improvements)

---

## 1. Project name and description

**IssueDeck** is a full-stack issue and task tracker designed for small
development teams (2â€“15 people) that need structure without heavyweight process.

**The problem it solves:** small teams often track bugs and tasks across chat
messages, spreadsheets and sticky notes. Work gets lost, priorities are unclear
and nobody knows what is overdue. IssueDeck gives the team one shared, always
current source of truth with just enough workflow â€” priorities, statuses, due
dates, assignment and discussion threads â€” to keep work moving.

**Why this project (engineering decision):** among the evaluated options
(expense tracker, job-application tracker, snippet manager, uptime monitor,
issue tracker), IssueDeck offered the strongest demonstration of practical
MERN development within the assessment window: real authentication,
relational data across three collections, non-trivial list queries
(filter + search + sort + pagination), aggregation-based reporting, and
authorization rules â€” while remaining fully implementable and testable in the
deadline. The result is a product-shaped application rather than a tutorial CRUD.

---

## 2. Features and functionality

### Accounts and security
- User registration with validation (name, email format, password length)
- JWT-based authentication (login, session restore across reloads)
- bcrypt password hashing; passwords never returned by the API
- Per-user authorization on issue updates, deletions and comment moderation
- Rate limiting on authentication endpoints and the general API
- Security headers (helmet), CORS allow-listing, safe error envelopes

### Issue tracking
- Create, view, edit and delete issues (bugs, features, tasks, chores)
- Four statuses: Open â†’ In Progress â†’ In Review â†’ Done
- Four priorities: Low, Medium, High, Urgent (rank-sorted, not alphabetical)
- Due dates with overdue highlighting
- Labels (up to 10 per issue) with chip-based editing
- Assignment to any workspace member
- Ownership rules: creator or assignee can edit; only the creator can delete

### Discussion
- Comment threads on every issue
- Comment authors can edit or delete their own comments
- Chronological thread with relative timestamps

### Discovery
- Debounced instant search across title, description and labels
  (regex-literal, injection-safe)
- Combined filters: status, priority, type, assignee
- Sorting: recently updated, newest, oldest, due date, priority rank
- Pagination with clear result counts
- Result counts and filter-aware empty states

### Dashboard
- Live statistics: total issues, open, in progress, overdue
- Breakdowns by status and priority (proportional bars)
- Due within the next 7 days; open work assigned to you
- Five most recently updated issues with full badges

### User experience
- Responsive layout (desktop sidebar â†’ mobile drawer navigation)
- Loading skeletons, empty states, success/error toasts, confirm dialogs
- Client-side validation mirroring server rules with inline field errors
- Consistent visual system: one type scale, one spacing scale, one color system
- Accessible basics: labels, roles, focus states, keyboard-dismissable dialogs

### Data persistence
- Genuine MongoDB persistence via Mongoose
- Indexed fields, schema-level validation, unique email constraint
- Data verified to survive full database restarts

---

## 3. Technologies used

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | **React 18** + **TypeScript** | UI components and application state |
| Frontend | **Vite 5** | Dev server, build tooling, API proxy |
| Frontend | **React Router 6** | Client-side routing and protected routes |
| Frontend | Native **Fetch** wrapper | Typed API client with auth + error handling |
| Frontend | CSS design system (no UI framework) | Coherent, dependency-light styling |
| Backend | **Node.js 20** + **Express 4** | HTTP API, middleware pipeline |
| Backend | **TypeScript** | Type-safe backend code |
| Backend | **Mongoose 8** | MongoDB ODM â€” schemas, validation, indexes |
| Database | **MongoDB 7** | Persistent storage |
| Validation | **Zod** (server) + mirrored TS validators (client) | Input validation at both ends |
| Auth | **jsonwebtoken** + **bcryptjs** | JWT sessions, password hashing |
| Security | **helmet**, **cors**, **express-rate-limit** | Headers, CORS (strict allow-list in production; permissive in dev), throttling |
| Testing | **Vitest** + **Supertest** | 56 backend API tests against real MongoDB |
| Testing | **Vitest** + **React Testing Library** | 24 frontend component/interaction tests |
| Testing | **Playwright (Chromium)** | 17-step E2E walkthrough + screenshots |
| Tooling | **tsx**, **tsc** | Dev runner, strict type-checking, builds |

---

## 4. Application architecture

```text
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”         â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚  React client (Vite)        â”‚         â”‚  Express API (Node.js)       â”‚
â”‚                             â”‚  HTTP   â”‚                              â”‚
â”‚  pages/  components/        â”‚ â”€â”€â”€â”€â”€â”€â–¶ â”‚  routes â†’ validators (Zod)   â”‚
â”‚  context/ hooks/            â”‚  JSON   â”‚        â†’ middleware (auth,   â”‚
â”‚  services/api.ts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¼â”€â”€â”€â”€â”€â”€â”€â”€â–¶â”‚          rate limit, errors) â”‚
â”‚  (fetch + JWT + errors)     â”‚ /api/*  â”‚        â†’ controllers         â”‚
â”‚                             â”‚ â—€â”€â”€â”€â”€â”€â”€ â”‚        â†’ services            â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜         â”‚        â†’ Mongoose models     â”‚
        Dev: Vite proxies /api          â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
        to localhost:5000                              â”‚ Mongoose
                                                       â–¼
                                            â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
                                            â”‚  MongoDB             â”‚
                                            â”‚  users / issues /    â”‚
                                            â”‚  comments            â”‚
                                            â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

### Request lifecycle (example: create an issue)

1. The `IssueFormPage` collects input and validates it client-side
   (`utils/validation.ts`) for instant feedback.
2. `services/api.ts` sends `POST /api/issues` with `Content-Type: application/json`
   and the `Authorization: Bearer <JWT>` header read from localStorage.
3. Express pipeline: `helmet` sets security headers â†’ `cors` checks the origin
   â†’ `express.json` parses the body (100 kB limit) â†’ rate limiter counts the
   request â†’ `requireAuth` verifies the JWT and loads the user â†’
   `validate(createIssueSchema)` (Zod) validates and coerces the body.
4. `issueController.createIssue` delegates to `issueService.createIssue`, which
   checks the assignee exists and writes the document through the `Issue` model.
5. The response returns `{ status: 'success', data: { issue } }` with populated
   user references; errors return `{ status: 'error', error: { message, code, details? } }`
   from the central error middleware with correct HTTP status codes.
6. The client updates state and shows a success toast; on failure it maps
   field-level `details` onto the form.

### Key design decisions

- **Service layer** between controllers and models: HTTP concerns stay in
  controllers, business rules (ownership checks, query building, cascading
  deletes) live in services and are directly unit-testable.
- **Consistent envelopes**: every response â€” success or error â€” follows one
  shape, so the client has a single parsing path.
- **Zod at the edge + Mongoose constraints at the core**: request validation
  rejects bad input early with field-level details; schema validation remains
  as the final guard for data integrity.
- **Priority sorting via aggregation**: 'urgent' must sort above 'high', which
  alphabetical order cannot do â€” a small `$switch`-based rank makes sorting
  correct without a denormalized field.
- **Regex search with escaping** (instead of `$text` indexes): gives
  substring matching that users expect, with metacharacters escaped to prevent
  injection and ReDoS-style abuse. Documented trade-off vs. text indexes below.
- **Auth as JWT (stateless)**: simple to run anywhere without a session store;
  refresh tokens are intentionally out of scope (see limitations).

Full details in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 5. Setup and installation

### Prerequisites

| Requirement | Version used | Notes |
|---|---|---|
| Node.js | 20.x (18+ works) | [nodejs.org](https://nodejs.org) |
| npm | 10.x | ships with Node |
| MongoDB | 7.x (6+ works) | local install, Docker, or MongoDB Atlas |
| Git | any recent | for cloning |

### Installation

```bash
# 1. Clone the repository (replace with your published repository URL)
git clone https://github.com/varshithreddyy6/issuedeck.git
cd issuedeck

# 2. Install backend dependencies
cd server
npm install

# 3. Install frontend dependencies
cd ../client
npm install
```

### Environment variables

The backend needs a `.env` file (never committed):

```bash
cd server
cp .env.example .env
# then edit .env â€” at minimum set a strong JWT_SECRET:
#   openssl rand -hex 32
```

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | runtime mode |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/issuedeck` | database connection |
| `JWT_SECRET` | *(required, â‰¥16 chars)* | JWT signing secret |
| `JWT_EXPIRES_IN` | `1d` | token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | allowed browser origins (comma-separated) |
| `RATE_LIMIT_MAX_REQUESTS` | `300` | per-window general API limit |
| `AUTH_RATE_LIMIT_MAX_REQUESTS` | `25` | per-window auth limit |

The frontend uses relative `/api` URLs (the Vite dev server proxies them to the
backend), so no frontend environment file is required.

---

## 6. Running the application

### Option A â€” local MongoDB

```bash
# Terminal 1: start MongoDB (any of these)
mongod --dbpath /path/to/data
# or: brew services start mongodb-community
# or: sudo systemctl start mongod

# Terminal 2: start the backend API
cd server
npm run dev          # http://localhost:5000

# Terminal 3: start the frontend
cd client
npm run dev          # http://localhost:5173
```

Open **http://localhost:5173**, register an account and start tracking issues.

### Option B â€” Docker Compose (MongoDB only, or full stack)

```bash
# Just the database
docker compose up -d mongo

# Or the complete stack (API + client + MongoDB)
docker compose up --build
```

### Option C â€” MongoDB Atlas (free tier)

Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas),
then set `MONGODB_URI` in `server/.env` to your Atlas connection string.

### Useful commands

| Command | Where | Purpose |
|---|---|---|
| `npm run dev` | server / client | dev servers with hot reload |
| `npm test` | server | 56 API tests (Vitest + Supertest) |
| `npm test` | client | 24 UI tests (Vitest + Testing Library) |
| `npm run build` | server / client | production build (`tsc` + `vite build`) |
| `npm run typecheck` | server / client | strict TypeScript check |
| `node scripts/seed-demo-data.mjs` | repo root | seed realistic demo data |
| `node scripts/e2e-walkthrough.mjs` | repo root* | Playwright E2E walkthrough |

\* The E2E script needs `playwright` installed (`npm i playwright && npx playwright install chromium`).

### Demo credentials (created by the seed script)

| Email | Password |
|---|---|
| `varshithreddyy6@gmail.com` | `SecurePass123` |
| `arushi@example.com` | `TestPass123` |

These are local demo accounts for evaluation convenience only.

---

## 7. Screenshots and demonstration

All screenshots are **genuine captures of the running application** taken with
the Playwright E2E walkthrough (see `screenshots/`).

| Screenshot | Shows |
|---|---|
| `screenshots/01-login.png` | Login page with brand panel |
| `screenshots/02-login-validation.png` | Inline validation on empty submit |
| `screenshots/03-dashboard.png` | Dashboard: stats, distributions, recent issues |
| `screenshots/04-issues-list.png` | Issue list with badges, filters, sorting |
| `screenshots/05-issues-search.png` | Debounced search narrowing results |
| `screenshots/06-new-issue-form.png` | Create-issue form with label chips |
| `screenshots/07-issue-detail.png` | Issue detail with metadata and comments |
| `screenshots/08-delete-confirm.png` | Destructive-action confirmation dialog |
| `screenshots/09-profile.png` | Profile page |
| `screenshots/10-not-found.png` | 404 page |
| `screenshots/11-mobile-dashboard.png` | Mobile responsive dashboard |
| `screenshots/12-mobile-drawer.png` | Mobile navigation drawer |

### Key views

**Dashboard** â€” live workload overview:

![IssueDeck dashboard](screenshots/03-dashboard.png)

**Issue list** â€” searchable, filterable, paginated:

![IssueDeck issue list](screenshots/04-issues-list.png)

**Issue detail** â€” full context with comment thread:

![IssueDeck issue detail](screenshots/07-issue-detail.png)

**Mobile** â€” responsive layout with drawer navigation:

![IssueDeck mobile](screenshots/11-mobile-dashboard.png)

**Demonstration:** the repository includes `scripts/e2e-walkthrough.mjs`, which
demonstrates the complete main user journey (login â†’ browse â†’ search â†’ create â†’
comment â†’ edit â†’ delete) against the running application. No hosted demo URL is
provided â€” see [Known limitations](#11-known-limitations) for the exact reason.

---

## 8. AI development experience (Code0)

The assessment requires use of the **Code0 VS Code extension**
([marketplace.visualstudio.com/items?itemName=frigga.code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0)).

### What was actually done (honest status)

The development environment available for this submission is a **headless Linux
sandbox without a desktop VS Code installation**. The following steps were
performed to install and operate Code0 for real (full log and evidence in
[`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md)):

1. **Downloaded** the official Code0 extension package (`frigga.code0` v2.3.5)
   from the Visual Studio Marketplace.
2. **Installed** it into a genuine VS Code extension host â€” `code-server` 4.96.4
   (VS Code 1.96.4) â€” with the IssueDeck workspace open.
3. **Resolved activation**: the workspace initially opened in Restricted Mode,
   which silently prevented the extension from loading. After trusting the
   workspace, Code0 **activated successfully** â€” its 20+ contributed commands
   appear in the Command Palette (evidence:
   `screenshots/code0-evidence/01-code0-commands-in-palette.png`).
4. **Invoked real commands**: `CodeZero: Open Chat` opened the Code0 chat view;
   `CodeZero: Sign In` launched Code0's genuine Frigga OAuth sign-in flow
   (`https://ai.frigga.cloud` with PKCE â€” evidence:
   `screenshots/code0-evidence/02-code0-signin-oauth-flow.png`).

### Unresolved requirement (disclosed honestly)

**The 3â€“5 documented AI-assisted development activities could not be completed
in this environment.** Code0's chat and indexing features require signing in to
a **Frigga account** (or an OpenRouter API key, or a signed-in `claude` / `codex`
/ `copilot` CLI). This sandbox has:

- no Frigga account session for the candidate,
- no OpenRouter API key,
- no authenticated coding-agent CLI,

and creating external accounts or entering the candidate's credentials without
authorization is not possible from this environment. **No Code0 conversations,
outputs or screenshots have been fabricated.** `docs/CODE0_USAGE.md` documents
the complete installation and verification trail and lists the five development
activities ready to be performed with Code0 once the candidate signs in from
their own VS Code â€” each tied to a real part of this codebase.

---

## 9. Specific Code0 development activities

Because of the sign-in constraint above, no completed AI-assisted activities are
claimed. [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md) provides:

- the exact, reproducible installation and activation procedure that was
  verified in this environment (with genuine screenshots and log excerpts),
- a prepared activity plan mapping **five concrete development activities**
  (architecture review, React component work, API review, Mongoose model work,
  test authoring) to specific files in this repository,
- a strict documentation template for recording real Code0 output, independent
  verification and outcomes once the activities are executed.

This is disclosed in line with the assessment's instruction: *"If it remains
inaccessible, clearly report this as an unresolved assessment requirement. Do
not falsely claim compliance."*

---

## 10. Developer details

**Name:** VARSHITH REDDY
**Email:** VARSHITHREDDYY6@GMAIL.COM

---

## 11. Known limitations

Honest disclosure of remaining limitations:

1. **Code0 AI activities incomplete** â€” as detailed in section 8/9: the
   extension is installed, activated and verified, but its AI-assisted
   workflows require a Frigga account sign-in that this environment cannot
   perform. This is the one mandatory assessment requirement left unresolved.
2. **No hosted live demo** â€” deployment requires hosting credentials
   (Render/Atlas/Vercel accounts) that are not available in this environment.
   The application is fully runnable locally with the instructions above; no
   demo URL is claimed.
3. **JWT access tokens only** â€” no refresh-token rotation; a logged-out or
   expired session requires signing in again (default lifetime: 1 day).
4. **Search uses escaped-regex matching** â€” ideal for small/medium datasets;
   for very large datasets a MongoDB text index or dedicated search engine
   would be more scalable.
5. **Workspace-wide visibility** â€” all signed-in users can view every issue
   (deliberate for small teams); there are no private projects or teams yet.
6. **Email delivery is not implemented** â€” registration does not send
   verification emails; the email is stored as the account identifier.
7. **Comment pagination is not implemented** â€” threads load in full (fine for
   small threads; would need paging for very long discussions).
8. **`docker-compose.yml` is provided but not verified in this sandbox** â€”
   Docker is unavailable here; the compose file follows standard patterns and
   the same services were verified running natively (MongoDB 7.0.14, Node 20).
9. **Automated tests skip rate limiting** (`skip` in test env) to allow bulk
   API testing; the limiter configuration itself is verified in development
   (returns 429 with the standard envelope when exceeded).

## 12. Future improvements

Planned enhancements (not implemented in this submission):

- Refresh tokens with rotation and logout-all-devices
- Teams/projects with per-project membership and visibility
- Email verification and password reset flows
- File attachments on issues (e.g. S3-compatible storage)
- Real-time updates via WebSockets
- Full-text search with MongoDB Atlas Search
- Activity audit log per issue
- Dark mode and user theme preferences
- i18n for additional languages
- CI pipeline (lint + typecheck + tests + build on every push)

---

## Repository structure

```text
issuedeck/
â”œâ”€â”€ client/                  # React + TypeScript + Vite frontend
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ components/      # layout/, ui/, shared building blocks
â”‚   â”‚   â”œâ”€â”€ pages/           # route-level pages
â”‚   â”‚   â”œâ”€â”€ context/         # Auth + Toast contexts
â”‚   â”‚   â”œâ”€â”€ services/        # typed API client
â”‚   â”‚   â”œâ”€â”€ styles/          # design tokens + component CSS
â”‚   â”‚   â”œâ”€â”€ types/           # shared domain types
â”‚   â”‚   â”œâ”€â”€ utils/           # formatting + validation helpers
â”‚   â”‚   â””â”€â”€ tests/           # Vitest + Testing Library tests
â”‚   â””â”€â”€ vite.config.ts       # dev proxy /api â†’ localhost:5000
â”œâ”€â”€ server/                  # Express + TypeScript + Mongoose API
â”‚   â”œâ”€â”€ src/
â”‚   â”‚   â”œâ”€â”€ config/          # env parsing, database connection
â”‚   â”‚   â”œâ”€â”€ controllers/     # HTTP adapters
â”‚   â”‚   â”œâ”€â”€ middleware/      # auth, validation, error handling
â”‚   â”‚   â”œâ”€â”€ models/          # Mongoose schemas (User, Issue, Comment)
â”‚   â”‚   â”œâ”€â”€ routes/          # route definitions + rate limiting
â”‚   â”‚   â”œâ”€â”€ services/        # business logic
â”‚   â”‚   â”œâ”€â”€ validators/      # Zod schemas
â”‚   â”‚   â”œâ”€â”€ utils/           # AppError, JWT, responses
â”‚   â”‚   â””â”€â”€ tests/           # Vitest + Supertest suite
â”‚   â””â”€â”€ .env.example
â”œâ”€â”€ scripts/                 # seed + E2E walkthrough scripts
â”œâ”€â”€ screenshots/             # genuine application captures
â”œâ”€â”€ docs/                    # architecture, API, testing, Code0, guide
â”œâ”€â”€ docker-compose.yml
â””â”€â”€ README.md
```

## Documentation

| Document | Contents |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design, modules, data flow, decisions |
| [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) | Every endpoint: params, responses, errors |
| [`docs/TESTING.md`](docs/TESTING.md) | Test strategy, commands, real results |
| [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md) | Honest Code0 installation + usage record |
| [`docs/IMPLEMENTATION_GUIDE.md`](docs/IMPLEMENTATION_GUIDE.md) | How it works, end to end + interview Q&A |
