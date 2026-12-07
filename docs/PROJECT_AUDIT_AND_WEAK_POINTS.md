# FinRoute Collect — Complete Project Audit & Weak Points

> **Status:** **Mostly Completed** (UX Phases 1–4 and Security Hardening Phases 1–4 implemented; remaining items are optional/deferred).
> **Repository:** `Fin-Route-Sub-Product-Frontend`  
> **Stack:** React 19, Vite 8, Tailwind CSS v4, Supabase (Master + Per-Tenant PostgreSQL), Netlify, Vitest, Playwright

---

## UX & Workflow Enhancements (Simpler, Faster User Flows)

### 1. Simplify the Mobile Header & Action Bar (`Header.jsx`)
- **Current friction:** Renders 12+ buttons at once (`Guide`, `Add Customer`, `Add Village`, `Add Week`, `Delete Week`, `Archive & Renew`, `History`, `Periods`, `My data`, `Password`, `Download PDF`, `Export CSV`, `Logout`), pushing the KPI deck and ledger table below the fold on phones.
- **Enhancement:** Keep only daily actions visible (`Add Customer`, `Add Week`, `Save Status`, `Guide`); group `Delete Week`, `Archive & Renew`, `Periods`, `History`, `Password`, and `Logout` into a **Menu (`⋮`)** drawer; combine `PDF`, `CSV`, and `My data` into one **Export** menu.

### 2. Add a "Sunday Quick-Collect" Mode & Village Navigation (`TrackerTable.jsx`, `Toolbar.jsx`)
- **Current friction:** Operators usually enter payments only for the **latest week**, yet must scroll horizontally past 10–16 older columns and tap every cell twice (`click -> type -> blur`).
- **Enhancements:**
  - **Latest-Week Focus / Mobile Card View:** Toggle in `Toolbar.jsx` showing `Customer Name | Village | Balance | This Week's Payment` with always-ready numeric inputs and a **Next (`↵`)** action to jump straight to the next customer.
  - **Quick-Fill Payment Chips:** 1-tap chips for *last week's amount* or *full remaining balance*.
  - **Village Filter / Jump Pills & Collapsible Sections:** Filter directly to a village on arrival and show per-village subtotals (`Collected` / `Balance`).

### 3. Fix Customer Creation, Details & Row Reordering Friction (`Modals.jsx`, `TrackerTable.jsx`)
- **Current friction:** Adding a customer from the header has no village picker; moving rows across 30+ entries requires 30+ `↑` / `↓` clicks; Phone and Disbursed Date sit at the far right of a wide table.
- **Enhancements:**
  - Add a **Village selector dropdown** inside `AddCustomerModal`.
  - Support **drag-and-drop** or a **"Move to Village..."** quick action instead of repeated `↑` / `↓` clicks.
  - Make customer names tappable to open a **Customer Quick-Sheet** (Phone, Call/WhatsApp, Disbursed Date, History, Renew, Delete in one view).
  - Surface a direct **Renew** button on `Paid Off` status badges.

### 4. Streamline Login & Sync Recovery (`LoginScreen.jsx`, `ClosePeriodModal.jsx`)
- **Enhancements:**
  - Persist Terms & Privacy consent acceptance (or make it a one-time confirmation) and add `autoComplete="username"` for browser/phone autofill.
  - Add a **"Sync now & continue"** button inside `ClosePeriodModal`'s pending-changes blocker instead of requiring the user to close the modal and wait.

### 5. Complete Telugu (`te`) Coverage Across All Screens (`translations.js`)
- **Enhancement:** Translate remaining hardcoded English strings in `LoginScreen`, `ArchiveTable`, `SyncStatusBar`, `Modals.jsx`, `ChangeHistoryModal`, `PeriodsModal`, and `ClosePeriodModal` so Telugu-first operators have a consistent experience everywhere.

### 6. Super-Admin Quick Wins (`SuperAdminPanel.jsx`)
- **Enhancements:**
  - Add a **"Needs Update"** filter pill in the Tenants Directory and show exact missing update numbers (e.g., `Missing: 005, 006`) next to `TenantVersionBadge`.
  - Provide **1-click copy of only the missing SQL updates** for a given tenant.

---

## Part 1: Complete Application Inventory (Pages, Views & Features)

