# Admin analytics: plan

Status: **built**, with the recommended choices (counts only, built-in counter, 14 days, 2 years, guide usage counted). **Needs your deploy steps** (below) before numbers appear.

Code:
- master SQL `supabase/migrations/20261201_analytics.sql`;
- new function `supabase/functions/track`;
- counts added to `tenant-login`, `tenant-session` and `tenant-backup`;
- `analytics_summary` in `admin-tenants`;
- shared logic `supabase/functions/_shared/analytics.ts`;
- page counter `src/services/siteAnalytics.js`;
- admin tab `src/components/SuperAdminAnalytics.jsx`.

Tests: `tests/analytics.test.js`, `tests/analyticsSql.test.js`, and a live-only counter check in `e2e/public.spec.js`.

Differences from the plan:
- Guide starts/finishes and the sign-in count are the only counts sent from inside the app; the ledger itself sends nothing (a unit test checks which files use the counter).
- Charts are plain HTML bars, not SVG.

Note: the existing per-tenant details panel ("tenant_stats") already shows that business's money totals to the admin. It was left unchanged.

## Goal

Give the FinRoute admin one **Analytics** tab that answers:

- How many people visit the website, where they come from, and how many contact us or open sign-in?
- How many lenders are actually using the app (today, this week, this month), and who has gone quiet?
- How big is each business (customers, villages, weeks), how is it growing, and how big are lenders overall?
- Is anything going wrong (errors, failed backups, databases close to the free 500 MB limit)?

**Ground rules:**
- **Counts only, no money.** No per-business money totals (amount lent, collected or outstanding). That is each lender's private information, and the landing page promises "your data belongs to your business" (decision 1).
- **No personal data in analytics.** No customer names, phone numbers, cookies or IP addresses are stored for analytics.
- **Nothing changes for lenders:** no new screens, no slower app, and **no change to their databases**.
- **Admin-only.** Every new table is readable only by super admins, like the existing backup and session tables.

## What the Analytics tab shows

### A. Website

| Card / chart | Meaning |
|---|---|
| Visits today / 7 days / 30 days | Page loads of the landing and sign-in pages |
| Visits per day (line chart, 90 days) | Trend |
| Where visitors come from | WhatsApp, Google, Facebook / Instagram, direct, other |
| Phone vs desktop; English vs Telugu | From screen width and the chosen page language |
| Contact form sent | Presses of **Send on WhatsApp** |
| Sign-in opened / sign-ins succeeded | The path from visit to sign-in |
| Guide used | Tours started and chapters finished, to see which parts lenders find hard |

### B. Lenders (activity)

| Card / chart | Meaning |
|---|---|
| Active lenders today / 7 days / 30 days | Businesses with at least one sign-in or heartbeat that day |
| Signed in right now | From the existing live sessions table |
| Sign-ins per day (chart) | All businesses together |
| Busiest day of the week | Usually Sunday, the collection day |
| Table per business | Last active, active days in the last 30, average minutes per active day, status (active / suspended / expired) |
| **Gone quiet** list | Active businesses with no sign-in for 14 days or more, to call them |
| New businesses | Added this month, and the total |

### C. Businesses (size and growth)

| Card / chart | Meaning |
|---|---|
| Total customers (all businesses) | Customers only, village heading rows not counted |
| **Size groups** | How many lenders have under 50, 50–200, 200–500 and 500+ customers (bar chart) |
| Per business | Customers, of which with a running loan, villages, weeks, payments recorded, archived loans, closed periods, database size |
| Growth | Customers and database size over time per business (small line chart), and the fastest-growing businesses this month |
| Space warning | Businesses above 50 % / 80 % of the free 500 MB database |

### D. Health

| Card | Source |
|---|---|
| App errors in the last 7 days, per business | Existing error reports |
| Last backup and failed backups | Existing backup runs |
| Databases not answering | Existing health logs |
| Period due but not closed (more than 2 weeks late) | From the nightly metrics |

## Where each number comes from

| Number | Today | What to add |
|---|---|---|
| Website visits, sources, contact presses | **Nothing collected** | New `track` server function + daily totals table |
| Signed in now, last seen | `master_active_sessions` | Nothing |
| Sign-ins and active minutes per day | Heartbeat every 60 s and sign-in already go through server functions, but are not stored per day | Add one "count it" line to `tenant-login` and `tenant-session` |
| Customer, village, week, payment counts | Nightly backup stores **row counts per table** in `master_backup_runs` | Add the few counts the backup doesn't have (customers without village rows, customers with a running loan, closed periods, period due) to the backup's nightly record, then copy into a metrics table |
| Database size | `finroute_database_size()` already exists | Store it nightly |
| Errors, backups, health | Existing tables | Nothing |

## How it is built

### 1. Master database change (one SQL file, run by you, like earlier updates)

Three new tables, super-admin read-only, written only by the server functions:

```text
master_site_daily(day, page, source, device, lang, event, count)
    -- event: 'visit' | 'contact_whatsapp' | 'signin_open' | 'signin_ok' | 'tour_start' | 'tour_chapter_done'
    -- one row per combination per day; the function adds 1 (no row per visitor)

master_tenant_activity_daily(tenant_id, day, sign_ins, heartbeats)
    -- heartbeats x 1 minute = minutes active (the heartbeat pauses when the app is hidden)

master_tenant_metrics_daily(tenant_id, day, customers, customers_running, villages, weeks,
                            payments, archived_loans, closed_periods, period_overdue_weeks, db_size_bytes)
```

