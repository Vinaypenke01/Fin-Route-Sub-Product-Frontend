// ==============================================================================
// Lazy-loaded screens that survive bad networks and new releases
// ------------------------------------------------------------------------------
// React.lazy fails for good when a screen's code can't be downloaded. That
// happens (1) with no signal, and (2) after a new release: the open app still
// asks for the OLD file names, which no longer exist on the server.
//
// lazyWithRetry:
//   - tries once more after a short pause (a brief signal drop);
//   - if online and the file is gone (a new release), reloads the page ONCE
//     (unsent changes are kept on the phone, so nothing is lost);
//   - otherwise fails with a clear message that an error boundary shows.
// Each component also gets .preload() to fetch its code early, while online.
// ==============================================================================
import { lazy } from 'react';

const RELOAD_KEY = 'finroute_chunk_reload_at';
const RELOAD_GAP_MS = 10 * 60 * 1000;

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|Loading chunk|module script|MIME type/i.test(msg);
}

function isOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function reloadedRecently() {
  try {
    return Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) || 0) < RELOAD_GAP_MS;
  } catch {
    return true; // can't remember: don't risk a reload loop
  }
}

export class ScreenLoadError extends Error {
  constructor(offline, cause) {
    super(offline
      ? 'No internet connection, so this part of the app could not be opened. Connect to the internet and try again. Your saved data is safe.'
      : 'This part of the app could not be downloaded. Reload the page to get the latest version. Your saved data is safe.');
    this.name = 'ScreenLoadError';
    this.offline = offline;
    this.cause = cause;
  }
}

const wait = ms => new Promise(r => setTimeout(r, ms));

/** Exported for tests. `env` lets tests replace the browser bits. */
export async function loadWithRetry(factory, env = {}) {
  const {
    offline = isOffline,
    reload = () => window.location.reload(),
    canReload = () => !reloadedRecently(),
    markReload = () => { try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); } catch { /* ignore */ } },
    pause = 800,
  } = env;
  try {
    return await factory();
  } catch (first) {
    if (!offline()) {
      await wait(pause);
      try {
        return await factory();
      } catch (second) {
        if (isChunkLoadError(second) && canReload()) {
          markReload();
          reload();
          return new Promise(() => {}); // the page is reloading
        }
        throw new ScreenLoadError(false, second);
      }
    }
    throw new ScreenLoadError(true, first);
  }
}

export function lazyWithRetry(factory) {
  const Component = lazy(() => loadWithRetry(factory));
  // Fetch the code early (no reload, no errors shown) so it also works offline later
  Component.preload = () => factory().catch(() => {});
  return Component;
}
