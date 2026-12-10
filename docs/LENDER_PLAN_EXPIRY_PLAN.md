# Lender Plan Duration & 3-Day Expiry Alert — Implementation Plan

> **Status:** **Completed** (Option 1: soft renewal alert banner — SQL migration, `admin-tenants` + `tenant-login` updates, Admin Add/Edit/Directory UI, bilingual `PlanExpiryBanner`, `LenderProfileModal` plan strip, and `tests/planExpiry.test.js` implemented).
> **Goal:** Allow Super Admins to set **Months of Duration** and **End Date of Usage** when adding or editing a lender, and automatically show a clear renewal alert banner to the lender starting **3 days before the end date**—without disturbing any existing session, offline outbox, ledger, or UI behavior.

---

## 1. Non-Breaking Design Principle

> [!IMPORTANT]
> `auth.expiresAt` is already used by [App.jsx](file:///c:/Fin-Route-Sub-Product-Frontend/src/App.jsx#L253) for the **login session timeout** (`Date.now() + sessionDuration`).  
> To avoid breaking session expiration or offline launches, plan duration and end date will be stored in **separate, dedicated fields**: `plan_duration_months` and `plan_end_date` (mapped to `auth.planDurationMonths` and `auth.planEndDate`).

- Existing lenders with `plan_end_date = NULL` continue working identically with **no banner** until an Admin sets a plan end date.
- The offline outbox, single-device session rule, PWA shell, KPI deck, Quick Collect, and Full Table remain untouched.

---

## 2. Phase 1 — Master Database Migration

Create `supabase/migrations/20261210_tenant_plan_duration.sql` (idempotent, safe to run twice):

```sql
ALTER TABLE public.master_tenants
  ADD COLUMN IF NOT EXISTS plan_duration_months integer
    CHECK (plan_duration_months IS NULL OR plan_duration_months > 0),
  ADD COLUMN IF NOT EXISTS plan_end_date date;
```

- **Why `date` for `plan_end_date`:** Subscriptions end on a calendar day (e.g., `2027-03-10`), avoiding timezone-shift bugs where a UTC timestamp looks 1 day off in IST.
- **Zero Tenant DB changes needed:** This lives strictly in the **Master Supabase project**.

---

## 3. Phase 2 — Backend Edge Functions

### A. `supabase/functions/admin-tenants/index.ts`
1. **`list_tenants`:** Include `plan_duration_months` and `plan_end_date` in the `master_tenants` select query.
2. **`create_tenant`:**
   - Accept optional `planDurationMonths` (positive integer) and `planEndDate` (`YYYY-MM-DD`).
   - If `planDurationMonths` is provided and `planEndDate` is omitted, auto-compute `planEndDate` by adding `planDurationMonths` months to today's date.
   - Validate: `planDurationMonths` must be an integer between `1` and `120`; `planEndDate` must match `^\d{4}-\d{2}-\d{2}$`.
   - Save both on `master_tenants`.
3. **`update_tenant`:**
   - Allow Super Admin to update or extend `planDurationMonths` and `planEndDate` (for renewals or plan adjustments).

### B. `supabase/functions/tenant-login/index.ts`
- Fetch `plan_duration_months` and `plan_end_date` from `master_tenants` for the signed-in `tenantId`.
- Return `planDurationMonths` and `planEndDate` in the `tenant-login` profile payload.
- Preserve both fields in `src/services/masterAuthService.js` and `src/App.jsx` (`auth` session object) so they survive reloads and offline launches.

---

## 4. Phase 3 — Pure Date & Alert Helper (`src/utils/planExpiry.js`)

Create a pure, unit-tested helper module:
- **`calculatePlanEndDate(durationMonths, baseDate = new Date())`:**
  - Adds `durationMonths` calendar months with safe month-end clamping (e.g., `Jan 31 + 1 month → Feb 28/29`) and returns `YYYY-MM-DD`.
- **`getPlanExpiryStatus(planEndDate, now = new Date())`:**
  - Compares `planEndDate` against today's local date (midnight-to-midnight) to compute `daysLeft`:
    - `planEndDate` missing/invalid → `{ state: 'none', daysLeft: null }`
    - `daysLeft > 3` → `{ state: 'ok', daysLeft }`
    - `0 <= daysLeft <= 3` → `{ state: 'expiring_soon', daysLeft }` *(triggers the 3-day warning alert)*
    - `daysLeft < 0` → `{ state: 'expired', daysLeft }` *(triggers the expired renewal alert)*

---

## 5. Phase 4 — Admin Panel UI Changes

### A. Add Tenant Modal (`src/components/SuperAdminModals.jsx` & `SuperAdminPanel.jsx`)
Add a clean 2-column **Plan & Usage Duration** row inside the existing Add Tenant form:
- **Months of Duration:** Number input (e.g., `1`, `3`, `6`, `12`) with quick-fill chips (`1M`, `3M`, `6M`, `12M`). Changing this automatically computes and fills **End Date of Usage**.
- **End Date of Usage:** `<input type="date">` (auto-filled from duration, and freely editable if Admin wants a custom end date).

### B. Edit Tenant Modal & View Tenant Modal (`SuperAdminModals.jsx`)
- Show `Months of Duration` and `End Date of Usage` in **View Tenant** (Basic Details tab).
- Allow editing/extending both fields in **Edit Tenant** (with quick-renew presets like `+1M`, `+3M`, `+6M`, `+12M`).

### C. Tenants Directory Table (`SuperAdminPanel.jsx`)
- Display a compact plan end-date badge beneath the tenant's **Status** pill (no new table columns, so mobile/tablet width stays clean):
  - Normal (`> 3 days`): muted slate text (`Ends 10 Mar 2027`)
  - Expiring soon (`0–3 days`): amber badge (`⚠ Ends in 2d`)
  - Expired (`< 0 days`): red badge (`Expired`)

---

## 6. Phase 5 — Lender Alert Banner & Profile View

### A. Lender Plan Expiry Banner (`src/components/PlanExpiryBanner.jsx`)
Rendered in `src/App.jsx` right below `<SyncStatusBar />` (matching the existing 4-month period reminder banner design so no existing layout shifts):
- **When `state === 'expiring_soon'` (`0 <= daysLeft <= 3`):**
  - Amber alert banner with bilingual (**English & Telugu**) message:
    - `daysLeft === 0`: *"Your FinRoute Collect plan ends today (DD/MM/YYYY). Please contact FinRoute to renew."*
    - `daysLeft === 1–3`: *"Your FinRoute Collect plan is closing in X day(s) (ends DD/MM/YYYY). Please contact FinRoute to renew."*
  - Includes a one-tap **Contact / Renew on WhatsApp** button (`+91 89783 88567`) and a **Dismiss for today** button (reappears next day until renewed).
- **When `state === 'expired'` (`daysLeft < 0`):**
  - Red alert banner: *"Your FinRoute Collect plan ended on DD/MM/YYYY. Please contact FinRoute to renew your plan."* (always visible until Admin extends the end date).

### B. Lender Details Modal (`src/components/LenderProfileModal.jsx`)
- Display a read-only **Subscription / Plan** strip showing `Duration (N months)` and `End Date (DD/MM/YYYY)` so the lender can check their plan validity anytime.

---

## 7. One Decision Needed Before Building

When a lender's `plan_end_date` **passes** (`daysLeft < 0`), which behavior do you want?
1. **Alert banner only (Recommended):** Show a red "Plan expired — contact FinRoute to renew" banner, while keeping the ledger readable/usable so collectors aren't blocked mid-route (Admin can still manually click **Suspend** anytime).
2. **Hard block on login after expiry:** Reject new sign-ins in `tenant-login` once `today > plan_end_date` until Admin extends the date.

---

## 8. Verification & Rollout Checklist
1. **Unit tests (`tests/planExpiry.test.js`):** Test month addition (including month-end clamping), 4 days left (`ok`), 3/2/1/0 days left (`expiring_soon`), `-1` day (`expired`), and `null` (`none`).
2. **Checks:** `npm.cmd run lint` (0 errors), `npm.cmd test`, `npm.cmd run build`.
3. **Deploy:**
   - Run `supabase/migrations/20261210_tenant_plan_duration.sql` in Master Supabase SQL Editor.
   - Deploy `admin-tenants` and `tenant-login` Edge Functions.
   - Push frontend changes to Netlify.
