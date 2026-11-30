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
