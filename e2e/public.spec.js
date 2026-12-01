// Smoke tests that need no account. Safe to run against the live site.
import { test, expect } from '@playwright/test';

test('landing page loads without the PDF library @phone', async ({ page }) => {
  const scripts = [];
  page.on('request', r => { if (r.resourceType() === 'script') scripts.push(r.url()); });
  await page.goto('/');
  await expect(page.getByText('Partner Sign In').first()).toBeVisible();
  // The 900 kB PDF library must only load when a PDF is requested
  expect(scripts.some(u => u.includes('html2pdf'))).toBe(false);
});

test('no horizontal scrolling on a phone @phone', async ({ page }) => {
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('login screen: validation, forgot password, and a refused login', async ({ page }) => {
  await page.goto('/#login');
  await expect(page.getByRole('button', { name: /Sign In to Tracker/i })).toBeVisible();

  // Forgot password explains what to do
  await page.getByRole('button', { name: /Forgot password/i }).click();
  await expect(page.getByText(/Ask your FinRoute administrator/i)).toBeVisible();

  // Empty form is rejected on the device
  await page.getByRole('button', { name: /Sign In to Tracker/i }).click();
  await expect(page.getByText(/required/i).first()).toBeVisible();

  // Unknown account is refused (no ledger shown)
  await page.getByPlaceholder(/email/i).first().fill('nobody-e2e@example.invalid');
  await page.getByPlaceholder(/password/i).first().fill('not-a-real-password');
  await page.locator('input[type="checkbox"]').last().check(); // terms consent
  await page.getByRole('button', { name: /Sign In to Tracker/i }).click();
  await expect(page.locator('.bg-red-50').first()).toBeVisible();
  await expect(page.getByText(/All changes saved|Supabase DB/i)).toHaveCount(0);
});

test('admin login page is reachable', async ({ page }) => {
  await page.goto('/#admin');
  await expect(page.getByPlaceholder(/admin@/i).first()).toBeVisible();
});

test('landing page switches to Telugu and back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'తెలుగు' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('ఆదివారం వసూళ్ల లెడ్జర్');
  await expect(page.getByRole('button', { name: 'భాగస్వామి లాగిన్' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'EN' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The Sunday collection ledger');
});

// The website counter. Needs a build with the master project settings (the
// live or preview site), so it only runs when E2E_BASE_URL is set. The request
// is answered here, so test runs never add to the real numbers.
test('website counter: one visit per tab, contact press counted, nothing else sent', async ({ page }) => {
  test.skip(!process.env.E2E_BASE_URL, 'Local builds have no master project settings, so counting is off');
  const events = [];
  await page.route('**/functions/v1/track', route => {
    events.push(JSON.parse(route.request().postData() || '{}'));
    return route.fulfill({ status: 204 });
  });
  await page.addInitScript(() => localStorage.setItem('finroute_track_test', '1'));
  await page.goto('/?src=poster');
  await expect.poll(() => events.filter(e => e.event === 'visit').length).toBe(1);
  expect(events[0]).toMatchObject({ event: 'visit', page: 'landing', source: 'poster' });
  expect(Object.keys(events[0]).sort()).toEqual(['device', 'event', 'lang', 'page', 'source']); // no ids, no personal data

  await page.reload();
  await page.waitForTimeout(1500);
  expect(events.filter(e => e.event === 'visit')).toHaveLength(1); // same tab: counted once

  page.context().on('page', p => p.close().catch(() => {})); // the WhatsApp window
  await page.locator('#contact-name').fill('Test visitor');
  await page.getByRole('button', { name: /Send on WhatsApp/ }).click();
  await expect.poll(() => events.filter(e => e.event === 'contact_whatsapp').length).toBe(1);
  expect(JSON.stringify(events)).not.toContain('Test visitor');
});
