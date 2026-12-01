// A made-up ledger kept only in the browser, for testing screens that need a
// signed-in user without touching any database: no tenant database URL is set,
// so the app runs from its on-device copy and sends nothing anywhere.
// Used by the guided tour tests (e2e/tour.spec.js).

export const DEMO_EMAIL = 'tour-demo@example.test';

export function installDemoLedger({ welcomed = true } = {}) {
  const email = 'tour-demo@example.test';
  const weeks = [18, 19, 20, 21].map((n, i) => ({
    id: `w${n}`, label: `Week ${n}`,
    date: ['25/10/2026', '01/11/2026', '08/11/2026', '15/11/2026'][i],
  }));
  const rows = [
    ['రాము 1', 12000, [600, 600, 600, 600]],
    ['సీత 2', 18000, [900, 900, 900, 0]],
    ['లక్ష్మి 3', 24000, [1000, 0, 1000, 1000]],
    ['కృష్ణ 4', 30000, [1250, 1250, 1250, 1250]],
  ];
  const customers = [
    { id: 'VIL-1', _rowId: 'VIL-1', isVillageDivider: true, name: 'Kothapalli', villageName: 'Kothapalli' },
    ...rows.map(([name, disbursed, pays], i) => ({
      id: `KTP-00${i + 1}`, _rowId: `row-${i + 1}`, name, villageName: 'Kothapalli',
      disbursed, originalAmount: disbursed / 1.2, phone: `90000100${i + 1}0`, disbursedDate: '25/10/2026',
      payments: Object.fromEntries(weeks.map((w, j) => [w.id, pays[j]]).filter(([, v]) => v)),
    })),
  ];
  const weeklyReconciliation = Object.fromEntries(weeks.map(w => [w.id, { expenses: 400, amountGiven: 0, salaries: 0 }]));
  weeklyReconciliation.w18.prevCash = 48000;
  const session = {
    email, clientName: 'Demo Finance', businessName: 'FinRoute Collect',
    tenantDbUrl: null, tenantAnonKey: null, tenantAuthRequired: false, deviceSessionManaged: false,
    mustChangePassword: false, isSupabaseTenant: true, expiry: null,
    loginTimestamp: Date.now(), expiresAt: Date.now() + 3600_000, rememberMe: true,
  };
  localStorage.setItem('SUNDAY_AUTH_SESSION_V1', JSON.stringify(session));
  localStorage.setItem(`FINROUTE_DATA_${encodeURIComponent(email)}`, JSON.stringify({
    weeks, customers, weeklyReconciliation, archive: [],
  }));
  if (welcomed) {
    localStorage.setItem(`FINROUTE_TOUR_${encodeURIComponent(email)}`, JSON.stringify({ welcomed: true, done: [] }));
  } else {
    localStorage.removeItem(`FINROUTE_TOUR_${encodeURIComponent(email)}`);
  }
}
