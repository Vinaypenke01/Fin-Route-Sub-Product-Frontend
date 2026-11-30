// Ledger periods (tenant update 006): pure helpers shared by the app, the
// reports and the tests. See docs/PERIOD_CLOSING_PLAN.md.
import { parseDate } from './formatters';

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
