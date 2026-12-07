# FinRoute Collect — Flutter Mobile App Technical & UI Specification

> **Purpose:** Complete developer handoff specification to build the native **Flutter** mobile app (`Android` & `iOS`) with 1:1 UI, workflow, security, and offline parity with the production web app (`Fin-Route-Sub-Product-Frontend`).
> **Backend Compatibility:** Connects directly to the **existing Master & Tenant Supabase databases and Edge Functions** — no backend rewrite is required.

---

## 1. High-Level Architecture

FinRoute Collect uses a **two-tier Supabase architecture**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         FLUTTER MOBILE APP                              │
│  UI (Material 3 + Custom Theme) · Bilingual (EN / తెలుగు)               │
│  Local Offline Outbox (SQLite / Drift) · Secure Token Storage           │
└───────────────┬───────────────────────────────────┬─────────────────────┘
                │                                   │
                ▼                                   ▼
┌───────────────────────────────┐   ┌─────────────────────────────────────┐
│   MASTER SUPABASE PROJECT     │   │    TENANT SUPABASE PROJECT (1/biz)  │
│  (Auth, Directory, Edge Fns)  │   │  (Isolated Borrower Ledger DB)      │
│                               │   │                                     │
│ Edge Functions:               │   │ Tables (RLS-protected):             │
│ • tenant-login                │   │ • villages                          │
│ • tenant-session              │   │ • customers                         │
│ • super-admin-login           │   │ • weeks                             │
│ • admin-tenants               │   │ • payments                          │
│ • tenant-backup               │   │ • weekly_reconciliation             │
│ • keep-alive                  │   │ • loan_archive                      │
│ • track                       │   │ • tenant_settings                   │
│ • report-error                │   │ • periods                           │
│                               │   │ • adjustments                       │
│                               │   │ • change_log / finroute_schema_ver  │
│                               │   │ Storage: period-reports (private)   │
└───────────────────────────────┘   └─────────────────────────────────────┘
```

### Critical Security Rules for Flutter
1. **Never bundle `service_role` keys, `GITHUB_ACTIONS_TOKEN`, or `BACKUP_CRON_SECRET` in Flutter.** Only bundle the **Master Supabase URL** and **Master Publishable/Anon Key**.
2. **Tenant credentials come dynamically from `tenant-login`:** After authenticating the operator against the Master Edge Function `tenant-login`, the server returns the tenant's Supabase URL, anon key, and short-lived tenant JWT session.
3. **Store auth tokens & session metadata in `flutter_secure_storage`**, not plain `SharedPreferences` (only non-sensitive UI preferences like language `'en'|'te'` or tour progress go in `SharedPreferences`).
4. **Never cache Supabase API responses in HTTP caches.** Offline ledger editing relies on the **local encrypted/app-private SQLite cache + Outbox queue**, not HTTP response caching.

---

## 2. Design System & UI Parity

| Token | Value | Usage |
|---|---|---|
| Primary Brand Blue | `#2563EB` (`blue-600`) / `#4F46E5` (`indigo-600`) | Primary CTAs, active tabs, headers, gradients |
| App Background | `#F8FAFC` (`slate-50`) | Scaffold background |
| Card Surface | `#FFFFFF` (`white`) with `1px` `#E2E8F0` (`slate-200`) border | Cards, modals, tables |
| Primary Text | `#0F172A` (`slate-900`) | Headings, balances, customer names |
| Muted Text | `#64748B` (`slate-500`) | Subtitles, metadata, labels |
| Success / Paid | `#059669` (`emerald-600`) / `#ECFDF5` (`emerald-50`) | Paid badges, synced state, positive cash |
| Warning / Pending | `#D97706` (`amber-600`) / `#FFFBEB` (`amber-50`) | Unsynced outbox, pending items, period reminders |
| Danger / Overdue | `#DC2626` (`red-600`) / `#FEF2F2` (`red-50`) | Errors, failed sync, delete actions |
| Fonts | **Inter** (English) + **Noto Sans Telugu** (`te`) | Match web typography via `google_fonts` or bundled `.ttf` |
| Bilingual Toggle | `'en'` (English) / `'te'` (తెలుగు) | Must mirror `src/utils/translations.js` & `landingContent.js` |
| Currency Format | Indian Numbering (`₹1,23,456`) | Mirror `formatINR` / `formatDecimalINR` in `src/utils/formatters.js` |
| Card & Input Geometry | `12px` (`rounded-xl`) cards, `8px` (`rounded-lg`) buttons, `1px` `#E2E8F0` border | Subtle elevation (`shadow-xs`), crisp borders over heavy shadows |

