// ==============================================================================
// Admin analytics: pure helpers (no database calls), shared by the Edge
// Functions and covered by unit tests.
//
//   tenantMetricsFromTables  nightly COUNTS for one business (no money out)
//   buildAnalyticsSummary    everything the admin Analytics tab shows
// ==============================================================================

type Row = Record<string, any>;

export const SIZE_GROUPS = [
  { key: 'under50', label: 'Under 50', min: 0, max: 49 },
  { key: '50to200', label: '50–200', min: 50, max: 200 },
  { key: '200to500', label: '201–500', min: 201, max: 500 },
  { key: 'over500', label: 'Over 500', min: 501, max: Infinity },
] as const;

export const FREE_DB_BYTES = 500 * 1024 * 1024;
export const QUIET_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD of a date in India time. */
export function indiaDay(d: Date = new Date()): string {
  return new Date(d.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

function toDay(value: unknown): string | null {
  if (!value) return null;
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); // dd/mm/yyyy
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

function addMonths(day: string, months: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * Counts for one business from its backed-up tables. Amounts are only used
 * to tell whether a loan is still running; no amount is returned.
 */
export function tenantMetricsFromTables(tables: Record<string, Row[] | undefined>, today: string = indiaDay()) {
  const customers = (tables.customers || []).filter(c => !c.is_village_divider);
  const paid = new Map<string, number>();
  const add = (id: unknown, amount: unknown) => {
    if (id == null) return;
    paid.set(String(id), (paid.get(String(id)) || 0) + (Number(amount) || 0));
  };
  for (const p of tables.payments || []) add(p.customer_id, p.amount);
  for (const a of tables.adjustments || []) if (a.kind === 'payment') add(a.customer_id, a.amount);
  const running = customers.filter(c => {
    const due = (Number(c.disbursed) || 0) - (Number(c.carried_paid) || 0) - (paid.get(String(c.id)) || 0);
    return due > 0.5;
  }).length;

  const villages = (tables.villages || []).length
    || (tables.customers || []).filter(c => c.is_village_divider).length;

  const periods = (tables.periods || []).filter(p => p.status === 'closed' || p.status === 'purged');
  const lastClosedCol = periods.reduce((m, p) => Math.max(m, Number(p.end_col) || 0), 0);
  const openWeeks = (tables.weeks || [])
    .filter(w => (Number(w.col_index) || 0) > lastClosedCol)
    .sort((a, b) => (Number(a.col_index) || 0) - (Number(b.col_index) || 0));
  const periodMonths = Number(tables.tenant_settings?.[0]?.period_months) || 4;
  let overdueWeeks = 0;
  const firstOpen = toDay(openWeeks[0]?.week_date);
  if (firstOpen) {
    const due = addMonths(firstOpen, periodMonths);
    const late = daysBetween(due, today);
    if (late > 0) overdueWeeks = Math.floor(late / 7);
  }

  return {
    customers: customers.length,
    customers_running: running,
    villages,
    weeks: (tables.weeks || []).length,
    payments: (tables.payments || []).length,
    archived_loans: (tables.loan_archive || []).length,
    closed_periods: periods.length,
    period_overdue_weeks: overdueWeeks,
  };
}

export function sizeGroupOf(customers: number | null | undefined): string | null {
  if (customers == null) return null;
  return SIZE_GROUPS.find(g => customers >= g.min && customers <= g.max)?.key || null;
}

interface SummaryInput {
  today: string;
  days: number;                 // range shown (7, 30, 90, 365)
  tenants: Row[];               // id, client_name, business_name, status, created_at
  siteRows: Row[];              // master_site_daily rows in range
  activityRows: Row[];          // master_tenant_activity_daily rows (last max(days, 30) days)
  metricsRows: Row[];           // master_tenant_metrics_daily rows in range (+ latest per tenant)
  backupRows?: Row[];           // fallback: master_backup_runs (row_counts, size_bytes, created_at)
  liveSessions: Row[];          // master_active_sessions
  errorRows: Row[];             // master_client_errors (tenant_email, created_at) last 7 days
  lastBackups: Row[];           // latest backup run per tenant (tenant_id, status, created_at)
  healthRows?: Row[];           // latest health log per tenant (tenant_id, status, created_at)
}

export function buildAnalyticsSummary(input: SummaryInput) {
  const { today, days } = input;
  const from = addDays(today, -(days - 1));
  const inRange = (d: string) => d >= from && d <= today;

  // ---------- A. website ----------
  const site = input.siteRows.filter(r => inRange(String(r.day)));
  const sumWhere = (pred: (r: Row) => boolean) => site.filter(pred).reduce((n, r) => n + (Number(r.count) || 0), 0);
  const visits = (r: Row) => r.event === 'visit';
  const byKey = (key: string) => {
    const m: Record<string, number> = {};
    for (const r of site.filter(visits)) m[r[key]] = (m[r[key]] || 0) + (Number(r.count) || 0);
    return Object.entries(m).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  };
  const perDay: Record<string, number> = {};
  for (let i = 0; i < days; i++) perDay[addDays(from, i)] = 0;
  for (const r of site.filter(visits)) perDay[String(r.day)] = (perDay[String(r.day)] || 0) + (Number(r.count) || 0);
  const allSite = input.siteRows.filter(visits);
  const visitsSince = (n: number) => allSite.filter(r => String(r.day) >= addDays(today, -(n - 1))).reduce((s, r) => s + (Number(r.count) || 0), 0);

  const website = {
    visitsToday: visitsSince(1),
    visits7: visitsSince(7),
    visits30: visitsSince(30),
    visitsInRange: sumWhere(visits),
    perDay: Object.entries(perDay).map(([day, count]) => ({ day, count })),
    sources: byKey('source'),
    devices: byKey('device'),
    languages: byKey('lang'),
    pages: byKey('page'),
    contactWhatsapp: sumWhere(r => r.event === 'contact_whatsapp'),
    signinOpened: sumWhere(r => r.event === 'signin_open'),
    signinOk: sumWhere(r => r.event === 'signin_ok'),
    tourStarted: sumWhere(r => r.event === 'tour_start'),
    tourChaptersDone: sumWhere(r => r.event === 'tour_chapter_done'),
  };

  // ---------- B. lenders ----------
  const tenants = input.tenants;
  const activeDaysByTenant = new Map<string, string[]>();
  const signInsPerDay: Record<string, number> = {};
  for (let i = 0; i < days; i++) signInsPerDay[addDays(from, i)] = 0;
  const weekday = [0, 0, 0, 0, 0, 0, 0];
  let minutesInRange = 0;
  const minutesByTenant = new Map<string, number>();
  for (const r of input.activityRows) {
    const d = String(r.day);
    const active = (Number(r.sign_ins) || 0) + (Number(r.heartbeats) || 0) > 0;
    if (active) {
      const list = activeDaysByTenant.get(r.tenant_id) || [];
      list.push(d);
      activeDaysByTenant.set(r.tenant_id, list);
    }
    if (inRange(d)) {
      signInsPerDay[d] = (signInsPerDay[d] || 0) + (Number(r.sign_ins) || 0);
      minutesInRange += Number(r.heartbeats) || 0;
      minutesByTenant.set(r.tenant_id, (minutesByTenant.get(r.tenant_id) || 0) + (Number(r.heartbeats) || 0));
      if (active) weekday[new Date(`${d}T00:00:00Z`).getUTCDay()] += 1;
    }
  }
  const activeIn = (n: number) => {
    const since = addDays(today, -(n - 1));
    return [...activeDaysByTenant.entries()].filter(([, ds]) => ds.some(d => d >= since && d <= today)).length;
  };
  const liveIds = new Set(input.liveSessions
    .filter(s => Date.now() - Date.parse(String(s.last_seen_at)) < 5 * 60 * 1000)
    .map(s => s.tenant_id));

  const latestMetrics = new Map<string, Row>();
  for (const m of input.metricsRows) {
    const prev = latestMetrics.get(m.tenant_id);
    if (!prev || String(m.day) > String(prev.day)) latestMetrics.set(m.tenant_id, m);
  }
  // Fallback for businesses with no nightly metrics yet: the last backup's row counts
  for (const b of input.backupRows || []) {
    if (latestMetrics.has(b.tenant_id) || b.status !== 'success' || !b.row_counts) continue;
    latestMetrics.set(b.tenant_id, {
      tenant_id: b.tenant_id,
      day: String(b.created_at).slice(0, 10),
      customers: null,
      rows_customers: Number(b.row_counts.customers) || 0,
      villages: Number(b.row_counts.villages) || 0,
      weeks: Number(b.row_counts.weeks) || 0,
      payments: Number(b.row_counts.payments) || 0,
      archived_loans: Number(b.row_counts.loan_archive) || 0,
      closed_periods: Number(b.row_counts.periods) || 0,
      db_size_bytes: null,
      fromBackup: true,
    });
  }

  const errorsByEmail = new Map<string, number>();
  for (const e of input.errorRows) {
    const k = String(e.tenant_email || '').toLowerCase();
    if (k) errorsByEmail.set(k, (errorsByEmail.get(k) || 0) + 1);
  }
  const lastBackup = new Map(input.lastBackups.map(b => [b.tenant_id, b]));
  const lastHealth = new Map((input.healthRows || []).map(h => [h.tenant_id, h]));

  const rows = tenants.map(t => {
    const ds = (activeDaysByTenant.get(t.id) || []).sort();
    const lastActive = ds.length ? ds[ds.length - 1] : null;
    const since30 = addDays(today, -29);
    const activeDays30 = ds.filter(d => d >= since30).length;
    const m = latestMetrics.get(t.id) || null;
    const customers = m ? (m.customers ?? null) : null;
    const minutes = minutesByTenant.get(t.id) || 0;
    const activeDaysInRange = ds.filter(inRange).length;
    const quietDays = lastActive ? daysBetween(lastActive, today) : null;
    const dbBytes = m?.db_size_bytes != null ? Number(m.db_size_bytes) : null;
    const errors7 = errorsByEmail.get(String(t.email || '').toLowerCase()) || 0;
    return {
      id: t.id,
      name: t.client_name || t.business_name || t.email,
      business: t.business_name || null,
      status: t.status,
      createdAt: t.created_at,
      liveNow: liveIds.has(t.id),
      lastActive,
      quietDays,
      activeDays30,
      avgMinutesPerActiveDay: activeDaysInRange ? Math.round(minutes / activeDaysInRange) : 0,
      customers,
      customersApprox: customers == null && m?.rows_customers != null ? m.rows_customers : null,
      customersRunning: m?.customers_running ?? null,
      villages: m?.villages ?? null,
      weeks: m?.weeks ?? null,
      payments: m?.payments ?? null,
      archivedLoans: m?.archived_loans ?? null,
      closedPeriods: m?.closed_periods ?? null,
      periodOverdueWeeks: m?.period_overdue_weeks ?? null,
      dbBytes,
      dbPercent: dbBytes != null ? Math.round((dbBytes / FREE_DB_BYTES) * 1000) / 10 : null,
      metricsDay: m ? String(m.day) : null,
      sizeGroup: sizeGroupOf(customers ?? (m?.rows_customers ?? null)),
      errors7,
      lastBackup: lastBackup.get(t.id) ? { status: lastBackup.get(t.id)!.status, at: lastBackup.get(t.id)!.created_at } : null,
      health: lastHealth.get(t.id)?.status || null,
    };
  });

  const activeTenants = rows.filter(r => r.status === 'active');
  const monthStart = `${today.slice(0, 7)}-01`;
  const lenders = {
    total: tenants.length,
    activeAccounts: activeTenants.length,
    activeToday: activeIn(1),
    active7: activeIn(7),
    active30: activeIn(30),
    liveNow: liveIds.size,
    newThisMonth: tenants.filter(t => String(t.created_at || '').slice(0, 10) >= monthStart).length,
    signInsPerDay: Object.entries(signInsPerDay).map(([day, count]) => ({ day, count })),
    minutesInRange,
    busiestWeekday: weekday.indexOf(Math.max(...weekday)),
    weekdayActivity: weekday,
    goneQuiet: activeTenants
      .filter(r => r.quietDays == null || r.quietDays >= QUIET_DAYS)
      .map(r => ({ id: r.id, name: r.name, lastActive: r.lastActive, quietDays: r.quietDays }))
      .sort((a, b) => (b.quietDays ?? 99999) - (a.quietDays ?? 99999)),
  };

  // ---------- C. businesses ----------
  const groups = SIZE_GROUPS.map(g => ({ key: g.key, label: g.label, count: rows.filter(r => r.sizeGroup === g.key).length }));
  const growth = new Map<string, Row[]>();
  for (const m of input.metricsRows.filter(x => inRange(String(x.day)))) {
    const list = growth.get(m.tenant_id) || [];
    list.push({ day: String(m.day), customers: m.customers, dbBytes: m.db_size_bytes });
    growth.set(m.tenant_id, list);
  }
  const growthRows = rows.map(r => {
    const g = (growth.get(r.id) || []).sort((a, b) => (a.day < b.day ? -1 : 1));
    const first = g.find(x => x.customers != null)?.customers;
    const last = [...g].reverse().find(x => x.customers != null)?.customers;
    return { id: r.id, name: r.name, series: g, change: first != null && last != null ? last - first : null };
  });
  const businesses = {
    totalCustomers: rows.reduce((n, r) => n + (r.customers || 0), 0),
    totalRunning: rows.reduce((n, r) => n + (r.customersRunning || 0), 0),
    sizeGroups: groups,
    fastestGrowing: growthRows.filter(g => (g.change || 0) > 0).sort((a, b) => (b.change || 0) - (a.change || 0)).slice(0, 5)
      .map(g => ({ id: g.id, name: g.name, change: g.change })),
    growth: growthRows,
    spaceWarnings: rows.filter(r => (r.dbPercent || 0) >= 50)
      .map(r => ({ id: r.id, name: r.name, dbPercent: r.dbPercent, level: (r.dbPercent || 0) >= 80 ? 'high' : 'watch' })),
  };

  // ---------- D. health ----------
  const health = {
    errors7: rows.reduce((n, r) => n + r.errors7, 0),
    failedBackups: rows.filter(r => r.lastBackup && r.lastBackup.status === 'failed').map(r => ({ id: r.id, name: r.name, at: r.lastBackup!.at })),
    notAnswering: rows.filter(r => r.health && !['online', 'sleeping'].includes(String(r.health))).map(r => ({ id: r.id, name: r.name, status: r.health })),
    periodsLate: rows.filter(r => (r.periodOverdueWeeks || 0) >= 2).map(r => ({ id: r.id, name: r.name, weeks: r.periodOverdueWeeks })),
  };

  return { generatedAt: new Date().toISOString(), today, days, from, website, lenders, businesses, health, tenants: rows };
}
