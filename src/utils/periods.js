// Ledger periods (tenant update 006): pure helpers shared by the app, the
// reports and the tests. See docs/PERIOD_CLOSING_PLAN.md.
import { parseDate, getCustomerTotalPaid, getCustomerBalance } from './formatters';

export const DEFAULT_PERIOD_MONTHS = 4;
export const MAX_PERIOD_WEEKS = 17;

/** Position of a week in the ledger (database col_index, else its place in the list). */
export function weekCol(week, index) {
  const n = Number(week?.colIndex);
  return Number.isFinite(n) && n > 0 ? n : index + 1;
}

/** Highest closed column, or 0 when nothing is closed. */
export function lastClosedCol(periods = []) {
  return (periods || []).reduce((max, p) => Math.max(max, Number(p.endCol) || 0), 0);
}

export function isWeekClosed(week, index, periods = []) {
  const col = weekCol(week, index);
  return (periods || []).some(p => col >= Number(p.startCol) && col <= Number(p.endCol));
}

/** Index in `weeks` of the first week of the open period (weeks.length when all are closed). */
export function openPeriodStartIndex(weeks = [], periods = []) {
  const last = lastClosedCol(periods);
  if (!last) return 0;
  const idx = weeks.findIndex((w, i) => weekCol(w, i) > last);
  return idx === -1 ? weeks.length : idx;
}

/** Weeks of the open period (everything after the last closed period). */
export function getOpenWeeks(weeks = [], periods = []) {
  return weeks.slice(openPeriodStartIndex(weeks, periods));
}

export function getLatestPeriod(periods = []) {
  return (periods || []).reduce((best, p) => (!best || p.periodNo > best.periodNo ? p : best), null);
}

function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0); // e.g. 31 Jan + 1 month -> 28/29 Feb
  return d;
}

/**
 * Is the open period ready to be closed?
 * Returns { due, startDate, dueDate, suggestedEndIndex, openWeekCount }.
 * Due when 4 months have passed since the first open week, or when the open
 * period already has MAX_PERIOD_WEEKS weeks. The suggested last week is the
 * last week dated before (start + months), else the last week.
 */
export function getPeriodDue(weeks = [], periods = [], { months = DEFAULT_PERIOD_MONTHS, today = new Date() } = {}) {
  const startIdx = openPeriodStartIndex(weeks, periods);
  const open = weeks.slice(startIdx);
  const none = { due: false, startDate: null, dueDate: null, suggestedEndIndex: -1, openWeekCount: open.length };
  if (!open.length) return none;

  const startDate = parseDate(open[0].date);
  if (!startDate) return none;
  const dueDate = addMonths(startDate, months);

  let suggested = -1;
  open.forEach((w, i) => {
    const d = parseDate(w.date);
    if (d && d < dueDate) suggested = startIdx + i;
  });
  if (suggested === -1) suggested = weeks.length - 1;

  const due = today >= dueDate || open.length >= MAX_PERIOD_WEEKS;
  return { due, startDate, dueDate, suggestedEndIndex: suggested, openWeekCount: open.length };
}

/**
 * Total of payment adjustments that count towards a customer's CURRENT loan
 * (adjustments booked before the customer's renewal week belong to the old loan).
 */
export function customerAdjustmentTotal(adjustments = [], customer, weeks = []) {
  if (!customer || customer.isVillageDivider) return 0;
  const colById = new Map(weeks.map((w, i) => [w.id, weekCol(w, i)]));
  const renewedCol = customer.renewedAtWeek ? colById.get(customer.renewedAtWeek) : null;
  return (adjustments || []).reduce((sum, a) => {
    if (a.kind !== 'payment' || a.customerId !== customer.id) return sum;
    if (renewedCol && (colById.get(a.weekId) ?? Infinity) < renewedCol) return sum;
    return sum + (Number(a.amount) || 0);
  }, 0);
}

/** Customers with `adjustmentPaid` filled in (used by the balance formula). */
export function attachAdjustmentTotals(customers = [], adjustments = [], weeks = []) {
  return (customers || []).map(c => {
    if (c.isVillageDivider) return c;
    const adjustmentPaid = customerAdjustmentTotal(adjustments, c, weeks);
    return (Number(c.adjustmentPaid) || 0) === adjustmentPaid ? c : { ...c, adjustmentPaid };
  });
}

/** Adjustment totals per week: { [weekId]: { payment, expenses, amount_given, salaries } }. */
export function adjustmentsByWeek(adjustments = []) {
  const out = {};
  (adjustments || []).forEach(a => {
    const w = (out[a.weekId] ||= { payment: 0, expenses: 0, amount_given: 0, salaries: 0 });
    if (a.kind in w) w[a.kind] += Number(a.amount) || 0;
  });
  return out;
}

const sumPayments = (c, weekIds) => weekIds.reduce((t, id) => t + (Number(c.payments?.[id]) || 0), 0);

/**
 * Everything needed to review and close the open period up to weeks[endIndex]:
 * the weeks, the customers in the report, per-customer and per-week figures,
 * totals, the collections to freeze, and warnings.
 * `computed` is calculateReconciliation() over ALL weeks (so cash rolls in).
 */
