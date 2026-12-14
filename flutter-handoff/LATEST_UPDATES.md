# FinRoute Collect — Latest Implementations & Updates for Flutter Developer

> **Updated:** December 14, 2026  
> **Scope:** All new features, UI improvements, API contracts, and database additions shipped after the initial `FLUTTER_MOBILE_APP_SPEC.md` handoff. Please include all 5 items below in the Flutter build.

---

## 1. Compact Mobile Header & Configurable Collection Day (No Hardcoded "Sunday")
- **Mobile Header Layout Fix:**
  - Use a clean 2-row App Bar on narrow phones so brand elements never stack vertically:
    - **Row 1:** FinRoute logo + Save Status pill (`All changes saved ✓` / `Saving N…` / `waiting for internet`). Hide the `Sub-Product` pill on narrow mobile screens.
    - **Row 2:** `FinRoute Collect` title, tappable `🏢 Business Name` chip (opens **Lender Details**), and dynamic subtitle `A FinRoute Product • {collectionDay || 'Weekly'} Collections & Ledger`.
- **No Hardcoded "Sunday":**
  - Replace all hardcoded `"Sunday"` labels (Header, Quick Collect header, Toolbar tooltip, Loading Screen, Footer, Landing Page) with the lender's configured `collectionDay` (or `"Weekly"` / `"వారపు"` when unset).

---

## 2. Dedicated Lender Details Screen (`LenderProfileModal` + Tenant Update `008`)
- **Entry Points:** Accessible from Header **More (`⋮`) → Lender Details** AND by tapping the `🏢 Business Name` chip in the header.
- **View & Edit Modes:**
  - `Business Name` (required)
  - `Lender / Owner Name`
  - `Phone Number`
  - `Collection Day` dropdown: `Weekly (Flexible / Any Day)`, `Sunday` through `Saturday`, or `Daily`
  - `Account Email` (read-only)
  - `Route / Office Notes`
  - **Read-only Plan Summary Strip** (shown when `planDurationMonths` or `planEndDate` is set): displays duration in months and end date (`DD/MM/YYYY`), color-coded amber when `≤ 3` days left and red when expired.
- **Backend Persistence:**
  - Tenant DB table `public.tenant_settings` (Tenant Update `008_lender_profile.sql`: columns `business_name`, `lender_name`, `phone`, `collection_day`, `notes`, schema version `8`).
  - Cache locally on device and gracefully fall back if an older tenant DB does not have Update `008` yet.

---

## 3. Lender Plan Duration & 3-Day Expiry Alert Banner
- **Master DB Schema (`20261210_tenant_plan_duration.sql`):**
  - `public.master_tenants.plan_duration_months` (`integer`, nullable, `1–120`)
  - `public.master_tenants.plan_end_date` (`date`, `YYYY-MM-DD`, nullable)
  - **Important:** Keep `planEndDate` completely separate from `auth.expiresAt` (which controls the login session timeout).
- **Backend API Contracts:**
  - `tenant-login` now returns `planDurationMonths` and `planEndDate` in the login JSON payload. Store both in the local session object.
  - `admin-tenants` (`list_tenants`, `create_tenant`, `update_tenant_full`) accepts and returns `planDurationMonths` and `planEndDate` (auto-computing `planEndDate` from duration with month-end clamping if omitted).
- **Admin UI (Flutter Admin Portal):**
  - **Add Tenant & Edit Tenant forms:** Add **Months of Duration** (number input + quick-fill chips `1M`, `3M`, `6M`, `12M` that auto-fill the date) and **End Date of Usage** (date picker).
  - **Tenants Directory:** Show compact expiry indicator under the Active/Suspended status pill (`Ends DD/MM/YYYY`, amber `⚠ Ends in Xd`, or red `Expired (DD/MM/YYYY)`).
- **Lender Alert Banner (`PlanExpiryBanner`):**
  - Render right below `SyncStatusBar` (above `KpiDeck`), **soft alert only** (never blocks login or ledger edits):
    - **3 days to 1 day left (`1 <= daysLeft <= 3`):** Amber banner (English & Telugu) — *"Your FinRoute Collect plan is closing in X day(s) (ends DD/MM/YYYY). Please contact FinRoute support to renew."* + WhatsApp **Renew Now** button (`+91 89783 88567`) + **Dismiss for today** button (persisted per day in `SharedPreferences`).
    - **Ends today (`daysLeft === 0`):** Amber banner — *"Your FinRoute Collect plan is closing today (DD/MM/YYYY)."*
    - **Expired (`daysLeft < 0`):** Persistent red banner — *"Your FinRoute Collect plan ended on DD/MM/YYYY. Please contact FinRoute support to renew."* (no dismiss button until renewed by Admin).

