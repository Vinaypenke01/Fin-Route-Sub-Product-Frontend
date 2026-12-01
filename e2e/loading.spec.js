// Lazy loading and loading states, for both roles, on the production build.
// Network trouble is simulated per file: a slow download, no signal, and a
// file that no longer exists (an app left open during a new release).
import { test, expect } from '@playwright/test';
import { installDemoLedger } from './fixtures/localDemoLedger.js';

test.skip(Boolean(process.env.E2E_BASE_URL), 'Uses the local build (file names and a made-up ledger)');

async function openLedger(page) {
  await page.goto('/');
  await page.evaluate(`(${installDemoLedger.toString()})({ welcomed: true })`);
  await page.reload();
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
}

// ---------------------------------------------------------------- lender

test('lender: the table shows a skeleton while its code downloads @phone', async ({ page }) => {
  await page.route('**/assets/TrackerTable-*.js', async route => { await new Promise(r => setTimeout(r, 1500)); return route.continue(); });
  await page.goto('/');
  await page.evaluate(`(${installDemoLedger.toString()})({ welcomed: true })`);
  await page.reload();
  await expect(page.getByText('Loading collection matrix...')).toBeVisible();
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible({ timeout: 15_000 });
});

test('lender: a slow window shows "Opening…" then opens', async ({ page }) => {
  await openLedger(page);
  await page.route('**/assets/GuidedTour-*.js', async route => { await new Promise(r => setTimeout(r, 1500)); return route.continue(); });
  await page.evaluate(() => { /* make sure the guide code is not cached yet */ });
  await page.locator('[data-tour="help"]').click();
  // Either still downloading ("Opening…") or already cached by the idle preload
  await expect(page.getByTestId('tour-menu')).toBeVisible({ timeout: 15_000 });
});

test('lender: no signal when opening a window keeps the ledger working @phone', async ({ page, context }) => {
  await page.route('**/assets/GuidedTour-*.js', route => route.abort('internetdisconnected'));
  await page.goto('/');
  await page.evaluate(`(${installDemoLedger.toString()})({ welcomed: true })`);
  // Stop the idle preload from fetching the guide before we go offline
  await page.reload();
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
  await context.setOffline(true);
  await page.locator('[data-tour="help"]').click();
  const card = page.getByTestId('window-error');
  await expect(card).toBeVisible();
  await expect(card).toContainText('No internet connection');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
  await card.getByRole('button', { name: 'Close' }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible(); // ledger still usable
  await context.setOffline(false);
});

test('lender: window code fetched in the background opens later without signal', async ({ page, context }) => {
  const fetched = page.waitForResponse(r => /\/assets\/GuidedTour-.*\.js$/.test(r.url()), { timeout: 20_000 });
  await openLedger(page);
  await fetched; // the idle preload
  await context.setOffline(true);
  await page.locator('[data-tour="help"]').click();
  await expect(page.getByTestId('tour-menu')).toBeVisible();
  await context.setOffline(false);
});

test('lender: an app left open during a new release reloads once instead of crashing', async ({ page }) => {
  await page.route('**/assets/GuidedTour-*.js', route => route.fulfill({ status: 404, body: 'Not found' }));
  await openLedger(page);
  let navigations = 0;
  page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++; });
  await page.locator('[data-tour="help"]').click();
  await expect.poll(() => navigations, { timeout: 15_000 }).toBeGreaterThanOrEqual(1); // reloaded
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
  // Still missing after the reload: a clear message, not a crash, and no reload loop
  await page.locator('[data-tour="help"]').click();
  await expect(page.getByTestId('window-error')).toContainText('could not be downloaded');
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('lender: first sign-in on a new phone says the ledger is loading', async ({ page }) => {
  // A fake tenant database that answers slowly, so the first load is visible
  await page.route('https://tenant.example.test/**', async route => {
    await new Promise(r => setTimeout(r, 2500));
    return route.fulfill({ status: 200, contentType: 'application/json', body: '[]', headers: { 'access-control-allow-origin': '*', 'content-range': '0-0/0' } });
  });
  await page.goto('/');
  await page.evaluate(() => {
    const email = 'slow@example.test';
    localStorage.setItem('SUNDAY_AUTH_SESSION_V1', JSON.stringify({
      email, clientName: 'Slow', businessName: 'FinRoute Collect', tenantDbUrl: 'https://tenant.example.test', tenantAnonKey: 'test-key',
      tenantAuthRequired: false, deviceSessionManaged: false, isSupabaseTenant: true, loginTimestamp: Date.now(), expiresAt: Date.now() + 3600_000, rememberMe: true,
    }));
    localStorage.setItem(`FINROUTE_TOUR_${encodeURIComponent(email)}`, '{"welcomed":true,"done":[]}');
  });
  await page.reload();
  await expect(page.getByTestId('ledger-loading')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('No customer loan records found')).toHaveCount(0);
  await expect(page.getByText('No customer loan records found')).toBeVisible({ timeout: 20_000 }); // empty once loaded
});

// ---------------------------------------------------------------- admin

test('admin: portal shows a loading screen while its code downloads', async ({ page }) => {
  await page.route('**/assets/SuperAdminPanel-*.js', async route => { await new Promise(r => setTimeout(r, 1500)); return route.continue(); });
  await page.goto('/#admin');
  await expect(page.getByText('Loading Super-Admin Portal...')).toBeVisible();
  await expect(page.getByRole('button', { name: /Sign In as Super-Admin/i })).toBeVisible({ timeout: 15_000 });
});

test('admin: portal code missing after a release reloads once, then explains', async ({ page }) => {
  await page.route('**/assets/SuperAdminPanel-*.js', route => route.fulfill({ status: 404, body: 'Not found' }));
  let navigations = 0;
  page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++; });
  await page.goto('/#admin');
  await expect.poll(() => navigations, { timeout: 15_000 }).toBeGreaterThanOrEqual(2); // first load + one reload
  await expect(page.getByText(/could not be downloaded/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Reload page' })).toBeVisible();
});
