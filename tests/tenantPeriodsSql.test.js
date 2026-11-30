// Runs the real tenant SQL (template, lockdown, updates 001-006) on an
// in-memory Postgres (PGlite) with small stand-ins for Supabase's auth and
// storage schemas, then checks period closing, locking, purging, renewal
// and reopening.
import { describe, it, expect, beforeAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
  .replace(/CREATE EXTENSION[^;]*;/gi, ''); // not available in PGlite; gen_random_uuid is built in

const SQL_FILES = [
  'supabase/supabase_tenant_template.sql',
  'supabase/tenant_lockdown.sql',
  'supabase/tenant_updates/001_schema_version.sql',
  'supabase/tenant_updates/002_session_control.sql',
  'supabase/tenant_updates/003_change_log.sql',
  'supabase/tenant_updates/004_database_size.sql',
  'supabase/tenant_updates/005_row_order.sql',
  'supabase/tenant_updates/006_periods.sql',
];

const WEEKS = 16;
const CUSTOMERS = ['c1', 'c2', 'c3'];
let db;

const q = async (sql, params) => (await db.query(sql, params)).rows;
const one = async (sql, params) => (await q(sql, params))[0];
const asOperator = () => db.exec(`select set_config('request.jwt.claims', '{"role":"authenticated","email":"op@test","app_metadata":{"finroute_role":"operator"}}', false)`);
const asServer = () => db.exec(`select set_config('request.jwt.claims', '{"role":"service_role"}', false)`);
const totalPaid = async () => Number((await one(`select (select coalesce(sum(amount),0) from payments) + (select coalesce(sum(carried_paid),0) from customers) s`)).s);
const balance = async c => Number((await one(
  `select c.disbursed - c.carried_paid - coalesce((select sum(p.amount) from payments p where p.customer_id = c.id), 0) as b from customers c where c.id = $1`, [c])).b);

async function close(endWeek, from, to, n) {
  const pdf = `periods/${n}/report.pdf`;
  const json = `periods/${n}/data.json`;
  await db.exec(`insert into storage.objects (bucket_id, name) values ('period-reports', '${pdf}'), ('period-reports', '${json}')`);
  const collections = {};
  for (let i = from; i <= to; i++) collections[`w${i}`] = 300;
  return (await one(`select public.finroute_close_period($1, $2::jsonb, '{}'::jsonb, $3::jsonb) as r`,
    [endWeek, JSON.stringify(collections), JSON.stringify({ pdf, json, pdf_bytes: 123 })])).r;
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
    alter table storage.objects enable row level security;
  `);
  for (const f of SQL_FILES) await db.exec(read(f));
  await db.exec(read('supabase/tenant_updates/006_periods.sql')); // must be safe to run twice

  await asOperator();
  for (let i = 1; i <= WEEKS; i++) {
    const d = new Date(Date.UTC(2026, 0, 4 + 7 * (i - 1))).toISOString().slice(0, 10);
    await db.exec(`insert into weeks (id, col_index, label, week_date) values ('w${i}', ${i}, 'Week ${i}', '${d}')`);
    await db.exec(`insert into weekly_reconciliation (week_id, expenses) values ('w${i}', 10)`);
  }
  for (const c of CUSTOMERS) {
    await db.exec(`insert into customers (id, name, disbursed, original_amount) values ('${c}', '${c}', 10000, 10000)`);
    for (let i = 1; i <= WEEKS; i++) await db.exec(`insert into payments (customer_id, week_id, amount) values ('${c}', 'w${i}', 100)`);
  }
}, 60_000);

describe('tenant update 006: ledger periods', () => {
  it('records schema version 6', async () => {
    expect((await one('select max(version) v from finroute_schema_version')).v).toBe(6);
  });

  it('refuses to close a period whose report was not uploaded', async () => {
    await expect(db.exec(`select public.finroute_close_period('w4', '{"w1":300,"w2":300,"w3":300,"w4":300}', '{}', '{"pdf":"x","json":"y"}')`))
      .rejects.toThrow(/not uploaded/);
  });

  it('refuses collections lower than the payments in the database', async () => {
    await db.exec(`insert into storage.objects (bucket_id, name) values ('period-reports', 'tmp.pdf'), ('period-reports', 'tmp.json')`);
    await expect(db.exec(`select public.finroute_close_period('w1', '{"w1":5}', '{}', '{"pdf":"tmp.pdf","json":"tmp.json"}')`))
      .rejects.toThrow(/do not match/);
  });

  it('closes period 1 and freezes each week\'s collections', async () => {
    const r = await close('w4', 1, 4, 1);
    expect(r.period_no).toBe(1);
    expect(r.purged).toEqual([]);
    expect((await one(`select count(*)::int n from weekly_reconciliation where collections_snapshot = 300`)).n).toBe(4);
  });

  it('locks payments, cash settlement and weeks of a closed period', async () => {
    const locked = /closed period/;
    await expect(db.exec(`update payments set amount = 999 where week_id = 'w2' and customer_id = 'c1'`)).rejects.toThrow(locked);
    await expect(db.exec(`insert into payments (customer_id, week_id, amount) values ('c1','w3',5) on conflict (customer_id, week_id) do update set amount = excluded.amount`)).rejects.toThrow(locked);
    await expect(db.exec(`update weekly_reconciliation set expenses = 50 where week_id = 'w1'`)).rejects.toThrow(locked);
    await expect(db.exec(`update weeks set week_date = '2025-01-01' where id = 'w1'`)).rejects.toThrow(locked);
    await expect(db.exec(`delete from weeks where id = 'w2'`)).rejects.toThrow(locked);
    await expect(db.exec(`insert into adjustments (id, week_id, customer_id, kind, amount, reason) values ('a0','w2','c1','payment',50,'x')`)).rejects.toThrow(locked);
  });

  it('allows re-saving unchanged values in a closed week (app re-sends dates)', async () => {
    await db.exec(`insert into payments (customer_id, week_id, amount) values ('c1','w3',100) on conflict (customer_id, week_id) do update set amount = excluded.amount, updated_at = now()`);
    await db.exec(`insert into weeks (id, col_index, label, week_date) values ('w1', 1, 'Week 1', '2026-01-04') on conflict (id) do update set week_date = excluded.week_date, label = excluded.label, col_index = excluded.col_index`);
  });

  it('keeps open weeks editable and accepts adjustments there', async () => {
    await db.exec(`update payments set amount = 150 where week_id = 'w5' and customer_id = 'c1'`);
    await db.exec(`update payments set amount = 100 where week_id = 'w5' and customer_id = 'c1'`);
    await db.exec(`insert into adjustments (id, week_id, customer_id, kind, amount, reason, ref_week_id) values ('a1','w6','c1','payment',50,'missed on week 2','w2')`);
  });

  it('does not let an operator purge a kept period or reopen one', async () => {
    await expect(db.exec(`select public.finroute_purge_period((select id from periods where period_no = 1))`)).rejects.toThrow(/kept periods/);
    await expect(db.exec(`select public.finroute_reopen_period('test')`)).rejects.toThrow(/Only the FinRoute administrator/);
  });

  it('purges the oldest period when a 4th is closed, without changing any total', async () => {
    const before = { paid: 0, c2: await balance('c2') };
    expect((await close('w8', 5, 8, 2)).period_no).toBe(2);
    expect((await close('w10', 9, 10, 3)).period_no).toBe(3);
    before.paid = await totalPaid();

    const r = await close('w12', 11, 12, 4);
    expect(r.period_no).toBe(4);
    expect(r.purged).toEqual([1]);

    expect((await one(`select count(*)::int n from payments where week_id in ('w1','w2','w3','w4')`)).n).toBe(0);
    expect((await one(`select count(*)::int n from weeks`)).n).toBe(WEEKS);
    expect((await one(`select count(*)::int n from weekly_reconciliation`)).n).toBe(WEEKS);
    expect(Number((await one(`select carried_paid from customers where id = 'c1'`)).carried_paid)).toBe(400);
    expect(await totalPaid()).toBe(before.paid);
    expect(await balance('c2')).toBe(before.c2);
    expect((await one(`select status from periods where period_no = 1`)).status).toBe('purged');
    expect((await one(`select count(*)::int n from change_log where table_name = 'payments' and action = 'delete'`)).n).toBe(0);
  });

  it('renews a loan in one step, clearing payments and carried_paid', async () => {
    await db.exec(`select public.finroute_renew_customer('c1', 20000, '2026-04-01', 'w13', '{"w5":100}'::jsonb,
      '{"id":"ARC-1","name":"c1","disbursed":10000,"totalRepaid":1650,"payments":{}}'::jsonb)`);
    const c1 = await one(`select disbursed, carried_paid, renewed_at_week from customers where id = 'c1'`);
    expect(Number(c1.disbursed)).toBe(20000);
    expect(Number(c1.carried_paid)).toBe(0);
    expect(c1.renewed_at_week).toBe('w13');
    expect((await one(`select count(*)::int n from payments where customer_id = 'c1'`)).n).toBe(0);
    expect((await one(`select count(*)::int n from loan_archive where id = 'ARC-1'`)).n).toBe(1);
  });

  it('lets only the admin reopen the latest period, never a purged one', async () => {
    await asServer();
    await expect(db.exec(`select public.finroute_reopen_period('')`)).rejects.toThrow(/reason/);
    expect((await one(`select public.finroute_reopen_period('wrong end week') n`)).n).toBe(4);

    await asOperator();
    await db.exec(`update payments set amount = 120 where week_id = 'w12' and customer_id = 'c2'`);
    expect((await one(`select count(*)::int n from weekly_reconciliation where week_id in ('w11','w12') and collections_snapshot is not null`)).n).toBe(0);

    await asServer();
    await db.exec(`update periods set status = 'purged' where period_no = 3`);
    await expect(db.exec(`select public.finroute_reopen_period('x')`)).rejects.toThrow(/archived/);
  });
});
