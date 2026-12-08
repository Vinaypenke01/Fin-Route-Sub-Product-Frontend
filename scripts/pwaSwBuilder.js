import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const EXCLUDED_EXACT = new Set([
  '/sw.js',
  '/html2pdf.bundle.min.js',
  '/favicon.svg',
  '/_redirects',
  '/_headers',
]);

/**
 * Recursively collect precacheable URLs from the built dist directory.
 * Excludes SuperAdminPanel chunks, html2pdf.bundle.min.js (runtime-cached),
 * source maps, and sw.js itself.
 */
export function collectPrecacheUrls(distDir) {
  const urls = new Set(['/']);

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      const rel = '/' + path.relative(distDir, fullPath).split(path.sep).join('/');
      if (EXCLUDED_EXACT.has(rel)) continue;
      if (rel.endsWith('.map')) continue;
      if (/SuperAdmin/i.test(rel)) continue;
      urls.add(rel);
    }
  }

  walk(distDir);
  return Array.from(urls).sort();
}

/**
 * Compute a deterministic short version hash from the precache URL list
 * and build id so any asset change triggers a Service Worker update.
 */
export function computeCacheVersion(precacheUrls, buildId = 'dev') {
  const hash = crypto
    .createHash('sha256')
    .update(String(buildId))
    .update('\n')
    .update(precacheUrls.join('\n'))
    .digest('hex')
    .slice(0, 10);
  return `${String(buildId).slice(0, 7)}-${hash}`;
}

/**
 * Generate the Service Worker JavaScript source.
 * When killSwitch is true, the SW clears all caches and unregisters itself.
 */
export function buildServiceWorkerSource({
  precacheUrls = ['/'],
  cacheVersion = 'v1',
  killSwitch = false,
} = {}) {
  if (killSwitch === true || killSwitch === 'true') {
    return `/* FinRoute Collect Service Worker — KILL SWITCH ACTIVE */
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) {
        client.navigate(client.url);
      }
    })()
  );
});
`;
  }

  const serializedUrls = JSON.stringify(precacheUrls, null, 2);
  const safeVersion = JSON.stringify(String(cacheVersion));

  return `/* FinRoute Collect Service Worker */
const CACHE_VERSION = ${safeVersion};
const PRECACHE_NAME = 'finroute-precache-' + CACHE_VERSION;
const RUNTIME_NAME = 'finroute-runtime-' + CACHE_VERSION;
const PRECACHE_URLS = ${serializedUrls};

const RUNTIME_FONT_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

function isNetworkOnlyRequest(url) {
  // Never cache Supabase API, Auth, Storage, or Edge Function traffic
  if (url.hostname === 'supabase.co' || url.hostname.endsWith('.supabase.co')) {
    return true;
  }
  // Never cache Netlify serverless functions
  if (url.origin === self.location.origin && url.pathname.startsWith('/.netlify/functions/')) {
    return true;
  }
  return false;
}

function isRuntimeCachedAsset(url) {
  if (url.origin === self.location.origin && url.pathname === '/html2pdf.bundle.min.js') {
    return true;
  }
  if (RUNTIME_FONT_HOSTS.has(url.hostname)) {
    return true;
  }
  return false;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== PRECACHE_NAME && key !== RUNTIME_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (isNetworkOnlyRequest(url)) {
    return;
  }

  // Runtime-cached heavy/external assets (html2pdf.bundle.min.js & Google Fonts)
  if (isRuntimeCachedAsset(url)) {
    event.respondWith(
      caches.open(RUNTIME_NAME).then(async (cache) => {
        const cached = await cache.match(request, { ignoreVary: true });
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && (response.ok || response.type === 'opaque')) {
            cache.put(request, response.clone());
          }
          return response;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // Ignore other cross-origin requests
  if (url.origin !== self.location.origin) {
    return;
  }

  // App-shell navigation: network-first with offline fallback to cached /index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            return response;
          }
        } catch {
          // Offline: fall through to cached shell
        }
        const cache = await caches.open(PRECACHE_NAME);
        return (await cache.match('/index.html')) || (await cache.match('/'));
      })()
    );
    return;
  }

  // Same-origin static assets: cache-first, falling back to network
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request);
    })
  );
});
`;
}

/**
 * Write dist/sw.js after Vite finishes bundling.
 */
export function writeServiceWorker(distDir, { buildId = 'dev', killSwitch = false } = {}) {
  const precacheUrls = collectPrecacheUrls(distDir);
  const cacheVersion = computeCacheVersion(precacheUrls, buildId);
  const source = buildServiceWorkerSource({ precacheUrls, cacheVersion, killSwitch });
  const target = path.join(distDir, 'sw.js');
  fs.writeFileSync(target, source, 'utf8');
  return { target, precacheUrls, cacheVersion, killSwitch: Boolean(killSwitch) };
}
