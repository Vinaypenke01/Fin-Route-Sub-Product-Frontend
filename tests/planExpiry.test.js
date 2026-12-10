import { describe, it, expect } from 'vitest';
import { calculatePlanEndDate, getPlanExpiryStatus } from '../src/utils/planExpiry.js';

describe('Lender Plan Duration & 3-Day Expiry Helper', () => {
  it('calculates plan end date with month-end clamping', () => {
    // Jan 31 + 1 month -> Feb 28 (non-leap year 2026)
    expect(calculatePlanEndDate(1, new Date(2026, 0, 31))).toBe('2026-02-28');
    // Jan 31 + 1 month -> Feb 29 (leap year 2028)
    expect(calculatePlanEndDate(1, new Date(2028, 0, 31))).toBe('2028-02-29');
    // Dec 10 + 6 months -> Jun 10 next year
    expect(calculatePlanEndDate(6, new Date(2026, 11, 10))).toBe('2027-06-10');
    // Invalid duration returns empty string
    expect(calculatePlanEndDate(0)).toBe('');
    expect(calculatePlanEndDate(-3)).toBe('');
  });

  it('classifies expiry status accurately around the 3-day warning threshold', () => {
    const today = new Date(2026, 11, 10, 14, 30); // Dec 10, 2026

    expect(getPlanExpiryStatus(null, today).state).toBe('none');
    expect(getPlanExpiryStatus('', today).state).toBe('none');

    // 4 days left -> ok (no alert yet)
    expect(getPlanExpiryStatus('2026-12-14', today)).toEqual({
      state: 'ok',
      daysLeft: 4,
      formattedDate: '14/12/2026',
    });

    // 3 days left -> expiring_soon (alert starts!)
    expect(getPlanExpiryStatus('2026-12-13', today)).toEqual({
      state: 'expiring_soon',
      daysLeft: 3,
      formattedDate: '13/12/2026',
    });

    // 1 day left -> expiring_soon
    expect(getPlanExpiryStatus('2026-12-11', today)).toEqual({
      state: 'expiring_soon',
      daysLeft: 1,
      formattedDate: '11/12/2026',
    });

    // 0 days left (ends today) -> expiring_soon
    expect(getPlanExpiryStatus('2026-12-10', today)).toEqual({
      state: 'expiring_soon',
      daysLeft: 0,
      formattedDate: '10/12/2026',
    });

    // Past end date -> expired
    expect(getPlanExpiryStatus('2026-12-09', today)).toEqual({
      state: 'expired',
      daysLeft: -1,
      formattedDate: '09/12/2026',
    });
  });
});
