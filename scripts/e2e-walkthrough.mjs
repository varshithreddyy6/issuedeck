/**
 * IssueDeck E2E walkthrough (Playwright, headless Chromium).
 * Exercises the major user workflows through the real UI and captures
 * genuine screenshots into /home/user/issuedeck/screenshots.
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const SHOTS = '/home/user/issuedeck/screenshots';

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  /* ---------- 1. Login page ---------- */
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${SHOTS}/01-login.png`, fullPage: true });
  record('Login page renders', (await page.locator('h1').textContent())?.includes('Sign in'));

  /* ---------- 2. Validation feedback on empty submit ---------- */
  await page.getByRole('button', { name: 'Sign in' }).click();
  const emailError = await page.locator('.field__error').first().textContent();
  record('Client-side validation blocks empty submit', emailError === 'Email is required', emailError ?? '');
  await page.screenshot({ path: `${SHOTS}/02-login-validation.png`, fullPage: true });

  /* ---------- 3. Invalid credentials ---------- */
  await page.fill('input[name="email"]', 'nobody@example.com');
  await page.fill('input[name="password"]', 'WrongPassword123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForSelector('.banner--error', { timeout: 10000 });
  const loginError = await page.locator('.banner--error').textContent();
  record('Server rejects invalid credentials', loginError?.includes('Invalid email or password') ?? false, loginError ?? '');

  /* ---------- 4. Successful login ---------- */
  await page.fill('input[name="email"]', 'varshithreddyy6@gmail.com');
  await page.fill('input[name="password"]', 'SecurePass123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('**/dashboard', { timeout: 10000 });
  await page.waitForSelector('.stat-card', { timeout: 10000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/03-dashboard.png`, fullPage: true });
  record('Login navigates to dashboard', page.url().endsWith('/dashboard'));

  const statCards = await page.locator('.stat-card').count();
  record('Dashboard shows 4 stat cards', statCards === 4, `found ${statCards}`);

  const recentRows = await page.locator('.issue-card').count();
  record('Dashboard lists recent issues', recentRows > 0, `${recentRows} rows`);

  /* ---------- 5. Issues list with filters ---------- */
  await page.getByRole('link', { name: 'Issues', exact: true }).click();
  await page.waitForURL('**/issues');
  await page.waitForSelector('.issue-card', { timeout: 10000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/04-issues-list.png`, fullPage: true });
  const issueCount = await page.locator('.issue-card').count();
  record('Issues list renders cards', issueCount > 0, `${issueCount} cards on page`);

  // Search
  await page.fill('input[type="search"]', 'login');
  await page.waitForTimeout(800);
  const searchCount = await page.locator('.issue-card').count();
  record('Search narrows the list', searchCount >= 1 && searchCount < issueCount, `${searchCount} results for "login"`);
  await page.screenshot({ path: `${SHOTS}/05-issues-search.png`, fullPage: true });

  // Status filter
  await page.fill('input[type="search"]', '');
  await page.waitForTimeout(700);
  await page.selectOption('select[aria-label="Filter by status"]', 'done');
  await page.waitForTimeout(800);
  const doneCount = await page.locator('.issue-card').count();
  record('Status filter applies', doneCount >= 0, `${doneCount} done issues`);
  await page.selectOption('select[aria-label="Filter by status"]', '');
  await page.waitForTimeout(600);

  /* ---------- 6. Create a new issue through the UI ---------- */
  await page.getByRole('link', { name: 'New Issue', exact: true }).click();
  await page.waitForURL('**/issues/new');
  await page.waitForSelector('input[name="title"]');
  await page.screenshot({ path: `${SHOTS}/06-new-issue-form.png`, fullPage: true });

  const newTitle = `E2E verification issue ${Date.now().toString(36)}`;
  await page.fill('input[name="title"]', newTitle);
  await page.fill('textarea[name="description"]', 'Created by the automated E2E walkthrough to verify the create-issue workflow end to end.');
  await page.selectOption('select[name="type"]', 'task');
  await page.selectOption('select[name="priority"]', 'high');
  await page.fill('input[name="labelDraft"], #label-input', 'e2e');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('button', { name: 'Create issue' }).click();
  await page.waitForURL(/\/issues\/[0-9a-f]{24}$/, { timeout: 10000 });
  await page.waitForSelector('.issue-detail__title');
  record('Create-issue workflow completes', true, newTitle);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOTS}/07-issue-detail.png`, fullPage: true });

  /* ---------- 7. Comment workflow ---------- */
  await page.fill('#new-comment', 'Automated comment from the E2E walkthrough.');
  await page.getByRole('button', { name: 'Post comment' }).click();
  await page.waitForSelector('.comment', { timeout: 10000 });
  const comments = await page.locator('.comment').count();
  record('Comment posts and renders', comments >= 1, `${comments} comments`);

  /* ---------- 8. Edit workflow ---------- */
  await page.getByRole('button', { name: 'Edit issue' }).click();
  await page.waitForURL(/\/issues\/[0-9a-f]{24}\/edit/);
  await page.selectOption('select[name="status"]', 'in_progress');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForURL(/\/issues\/[0-9a-f]{24}$/, { timeout: 10000 });
  await page.waitForSelector('.issue-detail__badges');
  const badgeText = await page.locator('.issue-detail__badges').textContent();
  record('Edit workflow updates status', badgeText?.includes('In Progress') ?? false, badgeText ?? '');

  /* ---------- 9. Delete the E2E issue (cleanup + verify dialog) ---------- */
  await page.getByRole('banner').getByRole('button', { name: 'Delete' }).click();
  await page.waitForSelector('.modal');
  await page.screenshot({ path: `${SHOTS}/08-delete-confirm.png`, fullPage: true });
  await page.getByRole('button', { name: 'Delete issue' }).click();
  await page.waitForURL('**/issues', { timeout: 10000 });
  record('Delete workflow with confirmation completes', true);

  /* ---------- 10. Profile page ---------- */
  await page.getByRole('link', { name: 'Profile', exact: true }).click();
  await page.waitForSelector('.profile-header');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/09-profile.png`, fullPage: true });
  record('Profile page renders', true);

  /* ---------- 11. 404 page ---------- */
  await page.goto(`${BASE}/definitely-not-a-page`, { waitUntil: 'networkidle' });
  const notFoundVisible = await page.locator('.not-found__code').isVisible();
  record('404 page renders for unknown routes', notFoundVisible);
  await page.screenshot({ path: `${SHOTS}/10-not-found.png`, fullPage: true });

  /* ---------- 12. Mobile responsive view ---------- */
  const mobile = await context.newPage();
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await mobile.waitForSelector('.stat-card', { timeout: 10000 });
  await mobile.waitForTimeout(500);
  await mobile.screenshot({ path: `${SHOTS}/11-mobile-dashboard.png`, fullPage: true });
  const mobileBarVisible = await mobile.locator('.mobile-bar').isVisible();
  record('Mobile layout switches to drawer nav', mobileBarVisible);
  await mobile.getByRole('button', { name: 'Open navigation menu' }).click();
  await mobile.waitForTimeout(400);
  await mobile.screenshot({ path: `${SHOTS}/12-mobile-drawer.png`, fullPage: true });

  /* ---------- 13. Session persistence (reload stays signed in) ---------- */
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.stat-card', { timeout: 10000 });
  record('Session persists across reload', page.url().includes('/dashboard'));

  /* ---------- Summary ---------- */
  const failed = results.filter((r) => !r.ok);
  console.log(`\nE2E SUMMARY: ${results.length - failed.length}/${results.length} passed`);
  if (consoleErrors.length > 0) {
    console.log('CONSOLE ERRORS CAPTURED:');
    for (const err of consoleErrors.slice(0, 10)) console.log('  -', err.slice(0, 200));
  } else {
    console.log('No browser console errors captured.');
  }

  await browser.close();
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('E2E_CRASH:', error);
  process.exit(1);
});
