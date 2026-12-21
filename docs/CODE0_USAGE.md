# Code0 Usage Record — IssueDeck

**Extension:** Code0 / CodeZero AI IDE (`frigga.code0`, Visual Studio Marketplace)
**Requirement:** Software Developer Intern assessment — Frigga Cloud Labs
**Date of attempts:** 2026-12-20
**Developer:** VARSHITH REDDY (VARSHITHREDDYY6@GMAIL.COM)

> **Honest summary.** Code0 was genuinely downloaded from the Visual Studio
> Marketplace, installed into a real VS Code extension host, activated, and
> partially operated — its commands were invoked and its Frigga sign-in flow was
> launched. However, **the AI-assisted chat/indexing activities that the
> assessment asks to document require signing in to a Frigga account (or an
> OpenRouter key, or a signed-in Claude Code / Codex / Copilot CLI). None of
> those credentials exist in this development environment, and creating
> external accounts or entering the candidate's credentials without
> authorization is not possible from here.** Therefore **no Code0 conversations,
> outputs or verification results are claimed**, and this requirement is
> reported as **partially completed / unresolved** in the final assessment
> report. Nothing in this document is fabricated.

---

## 1. Environment constraints

The application was developed in a **headless Linux sandbox** (Debian 13,
Node 20) that has **no desktop VS Code installation and no display server**.
The assessment's recommended tool is a VS Code extension, so a genuine VS Code
extension host had to be provisioned headlessly first.

## 2. What was actually done (verified steps)

### Step 1 — Downloaded the official extension package

- Source: Visual Studio Marketplace gallery API,
  `publisher: frigga`, `extension: code0`, `version: 2.3.5`
- Artifact: `code0.vsix` (3.4 MB), unzipped and inspected: `main: ./dist/extension.js`,
  `engines.vscode: ^1.90.0`, `activationEvents: [onStartupFinished]`,
  22 contributed commands (Chat, Graph, Sign In, Indexing Status, …).
- This step is reproducible with:
  `curl -L https://marketplace.visualstudio.com/_apis/public/gallery/publishers/frigga/vsextensions/code0/2.3.5/vspackage -o code0.vsix`

### Step 2 — Provisioned a real VS Code extension host

- Installed **code-server 4.96.4** (open-source VS Code 1.96.4 in the browser),
  which runs the standard VS Code extension host.
- Verified installation log line:
  `Extracted extension to .../extensions/frigga.code0-2.3.5: frigga.code0`

### Step 3 — Installed Code0 into the extension host

```
code-server --install-extension code0.vsix
→ Extension 'code0.vsix' was successfully installed.
```

Opened the IssueDeck workspace (`/home/user/issuedeck`) in code-server.

### Step 4 — Diagnosed and resolved activation

- First launch: Code0 did **not** activate. The extension-host log showed only
  built-in extensions activating. Root cause: the workspace had opened in
  **Restricted Mode** (workspace-trust dialog), which blocks extensions that
  require workspace trust — visible in
  `screenshots/code0-evidence/03-workspace-trust-before-activation.png`.
