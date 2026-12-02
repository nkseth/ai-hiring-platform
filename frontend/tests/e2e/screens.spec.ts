import { test, expect, Page } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * HireFlow frontend screen test.
 *
 * Logs into the application with the provided credentials and visits every
 * known route. For each route it records console errors, page errors and the
 * final page title, then writes a JSON report and full-page screenshots.
 *
 * This test is intentionally exploratory: individual route errors are captured
 * in the report rather than failing the whole run, so we can see the health of
 * every screen in one pass.
 */

const TEST_EMAIL = process.env.TEST_EMAIL || 'a@hireflow.ai';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'M@ker1234';
const SCREEN_DIR = path.resolve(process.cwd(), 'test-results', 'screens');
const REPORT_PATH = path.resolve(process.cwd(), 'test-results', 'screen-test-report.json');

if (!fs.existsSync(SCREEN_DIR)) {
  fs.mkdirSync(SCREEN_DIR, { recursive: true });
}

// Public routes that do not require authentication.
const PUBLIC_ROUTES = [
  '/en',
  '/en/public/jobs',
  '/en/privacy',
  '/en/terms',
  '/en/join-organization',
  '/en/auth/sign-in',
  '/en/auth/sign-up',
  '/en/auth/forgot-password',
  '/en/auth/reset-password',
  '/en/payment/success',
  '/en/payment/cancelled'
];

// Authenticated dashboard routes.
const DASHBOARD_CORE_ROUTES = [
  '/en/dashboard/overview',
  '/en/dashboard/jobs',
  '/en/dashboard/screenings',
  '/en/dashboard/assessments',
  '/en/dashboard/questionnaires',
  '/en/dashboard/questions',
  '/en/dashboard/interview',
  '/en/dashboard/hiring-flow',
  '/en/dashboard/email-templates',
  '/en/dashboard/templates',
  '/en/dashboard/billing',
  '/en/dashboard/billing/subscriptions',
  '/en/dashboard/billing/credit-history',
  '/en/dashboard/billing/details',
  '/en/dashboard/profile',
  '/en/dashboard/integrations',
  '/en/dashboard/job-requests',
  '/en/dashboard/bulk-actions'
];

const DASHBOARD_ORG_ADMIN_ROUTES = [
  '/en/dashboard/organization',
  '/en/dashboard/organization/members',
  '/en/dashboard/organization/roles',
  '/en/dashboard/organization/details',
  '/en/dashboard/organization/invites',
  // Admin area – only works if the test account has the ADMIN role.
  '/en/dashboard/admin/admin-users',
  '/en/dashboard/admin/audit-logs',
  '/en/dashboard/admin/organization-health',
  '/en/dashboard/admin/system-health',
  '/en/dashboard/admin/admin-organizations',
  '/en/dashboard/admin/verification-requests',
  '/en/dashboard/admin/pipeline-failures',
  '/en/dashboard/admin/settings',
  '/en/dashboard/admin/coupons',
  '/en/dashboard/admin/roles',
  '/en/dashboard/admin/bulk-operations',
  '/en/dashboard/admin/candidate-debug'
];

// Dynamic pages – placeholders will likely show empty/error states,
// but they still exercise the route, layout and data fetching.
const DASHBOARD_DYNAMIC_ROUTES = [
  '/en/dashboard/jobs/1',
  '/en/dashboard/jobs/1/candidates',
  '/en/dashboard/assessments/1',
  '/en/dashboard/job-requests/1'
];

interface RouteResult {
  route: string;
  title: string;
  status: 'ok' | 'error' | 'unauthorized' | 'not-found' | 'timeout';
  httpStatus?: number;
  errors: string[];
  screenshotPath: string;
  durationMs: number;
}

async function login(page: Page): Promise<void> {
  await page.goto('/en/auth/sign-in', { waitUntil: 'networkidle', timeout: 30000 });

  // Ensure React has hydrated and the form handler is attached before
  // interacting with fields. This prevents the browser falling back to a
  // native GET form submission.
  await page.waitForSelector('#email', { state: 'visible', timeout: 10000 });
  await page.waitForSelector('button[type="submit"]', { state: 'visible', timeout: 10000 });

  await page.fill('#email', TEST_EMAIL);
  await page.fill('#password', TEST_PASSWORD);

  await page.click('button[type="submit"]');

  // Wait for any navigation away from the sign-in page.
  await page.waitForURL((url) => !url.pathname.includes('/auth/sign-in'), { timeout: 30000 });

  const url = page.url();
  expect(url).not.toContain('/auth/sign-in');
}

