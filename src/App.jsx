import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import KpiDeck from './components/KpiDeck';
import Toolbar from './components/Toolbar';
import ToastContainer from './components/Toast';
import LoadingScreen, { TableSkeleton } from './components/LoadingScreen';
import ErrorBoundary from './components/ErrorBoundary';
import WindowSlot from './components/WindowSlot';
import { lazyWithRetry } from './utils/lazyWithRetry';
import { getCustomerTotalPaid, getCustomerBalance, getCustomerStatus, parseDate, recalculateWeeksFromWeekOne } from './utils/formatters';
import { customerAdjustmentTotal, attachAdjustmentTotals, getOpenWeeks, isWeekClosed, getPeriodDue } from './utils/periods';
import { normalizeCustomers, getCustomerVillageName } from './utils/customerNormalization';
import { useTrackerSync } from './hooks/useTrackerSync';
import { exportTrackerToCSV } from './utils/exportCSV';
import { getSavedLanguage, setSavedLanguage } from './utils/translations';
import { getTenantClient, saveTenantLenderProfile } from './services/tenantDatabaseService';
import { useOutbox } from './hooks/useOutbox';
import SyncStatusBar from './components/SyncStatusBar';
import PlanExpiryBanner from './components/PlanExpiryBanner';
import { getTourProgress } from './components/tour/tourProgress';
import { trackEvent } from './services/siteAnalytics';
import { reportError } from './services/errorReporter';
import { getDeviceSessionId } from './services/deviceSession';
import { usePwa } from './hooks/usePwa';
import PwaUpdateBar from './components/PwaUpdateBar';

// Lazy-loaded components for optimal initial bundle and performance
const LoginScreen = lazyWithRetry(() => import('./components/LoginScreen'));
const ArchiveTable = lazyWithRetry(() => import('./components/ArchiveTable'));
// Only needed after sign-in: kept out of the first download for the landing page
const TrackerTable = lazyWithRetry(() => import('./components/TrackerTable'));
const AppModals = lazyWithRetry(() => import('./components/AppModals'));
const LandingPage = lazyWithRetry(() => import('./components/LandingPage'));
const SuperAdminPanel = lazyWithRetry(() => import('./components/SuperAdminPanel'));
const ChangeHistoryModal = lazyWithRetry(() => import('./components/ChangeHistoryModal'));
const ClosePeriodModal = lazyWithRetry(() => import('./components/ClosePeriodModal'));
const PeriodsModal = lazyWithRetry(() => import('./components/PeriodsModal'));
const ChangePasswordModal = lazyWithRetry(() => import('./components/ChangePasswordModal'));
const LenderProfileModal = lazyWithRetry(() => import('./components/LenderProfileModal'));
const LegalScreen = lazyWithRetry(() => import('./components/LegalScreen'));
const GuidedTour = lazyWithRetry(() => import('./components/tour/GuidedTour'));
const QuickCollectView = lazyWithRetry(() => import('./components/QuickCollectView'));
const CustomerQuickSheet = lazyWithRetry(() => import('./components/CustomerQuickSheet'));

import {
  SESSION_AUTH_KEY,
  LEGACY_SHEET_URL_KEY,
  getTenantStorageKey,
  getValidStoredSession
} from './services/sessionService';
import { useLedgerCalculations } from './hooks/useLedgerCalculations';

const EMPTY_PERIOD_STATE = { periods: [], adjustments: [], supported: false, settings: { months: 4, kept: 3 } };

