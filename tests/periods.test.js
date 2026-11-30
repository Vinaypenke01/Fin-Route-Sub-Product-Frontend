import { describe, it, expect } from 'vitest';
import {
  weekCol, lastClosedCol, isWeekClosed, openPeriodStartIndex, getOpenWeeks, getLatestPeriod,
  getPeriodDue, customerAdjustmentTotal, attachAdjustmentTotals, adjustmentsByWeek, MAX_PERIOD_WEEKS,
} from '../src/utils/periods';
import { getCustomerTotalPaid, getCustomerBalance, calculateReconciliation } from '../src/utils/formatters';

// 20 Sundays from 4 Jan 2026, col_index 1..20
const weeks = Array.from({ length: 20 }, (_, i) => {
  const d = new Date(2026, 0, 4 + 7 * i);
  return { id: `w${i + 1}`, colIndex: i + 1, label: `Week ${i + 1}`, date: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` };
});
const p1 = { periodNo: 1, startCol: 1, endCol: 8, status: 'purged' };
const p2 = { periodNo: 2, startCol: 9, endCol: 12, status: 'closed' };

describe('period helpers', () => {
  it('finds closed weeks and the open period', () => {
    expect(weekCol({}, 4)).toBe(5);
    expect(lastClosedCol([p1, p2])).toBe(12);
    expect(isWeekClosed(weeks[11], 11, [p1, p2])).toBe(true);
    expect(isWeekClosed(weeks[12], 12, [p1, p2])).toBe(false);
    expect(openPeriodStartIndex(weeks, [])).toBe(0);
    expect(openPeriodStartIndex(weeks, [p1, p2])).toBe(12);
    expect(getOpenWeeks(weeks, [p1, p2]).map(w => w.id)).toEqual(['w13', 'w14', 'w15', 'w16', 'w17', 'w18', 'w19', 'w20']);
    expect(getLatestPeriod([p1, p2])).toBe(p2);
    expect(getLatestPeriod([])).toBeNull();
  });

  it('is due 4 months after the first open week, suggesting the last week before that', () => {
    const notYet = getPeriodDue(weeks.slice(0, 10), [], { today: new Date(2026, 2, 1) });
    expect(notYet.due).toBe(false);

    const due = getPeriodDue(weeks, [], { today: new Date(2026, 4, 10) }); // 4 Jan + 4 months = 4 May
    expect(due.due).toBe(true);
    expect(weeks[due.suggestedEndIndex].id).toBe('w18'); // 3 May 2026, last week before 4 May
  });

  it('is due when the open period reaches the maximum number of weeks', () => {
    const r = getPeriodDue(weeks.slice(0, MAX_PERIOD_WEEKS), [], { today: new Date(2026, 0, 10) });
    expect(r.due).toBe(true);
  });

  it('counts payment adjustments for the current loan only', () => {
    const adj = [
      { kind: 'payment', customerId: 'c1', weekId: 'w5', amount: 100 },
      { kind: 'payment', customerId: 'c1', weekId: 'w15', amount: -30 },
      { kind: 'expenses', customerId: null, weekId: 'w15', amount: 50 },
      { kind: 'payment', customerId: 'c2', weekId: 'w15', amount: 70 },
    ];
    expect(customerAdjustmentTotal(adj, { id: 'c1' }, weeks)).toBe(70);
    expect(customerAdjustmentTotal(adj, { id: 'c1', renewedAtWeek: 'w10' }, weeks)).toBe(-30);
    const [c1] = attachAdjustmentTotals([{ id: 'c1', payments: {} }], adj, weeks);
    expect(c1.adjustmentPaid).toBe(70);
    expect(adjustmentsByWeek(adj).w15).toEqual({ payment: 40, expenses: 50, amount_given: 0, salaries: 0 });
  });
});

describe('balance and cash with periods', () => {
  it('balance includes carried and adjustment amounts', () => {
    const c = { id: 'c1', disbursed: 10000, payments: { w13: 500 }, carriedPaid: 4000, adjustmentPaid: 200 };
    expect(getCustomerTotalPaid(c)).toBe(4700);
    expect(getCustomerBalance(c)).toBe(5300);
    expect(getCustomerTotalPaid({ id: 'x', payments: { w1: 10 } })).toBe(10); // older data unchanged
  });

  it('closed weeks use frozen collections; adjustments add to their week', () => {
    const ws = weeks.slice(0, 3);
    const customers = [{ id: 'c1', payments: { w2: 100, w3: 100 } }]; // w1 payments were purged
    const recon = {
      w1: { prevCash: 1000, expenses: 0, amountGiven: 0, salaries: 0, collectionsSnapshot: 300 },
      w2: { prevCash: null, expenses: 10, amountGiven: 0, salaries: 0, collectionsSnapshot: 100 },
      w3: { prevCash: null, expenses: 0, amountGiven: 0, salaries: 0 },
    };
    const adj = [
      { kind: 'payment', customerId: 'c1', weekId: 'w3', amount: 50 },
      { kind: 'salaries', customerId: null, weekId: 'w3', amount: 20 },
    ];
    const r = calculateReconciliation(ws, customers, recon, [], adj);
    expect(r.computedWeeks.map(w => w.collections)).toEqual([300, 100, 150]);
    expect(r.computedWeeks.map(w => w.collectionsFrozen)).toEqual([true, true, false]);
    expect(r.computedWeeks[2].salaries).toBe(20);
    expect(r.computedWeeks.map(w => w.netCash)).toEqual([1300, 1390, 1520]);
  });
});

import { buildPeriodReport, periodTitle, periodFolder } from '../src/utils/periods';
import { closePeriod, buildPeriodArchiveJson } from '../src/services/periodClose';

describe('period report and closing', () => {
  const ws = weeks.slice(0, 6);
  const customers = [
    { id: 'V', isVillageDivider: true, name: 'VILLAGE: A', villageName: 'A' },
    { id: 'c1', name: 'One', villageName: 'A', disbursed: 1000, payments: { w1: 100, w2: 100, w5: 100 } },
    { id: 'c2', name: 'Two', villageName: 'A', disbursed: 200, payments: { w1: 100, w2: 100 } }, // paid off in range
    { id: 'V2', isVillageDivider: true, name: 'VILLAGE: B', villageName: 'B' },
    { id: 'c3', name: 'Done', villageName: 'B', disbursed: 100, payments: {}, carriedPaid: 100 }, // paid off before: excluded
  ];
  const recon = { w1: { prevCash: 500, expenses: 10, amountGiven: 0, salaries: 0 } };
  const computed = calculateReconciliation(ws, customers, recon, [], []);

  it('builds the review for weeks 1-4', () => {
    const r = buildPeriodReport({ weeks: ws, customers, periods: [], computed, endIndex: 3, today: new Date(2026, 5, 1) });
    expect(r.weekIds).toEqual(['w1', 'w2', 'w3', 'w4']);
    expect(r.reportCustomers.map(c => c.id)).toEqual(['V', 'c1', 'c2']); // empty village B dropped
    expect(r.rows.find(x => x.id === 'c1')).toMatchObject({ paidInPeriod: 200, paidBefore: 100, balance: 700 });
    expect(r.totals).toMatchObject({ weeks: 4, openingCash: 500, collections: 400, expenses: 10, closingCash: 890, customers: 2, outstanding: 700 });
    expect(r.collections).toEqual({ w1: 200, w2: 200, w3: 0, w4: 0 });
    expect(r.warnings.some(w => /No collections recorded in: Week 3, Week 4/.test(w))).toBe(true);
    expect(r.reconciliation.computedWeeks).toHaveLength(4);
    expect(r.reconciliation.rollingCash).toBe(890);
  });

  it('refuses an end week outside the open period', () => {
    expect(() => buildPeriodReport({ weeks: ws, customers, periods: [{ startCol: 1, endCol: 3, periodNo: 1 }], computed, endIndex: 1 }))
      .toThrow(/open period/);
  });

  it('names the period and its folder', () => {
    expect(periodTitle(3, '01/03/2026', '21/06/2026')).toBe('Period 3 · 01/03/2026 – 21/06/2026');
    expect(periodFolder(3, '01/03/2026', '21/06/2026', 42)).toBe('periods/P3_2026-03-01_2026-06-21_42');
  });

  it('archives only the period weeks in the JSON', () => {
    const r = buildPeriodReport({ weeks: ws, customers, periods: [], computed, endIndex: 3 });
    const json = JSON.parse(buildPeriodArchiveJson({ report: r, periodNo: 1, weeklyReconciliation: recon, adjustments: [{ weekId: 'w2', amount: 5 }, { weekId: 'w6', amount: 9 }] }));
    expect(json.format).toBe('finroute-period-archive');
    expect(json.customers.find(c => c.id === 'c1').payments).toEqual({ w1: 100, w2: 100 });
    expect(json.adjustments).toHaveLength(1);
    expect(Object.keys(json.weeklyReconciliation)).toEqual(['w1']);
  });

  function fakeClient({ rpcError = null, uploadError = null } = {}) {
    const calls = { uploads: [], rpc: null };
    return {
      calls,
      storage: { from: bucket => ({ upload: async (path, blob, opts) => { calls.uploads.push({ bucket, path, size: blob.size, opts }); return { error: uploadError }; } }) },
      rpc: async (name, args) => { calls.rpc = { name, args }; return { data: rpcError ? null : { period_no: 1, purged: [] }, error: rpcError }; },
    };
  }

  it('uploads PDF, JSON and CSV, then locks the period', async () => {
    const r = buildPeriodReport({ weeks: ws, customers, periods: [], computed, endIndex: 3 });
    const client = fakeClient();
    const steps = [];
    const res = await closePeriod({
      client, report: r, nextPeriodNo: 1, includeCsv: true, weeklyReconciliation: recon, adjustments: [],
      makePdfBlob: async () => new Blob(['%PDF-fake']), makeCsvBlob: async () => new Blob(['a,b']), onStep: s => steps.push(s),
    });
    expect(client.calls.uploads.map(u => u.path.split('/').pop())).toEqual(['report.pdf', 'data.json', 'ledger.csv']);
    expect(client.calls.uploads.every(u => u.bucket === 'period-reports' && u.opts.upsert === false)).toBe(true);
    expect(client.calls.rpc.name).toBe('finroute_close_period');
    expect(client.calls.rpc.args.p_end_week_id).toBe('w4');
    expect(client.calls.rpc.args.p_collections).toEqual(r.collections);
    expect(client.calls.rpc.args.p_files.pdf).toMatch(/report\.pdf$/);
    expect(client.calls.rpc.args.p_files.json_sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(res.result.period_no).toBe(1);
    expect(steps.at(-1)).toMatch(/Locking/);
  });

  it('does not lock when an upload fails, and reports database refusals', async () => {
    const r = buildPeriodReport({ weeks: ws, customers, periods: [], computed, endIndex: 3 });
    const failing = fakeClient({ uploadError: { message: 'denied' } });
    await expect(closePeriod({ client: failing, report: r, nextPeriodNo: 1, makePdfBlob: async () => new Blob(['x']), makeCsvBlob: async () => new Blob(['y']) }))
      .rejects.toThrow(/Upload failed \(report\.pdf\): denied/);
    expect(failing.calls.rpc).toBeNull();

    const refused = fakeClient({ rpcError: { message: 'Collections for Week 2 do not match the database. Reload and try again.' } });
    await expect(closePeriod({ client: refused, report: r, nextPeriodNo: 1, includeCsv: false, makePdfBlob: async () => new Blob(['x']) }))
      .rejects.toThrow(/do not match/);
  });
});
