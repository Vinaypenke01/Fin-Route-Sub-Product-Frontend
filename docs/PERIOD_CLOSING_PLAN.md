# Period Closing Plan (4-month ledger periods)

Status: **built** (P1–P8 on `Dev`, 2026-11-30) · admin closing on a tenant's behalf not built (see 9.5) · Written 2026-11-30 · Owner: FinRoute admin

## 1. Goal

Stop the ledger screen and the PDF report from growing forever, keep the tenant
database small, and keep every past record safe and easy to find.

Every 4 months the operator **closes a period**:

1. checks the figures on a review screen,
2. the app makes the period report in the **current PDF design** (plus a
   spreadsheet file and a JSON data file) and stores them in private storage,
3. the period is **locked** (no one can change it any more),
4. the ledger screen then starts from the next week.

Older detail is removed from the live database automatically, but the
**reports and data files are kept forever** and the **weekly cash settlement
is never deleted**.

## 2. Decisions already made

| # | Decision | Why |
|---|---|---|
| D1 | A period is **4 months** (about 17 weeks). | Keeps the screen to ~17 week columns and each PDF to ~8–15 pages. |
| D2 | The PDF keeps the **current design** (html2pdf). | The owner's requirement. Size is controlled by the period length, not by changing the design. |
| D3 | A closed period is **locked**. Mistakes found later are fixed with an **adjustment** in the current period. | Editing last year's amount would silently change every later balance and make saved PDFs wrong. |
| D4 | Before closing, the operator must **review and tick "I have checked these figures"**. | Closing is final for the operator. |
| D5 | Only the **FinRoute admin** can reopen a closed period, and only while its detail has not been removed yet. | Emergency only; recorded in History. |
| D6 | The database keeps payment detail for the **last 3 closed periods + the current period** (about 16 months). When a 4th closed period exists, the oldest one's payment detail is removed. | Keeps the database at roughly 25–35 MB for 200 customers. The number 3 is a setting. |
| D7 | **Weekly cash settlement rows are never deleted.** | They are the business's cash book, cost < 20 KB a year, and every week's opening cash depends on the previous week. |
| D8 | **Reports are stored in the tenant's own Supabase Storage (private bucket)**, not Cloudinary. | Private by default, short-lived signed links, no new account or secret per tenant, 1 GB free storage separate from the 500 MB database. |
| D9 | Report files (PDF, spreadsheet, JSON) are **never deleted automatically**. | Legal record keeping (often 6–8 years) and customer disputes. |

## 3. How it works for the operator

### 3.1 Normal week
The ledger shows only the **current open period**: the weeks since the last
closed period. Each customer row gets a new **"Paid earlier"** column (total
paid in closed periods), so the balance still adds up on screen:

```
Balance = Payable amount − Paid earlier − payments in this period − adjustments
```

The cash settlement's first week shows **Previous Cash in Hand = closing cash
of the last closed period**, filled in automatically.

### 3.2 Reminder
When the open period is 4 months old (first week date + 4 months, or 17 weeks,
whichever comes first), a banner appears:

> "Period Jul–Oct 2026 is complete. Close it to save the report and start a
> fresh screen." [Review and close] [Remind me next Sunday]

The reminder repeats every Sunday until the period is closed. Nothing is
closed automatically.

### 3.3 Review and close
1. **Choose the last week** of the period (defaults to the last week that is
   ≥ 4 months after the period start; the operator can pick an earlier week).
2. **Review screen** (read-only):
   - per customer: payable amount, paid earlier, paid in this period, balance
   - per week: collections, expenses, loans given, salaries, net cash
   - period totals and the closing cash in hand
   - warnings: customers with negative balance, weeks with no date, weeks
     with zero collections, unsent changes on this device
3. **Choose formats**: PDF (always ticked, current design), Spreadsheet
   (CSV that opens in Excel), and JSON (always included, it is the only file
   that can be restored into the app).
4. Tick **"I have checked these figures"** → **Close period**.
5. Progress: "Building PDF… Uploading… Locking period… Done".
6. If the oldest stored period will lose its detail (D6), the review screen
   says so first: "After closing, payment detail for Jan–Apr 2025 is removed
   from the live ledger. Its PDF and data file stay in Previous periods."

Closing is blocked when:
- the device has unsent changes (the outbox must be empty, otherwise the
  report would miss them),
- the device is offline,
- another close is already running.

### 3.4 Previous periods
A **Previous periods** screen (button in the header) lists closed periods:

| Period | Weeks | Collections | Closing cash | Files |
|---|---|---|---|---|
| Jul–Oct 2026 | 17 | ₹ 6,68,000 | ₹ 3,93,000 | View PDF · Spreadsheet · JSON |

- **View** opens the PDF through a signed link that expires after 10 minutes.
- Filter by month range (e.g. "Mar 2025 – Aug 2025").
- A **Cash book** tab shows every week's cash settlement since the start
  (read-only for closed periods), with yearly totals.

