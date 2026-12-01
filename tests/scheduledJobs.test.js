import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { jobFreshness } from '../src/components/ScheduledJobsCard.jsx';

const now = Date.parse('2026-12-01T12:00:00Z');

describe('scheduled job freshness', () => {
  it('never run', () => {
    expect(jobFreshness(null, 30, now)).toEqual({ state: 'never', hours: null });
  });
  it('nightly backup: fine within 30 hours, late after', () => {
    expect(jobFreshness('2026-12-01T03:00:00Z', 30, now).state).toBe('ok');
    expect(jobFreshness('2026-11-30T05:00:00Z', 30, now).state).toBe('late');
  });
  it('keep-alive: fine within 4 days', () => {
    expect(jobFreshness('2026-11-28T12:46:00Z', 96, now).state).toBe('ok');
    expect(jobFreshness('2026-11-25T13:58:00Z', 96, now).state).toBe('late');
  });
});

describe('workflows explain their failures', () => {
  const read = f => fs.readFileSync(path.resolve(__dirname, '..', f), 'utf8');
  it('the backup workflow names the missing secret', () => {
    const wf = read('.github/workflows/tenant-backups.yml');
    expect(wf).toMatch(/BACKUP_CRON_SECRET is missing/);
    expect(wf).toMatch(/SUPABASE_MASTER_PUBLISHABLE_KEY is missing/);
  });
  it('keep-alive fails loudly when its health logs were not saved', () => {
    expect(read('.github/workflows/supabase-keep-alive.yml')).toMatch(/healthLogsSaved":false/);
    expect(read('supabase/functions/keep-alive/index.ts')).toMatch(/healthLogsSaved/);
  });
});
