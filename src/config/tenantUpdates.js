// Registry of tenant database updates. Each tenant has its own Supabase
// project, so every schema change is a numbered script the admin runs in each
// tenant's SQL Editor. The admin panel compares each tenant's version with
// LATEST_TENANT_VERSION and the Setup Guide lists these scripts with copy buttons.
//
// To add an update: create supabase/tenant_updates/NNN_name.sql (safe to run
// twice, ends by inserting its version into finroute_schema_version), then add
// an entry below.
import update001 from '../../supabase/tenant_updates/001_schema_version.sql?raw';
import update002 from '../../supabase/tenant_updates/002_session_control.sql?raw';
import update003 from '../../supabase/tenant_updates/003_change_log.sql?raw';
import update004 from '../../supabase/tenant_updates/004_database_size.sql?raw';
import update005 from '../../supabase/tenant_updates/005_row_order.sql?raw';
import update006 from '../../supabase/tenant_updates/006_periods.sql?raw';
import update007 from '../../supabase/tenant_updates/007_storage_limits.sql?raw';

export const TENANT_UPDATES = [
  {
    version: 1,
    file: 'supabase/tenant_updates/001_schema_version.sql',
    title: 'Schema version tracking',
    summary: 'Adds a small table that records which updates this tenant database has, so the admin panel can show who is up to date.',
    sql: update001,
  },
  {
    version: 2,
    file: 'supabase/tenant_updates/002_session_control.sql',
    title: 'Session control',
    summary: 'Lets the admin "End session" button sign the operator out of their database immediately (for a lost or stolen phone).',
    sql: update002,
  },
  {
    version: 3,
    file: 'supabase/tenant_updates/003_change_log.sql',
    title: 'Change history',
    summary: 'The database records every change to payments, customers, weeks and cash settlements (old value, new value, who, when). Shown under History in the app and in the admin activity view.',
    sql: update003,
  },
  {
    version: 4,
    file: 'supabase/tenant_updates/004_database_size.sql',
    title: 'Database size reporting',
    summary: 'Shows how full this database is in the Tenants Directory, with a warning before the free-tier limit is reached.',
    sql: update004,
  },
  {
    version: 5,
    file: 'supabase/tenant_updates/005_row_order.sql',
    title: 'Faster route reordering',
    summary: 'Saves the route order in one request instead of one per customer (much faster on mobile data).',
    sql: update005,
  },
  {
    version: 6,
    file: 'supabase/tenant_updates/006_periods.sql',
    title: 'Ledger periods (close, lock, archive)',
    summary: 'Lets the operator close a 4-month period: its report is stored privately, its weeks are locked, and older payment detail is folded into each customer so the database stays small. Weekly cash settlement is never deleted. Nothing changes until the first period is closed.',
    sql: update006,
  },
  {
    version: 7,
    file: 'supabase/tenant_updates/007_storage_limits.sql',
    title: 'Period storage limits',
    summary: 'Caps period-reports uploads at 15 MB, restricts allowed MIME types to PDF/CSV/JSON, and enforces safe report filenames.',
    sql: update007,
  },
];

export const LATEST_TENANT_VERSION = TENANT_UPDATES.reduce((max, u) => Math.max(max, u.version), 0);

/** Returns the ordered list of tenant update entries not yet applied (> currentVersion). */
export function missingUpdatesFor(currentVersion = 0) {
  const v = Number(currentVersion) || 0;
  return TENANT_UPDATES.filter(u => u.version > v).sort((a, b) => a.version - b.version);
}

/** Concatenates only the missing SQL scripts in order, ready to run in the tenant SQL Editor. */
export function buildMissingUpdatesSql(currentVersion = 0) {
  const missing = missingUpdatesFor(currentVersion);
  if (!missing.length) return '';
  return missing
    .map(u => `-- ============================================================\n-- Update ${String(u.version).padStart(3, '0')}: ${u.title} (${u.file})\n-- ============================================================\n${u.sql.trim()}`)
    .join('\n\n');
}

