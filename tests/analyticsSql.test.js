// Runs the master analytics migration on an in-memory Postgres (PGlite) with
// small stand-ins for Supabase's roles and auth, and checks the counters,
// the 'other' fallback, the 2-year clean-up and that nobody else can read.
import { describe, it, expect, beforeAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';

const SQL = fs.readFileSync(path.resolve(__dirname, '../supabase/migrations/20261201_analytics.sql'), 'utf8');
let db;
const q = async (sql, params) => (await db.query(sql, params)).rows;
const T1 = '11111111-1111-1111-1111-111111111111';

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
    create table public.master_tenants (id uuid primary key, email text);
    create function public.is_super_admin(uid uuid) returns boolean language sql stable as $$ select false $$;
    insert into public.master_tenants values ('${T1}', 'a@test');
  `);
  await db.exec(SQL);
  await db.exec(SQL); // safe to run twice
});

describe('master analytics SQL', () => {
  it('adds 1 to the same daily row for repeated events', async () => {
    for (let i = 0; i < 3; i++) await q(`select public.finroute_track_site_event('landing', 'whatsapp', 'phone', 'te', 'visit')`);
    const rows = await q(`select count from public.master_site_daily where page = 'landing' and source = 'whatsapp' and event = 'visit'`);
    expect(rows).toHaveLength(1);
    expect(rows[0].count).toBe(3);
  });

  it('stores unknown labels as "other" and refuses unknown events', async () => {
    await q(`select public.finroute_track_site_event('evil<script>', 'spam.example', 'toaster', 'xx', 'visit')`);
    const r = await q(`select page, source, device, lang from public.master_site_daily where page = 'other'`);
    expect(r[0]).toEqual({ page: 'other', source: 'other', device: 'other', lang: 'other' });
    await expect(q(`select public.finroute_track_site_event('landing', 'direct', 'phone', 'en', 'drop_table')`)).rejects.toThrow(/Unknown analytics event/);
  });

  it('counts sign-ins and heartbeats per business per day', async () => {
    await q(`select public.finroute_track_tenant_activity($1, 'sign_in')`, [T1]);
    await q(`select public.finroute_track_tenant_activity($1, 'heartbeat')`, [T1]);
    await q(`select public.finroute_track_tenant_activity($1, 'heartbeat')`, [T1]);
    const r = await q(`select sign_ins, heartbeats from public.master_tenant_activity_daily where tenant_id = $1`, [T1]);
    expect(r).toEqual([{ sign_ins: 1, heartbeats: 2 }]);
    await expect(q(`select public.finroute_track_tenant_activity($1, 'payment')`, [T1])).rejects.toThrow(/Unknown activity kind/);
  });

  it('removes rows older than 2 years only', async () => {
    await db.exec(`
      insert into public.master_site_daily values (current_date - 800, 'landing', 'direct', 'phone', 'en', 'visit', 5);
      insert into public.master_tenant_activity_daily values ('${T1}', current_date - 800, 1, 1);
      insert into public.master_tenant_metrics_daily (tenant_id, day, customers) values ('${T1}', current_date - 800, 10), ('${T1}', current_date - 10, 12);
    `);
    await q(`select public.finroute_analytics_cleanup()`);
    expect((await q(`select count(*)::int n from public.master_site_daily where day < current_date - 700`))[0].n).toBe(0);
    expect((await q(`select count(*)::int n from public.master_tenant_activity_daily where day < current_date - 700`))[0].n).toBe(0);
    expect((await q(`select customers from public.master_tenant_metrics_daily`))).toEqual([{ customers: 12 }]);
  });

  it('visitors and signed-in lenders can neither read nor call anything', async () => {
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`set role ${role}`);
      try {
        if (role === 'anon') {
          await expect(q(`select * from public.master_site_daily`)).rejects.toThrow(/permission denied/);
        } else {
          // authenticated may query, but row security shows nothing to non-admins
          expect(await q(`select * from public.master_site_daily`)).toEqual([]);
          expect(await q(`select * from public.master_tenant_activity_daily`)).toEqual([]);
          expect(await q(`select * from public.master_tenant_metrics_daily`)).toEqual([]);
        }
        await expect(q(`select public.finroute_track_site_event('landing', 'direct', 'phone', 'en', 'visit')`)).rejects.toThrow(/permission denied/);
        await expect(q(`select public.finroute_track_tenant_activity('${T1}', 'sign_in')`)).rejects.toThrow(/permission denied/);
        await expect(q(`select public.finroute_analytics_cleanup()`)).rejects.toThrow(/permission denied/);
      } finally {
        await db.exec('reset role');
      }
    }
  });
});
