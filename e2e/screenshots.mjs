// Walks the real production build in a headless browser and saves page
// screenshots. API answers come from e2e/fixtures/api.json, recorded from a
// real schedula-api seeded with its demo data (see e2e/record-api.mjs), and
// the browser clock is set to the moment they were recorded, so dates match.
//
// It is also a smoke test: a failed step, a browser error or an API call that
// has no recorded answer exits non-zero, so the GitHub job goes red.
//
//   npm run build && npm install --no-save playwright && npx playwright install chromium
//   node e2e/screenshots.mjs
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { key } from './api-key.mjs';

const ORIGIN = 'http://schedula.test';
const DIST = process.env.DIST ?? 'dist/schedula/browser';
const OUT_DIR = process.env.OUT_DIR ?? 'e2e/screenshots';
const fixtures = JSON.parse(
  await readFile(new URL('./fixtures/api.json', import.meta.url), 'utf8'),
);

const VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844 },
};
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const problems = [];

/** Serves the build from disk; unknown paths get index.html, like deploy/nginx.conf. */
async function serveApp(route) {
  const url = new URL(route.request().url());
  const file = normalize(join(DIST, decodeURIComponent(url.pathname)));
  const isFile = file.startsWith(normalize(DIST)) && existsSync(file) && statSync(file).isFile();
  const path = isFile ? file : join(DIST, 'index.html');
  await route.fulfill({
    status: 200,
    contentType: TYPES[extname(path)] ?? 'application/octet-stream',
    body: await readFile(path),
  });
}

/** Answers /api/v1/* from the recorded fixtures. */
async function serveApi(route) {
  const request = route.request();
  const url = new URL(request.url());
  const path = url.pathname.replace(/^\/api\/v1/, '');
  let k = key(request.method(), path, Object.fromEntries(url.searchParams));
  if (request.method() === 'POST' && path === '/auth/login') {
    const email = JSON.parse(request.postData() ?? '{}').email ?? '';
    k += email.startsWith('admin@') ? ' #admin' : ' #customer';
  }
  const answer = fixtures.entries[k];
  if (!answer) {
    problems.push(`no recorded API answer for ${k}`);
    await route.fulfill({ status: 404, json: { message: `Not recorded: ${k}` } });
    return;
  }
  await route.fulfill({ status: answer.status, json: answer.body });
}

async function openPage(browser, viewport, colorScheme = 'light') {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    colorScheme,
    timezoneId: 'UTC', // the API's business time zone (config/app.php)
  });
  await context.clock.setFixedTime(new Date(fixtures.recordedAt));
  await context.route(`${ORIGIN}/api/v1/**`, serveApi);
  await context.route(
    (url) => url.origin === ORIGIN && !url.pathname.startsWith('/api/'),
    serveApp,
  );
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`page error: ${err.message}`));
  return { context, page };
}

/** The "Book <service>" button on each service card. The header nav has a bare "Book" link, so look only inside <main>. */
function serviceBookLinks(page) {
  return page.locator('main').getByRole('link', { name: /^Book \S/ });
}

async function shot(page, name) {
  const file = join(OUT_DIR, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`saved ${file}`);
}

