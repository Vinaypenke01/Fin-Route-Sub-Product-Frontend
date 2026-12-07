import { test, expect } from '@playwright/test';

test.describe('PWA installability & offline shell', () => {
  test('manifest loads, service worker activates, and landing page reloads offline', async ({ page, context }) => {
    await page.goto('/');

    // 1. Manifest link is present and valid
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBe('/manifest.webmanifest');

    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.short_name).toBe('FinRoute');
    expect(manifest.display).toBe('standalone');

    // 2. Service Worker registers and activates
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg?.active);
    });
    expect(swReady).toBe(true);

    // Reload once so the active SW controls the page
    await page.reload();
    const isControlled = await page.evaluate(() => Boolean(navigator.serviceWorker.controller));
    expect(isControlled).toBe(true);

    // 3. Verify no supabase.co URL is ever in CacheStorage
    const cacheKeysWithSupabase = await page.evaluate(async () => {
      const names = await caches.keys();
      const bad = [];
      for (const name of names) {
        const cache = await caches.open(name);
        const reqs = await cache.keys();
        for (const req of reqs) {
          if (req.url.includes('supabase.co')) bad.push(req.url);
        }
      }
      return bad;
    });
    expect(cacheKeysWithSupabase).toEqual([]);

    // 4. Go offline and reload: app shell still renders
    await context.setOffline(true);
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByRole('button', { name: /sign in/i }).first()).toBeVisible();

    // 5. While offline, a fetch to *.supabase.co must fail (network-only, never cached)
    const supabaseFetchFailed = await page.evaluate(async () => {
      try {
        await fetch('https://ubhwoicsjmxslggltvaa.supabase.co/rest/v1/health');
        return false;
      } catch {
        return true;
      }
    });
    expect(supabaseFetchFailed).toBe(true);

    await context.setOffline(false);
  });
});
