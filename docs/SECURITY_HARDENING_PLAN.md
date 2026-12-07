# FinRoute Collect — Security Hardening Implementation Plan

> **Status:** **Partially Implemented** (Phases 1–4 completed & Edge Functions deployed: CSP/HSTS headers, per-IP login rate limiting, `tenant_auth_required = true` default, `period-reports` bucket limits. Phase 5 optional env/CORS tightening skipped by user choice).
> **Purpose:** Address the remaining partial/medium-risk security gaps identified against the 10-point security checklist without breaking existing operator, offline outbox, PDF/CSV export, or Super-Admin flows.

---

## Priority Overview

| Phase | Risk Level | Security Gap | Primary Files |
| :--- | :--- | :--- | :--- |
| **Phase 1** | 🟠 Medium-High | Missing HTTP Security Headers (CSP, HSTS, Clickjacking) | `netlify.toml` |
| **Phase 2** | 🟠 Medium-High | No Per-IP Login Rate Limit & Lockout Enumeration Leak | `supabase/migrations/20261207_login_rate_limit.sql`, `supabase/functions/tenant-login/index.ts`, `supabase/functions/super-admin-login/index.ts` |
| **Phase 3** | 🔴 High (if misconfigured) | Default `tenant_auth_required = true` for New Tenants | `supabase/functions/admin-tenants/index.ts`, `src/components/SuperAdminModals.jsx` |
| **Phase 4** | 🟡 Low-Medium | `period-reports` Bucket Size & MIME Type Limits | `supabase/tenant_updates/006_periods.sql`, `supabase/tenant_updates/007_storage_limits.sql` |
| **Phase 5** | 🟡 Low-Medium | Preview Environment Isolation & CORS Tightening | Netlify Environment Scopes, `ALLOWED_ORIGINS` |
| **Phase 6** | 🟢 Operational | Automated Alerting on Backup / Keep-Alive Failures | `supabase/functions/tenant-backup/index.ts`, `supabase/functions/keep-alive/index.ts` |

---

## Phase 1: HTTP Security Headers in `netlify.toml`

### Goal
Protect operators and admins from clickjacking (`<iframe>` embedding), MIME-sniffing, and XSS-based token exfiltration from `localStorage`/`sessionStorage`.

### Implementation
Add a `[[headers]]` block for `/*` in `netlify.toml`:
- `X-Frame-Options = "DENY"`
- `X-Content-Type-Options = "nosniff"`
- `Referrer-Policy = "strict-origin-when-cross-origin"`
- `Strict-Transport-Security = "max-age=31536000; includeSubDomains"`
- `Permissions-Policy = "camera=(), microphone=(), geolocation=()"`
- `Content-Security-Policy` tailored to FinRoute's exact runtime needs:
  - `default-src 'self';`
  - `script-src 'self';` (allows Vite bundles and `/html2pdf.bundle.min.js`)
  - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;` (supports Tailwind & PDF HTML rendering)
  - `font-src 'self' https://fonts.gstatic.com data:;`
  - `img-src 'self' data: blob:;` (supports `canvas.toDataURL` logo in `generatePdfReport.js` and local screenshots)
  - `connect-src 'self' https://*.supabase.co wss://*.supabase.co;`
  - `frame-ancestors 'none';`
  - `base-uri 'self'; form-action 'self';`

### Verification
- Test on a Netlify Deploy Preview: verify Landing Page, Sign-In, Ledger, PDF export (`html2pdf.bundle.min.js`), CSV export, and Period Close (`period-reports` upload/signed URL) work with zero CSP console violations.

---

## Phase 2: Per-IP Rate Limiting & Account-Enumeration Fix

### Goal
1. Prevent attackers from locking out an operator on Sunday morning via 5 wrong passwords (`DoS`) or password-spraying across emails.
2. Stop `verify_tenant_login` from confirming whether an email exists via the lockout message.

### Implementation
1. **Master DB Migration (`supabase/migrations/20261207_login_rate_limit.sql`):**
   - Create `public.master_login_attempts` (`ip_hash TEXT`, `endpoint TEXT`, `attempts INT`, `window_started_at TIMESTAMPTZ`, `blocked_until TIMESTAMPTZ`, `PRIMARY KEY (ip_hash, endpoint)`), `service_role` only.
   - Add RPC `public.finroute_check_login_rate_limit(p_ip_hash TEXT, p_endpoint TEXT, p_max_attempts INT, p_window_minutes INT)` that tracks failed attempts per hashed IP (no raw PII IP stored long-term) and returns `{ allowed, retry_after_seconds }`.
   - Update `verify_tenant_login(p_email TEXT, p_password TEXT)`:
     - Return the same generic `'Invalid email or password.'` when `locked_until > NOW()` (and still burn comparable bcrypt time) so attackers cannot enumerate valid emails via lockout responses.