---

## 4. Dedicated In-App Legal Screens (Privacy Policy & Terms & Conditions)
- **Never navigate users to external `fin-route.site/privacy` or `fin-route.site/terms` URLs.**
- Build an in-app **Legal Screen** with switchable **Privacy Policy** and **Terms & Conditions** tabs and a **Back** button, reachable from:
  - Landing screen footer
  - Login screen (consent checkbox links + bottom footer)
  - Authenticated Ledger footer
- **Required Content (mirror `src/components/LegalScreen.jsx`):**
  - **Privacy Policy:** Per-tenant PostgreSQL isolation + RLS, BCrypt/Argon2 password hashing, zero data selling/sharing, offline Outbox privacy (never caching Supabase responses), nightly backups, private `period-reports` signed URLs, **India DPDP Act, 2023 & IT Act, 2000** rights, and Grievance Officer contact (`+91 89783 88567`).
  - **Terms & Conditions:** Record-keeping software disclaimer (not a bank/NBFC), **Section 2: Explicit Consent & Data Authorization** (operator sign-in consent, lender's borrower-consent responsibility, backup/offline/telemetry consent, withdrawal of consent), single-device session rule, offline sync & 4-month period locking, limitation of liability, and **15–30 day good-faith early dispute resolution** under Indian law.

---

## 5. Admin Log Deletion, Error Resolution, Pagination & Uniform Dialogs
- **New `admin-tenants` Edge Function Actions:**
  - `clear_all_master_logs`: Deletes all rows from `master_db_health_logs`, `master_backup_runs`, and `master_client_errors`.
  - `clear_tenant_logs` (`{ tenantId, tenantEmail }`): Deletes all previous logs for that specific lender across **both Master DB** (`master_db_health_logs`, `master_backup_runs`, `master_client_errors`) **and that lender's Tenant DB** (`audit_logs`, `change_log`)—without touching real payments, customers, or stored backup files.
  - `delete_client_error` (`{ id }`): Marks a single operator error report as resolved and deletes it from `master_client_errors`.
  - `clear_client_errors`: Clears all operator error reports.
- **Admin UI Additions:**
  - **Keep-Alive & Health Logs header:** Add **Delete All Master Logs** button.
  - **Tenants Directory row actions & Tenant Activity modal:** Add per-lender **Clear Logs** button.
  - **App Errors from Operators panel:** Add per-row **Resolved** button and header **Clear All** button.
- **Pagination Across All Log Screens & Modals:**
  - Paginate all log views (instead of rendering huge unpaginated lists):
    - Tenant Activity & Audit Logs modal: `15 / page`
    - Operator Change History modal: `20 / page`
    - App Errors from Operators: `15 / page`
    - GitHub Actions Workflows tab: `10 / page`
    - Keep-Alive & Health Logs: `25 / page`
- **Uniform Custom Dialogs & Toasts:**
  - Always use custom styled confirmation dialogs (`AlertDialog` matching `ConfirmModal`) and `SnackBar` toasts for all destructive actions and status messages—never raw system popups.

---

## 6. Super-Admin "Clear Lender Database" (With Mandatory Reason)
- **Backend (`admin-tenants` action `clear_tenant_database`):**
  - Payload: `{ tenantId, reason }` (server enforces `reason.trim().length >= 10`).
  - Permanently deletes ledger data in that lender's Tenant DB in strict order (`periods`, `payments`, `adjustments`, `weekly_reconciliation`, `loan_archive`, `customers`, `villages`, `weeks`).
  - **Preserves safely:** Lender personal details (`master_tenants`), login credentials (`master_credentials` + Tenant Auth user), DB config (`master_db_configs`), `tenant_settings`, and `finroute_schema_version`.
  - Records a `TENANT_DB_CLEARED` audit entry with the admin's email and reason.
- **Admin UI (`ClearTenantDbModal`):**
  - Per-lender **Clear DB** button (`Database` icon) in **Tenants Directory** row actions.
  - Opens a high-safety modal requiring both a **proper reason (≥ 10 characters)** and typing the lender's **email** to confirm.