### 2.1 Visual Screen Layout (Mobile Portrait Reference)
```
┌─────────────────────────────────────────────────────┐
│ [Logo] FinRoute Collect     [All changes saved ✓]   │ ← Row 1: Logo + Title + Sync Pill
│ 🏢 Business Name ▾ · Weekly Collections & Ledger    │ ← Row 2: Clickable Lender Profile + Day
│ [EN|తెలుగు] [Guide] [+ Customer] [+ Week] [More ▾]  │ ← Action Toolbar
├─────────────────────────────────────────────────────┤
│ ⚠ 2 change(s) waiting for internet      [Sync Now]  │ ← SyncStatusBar (only when pending/failed)
├─────────────────────────────────────────────────────┤
│ ┌───────────────────┐ ┌───────────────────┐         │
│ │ ORIGINAL   [Cap]  │ │ PAYABLE   [Cycle] │         │
│ │ ₹4,50,000         │ │ ₹5,40,000         │         │
│ └───────────────────┘ └───────────────────┘         │ ← KpiDeck (2 cols mobile,
│ ┌───────────────────┐ ┌───────────────────┐         │   3 cols tablet, 5 cols wide)
│ │ COLLECTED         │ │ BALANCE DUE       │         │
│ │ ₹3,20,000         │ │ ₹2,20,000         │         │
│ └───────────────────┘ └───────────────────┘         │
│ ┌─────────────────────────────────────────┐         │
│ │ TODAY'S NET CASH IN HAND     ₹42,500    │         │
│ └─────────────────────────────────────────┘         │
├─────────────────────────────────────────────────────┤
│ [Tracker (42)] [Archive (8)]  [Full Table|Quick⚡]  │ ← Toolbar
│ [🔍 Search...] [🏡 All Villages ▾] [All Statuses ▾] │
│ [All Villages] [🏡 Ramapur] [🏡 Kothapeta] ...      │ ← Village Jump Pills (>1 village)
├─────────────────────────────────────────────────────┤
│ Week: [Week 12 (07 Dec) ▾]   [All] [Vlg1] [Vlg2]    │ ← QuickCollectView
│ ┌─────────────────────────────────────────────────┐ │
│ │ Ravi Kumar ⓘ                [Active] [Bal:₹4k] │ │
│ │ Paid: ₹0   [Prev ₹500] [Clear ₹4,000]           │ │
│ │ [ ₹ 500        ] [✓ Save & Next ↵]              │ │
│ └─────────────────────────────────────────────────┘ │
│ (Card turns light-green border when week > ₹0)      │
└─────────────────────────────────────────────────────┘
```

---

## 3. Authentication, Session & Single-Device Enforcement

### 3.1 Operator Login Flow (`LoginScreen`)
- **UI:** Brand logo, Email/Username field, Password field (with eye toggle), **"Remember me"** checkbox, **"Sign In"** button, **"Forgot Password?"** info/WhatsApp help link, and subtle **"Admin"** entry.
- **Backend Handling (`tenant-login` Edge Function):**
  1. Flutter sends `POST /functions/v1/tenant-login` with `{ email, password, deviceSessionId, deviceLabel }`.
  2. `tenant-login` enforces per-IP + per-account rate limiting (`login_rate_limits` / `20261207_login_rate_limit.sql`), verifies credentials against Master DB, checks tenant active/subscription status, and registers the active device session.
  3. Returns tenant connection details (`tenantUrl`, `tenantAnonKey`, `tenantSession` JWT, `businessName`, `clientName`, `expiresAt`, `tenantAuthRequired`, `deviceSessionManaged`).
  4. Flutter initializes a second `SupabaseClient` instance for that tenant using `tenantUrl`, `tenantAnonKey`, and sets the returned JWT session.