2. **Edge Functions (`tenant-login/index.ts` & `super-admin-login/index.ts`):**
   - Hash `x-forwarded-for` (SHA-256 with a server salt) and check `finroute_check_login_rate_limit` (e.g., max **15 attempts per 15 minutes per IP**).
   - Return HTTP `429 Too Many Requests` with a generic cooldown message when exceeded.
   - Clear/reset the IP counter on successful login.

### Verification
- Unit/SQL test via `@electric-sql/pglite` verifying:
  - Locked account returns `'Invalid email or password.'` (no enumeration).
  - 16th failed attempt from the same IP within 15 minutes is blocked (`allowed = false`).

---

## Phase 3: Enforce `tenant_auth_required = true` by Default

### Goal
Ensure no newly provisioned tenant accidentally falls back to legacy public anon-key mode.

### Implementation
1. **`supabase/functions/admin-tenants/index.ts`:**
   - When creating a new tenant config (`master_db_configs`), default `tenant_auth_required` to `true` whenever a `tenant_secret_key` is provided (or require `tenant_secret_key` during provisioning).
2. **`src/components/SuperAdminPanel.jsx` / `TenantVersionBadge.jsx`:**
   - Surface a clear red/amber warning badge on any existing tenant row where `tenant_auth_required` is `false` or `has_secret_key` is `false` so admins can lock down legacy tenants.

### Verification
- Check `SuperAdminPanel` displays warning on unlocked test tenants and new tenants default to locked-down mode.

---

## Phase 4: Lock Down `period-reports` Storage Bucket

### Goal
Prevent oversized or unexpected file types from being uploaded to a tenant's `period-reports` bucket.

### Implementation
1. **New Tenant Update (`supabase/tenant_updates/007_storage_limits.sql`) + update `006_periods.sql` for fresh installs:**
   - Update `storage.buckets` for `period-reports`:
     ```sql
     UPDATE storage.buckets
     SET file_size_limit = 15728640, -- 15 MB
         allowed_mime_types = ARRAY['application/pdf', 'text/csv', 'application/json']
     WHERE id = 'period-reports';
     ```
   - Tighten the `INSERT` policy on `storage.objects` to also require valid extensions (`name ~ '^period-\d{2,}/(report\.pdf|ledger\.csv|data\.json)$'`).
   - Register version `7` in `finroute_schema_version` and `src/config/tenantUpdates.js`.

### Verification
- SQL test + manual check: PDF/CSV/JSON uploads under `period-XX/` succeed; `.html` or `> 15 MB` uploads are rejected by Storage.

---

## Phase 5: Preview Environment Isolation & CORS Tightening

### Goal
Keep Netlify Deploy Previews separate from production data and prevent wildcard preview origins from calling production Edge Functions.

### Implementation
1. **Netlify Environment Scopes:**
   - Scope production `VITE_MASTER_SUPABASE_URL` / `VITE_MASTER_SUPABASE_ANON_KEY` strictly to the **Production** context (`main`).
   - Point **Deploy Previews** (`Dev` / PRs) to a separate staging Master Supabase project (or leave unset so previews cannot touch production tenants).
2. **`ALLOWED_ORIGINS` Secret on Production Master Project:**
   - Remove broad `https://*--...netlify.app` wildcards from production `ALLOWED_ORIGINS`; allow only `https://sub-project.fin-route.site` (plus `http://localhost:5173` only in staging).
3. **Netlify Access Control (Optional):**
   - Enable Netlify Password Protection on Deploy Previews.

---

## Phase 6: Automated Failure Alerts (Monitoring)

### Goal
Receive immediate notification if nightly backups or 3-day keep-alive checks fail, without needing to open `#admin`.

### Implementation
1. **`supabase/functions/tenant-backup/index.ts` & `keep-alive/index.ts`:**
   - Add an optional `ALERT_WEBHOOK_URL` secret (Slack, Discord, or email relay webhook).
   - Post a sanitized summary (tenant count, failed tenant IDs/names only—**no borrower PII or secrets**) whenever any backup or DB ping fails.
