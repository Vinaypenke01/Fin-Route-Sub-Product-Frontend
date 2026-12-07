import { describe, it, expect, beforeAll } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { LATEST_TENANT_VERSION, TENANT_UPDATES } from '../src/config/tenantUpdates.js';

const RATE_LIMIT_SQL = fs.readFileSync(
  path.resolve(__dirname, '../supabase/migrations/20261207_login_rate_limit.sql'),
  'utf8',
);
const NETLIFY_TOML = fs.readFileSync(
  path.resolve(__dirname, '../netlify.toml'),
  'utf8',
);

let db;
const q = async (sql, params) => (await db.query(sql, params)).rows;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema if not exists extensions;
    create table public.master_tenants (
      id uuid primary key,
      email text,
      client_name text,
      business_name text,
      status text default 'active'
    );
    create table public.master_credentials (
      id uuid primary key,
      tenant_id uuid references public.master_tenants(id),
      email text,
      password_hash text,
      failed_attempts int default 0,
      locked_until timestamptz,
      last_login timestamptz,
      expires_at timestamptz
    );
    create table public.master_db_configs (
      id uuid primary key,
      tenant_id uuid references public.master_tenants(id),
      tenant_supabase_url text,
      tenant_anon_key text,
      tenant_auth_required boolean default false
    );
    create or replace function public.crypt(p text, s text) returns text language sql as $$ select '$2a$10$dummyhashvalue00000000000000000000000000000000000000' $$;
    create or replace function public.gen_salt(t text, r int) returns text language sql as $$ select '$2a$10$salt' $$;
    insert into public.master_tenants values ('11111111-1111-1111-1111-111111111111', 'locked@test.in', 'Locked', 'Biz', 'active');
    insert into public.master_credentials values (
      '22222222-2222-2222-2222-222222222222',
      '11111111-1111-1111-1111-111111111111',
      'locked@test.in',
      '$2a$10$dummyhashvalue00000000000000000000000000000000000000',
      5,
      now() + interval '15 minutes',
      null,
      null
    );
  `);
  await db.exec(RATE_LIMIT_SQL);
  await db.exec(RATE_LIMIT_SQL); // idempotent
});

describe('login rate limiting & enumeration protection', () => {
  it('blocks an IP after exceeding max failed attempts and resets on clear', async () => {
    const ip = 'hash_ip_1';
    let last;
    for (let i = 0; i < 3; i++) {
      const rows = await q(`select public.finroute_record_login_failure($1, 'tenant-login', 3, 15) as res`, [ip]);
      last = rows[0].res;
    }
    expect(last.allowed).toBe(false);
    expect(last.attempts).toBe(3);

    const check = (await q(`select public.finroute_check_login_rate_limit($1, 'tenant-login') as res`, [ip]))[0].res;
    expect(check.allowed).toBe(false);
    expect(check.retry_after_seconds).toBeGreaterThan(0);

    await q(`select public.finroute_clear_login_rate_limit($1, 'tenant-login')`, [ip]);
    const afterClear = (await q(`select public.finroute_check_login_rate_limit($1, 'tenant-login') as res`, [ip]))[0].res;
    expect(afterClear.allowed).toBe(true);
  });

  it('returns generic error for locked accounts (no email enumeration)', async () => {
    const lockedRes = (await q(`select public.verify_tenant_login('locked@test.in', 'wrong') as res`))[0].res;
    const unknownRes = (await q(`select public.verify_tenant_login('nobody@test.in', 'wrong') as res`))[0].res;
    expect(lockedRes.success).toBe(false);
    expect(unknownRes.success).toBe(false);
    expect(lockedRes.message).toBe('Invalid email or password.');
    expect(lockedRes.message).toBe(unknownRes.message);
  });
});

describe('security headers & storage update 007', () => {
  it('configures CSP, HSTS, X-Frame-Options, and nosniff in netlify.toml', () => {
    expect(NETLIFY_TOML).toContain('X-Frame-Options = "DENY"');
    expect(NETLIFY_TOML).toContain('X-Content-Type-Options = "nosniff"');
    expect(NETLIFY_TOML).toContain('Strict-Transport-Security');
    expect(NETLIFY_TOML).toContain('Content-Security-Policy');
    expect(NETLIFY_TOML).toContain("frame-ancestors 'none'");
  });

  it('registers tenant update 007 with period-reports limits', () => {
    expect(LATEST_TENANT_VERSION).toBe(7);
    const u7 = TENANT_UPDATES.find(u => u.version === 7);
    expect(u7).toBeDefined();
    expect(u7.sql).toContain('15728640');
    expect(u7.sql).toContain('application/pdf');
  });
});