export default function App() {

  // Initial Session Hydration State (Prevents flash of login screen on reload)
  const [isHydratingSession, setIsHydratingSession] = useState(true);

  // PDF Export Generation State
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Authentication State with expiration validation
  const [auth, setAuth] = useState(() => getValidStoredSession());

  // Selected Localization Language ('en' | 'te') with localStorage persistence
  const [language, setLanguage] = useState(() => getSavedLanguage());
  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    setSavedLanguage(newLang);
  };

  // Application View Mode: 'app' (authenticated ledger) | 'landing' (showcase) | 'login' (portal sign in) | 'admin' (super admin panel)
  const [viewMode, setViewMode] = useState(() => {
    const hash = window.location.hash;
    if (hash === '#admin') return 'admin';
    if (hash === '#login') return 'login';
    if (hash === '#privacy') return 'privacy';
    if (hash === '#terms') return 'terms';
    const session = getValidStoredSession();
    if (session) return 'app';
    return 'landing';
  });

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash === '#admin') setViewMode('admin');
      else if (hash === '#login') setViewMode('login');
      else if (hash === '#privacy') setViewMode('privacy');
      else if (hash === '#terms') setViewMode('terms');
      else if (hash === '#landing') setViewMode('landing');
      else if (auth) setViewMode('app');
      else setViewMode('landing');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [auth]);

  // Dynamic Tenant Supabase Client (Acquires connection to tenant's dedicated DB)
  const tenantClient = useMemo(() => {
    const dbUrl = auth?.tenantDbUrl;
    const anonKey = auth?.tenantAnonKey;
    if (!dbUrl || !anonKey) return null;
    return getTenantClient(dbUrl, anonKey, { remember: Boolean(auth?.rememberMe) });
  }, [auth?.tenantDbUrl, auth?.tenantAnonKey, auth?.rememberMe]);

  // Toasts Notification System (Declared early for lifecycle use)
  const [toasts, setToasts] = useState([]);
  const addToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  };

  // Unexpected errors outside React rendering (e.g. a failed promise nobody
  // handled): tell the user calmly instead of failing silently.
  useEffect(() => {
    let lastShown = 0;
    const notify = (reason) => {
      console.error('Unhandled error:', reason);
      reportError('error', reason);
      if (Date.now() - lastShown < 5000) return; // avoid a burst of identical toasts
      lastShown = Date.now();
      setToasts(prev => [...prev.slice(-3), {
        id: Date.now() + Math.random(),
        message: 'Something didn’t work. Your saved data is safe; please try that again.',
        type: 'error'
      }]);
    };
    const onRejection = (e) => notify(e.reason);
    const onError = (e) => notify(e.error || e.message);
    window.addEventListener('unhandledrejection', onRejection);
    window.addEventListener('error', onError);
    return () => {
      window.removeEventListener('unhandledrejection', onRejection);
      window.removeEventListener('error', onError);
    };
  }, []);

  // Reliable saving: every change is stored on this device first, then sent
  // to the tenant database (retried automatically until it is confirmed).
  const outbox = useOutbox({
    tenantClient,
    email: auth?.email || null,
    onPermanentFailure: (entry, message) => {
      reportError('save_failed', { message: `${entry.type}: ${message}` });
      addToast(`Couldn't save ${entry.label || 'a change'}: ${message}`, 'error');
    }
  });
  const queueChange = (type, payload, opts) => outbox.enqueue(type, payload, opts);

  // Dynamic tenant-scoped data initialization
  const initialSession = getValidStoredSession();
  const initialTenantKey = getTenantStorageKey(initialSession?.email);

  // Application Data State (Tenant-isolated)
  const [weeks, setWeeks] = useState(() => {
    try {
      const saved = localStorage.getItem(initialTenantKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.weeks) && parsed.weeks.length > 0) return parsed.weeks;
      }
    } catch { }
    return [];
  });

  const [customers, setCustomers] = useState(() => {
    try {
      const saved = localStorage.getItem(initialTenantKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.customers)) return normalizeCustomers(parsed.customers);
      }
    } catch { }
    return [];
  });

  const [weeklyReconciliation, setWeeklyReconciliation] = useState(() => {
    try {
      const saved = localStorage.getItem(initialTenantKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.weeklyReconciliation) return parsed.weeklyReconciliation;
      }
    } catch { }
    return {};
  });

  const [archive, setArchive] = useState(() => {
    try {
      const saved = localStorage.getItem(initialTenantKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.archive)) return parsed.archive;
      }
    } catch { }
    return [];
  });

  // Ledger periods (tenant update 006): closed periods, adjustments, settings
  const [periodState, setPeriodState] = useState(() => {
    try {
      const saved = localStorage.getItem(initialTenantKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.periodState?.periods) return parsed.periodState;
      }
    } catch { }
    return EMPTY_PERIOD_STATE;
  });

  // Handle Logout (Multi-tenant clean state purge)
  const isLoggingOutRef = useRef(false);
  const handleLogout = () => {
    // End the operator's tenant DB session (clears its stored tokens locally)
    isLoggingOutRef.current = true;
    tenantClient?.auth.signOut({ scope: 'local' }).catch(() => {});
    // Free the "one active device" slot so this account can sign in elsewhere
    if (auth?.email) {
      const email = auth.email;
      import('./services/masterAuthService')
        .then(m => m.tenantSessionPing('logout', email, getDeviceSessionId()))
        .catch(() => {});
    }
    sessionStorage.removeItem(SESSION_AUTH_KEY);
    localStorage.removeItem(SESSION_AUTH_KEY);
    localStorage.removeItem(LEGACY_SHEET_URL_KEY);
    setAuth(null);
    setViewMode('landing');
    window.location.hash = '';
    setWeeks([]);
    setCustomers([]);
    setWeeklyReconciliation({});
    setArchive([]);
    setPeriodState(EMPTY_PERIOD_STATE);
    addToast('Logged out successfully.', 'info');
  };

  useEffect(() => {
    // Graceful brief hydration check
    const timer = setTimeout(() => setIsHydratingSession(false), 200);
    return () => clearTimeout(timer);
  }, []);

  // Periodic Session Expiration Monitor (Runs every 30 seconds)
  useEffect(() => {
    if (!auth) return;
    const interval = setInterval(() => {
      if (auth.expiresAt && Date.now() > auth.expiresAt) {
        handleLogout();
        addToast('Your session has expired for security. Please sign in again.', 'warning');
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [auth]);

  // UI Navigation & Search State
  const [activeTab, setActiveTab] = useState('tracker');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [villageFilter, setVillageFilter] = useState('all');
  const [trackerViewMode, setTrackerViewMode] = useState('table');
  const [quickSheetCustomer, setQuickSheetCustomer] = useState(null);

  // Cloud Status & Indicator
  const [cloudStatus, setCloudStatus] = useState({
    connected: false,
    isSyncing: false,
    text: 'Local Mode',
    error: null
  });

  // Modals state
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isAddVillageOpen, setIsAddVillageOpen] = useState(false);
  const [isAddWeekOpen, setIsAddWeekOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isClosePeriodOpen, setIsClosePeriodOpen] = useState(false);
  const [isPeriodsOpen, setIsPeriodsOpen] = useState(false);
  const [periodSnoozeUntil, setPeriodSnoozeUntil] = useState(0);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const [isLenderProfileOpen, setIsLenderProfileOpen] = useState(false);
  const [lenderProfileOverrides, setLenderProfileOverrides] = useState(() => {
    try {
      const raw = localStorage.getItem('FINROUTE_LENDER_PROFILE');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [renewTargetCustomer, setRenewTargetCustomer] = useState(null);
  const [villageContext, setVillageContext] = useState(null);
  const [deleteTargetCustomer, setDeleteTargetCustomer] = useState(null);
  const [isDeleteCustomerOpen, setIsDeleteCustomerOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', type: 'warning', onConfirm: null });

  // Guided tour (look-only): null, or { mode: 'welcome' | 'menu' | 'run' }
  const [tourUi, setTourUi] = useState(null);
  const activeTabRef = useRef(activeTab);
  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);
  // While online and idle after signing in, fetch the code of the windows
  // (History, Periods, guide...) so they also open later without signal.
  useEffect(() => {
    if (!auth?.email) return undefined;
    if (typeof navigator !== 'undefined' && (navigator.onLine === false || navigator.connection?.saveData)) return undefined;
    const run = () => [ArchiveTable, ChangeHistoryModal, PeriodsModal, ClosePeriodModal, ChangePasswordModal, GuidedTour, QuickCollectView, CustomerQuickSheet].forEach(c => c.preload?.());
    const idle = typeof window.requestIdleCallback === 'function'
      ? window.requestIdleCallback(run, { timeout: 8000 })
      : window.setTimeout(run, 4000);
    return () => (typeof window.cancelIdleCallback === 'function' ? window.cancelIdleCallback(idle) : window.clearTimeout(idle));
  }, [auth?.email]);

  // Offer the tour once per user on this device, a moment after signing in.
  useEffect(() => {
    if (!auth?.email || getTourProgress(auth.email).welcomed) return undefined;
    const id = setTimeout(() => setTourUi(prev => prev || { mode: 'welcome' }), 2500);
    return () => clearTimeout(id);
  }, [auth?.email]);

  // Background Sync, Persistence, Auto-pull, and Unload Protection via custom hook
  const { reloadLedger } = useTrackerSync({
    auth,
    tenantClient,
    weeks,
    setWeeks,
    customers,
    setCustomers,
    weeklyReconciliation,
    setWeeklyReconciliation,
    archive,
    setArchive,
    periodState,
    setPeriodState,
    setCloudStatus,
    addToast,
    handleLogout,
    getTenantStorageKey,
    flushOutbox: outbox.flush,
    getPendingCount: outbox.getPendingCount
  });

  // Logout requested by the user: warn if changes haven't reached the server yet
  const handleUserLogout = () => {
    const waiting = outbox.getPendingCount();
    if (waiting === 0) {
      handleLogout();
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: 'Changes not saved to the server yet',
      message: `${waiting} change(s) haven't reached the server yet. They stay on this device and are sent the next time you sign in here while online.\n\nLog out anyway?`,
      type: 'warning',
      onConfirm: () => {
        setConfirmDialog({ isOpen: false });
        handleLogout();
      }
    });
  };

  const pwa = usePwa();

  // Header status reflects unsent changes first, then the database connection
  const headerCloudStatus = outbox.failedCount > 0
    ? { ...cloudStatus, connected: false, isSyncing: false, text: `${outbox.failedCount} change(s) need attention` }
    : outbox.authBlocked
      ? { ...cloudStatus, connected: false, isSyncing: false, text: 'Sign in again to send changes' }
      : outbox.pendingCount > 0
        ? (outbox.isSending
          ? { ...cloudStatus, isSyncing: true, text: `Saving ${outbox.pendingCount}…` }
          : { ...cloudStatus, connected: false, isSyncing: false, text: `${outbox.pendingCount} change(s) waiting for internet` })
        : (cloudStatus.text === 'Supabase DB (Private)'
          ? { ...cloudStatus, text: 'All changes saved ✓' }
          : cloudStatus);

  // Tenant sign-in guard: when the tenant DB requires a signed-in operator,
  // a missing or ended session means sign in again (never fall back to the
  // public key, which the locked-down database rejects).
  useEffect(() => {
    if (!auth?.isSupabaseTenant || !auth?.tenantAuthRequired || !tenantClient) return;
    let cancelled = false;
    isLoggingOutRef.current = false;
    tenantClient.auth.getSession().then(({ data, error }) => {
      if (cancelled || isLoggingOutRef.current) return;
      // Offline PWA launch: never force logout when the device has no network
      if (typeof navigator !== 'undefined' && navigator.onLine === false && (error || !data?.session)) {
        return;
      }
      if (!data?.session) {
        handleLogout();
        addToast('Please sign in again to open your private ledger.', 'warning');
      }
    });
    const { data: sub } = tenantClient.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && !cancelled && !isLoggingOutRef.current) {
        handleLogout();
        addToast('Your secure session ended. Please sign in again.', 'warning');
      }
    });
    return () => {
      cancelled = true;
      sub?.subscription?.unsubscribe();
    };
  }, [auth?.isSupabaseTenant, auth?.tenantAuthRequired, tenantClient]);

  // One active device per tenant: tell the server this device is still in use
  // (every minute and when the tab becomes visible). If the server says the
  // session was ended (admin, suspension, or taken over after this device went
  // quiet), sign out here.
  useEffect(() => {
    if (!auth?.isSupabaseTenant || !auth?.email || !auth?.deviceSessionManaged) return;
    let cancelled = false;
    const email = auth.email;
    const beat = async () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      try {
        const m = await import('./services/masterAuthService');
        const res = await m.tenantSessionPing('heartbeat', email, getDeviceSessionId());
        if (cancelled || res.active !== false) return; // null = offline: keep working
        handleLogout();
        addToast(res.reason === 'suspended'
          ? 'Your account has been suspended. Please contact your administrator.'
          : 'You were signed out because this account was opened on another device or the session was ended by your administrator.', 'warning');
      } catch { /* offline or server unreachable: try again next minute */ }
    };
    beat();
    const interval = setInterval(beat, 60000);
    const onVisible = () => { if (document.visibilityState === 'visible') beat(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [auth?.isSupabaseTenant, auth?.email, auth?.deviceSessionManaged]); // eslint-disable-line react-hooks/exhaustive-deps

  // Real-time Tenant DB Connection Health Monitor (Every 30 seconds)
  useEffect(() => {
    if (!auth?.isSupabaseTenant || !tenantClient) return;
    const interval = setInterval(async () => {
      try {
        const { error } = await tenantClient.from('customers').select('id').limit(1);
        if (!error) {
          setCloudStatus(prev => ({ ...prev, connected: true, error: null }));
        } else {
          setCloudStatus(prev => ({ ...prev, connected: false, error: error.message }));
        }
      } catch (e) {
        setCloudStatus(prev => ({ ...prev, connected: false, error: e.message }));
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [auth?.isSupabaseTenant, tenantClient]);


  // Handle Login with Session Expiration & Tenant Isolation
  const handleLoginSuccess = async ({
    email,
    clientName,
    businessName,
    tenantDbUrl,
    tenantAnonKey,
    tenantSession,
    tenantAuthRequired,
    deviceSessionManaged,
    mustChangePassword,
    expiry,
    planDurationMonths,
    planEndDate,
    rememberMe
  }) => {
    const sessionDuration = rememberMe ? (7 * 24 * 60 * 60 * 1000) : (24 * 60 * 60 * 1000);

    // Install the tenant DB session BEFORE the ledger loads, so every query
    // runs as the signed-in operator.
    if (tenantDbUrl && tenantAnonKey) {
      const client = getTenantClient(tenantDbUrl, tenantAnonKey, { remember: !!rememberMe });
      if (tenantSession?.access_token && tenantSession?.refresh_token) {
        const { error } = await client.auth.setSession({
          access_token: tenantSession.access_token,
          refresh_token: tenantSession.refresh_token,
        });
        if (error && tenantAuthRequired) {
          addToast(`Could not open your private database session: ${error.message}`, 'error');
          return;
        }
      } else {
        // Legacy public-key mode: drop any stale session left by another operator
        await client.auth.signOut({ scope: 'local' }).catch(() => {});
      }
      import('./services/masterAuthService')
        .then(m => m.recordTenantLoginAudit(client, { email, clientName, businessName }))
        .catch(() => {});
    }

    // No password is ever stored: the tenant DB session is kept by supabase-js.
    const sessionObj = {
      email,
      clientName: clientName || 'Valued Partner',
      businessName: businessName || 'FinRoute Collect',
      tenantDbUrl: tenantDbUrl || null,
      tenantAnonKey: tenantAnonKey || null,
      tenantAuthRequired: Boolean(tenantAuthRequired),
      deviceSessionManaged: Boolean(deviceSessionManaged),
      mustChangePassword: Boolean(mustChangePassword),
      isSupabaseTenant: true,
      expiry: expiry || null,
      planDurationMonths: planDurationMonths ?? null,
      planEndDate: planEndDate ?? null,
      loginTimestamp: Date.now(),
      expiresAt: Date.now() + sessionDuration,
      rememberMe: !!rememberMe
    };

    if (rememberMe) {
      localStorage.setItem(SESSION_AUTH_KEY, JSON.stringify(sessionObj));
      sessionStorage.removeItem(SESSION_AUTH_KEY);
    } else {
      sessionStorage.setItem(SESSION_AUTH_KEY, JSON.stringify(sessionObj));
      localStorage.removeItem(SESSION_AUTH_KEY);
    }
    setAuth(sessionObj);
    trackEvent('signin_ok', 'app');
    setViewMode('app');
    window.location.hash = '#tracker';

    // Hydrate immediately from tenant's scoped local cache if exists
    try {
      const cached = localStorage.getItem(getTenantStorageKey(email));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed.customers)) setCustomers(normalizeCustomers(parsed.customers));
        if (Array.isArray(parsed.weeks) && parsed.weeks.length > 0) setWeeks(parsed.weeks);
        if (parsed.weeklyReconciliation) setWeeklyReconciliation(parsed.weeklyReconciliation);
        if (Array.isArray(parsed.archive)) setArchive(parsed.archive);
        setPeriodState(parsed.periodState?.periods ? parsed.periodState : EMPTY_PERIOD_STATE);
      } else {
        setCustomers([]);
        setWeeks([]);
        setWeeklyReconciliation({});
        setArchive([]);
        setPeriodState(EMPTY_PERIOD_STATE);
      }
    } catch { /* ignore corrupt cache */ }

    addToast(`Welcome back, ${clientName || email}!`, 'success');
  };


  const villages = useMemo(
    () => (customers || [])
      .filter(c => c.isVillageDivider)
      .map(c => ({ rowId: c._rowId || c.id, name: c.villageName || c.name || 'Village' })),
    [customers]
  );

  // Reset village filter if that village divider was removed
  useEffect(() => {
    if (villageFilter !== 'all' && !villages.some(v => v.rowId === villageFilter)) {
      setVillageFilter('all');
    }
  }, [villageFilter, villages]);

  // Financial Calculations & Filtered Customer List
  const {
    totalCapitalDisbursed,
    totalDisbursed,
    totalCollected,
    totalBalance,
    activeCount,
    paidOffCount,
    reconciliationComputed,
    filteredCustomers
  } = useLedgerCalculations({
    customers,
    weeks,
    weeklyReconciliation,
    archive,
    adjustments: periodState.adjustments,
    searchQuery,
    statusFilter,
    villageFilter
  });

  // Ledger periods: the screen shows only the open period. Cash rolls over
  // ALL weeks (computed above); the totals shown are for the open period.
  const hasClosedPeriods = periodState.periods.length > 0;
  const visibleWeeks = useMemo(
    () => (hasClosedPeriods ? getOpenWeeks(weeks, periodState.periods) : weeks),
    [hasClosedPeriods, weeks, periodState.periods]
  );
  const visibleReconciliation = useMemo(() => {
    if (!hasClosedPeriods) return reconciliationComputed;
    const ids = new Set(visibleWeeks.map(w => w.id));
    const shown = reconciliationComputed.computedWeeks.filter(w => ids.has(w.weekId));
    const sum = key => shown.reduce((t, w) => t + (Number(w[key]) || 0), 0);
    return {
      ...reconciliationComputed,
      computedWeeks: shown,
      grandTotalCollections: sum('collections'),
      grandTotalExpenses: sum('expenses'),
      grandTotalGiven: sum('amountGiven'),
      grandTotalSalaries: sum('salaries'),
    };
  }, [hasClosedPeriods, reconciliationComputed, visibleWeeks]);
  // Loans fully paid before the open period are hidden (still in reports/archive)
  const visibleCustomers = useMemo(() => {
    if (!hasClosedPeriods) return filteredCustomers;
    return filteredCustomers.filter(c => {
      if (c.isVillageDivider) return true;
      if (getCustomerBalance(c) > 0) return true;
      return visibleWeeks.some(w => (Number(c.payments?.[w.id]) || 0) !== 0 || c.renewedAtWeek === w.id);
    });
  }, [hasClosedPeriods, filteredCustomers, visibleWeeks]);

  // Corrections for closed weeks (booked in an open week)
  const applyAdjustments = (nextAdjustments) => {
    setPeriodState(prev => ({ ...prev, adjustments: nextAdjustments }));
    setCustomers(prev => attachAdjustmentTotals(prev, nextAdjustments, weeks));
  };
  const handleAddAdjustment = (adj) => {
    applyAdjustments([...periodState.adjustments, adj]);
    queueChange('addAdjustment', { adjustment: adj }, { label: `correction of ${adj.amount}` });
    addToast('Correction added. It counts in the current week.', 'success');
  };
  const handleDeleteAdjustment = (id) => {
    const adj = periodState.adjustments.find(a => a.id === id);
    if (!adj) return;
    applyAdjustments(periodState.adjustments.filter(a => a.id !== id));
    queueChange('deleteAdjustment', { id }, { label: 'remove correction' });
    addToast('Correction removed.', 'info');
  };

  // Close-period reminder (snoozed until next Sunday, per account on this device)
  const periodDue = useMemo(
    () => getPeriodDue(weeks, periodState.periods, { months: periodState.settings?.months || 4 }),
    [weeks, periodState.periods, periodState.settings?.months]
  );
  const periodSnoozeKey = auth?.email ? `FINROUTE_PERIOD_SNOOZE_${auth.email.toLowerCase()}` : null;
  useEffect(() => {
    try { setPeriodSnoozeUntil(periodSnoozeKey ? Number(localStorage.getItem(periodSnoozeKey)) || 0 : 0); } catch { setPeriodSnoozeUntil(0); }
  }, [periodSnoozeKey]);
  const snoozePeriodReminder = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + (7 - d.getDay() || 7)); // next Sunday
    setPeriodSnoozeUntil(d.getTime());
    try { if (periodSnoozeKey) localStorage.setItem(periodSnoozeKey, String(d.getTime())); } catch { /* private mode */ }
  };

  // Customer Field Update & Autosave by _rowId (Prevents any customer overwriting)
  const handleUpdateCustomerField = (rowId, field, value) => {
    const prevCust = customers.find(c => c._rowId === rowId || c.id === rowId);
    if (!prevCust) {
      console.warn('Customer not found for rowId:', rowId);
      return;
    }

    const custIdToFind = prevCust.id;

    const updatedCustomer = {
      ...prevCust,
      [field]: value,
      ...(prevCust.isVillageDivider && (field === 'name' || field === 'villageName') ? { villageName: value, name: value } : {})
    };

    setCustomers(prev => prev.map(c => (c._rowId === rowId || c.id === rowId) ? updatedCustomer : c));

    const fieldLabels = {
      disbursedDate: 'Issue Date',
      name: prevCust.isVillageDivider ? 'Village Name' : 'Customer Name',
      villageName: 'Village Name',
      disbursed: 'Payable Amount',
      originalAmount: 'Original Amount',
      id: 'Customer ID',
      phone: 'Phone Number'
    };
    const label = fieldLabels[field] || field;

    queueChange('customerField', {
      customerId: custIdToFind,
      field,
      value,
      isVillageDivider: Boolean(prevCust.isVillageDivider)
    }, {
      // Repeated edits of the same cell are merged (not for ID changes)
      key: field === 'id' ? null : `field:${custIdToFind}:${field}`,
      label: `${label} for "${prevCust.name || custIdToFind}"`
    });
  };

  // Payment Update & Autosave by _rowId (Prevents any customer overwriting)
  const handleUpdatePayment = (rowId, weekId, amount) => {
    const prevCust = customers.find(c => c._rowId === rowId || c.id === rowId);
    if (!prevCust) return;

    const custId = prevCust.id;
    const weekObj = weeks.find(w => w.id === weekId);
    const weekLabel = weekObj?.label || weekId;

    const updatedCustomer = {
      ...prevCust,
      payments: {
        ...(prevCust.payments || {}),
        [weekId]: amount
      }
    };

    setCustomers(prev => prev.map(c => (c._rowId === rowId || c.id === rowId) ? updatedCustomer : c));

    queueChange('payment', { customerId: custId, weekId, amount }, {
      key: `payment:${custId}:${weekId}`,
      label: `payment ₹${amount} (${weekLabel}) for "${prevCust.name || custId}"`
    });
  };

  // Reconciliation Update & Autosave (Includes Salaries deduction)
  const handleUpdateRecon = (weekId, prevCash, expenses, amountGiven, salaries) => {
    const updated = {
      ...weeklyReconciliation,
      [weekId]: {
        prevCash: prevCash !== undefined ? prevCash : (weeklyReconciliation[weekId]?.prevCash ?? null),
        expenses: expenses !== undefined ? expenses : (weeklyReconciliation[weekId]?.expenses ?? 0),
        amountGiven: amountGiven !== undefined ? amountGiven : (weeklyReconciliation[weekId]?.amountGiven ?? 0),
        salaries: salaries !== undefined ? salaries : (weeklyReconciliation[weekId]?.salaries ?? 0)
      }
    };
    setWeeklyReconciliation(updated);

    const weekObj = weeks.find(w => w.id === weekId);
    const weekLabel = weekObj?.label || weekId;

    const r = updated[weekId];
    queueChange('recon', {
      weekId,
      values: { prevCash: r.prevCash, expenses: r.expenses, amountGiven: r.amountGiven, salaries: r.salaries, notes: r.notes }
    }, { key: `recon:${weekId}`, label: `cash settlement for ${weekLabel}` });
  };

  // Delete Customer by _rowId (with Reason & Automatic Archive Preservation)
  const handleDeleteCustomer = (rowId, custName) => {
    const targetCust = customers.find(c => c._rowId === rowId);
    if (!targetCust) return;

    if (targetCust.isVillageDivider) {
      // Village Divider: Simple confirm dialog
      setConfirmDialog({
        isOpen: true,
        title: 'Delete Village Divider',
        message: `Are you sure you want to delete the divider "${custName}"?`,
        type: 'danger',
        onConfirm: () => {
          setCustomers(prev => prev.filter(c => c._rowId !== rowId));
          setConfirmDialog({ isOpen: false });
          queueChange('deleteCustomer', { customerId: targetCust.id }, { label: `delete village "${custName}"` });
          addToast(`Deleted village divider "${custName}".`, 'info');
        }
      });
      return;
    }

    // Customer: Open dedicated Reason & Archive Deletion Modal
    setDeleteTargetCustomer(targetCust);
    setIsDeleteCustomerOpen(true);
  };

  // Confirm Customer Deletion with Reason (Saves to Loan Archive & Removes from Active Tracker)
  const handleConfirmDeleteCustomer = (rowId, reason) => {
    const targetCust = customers.find(c => c._rowId === rowId);
    if (!targetCust) return;

    const vName = getCustomerVillageName(customers, rowId);
    const today = new Date().toLocaleDateString('en-GB');
    const totalPaid = getCustomerTotalPaid(targetCust);
    const balance = getCustomerBalance(targetCust);

    const archiveRecord = {
      id: `ARC-DEL-${Date.now()}-${targetCust.id}`,
      originalId: targetCust.id,
      name: targetCust.name,
      villageName: vName,
      villageId: targetCust.villageId || targetCust.village_id || null,
      disbursed: targetCust.disbursed,
      originalAmount: targetCust.originalAmount || targetCust.disbursed,
      totalRepaid: totalPaid,
      finalBalance: balance,
      status: 'Deleted',
      reason: reason || 'Customer deleted by user',
      dateArchived: today,
      payments: { ...(targetCust.payments || {}) }
    };

    // 1. Add to local archive immediately
    setArchive(prev => [archiveRecord, ...prev]);

    // 2. Remove from active tracker
    setCustomers(prev => prev.filter(c => c._rowId !== rowId));
    setIsDeleteCustomerOpen(false);
    setDeleteTargetCustomer(null);

    addToast(`Deleted "${targetCust.name}" and saved to Loan History Archive!`, 'info');

    // 3. Save the archive entry and deletion (sent when online)
    queueChange('deleteCustomer', { customerId: targetCust.id, archiveRecord }, { label: `delete "${targetCust.name}"` });
  };

  // Permanently Delete Record from Loan History Archive
  const handleDeleteArchived = (archiveId, name) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Permanently Delete Archive Record',
      message: `Are you sure you want to permanently delete the archive record for "${name}"?\nThis cannot be undone.`,
      type: 'danger',
      onConfirm: () => {
        setArchive(prev => prev.filter(a => a.id !== archiveId && a.originalId !== archiveId));
        setConfirmDialog({ isOpen: false });
        addToast(`Permanently deleted archive record for "${name}".`, 'info');

        queueChange('deleteArchived', { archiveId }, { label: `delete archive record "${name}"` });
      }
    });
  };

  // Add Customer or Divider (Supports inserting directly under a village with Cloud Sync)
  const handleAddCustomer = (newCust, insertUnderVillageRowId = null) => {
    const custWithUid = {
      ...newCust,
      startWeekId: newCust.startWeekId || weeks[0]?.id || 'week_1',
      _rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    };

    if (newCust.insertAtBeginning) {
      setCustomers(prev => [custWithUid, ...prev]);
    } else if (insertUnderVillageRowId) {
      setCustomers(prev => {
        const vIdx = prev.findIndex(item => item._rowId === insertUnderVillageRowId);
        if (vIdx === -1) return [...prev, custWithUid];
        let insertIdx = vIdx + 1;
        while (insertIdx < prev.length && !prev[insertIdx].isVillageDivider) {
          insertIdx++;
        }
        const next = [...prev];
        next.splice(insertIdx, 0, custWithUid);
        return next;
      });
    } else {
      setCustomers(prev => [...prev, custWithUid]);
    }
    setVillageContext(null);

    // Save the new record (sent when online)
    {
      const resolvedVName = newCust.villageName || getCustomerVillageName(customers, insertUnderVillageRowId || custWithUid._rowId) || '';
      const matchingDivider = customers.find(c => c.isVillageDivider && (c._rowId === insertUnderVillageRowId || c.villageName === resolvedVName || c.name === resolvedVName));
      const resolvedVId = newCust.villageId || matchingDivider?.villageId || matchingDivider?.id || null;

      queueChange('addCustomer', { customer: {
        id: newCust.id,
        name: newCust.name,
        phone: newCust.phone,
        disbursed: newCust.disbursed,
        originalAmount: newCust.originalAmount,
        disbursedDate: newCust.disbursedDate,
        startWeekId: custWithUid.startWeekId,
        isVillageDivider: newCust.isVillageDivider,
        villageName: resolvedVName,
        villageId: resolvedVId,
        rowOrder: customers.length + 1
      } }, { label: `add "${newCust.name}"` });

      if (insertUnderVillageRowId || newCust.insertAtBeginning) {
        setTimeout(() => {
          setCustomers(curr => {
            queueChange('rowOrder', { orderedIds: curr.map(c => c.id || c.name) }, { key: 'row-order', label: 'route order' });
            return curr;
          });
        }, 0);
      }
    }
  };

  // Move Customer Directly to Another Village Section in 1 Click
  const handleMoveCustomerToVillage = (rowId, targetVillageRowId) => {
    const targetCust = customers.find(c => c._rowId === rowId);
    if (!targetCust || targetCust.isVillageDivider) return;

    const targetDivider = targetVillageRowId === '__top__'
      ? null
      : customers.find(c => c.isVillageDivider && (c._rowId === targetVillageRowId || c.id === targetVillageRowId));

    const newVillageName = targetDivider ? (targetDivider.villageName || targetDivider.name || '') : '';
    const updatedCust = {
      ...targetCust,
      villageName: newVillageName,
      villageId: targetDivider ? (targetDivider.villageId || targetDivider.id || null) : null
    };

    setCustomers(prev => {
      const without = prev.filter(c => c._rowId !== rowId);
      let next;
      if (!targetDivider) {
        next = [updatedCust, ...without];
      } else {
        const vIdx = without.findIndex(c => c._rowId === targetDivider._rowId || c.id === targetDivider.id);
        if (vIdx === -1) {
          next = [...without, updatedCust];
        } else {
          let insertIdx = vIdx + 1;
          while (insertIdx < without.length && !without[insertIdx].isVillageDivider) {
            insertIdx++;
          }
          next = [...without];
          next.splice(insertIdx, 0, updatedCust);
        }
      }
      queueChange('customerField', {
        customerId: targetCust.id,
        field: 'villageName',
        value: newVillageName,
        isVillageDivider: false
      }, { key: `field:${targetCust.id}:villageName`, label: `Village for "${targetCust.name}"` });
      queueChange('rowOrder', { orderedIds: next.map(c => c.id || c.name) }, { key: 'row-order', label: 'route order' });
      return next;
    });

    addToast(
      newVillageName
        ? `Moved "${targetCust.name}" under ${newVillageName}.`
        : `Moved "${targetCust.name}" to top of list.`,
      'success'
    );
  };

  // Move Row (reorder customer / village with Cloud Sync)
  const handleMoveRow = (rowId, direction) => {
    setCustomers(prev => {
      const idx = prev.findIndex(item => item._rowId === rowId);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;

      // Save the new route order (repeated moves are merged into one save)
      queueChange('rowOrder', { orderedIds: next.map(c => c.id || c.name) }, { key: 'row-order', label: 'route order' });

      return next;
    });
  };

  // Open Add Customer Under Village
  const handleOpenAddCustomerUnderVillage = (villageRowId, villageName) => {
    setVillageContext({ rowId: villageRowId, name: villageName });
    setIsAddCustomerOpen(true);
  };

  // Open Single Customer Renew Modal
  const handleOpenRenewCustomer = (cust) => {
    setRenewTargetCustomer(cust);
    setIsRenewModalOpen(true);
  };

  // Renew Customer: Archives current loan cycle and starts new one with Cloud Sync
  const handleRenewCustomer = (rowId, newAmount, newDate, renewWeekId) => {
    const cust = customers.find(c => c._rowId === rowId);
    if (!cust) return;

    const today = new Date().toLocaleDateString('en-GB');
    const targetWeekId = renewWeekId || weeks[weeks.length - 1]?.id || 'week_1';

    const archiveRecord = {
      id: `ARC-${Date.now()}-${cust.id}`,
      originalId: cust.id,
      name: cust.name,
      phone: cust.phone || '',
      villageName: cust.villageName || getCustomerVillageName(customers, cust._rowId || cust.id) || '',
      villageId: cust.villageId || cust.village_id || null,
      disbursed: cust.disbursed,
      originalAmount: cust.originalAmount || cust.disbursed,
      totalRepaid: getCustomerTotalPaid(cust),
      finalBalance: getCustomerBalance(cust),
      status: getCustomerStatus(cust),
      disbursedDate: cust.disbursedDate || '',
      dateArchived: today,
      reason: 'Loan Renewed',
      payments: { ...(cust.payments || {}) }
    };

    setArchive(prev => [archiveRecord, ...prev]);

    // Preserve past cycle payments to display them striked-off on earlier weeks
    const matchingArchive = archive.find(a => (
      (a.originalId && a.originalId === cust.id) ||
      (a.id && (a.id === cust.id || a.id.includes(cust.id))) ||
      (a.name && cust.name && a.name.trim().toLowerCase() === cust.name.trim().toLowerCase())
    ));

    const previousPayments = {
      ...(matchingArchive?.payments || {}),
      ...(cust.pastCyclePayments || {}),
      ...(cust.payments || {})
    };

    setCustomers(prev => prev.map(c => {
      if (c._rowId !== rowId) return c;
      return {
        ...c,
        disbursed: newAmount,
        originalAmount: newAmount,
        disbursedDate: newDate || today,
        renewedAtWeek: targetWeekId,
        pastCyclePayments: previousPayments,
        payments: {},
        carriedPaid: 0,
        adjustmentPaid: customerAdjustmentTotal(periodState.adjustments, { ...c, renewedAtWeek: targetWeekId }, weeks)
      };
    }));

    addToast(`Archived past loan for ${cust.name} & renewed with ₹${newAmount.toLocaleString('en-IN')}`, 'success');

    // Save the renewal (sent when online)
    queueChange('renewCustomer', {
      customerId: cust.id,
      newAmount: newAmount,
      newDate: newDate || today,
      renewedAtWeek: targetWeekId,
      pastCyclePayments: previousPayments,
      archiveRecord: archiveRecord
    }, { label: `renew loan for "${cust.name}"` });
  };

  // Restore Archived Customer back to active tracker
  const handleRestoreArchived = (archiveId) => {
    const item = archive.find(a => (a.id === archiveId || a.originalId === archiveId));
    if (!item) return;

    setArchive(prev => prev.filter(a => (a.id !== archiveId && a.originalId !== archiveId)));
    const restoredCust = {
      id: item.originalId || item.id,
      _rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: item.name,
      disbursed: item.disbursed,
      originalAmount: item.disbursed,
      phone: item.phone || '',
      disbursedDate: item.disbursedDate || '',
      payments: item.payments || {}
    };

    setCustomers(prev => [...prev, restoredCust]);
    addToast(`Restored "${item.name}" back to Active Tracker`, 'success');

    // Save the restore: re-create the customer, its payments, then drop the archive copy
    queueChange('addCustomer', { customer: {
      id: restoredCust.id,
      name: restoredCust.name,
      phone: restoredCust.phone,
      disbursed: restoredCust.disbursed,
      originalAmount: restoredCust.originalAmount,
      disbursedDate: restoredCust.disbursedDate,
      startWeekId: weeks[0]?.id || null,
      villageName: item.villageName || '',
      villageId: item.villageId || null,
      rowOrder: customers.length + 1
    } }, { label: `restore "${item.name}"` });
    Object.entries(restoredCust.payments || {}).forEach(([weekId, amount]) => {
      if (Number(amount) > 0 && weeks.some(w => w.id === weekId)) {
        queueChange('payment', { customerId: restoredCust.id, weekId, amount: Number(amount) }, {
          key: `payment:${restoredCust.id}:${weekId}`,
          label: `payment for restored "${item.name}"`
        });
      }
    });
    queueChange('deleteArchived', { archiveId }, { label: `archive copy of "${item.name}"` });
  };

  // Update Week 1 Date and cascade +7 days to all subsequent weeks
  const handleUpdateWeekOneDate = (newDateStr) => {
    if (periodState.periods.length > 0) {
      addToast('Week dates are fixed once a period has been closed.', 'warning');
      return;
    }
    const parsed = parseDate(newDateStr);
    if (!parsed) {
      addToast('Invalid date format. Use DD/MM/YYYY or DD-MM-YYYY.', 'warning');
      return;
    }

    const updatedWeeks = recalculateWeeksFromWeekOne(weeks, newDateStr);
    setWeeks(updatedWeeks);

    // Save all week dates (repeated changes are merged into one save)
    queueChange('weekDates', { weeks: updatedWeeks }, { key: 'week-dates', label: 'week dates' });
    addToast(`Week 1 updated to ${newDateStr}.`, 'success');
  };

  // Add Week Column with Cloud Sync
  const handleAddWeek = (newWeek) => {
    setWeeks(prev => [...prev, newWeek]);

    queueChange('addWeek', { week: {
      id: newWeek.id,
      label: newWeek.label,
      date: newWeek.date,
      colIndex: newWeek.colIndex || weeks.length + 1
    } }, { label: `add column "${newWeek.label}"` });
    addToast(`Added column "${newWeek.label}".`, 'success');
  };

  // Delete Latest Week with Cloud Sync
  const handleOpenDeleteWeek = () => {
    if (weeks.length <= 1) {
      addToast('Cannot delete the last remaining week column.', 'warning');
      return;
    }
    const latestWeek = weeks[weeks.length - 1];
    if (isWeekClosed(latestWeek, weeks.length - 1, periodState.periods)) {
      addToast(`"${latestWeek.label}" belongs to a closed period and cannot be deleted.`, 'warning');
      return;
    }
    setConfirmDialog({
      isOpen: true,
      title: `Delete Column: ${latestWeek.label}`,
      message: `Are you sure you want to remove "${latestWeek.label} (${latestWeek.date})"?\nAll payments entered in this column will be removed.`,
      type: 'danger',
      onConfirm: () => {
        setWeeks(prev => prev.slice(0, -1));
        setConfirmDialog({ isOpen: false });

        queueChange('deleteWeek', { weekId: latestWeek.id }, { label: `delete column "${latestWeek.label}"` });
        addToast(`Removed column "${latestWeek.label}".`, 'info');
      }
    });
  };

  // Archive & Renew Loans with Cloud Sync
  const handleArchive = (paidOnly) => {
    const today = new Date().toLocaleDateString('en-GB');
    const toArchive = [];
    const remaining = [];

    customers.forEach(c => {
      if (c.isVillageDivider) {
        remaining.push(c);
        return;
      }
      const balance = getCustomerBalance(c);
      const isPaid = balance <= 0;

      if (paidOnly ? isPaid : true) {
        toArchive.push({
          id: `ARC-${Date.now()}-${c.id}`,
          originalId: c.id,
          name: c.name,
          phone: c.phone || '',
          villageName: c.villageName || getCustomerVillageName(customers, c._rowId || c.id) || '',
          villageId: c.villageId || c.village_id || null,
          disbursed: c.disbursed,
          originalAmount: c.originalAmount || c.disbursed,
          totalPaid: getCustomerTotalPaid(c),
          balance: balance,
          status: isPaid ? 'Paid Off' : 'Active',
          reason: isPaid ? 'Loan Completed / Paid Off' : 'Batch Archived',
          dateArchived: today,
          payments: { ...(c.payments || {}) }
        });
      } else {
        remaining.push(c);
      }
    });

    if (toArchive.length === 0) {
      addToast('No eligible customers found to archive.', 'warning');
      return;
    }

    setArchive(prev => [...toArchive, ...prev]);

    const activeWeekId = weeks[weeks.length - 1]?.id || 'week_1';
    // Keep archived customers visible on tracker with strikethrough past payments
    setCustomers(prev => prev.map(c => {
      if (c.isVillageDivider) return c;
      const balance = getCustomerBalance(c);
      const isPaid = balance <= 0;
      if (paidOnly ? isPaid : true) {
        return {
          ...c,
          isArchived: true,
          archivedAtWeek: activeWeekId,
          archivedDate: today
        };
      }
      return c;
    }));

    queueChange('archiveLoans', { loans: toArchive }, { label: `archive ${toArchive.length} loans` });
    addToast(`Archived ${toArchive.length} loans.`, 'success');
  };

  // Download a complete copy of the tenant's data (same format as server backups)
  const handleDownloadBackup = async () => {
    if (!tenantClient || isDownloadingBackup) return;
    const waiting = outbox.getPendingCount();
    if (waiting > 0) {
      addToast(`${waiting} change(s) haven't reached the server yet, so this copy won't include them. Try again once they're saved.`, 'warning');
    }
    setIsDownloadingBackup(true);
    try {
      const { downloadTenantBackup } = await import('./utils/downloadBackup');
      const { rowCounts } = await downloadTenantBackup(tenantClient, {
        email: auth?.email, businessName: auth?.businessName, clientName: auth?.clientName
      });
      addToast(`Downloaded your data (${rowCounts.customers || 0} customers, ${rowCounts.payments || 0} payments). Keep the file somewhere safe.`, 'success');
    } catch (err) {
      addToast(`Couldn't download your data: ${err?.message || err}`, 'error');
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  // Download PDF Report in Horizontal Landscape Format (Full Account Details, Logo & Cash Reconciliation)
  const handleDownloadPDF = () => {
    import('./utils/generatePdfReport')
      .then(({ generatePdfReport }) => generatePdfReport({
        // Once periods are closed, the report covers the open period (as on screen)
        weeks: visibleWeeks,
        customers: hasClosedPeriods ? visibleCustomers : customers,
        weeklyReconciliation,
        reconciliationComputed: visibleReconciliation,
        setIsGeneratingPDF,
        addToast
      }))
      .catch(err => {
        setIsGeneratingPDF(false);
        addToast(`Couldn't create the PDF: ${err?.message || err}`, 'error');
      });
  };

  // Export complete tracker records and financial reconciliation to CSV (Excel compatible with full Telugu support)
  const handleExportCSV = () => {
    try {
      const res = exportTrackerToCSV({
        weeks: visibleWeeks,
        customers: hasClosedPeriods ? visibleCustomers : (filteredCustomers.length > 0 && searchQuery ? filteredCustomers : customers),
        weeklyReconciliation,
        reconciliationComputed: visibleReconciliation,
        clientName: auth?.businessName || auth?.clientName || 'FinRoute'
      });
      if (res?.success) {
        addToast(`Exported ${res.fileName} with Telugu records & reconciliation!`, 'success');
      }
    } catch (err) {
      console.error('CSV Export error:', err);
      addToast(`CSV export failed: ${err.message}`, 'error');
    }
  };

  // If hydrating session from storage, display smooth brand loading screen
  if (isHydratingSession) {
    return <LoadingScreen message="Verifying secure session..." />;
  }

  // Dedicated in-app Legal Screens (Privacy Policy & Terms & Conditions)
  if (viewMode === 'privacy' || viewMode === 'terms') {
    return (
      <Suspense fallback={<LoadingScreen message="Loading FinRoute Collect..." />}>
        <LegalScreen
          initialTab={viewMode}
          onSwitchTab={(tab) => {
            setViewMode(tab);
            window.location.hash = `#${tab}`;
          }}
          onBack={() => {
            setViewMode(auth ? 'app' : 'landing');
            window.location.hash = '';
          }}
        />
      </Suspense>
    );
  }

  // Super Admin Portal View
  if (viewMode === 'admin') {
    return (
      <Suspense fallback={<LoadingScreen message="Loading Super-Admin Portal..." />}>
        <SuperAdminPanel
          onBackToApp={() => {
            const dest = auth ? 'app' : 'landing';
            setViewMode(dest);
            window.location.hash = auth ? '#tracker' : '';
          }}
        />
      </Suspense>
    );
  }

  // If not authenticated, render Landing Page or Login Screen
  if (!auth) {
    if (viewMode === 'login') {
      return (
        <Suspense fallback={<LoadingScreen message="Loading secure sign-in..." />}>
          <LoginScreen
            onLoginSuccess={handleLoginSuccess}
            onBackToLanding={() => {
              setViewMode('landing');
              window.location.hash = '';
            }}
          />
        </Suspense>
      );
    }

    return (
      <>
        <Suspense fallback={<LoadingScreen message="Loading FinRoute Collect..." />}>
          <LandingPage
            onOpenLogin={() => {
              setViewMode('login');
              window.location.hash = '#login';
            }}
            onOpenAdmin={() => {
              setViewMode('admin');
              window.location.hash = '#admin';
            }}
            language={language}
            onLanguageChange={handleLanguageChange}
            pwaInstall={pwa}
          />
        </Suspense>
        <PwaUpdateBar updateAvailable={pwa.updateAvailable} onReload={pwa.applyUpdate} />
      </>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 1. Header with Brand & Actions */}
      <Header
        cloudStatus={headerCloudStatus}
        onOpenAddCustomer={() => {
          setVillageContext(null);
          setIsAddCustomerOpen(true);
        }}
        onOpenAddVillage={() => {
          setIsAddVillageOpen(true);
        }}
        onOpenAddWeek={() => setIsAddWeekOpen(true)}
        onOpenDeleteWeek={handleOpenDeleteWeek}
        onOpenArchive={() => setIsArchiveOpen(true)}
        onOpenHistory={tenantClient ? () => setIsHistoryOpen(true) : undefined}
        onOpenPeriods={tenantClient && periodState.supported ? () => setIsPeriodsOpen(true) : undefined}
        onDownloadBackup={tenantClient ? handleDownloadBackup : undefined}
        isDownloadingBackup={isDownloadingBackup}
        onChangePassword={auth?.deviceSessionManaged ? () => setIsPasswordOpen(true) : undefined}
        onDownloadPDF={handleDownloadPDF}
        isGeneratingPDF={isGeneratingPDF}
        onExportCSV={handleExportCSV}
        onLogout={handleUserLogout}
        clientName={lenderProfileOverrides.businessName || auth?.clientName}
        collectionDay={lenderProfileOverrides.collectionDay ?? auth?.collectionDay ?? ''}
        onOpenLenderProfile={auth?.isSupabaseTenant ? () => setIsLenderProfileOpen(true) : undefined}
        isSupabaseTenant={Boolean(auth?.isSupabaseTenant)}
        language={language}
        onLanguageChange={handleLanguageChange}
        onOpenHelp={() => setTourUi({ mode: 'menu' })}
        forceExpandActions={Boolean(tourUi)}
      />

      <SyncStatusBar
        pendingCount={outbox.pendingCount}
        failedCount={outbox.failedCount}
        isSending={outbox.isSending}
        authBlocked={outbox.authBlocked}
        nextRetryAt={outbox.nextRetryAt}
        entries={outbox.entries}
        onRetry={outbox.retryNow}
        language={language}
        onDiscard={(id) => {
          setConfirmDialog({
            isOpen: true,
            title: 'Discard this change?',
            message: 'It will not be saved to the server. The screen may show it until you reload.',
            type: 'danger',
            onConfirm: () => {
              setConfirmDialog({ isOpen: false });
              outbox.discard(id);
            }
          });
        }}
      />

      <PlanExpiryBanner
        planEndDate={auth?.planEndDate}
        businessName={lenderProfileOverrides.businessName || auth?.businessName || auth?.clientName}
        email={auth?.email}
        language={language}
      />

      {/* 2. Key Performance Indicators Deck */}
      <KpiDeck
        totalCapitalDisbursed={totalCapitalDisbursed}
        totalDisbursed={totalDisbursed}
        totalCollected={totalCollected}
        totalBalance={totalBalance}
        netCash={reconciliationComputed.rollingCash}
        language={language}
      />

      {/* 3. Toolbar with Tabs, Quick Collect Toggle, Village Filter, Search & Status Filter */}
      <Toolbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeCount={activeCount}
        archiveCount={archive.length}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        villages={villages}
        villageFilter={villageFilter}
        setVillageFilter={setVillageFilter}
        trackerViewMode={tourUi ? 'table' : trackerViewMode}
        setTrackerViewMode={setTrackerViewMode}
        language={language}
      />

      {/* Reminder: the open period is 4 months old */}
      {periodDue.due && periodState.supported && tenantClient && Date.now() > periodSnoozeUntil && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3" role="status">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
            <span className="font-semibold flex-1 min-w-[220px]">
              The period from {visibleWeeks[0]?.date} is complete ({periodDue.openWeekCount} weeks). Close it to save the report and start a fresh screen.
            </span>
            <button type="button" onClick={() => setIsClosePeriodOpen(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">Review and close</button>
            <button type="button" onClick={snoozePeriodReminder} className="px-3 py-1.5 rounded-lg border border-indigo-200 bg-white font-semibold cursor-pointer">Remind me next Sunday</button>
          </div>
        </div>
      )}

      {/* 4. Tab Views (a crash here keeps the header and saved data usable) */}
      <ErrorBoundary variant="section" key={`${activeTab}-${tourUi ? 'table' : trackerViewMode}`}>
        {activeTab === 'tracker' ? (
          <Suspense fallback={<TableSkeleton />}>
          {(tourUi ? 'table' : trackerViewMode) === 'quick' ? (
            <QuickCollectView
              weeks={visibleWeeks}
              customers={visibleCustomers}
              onUpdatePayment={handleUpdatePayment}
              onOpenCustomerSheet={(cust) => setQuickSheetCustomer(cust)}
              onOpenRenewCustomer={handleOpenRenewCustomer}
              onOpenAddCustomerUnderVillage={handleOpenAddCustomerUnderVillage}
              language={language}
              collectionDay={lenderProfileOverrides.collectionDay ?? auth?.collectionDay ?? ''}
            />
          ) : (
            <TrackerTable
              weeks={visibleWeeks}
              customers={visibleCustomers}
              weeklyReconciliation={weeklyReconciliation}
              reconciliationComputed={visibleReconciliation}
              hasClosedPeriods={hasClosedPeriods}
              isLoadingLedger={Boolean(cloudStatus.isSyncing) && customers.length === 0}
              archive={archive}
              onUpdateCustomerField={handleUpdateCustomerField}
              onUpdatePayment={handleUpdatePayment}
              onUpdateRecon={handleUpdateRecon}
              onDeleteCustomer={handleDeleteCustomer}
              onOpenRenewCustomer={handleOpenRenewCustomer}
              onOpenCustomerSheet={(cust) => setQuickSheetCustomer(cust)}
              onOpenAddCustomerUnderVillage={handleOpenAddCustomerUnderVillage}
              onMoveRow={handleMoveRow}
              onUpdateWeekOneDate={handleUpdateWeekOneDate}
              forceExpandAll={Boolean(tourUi)}
              language={language}
            />
          )}
          </Suspense>
        ) : (
          <Suspense fallback={<TableSkeleton />}>
            <ArchiveTable
              archive={archive}
              onRestore={handleRestoreArchived}
              onDeleteArchived={handleDeleteArchived}
              language={language}
            />
          </Suspense>
        )}
      </ErrorBoundary>

      {/* 5. Modals & Dialogs */}
      <WindowSlot fallback={null} onClose={() => { setIsAddCustomerOpen(false); setIsAddVillageOpen(false); setIsAddWeekOpen(false); setIsArchiveOpen(false); setIsRenewModalOpen(false); setIsDeleteCustomerOpen(false); setConfirmDialog({ isOpen: false }); }}>
      <AppModals
        isAddCustomerOpen={isAddCustomerOpen}
        setIsAddCustomerOpen={setIsAddCustomerOpen}
        isAddVillageOpen={isAddVillageOpen}
        setIsAddVillageOpen={setIsAddVillageOpen}
        villageContext={villageContext}
        setVillageContext={setVillageContext}
        handleAddCustomer={handleAddCustomer}
        weeks={weeks}
        isRenewModalOpen={isRenewModalOpen}
        setIsRenewModalOpen={setIsRenewModalOpen}
        renewTargetCustomer={renewTargetCustomer}
        handleRenewCustomer={handleRenewCustomer}
        isAddWeekOpen={isAddWeekOpen}
        setIsAddWeekOpen={setIsAddWeekOpen}
        handleAddWeek={handleAddWeek}
        isArchiveOpen={isArchiveOpen}
        setIsArchiveOpen={setIsArchiveOpen}
        handleArchive={handleArchive}
        activeCount={activeCount}
        paidOffCount={paidOffCount}
        confirmDialog={confirmDialog}
        setConfirmDialog={setConfirmDialog}
        isDeleteCustomerOpen={isDeleteCustomerOpen}
        setIsDeleteCustomerOpen={setIsDeleteCustomerOpen}
        deleteTargetCustomer={deleteTargetCustomer}
        setDeleteTargetCustomer={setDeleteTargetCustomer}
        customers={customers}
        handleConfirmDeleteCustomer={handleConfirmDeleteCustomer}
        villages={villages}
        language={language}
      />
      </WindowSlot>

      {quickSheetCustomer && (
        <WindowSlot fallback={null} onClose={() => setQuickSheetCustomer(null)}>
          <CustomerQuickSheet
            customer={customers.find(c => c._rowId === quickSheetCustomer._rowId) || quickSheetCustomer}
            villageName={getCustomerVillageName(customers, quickSheetCustomer._rowId)}
            villages={villages}
            onClose={() => setQuickSheetCustomer(null)}
            onMoveToVillage={handleMoveCustomerToVillage}
            onOpenRenew={handleOpenRenewCustomer}
            onDelete={handleDeleteCustomer}
            language={language}
          />
        </WindowSlot>
      )}

      {isPeriodsOpen && (
        <WindowSlot onClose={() => setIsPeriodsOpen(false)}>
          <PeriodsModal
            isOpen={isPeriodsOpen}
            onClose={() => setIsPeriodsOpen(false)}
            weeks={weeks}
            customers={customers}
            periodState={periodState}
            reconciliationComputed={reconciliationComputed}
            tenantClient={tenantClient}
            onOpenClosePeriod={() => { setIsPeriodsOpen(false); setIsClosePeriodOpen(true); }}
            onAddAdjustment={handleAddAdjustment}
            onDeleteAdjustment={handleDeleteAdjustment}
            userEmail={auth?.email || ''}
            language={language}
          />
        </WindowSlot>
      )}

      {isClosePeriodOpen && (
        <WindowSlot onClose={() => setIsClosePeriodOpen(false)}>
          <ClosePeriodModal
            isOpen={isClosePeriodOpen}
            onClose={() => setIsClosePeriodOpen(false)}
            onClosed={async (res) => {
              addToast(`${res.title} closed and saved.`, 'success');
              try { await reloadLedger(); } catch (err) { addToast(`Closed, but the ledger could not be reloaded: ${err?.message || err}. Please refresh.`, 'warning'); }
            }}
            weeks={weeks}
            customers={customers}
            weeklyReconciliation={weeklyReconciliation}
            reconciliationComputed={reconciliationComputed}
            periodState={periodState}
            tenantClient={tenantClient}
            pendingCount={outbox.pendingCount + outbox.failedCount}
            onFlushOutbox={outbox.flush}
            tenant={{ email: auth?.email, businessName: auth?.businessName, clientName: auth?.clientName }}
            language={language}
          />
        </WindowSlot>
      )}

      {isHistoryOpen && (
        <WindowSlot onClose={() => setIsHistoryOpen(false)}>
          <ChangeHistoryModal
            isOpen={isHistoryOpen}
            onClose={() => setIsHistoryOpen(false)}
            tenantClient={tenantClient}
            customers={customers}
            weeks={weeks}
            language={language}
          />
        </WindowSlot>
      )}

      {isLenderProfileOpen && (
        <WindowSlot onClose={() => setIsLenderProfileOpen(false)}>
          <LenderProfileModal
            profile={{
              businessName: lenderProfileOverrides.businessName || auth?.businessName || auth?.clientName || '',
              lenderName: lenderProfileOverrides.lenderName || '',
              phone: lenderProfileOverrides.phone || '',
              collectionDay: lenderProfileOverrides.collectionDay ?? auth?.collectionDay ?? '',
              notes: lenderProfileOverrides.notes || '',
            }}
            email={auth?.email || ''}
            planDurationMonths={auth?.planDurationMonths ?? null}
            planEndDate={auth?.planEndDate ?? null}
            language={language}
            onClose={() => setIsLenderProfileOpen(false)}
            onSave={async (updated) => {
              try {
                await saveTenantLenderProfile(tenantClient, updated);
                setLenderProfileOverrides(updated);
                try { localStorage.setItem('FINROUTE_LENDER_PROFILE', JSON.stringify(updated)); } catch { /* ignore */ }
                addToast(language === 'te' ? 'లెండర్ వివరాలు సేవ్ చేయబడ్డాయి.' : 'Lender details saved.', 'success');
              } catch (err) {
                addToast(`Could not save lender details: ${err?.message || err}`, 'error');
              }
            }}
          />
        </WindowSlot>
      )}

      {(isPasswordOpen || auth?.mustChangePassword) && (
        <WindowSlot onClose={() => setIsPasswordOpen(false)}>
          <ChangePasswordModal
            email={auth?.email}
            forced={Boolean(auth?.mustChangePassword)}
            onClose={() => setIsPasswordOpen(false)}
            changePassword={async (current, next) => {
              const m = await import('./services/masterAuthService');
              return m.changeTenantPassword(auth?.email, current, next);
            }}
            onChanged={() => {
              setIsPasswordOpen(false);
              setAuth(prev => {
                const updated = { ...prev, mustChangePassword: false };
                try {
                  const store = localStorage.getItem(SESSION_AUTH_KEY) ? localStorage : sessionStorage;
                  store.setItem(SESSION_AUTH_KEY, JSON.stringify(updated));
                } catch { /* ignore */ }
                return updated;
              });
              addToast('Password changed. Use the new password next time you sign in.', 'success');
            }}
          />
        </WindowSlot>
      )}

      {/* Guided tour: only loaded when shown */}
      {tourUi && (
        <WindowSlot onClose={() => setTourUi(null)}>
          <GuidedTour
            key={tourUi.mode}
            mode={tourUi.mode}
            language={language}
            userKey={auth?.email}
            onClose={() => setTourUi(null)}
            controls={{
              getTab: () => activeTabRef.current,
              setTab: (tab) => setActiveTab(tab),
              openWindow: (name) => {
                if (name === 'addCustomer') { setVillageContext(null); setIsAddCustomerOpen(true); return true; }
                if (name === 'history' && tenantClient) { setIsHistoryOpen(true); return true; }
                if (name === 'periods' && tenantClient && periodState.supported) { setIsPeriodsOpen(true); return true; }
                return false;
              },
              closeWindow: (name) => {
                if (name === 'addCustomer') setIsAddCustomerOpen(false);
                if (name === 'history') setIsHistoryOpen(false);
                if (name === 'periods') setIsPeriodsOpen(false);
              },
            }}
          />
        </WindowSlot>
      )}

      {/* 6. FinRoute Sub-Product Footer */}
      <Footer />

      {/* 7. Floating Toasts */}
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />
      <PwaUpdateBar updateAvailable={pwa.updateAvailable} onReload={pwa.applyUpdate} />
    </div>
  );
}
