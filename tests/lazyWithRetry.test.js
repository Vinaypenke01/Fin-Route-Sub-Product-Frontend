import { describe, it, expect, vi } from 'vitest';
import { loadWithRetry, isChunkLoadError, ScreenLoadError } from '../src/utils/lazyWithRetry';

const chunkErr = () => new TypeError('Failed to fetch dynamically imported module: https://x/assets/GuidedTour-abc.js');
const env = (over = {}) => ({ offline: () => false, reload: vi.fn(), canReload: () => true, markReload: vi.fn(), pause: 0, ...over });

describe('loadWithRetry', () => {
  it('returns the module when it loads', async () => {
    await expect(loadWithRetry(async () => ({ default: 'ok' }), env())).resolves.toEqual({ default: 'ok' });
  });

  it('a brief signal drop: the second try works', async () => {
    let n = 0;
    const f = async () => { n++; if (n === 1) throw chunkErr(); return { default: 'ok' }; };
    const e = env();
    await expect(loadWithRetry(f, e)).resolves.toEqual({ default: 'ok' });
    expect(e.reload).not.toHaveBeenCalled();
  });

  it('a new release (file gone, online): reloads the page once', async () => {
    const e = env();
    const p = loadWithRetry(async () => { throw chunkErr(); }, e);
    await new Promise(r => setTimeout(r, 10));
    expect(e.markReload).toHaveBeenCalledTimes(1);
    expect(e.reload).toHaveBeenCalledTimes(1);
    let settled = false;
    p.then(() => { settled = true; }, () => { settled = true; });
    await new Promise(r => setTimeout(r, 10));
    expect(settled).toBe(false); // waits for the reload
  });

  it('never reloads twice in a row: shows a clear message instead', async () => {
    const e = env({ canReload: () => false });
    const err = await loadWithRetry(async () => { throw chunkErr(); }, e).catch(x => x);
    expect(err).toBeInstanceOf(ScreenLoadError);
    expect(err.offline).toBe(false);
    expect(err.message).toMatch(/Reload the page/);
    expect(e.reload).not.toHaveBeenCalled();
  });

  it('offline: no retry, no reload, an offline message', async () => {
    const f = vi.fn(async () => { throw chunkErr(); });
    const e = env({ offline: () => true });
    const err = await loadWithRetry(f, e).catch(x => x);
    expect(err.offline).toBe(true);
    expect(err.message).toMatch(/No internet connection/);
    expect(f).toHaveBeenCalledTimes(1);
    expect(e.reload).not.toHaveBeenCalled();
  });

  it('recognises chunk errors from different browsers', () => {
    expect(isChunkLoadError(chunkErr())).toBe(true);
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error("Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of \"text/html\""))).toBe(true);
    expect(isChunkLoadError(new Error('x is not a function'))).toBe(false);
  });
});
