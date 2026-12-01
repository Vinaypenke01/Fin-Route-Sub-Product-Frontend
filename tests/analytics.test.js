import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { tenantMetricsFromTables, buildAnalyticsSummary, sizeGroupOf, indiaDay, addDays } from '../supabase/functions/_shared/analytics.ts';
import { classifySource, classifyDevice } from '../src/services/siteAnalytics.js';

describe('visit source and device', () => {
  it('uses the ?src= tag first', () => {
    expect(classifySource('?src=poster', 'https://google.com/')).toBe('poster');
    expect(classifySource('?src=whatsapp-status', '')).toBe('status');
    expect(classifySource('?src=whatsapp', '')).toBe('whatsapp');
    expect(classifySource('?src=insta-story', '')).toBe('status');
    expect(classifySource('?src=something', '')).toBe('other');
  });
  it('falls back to the referring site', () => {
    expect(classifySource('', '')).toBe('direct');
    expect(classifySource('', 'https://www.google.co.in/')).toBe('google');
    expect(classifySource('', 'https://l.facebook.com/x')).toBe('facebook');
    expect(classifySource('', 'https://web.whatsapp.com/')).toBe('whatsapp');
    expect(classifySource('', 'https://sub-project.fin-route.site/#login', 'sub-project.fin-route.site')).toBe('direct');
    expect(classifySource('', 'https://example.org/')).toBe('other');
    expect(classifySource('', 'not a url')).toBe('other');
  });
  it('groups screen widths', () => {
    expect(classifyDevice(375)).toBe('phone');
    expect(classifyDevice(800)).toBe('tablet');
    expect(classifyDevice(1440)).toBe('desktop');
    expect(classifyDevice(0)).toBe('other');
  });
});

describe('nightly business counts', () => {
  const tables = {
    tenant_settings: [{ period_months: 4 }],
    villages: [{ id: 'v1' }, { id: 'v2' }],
    customers: [
      { id: 'V', is_village_divider: true },
      { id: 'a', disbursed: 1200, carried_paid: 0 },
      { id: 'b', disbursed: 1200, carried_paid: 200 },
      { id: 'c', disbursed: 1200, carried_paid: 0 },
    ],
    payments: [
      { customer_id: 'a', amount: 1200 },          // a paid off
      { customer_id: 'b', amount: 900 },           // b: 200 + 900 + 100 correction = paid off
      { customer_id: 'c', amount: 100 },           // c running
    ],
    adjustments: [{ kind: 'payment', customer_id: 'b', amount: 100 }, { kind: 'expenses', amount: 50 }],
    weeks: Array.from({ length: 22 }, (_, i) => ({ col_index: i + 1, week_date: addDays('2026-06-28', i * 7) })),
    loan_archive: [{}, {}],
    periods: [{ status: 'closed', end_col: 18 }],
  };

  it('counts customers, running loans and the rest, with no amounts out', () => {
    const m = tenantMetricsFromTables(tables, '2026-11-30');
    expect(m).toMatchObject({ customers: 3, customers_running: 1, villages: 2, weeks: 22, payments: 3, archived_loans: 2, closed_periods: 1 });
    expect(Object.keys(m).some(k => /amount|disbursed|paid|balance|cash/i.test(k))).toBe(false);
  });

  it('works out how late the open period is', () => {
    // open weeks start at week 19 = 2026-11-01; due 2027-03-01
    expect(tenantMetricsFromTables(tables, '2026-11-30').period_overdue_weeks).toBe(0);
    expect(tenantMetricsFromTables(tables, '2027-03-22').period_overdue_weeks).toBe(3);
    // no periods closed: open since 2026-06-28, due 2026-10-28
    const { periods, ...noPeriods } = tables;
    expect(periods).toBeTruthy();
    expect(tenantMetricsFromTables(noPeriods, '2026-11-30').period_overdue_weeks).toBe(4);
  });

  it('handles an empty or old database', () => {
    expect(tenantMetricsFromTables({}, '2026-11-30')).toMatchObject({ customers: 0, customers_running: 0, weeks: 0, period_overdue_weeks: 0 });
  });
});

describe('size groups', () => {
  it('puts lenders in the right group', () => {
    expect(sizeGroupOf(0)).toBe('under50');
    expect(sizeGroupOf(49)).toBe('under50');
    expect(sizeGroupOf(50)).toBe('50to200');
    expect(sizeGroupOf(200)).toBe('50to200');
    expect(sizeGroupOf(201)).toBe('200to500');
    expect(sizeGroupOf(900)).toBe('over500');
    expect(sizeGroupOf(null)).toBe(null);
  });
});