### 3.2 Single-Device Session & Heartbeat (`sessionService.js` / `deviceSession.js`)
- **Frontend:**
  - Generate and persist a stable `deviceSessionId` (UUID) per app install.
  - While the ledger is open and online, send a heartbeat every ~60s (or on app resume) to `POST /functions/v1/tenant-session`.
  - Session timeout: respect `expiresAt` (and 5-minute idle/session rule when configured).
- **Backend (`tenant-session` Edge Function):**
  - Verifies whether this `deviceSessionId` is still the active session for the tenant (if another device signed in or a Super Admin clicked **End Session**, it returns invalid/revoked).
  - On revocation (`SIGNED_OUT` or invalid session), Flutter clears the session and returns to `LoginScreen` with a warning toast.
- **Offline Launch Rule:**
  - If the operator opens the app **offline** (`ConnectivityResult.none`) while a valid local session exists, **do not log them out** on network error. Load the cached local ledger and let them record payments into the Outbox; re-verify session once connectivity returns.

### 3.3 Password Change (`ChangePasswordModal`)
- Shown in header menu when `auth.deviceSessionManaged` is true.
- Validates current password, new password strength rules (matching `src/utils/password.js`), and calls the backend password update endpoint.

---

## 4. Operator Screens & Sections (1:1 Parity)

### 4.1 Welcome / Landing Screen (`LandingPage.jsx`)
*(Shown when not signed in; optional for mobile if user opens directly to Login, or kept as a clean onboarding welcome screen)*
- **Sections:** Header (Logo, EN/తెలుగు switch, **Partner Sign In** button), Hero summary, Features overview, Data Privacy & Backup highlights, How It Works steps, FAQ accordion, WhatsApp Contact form (`buildContactMessage`).
- **Analytics:** Sends 1 `visit` event per app session to `POST /functions/v1/track` (no PII).

### 4.2 Main Ledger Shell (`App.jsx` + `Header.jsx`)
- **Top App Bar (`Header`):**
  - **Mobile Row 1:** FinRoute logo + `FinRoute Collect` title + Cloud/Sync pill (`All changes saved ✓` / `Saving N…` / `N change(s) waiting for internet` / `N change(s) need attention`). Hide `Sub-Product` badge on narrow phones (`<sm`) to prevent multi-line crowding.
  - **Mobile Row 2:** Tappable `🏢 Business Name` badge (opens **Lender Details** screen) + dynamic subtitle `A FinRoute Product • {collectionDay || 'Weekly'} Collections & Ledger` (never hardcode "Sunday").
  - **Primary Daily Actions:** `EN | తెలుగు` Language toggle, `Guide` (Guided Tour), `+ Customer`, `+ Week`.
  - **Export Menu:** `Download PDF`, `Export CSV`.
  - **Overflow Menu (`More` / `⋮`):** `Add Village`, `Delete Week`, `Archive & Renew`, `History`, `Periods`, `My Data (JSON Backup)`, **`Lender Details`**, `Change Password`, `Logout`.
- **Sync Status Banner (`SyncStatusBar.jsx`):**
  - Appears when outbox has pending, syncing, auth-blocked, or failed items.
  - Displays pending count, **"Sync Now"** button, and **"View / Retry Failed"** action if any mutation failed.
- **4-Month Period Reminder Banner:**
  - When open period reaches 4 months (`getPeriodDue`), shows a dismissible/snoozable reminder banner prompting to review & close the period.

