import React, { useEffect, useMemo, useState } from 'react';
import { Lock, X, Loader2, AlertTriangle, CheckCircle2, FileDown, FileSpreadsheet, FileJson, RefreshCw } from 'lucide-react';
import { formatDecimalINR } from '../utils/formatters';
import { buildPeriodReport, getPeriodDue, openPeriodStartIndex } from '../utils/periods';
import { closePeriod } from '../services/periodClose';

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function Stat({ label, value, tone = 'text-slate-900' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`text-sm font-extrabold ${tone}`}>{value}</div>
    </div>
  );
}

/**
 * Review the open period and close it: report files are stored privately,
 * the weeks are locked, and the ledger then starts at the next week.
 */
export default function ClosePeriodModal({
  isOpen,
  onClose,
  onClosed,
  weeks = [],
  customers = [],
  weeklyReconciliation = {},
  reconciliationComputed,
  periodState,
  tenantClient,
  pendingCount = 0,
  onFlushOutbox,
  tenant = {},
  language = 'en',
}) {
  const periods = periodState?.periods || [];
  const startIndex = openPeriodStartIndex(weeks, periods);
  const due = useMemo(() => getPeriodDue(weeks, periods, { months: periodState?.settings?.months || 4 }), [weeks, periods, periodState?.settings?.months]);
  const [endIndex, setEndIndex] = useState(-1);
  const [includeCsv, setIncludeCsv] = useState(true);
  const [checked, setChecked] = useState(false);
  const [phase, setPhase] = useState('review'); // review | working | done
  const [step, setStep] = useState('');
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState(null);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  useEffect(() => {
    if (!isOpen) return;
    setEndIndex(due.suggestedEndIndex >= startIndex ? due.suggestedEndIndex : weeks.length - 1);
    setChecked(false);
    setPhase('review');
    setError('');
    setOutcome(null);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const report = useMemo(() => {
    if (!isOpen || endIndex < startIndex || endIndex >= weeks.length) return null;
    try {
      return buildPeriodReport({ weeks, customers, periods, computed: reconciliationComputed, endIndex });
    } catch {
      return null;
    }
  }, [isOpen, weeks, customers, periods, reconciliationComputed, endIndex, startIndex]);

  if (!isOpen) return null;

  const nextPeriodNo = periods.reduce((m, p) => Math.max(m, p.periodNo || 0), 0) + 1;
  const keptClosed = periods.filter(p => p.status === 'closed').sort((a, b) => a.periodNo - b.periodNo);
  const kept = periodState?.settings?.kept || 3;
  const toArchive = keptClosed.length >= kept ? keptClosed[0] : null;
  const openWeeks = weeks.slice(startIndex);

  const blockers = [];
  if (!periodState?.supported) blockers.push('Your database does not have the periods update yet. Ask your FinRoute administrator to apply tenant update 006.');
  if (pendingCount > 0) blockers.push(`${pendingCount} change(s) on this device have not reached the server yet. Wait until "All changes saved" shows, then try again.`);
  if (!online) blockers.push('You are offline. Closing a period needs an internet connection.');
  if (!openWeeks.length) blockers.push('There are no open weeks to close.');

  const canClose = phase === 'review' && report && checked && blockers.length === 0;

  const handleClose = async () => {
    if (!canClose) return;
    setPhase('working');
    setError('');
    try {
      const { generatePdfReport } = await import('../utils/generatePdfReport');
      const { exportTrackerToCSV } = await import('../utils/exportCSV');
      const res = await closePeriod({
        client: tenantClient,
        report,
        nextPeriodNo,
        includeCsv,
        weeklyReconciliation,
        adjustments: periodState?.adjustments || [],
        tenant,
        makePdfBlob: (title, filename) => generatePdfReport({
          weeks: report.rangeWeeks,
          customers: report.reportCustomers,
          weeklyReconciliation,
          reconciliationComputed: report.reconciliation,
          periodTitle: title,
          filename,
          output: 'blob',
        }),
        makeCsvBlob: (title, filename) => exportTrackerToCSV({
          weeks: report.rangeWeeks,
          customers: report.reportCustomers,
          weeklyReconciliation,
          reconciliationComputed: report.reconciliation,
          clientName: tenant.clientName || tenant.businessName || 'Route',
          periodTitle: title,
          filename,
          output: 'blob',
        }).blob,
        onStep: setStep,
      });
      setOutcome(res);
      setPhase('done');
      onClosed?.(res);
    } catch (err) {
      setError(err?.message || String(err));
      setPhase('review');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" role="dialog" aria-modal="true" aria-label="Close period">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[94vh] flex flex-col">
        <div className="flex items-start justify-between gap-2 p-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">Close period {nextPeriodNo}</h3>
              <p className="text-[11px] text-slate-500">Check the figures, then close. The report is saved privately and these weeks are locked.</p>
            </div>
          </div>
          {phase !== 'working' && (
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {phase === 'done' && outcome ? (
          <div className="p-6 space-y-4 overflow-y-auto">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div className="text-sm text-emerald-900">
                <p className="font-extrabold">{outcome.title} is closed.</p>
                <p className="mt-1">The report is saved under <b>Periods</b>. The ledger now starts from the next week.</p>
                {Array.isArray(outcome.result?.purged) && outcome.result.purged.length > 0 && (
                  <p className="mt-1">Payment detail of period {outcome.result.purged.join(', ')} was moved out of the live ledger; its report stays under Periods.</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => saveBlob(outcome.pdfBlob, `${outcome.baseName}.pdf`)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                <FileDown className="w-4 h-4" /> Download PDF
              </button>
              {outcome.csvBlob && (
                <button type="button" onClick={() => saveBlob(outcome.csvBlob, `${outcome.baseName}.csv`)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                  <FileSpreadsheet className="w-4 h-4" /> Download spreadsheet
                </button>
              )}
              <button type="button" onClick={() => saveBlob(outcome.jsonBlob, `${outcome.baseName}.json`)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                <FileJson className="w-4 h-4" /> Download data file
              </button>
              <button type="button" onClick={onClose} className="ml-auto px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">Done</button>
            </div>
          </div>
        ) : (
          <>
            <div className="p-4 space-y-4 overflow-y-auto text-sm">
              {/* 1. Period range */}
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-xs font-semibold text-slate-700">
                  Last week of this period
                  <select
                    value={endIndex}
                    onChange={e => { setEndIndex(Number(e.target.value)); setChecked(false); }}
                    disabled={phase === 'working'}
                    className="mt-1 block w-60 border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white"
                  >
                    {openWeeks.map((w, i) => (
                      <option key={w.id} value={startIndex + i}>{w.label} ({w.date || 'no date'})</option>
                    ))}
                  </select>
                </label>
                {report && (
                  <p className="text-xs text-slate-600 pb-1.5">
                    {report.totals.startLabel} ({report.totals.startDate}) → {report.totals.endLabel} ({report.totals.endDate}) · {report.totals.weeks} week(s)
                  </p>
                )}
              </div>

              {/* Blocking problems */}
              {blockers.map(b => {
                const isPendingBlocker = pendingCount > 0 && b.includes('have not reached the server');
                return (
                  <div key={b} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    <div className="flex items-start gap-2 flex-1 min-w-[200px]">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> <span>{b}</span>
                    </div>
                    {isPendingBlocker && onFlushOutbox && online && (
                      <button
                        type="button"
                        disabled={isSyncingNow}
                        onClick={async () => {
                          setIsSyncingNow(true);
                          try { await onFlushOutbox(); } finally { setIsSyncingNow(false); }
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {isSyncingNow ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        <span>{language === 'te' ? 'ఇప్పుడే సింక్ చేయండి' : 'Sync now & continue'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
              {error && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> <span>Not closed: {error}</span>
                </div>
              )}

              {report && (
                <>
                  {/* 2. Totals */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Stat label="Opening cash" value={formatDecimalINR(report.totals.openingCash)} />
                    <Stat label="Collections" value={formatDecimalINR(report.totals.collections)} tone="text-emerald-700" />
                    <Stat label="Expenses + loans + salaries" value={formatDecimalINR(report.totals.expenses + report.totals.amountGiven + report.totals.salaries)} tone="text-red-700" />
                    <Stat label="Closing cash" value={formatDecimalINR(report.totals.closingCash)} tone="text-sky-800" />
                    <Stat label="Customers in report" value={report.totals.customers} />
                    <Stat label="Outstanding balance" value={formatDecimalINR(report.totals.outstanding)} tone="text-red-700" />
                  </div>

                  {report.warnings.length > 0 && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 space-y-1">
                      <p className="font-bold">Please check:</p>
                      {report.warnings.map(w => <p key={w}>• {w}</p>)}
                    </div>
                  )}

                  {toArchive && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      After closing, payment detail of <b>period {toArchive.periodNo}</b> ({toArchive.startDate} – {toArchive.endDate}) is moved out of the live ledger to keep it small. Its report and data file stay under Periods, and customer balances do not change.
                    </div>
                  )}

                  {/* 3. Weekly cash */}
                  <div>
                    <p className="text-xs font-bold text-slate-700 mb-1">Weekly cash</p>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            {['Week', 'Opening', 'Collections', 'Expenses', 'Loans given', 'Salaries', 'Net cash'].map(h => (
                              <th key={h} className="px-2 py-1.5 text-right first:text-left font-semibold whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {report.cashRows.map(r => (
                            <tr key={r.weekId} className="border-t border-slate-100">
                              <td className="px-2 py-1 whitespace-nowrap">{r.label} <span className="text-slate-400">{r.date}</span></td>
                              <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.openingCash)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap text-emerald-700">{formatDecimalINR(r.collections)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.expenses)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.amountGiven)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.salaries)}</td>
                              <td className={`px-2 py-1 text-right whitespace-nowrap font-bold ${r.netCash < 0 ? 'text-red-700' : 'text-sky-800'}`}>{formatDecimalINR(r.netCash)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 4. Customers */}
                  <div>
                    <p className="text-xs font-bold text-slate-700 mb-1">Customers ({report.rows.length})</p>
                    <div className="overflow-auto max-h-64 border border-slate-200 rounded-lg">
                      <table className="w-full text-xs">
                        <thead className="bg-slate-50 text-slate-600 sticky top-0">
                          <tr>
                            {['Customer', 'Payable', 'Paid before', 'Paid this period', 'Balance'].map(h => (
                              <th key={h} className="px-2 py-1.5 text-right first:text-left font-semibold whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {report.rows.map(r => (
                            <tr key={r.id} className={`border-t border-slate-100 ${r.overpaid ? 'bg-amber-50' : ''}`}>
                              <td className="px-2 py-1 font-telugu">{r.name} <span className="text-slate-400">{r.village}</span></td>
                              <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.payable)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap text-slate-500">{formatDecimalINR(r.paidBefore)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap text-emerald-700">{formatDecimalINR(r.paidInPeriod)}</td>
                              <td className="px-2 py-1 text-right whitespace-nowrap text-red-700 font-semibold">{formatDecimalINR(r.balance)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 5. Files and confirmation */}
                  <div className="rounded-lg border border-slate-200 p-3 space-y-2 text-xs">
                    <p className="font-bold text-slate-700">Files saved with this period</p>
                    <label className="flex items-center gap-2 text-slate-500"><input type="checkbox" checked readOnly disabled /> PDF report (same design as Download PDF)</label>
                    <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={includeCsv} onChange={e => setIncludeCsv(e.target.checked)} disabled={phase === 'working'} /> Spreadsheet (CSV, opens in Excel)</label>
                    <label className="flex items-center gap-2 text-slate-500"><input type="checkbox" checked readOnly disabled /> Data file (JSON, complete record of the period)</label>
                  </div>

                  <label className="flex items-start gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-900 cursor-pointer">
                    <input type="checkbox" className="mt-0.5" checked={checked} onChange={e => setChecked(e.target.checked)} disabled={phase === 'working'} />
                    <span><b>I have checked these figures.</b> After closing, these weeks cannot be changed. A mistake found later is fixed with an adjustment in the current period.</span>
                  </label>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-100">
              {phase === 'working' && (
                <span className="mr-auto inline-flex items-center gap-2 text-xs text-slate-600"><Loader2 className="w-4 h-4 animate-spin" /> {step || 'Working…'}</span>
              )}
              <button type="button" onClick={onClose} disabled={phase === 'working'} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50">Cancel</button>
              <button
                type="button"
                onClick={handleClose}
                disabled={!canClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Lock className="w-4 h-4" /> Close period {nextPeriodNo}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