describe('analytics summary', () => {
  const today = '2026-11-30';
  const tenants = [
    { id: 't1', email: 'a@x', client_name: 'Alpha', status: 'active', created_at: '2026-11-05T00:00:00Z' },
    { id: 't2', email: 'b@x', client_name: 'Beta', status: 'active', created_at: '2026-01-01T00:00:00Z' },
    { id: 't3', email: 'c@x', client_name: 'Gamma', status: 'suspended', created_at: '2026-01-01T00:00:00Z' },
  ];
  const s = buildAnalyticsSummary({
    today,
    days: 7,
    tenants,
    siteRows: [
      { day: today, page: 'landing', source: 'whatsapp', device: 'phone', lang: 'te', event: 'visit', count: 4 },
      { day: addDays(today, -3), page: 'landing', source: 'google', device: 'desktop', lang: 'en', event: 'visit', count: 2 },
      { day: addDays(today, -20), page: 'landing', source: 'direct', device: 'phone', lang: 'en', event: 'visit', count: 10 },
      { day: today, page: 'landing', source: 'whatsapp', device: 'phone', lang: 'te', event: 'contact_whatsapp', count: 1 },
      { day: today, page: 'login', source: 'whatsapp', device: 'phone', lang: 'te', event: 'signin_open', count: 3 },
    ],
    activityRows: [
      { tenant_id: 't1', day: today, sign_ins: 1, heartbeats: 30 },
      { tenant_id: 't1', day: addDays(today, -1), sign_ins: 1, heartbeats: 10 },
      { tenant_id: 't2', day: addDays(today, -20), sign_ins: 1, heartbeats: 5 },
    ],
    metricsRows: [
      { tenant_id: 't1', day: addDays(today, -6), customers: 40, customers_running: 30, db_size_bytes: 300 * 1048576 },
      { tenant_id: 't1', day: today, customers: 55, customers_running: 41, db_size_bytes: 420 * 1048576 },
    ],
    backupRows: [{ tenant_id: 't2', status: 'success', created_at: `${today}T21:30:00Z`, row_counts: { customers: 230, weeks: 20 } }],
    liveSessions: [{ tenant_id: 't1', last_seen_at: new Date().toISOString() }],
    errorRows: [{ tenant_email: 'A@x' }, { tenant_email: 'a@x' }],
    lastBackups: [{ tenant_id: 't2', status: 'failed', created_at: `${today}T21:30:00Z` }],
  });

  it('website numbers', () => {
    expect(s.website.visitsToday).toBe(4);
    expect(s.website.visits7).toBe(6);
    expect(s.website.visits30).toBe(16);
    expect(s.website.perDay).toHaveLength(7);
    expect(s.website.sources[0]).toEqual({ name: 'whatsapp', count: 4 });
    expect(s.website.contactWhatsapp).toBe(1);
    expect(s.website.signinOpened).toBe(3);
  });

  it('lender activity and gone-quiet list', () => {
    expect(s.lenders.activeToday).toBe(1);
    expect(s.lenders.active7).toBe(1);
    expect(s.lenders.active30).toBe(2);
    expect(s.lenders.liveNow).toBe(1);
    expect(s.lenders.newThisMonth).toBe(1);
    expect(s.lenders.goneQuiet.map(q => q.name)).toEqual(['Beta']); // suspended Gamma is not listed
    const alpha = s.tenants.find(t => t.id === 't1');
    expect(alpha).toMatchObject({ liveNow: true, activeDays30: 2, avgMinutesPerActiveDay: 20, customers: 55, errors7: 2 });
  });

  it('business sizes, growth, space and health', () => {
    expect(s.businesses.totalCustomers).toBe(55);
    expect(s.businesses.sizeGroups.find(g => g.key === '50to200').count).toBe(1);
    expect(s.businesses.sizeGroups.find(g => g.key === '200to500').count).toBe(1); // Beta from backup counts
    expect(s.businesses.fastestGrowing).toEqual([{ id: 't1', name: 'Alpha', change: 15 }]);
    expect(s.businesses.spaceWarnings).toEqual([{ id: 't1', name: 'Alpha', dbPercent: 84, level: 'high' }]);
    expect(s.tenants.find(t => t.id === 't2').customersApprox).toBe(230);
    expect(s.health.failedBackups.map(f => f.name)).toEqual(['Beta']);
  });

  it('returns no money fields anywhere', () => {
    expect(JSON.stringify(s)).not.toMatch(/disbursed|collected|balance|amount|"paid/i);
  });

  it('India day', () => {
    expect(indiaDay(new Date('2026-11-30T19:00:00Z'))).toBe('2026-12-01');
    expect(indiaDay(new Date('2026-11-30T10:00:00Z'))).toBe('2026-11-30');
  });
});

describe('where the counter is used', () => {
  it('only public pages, sign-in and the guide send counts, never the ledger', () => {
    const src = path.resolve(__dirname, '../src');
    const users = [];
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(jsx?|tsx?)$/.test(e.name) && !p.endsWith('siteAnalytics.js') && fs.readFileSync(p, 'utf8').includes('siteAnalytics')) {
        users.push(path.relative(src, p).replace(/\\/g, '/'));
      }
    });
    walk(src);
    expect(users.sort()).toEqual(['App.jsx', 'components/LandingPage.jsx', 'components/LoginScreen.jsx', 'components/tour/GuidedTour.jsx']);
    const app = fs.readFileSync(path.join(src, 'App.jsx'), 'utf8');
    expect(app.match(/trackEvent\(/g)).toHaveLength(1); // the sign-in only
  });
});
