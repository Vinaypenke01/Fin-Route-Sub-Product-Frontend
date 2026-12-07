import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  collectPrecacheUrls,
  computeCacheVersion,
  buildServiceWorkerSource,
  writeServiceWorker,
} from '../scripts/pwaSwBuilder.js';

describe('PWA Service Worker & Manifest', () => {
  it('validates public/manifest.webmanifest structure and icon files', () => {
    const manifestPath = path.resolve('public/manifest.webmanifest');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.short_name).toBe('FinRoute');
    expect(manifest.name).toBe('FinRoute Collect');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifest.icons) {
      const iconFile = path.resolve('public', icon.src.replace(/^\//, ''));
      expect(fs.existsSync(iconFile)).toBe(true);
      expect(fs.statSync(iconFile).size).toBeGreaterThan(100);
    }

    const appleIcon = path.resolve('public/pwa/apple-touch-icon-180.png');
    expect(fs.existsSync(appleIcon)).toBe(true);
  });

  it('collects app shell assets while excluding SuperAdminPanel, html2pdf, maps, and sw.js', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finroute-pwa-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'pwa'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'index.html'), '<html></html>');
      fs.writeFileSync(path.join(tmpDir, 'manifest.webmanifest'), '{}');
      fs.writeFileSync(path.join(tmpDir, 'html2pdf.bundle.min.js'), '// pdf');
      fs.writeFileSync(path.join(tmpDir, 'sw.js'), '// sw');
      fs.writeFileSync(path.join(tmpDir, '_redirects'), '/* /index.html 200');
      fs.writeFileSync(path.join(tmpDir, '_headers'), '/*');
      fs.writeFileSync(path.join(tmpDir, 'assets', 'index-abc.js'), '// main');
      fs.writeFileSync(path.join(tmpDir, 'assets', 'index-abc.js.map'), '{}');
      fs.writeFileSync(path.join(tmpDir, 'assets', 'SuperAdminPanel-xyz.js'), '// admin');
      fs.writeFileSync(path.join(tmpDir, 'assets', 'SuperAdminAnalytics-xyz.js'), '// analytics');
      fs.writeFileSync(path.join(tmpDir, 'pwa', 'icon-192.png'), 'png');

      const urls = collectPrecacheUrls(tmpDir);
      expect(urls).toContain('/');
      expect(urls).toContain('/index.html');
      expect(urls).toContain('/manifest.webmanifest');
      expect(urls).toContain('/assets/index-abc.js');
      expect(urls).toContain('/pwa/icon-192.png');

      expect(urls).not.toContain('/sw.js');
      expect(urls).not.toContain('/_redirects');
      expect(urls).not.toContain('/_headers');
      expect(urls).not.toContain('/html2pdf.bundle.min.js');
      expect(urls).not.toContain('/assets/index-abc.js.map');
      expect(urls.some((u) => /SuperAdmin/i.test(u))).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('generates a Service Worker that keeps *.supabase.co network-only and supports SKIP_WAITING', () => {
    const sw = buildServiceWorkerSource({
      precacheUrls: ['/', '/index.html', '/assets/app.js'],
      cacheVersion: 'abc1234',
      killSwitch: false,
    });

    expect(sw).toContain("url.hostname.endsWith('.supabase.co')");
    expect(sw).toContain("url.pathname.startsWith('/.netlify/functions/')");
    expect(sw).toContain("'/html2pdf.bundle.min.js'");
    expect(sw).toContain("'fonts.googleapis.com'");
    expect(sw).toContain("'fonts.gstatic.com'");
    expect(sw).toContain("event.data.type === 'SKIP_WAITING'");
    expect(sw).toContain('self.skipWaiting()');
  });

  it('generates a self-unregistering kill-switch Service Worker when killSwitch is true', () => {
    const sw = buildServiceWorkerSource({
      precacheUrls: ['/'],
      cacheVersion: 'abc1234',
      killSwitch: true,
    });

    expect(sw).toContain('KILL SWITCH ACTIVE');
    expect(sw).toContain('self.registration.unregister()');
    expect(sw).toContain('caches.delete');
    expect(sw).not.toContain("addEventListener('fetch'");
  });

  it('writes sw.js and produces deterministic cache versions', () => {
    const v1 = computeCacheVersion(['/', '/index.html'], '1234567');
    const v2 = computeCacheVersion(['/', '/index.html', '/assets/a.js'], '1234567');
    expect(v1).not.toBe(v2);

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'finroute-sw-write-'));
    try {
      fs.writeFileSync(path.join(tmpDir, 'index.html'), '<html></html>');
      const result = writeServiceWorker(tmpDir, { buildId: 'test123', killSwitch: false });
      expect(fs.existsSync(result.target)).toBe(true);
      const written = fs.readFileSync(result.target, 'utf8');
      expect(written).toContain(result.cacheVersion);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