### 1. Public Landing Page (`LandingPage.jsx`)
- **Sticky Header:** Brand logo, `Collect 2.0` badge, smooth-scroll navigation (`Features`, `Your Data`, `How It Works`, `FAQ`, `Contact`), `EN / తెలుగు` language switcher, and `Sign In` CTA.
- **Hero Section:** Animated status badge, gradient headline, `Sign In` & `Learn More` buttons, mobile ledger preview (`PhoneLedger` using `/landing/ledger-phone.png`), floating highlight chips, and 4-column key-numbers stats strip.
- **Highlight Marquee:** Continuous scrolling strip of feature pills.
- **Alternating Feature Rows (`#features`):**
  - *Collect:* Telugu/English weekly matrix illustration (`VisualCollect`).
  - *Safe:* Offline queue, change history, and 30-day backup grid (`VisualSafe`).
  - *Periods:* 4-month locked period blocks and PDF/CSV/JSON export badges (`VisualPeriods`).
  - *Secure:* Single-active-device enforcement illustration (`VisualSecure`).
  - *Run by FinRoute:* 3-column operational highlights.
- **Data Ownership (`#your-data`):** Numbered principles list and comparison table.
- **How It Works (`#how-it-works`):** 4-step connected timeline.
- **FAQ (`#faq`):** Expandable accordion + WhatsApp support link.
- **WhatsApp Contact Form (`#contact`):** Validated form (`Name*`, `Phone`, `Business`, `Town`, `Customer count`, `Message`) that tracks `contact_whatsapp` analytics and opens `wa.me/918978388567` pre-filled with the inquiry.
- **Closing CTA & Footer:** Sign-in/WhatsApp CTAs and subtle `finroute-collector` gateway button to `#admin`.

### 2. Operator Sign-In Page (`#login` — `LoginScreen.jsx`)
- **Form & Validation:** Email format check, password (with show/hide toggle), `"Keep me signed in for 7 days"` checkbox, `"Forgot password?"` inline instructions, and mandatory Terms & Privacy Policy consent checkbox.
- **Authentication:** Calls `tenant-login` Edge Function (bcrypt check, lockout, status, expiry, single-device enforcement, and tenant DB session issuance). Passwords are never stored in browser storage.

### 3. Authenticated Operator Ledger (`#tracker` — `App.jsx`)
- **Header (`Header.jsx`):** Brand logo, live connection status dot (`Sub-Product`), `save-status` pill (`All changes saved`), `clientName` badge, `EN / తెలుగు` switcher, `Guide` button, and action buttons:
  - `Add Customer`, `Add Village`, `Add Week`, `Delete Week`, `Archive & Renew`, `History`, `Periods`, `My data` (JSON backup), `Password`, `Download PDF`, `Export CSV`, and `Logout`.
- **Sync Status Bar (`SyncStatusBar.jsx`):** Shown when changes are pending, failed, or auth-blocked; includes retry countdown, `Try now`, expandable `Details` list, and `Discard` for failed entries.
- **KPI Deck (`KpiDeck.jsx`):** 5 cards — `Original Amount`, `Total Payable`, `Total Collected`, `Balance Due`, and `Today's Net Cash in Hand`.
- **Toolbar (`Toolbar.jsx`):** `Tracker` / `Archive` tabs with counts, live search input, and status filter (`All`, `Active Only`, `Paid Off Only`).
- **4-Month Period Reminder Banner:** Appears when the open period reaches 4 months (`periodDue.due`), with `Review and close` and `Remind me next Sunday` (snooze).
- **Tracker Table (`TrackerTable.jsx`):**
  - Dual-header sync (persistent floating sticky header on vertical scroll) and frozen `#` / `Customer Name` columns.
  - Village divider rows (`isVillageDivider`) with inline-editable village name, `➕ Add Customer Here`, `↑ / ↓` reorder, and delete.
  - Inline-editable customer `Name`, `ID`, `Payable Amount`, `Original Capital`, `Phone` (with `tel:` call and `wa.me` payment reminder in EN/TE), and `Disbursed Date` (text + native date picker).
  - Editable `Week 1` date header that cascades `+7 days` to all subsequent weeks (locked once periods are closed).
  - Inline weekly payment cells and computed `Paid`, `Balance`, and `Status` (`Active` / `Paid Off`) columns.
  - Footer `TOTALS` row and **Weekly Cash Settlement & Reconciliation** (`Previous Cash in Hand`, `+ Collections Received`, `- Expenses & Adjustments`, `- Loan Amounts Given`, `- Salaries`, `= Net Cash in Hand`, `Today's Net`).
