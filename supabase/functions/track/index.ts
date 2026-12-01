// ==============================================================================
// SUPABASE EDGE FUNCTION: track
// Cookie-free website counter for the admin Analytics tab.
//   POST { page, source, device, lang, event }  ->  204
// Adds 1 to a DAILY TOTAL in master_site_daily. Stores no IP address, browser,
// visitor id or cookie. Unknown labels are stored as 'other' by the database.
// Public (visitors are not signed in): small bodies only, bots ignored, and a
// short in-memory limit per address (never written anywhere).
// ==============================================================================
// @ts-ignore: Deno standard library import
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
// @ts-ignore: TS extension import in Deno
import { withCors, errorResponse } from '../_shared/cors.ts';
// @ts-ignore: TS extension import in Deno
import { getServiceClient } from '../_shared/auth.ts';

const EVENTS = new Set(['visit', 'contact_whatsapp', 'signin_open', 'signin_ok', 'tour_start', 'tour_chapter_done']);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp\//i;
const LIMIT_PER_MINUTE = 30;
const recent = new Map<string, { n: number; t: number }>();

function tooMany(key: string): boolean {
  const now = Date.now();
  const r = recent.get(key);
  if (!r || now - r.t > 60_000) { recent.set(key, { n: 1, t: now }); return false; }
  r.n += 1;
  if (recent.size > 5000) recent.clear(); // memory only, never grows large
  return r.n > LIMIT_PER_MINUTE;
}

const ok = () => new Response(null, { status: 204 });

serve(withCors(async (req: Request) => {
  if (req.method !== 'POST') return errorResponse('Method not allowed. Use POST.', 405);
  try {
    const raw = await req.text();
    if (raw.length > 500) return ok();
    if (BOT.test(req.headers.get('user-agent') || '')) return ok();
    const address = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    if (address && tooMany(address)) return ok();

    const body = JSON.parse(raw || '{}');
    const text = (v: unknown) => String(v ?? '').trim().toLowerCase().slice(0, 20);
    const event = text(body?.event);
    if (!EVENTS.has(event)) return ok();

    const { error } = await getServiceClient().rpc('finroute_track_site_event', {
      p_page: text(body?.page),
      p_source: text(body?.source),
      p_device: text(body?.device),
      p_lang: text(body?.lang),
      p_event: event,
    });
    if (error) console.error('track rpc error:', error.message);
    return ok();
  } catch {
    return ok(); // a counter must never cause trouble for the visitor
  }
}));
