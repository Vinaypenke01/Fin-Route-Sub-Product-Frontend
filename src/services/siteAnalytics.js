// ==============================================================================
// Cookie-free website counter (admin Analytics tab)
// ------------------------------------------------------------------------------
// Sends { page, source, device, lang, event } to the `track` Edge Function,
// which only adds 1 to a daily total. No cookie, no visitor id, no IP address
// is stored. Nothing typed into the ledger is ever sent.
//
// Skipped when: no master URL (local dev), unit tests, automated browsers
// (unless a test switches it on), or the browser asks not to be tracked.
// A visit is counted once per page per browser tab.
// ==============================================================================

const MASTER_URL = (import.meta.env?.VITE_MASTER_SUPABASE_URL || '').replace(/\/$/, '');
const MASTER_KEY = import.meta.env?.VITE_MASTER_SUPABASE_ANON_KEY || '';
const SOURCE_KEY = 'finroute_visit_source';
const TEST_SWITCH = 'finroute_track_test';

/** Where the visitor came from: a ?src= tag on a shared link wins, then the referring site. */
export function classifySource(search = '', referrer = '', ownHost = '') {
  let tag = '';
  try { tag = (new URLSearchParams(search).get('src') || '').toLowerCase(); } catch { tag = ''; }
  if (tag) {
    if (tag.includes('whatsapp') && tag.includes('status')) return 'status';
    if (tag.includes('status') || tag.includes('story')) return 'status';
    if (tag.includes('poster') || tag.includes('flyer')) return 'poster';
    for (const s of ['whatsapp', 'google', 'facebook', 'instagram', 'youtube']) if (tag.includes(s)) return s;
    return 'other';
  }
  if (!referrer) return 'direct';
  let host = '';
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return 'other'; }
  if (ownHost && (host === ownHost || host.endsWith(`.${ownHost}`) || ownHost.endsWith(`.${host}`))) return 'direct';
  if (host.includes('whatsapp') || host === 'wa.me') return 'whatsapp';
  if (host.includes('google.')) return 'google';
  if (host.includes('facebook.') || host === 'fb.com' || host.endsWith('.fb.com') || host === 'l.facebook.com') return 'facebook';
  if (host.includes('instagram.')) return 'instagram';
  if (host.includes('youtube.') || host === 'youtu.be') return 'youtube';
  return 'other';
}

export function classifyDevice(width) {
  if (!width) return 'other';
  if (width < 640) return 'phone';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function storage(kind) {
  try { return kind === 'session' ? window.sessionStorage : window.localStorage; } catch { return null; }
}

function enabled() {
  if (typeof window === 'undefined' || !MASTER_URL || !MASTER_KEY) return false;
  if (import.meta.env?.MODE === 'test') return false;
  const testOn = storage('local')?.getItem(TEST_SWITCH) === '1';
  if (navigator.webdriver && !testOn) return false;
  if (!testOn && (navigator.doNotTrack === '1' || window.globalPrivacyControl === true)) return false;
  return true;
}

function currentSource() {
  const ss = storage('session');
  const saved = ss?.getItem(SOURCE_KEY);
  if (saved) return saved;
  const src = classifySource(window.location.search, document.referrer, window.location.hostname);
  try { ss?.setItem(SOURCE_KEY, src); } catch { /* ignore */ }
  return src;
}

function currentLang() {
  const l = storage('local')?.getItem('finroute_preferred_language');
  return l === 'te' ? 'te' : 'en';
}

/**
 * Count one event. page: 'landing' | 'login' | 'app'.
 * event: 'visit' | 'contact_whatsapp' | 'signin_open' | 'signin_ok' | 'tour_start' | 'tour_chapter_done'
 * once: count it only once per browser tab (for visits).
 */
export function trackEvent(event, page, { once = false } = {}) {
  try {
    if (!enabled()) return;
    if (once) {
      const ss = storage('session');
      const key = `finroute_counted_${page}_${event}`;
      if (ss?.getItem(key)) return;
      ss?.setItem(key, '1');
    }
    fetch(`${MASTER_URL}/functions/v1/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: MASTER_KEY },
      body: JSON.stringify({
        event,
        page,
        source: currentSource(),
        device: classifyDevice(window.innerWidth),
        lang: currentLang(),
      }),
      keepalive: true,
    }).catch(() => { /* counting must never affect the page */ });
  } catch {
    /* ignore */
  }
}