- After clicking **"Yes, I trust the authors"**, the extension host restarted
  and **Code0 activated**: the Command Palette lists its contributed commands —
  evidence: `screenshots/code0-evidence/01-code0-commands-in-palette.png`
  (CodeZero: Chat, Graph, Sign In, Show Indexing Status, Connect OpenRouter,
  Add a Repository to Your Team's Graph, …).

### Step 5 — Invoked real Code0 commands

| Command invoked | Observed result |
|---|---|
| `CodeZero: Open Chat` | The Code0 chat view opened in the workbench (evidence: `screenshots/code0-evidence/04-code0-open-chat.png`). The chat requires a provider (Frigga account / OpenRouter key / agent CLI) before it can respond. |
| `CodeZero: Sign In` | Code0 launched its **genuine Frigga OAuth sign-in flow**: the workbench raised *"Do you want code-server to open the external website? `https://ai.frigga.cloud/?…code_challenge=S256&state=…`"* (PKCE authorization request) — evidence: `screenshots/code0-evidence/02-code0-signin-oauth-flow.png`. |
| `CodeZero: Show Indexing Status` | Invoked from the palette; no repository is registered to a team graph without a signed-in Frigga account, so no index output was produced. |

### Step 6 — Where it stopped, and why (re-verified 2026-12-21)

Completing the OAuth flow requires the candidate's own Frigga account
(email verification at `ai.frigga.cloud`). Alternatives listed by Code0 — an
OpenRouter API key, or a signed-in `claude` / `codex` / `copilot` CLI — are
equally unavailable in this sandbox. A second verification pass on 2026-12-21
confirmed the state is unchanged: the chat surface itself reports
**"Sign in to CodeZero to see your organisation's repositories."**,
no session/auth state exists anywhere in the environment, and the port-8484
VS Code preview (kept running precisely so the developer can sign in) has had
no human client connect. Per the assessment's own instruction
(*"Do not fabricate Code0 usage, conversations, screenshots, outputs or
verification results"*), **the AI-assisted development activities below could
not be executed here and are not claimed as completed.** The preview remains
live; the moment `CodeZero: Sign In` is completed in it, the five activities
will be executed and recorded here per §5.

## 3. Evidence inventory (in this repository)

| File | Shows |
|---|---|
| `screenshots/code0-evidence/03-workspace-trust-before-activation.png` | Initial state: workspace in Restricted Mode (why activation was blocked) |
| `screenshots/code0-evidence/01-code0-commands-in-palette.png` | Code0 activated — its commands listed in the Command Palette |
| `screenshots/code0-evidence/04-code0-open-chat.png` | `CodeZero: Open Chat` command executed |
| `screenshots/code0-evidence/02-code0-signin-oauth-flow.png` | `CodeZero: Sign In` launching the real Frigga OAuth flow |
| `screenshots/code0-evidence/05-code0-ready-for-signin.png` | Code0 active in the live port-8484 preview, ready for `CodeZero: Sign In` |
| `screenshots/code0-evidence/06-code0-chat-gate-state.png` | Chat gate on 2026-12-21: "Sign in to CodeZero…" — proof sign-in is still pending |

## 4. Prepared Code0 activity plan (to be executed with a signed-in account)

The five activities below are **planned, not claimed**. Each targets a real
part of this codebase and defines how the output must be independently
verified before being recorded. When executed, fill the template in §5.

### Activity 1 — Application architecture review
- **Objective:** Ask Code0 to inspect the IssueDeck structure
  (`server/src/{routes,controllers,services,models}`, `client/src/{pages,components,context}`)
  and suggest architecture improvements.
- **Verification:** implement only suggestions that survive independent review;
  run `npm run typecheck` and both test suites afterwards.

### Activity 2 — React component development
- **Objective:** Use Code0 to improve `client/src/pages/IssuesPage.tsx`
  (filters + debounced search + pagination) or `IssueDetailPage.tsx` (comment thread).
- **Verification:** `npm test` (client), manual walkthrough of the affected page
  at desktop and mobile widths.

### Activity 3 — Backend API review
- **Objective:** Ask Code0 to review `server/src/services/issue.service.ts`
  and `issue.validators.ts` for edge cases (empty updates, filter composition,
  sort semantics, injection safety).
- **Verification:** `npm test` (server) — especially the 22 issue-suite tests;
  curl the affected endpoints with invalid inputs.

### Activity 4 — MongoDB / Mongoose integration
- **Objective:** Use Code0 on `server/src/models/*.model.ts` — index strategy,
  schema validation, the cascade delete in `issue.service.deleteIssue`.
- **Verification:** check `explain()` plans for list queries; re-run the
  comments cascade test; confirm no Mongoose warnings at startup.

### Activity 5 — Testing and debugging
- **Objective:** Ask Code0 to add edge-case tests for the priority-rank sort
  (the bug fixed during development — see `docs/TESTING.md` §3.1).
- **Verification:** run `npx vitest run` in `server/`; confirm new tests fail
  when the fix is reverted.

## 5. Documentation template for future recorded activities

For each activity actually performed, record:

```markdown
### Activity N — <title>
- Date: YYYY-MM-DD
- Development objective: <problem or requirement>
- Code0 interaction: <command/panel used, prompt or task given>
- Assistance provided: <what Code0 produced — summary + key output>
- Independent verification: <how the output was checked (tests run, code reviewed)>
- Result: <accepted / modified / rejected, and why>
```

## 6. Compliance statement

| Assessment requirement | Status |
|---|---|
| Install Code0 VS Code extension | **Completed** — installed and activated (evidence above) |
| Use Code0 during development (3–5 activities) | **Not completed** — sign-in requires the candidate's Frigga account / OpenRouter key / agent CLI, none available in this environment |
| Document 3–5 genuine activities | **Not applicable until executed** — plan provided in §4; nothing fabricated |

No screenshots, conversations, outputs or verification results in this
repository were fabricated or simulated.
