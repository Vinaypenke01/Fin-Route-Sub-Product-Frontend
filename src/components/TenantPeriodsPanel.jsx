import React, { useCallback, useEffect, useState } from 'react';
import { CalendarRange, FileDown, FileJson, FileSpreadsheet, Loader2, RefreshCw, Unlock } from 'lucide-react';
import { listTenantPeriods, getPeriodFileUrl, reopenTenantPeriod } from '../services/masterAuthService';

const inr = n => `₹ ${(Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const dmy = iso => (iso ? String(iso).split('-').reverse().join('/') : '?');

/** Admin: a tenant's closed ledger periods, their reports, and reopening the latest one. */
export default function TenantPeriodsPanel({ tenant }) {
  const [periods, setPeriods] = useState([]);
  const [supported, setSupported] = useState(true);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState(null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);

  const tenantId = tenant?.id;
  const load = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    const res = await listTenantPeriods(tenantId);
    setPeriods(res.periods || []);
    setSupported(res.success ? res.supported : true);
    if (!res.success && res.message) setMessage({ type: 'error', text: res.message });
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const open = async (path, download) => {
    setBusy(path);
    setMessage(null);
    const win = download ? null : window.open('', '_blank');
    const res = await getPeriodFileUrl(tenantId, path, download);
    setBusy('');
    if (res.success && res.url) {
      if (download) window.location.assign(res.url);
      else if (win) win.location.href = res.url;
    } else {
      if (win) win.close();
      setMessage({ type: 'error', text: res.message || 'Could not open the file.' });
    }
  };

  const latest = periods[0];
  const canReopen = latest && latest.status === 'closed';

  const reopen = async () => {
    setBusy('reopen');
    setMessage(null);
    const res = await reopenTenantPeriod(tenantId, reason);
    setBusy('');
    setConfirming(false);
    setReason('');
    setMessage({ type: res.success ? 'ok' : 'error', text: res.message || (res.success ? 'Reopened.' : 'Could not reopen.') });
    load();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarRange className="w-4 h-4 text-indigo-600" />
          <span className="font-bold text-slate-900">Ledger periods</span>
          <span className="text-[11px] text-slate-500">{supported ? `${periods.length} closed` : 'needs tenant update 006'}</span>
        </div>
        <button type="button" onClick={load} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer" aria-label="Refresh periods">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {message && (
        <div className={`p-2 rounded-lg border ${message.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {supported && periods.length === 0 && !loading && <p className="text-slate-500">No period closed yet. The operator closes periods from the app (Periods → Close current period).</p>}

      {periods.length > 0 && (
        <ul className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
          {periods.map(p => (
            <li key={p.id} className="py-1.5 space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="font-semibold text-slate-800">Period {p.period_no}: {dmy(p.start_date)} – {dmy(p.end_date)}</span>
                <span className="text-slate-500">
                  {p.status === 'purged' ? 'report only' : 'closed'} · collections {inr(p.totals?.collections)} · closing cash {inr(p.totals?.closingCash)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.pdf_path && (
                  <button type="button" onClick={() => open(p.pdf_path, false)} disabled={busy === p.pdf_path} className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 hover:bg-slate-50 font-semibold cursor-pointer disabled:opacity-50">
                    {busy === p.pdf_path ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileDown className="w-3 h-3" />} PDF
                  </button>
                )}
                {p.sheet_path && (
                  <button type="button" onClick={() => open(p.sheet_path, true)} className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 hover:bg-slate-50 font-semibold cursor-pointer">
                    <FileSpreadsheet className="w-3 h-3" /> CSV
                  </button>
                )}
                {p.json_path && (
                  <button type="button" onClick={() => open(p.json_path, true)} className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 hover:bg-slate-50 font-semibold cursor-pointer">
                    <FileJson className="w-3 h-3" /> Data
                  </button>
                )}
                <span className="text-[10.5px] text-slate-400 self-center">closed {p.closed_at ? new Date(p.closed_at).toLocaleDateString('en-GB') : ''} {p.closed_by ? `by ${p.closed_by}` : ''}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {canReopen && (
        confirming ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 space-y-1.5">
            <p className="text-amber-900">
              Reopen <b>period {latest.period_no}</b>? Its weeks become editable again and the operator can close it again later. Its saved report stays as it is. Use only for a real mistake (e.g. the wrong last week was chosen).
            </p>
            <input value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason (required)" maxLength={200} className="w-full border border-amber-300 rounded px-2 py-1 bg-white" />
            <div className="flex gap-1.5">
              <button type="button" onClick={reopen} disabled={reason.trim().length < 5 || busy === 'reopen'} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-50">
                {busy === 'reopen' ? <Loader2 className="w-3 h-3 animate-spin" /> : <Unlock className="w-3 h-3" />} Reopen
              </button>
              <button type="button" onClick={() => { setConfirming(false); setReason(''); }} className="px-2.5 py-1 rounded border border-slate-300 bg-white font-semibold cursor-pointer">Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold cursor-pointer">
            <Unlock className="w-3 h-3" /> Reopen period {latest.period_no}…
          </button>
        )
      )}
      <p className="text-[10.5px] text-slate-400">Period reports contain borrower personal data. Copies are kept with the nightly backups.</p>
    </div>
  );
}