- **Archive Table (`ArchiveTable.jsx`):** Lists archived/deleted loans with `Restore` and permanent `Delete` actions.
- **Operator Modals & Guided Tour:**
  - `AddCustomerModal`, `AddVillageModal`, `CustomerRenewModal`, `AddWeekModal`, `ArchiveModal`, `DeleteCustomerModal`, `ConfirmModal` (`AppModals.jsx` / `Modals.jsx`).
  - `ChangeHistoryModal.jsx`: Searchable audit trail from `change_log` (latest 300 entries).
  - `PeriodsModal.jsx`: `Closed Periods` (filter + signed-URL PDF/CSV/JSON downloads), `Cash Book` (year-grouped weekly cash flow), and `Corrections / Adjustments`.
  - `ClosePeriodModal.jsx`: Pre-flight checks, end-week picker, report generation/upload, and period locking.
  - `ChangePasswordModal.jsx`: Password strength check and forced password update for weak legacy passwords.
  - `GuidedTour.jsx`: Look-only interactive spotlight tour in English & Telugu with click-blocker overlay.
- **Resilience & Shell Utilities:**
  - `ErrorBoundary.jsx` (`window` / `section` / full-page crash recovery + automatic PII-scrubbed error reporting via `errorReporter.js`).
  - `WindowSlot.jsx`, `LoadingScreen.jsx` (`TableSkeleton`), `Toast.jsx` (`ToastContainer`), and `Footer.jsx`.
- **Backend, Scripts & Testing:**
  - Edge Functions (`supabase/functions/`): `tenant-login`, `tenant-session`, `super-admin-login`, `admin-tenants`, `keep-alive`, `tenant-backup`, `report-error`, `track`.
  - CLI Restore (`scripts/restore-backup.mjs`): Restores nightly or operator-downloaded JSON backups into a tenant project.
  - Automated Tests: 23 Vitest unit suites (`tests/`, including `pglite` SQL tests) + Playwright E2E (`e2e/`).

### 4. Super-Admin Portal (`#admin` — `SuperAdminPanel.jsx`)
- **Tenants Directory (`tenants`):** Search, status filter, active/connected metrics, schema version badge (`TenantVersionBadge.jsx`), DB size warnings, active session control (`ActiveSessionInfo.jsx` with remote `End session`), create/edit/delete tenant modals, and **Tenant Details Modal** (`SuperAdminModals.jsx`) with `TenantBackupsPanel.jsx` (manual backup & downloads), `TenantPeriodsPanel.jsx` (reports & reopen latest period), and `Audit Logs`.
- **Administrators (`admins`):** List, search, create, and delete super-admin accounts.
- **Health & Logs (`logs` — `SuperAdminHealthLogs.jsx`):** `Ping All Databases`, latency/status metrics, paginated health logs, `ScheduledJobsCard.jsx` (GitHub Actions `keep-alive` & `nightly` backup freshness), and `ClientErrorsPanel.jsx` (PII-scrubbed operator errors).
- **Analytics (`analytics` — `SuperAdminAnalytics.jsx`):** Privacy-preserving aggregate counts (website visits, sources, lender sign-ins/heartbeats, and nightly business size trends).
- **Setup Guide (`guide` — `TenantSetupGuide.jsx`):** Copyable SQL scripts for tenant provisioning and updates `001`–`006`.

---

## Part 2: Drawbacks, Failing Points & Weak Points

### 1. Offline Sync & Data Persistence
1. **`localStorage` 5 MB Cap & Silent Failure:**
   - Both the full ledger cache (`FINROUTE_DATA_<email>`) and the outbox (`FINROUTE_OUTBOX_<email>`) are stored in `localStorage`.
   - In `src/hooks/useTrackerSync.js`, a `QuotaExceededError` is caught and only logged with `console.warn`. Large ledgers or long offline queues can silently fail to persist locally, and clearing browser site data wipes unsent edits.
2. **No Service Worker / Offline App Shell:**
   - Although mutations queue offline, there is no Service Worker configured in `vite.config.js` or `public/`. Refreshing or opening the app without an internet connection fails to load the application bundle.
3. **Head-of-Line Blocking in `drainOutbox`:**
   - In `src/services/outbox.js`, `drainOutbox` processes entries strictly in FIFO order and returns immediately on any `retry` or `auth` error. One stuck entry blocks all subsequent independent edits behind it.
4. **No Conflict Resolution (Last-Write-Wins):**
   - If a session is ended remotely or another device signs in while the first device still has unsent offline edits, flushing the old queue later can overwrite newer server state or fail with `42501` (`authBlocked`).
5. **Short Sleeping-DB Wake-Up Retry:**
   - `src/hooks/useTrackerSync.js` retries initial load only `2` times (`2.5s` apart = `5s` total) on `503`/`504`/timeout. A paused Supabase free-tier database typically takes 15–60 seconds to wake up, causing premature offline fallback.