### 3.5 Corrections after closing (adjustments)
A new **Adjustment** action in the current period:
- type: *Payment correction* (customer, amount ±) or *Cash correction*
  (expenses/given/salaries ±),
- the week it refers to (from a closed period) and a **reason** (required),
- it counts in the **current** week's figures and appears in the next period
  report and in History.

## 4. Data changes (tenant update 006)

All additive; existing data and existing app versions keep working until the
new app version is deployed.

### 4.1 New table `periods`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| period_no | int unique | 1, 2, 3… |
| start_week_id / end_week_id | varchar | references `weeks.id` |
| start_date / end_date | date | from the week dates |
| status | text | `closed`, `reopened`, `purged` (the open period has no row) |
| totals | jsonb | opening cash, collections, expenses, given, salaries, closing cash, customers, outstanding balance |
| pdf_path / sheet_path / json_path | text | paths in the `period-reports` bucket |
| pdf_bytes, json_sha256 | bigint, text | for display and integrity checks |
| closed_at, closed_by | timestamptz, text | |
| reopened_at, reopened_by, reopen_reason | | admin only |
| purged_at | timestamptz | when the payment detail was removed |

### 4.2 New columns
- `weekly_reconciliation.collections_snapshot NUMERIC` — the week's
  collections frozen when its period is closed. After the payment detail is
  removed, the cash settlement still shows the right collections and net cash.
- `customers.carried_paid NUMERIC NOT NULL DEFAULT 0` — total of payments
  whose detail was removed. Balance = disbursed − carried_paid − remaining
  payments − adjustments.

### 4.3 New table `adjustments`
`id, week_id (current week), customer_id (nullable), kind, amount, reason,
ref_period_id, ref_week_id, created_by, created_at` — covered by History
(change_log trigger) and by backups.

### 4.4 Locking (in the database, not only in the app)
A trigger on `payments`, `weekly_reconciliation` and `weeks` refuses
INSERT/UPDATE/DELETE for any week inside a period whose status is `closed`
or `purged`, with the message "This week belongs to a closed period. Use an
adjustment instead." The purge function (4.6) and the admin reopen are the
only paths that bypass it (a transaction-local setting checked by the
trigger). The app's outbox shows such a refusal as "needs attention", so
nothing is lost silently.

### 4.5 `finroute_close_period(...)` (SECURITY DEFINER, operators only)
In one transaction:
1. checks the weeks are the next ones after the last closed period, in order,
   and that no week in the range is already closed;
2. checks the three report files exist in `storage.objects` for the given
   paths (so a period is never locked without its report);
3. writes `collections_snapshot` for each week;
4. inserts the `periods` row with totals;
5. sets the next week's `prev_cash` to the closing cash if it is empty.

### 4.6 `finroute_purge_period(period_id)` (SECURITY DEFINER)
Runs automatically right after a close when more than 3 closed periods still
hold detail (D6). In one transaction:
1. requires status `closed`, all files present, and `collections_snapshot` set
   for every week;
2. adds each customer's payments in the period (current loan cycle only) to
   `customers.carried_paid`;
3. removes those weeks' keys from `customers.past_cycle_payments` (earlier
   loan cycles are not part of today's balance; their week totals are already
   frozen in `collections_snapshot`);
4. deletes the period's rows from `payments`;
5. **keeps** `weeks` and `weekly_reconciliation` rows (note: they would
   cascade if weeks were deleted, so weeks are never deleted);
6. sets status `purged`, `purged_at`.

Checked invariants (the function aborts if any fails): every customer's
balance and every week's net cash are identical before and after.

### 4.7 Storage
- Private bucket **`period-reports`** in the tenant project; path
  `periods/{period_no}-{start}-{end}/report.pdf|ledger.csv|data.json`.
- Policies: signed-in operators can upload to a new path and read; nobody can
  update or delete (admin via the server only).
- Size: ~1–4 MB PDF (200 customers: ~4 MB) + < 1 MB others per period → ~15 MB a year against the
  1 GB free storage.
- Copy of each period's files into the master `tenant-backups` bucket
  (`periods/` folder) by the nightly backup, so they survive even if the tenant
  project is lost.

## 5. App changes