async function signIn(page, email) {
  await page.goto(`${ORIGIN}/login`);
  await page.getByRole('heading', { name: 'Sign in' }).waitFor();
  await page.getByLabel('Email').fill(email);
  // The fixtures answer any password; this one is made up per run.
  await page.getByLabel('Password').fill(`pw-${Date.now()}`);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function bookingFlow(browser) {
  const { context, page } = await openPage(browser, VIEWPORTS.desktop);

  await page.goto(`${ORIGIN}/`);
  await page.getByRole('heading', { name: 'Book your next appointment' }).waitFor();
  await serviceBookLinks(page).first().waitFor();
  await shot(page, '01-services');

  await serviceBookLinks(page).first().click();
  await page.getByRole('heading', { name: /Who would you like for/ }).waitFor();
  await shot(page, '02-choose-person');

  await page.getByRole('link', { name: 'See times' }).first().click();
  await page.getByRole('heading', { name: '1. Pick a time' }).waitFor();
  // Today has no free times left at the recorded hour; the next day does.
  await page.getByRole('tab').nth(1).click();
  await page.getByRole('option').first().click();
  await page.getByLabel('Name').fill('Demo Guest');
  await page.getByLabel('Email').fill('guest@example.com');
  await shot(page, '03-pick-a-time');

  await page.getByRole('button', { name: /^Book / }).click();
  await page.getByRole('heading', { name: "You're booked" }).waitFor();
  await shot(page, '04-booked');

  await context.close();
}

async function customerFlow(browser) {
  const { context, page } = await openPage(browser, VIEWPORTS.desktop);
  await signIn(page, 'customer@demo.com');
  await page.waitForURL(`${ORIGIN}/`);
  await page.goto(`${ORIGIN}/my/appointments`);
  await page.getByRole('heading', { name: 'My appointments' }).waitFor();
  await page.locator('li.appointment').first().waitFor();
  await shot(page, '05-my-appointments');
  await context.close();
}

async function adminFlow(browser) {
  const { context, page } = await openPage(browser, VIEWPORTS.desktop);
  await signIn(page, 'admin@demo.com');
  await page.waitForURL(`${ORIGIN}/admin`);
  await page.getByText('Today').first().waitFor();
  await shot(page, '06-admin-dashboard');

  await page.getByRole('link', { name: 'Appointments', exact: true }).click();
  await page.getByRole('heading', { name: 'Appointments' }).waitFor();
  await page.locator('table tbody tr, .appointment').first().waitFor();
  await shot(page, '07-admin-appointments');

  await page.getByRole('link', { name: 'Employees', exact: true }).click();
  await page.getByRole('heading', { name: 'Employees' }).waitFor();
  await page.getByRole('link', { name: 'Hours' }).first().waitFor();
  await shot(page, '08-admin-employees');

  await page.getByRole('link', { name: 'Hours' }).first().click();
  await page.waitForURL(/\/admin\/employees\/\d+$/);
  await page.getByRole('heading').first().waitFor();
  await page.waitForLoadState('networkidle');
  await shot(page, '09-admin-working-hours');

  await page.getByRole('link', { name: 'Services', exact: true }).click();
  await page.getByRole('heading', { name: 'Services' }).waitFor();
  await page.getByText('Haircut').first().waitFor();
  await shot(page, '10-admin-services');

  await context.close();
}

async function mobileAndDark(browser) {
  const mobile = await openPage(browser, VIEWPORTS.mobile);
  await mobile.page.goto(`${ORIGIN}/`);
  await serviceBookLinks(mobile.page).first().waitFor();
  await shot(mobile.page, 'mobile-01-services');
  await mobile.page.goto(`${ORIGIN}/book/1/1`);
  await mobile.page.getByRole('heading', { name: '1. Pick a time' }).waitFor();
  await mobile.page.getByRole('tab').nth(1).click();
  await mobile.page.getByRole('option').first().waitFor();
  await shot(mobile.page, 'mobile-02-pick-a-time');
  await mobile.context.close();

  const dark = await openPage(browser, VIEWPORTS.desktop, 'dark');
  await signIn(dark.page, 'admin@demo.com');
  await dark.page.waitForURL(`${ORIGIN}/admin`);
  await dark.page.getByText('Today').first().waitFor();
  await shot(dark.page, 'dark-admin-dashboard');
  await dark.context.close();
}

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
try {
  await bookingFlow(browser);
  await customerFlow(browser);
  await adminFlow(browser);
  await mobileAndDark(browser);
} catch (err) {
  problems.push(`step failed: ${err.message}`);
} finally {
  await browser.close();
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('page flow OK');