async function captureRoute(
  page: Page,
  route: string,
  options: { expectAuth?: boolean } = {}
): Promise<RouteResult> {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  const consoleHandler = (msg: any) => {
    if (msg.type() === 'error') {
      consoleErrors.push(`[console] ${msg.text()}`);
    }
  };
  const errorHandler = (err: Error) => {
    pageErrors.push(`[page] ${err.message}`);
  };

  page.on('console', consoleHandler);
  page.on('pageerror', errorHandler);

  const start = Date.now();
  let httpStatus: number | undefined;
  let status: RouteResult['status'] = 'ok';

  try {
    // Use 'domcontentloaded' for a good balance between speed and stability.
    const response = await page.goto(route, {
      waitUntil: 'domcontentloaded',
      timeout: 20000
    });
    httpStatus = response?.status();
    await page.waitForTimeout(800);

    if (httpStatus && httpStatus >= 500) {
      status = 'error';
    } else if (httpStatus === 404 || page.url().includes('/not-found')) {
      status = 'not-found';
    } else if (options.expectAuth && page.url().includes('/auth/sign-in')) {
      status = 'unauthorized';
    }
  } catch (err: any) {
    if (err.message?.includes('ERR_ABORTED')) {
      status = 'error';
      pageErrors.push(`[navigation] ${err.message}`);
    } else if (err.name === 'TimeoutError') {
      status = 'timeout';
      pageErrors.push(`[navigation] ${err.message}`);
    } else {
      status = 'error';
      pageErrors.push(`[navigation] ${err.message}`);
    }
  }

  const durationMs = Date.now() - start;

  page.off('console', consoleHandler);
  page.off('pageerror', errorHandler);

  const safeName = route.replace(/^\//, '').replace(/[^a-zA-Z0-9_-]/g, '_') || 'root';
  const screenshotPath = path.join(SCREEN_DIR, `${safeName}.png`);
  try {
    await page.screenshot({ path: screenshotPath, fullPage: true });
  } catch {
    // Ignore screenshot failures so the report still records the route.
  }

  const title = await page.title().catch(() => '');
  const allErrors = [...consoleErrors, ...pageErrors];

  return {
    route,
    title,
    status,
    httpStatus,
    errors: allErrors,
    screenshotPath,
    durationMs
  };
}

function writeReport(results: RouteResult[]) {
  fs.writeFileSync(REPORT_PATH, JSON.stringify(results, null, 2));
}

function mergeIntoReport(results: RouteResult[]) {
  const existing: RouteResult[] = fs.existsSync(REPORT_PATH)
    ? JSON.parse(fs.readFileSync(REPORT_PATH, 'utf8'))
    : [];
  const incomingRoutes = new Set(results.map((r) => r.route));
  const merged = [...existing.filter((r) => !incomingRoutes.has(r.route)), ...results];
  writeReport(merged);
  return merged;
}

function printSummary(results: RouteResult[]) {
  const failing = results.filter((r) => r.status !== 'ok' || r.errors.length > 0);
  console.log(`\n[summary] Routes tested: ${results.length}`);
  console.log(`[summary] Routes with issues: ${failing.length}`);
  for (const r of failing) {
    console.log(`  [${r.status}] ${r.route} – ${r.errors.length} error(s) – "${r.title}"`);
    for (const e of r.errors.slice(0, 2)) {
      console.log(`      • ${e.split('\n')[0].substring(0, 140)}`);
    }
    if (r.errors.length > 2) {
      console.log(`      ... and ${r.errors.length - 2} more`);
    }
  }
}

test.describe('HireFlow frontend screen test', () => {
  test('public routes render and report errors', async ({ page }) => {
    const results: RouteResult[] = [];

    for (const route of PUBLIC_ROUTES) {
      const result = await captureRoute(page, route);
      results.push(result);
      console.log(`[public] ${result.status.toUpperCase()} ${route} – ${result.errors.length} errors – "${result.title}"`);
    }

    writeReport(results);
    printSummary(results);

    // We only require that every route was visited and recorded.
    expect(results).toHaveLength(PUBLIC_ROUTES.length);
  });

  test('login with credentials reaches an authenticated area', async ({ page }) => {
    await login(page);
    console.log(`[login] OK – redirected to ${page.url()}`);
  });

  test('authenticated dashboard core routes', async ({ page }) => {
    const results: RouteResult[] = [];

    await login(page);

    for (const route of DASHBOARD_CORE_ROUTES) {
      const result = await captureRoute(page, route, { expectAuth: true });
      results.push(result);
      console.log(`[dashboard-core] ${result.status.toUpperCase()} ${route} – ${result.errors.length} errors – "${result.title}"`);
    }

    const merged = mergeIntoReport(results);
    printSummary(merged);
    expect(results).toHaveLength(DASHBOARD_CORE_ROUTES.length);
  });

  test('authenticated organization and admin routes', async ({ page }) => {
    const results: RouteResult[] = [];

    await login(page);

    for (const route of DASHBOARD_ORG_ADMIN_ROUTES) {
      const result = await captureRoute(page, route, { expectAuth: true });
      results.push(result);
      console.log(`[org-admin] ${result.status.toUpperCase()} ${route} – ${result.errors.length} errors – "${result.title}"`);
    }

    const merged = mergeIntoReport(results);
    printSummary(merged);
    expect(results).toHaveLength(DASHBOARD_ORG_ADMIN_ROUTES.length);
  });

  test('authenticated dynamic placeholder routes', async ({ page }) => {
    const results: RouteResult[] = [];

    await login(page);

    for (const route of DASHBOARD_DYNAMIC_ROUTES) {
      const result = await captureRoute(page, route, { expectAuth: true });
      results.push(result);
      console.log(`[dynamic] ${result.status.toUpperCase()} ${route} – ${result.errors.length} errors – "${result.title}"`);
    }

    const merged = mergeIntoReport(results);
    printSummary(merged);
    expect(results).toHaveLength(DASHBOARD_DYNAMIC_ROUTES.length);
  });
});
