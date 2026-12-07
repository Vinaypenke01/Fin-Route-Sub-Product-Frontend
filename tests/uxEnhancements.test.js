import { describe, it, expect } from 'vitest';
import { LATEST_TENANT_VERSION, missingUpdatesFor, buildMissingUpdatesSql } from '../src/config/tenantUpdates.js';
import { t } from '../src/utils/translations.js';

describe('tenant update helpers', () => {
  it('returns no missing updates when at or above LATEST_TENANT_VERSION', () => {
    expect(missingUpdatesFor(LATEST_TENANT_VERSION)).toEqual([]);
    expect(buildMissingUpdatesSql(LATEST_TENANT_VERSION)).toBe('');
  });

  it('returns ordered missing updates and concatenates only their SQL', () => {
    const missing = missingUpdatesFor(4);
    expect(missing.map(u => u.version)).toEqual([5, 6, 7]);
    const sql = buildMissingUpdatesSql(4);
    expect(sql).toContain('Update 005');
    expect(sql).toContain('Update 006');
    expect(sql).toContain('Update 007');
    expect(sql).not.toContain('Update 004');
  });
});

describe('expanded Telugu translations', () => {
  it('interpolates sync status messages in English and Telugu', () => {
    expect(t('sync.waiting', 'en', { count: 3 })).toContain('3 change(s) waiting for internet');
    expect(t('sync.waiting', 'te', { count: 3 })).toContain('3 మార్పులు');
  });

  it('provides archive, history, and periods translations in Telugu', () => {
    expect(t('archiveView.restore', 'te')).toBe('పునరుద్ధరించు');
    expect(t('historyView.title', 'te')).toBe('మార్పుల చరిత్ర');
    expect(t('periodsView.prevPeriods', 'en', { count: 2 })).toBe('Previous periods (2)');
    expect(t('periodsView.prevPeriods', 'te', { count: 2 })).toContain('2');
  });
});
