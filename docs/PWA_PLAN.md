# FinRoute Collect as an installable web app (PWA): plan

> **Status:** **Completed** (manifest, icons, build-time `sw.js` with kill switch, update bar, install button, Netlify cache headers, offline sign-in guard, unit tests & Playwright offline E2E passing; manual phone check on Deploy Preview pending).

## Goal

Let collectors install FinRoute Collect from the browser so it opens like an app: its own icon, full screen, and it opens even with no signal. On Android, Chrome offers the install; on iPhone, it's Safari → Share → Add to Home Screen.

The ground rule: **every current feature, screen and behaviour stays exactly as it is.** The PWA adds three things around the app (an app description file, icons, and a background script that keeps the app's own files on the phone). It does not change how the ledger, saving, sign-in, periods, reports or admin work.

## What stays exactly the same

| Area | Why it is not affected |
|---|---|
| Ledger, payments, cash settlement, periods, corrections, renewals, archive | No change to any component or to the business logic. |
| Saving and the outbox | Changes are still written to the phone first and sent in order. The service worker never touches ledger data. |
| Sign-in, the one-device rule, the 5-minute timeout, the admin's End session | Every call to Supabase and the server functions goes straight to the network, as today. |
| Data privacy | The background script **never stores database responses**, only the app's own files (code, styles, icons, fonts). No customer data enters its cache. |
| PDF / Excel / JSON downloads | Same code. The PDF library is kept on the phone after its first use, so PDFs also work offline. |
| Landing page, Telugu/English, admin panel | No change, apart from one small optional "Install app" button (decision 1 below). |
| Local development (`npm run dev`) | The service worker is switched off in development, so nothing changes for development work. |
| Hosting | Still Netlify, same build command, same address. |

## What gets added

1. **App description file (manifest):** name, icons, colours, opens full screen at `/`.
2. **Icons:** square app icons (192 px, 512 px, a "maskable" 512 px for Android's round/squircle shapes, and 180 px for iPhone). The current logo is wide (436 × 110), so the icon uses the square FinRoute mark (as in `favicon.svg`) on a white or blue background.
3. **iPhone tags in `index.html`:** home-screen icon, app title, status-bar colour.
4. **Service worker (background script):** keeps the app's own files on the phone, so the app opens without signal.
5. **"New version available" bar:** a small bar at the bottom with a **Reload** button, shown only after a new release is deployed.
6. **Optional "Install app" entry** (decision 1).
7. **Netlify cache headers** so updates reach phones quickly.

## How the service worker behaves (the important part)

| Request | Rule | Effect |
|---|---|---|
| App pages and code (`index.html`, `/assets/*.js`, `/assets/*.css`, icons) | Kept on the phone at install and refreshed with each release | The app opens instantly, even offline |
| Screens loaded later (the ledger table, archive, period windows) | Kept with the app files | They also open offline |
| PDF library (`/html2pdf.bundle.min.js`, 900 kB) | Kept on the phone **after first use**, not at install | The install stays small, and PDFs work offline after the first one |
| Google Fonts (Telugu and Inter) | Kept on the phone after first load | Telugu text looks right offline |
| **Supabase database and server functions** (`*.supabase.co`) | **Never cached: always network** | Data is always live; nothing private is stored by the service worker |
| Anything else from other sites | Not touched | Same as today |

**Updates:**
- A new release downloads in the background.
- It does **not** take over while someone is working; the "New version available, Reload" bar appears instead.
- Reloading is safe because unsent changes live in the outbox, which survives reloads, as it does today.

**Kill switch:**
- If something goes wrong after release, one setting switches to a self-removing service worker that deletes itself and its cache from every phone on their next visit.
- The site then behaves exactly as it does today.

## Things to check first (phase 0, no code changes)

1. **Opening the app with no signal while signed in.**
   - Today, opening the site offline shows the browser's "no internet" page. After the PWA, the app itself opens.
   - Check what the app then does without network: does it show the cached ledger and let the collector keep entering payments (into the outbox), or does it stop at a sign-in or loading screen?
   - If it stops, the fix is a small change: when offline, trust the saved session and show the cached ledger, with the sign-in checks running once the network returns.
   - This is the only part that may touch app logic. It will be planned and tested on its own, and it changes nothing for online use.
2. **"Remember me" in an installed app.**
   - A session that isn't remembered is kept in `sessionStorage`. An installed app loses it when fully closed, so the collector signs in again each time.
   - That is the same as closing a browser tab today, so nothing breaks, but it is worth knowing. Decision 3.
3. **Build tool compatibility.**
   - The usual tool is `vite-plugin-pwa`. The project uses Vite 8, so first confirm the plugin supports it.
   - If it doesn't, write a small service worker by hand (about 100 lines plus a tiny build step that lists the app files). Same behaviour, no new dependency.

## Phases

| Phase | Work | Visible change | Effort |
|---|---|---|---|
| 0 | The checks above | None | ½ day |
| 1 | Manifest, icons, iPhone tags | Installable; icon on the home screen | ½ day |
| 2 | Service worker with the rules above, kill switch ready | Opens offline; faster repeat opens | 1 day |
| 3 | "New version available" bar | Bar after a release, only then | ½ day |
| 4 | Install entry (Android/desktop button, iPhone "Share → Add to Home Screen" hint) | Small button, only when installable (decision 1) | ½ day |
| 5 | Netlify headers: `sw.js`, `manifest.webmanifest` and `index.html` always rechecked; `/assets/*` cached for a long time (their names change with every release) | None | 1 hour |
| 6 | Offline sign-in fix, only if phase 0 shows it is needed | App usable when opened offline | ½–1 day |
| 7 | Tests and release | None | 1 day |

Total: about 4–5 working days.

## Testing

**Automated:**
- All current tests must pass unchanged: 133 unit tests, 7 public e2e tests, 9 signed-in e2e tests.
- New e2e tests:
  - the manifest loads and the service worker registers;
  - after one visit, the page reloads **offline** and shows the landing page or app;
  - no request to `supabase.co` is ever answered from the cache;
  - the update bar appears after a new build.

**By hand:**
- Android Chrome: install, open in airplane mode, enter payments, reconnect, check they reach the database ("All changes saved").
- iPhone Safari: Add to Home Screen, open, sign in, check Telugu text and PDF download.
- Desktop Chrome/Edge: install from the address bar.
- Chrome DevTools → Application: manifest valid, service worker active, cache holds only app files (no Supabase responses).

**Release:**
1. Build on `Dev`, then check it on the Netlify deploy preview of the pull request before merging into `main`.
2. After release, watch the error reports in the admin Health Logs for a week.
3. If anything looks wrong, turn on the kill switch and redeploy.

## Risks and how they are handled

| Risk | Handling |
|---|---|
| Phones keep an old version | Update bar with Reload; `sw.js` is never cached by the browser; kill switch as a last resort |
| Private data in the cache | Supabase requests are network-only; checked in DevTools and by an e2e test |
| A broken release gets "stuck" | Kill switch, the update bar, and long-cache headers only on file names that change each release |
| iPhone clears offline storage after weeks without use | Affects only an unused app; unsent changes are only at risk if the phone was also offline. Documented for users |
| Signed-in e2e tests behave differently with a service worker | Tests run with the service worker blocked where it gets in the way; a separate PWA test runs with it on |
| Admin panel code kept on collectors' phones | Optional: leave the admin panel out of the offline files (decision 2) |

## Decisions needed

1. **Where to offer "Install app":**
   - (a) a small button in the landing page header, only when the browser can install (recommended);
   - (b) also a menu item inside the ledger header;
   - (c) nowhere, and people use the browser menu.
2. **Admin panel offline:** leave it out of the offline files (recommended: admins work online, and collectors' phones carry less), or include it.
3. **Installed app and "Remember me":** keep today's behaviour (recommended), or keep collectors signed in for longer in the installed app. The second weakens the shared-phone protection, so it is not recommended.
4. **App name under the icon:** "FinRoute" (recommended, fits under an icon) or "FinRoute Collect".
5. **Icon background:** white with the coloured mark, or blue with a white mark.

## After the PWA

The same code goes into the Capacitor Android app later. The manifest, icons and offline work carry over, and the service worker is replaced by the app's own packaged files.