### 4.3 KPI Summary Deck (`KpiDeck.jsx`)
Responsive grid (`2` columns on phone, `3` on tablet, `5` on wide screens) showing 5 exact cards computed from the active period (`useLedgerCalculations.js`):
1. **Original Amount** (`Capital` pill, `#2563EB` blue) — sum of sanctioned principal across active customers.
2. **Total Payable** (`Cycle` pill, `#4F46E5` indigo) — sum of total cycle repayment obligation (`totalDisbursed`).
3. **Total Collected** (`#059669` emerald) — sum of all payments + adjustments.
4. **Balance Due** (`#DC2626` red) — total outstanding balance (`totalBalance`).
5. **Today's Net Cash in Hand** (spans full 2 columns on mobile; `#0F172A`/`#059669` when positive, `#DC2626` red when negative).

### 4.4 Toolbar & Mode Switcher (`Toolbar.jsx`)
- **Primary Tab Switcher:**
  - **Tracker (`activeCount`)** — active customer ledger
  - **Archive (`archiveCount`)** — completed/archived loans (`ArchiveTable.jsx`)
- **View Mode Toggle (when on Tracker tab):**
  - **Full Table** (`trackerViewMode = 'table'`) — multi-week spreadsheet grid + bottom Weekly Cash Reconciliation
  - **Quick Collect** (`trackerViewMode = 'quick'`, default/recommended on phones) — focused single-week collection workflow
- **Search & Filters:**
  - **Search Bar:** Instant filter by customer name, village, or phone number.
  - **Village Filter Dropdown + Scrollable Quick-Jump Pills:** `All Villages` or specific village divider (`villages`), with quick-jump pills shown whenever `villages.length > 1`.
  - **Status Filter Dropdown:** `All Statuses` (`all`), `Active Only` (`active`), `Paid Off Only` (`paidoff`).
- **Period Selector (when periods enabled):** Switch between Open Period and read-only Closed Periods.

