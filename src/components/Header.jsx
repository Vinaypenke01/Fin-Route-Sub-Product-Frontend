import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, UserPlus, CalendarPlus, CalendarMinus, Archive, FileDown, LogOut, Loader2, FileSpreadsheet, History, DatabaseBackup, KeyRound, CalendarRange, ChevronDown, Building2 } from 'lucide-react';
import { t, AVAILABLE_LANGUAGES } from '../utils/translations';

export default function Header({
  cloudStatus,
  onOpenAddCustomer,
  onOpenAddVillage,
  onOpenAddWeek,
  onOpenDeleteWeek,
  onOpenArchive,
  onOpenHistory,
  onOpenPeriods,
  onDownloadBackup,
  isDownloadingBackup = false,
  onChangePassword,
  onDownloadPDF,
  isGeneratingPDF = false,
  onExportCSV,
  onLogout,
  clientName = '',
  collectionDay = '',
  onOpenLenderProfile,
  isSupabaseTenant = false,
  language = 'en',
  onLanguageChange,
  onOpenHelp,
  forceExpandActions = false
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const headerRef = useRef(null);
  const showMoreMobile = moreOpen || forceExpandActions;

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMoreOpen(false); };
    const onClick = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) setMoreOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [moreOpen]);

  const runAndClose = (fn) => () => {
    setMoreOpen(false);
    fn?.();
  };

  return (
    <header ref={headerRef} className="bg-white border-b border-slate-200 px-4 py-3 sm:px-6 shadow-xs relative z-30">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* FinRoute Brand Section */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0" data-tour="brand">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0">
            <a
              href="https://fin-route.site/"
              target="_blank"
              rel="noopener noreferrer"
              className="block hover:opacity-90 transition-opacity shrink-0"
              title="Visit FinRoute"
            >
              <img
                src="/finroute_logo.png"
                alt="FinRoute Logo"
                className="h-7 sm:h-9 w-auto object-contain"
              />
            </a>
            {isSupabaseTenant && cloudStatus?.text && (
              <span
                role="status"
                aria-live="polite"
                data-testid="save-status"
                data-tour="save-status"
                className={`sm:hidden inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                  cloudStatus.error || cloudStatus.connected === false
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : cloudStatus.isSyncing
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
                title={cloudStatus.error || cloudStatus.text}
              >
                {cloudStatus.text}
              </span>
            )}
          </div>
          <div className="h-7 w-[1px] bg-slate-200 hidden sm:block shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-sm sm:text-lg font-extrabold text-slate-900 leading-tight tracking-tight">
                FinRoute Collect
              </h1>
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-2xs select-none"
                title={
                  isSupabaseTenant
                    ? cloudStatus?.error
                      ? `Tenant Database Offline: ${cloudStatus.error}`
                      : cloudStatus?.isSyncing
                      ? 'Tenant Database Syncing...'
                      : 'Tenant DB Live & Connected'
                    : 'Local / Offline Mode'
                }
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                      (cloudStatus?.error || cloudStatus?.connected === false)
                        ? 'bg-red-400'
                        : cloudStatus?.isSyncing
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      (cloudStatus?.error || cloudStatus?.connected === false)
                        ? 'bg-red-500'
                        : cloudStatus?.isSyncing
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                  />
                </span>
                <span>Sub-Product</span>
              </span>
              {isSupabaseTenant && cloudStatus?.text && (
                <span
                  role="status"
                  aria-live="polite"
                  data-testid="save-status"
                  data-tour="save-status"
                  className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                    cloudStatus.error || cloudStatus.connected === false
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : cloudStatus.isSyncing
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                  title={cloudStatus.error || cloudStatus.text}
                >
                  {cloudStatus.text}
                </span>
              )}
              {clientName && (
                onOpenLenderProfile ? (
                  <button
                    type="button"
                    onClick={onOpenLenderProfile}
                    className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-200 transition-colors cursor-pointer"
                    title={language === 'te' ? 'లెండర్ వివరాలు చూడండి / మార్చండి' : 'View or edit lender details'}
                  >
                    🏢 {clientName}
                  </button>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    🏢 {clientName}
                  </span>
                )
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-tight mt-0.5">
              A FinRoute Product • {collectionDay ? `${collectionDay} Collections & Ledger` : 'Weekly Collections & Ledger'}
            </p>
          </div>
        </div>

        {/* Action Buttons Toolbar & Language Switcher */}
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-center gap-2">
          {/* Primary Row: Always visible on mobile & desktop */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Language Switcher Pill */}
            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 select-none" data-tour="language">
              {AVAILABLE_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => onLanguageChange && onLanguageChange(l.code)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    language === l.code
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                  title={`Switch language to ${l.label}`}
                >
                  <span className="text-xs">{l.flag}</span>
                  <span>{l.native}</span>
                </button>
              ))}
            </div>

            {onOpenHelp && (
              <button
                type="button"
                onClick={onOpenHelp}
                data-tour="help"
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white hover:bg-sky-50 border border-sky-300 text-sky-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                title={language === 'te' ? 'గైడ్: యాప్‌ను దశలవారీగా చూపిస్తుంది' : 'Guide: shows you around the app, step by step'}
                aria-label={language === 'te' ? 'సహాయం మరియు గైడ్' : 'Help and guided tour'}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{language === 'te' ? 'గైడ్' : 'Guide'}</span>
              </button>
            )}

            <button
              onClick={onOpenAddCustomer}
              data-tour="add-customer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Register a new customer loan"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{t('actions.addCustomer', language)}</span>
            </button>

            <button
              onClick={onOpenAddWeek}
              data-tour="add-week"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Add a new weekly collection column"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('actions.addWeek', language)}</span>
            </button>

            {/* Mobile "More" Drawer Toggle (< lg) */}
            <button
              type="button"
              onClick={() => setMoreOpen(v => !v)}
              aria-expanded={showMoreMobile}
              className="lg:hidden ml-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
            >
              <span>{language === 'te' ? 'మరిన్ని' : 'More'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMoreMobile ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Secondary Actions: Collapsible grouped drawer on mobile (< lg), inline row on desktop (lg:flex) */}
          <div className={`${showMoreMobile ? 'grid grid-cols-2 gap-2 pt-2 mt-1 border-t border-slate-100' : 'hidden'} lg:flex lg:flex-wrap lg:items-center lg:gap-2 lg:pt-0 lg:mt-0 lg:border-t-0`}>
            <button
              onClick={runAndClose(onOpenAddVillage)}
              data-tour="add-village"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Add an empty village separator row to group customers by village"
            >
              <span>🏡</span>
              <span>{t('actions.addVillage', language)}</span>
            </button>

            <button
              onClick={runAndClose(onOpenDeleteWeek)}
              data-tour="delete-week"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Remove the latest week column"
            >
              <CalendarMinus className="w-3.5 h-3.5 text-red-500" />
              <span>{t('actions.deleteWeek', language)}</span>
            </button>

            <button
              onClick={runAndClose(onOpenArchive)}
              data-tour="archive-renew"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-amber-50 border border-amber-300 text-amber-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Archive past loan cycle & renew with new disbursed amount"
            >
              <Archive className="w-3.5 h-3.5 text-amber-600" />
              <span>{t('actions.archiveRenew', language)}</span>
            </button>

            {onOpenHistory && (
              <button
                onClick={runAndClose(onOpenHistory)}
                data-tour="history"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                title="See who changed what, and when"
              >
                <History className="w-3.5 h-3.5 text-indigo-600" />
                <span>{language === 'te' ? 'చరిత్ర' : 'History'}</span>
              </button>
            )}

            {onOpenPeriods && (
              <button
                onClick={runAndClose(onOpenPeriods)}
                data-tour="periods"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                title="Previous period reports, cash book, corrections, and closing the current period"
              >
                <CalendarRange className="w-3.5 h-3.5 text-indigo-600" />
                <span>{language === 'te' ? 'కాలాలు' : 'Periods'}</span>
              </button>
            )}

            {onDownloadBackup && (
              <button
                onClick={runAndClose(onDownloadBackup)}
                data-tour="backup"
                disabled={isDownloadingBackup}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                title="Download a complete copy of your ledger (all tables) to keep safe"
              >
                {isDownloadingBackup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <DatabaseBackup className="w-3.5 h-3.5 text-slate-600" />}
                <span>{language === 'te' ? 'బ్యాకప్' : 'My data'}</span>
              </button>
            )}

            {onOpenLenderProfile && (
              <button
                onClick={runAndClose(onOpenLenderProfile)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                title={language === 'te' ? 'లెండర్ వివరాలు చూడండి మరియు మార్చండి' : 'View and edit lender details'}
              >
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>{language === 'te' ? 'లెండర్ వివరాలు' : 'Lender Details'}</span>
              </button>
            )}

            {onChangePassword && (
              <button
                onClick={runAndClose(onChangePassword)}
                data-tour="password"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                title="Change your password"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-600" />
                <span>{language === 'te' ? 'పాస్‌వర్డ్' : 'Password'}</span>
              </button>
            )}

            {/* Download PDF Ledger Report */}
            <button
              onClick={runAndClose(onDownloadPDF)}
              data-tour="pdf"
              disabled={isGeneratingPDF}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
              title="Download PDF Ledger Report in Landscape format with cash settlements"
            >
              {isGeneratingPDF ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              ) : (
                <FileDown className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>{isGeneratingPDF ? (language === 'te' ? 'PDF తయారవుతోంది...' : 'Generating PDF...') : t('actions.exportPdf', language)}</span>
            </button>

            {/* Export CSV Button */}
            <button
              onClick={runAndClose(onExportCSV)}
              data-tour="csv"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Export complete route ledger and financial settlement to CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('actions.exportCsv', language)}</span>
            </button>

            <button
              onClick={runAndClose(onLogout)}
              data-tour="logout"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Sign out of collection tracker"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('nav.logout', language)}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