### 2. Multi-Tenant Operations & Schema Management
6. **Manual Per-Tenant SQL Migrations & Schema Drift:**
   - Because each tenant has a separate Supabase project, schema updates (`supabase/tenant_updates/001`–`006`) must be manually copied and executed in each tenant's SQL Editor.
   - As the number of tenants grows, this creates high operational overhead and version drift (e.g., missing `003` breaks History, missing `004` hides DB size warnings, missing `006` disables Period Closing).
7. **Dependence on GitHub Actions for Keep-Alive & Backups:**
   - The 3-day `keep-alive` and nightly `tenant-backup` workflows rely on GitHub Actions schedules and repository secrets. Expired secrets or Actions delays can allow tenant DBs to pause or miss nightly backups.

### 3. Period Closing & Client-Side PDF Generation
8. **Non-Atomic Upload + RPC in `closePeriod`:**
   - In `src/services/periodClose.js`, `report.pdf`, `data.json`, and `ledger.csv` are uploaded to `period-reports` with `upsert: false` *before* calling `finroute_close_period`.
   - If the RPC fails after the uploads succeed, the files remain orphaned in Storage, and retrying `closePeriod` for the same period folder fails with a file-already-exists error.
9. **Heavy Client-Side PDF Rendering:**
   - `src/utils/generatePdfReport.js` loads `html2pdf.bundle.min.js` (~900 KB) and renders HTML-to-canvas in the browser. On low-memory Android devices with large ledgers, canvas rendering can lag, OOM, or crash the tab—blocking `closePeriod`, which depends on `makePdfBlob`.

### 4. Frontend Performance, UI & Code Maintainability
10. **Monolithic `App.jsx` (1,479 lines):**
    - `src/App.jsx` concentrates nearly all ledger state, business logic, modal flags, and mutation handlers, increasing maintenance complexity and causing broad re-renders on every state update.
11. **Unvirtualized `TrackerTable` (1,166 lines):**
    - `src/components/TrackerTable.jsx` renders every customer row and week column directly in the DOM, plus a duplicated `TableHeaderRows` for the floating sticky header. With hundreds of customers and 16+ weeks, scrolling and typing degrade on budget mobile devices.
12. **Uncontrolled `defaultValue` Inputs in Cash Reconciliation:**
    - The reconciliation footer inputs (`Previous Cash`, `Expenses`, `Loan Amounts Given`, `Salaries`) use `defaultValue` with `onBlur` instead of controlled `value`. If server data reloads (e.g., after `reloadLedger`), React does not update those DOM inputs unless the component remounts.
13. **3-Digit Random Customer IDs:**
    - `AddCustomerModal` (`src/components/Modals.jsx`) generates IDs using `CUST-${Math.floor(100 + Math.random() * 900)}` (only 900 combinations), which risks ID collisions as a business grows.

### 5. Security & Session Edge Cases
14. **Legacy Unauthenticated Fallback Mode:**
    - In `supabase/functions/tenant-login/index.ts`, if a tenant lacks a Vault secret key and `tenant_auth_required` is `false`, login returns `session: null` and falls back to public anon-key access—bypassing per-operator RLS unless `tenant_lockdown.sql` and Vault keys are configured.
15. **Single-Device Lockout Friction:**
    - Enforcing one active device via `master_active_sessions` means a lost/damaged phone or cleared browser storage leaves the operator locked out (`IN_USE`) until session timeout or manual Super-Admin intervention (`End session`).

---

## Part 3: Recommended Mitigations (Priority Order)
1. **Migrate local cache & outbox from `localStorage` to `IndexedDB`** and register a **Service Worker** (PWA offline shell) so the app loads and persists reliably offline without hitting the 5 MB cap.
2. **Make `closePeriod` idempotent** by using `upsert: true` (or cleaning up uploaded blobs on RPC failure) and consider server-side or lighter PDF generation for large ledgers.
3. **Fix uncontrolled inputs** in `TrackerTable.jsx` reconciliation rows by switching from `defaultValue` to controlled state (or keying by reload/week) and replace 3-digit random IDs with collision-free IDs (e.g., timestamp/UUID suffix or DB sequence).
4. **Increase cold-start retry budget** in `useTrackerSync.js` (exponential backoff up to ~30–45s) for sleeping Supabase projects.
5. **Automate or script tenant SQL updates** using the Supabase Management API or a CLI runner in CI/admin tooling to eliminate manual SQL Editor drift, and enforce `tenant_auth_required = true` across all tenants.
6. **Split `App.jsx` and virtualize `TrackerTable.jsx`** (e.g., React Context/reducers + row virtualization) to keep mobile performance smooth as ledgers scale.