### 4.5 Quick-Collect Mode (`QuickCollectView.jsx`)
*Designed specifically for fast field collection on phones (uses the lender's configured `collectionDay` or "Weekly Quick Collect" — never hardcode "Sunday"):*
- **Week Selector:** Defaults to the latest open week; allows switching weeks.
- **Village Quick-Jump Chips:** Jump directly to any village section.
- **Customer Cards List (`QuickPaymentCard`):**
  - Shows Customer Name + info icon `(i)` (tap opens **Customer Quick Sheet**), Village badge, Balance, and Status pill (`Active`, `Paid Off`, etc.).
  - **Visual Paid State:** Card border/tint turns soft emerald (`#ECFDF5`) as soon as the selected week has an amount `> 0`.
  - **Quick-Fill Preset Chips:** One-tap previous week's amount (`prevWeekAmount`) and **Clear Balance** (`balance + currentPaidForWeek` to pay off in full).
  - **Auto-Advance Focus:** Saving via preset chip or keyboard `Done`/`Enter` commits `UPSERT_PAYMENT` to the Outbox and automatically moves focus to the next customer card's input (`onFocusNext`).
  - **Paid-Off Renewal:** When `status === 'Paid Off'`, displays a **Renew** action button to archive & start a new loan cycle.

### 4.6 Full Ledger Grid (`TrackerTable.jsx`)
- **Exact Column Order (Left → Right):**
  1. `#` (hidden on narrow phones; sticky on `sm+`)
  2. `Name` (sticky left column; tap opens Customer Quick Sheet)
  3. `ID` (Customer ID)
  4. `Total Payable (₹)`
  5. `Week 1, Week 2, …` (horizontally scrollable weekly payment columns with editable date sub-header)
  6. `Account Summary` group (3 sub-columns: `Total Paid`, `Balance Due`, `Status`)
  7. `Phone`
  8. `Disbursed Date`
  9. `Original Amount`
  10. `Actions`
- **Village Divider Rows:** Full-width colored section headers separating customers by village (not a separate column).
- **Inline Cell Editing:** Tap any week cell for an active customer in an open period → edit payment amount → blur/submit queues `UPSERT_PAYMENT` into the Outbox.
- **Row Reordering:** Drag-and-drop or move up/down arrows to reorder customers within/across villages (`row_order` column).
- **Closed Period Lock:** All payment cells and edit actions are strictly read-only when viewing a closed period.

### 4.7 Customer Quick Sheet (`CustomerQuickSheet.jsx`) & Modals (`AppModals.jsx`, `Modals.jsx`)
- **Customer Quick Sheet (Bottom Sheet):**
  - Customer profile (Name, Phone with tap-to-call, Village, Start Date, Loan Amount, Weekly Target, Notes).
  - Payment timeline across all weeks + adjustments.
  - Quick actions: **Edit Customer**, **Renew Loan** (`CustomerRenewModal`), **Archive** (`ArchiveModal`), **Delete Customer** (`DeleteCustomerModal`).
- **All Ledger Modals (`AppModals.jsx`):**
  - `AddCustomerModal`: Name, Phone, Village selector (existing villages or create new), Principal/Loan Amount, Weekly Amount, Start Date → queues `UPSERT_CUSTOMER` (+ `UPSERT_VILLAGE`).
  - `AddVillageModal`: Creates a named village divider (`villages` table).
  - `CustomerRenewModal`: Renews a paid-off/completed customer into a new loan cycle (archives previous cycle + resets active loan).
  - `AddWeekModal` / `ConfirmModal` (Delete Week): Auto-generates next week label & date (`weeks` table) or deletes a week with confirmation.
  - `ArchiveModal`: Moves a completed customer loan to `loan_archive`.
  - `DeleteCustomerModal`: Confirms deletion of customer and associated payments.
  - **Week-1 Date Recalculation (`recalculateWeeksFromWeekOne`):** Changing Week 1's date automatically shifts subsequent weeks by +7 days each and persists them.

### 4.7a Core Data Rules, Adjustments & Pagination
- **Customer Normalization (`src/utils/customerNormalization.js`):** On load, normalize divider rows (`isVillageDivider`, `_rowId`) and drop exact duplicate empty rows with no ID, phone, or payments.
- **Adjustments (`adjustments` table & `src/utils/periods.js`):** Customer adjustments (`customerAdjustmentTotal`, `attachAdjustmentTotals`) are included in total paid and remaining balance calculations.
- **Pagination (`src/utils/pagination.js`):** Large tables (`TrackerTable`, `ArchiveTable`, Super Admin lists) support paginated slices (`ListView.builder` / page controls) to keep mobile rendering smooth.
- **Crash Reporting (`src/services/errorReporter.js` & `ErrorBoundary.jsx`):** Uncaught Flutter errors (`FlutterError.onError` / `PlatformDispatcher.instance.onError`) should send sanitized error reports (with app version/build ID, no borrower PII) to `POST /functions/v1/report-error`.
- **Footer (`src/components/Footer.jsx`):** Compact FinRoute brand footer at the bottom of scrollable views.

### 4.8 Weekly Cash Reconciliation
- Per-week financial summary (`weekly_reconciliation` table):
  - `Prev Cash` (previous cash in hand)
  - `Collected` (auto-summed from customer payments for that week)
  - `Expenses` (editable)
  - `Amount Given` (new loans given that week, editable)
  - `Salaries` (editable)
  - `Closing Cash in Hand` (auto-calculated)

### 4.9 Archive & Renewals (`ArchiveTable.jsx`)
- Lists completed/archived loans from `loan_archive` with 11 columns: `#`, `Date Archived`, `ID`, `Name`, `Village`, `Payable`, `Total Repaid`, `Final Balance`, `Status`, `Reason / Notes`, `Actions`.
- Supports **Archive & Renew**: moves current completed loan summary to `loan_archive` and resets/creates a new active loan cycle for the customer.

### 4.10 Change History (`ChangeHistoryModal.jsx`)
- Displays audit trail (`change_log` table / `src/utils/changeLog.js`) showing who edited which customer/payment/week, old value → new value, and timestamp.

### 4.11 4-Month Period Closing (`PeriodsModal.jsx`, `ClosePeriodModal.jsx`)
- **Periods Modal:** Lists all periods (`periods` table) with date ranges, open/closed status, and buttons to download stored period reports (PDF, CSV, JSON) from the private `period-reports` Supabase Storage bucket via short-lived signed URLs.
- **Close Period Modal (`periodClose.js`):**
  1. Checks that Outbox has **0 pending/unsent changes** first (blocks close and offers "Sync & Retry" if offline/unsent).
  2. Shows reconciled period totals for review.
  3. Generates the **Period PDF, CSV, and JSON**, uploads them to `period-reports` bucket, locks the current period (`status = 'closed'`), and opens the next period cleanly.

### 4.11a Lender Details Screen (`LenderProfileModal.jsx`)
*Separate view/edit screen accessible from Header's `More → Lender Details` or by tapping the `🏢 Business Name` pill:*
- **Fields (View & Edit modes):**
  - `Business Name` (required)
  - `Lender / Owner Name`
  - `Phone Number`
  - `Collection Day` (`Weekly / Flexible`, `Sunday`–`Saturday`, `Daily`)
  - `Account Email` (read-only)
  - `Route / Office Notes`
- **Persistence:** Saves to `tenant_settings` (`008_lender_profile.sql`) with local cache fallback; immediately updates Header subtitle and Quick Collect label.

### 4.12 Guided Tour (`src/components/tour/`)
- Interactive step-by-step walkthrough (`GuidedTour.jsx`) in English & Telugu covering: Ledger basics, Quick Collect, Adding Customers/Weeks, Cash Reconciliation, History, Periods, and My Data backups.
- Uses `tutorial_coach_mark` / `OverlayEntry` in Flutter, persisting progress in `SharedPreferences`.

---

## 5. Super Admin Screens (1:1 Parity with `SuperAdminPanel.jsx`)

*Accessible from Login screen's Admin entry; authenticates via `POST /functions/v1/super-admin-login`.*

All Admin operations route through the authenticated Master Edge Function **`admin-tenants`**:
1. **Tenants Directory (`Tenants` tab):**
   - Searchable list of all tenant businesses, subscription status, DB schema version badge (`TenantVersionBadge.jsx`: `001`–`007`), active session status (`ActiveSessionInfo.jsx`), last backup date, and DB size indicator (`dbSize.js`).
   - Actions: **View/Edit Tenant** (`SuperAdminModals.jsx`), **Create Tenant** (defaults `tenant_auth_required = true`), **End Active Session**, **Test Connection**, **Delete Tenant** (`DeleteTenantModal.jsx`), **View Backups** (`TenantBackupsPanel.jsx` — list & download via 300s signed URLs), **View Periods** (`TenantPeriodsPanel.jsx`).
2. **Admin Configuration (`Admins` tab):**
   - List/search Super Admins & Operations Admins (`user_roles`), add/remove administrators.
3. **Keep-Alive & Health Logs (`Logs` tab — `SuperAdminHealthLogs.jsx`):**
   - Shows `master_db_health_logs` entries (Master + every Tenant DB status, latency ms, timestamp), **Scheduled Jobs** status card (`ScheduledJobsCard.jsx`), **"Ping & Wake All DBs"** button, and **Clear Logs**.
   - Includes **Client Error Reports** (`ClientErrorsPanel.jsx` reading `client_errors`).
4. **GitHub Actions (`Actions` tab — `GithubActionsTab.jsx`):**
   - Calls `admin-tenants` (`get_github_actions` & `get_github_action_jobs`).
   - Shows all 4 workflows (`CI`, `E2E smoke tests`, `Nightly tenant backups`, `Supabase Keep-Alive`), workflow filter pills, status badges, durations, expandable step-by-step job breakdown, and link to GitHub run.
5. **Analytics (`Analytics` tab — `SuperAdminAnalytics.jsx`):**
   - Calls `admin-tenants` (`analytics_summary`) for 14-day/multi-period landing visits, logins, backups, and guide usage.
6. **Tenant Setup Guide (`Guide` tab — `TenantSetupGuide.jsx`):**
   - Copyable SQL migration scripts (`001`–`007`) and setup checklist for onboarding new tenant Supabase projects.

---

## 6. Offline Outbox & Sync Engine (Critical Module)

Replaces `src/services/outbox.js` + `src/services/outboxExecutors.js` + `src/hooks/useOutbox.js`:
1. **Local Database (Drift / SQLite):**
   - Store a local mirror of the active tenant's ledger (`villages`, `customers`, `weeks`, `payments`, `weekly_reconciliation`, `loan_archive`, `periods`, `adjustments`, `tenant_settings`) keyed by `tenantId` / `email`.
   - Store an **`outbox_queue`** table: `(id, tenant_key, action_type, payload_json, status ['pending'|'sending'|'failed'], retry_count, last_error, created_at)`.
2. **Optimistic UI:**
   - Every edit (payment, customer, village, week, reconciliation) immediately updates the in-memory & local SQLite ledger state and enqueues an outbox item.
3. **Ordered FIFO Execution:**
   - A background/foreground sync worker drains `outbox_queue` **strictly in FIFO order** when online (`connectivity_plus`).
   - Coalesces rapid repeated edits to the same `(customer_id, week_id)` payment cell before sending.
   - On `401/403` auth error: pauses outbox with `authBlocked = true` and prompts re-login without discarding queued edits.
   - On network error: keeps item `pending` with exponential backoff.

---

## 7. Exports (PDF, CSV, JSON Backup)

1. **PDF Report (`generatePdfReport.js` equivalent):**
   - Use Flutter `pdf` package (with bundled Noto Sans Telugu `.ttf` + Inter `.ttf` so Telugu names render crisply!).
   - Layout: Business header, FinRoute logo, period/date range, KPI summary, full customer payment grid, village totals, and weekly cash reconciliation table.
   - Save/preview/share via `printing` & `share_plus`.
2. **CSV Export (`exportCSV.js` equivalent):**
   - UTF-8 with BOM (`\uFEFF`) so Excel opens Telugu text cleanly.
   - Includes customer ledger rows + weekly reconciliation rows.
3. **JSON Full Backup (`downloadBackup.js` equivalent):**
   - Exports complete tenant snapshot JSON for local device sharing/saving ("My data").

---

## 8. Recommended Flutter Stack & Milestones

### Recommended Packages
- **Backend:** `supabase_flutter`
- **State Management:** `flutter_riverpod` (or `bloc`)
- **Offline Storage & Outbox:** `drift` (SQLite) + `flutter_secure_storage` + `shared_preferences`
- **Connectivity:** `connectivity_plus`
- **Localization & Fonts:** `google_fonts` (or bundled `Inter` + `NotoSansTelugu`)
- **Exports & Sharing:** `pdf`, `printing`, `csv`, `share_plus`, `path_provider`
- **Guided Tour:** `tutorial_coach_mark`
- **Links & Phone Calls:** `url_launcher`

### Suggested Delivery Milestones
1. **M1 — Foundation & Auth:** Project setup, theme, EN/TE localization, `flutter_secure_storage`, `tenant-login`, `tenant-session` heartbeat, offline session guard.
2. **M2 — Local SQLite Mirror & Outbox:** Drift schema, FIFO outbox queue, `SyncStatusBar`, connectivity listener.
3. **M3 — Core Collection Screens:** `KpiDeck`, `Toolbar`, `QuickCollectView`, `TrackerTable` (sticky grid), `CustomerQuickSheet`, Add/Edit Customer & Village, Week management.
4. **M4 — Financials, Periods & Exports:** Weekly Reconciliation, `ArchiveTable` + Renew, `ChangeHistoryModal`, `PeriodsModal` + `ClosePeriodModal`, Telugu-safe PDF/CSV/JSON exports.
5. **M5 — Admin Portal & Polish:** `SuperAdminPanel` (all 6 tabs including `GithubActionsTab`), `GuidedTour`, error reporting (`report-error`), QA on Android & iOS.
