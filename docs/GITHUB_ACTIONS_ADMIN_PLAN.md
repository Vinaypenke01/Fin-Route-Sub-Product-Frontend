# GitHub Actions Visibility in Super Admin Panel — Implementation Plan & Guide

> **Status:** **Completed (code implemented & `GITHUB_ACTIONS_TOKEN` secret set; run `npx supabase functions deploy admin-tenants --project-ref ubhwoicsjmxslggltvaa` to go live).**

## Goal
Show live status and run history for all GitHub Actions workflows (`CI`, `E2E smoke tests`, `Nightly tenant backups`, `Supabase Keep-Alive & Database Health Heartbeat`) directly inside the **Super Admin Panel**, without exposing any GitHub tokens in the browser.

## Architecture (Option 1: Server-Side GitHub API Proxy)
```
SuperAdminPanel.jsx  ──(authenticated admin-tenants call)──▶  admin-tenants Edge Function
                                                                │  (reads GITHUB_ACTIONS_TOKEN
                                                                │   from Supabase Secrets)
                                                                ▼
                                                          GitHub REST API
                                                    /repos/{owner}/{repo}/actions/runs
```

### Security Rules
- `GITHUB_ACTIONS_TOKEN` is stored **only** in Supabase Edge Function Secrets (`admin-tenants`), never in `.env`, `VITE_*` variables, or Git.
- Token has **read-only** permissions (`Actions: Read-only` on the single repository `Vinaypenke01/Fin-Route-Sub-Product-Frontend`).
- Only authenticated Super Admins (verified by `admin-tenants` JWT + `user_roles` check) can call `get_github_actions`.
- No secrets or raw runner environment values are returned to the frontend—only sanitized workflow run summaries (id, workflow name, run number, status, conclusion, branch, event, commit title, duration, timestamps, and GitHub URL) and optional job step statuses.

---

## Part 1: What You Need To Do (One-Time Setup)

### Step 1 — Create a Read-Only GitHub Fine-Grained Personal Access Token (PAT)
1. Go to **GitHub → Settings** (your profile icon at top right → **Settings**).
2. In the left sidebar at the bottom, open **Developer settings → Personal access tokens → Fine-grained tokens**.
3. Click **Generate new token** and fill in:
   - **Token name:** `finroute-admin-actions-readonly`
   - **Expiration:** `90 days` (or `Custom` / `1 year`; set a reminder to rotate when it expires)
   - **Repository access:** Select **Only select repositories** → pick `Vinaypenke01/Fin-Route-Sub-Product-Frontend`
   - **Permissions → Repository permissions:**
     - **Actions:** `Read-only`
     - **Metadata:** `Read-only` (automatically selected)
     - Leave everything else as **No access**.
4. Click **Generate token** and copy the token (`github_pat_...`) immediately.

### Step 2 — Save the Secrets in Supabase (Master Project `ubhwoicsjmxslggltvaa`)
Run these commands in PowerShell from `c:\Fin-Route-Sub-Product-Frontend` (replace `<YOUR_GITHUB_PAT>` with the token you copied):

```powershell
npx supabase secrets set --project-ref ubhwoicsjmxslggltvaa GITHUB_ACTIONS_TOKEN="<YOUR_GITHUB_PAT>" GITHUB_REPO="Vinaypenke01/Fin-Route-Sub-Product-Frontend"
```

### Step 3 — Deploy `admin-tenants` After We Implement the Code
Once the code changes in Part 2 are complete, deploy `admin-tenants` and push the frontend:

```powershell
npx supabase functions deploy admin-tenants --project-ref ubhwoicsjmxslggltvaa
```

---

## Part 2: Code Changes to Implement

### 1. Backend (`supabase/functions/admin-tenants/index.ts`)
- Add `case 'get_github_actions':` inside the authenticated Super Admin `switch (action)`:
  - Read `GITHUB_ACTIONS_TOKEN` and `GITHUB_REPO` (default `Vinaypenke01/Fin-Route-Sub-Product-Frontend`) from `Deno.env`.
  - If `GITHUB_ACTIONS_TOKEN` is not configured, return `{ success: true, configured: false, runs: [] }` so the UI can show a friendly setup hint instead of crashing.
  - Fetch `https://api.github.com/repos/${repo}/actions/runs?per_page=25` with headers:
    - `Authorization: Bearer ${token}`
    - `Accept: application/vnd.github+json`
    - `X-GitHub-Api-Version: 2022-11-28`
    - `User-Agent: FinRoute-Admin-Panel`
  - Optionally support `runId` parameter (`get_github_action_jobs`) to fetch `/actions/runs/${runId}/jobs` when an admin expands a run to see individual job/step statuses (e.g., which step failed).
  - Return sanitized fields only: `id`, `name`, `runNumber`, `event`, `status`, `conclusion`, `branch`, `commitMessage`, `actor`, `createdAt`, `updatedAt`, `durationSec`, `htmlUrl`.

### 2. Frontend Service (`src/services/masterAuthService.js` or `SuperAdminPanel.jsx`)
- Add helper `fetchGithubActionsRuns(runId?)` calling `admin-tenants` with `action: 'get_github_actions'` (and `'get_github_action_jobs'` when expanding a run).

### 3. Admin UI (`src/components/SuperAdminPanel.jsx`)
- Add a **"GitHub Actions"** tab (next to `Keep-Alive & Health Logs` / `Analytics`) or a dedicated section inside **Keep-Alive & Health Logs**:
  - Workflow filter pills (`All`, `CI`, `E2E smoke tests`, `Nightly tenant backups`, `Supabase Keep-Alive`).
  - Status badges (`Success` green, `Failed` red, `In Progress` / `Queued` amber/blue).
  - Columns: Workflow & Run `#`, Trigger (`schedule` / `push` / `manual`), Branch, Duration, Timestamp, and **View on GitHub** link + **Details** toggle (shows job steps).
  - **Refresh** button + graceful message if `configured: false` (reminding the admin to set `GITHUB_ACTIONS_TOKEN`).

### 4. Tests (`tests/githubActionsAdmin.test.js`)
- Unit test the response sanitizer/mapper (verifies duration calculation, status/conclusion mapping, and that no tokens/secrets leak).
- Run `npm.cmd run lint`, `npm.cmd test`, and `npm.cmd run build`.
