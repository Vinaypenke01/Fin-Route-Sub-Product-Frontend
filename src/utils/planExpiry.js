/**
 * Pure date helpers for lender subscription duration & 3-day expiry warning.
 */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Format a Date as local YYYY-MM-DD.
 */
export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Add N calendar months to baseDate with month-end clamping
 * (e.g. Jan 31 + 1 month -> Feb 28/29) and return YYYY-MM-DD.
 */
export function calculatePlanEndDate(durationMonths, baseDate = new Date()) {
  const months = Number(durationMonths);
  if (!Number.isInteger(months) || months < 1 || months > 120) return '';
  const start = baseDate instanceof Date ? baseDate : new Date(baseDate);
  if (Number.isNaN(start.getTime())) return '';

  const startYear = start.getFullYear();
  const startMonth = start.getMonth();
  const startDay = start.getDate();

  const totalMonths = startMonth + months;
  const targetYear = startYear + Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;

  // Last day of targetMonth
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(startDay, lastDay);

  return toIsoDate(new Date(targetYear, targetMonth, clampedDay));
}

/**
 * Parse a YYYY-MM-DD string into local midnight Date.
 */
function parseIsoLocalDate(iso) {
  if (typeof iso !== 'string') return null;
  const trimmed = iso.trim().slice(0, 10);
  if (!ISO_DATE_RE.test(trimmed)) return null;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

/**
 * Compute plan expiry status relative to today's local date.
 * - 'none': no valid planEndDate
 * - 'ok': more than 3 days left
 * - 'expiring_soon': 0 to 3 days left (inclusive)
 * - 'expired': past the end date (daysLeft < 0)
 */
export function getPlanExpiryStatus(planEndDate, now = new Date()) {
  const end = parseIsoLocalDate(planEndDate);
  if (!end) return { state: 'none', daysLeft: null, formattedDate: '' };

  const ref = now instanceof Date ? now : new Date(now);
  const today = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysLeft = Math.round((end.getTime() - today.getTime()) / msPerDay);

  const dd = String(end.getDate()).padStart(2, '0');
  const mm = String(end.getMonth() + 1).padStart(2, '0');
  const yyyy = end.getFullYear();
  const formattedDate = `${dd}/${mm}/${yyyy}`;

  if (daysLeft < 0) return { state: 'expired', daysLeft, formattedDate };
  if (daysLeft <= 3) return { state: 'expiring_soon', daysLeft, formattedDate };
  return { state: 'ok', daysLeft, formattedDate };
}