Plus:
- a `track_site_event(...)` database function that adds 1 to the right daily row safely, even when many people visit at once;
- a clean-up that keeps daily rows for **2 years**, then deletes them.

### 2. Website visit counter (no cookies, no personal data)

- A tiny script in the app sends `{ page, source, device, lang, event }` to a new `track` server function:
  - **source** comes from the link the visitor arrived by (WhatsApp, Google, etc.) or a `?src=` tag you add to links you share;
  - **device** is phone or desktop, judged by screen width.
- The function only adds 1 to a daily total. It does **not** store the IP address, the browser, a visitor id, or any cookie, so no cookie banner is needed.
- Only the public pages and these few events are counted. **Nothing inside a lender's ledger is ever tracked.**
- Bots are ignored where the browser says it's a bot. At most one visit per page per browser tab is counted.
- If the counter is down, the page works exactly as before: the counter never waits or shows errors.
- Tip: put `?src=poster`, `?src=whatsapp-status` and similar on the links in the marketing posters and status messages, to see which ones bring visitors.

### 3. Lender activity

- `tenant-login`: on a successful sign-in, add 1 to `sign_ins` for that business today.
- `tenant-session`: on each accepted heartbeat, add 1 to `heartbeats` for today. Heartbeats come once a minute and only while the app is open and visible.
- These are two small additions to functions that already run. Nothing changes in how sign-in or sessions behave.

### 4. Nightly business metrics

- The nightly backup (GitHub Actions, 21:30 UTC) already opens every business's database and reads all tables.
- It also works out the counts above (no money) and the database size, and writes one row per business into `master_tenant_metrics_daily`.
- A business whose backup fails that night simply has no row for that day, and the dashboard shows the last known values.
- **No change to lenders' databases**, and no extra connection to them.
- For the history before this is built, the dashboard can fall back to the row counts already stored in past backup runs, so the growth charts don't start empty.

### 5. Admin dashboard tab

- A new **Analytics** tab next to Tenants / Admins / Logs / Guide in the super-admin panel.
- **Ranges:** Today, 7 days, 30 days, 90 days, 12 months.
- **Filter:** all businesses, or one business (then section C shows that business's growth).
- Charts are simple bars and lines, drawn in-house with SVG (no chart library) and consistent with the admin panel style.
- Data loads through the existing `admin-tenants` server function (new action `analytics_summary`), which checks the super-admin sign-in like the other admin actions.
- **Export** of each table as CSV.
- The tab loads only when opened, so the admin panel stays as fast as before.

## Privacy and the landing page

- Add one line to "How we treat your data" on the landing page (English and Telugu): *"We count visits to this website and how often the app is used, without cookies and without anything that identifies you. We never look at your customers or amounts for statistics."*
- The super-admin sees, per business: **counts and activity, not money and not customer details.** That matches what the landing page already promises.

## Phases

| Phase | Work | Effort |
|---|---|---|
| 1 | Master SQL: 3 tables, the add-1 function, clean-up, admin-only access | ½ day |
| 2 | `track` server function and the page script (visits, contact, sign-in, guide events) | 1 day |
| 3 | Sign-in and heartbeat counts in `tenant-login` and `tenant-session` | ½ day |
| 4 | Nightly metrics in `tenant-backup` (+ fallback to past backup counts) | ½ day |
| 5 | `analytics_summary` admin action and the Analytics tab (cards, charts, tables, filters, CSV) | 1½ days |
| 6 | Landing page privacy line, tests, checks | 1 day |

Total: about **5 working days**.

**Your deploy steps:**
1. Run the new master SQL file.
2. Deploy the new `track` function and the updated `tenant-login`, `tenant-session`, `tenant-backup` and `admin-tenants` functions.
3. Merge to `main`.

## Testing

- **All current tests keep passing.**
- **Unit tests:**
  - the visit source/device classification;
  - the summary maths: active lenders, size groups, "gone quiet", the 50 %/80 % space warning;
  - the nightly counts on the 5-month test ledger, using the existing in-memory Postgres test setup.
- **SQL tests** (in-memory Postgres):
  - the add-1 function under repeated calls;
  - anonymous users can't read any analytics table;
  - the 2-year clean-up.
- **e2e:**
  - visiting the landing page sends one visit event;
  - pressing Send on WhatsApp sends one contact event;
  - **the signed-in ledger sends no analytics events at all**;
  - the page still works when the `track` function is unreachable.
- **By hand:** the Analytics tab on desktop and phone width, with the test tenant and the seed data.

## Decisions needed

1. **Money totals:**
   - (a) counts only, no money anywhere (recommended);
   - (b) also one combined total across all businesses (total lent / collected), never per business;
   - (c) per-business money totals. This changes the promise to lenders and would need their agreement, so it is not recommended.
2. **Website counter:** the built-in, cookie-free counter shown in your own dashboard (recommended), or Cloudflare Web Analytics (free, but a separate dashboard).
3. **"Gone quiet" after:** 14 days without a sign-in (recommended), or 7 / 30.
4. **Keep daily analytics for:** 2 years (recommended), or 1 year.
5. **Count guide usage:** yes, to see which chapters lenders open (recommended), or no.
