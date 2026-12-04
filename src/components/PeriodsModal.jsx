import React, { useMemo, useState } from 'react';
import { CalendarRange, X, Lock, FileDown, FileSpreadsheet, FileJson, Loader2, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { formatDecimalINR, parseDate } from '../utils/formatters';
import { isWeekClosed, getOpenWeeks } from '../utils/periods';
import { periodFileUrl } from '../services/periodClose';
import { t } from '../utils/translations';

const KIND_LABELS = {
  payment: 'Payment correction',
  expenses: 'Expenses correction',
  amount_given: 'Loans given correction',
  salaries: 'Salaries correction',
};

const monthKey = d => (d ? d.getFullYear() * 12 + d.getMonth() : null);
const inputToMonthKey = v => {
  const m = /^(\d{4})-(\d{2})$/.exec(v || '');
  return m ? Number(m[1]) * 12 + Number(m[2]) - 1 : null;
};

function Tab({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${active ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'}`}
    >
      {children}
    </button>
  );
}

/** Previous periods (reports), the cash book, and corrections (adjustments). */
export default function PeriodsModal({
  isOpen,
  onClose,
  weeks = [],
  customers = [],
  periodState,
  reconciliationComputed,
  tenantClient,
  onOpenClosePeriod,
  onAddAdjustment,
  onDeleteAdjustment,
  userEmail = '',
  language = 'en',
}) {
  const periods = useMemo(() => [...(periodState?.periods || [])].sort((a, b) => b.periodNo - a.periodNo), [periodState?.periods]);
  const adjustments = periodState?.adjustments || [];
  const [tab, setTab] = useState('periods');
  const [fromMonth, setFromMonth] = useState('');
  const [toMonth, setToMonth] = useState('');
  const [busyPath, setBusyPath] = useState('');
  const [fileError, setFileError] = useState('');

  // Correction form
  const openWeeks = useMemo(() => getOpenWeeks(weeks, periodState?.periods || []), [weeks, periodState?.periods]);
  const closedWeeks = useMemo(() => weeks.filter((w, i) => isWeekClosed(w, i, periodState?.periods || [])), [weeks, periodState?.periods]);
  const realCustomers = useMemo(() => customers.filter(c => !c.isVillageDivider).sort((a, b) => String(a.name).localeCompare(String(b.name))), [customers]);
  const [form, setForm] = useState({ kind: 'payment', customerId: '', amount: '', weekId: '', refWeekId: '', reason: '' });
  const [formError, setFormError] = useState('');

  const filteredPeriods = useMemo(() => {
    const from = inputToMonthKey(fromMonth);
    const to = inputToMonthKey(toMonth);
    if (from === null && to === null) return periods;
    return periods.filter(p => {
      const s = monthKey(parseDate(p.startDate));
      const e = monthKey(parseDate(p.endDate));
      if (s === null || e === null) return true;
      return (from === null || e >= from) && (to === null || s <= to);
    });
  }, [periods, fromMonth, toMonth]);

  const cashByYear = useMemo(() => {
    const groups = [];
    (reconciliationComputed?.computedWeeks || []).forEach((cw, i) => {
      const year = parseDate(cw.date)?.getFullYear() ?? 'No date';
      let g = groups[groups.length - 1];
      if (!g || g.year !== year) { g = { year, rows: [], totals: { collections: 0, expenses: 0, amountGiven: 0, salaries: 0 } }; groups.push(g); }
      g.rows.push({ ...cw, closed: isWeekClosed(weeks[i] || { colIndex: i + 1 }, i, periodState?.periods || []) });
      ['collections', 'expenses', 'amountGiven', 'salaries'].forEach(k => { g.totals[k] += Number(cw[k]) || 0; });
      g.closing = cw.netCash;
    });
    return groups.reverse();
  }, [reconciliationComputed, weeks, periodState?.periods]);

  if (!isOpen) return null;

  const openFile = async (path, download) => {
    if (!path || !tenantClient) return;
    setBusyPath(path);
    setFileError('');
    // Open the tab now (still inside the click) so phones do not block it
    const win = download ? null : window.open('', '_blank');
    try {
      const url = await periodFileUrl(tenantClient, path, { download });
      if (download) window.location.assign(url);
      else if (win) win.location.href = url;
      else window.open(url, '_blank', 'noopener');
    } catch (err) {
      if (win) win.close();
      setFileError(err?.message || String(err));
    } finally {
      setBusyPath('');
    }
  };

  const weekLabel = id => {
    const w = weeks.find(x => x.id === id);
    return w ? `${w.label} (${w.date})` : id || '';
  };
  const customerName = id => customers.find(c => c.id === id)?.name || id || '';
  const periodOfWeek = id => {
    const idx = weeks.findIndex(w => w.id === id);
    if (idx < 0) return null;
    const col = Number(weeks[idx].colIndex) || idx + 1;
    return (periodState?.periods || []).find(p => col >= p.startCol && col <= p.endCol)?.periodNo ?? null;
  };

  const submitAdjustment = (e) => {
    e.preventDefault();
    const amount = Number(form.amount);
    const weekId = form.weekId || openWeeks[openWeeks.length - 1]?.id;
    if (!weekId) return setFormError('There is no open week to book the correction in. Add a week first.');
    if (!Number.isFinite(amount) || amount === 0) return setFormError('Enter an amount (use a minus sign to reduce).');
    if (form.kind === 'payment' && !form.customerId) return setFormError('Choose the customer.');
    if (!form.reason.trim()) return setFormError('Write the reason, e.g. "Week 6 payment of ₹500 was missed".');
    onAddAdjustment({
      id: `ADJ-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      weekId,
      customerId: form.kind === 'payment' ? form.customerId : null,
      kind: form.kind,
      amount,
      reason: form.reason.trim(),
      refWeekId: form.refWeekId || null,
      refPeriodNo: form.refWeekId ? periodOfWeek(form.refWeekId) : null,
      createdBy: userEmail || null,
      createdAt: new Date().toISOString(),
    });
    setForm({ kind: form.kind, customerId: '', amount: '', weekId: '', refWeekId: '', reason: '' });
    setFormError('');
  };

  return (
    <div className="fixed inset-0 z-[65] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4" role="dialog" aria-modal="true" aria-label="Periods">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[94vh] flex flex-col">
        <div className="flex items-start justify-between gap-2 p-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-sm">{t('periodsView.title', language)}</h3>
              <p className="text-[11px] text-slate-500">{t('periodsView.sub', language)}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-4 pt-3" data-tour="periods-tabs">
          <Tab active={tab === 'periods'} onClick={() => setTab('periods')}>{t('periodsView.prevPeriods', language, { count: periods.length })}</Tab>
          <Tab active={tab === 'cash'} onClick={() => setTab('cash')}>{t('periodsView.cashBook', language)}</Tab>
          <Tab active={tab === 'adjust'} onClick={() => setTab('adjust')}>{t('periodsView.corrections', language, { count: adjustments.length })}</Tab>
          {onOpenClosePeriod && (
            <button type="button" data-tour="periods-close" onClick={onOpenClosePeriod} className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
              <Lock className="w-3.5 h-3.5" /> {t('periodsView.closeCurrent', language)}
            </button>
          )}
        </div>

        <div className="p-4 overflow-y-auto text-sm space-y-3">
          {tab === 'periods' && (
            <>
              <div className="flex flex-wrap items-end gap-3 text-xs">
                <label className="font-semibold text-slate-700">{t('periodsView.fromMonth', language)}
                  <input type="month" value={fromMonth} onChange={e => setFromMonth(e.target.value)} className="mt-1 block border border-slate-300 rounded-lg px-2 py-1" />
                </label>
                <label className="font-semibold text-slate-700">{t('periodsView.toMonth', language)}
                  <input type="month" value={toMonth} onChange={e => setToMonth(e.target.value)} className="mt-1 block border border-slate-300 rounded-lg px-2 py-1" />
                </label>
                {(fromMonth || toMonth) && (
                  <button type="button" onClick={() => { setFromMonth(''); setToMonth(''); }} className="px-2 py-1 text-indigo-700 font-semibold cursor-pointer">{t('periodsView.clear', language)}</button>
                )}
              </div>
              {fileError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" /> <span>Couldn&apos;t open the file: {fileError}</span>
                </div>
              )}
              {filteredPeriods.length === 0 ? (
                <p className="text-slate-500 text-xs">{periods.length ? t('periodsView.noRange', language) : t('periodsView.noPeriods', language)}</p>
              ) : (
                <ul className="space-y-2">
                  {filteredPeriods.map(p => (
                    <li key={p.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <span className="font-extrabold text-slate-900">Period {p.periodNo}: {p.startDate} – {p.endDate}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.status === 'purged' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>
                          {p.status === 'purged' ? 'Report only (detail archived)' : 'Closed'}
                        </span>
                      </div>
                      <div className="mt-1 grid grid-cols-2 sm:grid-cols-4 gap-x-3 text-[12px] text-slate-600">
                        <span>{(p.endCol - p.startCol + 1) || '?'} weeks</span>
                        <span>Collections <b className="text-emerald-700">{formatDecimalINR(p.totals?.collections || 0)}</b></span>
                        <span>Closing cash <b className="text-sky-800">{formatDecimalINR(p.totals?.closingCash || 0)}</b></span>
                        {p.closedAt && <span>Closed {new Date(p.closedAt).toLocaleDateString('en-GB')}{p.closedBy ? ` by ${p.closedBy}` : ''}</span>}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {p.pdfPath && (
                          <button type="button" onClick={() => openFile(p.pdfPath, false)} disabled={busyPath === p.pdfPath} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                            {busyPath === p.pdfPath ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />} View PDF
                          </button>
                        )}
                        {p.sheetPath && (
                          <button type="button" onClick={() => openFile(p.sheetPath, true)} disabled={busyPath === p.sheetPath} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                            <FileSpreadsheet className="w-3.5 h-3.5" /> Spreadsheet
                          </button>
                        )}
                        {p.jsonPath && (
                          <button type="button" onClick={() => openFile(p.jsonPath, true)} disabled={busyPath === p.jsonPath} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                            <FileJson className="w-3.5 h-3.5" /> Data file
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {tab === 'cash' && (
            cashByYear.length === 0 ? <p className="text-slate-500 text-xs">No weeks yet.</p> : cashByYear.map(g => (
              <div key={g.year}>
                <p className="text-xs font-extrabold text-slate-800 mb-1">{g.year}</p>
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
                      {g.rows.map(r => (
                        <tr key={r.weekId} className="border-t border-slate-100">
                          <td className="px-2 py-1 whitespace-nowrap">{r.closed ? '🔒 ' : ''}{r.label} <span className="text-slate-400">{r.date}</span></td>
                          <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.prevCash)}</td>
                          <td className="px-2 py-1 text-right whitespace-nowrap text-emerald-700">{formatDecimalINR(r.collections)}</td>
                          <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.expenses)}</td>
                          <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.amountGiven)}</td>
                          <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(r.salaries)}</td>
                          <td className={`px-2 py-1 text-right whitespace-nowrap font-bold ${r.netCash < 0 ? 'text-red-700' : 'text-sky-800'}`}>{formatDecimalINR(r.netCash)}</td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                        <td className="px-2 py-1">Total {g.year}</td>
                        <td className="px-2 py-1" />
                        <td className="px-2 py-1 text-right whitespace-nowrap text-emerald-700">{formatDecimalINR(g.totals.collections)}</td>
                        <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(g.totals.expenses)}</td>
                        <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(g.totals.amountGiven)}</td>
                        <td className="px-2 py-1 text-right whitespace-nowrap">{formatDecimalINR(g.totals.salaries)}</td>
                        <td className="px-2 py-1 text-right whitespace-nowrap text-sky-800">{formatDecimalINR(g.closing)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}

          {tab === 'adjust' && (
            <>
              <form onSubmit={submitAdjustment} className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2 text-xs">
                <p className="font-bold text-indigo-900">Add a correction</p>
                <p className="text-slate-600">For a mistake in a closed week. It is booked in an open week and shows in the next period report. Use a minus amount to reduce.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="font-semibold text-slate-700">Type
                    <select value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value })} className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                      {Object.entries(KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  {form.kind === 'payment' && (
                    <label className="font-semibold text-slate-700">Customer
                      <select value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })} className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white font-telugu">
                        <option value="">Choose…</option>
                        {realCustomers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.id})</option>)}
                      </select>
                    </label>
                  )}
                  <label className="font-semibold text-slate-700">Amount (₹)
                    <input type="number" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="e.g. 500 or -500" className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5" />
                  </label>
                  <label className="font-semibold text-slate-700">Book in week
                    <select value={form.weekId} onChange={e => setForm({ ...form, weekId: e.target.value })} className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                      <option value="">Latest open week{openWeeks.length ? ` (${openWeeks[openWeeks.length - 1].label})` : ''}</option>
                      {openWeeks.map(w => <option key={w.id} value={w.id}>{w.label} ({w.date})</option>)}
                    </select>
                  </label>
                  <label className="font-semibold text-slate-700">Corrects week (optional)
                    <select value={form.refWeekId} onChange={e => setForm({ ...form, refWeekId: e.target.value })} className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                      <option value="">—</option>
                      {closedWeeks.map(w => <option key={w.id} value={w.id}>{w.label} ({w.date})</option>)}
                    </select>
                  </label>
                  <label className="font-semibold text-slate-700 sm:col-span-2">Reason
                    <input type="text" value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} maxLength={300} placeholder='e.g. "Week 6 payment of ₹500 was not entered"' className="mt-1 block w-full border border-slate-300 rounded-lg px-2 py-1.5" />
                  </label>
                </div>
                {formError && <p className="text-red-700 font-semibold">{formError}</p>}
                <button type="submit" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Add correction
                </button>
              </form>

              {adjustments.length === 0 ? (
                <p className="text-slate-500 text-xs">No corrections yet.</p>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        {['Booked in', 'Type', 'Customer', 'Amount', 'Corrects', 'Reason', ''].map(h => (
                          <th key={h} className="px-2 py-1.5 text-left font-semibold whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...adjustments].reverse().map(a => {
                        const idx = weeks.findIndex(w => w.id === a.weekId);
                        const locked = idx >= 0 && isWeekClosed(weeks[idx], idx, periodState?.periods || []);
                        return (
                          <tr key={a.id} className="border-t border-slate-100">
                            <td className="px-2 py-1 whitespace-nowrap">{weekLabel(a.weekId)}</td>
                            <td className="px-2 py-1 whitespace-nowrap">{KIND_LABELS[a.kind] || a.kind}</td>
                            <td className="px-2 py-1 font-telugu">{a.customerId ? customerName(a.customerId) : '—'}</td>
                            <td className={`px-2 py-1 whitespace-nowrap font-bold ${a.amount < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{formatDecimalINR(a.amount)}</td>
                            <td className="px-2 py-1 whitespace-nowrap">{a.refWeekId ? weekLabel(a.refWeekId) : '—'}</td>
                            <td className="px-2 py-1">{a.reason}</td>
                            <td className="px-2 py-1">
                              {!locked && onDeleteAdjustment && (
                                <button type="button" onClick={() => onDeleteAdjustment(a.id)} className="p-1 rounded text-red-600 hover:bg-red-50 cursor-pointer" aria-label="Remove correction" title="Remove (only while its week is open)">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
