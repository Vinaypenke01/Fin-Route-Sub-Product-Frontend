// Runs supabase/test_data/seed_5_months.sql on an in-memory Postgres, loads
// it through the app's own loader (fetchTenantLedgerData) and checks that the
// period flow behaves as the seed's header promises.
import { describe, it, expect, beforeAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fetchTenantLedgerData } from '../src/services/tenantDatabaseService';
import { calculateReconciliation, getCustomerBalance } from '../src/utils/formatters';
import { getPeriodDue, buildPeriodReport, getOpenWeeks } from '../src/utils/periods';

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/CREATE EXTENSION[^;]*;/gi, '');
let db;

// Just enough of supabase-js for fetchTenantLedgerData: from().select().order()/limit()/maybeSingle()
function pgClient() {
  return {
    from(table) {
      let orderBy = '';
      let limit = '';
      let single = false;
      const run = async () => {
        try {
          const rows = (await db.query(`select * from public.${table}${orderBy}${limit}`)).rows;
          return { data: single ? rows[0] ?? null : rows, error: null };
        } catch (e) {
          return { data: null, error: { message: e.message, code: e.code } };
        }
      };
      const b = {
        select: () => b,
        order: (col, { ascending = true } = {}) => { orderBy = ` order by ${col} ${ascending ? 'asc' : 'desc'}`; return b; },
        limit: n => { limit = ` limit ${n}`; return b; },
        maybeSingle: () => { single = true; return b; },
        then: (ok, fail) => run().then(ok, fail),
      };
      return b;
    },
  };
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
    create schema storage;
    create table storage.buckets (id text primary key, name text, public boolean);
    create table storage.objects (id serial primary key, bucket_id text, name text);
  `);
  for (const f of ['supabase/supabase_tenant_template.sql', 'supabase/tenant_lockdown.sql',
    'supabase/tenant_updates/001_schema_version.sql', 'supabase/tenant_updates/002_session_control.sql',
    'supabase/tenant_updates/003_change_log.sql', 'supabase/tenant_updates/004_database_size.sql',
    'supabase/tenant_updates/005_row_order.sql', 'supabase/tenant_updates/006_periods.sql']) {
    await db.exec(read(f));
  }
  await db.exec(`select set_config('request.jwt.claims', '{"role":"authenticated","email":"op@test","app_metadata":{"finroute_role":"operator"}}', false)`);
}, 60_000);

describe('5-month test data seed', () => {
  const seed = () => read('supabase/test_data/seed_5_months.sql');

  it('does nothing until it is confirmed', async () => {
    await expect(db.exec(seed())).rejects.toThrow(/Not run/);
    expect((await db.query('select count(*)::int n from weeks')).rows[0].n).toBe(0);
  });

  it('seeds 22 weeks, 3 villages and 30 customers', async () => {
    await db.exec(seed().replace("v_confirm TEXT := 'NO';", "v_confirm TEXT := 'YES-THIS-IS-THE-TEST-TENANT';"));
    const r = (await db.query(`select (select count(*)::int from weeks) w, (select count(*)::int from customers where not is_village_divider) c,
      (select count(*)::int from villages) v, (select count(*)::int from payments) p`)).rows[0];
    expect(r).toMatchObject({ w: 22, c: 30, v: 3 });
    expect(r.p).toBeGreaterThan(400);
  });

  it('loads in the app and suggests closing at Week 18', async () => {
    const data = await fetchTenantLedgerData(pgClient());
    expect(data.periodsSupported).toBe(true);
    expect(data.weeks).toHaveLength(22);
    const due = getPeriodDue(data.weeks, data.periods, { today: new Date(2026, 10, 30) });
    expect(due.due).toBe(true);
    expect(data.weeks[due.suggestedEndIndex].label).toBe('Week 18');

    const computed = calculateReconciliation(data.weeks, data.customers, data.weeklyReconciliation, data.archive, data.adjustments);
    expect(computed.computedWeeks.every(w => Number.isFinite(w.netCash))).toBe(true);
    const paidOff = data.customers.filter(c => !c.isVillageDivider && getCustomerBalance(c) === 0);
    expect(paidOff.length).toBe(3);

    // Close weeks 1-18 the way the app does (files "uploaded" first)
    const report = buildPeriodReport({ weeks: data.weeks, customers: data.customers, periods: data.periods, computed, endIndex: due.suggestedEndIndex });
    await db.exec(`insert into storage.objects (bucket_id, name) values ('period-reports','periods/P1/report.pdf'),('period-reports','periods/P1/data.json')`);
    const res = (await db.query(`select public.finroute_close_period($1, $2::jsonb, $3::jsonb, $4::jsonb) r`, [
      report.weekIds.at(-1), JSON.stringify(report.collections), JSON.stringify(report.totals),
      JSON.stringify({ pdf: 'periods/P1/report.pdf', json: 'periods/P1/data.json' }),
    ])).rows[0].r;
    expect(res.period_no).toBe(1);

    // Reload: screen starts at Week 19; balances and cash are unchanged
    const after = await fetchTenantLedgerData(pgClient());
    expect(getOpenWeeks(after.weeks, after.periods).map(w => w.label)).toEqual(['Week 19', 'Week 20', 'Week 21', 'Week 22']);
    const computedAfter = calculateReconciliation(after.weeks, after.customers, after.weeklyReconciliation, after.archive, after.adjustments);
    expect(computedAfter.rollingCash).toBeCloseTo(computed.rollingCash, 2);
    const bal = list => list.filter(c => !c.isVillageDivider).map(getCustomerBalance);
    expect(bal(after.customers)).toEqual(bal(data.customers));

    // The closed weeks are locked
    await expect(db.exec(`update payments set amount = amount + 1 where week_id = 'week_seed_03'`)).rejects.toThrow(/closed period/);
  });

  it('refuses to run again once a period is closed', async () => {
    await expect(db.exec(seed().replace("v_confirm TEXT := 'NO';", "v_confirm TEXT := 'YES-THIS-IS-THE-TEST-TENANT';")))
      .rejects.toThrow(/already has closed periods/);
  });
});
