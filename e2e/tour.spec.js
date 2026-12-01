// Guided tour, on a made-up ledger kept only in the browser (no database):
// the tour must find its targets, change nothing, block taps, and put the app
// back exactly as it was when it ends.
import { test, expect } from '@playwright/test';
import { installDemoLedger } from './fixtures/localDemoLedger.js';

const CACHE_KEY = `FINROUTE_DATA_${encodeURIComponent('tour-demo@example.test')}`;

async function openDemo(page, { welcomed = true, language = 'en' } = {}) {
  // The app reads storage when it starts: load once, put the demo in, reload.
  await page.goto('/');
  await page.evaluate(`(${installDemoLedger.toString()})({ welcomed: ${welcomed} })`);
  await page.evaluate(l => localStorage.setItem('finroute_preferred_language', l), language);
  await page.reload();
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
}

/** Runs the open tour to the end; returns the step titles it showed. */
async function runToEnd(page) {
  const titles = [];
  await expect(page.getByTestId('tour-card')).toBeVisible();
  for (let i = 0; i < 80; i++) {
    const card = page.getByTestId('tour-card');
    if (!(await card.isVisible().catch(() => false))) break;
    titles.push(await card.locator('#tour-step-title').innerText());
    const progress = await page.getByTestId('tour-progress').innerText();
    await page.getByTestId('tour-next').click();
    // Wait for the next step (or the end) before tapping again
    await expect(async () => {
      const gone = (await page.getByTestId('tour-card').count()) === 0;
      const moved = !gone && (await page.getByTestId('tour-progress').innerText()) !== progress;
      expect(gone || moved).toBe(true);
    }).toPass({ timeout: 10_000 });
  }
  await expect(page.getByTestId('tour-card')).toHaveCount(0);
  return titles;
}

test('first sign-in offers the tour once; "Not now" is remembered @phone', async ({ page }) => {
  await openDemo(page, { welcomed: false });
  await expect(page.getByTestId('tour-welcome')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByTestId('tour-welcome')).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(3500);
  await expect(page.getByTestId('tour-welcome')).toHaveCount(0);
});

test('full tour: every step shows, nothing is sent or changed, app restored @phone', async ({ page }) => {
  const writes = [];
  page.on('request', r => {
    if (r.method() !== 'GET' || !r.url().startsWith(new URL(page.url() || 'http://localhost').origin)) writes.push(`${r.method()} ${r.url()}`);
  });
  await openDemo(page);
  const before = await page.evaluate(k => localStorage.getItem(k), CACHE_KEY);

  await page.locator('[data-tour="help"]').click();
  await expect(page.getByTestId('tour-menu')).toBeVisible();
  await page.getByRole('button', { name: /Full tour/ }).click();
  const titles = await runToEnd(page);

  // Steps that need the tenant database (History, Periods, My data) are skipped here.
  expect(titles.length).toBeGreaterThan(30);
  for (const t of ['Welcome to FinRoute Collect', 'Add Village Row', 'Delete Week', 'Download PDF', 'Export CSV', 'Logout', 'Entering a payment', 'The new customer form', 'Net cash in hand', 'The archive', 'Sign out']) {
    expect(titles).toContain(t);
  }
  expect(writes.filter(w => !w.startsWith('GET'))).toEqual([]);
  expect(await page.evaluate(k => localStorage.getItem(k), CACHE_KEY)).toBe(before);
  // Back on the ledger, no window left open
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
  await expect(page.locator('[data-tour="add-customer-form"]')).toHaveCount(0);
  // Finished chapters get a tick
  await page.locator('[data-tour="help"]').click();
  await expect(page.getByTestId('tour-chapter-ledger').getByLabel('Done')).toBeVisible();
});

test('taps on the page are blocked while a step is shown', async ({ page }) => {
  await openDemo(page);
  await page.locator('[data-tour="help"]').click();
  await page.getByTestId('tour-chapter-ledger').click();
  // Go to the "Entering a payment" step
  for (let i = 0; i < 12; i++) {
    if ((await page.locator('#tour-step-title').innerText()) === 'Entering a payment') break;
    await page.getByTestId('tour-next').click();
    await page.waitForTimeout(150);
  }
  await expect(page.locator('#tour-step-title')).toHaveText('Entering a payment');
  const box = await page.getByTestId('tour-spotlight').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  // No cell editor opened under the tour
  await expect(page.locator('[data-tour="payment-cell"] input')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tour-card')).toHaveCount(0);
});

test('Exit inside a window closes the window and the tour', async ({ page }) => {
  await openDemo(page);
  await page.locator('[data-tour="help"]').click();
  await page.getByTestId('tour-chapter-adding').click();
  await page.getByTestId('tour-next').click();
  await expect(page.locator('#tour-step-title')).toHaveText('The new customer form');
  await expect(page.locator('[data-tour="add-customer-form"]')).toBeVisible();
  await page.getByRole('button', { name: 'Exit tour' }).click();
  await expect(page.getByTestId('tour-card')).toHaveCount(0);
  await expect(page.locator('[data-tour="add-customer-form"]')).toHaveCount(0);
});

test('the archive chapter switches tab and comes back', async ({ page }) => {
  await openDemo(page);
  await page.locator('[data-tour="help"]').click();
  await page.getByTestId('tour-chapter-renewals').click();
  await page.getByTestId('tour-next').click();
  await expect(page.locator('#tour-step-title')).toHaveText('The archive');
  await expect(page.locator('[data-tour="archive-table"]')).toBeVisible();
  await page.getByTestId('tour-next').click();
  await expect(page.getByTestId('tour-card')).toHaveCount(0);
  await expect(page.locator('[data-tour="payment-cell"]').first()).toBeVisible();
});

test('the tour speaks Telugu when the app is in Telugu', async ({ page }) => {
  await openDemo(page, { language: 'te' });
  await page.locator('[data-tour="help"]').click();
  await page.getByTestId('tour-chapter-welcome').click();
  await expect(page.locator('#tour-step-title')).toHaveText('FinRoute Collect కు స్వాగతం');
});