| Area | Change |
|---|---|
| Calculations (`formatters.js`, `useLedgerCalculations`) | Balance includes `carried_paid` and adjustments; week collections use `collections_snapshot` for closed weeks; opening cash of the first open week = last period's closing cash. |
| Ledger screen (`TrackerTable`) | Shows only open-period weeks; new "Paid earlier" column; closed weeks never editable. |
| PDF (`generatePdfReport`) | Accepts a week range and a period title; same layout. Image quality 0.98 → 0.7 and scale 2 → 1.25: measured for 200 customers × 17 weeks, 23 MB → 4 MB with text and Telugu still sharp. Returns the file as a Blob for upload as well as download. Also fixed: a stray `{/* Top KPI Deck */}` text printed in every PDF. |
| Spreadsheet (`exportCSV`) | Same week-range option. |
| JSON | Existing backup format, filtered to the period, plus the `periods` row. |
| New screens | Review & close, Previous periods (with Cash book tab), Adjustment dialog, reminder banner. |
| Outbox | New executors for adjustments; locked-period refusals classified as "needs attention". |
| Week tools | "Delete week" and date changes disabled for closed weeks. |
| Backups / restore | New tables and columns added to `BACKUP_TABLES` and the restore order. |
| Admin panel | Per tenant: periods list, open PDFs, reopen (not purged), settings (period length, periods kept), purge status. |
| Small fixes seen on 2026-11-30 | Format "Previous Cash in Hand" as ₹ like other cells; stop the ₹ sign wrapping in "Net Cash in Hand". |

## 6. Delivery in phases

Each phase is its own commit on `Dev`, with tests, and is safe to deploy alone.

| Phase | Content | Done when |
|---|---|---|
| **P1 Data & locking** | Tenant update 006: `periods`, `adjustments`, new columns, lock trigger, close/purge functions, storage bucket + policies. Registered in `tenantUpdates.js`. | SQL runs twice without error; lock trigger refuses edits to a closed week in a test tenant. |
| **P2 Period-aware maths** | Balance and cash formulas use carried_paid, snapshots, adjustments. **Loan renewal** also resets `carried_paid` to 0 (today it moves payments to `past_cycle_payments`; the carried amount must move with them). Unit tests for every formula, for renewal, and for "purge keeps every balance". | Existing tenants show identical figures (no periods yet). |
| **P3 Screen** | Ledger shows only the open period; "Paid earlier" column; opening cash carried; display fixes. | With no closed period, the screen looks exactly as today. |
| **P4 Close period** | Reminder, review screen, PDF/CSV/JSON for a week range, upload, `finroute_close_period`. | Test tenant: close Jul–Oct, PDF opens in the current design, weeks locked, screen starts at the next week. |
| **P5 Previous periods & Cash book** | List, month-range filter, signed links, cash book with yearly totals. | Old PDF opens from a phone in under 5 s. |
| **P6 Adjustments** | Dialog, outbox executor, effect on balances and cash, shown in History and next report. | A correction for a closed week changes the current balance and is in the next PDF. |
| **P7 Automatic purge** | Runs after a close when > 3 periods hold detail; invariant checks; admin view of purge status. | Test tenant with 4 closed periods: oldest purged, all balances and net cash unchanged. |
| **P8 Admin, backups, tests, docs** | Admin periods panel + reopen; backup/restore of new tables and period files; e2e test (close a period on the test tenant); Setup Guide, README and Verification Guide updated. | Signed-in e2e passes on the live site. |

## 7. Rollout for existing tenants

1. Run tenant update 006 on each tenant (Setup Guide → Tenant database
   updates); the badge shows v6.
2. Deploy the app. Nothing changes until a period is closed.
3. First close: the first period covers all weeks so far (it may be longer
   than 4 months once; its PDF is bigger once).
4. Detail removal starts only when a 4th closed period exists (≈ 16 months
   after the first close).

## 8. Risks and how they are handled

| Risk | Handling |
|---|---|
| Report built from stale data | Close is blocked while the outbox has unsent changes or the device is offline; the review screen reloads from the database first. |
| Period locked but upload failed | `finroute_close_period` checks the files exist before locking. |
| Balance changes after purge | Purge checks every customer balance and every week's net cash before committing; aborts otherwise. |
| Wrong period closed | Admin can reopen until it is purged; after purge, data can be restored from the period's JSON with the restore script. |
| Phone too slow for the PDF | 17-week periods keep it to ~8–15 pages; progress shown; a laptop is suggested for large tenants (> 300 customers). |
| Old app version on another device writes to a closed week | The database lock trigger refuses it; the outbox shows "needs attention". |
| Tenant project deleted | Period files are also copied to the master backup bucket. |
| Legal retention | Report files and JSON are never deleted automatically. |

## 9. Decisions on the open questions (2026-11-30: defaults accepted)

1. Period length: **4 calendar months** (`tenant_settings.period_months`).
2. Detail kept for the last **3** closed periods (`tenant_settings.periods_kept`).
3. Spreadsheet: **CSV** (opens in Excel).
4. Customers whose loan was fully paid before the open period are **hidden**
   from the ledger screen (still in reports and the archive).
5. The FinRoute admin **can** close a period on a tenant's behalf.
   *Not built yet:* closing needs the tenant's full ledger and the PDF engine in
   the admin's browser plus uploads through the server. The admin can list
   periods, open their reports and reopen the latest one; the operator closes.

Implementation note: loan renewal deletes the customer's payment rows, which
the lock would refuse for closed weeks, so renewal now runs through the
`finroute_renew_customer` database function (it also resets `carried_paid`).
