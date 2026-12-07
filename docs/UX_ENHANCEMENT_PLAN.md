# UX & Workflow Enhancements — Detailed Implementation Plan

> **Status:** **Completed** (Phases 1–4 implemented: mobile Header consolidation, `QuickCollectView`, `CustomerQuickSheet`, login & `ClosePeriodModal` sync recovery, and `tests/uxEnhancements.test.js`).
> **Source:** [PROJECT_AUDIT_AND_WEAK_POINTS.md](file:///c:/Fin-Route-Sub-Product-Frontend/docs/PROJECT_AUDIT_AND_WEAK_POINTS.md) (Section: *UX & Workflow Enhancements*)  
> **Goal:** Make daily Sunday collection workflows, customer onboarding, and admin operations faster and simpler—especially on mobile phones—without breaking existing `data-tour` hooks, offline outbox sync, or E2E selectors.

---

## Overview & Recommended Execution Order

| Phase | Target Area | Effort | Primary Files |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Mobile Header & Export/Menu Consolidation | 1–2 days | `src/components/Header.jsx` |
| **Phase 2** | Sunday Quick-Collect Mode & Village Navigation | 2–3 days | `src/components/Toolbar.jsx`, `src/components/TrackerTable.jsx`, `src/components/QuickCollectView.jsx` |
| **Phase 3** | Customer Creation Village Picker, Quick-Sheet & Reordering | 1.5–2 days | `src/components/Modals.jsx`, `src/components/CustomerQuickSheet.jsx`, `src/components/TrackerTable.jsx`, `src/App.jsx` |
| **Phase 4** | Login Friction & `ClosePeriodModal` Sync Recovery | 0.5–1 day | `src/components/LoginScreen.jsx`, `src/components/ClosePeriodModal.jsx`, `src/App.jsx` |
| **Phase 5** | Full Telugu (`te`) Coverage Across Modals & Status Bars | 1–2 days | `src/utils/translations.js`, `LoginScreen.jsx`, `ArchiveTable.jsx`, `SyncStatusBar.jsx`, `Modals.jsx`, `ChangeHistoryModal.jsx`, `PeriodsModal.jsx`, `ClosePeriodModal.jsx` |
| **Phase 6** | Super-Admin Update Filters & Missing-SQL Copy | 0.5–1 day | `src/components/SuperAdminPanel.jsx`, `src/components/TenantVersionBadge.jsx`, `src/config/tenantUpdates.js` |

---

## Phase 1: Simplify the Mobile Header & Action Bar

### Target File
- `src/components/Header.jsx`

### Current Problem
`Header.jsx` renders 12+ action buttons simultaneously (`Guide`, `Add Customer`, `Add Village`, `Add Week`, `Delete Week`, `Archive & Renew`, `History`, `Periods`, `My data`, `Password`, `Download PDF`, `Export CSV`, `Logout`). On mobile screens, this wraps into 6+ rows and pushes `KpiDeck` and `TrackerTable` below the fold.

### Implementation Plan
1. **Primary Bar (Always Visible):**
   - Brand logo, `Sub-Product` live connection dot, `save-status` pill (`data-tour="save-status"`), and `clientName` badge.
   - Daily actions: **Add Customer** (`data-tour="add-customer"`), **Add Week** (`data-tour="add-week"`), **Guide** (`data-tour="help"`), and **EN / తెలుగు** switcher (`data-tour="language"`).
2. **Export Dropdown (`Export ▾`):**
   - Consolidate **Download PDF**, **Export CSV**, and **My data (Backup)** (`data-tour="backup"`) into one clean dropdown menu with loading states preserved (`isGeneratingPDF`, `isDownloadingBackup`).
3. **More Actions Menu (`⋮` / `Menu`):**
   - Group infrequent/administrative actions: **Add Village** (`data-tour="add-village"`), **Delete Week** (`data-tour="delete-week"`), **Archive & Renew** (`data-tour="archive-renew"`), **History** (`data-tour="history"`), **Periods** (`data-tour="periods"`), **Password** (`data-tour="password"`), and **Logout**.
4. **Guided Tour & Accessibility Guard:**
   - Keep desktop (`lg:`) optionally expanded or provide an auto-open hook in `GuidedTour` (`controls.openHeaderMenu`) so `data-tour` targets inside menus are still reachable when the tour highlights them.
   - Close menus on `Escape` and outside click.

### Verification
- Check mobile viewport (`375×812`) has zero horizontal overflow and KPI cards appear above the fold.
- Run `npm run test:e2e` (`e2e/tour.spec.js` & `e2e/tenant.spec.js`).

---

## Phase 2: "Sunday Quick-Collect" Mode & Village Navigation

### Target Files
- `src/components/Toolbar.jsx`
- `src/components/QuickCollectView.jsx` *(new)*
- `src/components/TrackerTable.jsx`
- `src/App.jsx`

### Current Problem
On Sunday routes, operators enter payments for the **latest week** only, yet must scroll past 10–16 older columns and tap every cell twice (`click -> type -> blur`) with no keyboard/mobile `Next` flow or village jump filter.

### Implementation Plan
1. **Village Filter & View Toggle in `Toolbar.jsx`:**
   - Add a **Village Filter dropdown / horizontal pill bar** derived from `isVillageDivider` rows (`All Villages`, plus each village name).
   - Add a **View Mode Toggle**: `Full Table` vs. `Quick Collect` (persisted per device in `localStorage`). Default `Quick Collect` on narrow viewports (`< 640px`) or keep user's last choice.
2. **`QuickCollectView.jsx` (Latest-Week Focused List):**
   - Displays a header selector for the target week (defaults to `weeks[weeks.length - 1]`).
   - Renders compact customer cards grouped by village (with **per-village subtotal** `Collected` / `Balance Due`).
   - Each card shows: `Customer Name`, `ID`, `Balance Due`, and an **always-ready numeric input** (`inputMode="decimal"`) for the selected week.
   - **Quick-Fill Chips:** 1-tap buttons beside the input:
     - *Last Week's Amount* (if `prevWeekPayment > 0`)
     - *Full Balance* (if `balance > 0 && balance <= maxInstallment` or labeled `Clear ₹X`)
   - **Next (`↵`) Flow:** Pressing `Enter` / mobile keyboard `Next` commits `onUpdatePayment` to the outbox and focuses the next customer's input automatically.
3. **Collapsible Village Sections in `TrackerTable.jsx`:**
   - Add a collapse/expand chevron (`▾` / `▸`) on `isVillageDivider` rows (displaying customer count and village balance summary when collapsed).

### Verification
- Unit test village filtering & quick-fill amount calculation.
- Verify `onUpdatePayment` enqueues into `useOutbox` identically to `TrackerTable.jsx`.

---

## Phase 3: Customer Onboarding, Quick-Sheet & Row Reordering

### Target Files
- `src/components/Modals.jsx` (`AddCustomerModal`)
- `src/components/CustomerQuickSheet.jsx` *(new)*
- `src/components/TrackerTable.jsx`
- `src/App.jsx`

### Current Problem
Adding a customer from the top header has no village picker; moving a row across 30+ entries takes 30+ `↑`/`↓` clicks; Phone and Disbursed Date sit at the far right of a wide table; `Paid Off` renewal is hidden behind a tiny `📦` icon.

### Implementation Plan
1. **Village Picker in `AddCustomerModal` (`Modals.jsx`):**
   - Pass `villages` (list of `{ rowId, name }` from `customers.filter(c => c.isVillageDivider)`) into `AddCustomerModal`.
   - Render a `<select>` for **Village** (pre-filled when opened from `➕ Add Customer Here`, or `"Top / General"` when none selected) and pass the chosen `villageRowId` to `handleAddCustomer`.
2. **Customer Quick-Sheet (`CustomerQuickSheet.jsx`):**
   - Add a compact info button (or tap-on-ID/name badge) on each customer row to open a slide-over/modal sheet showing:
     - `Name`, `Customer ID`, `Village`, `Phone` (with large **Call** & **WhatsApp** buttons), `Disbursed Date`, `Original Capital`, `Payable`, `Paid`, `Balance`, `Status`.
     - Direct actions: **Move to Village...** (1-click reposition instead of 30 `↑`/`↓` clicks), **Archive & Renew**, and **Delete**.
3. **Direct `Renew` Action on `Paid Off` Status:**
   - In `TrackerTable.jsx`, when `status === 'Paid Off'`, render a subtle **Renew** pill/button directly next to the status badge calling `onOpenRenewCustomer(cust)`.
4. **Fix Uncontrolled Reconciliation Inputs (`TrackerTable.jsx`):**
   - While editing `TrackerTable.jsx`, replace `defaultValue` with controlled state (or key inputs by `${w.id}-${syncVersion}`) on `Previous Cash`, `Expenses`, `Loan Amounts Given`, and `Salaries` so `reloadLedger()` updates visible values reliably.

### Verification
- Test adding a customer under a selected village from the Header button.
- Test `"Move to Village..."` updates `rowOrder` in a single outbox entry (`updateTenantRowOrder`).

---

## Phase 4: Streamline Login & Period-Close Sync Recovery

### Target Files
- `src/components/LoginScreen.jsx`
- `src/components/ClosePeriodModal.jsx`
- `src/App.jsx`

### Implementation Plan
1. **Login Friction (`LoginScreen.jsx`):**
   - Store a non-sensitive boolean `FINROUTE_TERMS_ACCEPTED=1` in `localStorage` once the user checks the Terms & Privacy consent box, so returning operators don't have to re-check it on every sign-in (still shown and required on first login on a device).
   - Add `autoComplete="username"` on the email input and `autoComplete="current-password"` on the password input so mobile password managers can autofill.
2. **In-Modal Sync Recovery (`ClosePeriodModal.jsx` + `App.jsx`):**
   - Pass `onFlushOutbox={outbox.flush}` into `ClosePeriodModal`.
   - When `pendingCount > 0` blocks period closing, render a **"Sync now & continue"** button inside the blocker banner that triggers `onFlushOutbox()` with a spinner and automatically clears the blocker once `pendingCount === 0`.

---

## Phase 5: Complete Telugu (`te`) Coverage

### Target Files
- `src/utils/translations.js`
- `src/components/LoginScreen.jsx`, `ArchiveTable.jsx`, `SyncStatusBar.jsx`, `Modals.jsx`, `ChangeHistoryModal.jsx`, `PeriodsModal.jsx`, `ClosePeriodModal.jsx`

### Implementation Plan
1. **Audit & Extract Remaining English Strings:**
   - Add structured keys under `translations.js` for:
     - `sync.*` (`SyncStatusBar`: waiting for internet, saving, failed, try now, discard)
     - `archive.*` (`ArchiveTable`: column headers, empty state, restore/delete)
     - `modals.*` (`AddCustomer`, `AddVillage`, `Renew`, `AddWeek`, `DeleteCustomer`, `Confirm`)
     - `history.*` (`ChangeHistoryModal`)
     - `periods.*` (`PeriodsModal`, `ClosePeriodModal`)
     - `login.*` (`LoginScreen` optional toggle or bilingual hints)
2. **Thread `language` Prop:**
   - Pass `language={language}` from `App.jsx` to `SyncStatusBar`, `ArchiveTable`, `AppModals`, `ChangeHistoryModal`, `PeriodsModal`, and `ClosePeriodModal`.
3. **Native Review Gate:**
   - Flag all new Telugu strings for native-speaker review before production release.

---

## Phase 6: Super-Admin Update Filters & Missing-SQL Copy

### Target Files
- `src/components/SuperAdminPanel.jsx`
- `src/components/TenantVersionBadge.jsx`
- `src/config/tenantUpdates.js`

### Implementation Plan
1. **"Needs Update" Filter in Tenants Directory (`SuperAdminPanel.jsx`):**
   - Add a filter pill (`All` | `Active` | `Needs Update`) comparing each tenant's version from `tenantVersions[t.id]` against `LATEST_TENANT_VERSION`.
2. **Exact Missing Version Indicator (`TenantVersionBadge.jsx`):**
   - Show which numbered scripts are missing (e.g., `v4 · Missing 005, 006`) directly in the badge tooltip/label.
3. **1-Click Copy Missing SQL (`SuperAdminPanel.jsx` / `TenantSetupGuide.jsx`):**
   - Add a **"Copy missing SQL"** button on outdated tenant rows that concatenates only `TENANT_UPDATES.filter(u => u.version > currentVersion)` in order, ready to paste into that tenant's Supabase SQL Editor.

---

## Acceptance & Regression Checklist
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm test` passes all existing + new Vitest unit tests.
- [ ] `npm run test:e2e` passes `public.spec.js`, `tenant.spec.js`, and `tour.spec.js` (desktop + `@phone` viewports).
- [ ] Zero horizontal page overflow (`scrollWidth <= innerWidth`) on `375px` mobile viewport.
- [ ] Offline outbox (`FINROUTE_OUTBOX_*`) continues to queue and flush in FIFO order across all updated views.