export function buildPeriodReport({ weeks = [], customers = [], periods = [], computed, endIndex, today = new Date() }) {
  const startIndex = openPeriodStartIndex(weeks, periods);
  if (endIndex < startIndex || endIndex >= weeks.length) {
    throw new Error('Choose a week inside the open period.');
  }
  const rangeWeeks = weeks.slice(startIndex, endIndex + 1);
  const ids = rangeWeeks.map(w => w.id);
  const idSet = new Set(ids);
  const cashWeeks = (computed?.computedWeeks || []).filter(cw => idSet.has(cw.weekId));
  const cashById = new Map(cashWeeks.map(cw => [cw.weekId, cw]));

  // Customers in the report: unpaid loans, anyone who paid in these weeks,
  // and loans renewed in these weeks (village rows kept when they have any).
  const keep = c => getCustomerBalance(c) > 0 || sumPayments(c, ids) !== 0 || idSet.has(c.renewedAtWeek);
  const reportCustomers = [];
  let pendingDivider = null;
  customers.forEach(c => {
    if (c.isVillageDivider) { pendingDivider = c; return; }
    if (!keep(c)) return;
    if (pendingDivider) { reportCustomers.push(pendingDivider); pendingDivider = null; }
    reportCustomers.push(c);
  });

  const rows = reportCustomers.filter(c => !c.isVillageDivider).map(c => {
    const paidInPeriod = sumPayments(c, ids);
    const totalPaid = getCustomerTotalPaid(c);
    return {
      id: c.id,
      name: c.name || '',
      village: c.villageName || '',
      payable: Number(c.disbursed) || 0,
      paidBefore: totalPaid - paidInPeriod,
      paidInPeriod,
      balance: getCustomerBalance(c),
      overpaid: totalPaid > (Number(c.disbursed) || 0) + 0.005,
    };
  });

  const sum = key => cashWeeks.reduce((t, w) => t + (Number(w[key]) || 0), 0);
  const first = cashWeeks[0];
  const last = cashWeeks[cashWeeks.length - 1];
  const totals = {
    weeks: rangeWeeks.length,
    startLabel: rangeWeeks[0]?.label || '',
    endLabel: rangeWeeks[rangeWeeks.length - 1]?.label || '',
    startDate: rangeWeeks[0]?.date || '',
    endDate: rangeWeeks[rangeWeeks.length - 1]?.date || '',
    openingCash: first ? Number(first.prevCash) || 0 : 0,
    collections: sum('collections'),
    expenses: sum('expenses'),
    amountGiven: sum('amountGiven'),
    salaries: sum('salaries'),
    closingCash: last ? Number(last.netCash) || 0 : 0,
    customers: rows.length,
    outstanding: rows.reduce((t, r) => t + r.balance, 0),
  };

  const collections = Object.fromEntries(ids.map(id => [id, Number(cashById.get(id)?.collections) || 0]));

  const warnings = [];
  const undated = rangeWeeks.filter(w => !parseDate(w.date));
  if (undated.length) warnings.push(`${undated.length} week(s) have no valid date: ${undated.map(w => w.label).join(', ')}.`);
  const empty = rangeWeeks.filter(w => !(Number(cashById.get(w.id)?.collections) > 0));
  if (empty.length) warnings.push(`No collections recorded in: ${empty.map(w => w.label).join(', ')}.`);
  const over = rows.filter(r => r.overpaid);
  if (over.length) warnings.push(`${over.length} customer(s) have paid more than the payable amount: ${over.slice(0, 5).map(r => r.name).join(', ')}${over.length > 5 ? '…' : ''}.`);
  const lastDate = parseDate(rangeWeeks[rangeWeeks.length - 1]?.date);
  if (lastDate && lastDate > today) warnings.push('The last week of this period is in the future.');

  const cashRows = cashWeeks.map(cw => ({
    weekId: cw.weekId, label: cw.label, date: cw.date,
    openingCash: cw.prevCash, collections: cw.collections, expenses: cw.expenses,
    amountGiven: cw.amountGiven, salaries: cw.salaries, netCash: cw.netCash,
  }));

  return {
    startIndex, endIndex, rangeWeeks, weekIds: ids, reportCustomers, rows, cashRows, totals, collections, warnings,
    reconciliation: {
      ...computed,
      computedWeeks: cashWeeks,
      grandTotalCollections: totals.collections,
      grandTotalExpenses: totals.expenses,
      grandTotalGiven: totals.amountGiven,
      grandTotalSalaries: totals.salaries,
      rollingCash: totals.closingCash,
    },
  };
}

/** "Period 3 · 01/03/2026 – 21/06/2026" */
export function periodTitle(periodNo, startDate, endDate) {
  return `Period ${periodNo} · ${startDate || '?'} – ${endDate || '?'}`;
}

/** Short safe folder name for a period's files. */
export function periodFolder(periodNo, startDate, endDate, now = Date.now()) {
  const iso = d => {
    const p = parseDate(d);
    return p ? `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}-${String(p.getDate()).padStart(2, '0')}` : 'unknown';
  };
  return `periods/P${periodNo}_${iso(startDate)}_${iso(endDate)}_${now}`;
}
