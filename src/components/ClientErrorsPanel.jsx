import React, { useCallback, useEffect, useState } from 'react';
import { Bug, RefreshCw, ChevronDown, ChevronRight, CheckCircle2, Trash2 } from 'lucide-react';
import { listClientErrors, deleteClientError, clearClientErrors } from '../services/masterAuthService';
import PaginationBar from './PaginationBar';
import { paginate } from '../utils/pagination';
import { ConfirmModal } from './Modals';

const KIND_LABEL = { crash: 'Screen crash', save_failed: 'Save failed', error: 'Error' };

/** Admin: recent problems reported by operators' devices (personal data removed). */
export default function ClientErrorsPanel() {
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(null);
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const handleResolveOne = async (id) => {
    setBusyId(id);
    const res = await deleteClientError(id);
    if (res.success) {
      setErrors((prev) => prev.filter((e) => e.id !== id));
    } else {
      setMessage(res.message || 'Could not resolve error.');
    }
    setBusyId(null);
  };

  const handleClearAll = async () => {
    setConfirmClearOpen(false);
    setLoading(true);
    const res = await clearClientErrors();
    if (res.success) {
      setErrors([]);
      setPage(1);
      setMessage('');
    } else {
      setMessage(res.message || 'Could not clear error reports.');
    }
    setLoading(false);
  };

  const load = useCallback(async () => {
    setLoading(true);
    const res = await listClientErrors(150);
    setErrors(res.errors || []);
    setMessage(res.success ? '' : (res.message || 'Could not load error reports.'));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const lastDay = errors.filter(e => Date.now() - new Date(e.created_at).getTime() < 86400000).length;
  const pageInfo = paginate(errors, page, 15);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-xs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Bug className="w-4 h-4 text-rose-600" />
          <h3 className="text-sm font-extrabold text-slate-900">App errors from operators</h3>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${lastDay > 0 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
            {lastDay} in last 24h
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {errors.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              disabled={loading}
              className="px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              title="Clear all operator error reports"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear All</span>
            </button>
          )}
          <button type="button" onClick={load} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer" aria-label="Refresh errors">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      <p className="text-[11px] text-slate-500 mb-2">
        Crashes and saves the database refused, sent automatically by the app. Phone numbers, long numbers, other emails and Telugu text are removed before storing. Kept 90 days.
      </p>
      {message && <p className="text-rose-700 mb-2">{message}</p>}
      {errors.length === 0 && !loading ? (
        <p className="text-slate-500">No problems reported. 🎉</p>
      ) : (
        <div className="space-y-2">
          <ul className="divide-y divide-slate-100">
            {pageInfo.items.map(e => (
            <li key={e.id} className="py-2">
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => setOpen(open === e.id ? null : e.id)} className="flex-1 min-w-0 text-left flex items-start gap-2 cursor-pointer">
                  {open === e.id ? <ChevronDown className="w-3.5 h-3.5 mt-0.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 mt-0.5 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-x-2">
                      <span className="font-bold text-slate-900">{KIND_LABEL[e.kind] || e.kind}</span>
                      <span className="text-slate-500">{e.tenant_email || 'signed out'}</span>
                      <span className="text-slate-400">{new Date(e.created_at).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="text-slate-700 break-words">{e.message}</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveOne(e.id)}
                  disabled={busyId === e.id}
                  className="shrink-0 px-2 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Mark resolved and clear this error"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{busyId === e.id ? 'Clearing...' : 'Resolved'}</span>
                </button>
              </div>
              {open === e.id && (
                <div className="mt-1 ml-5 space-y-1 text-[11px] text-slate-600">
                  <div>Device: {e.device || '–'} · Screen: {e.page || '–'} · Build: {e.app_version || '–'}</div>
                  {e.detail && <pre className="whitespace-pre-wrap break-words bg-slate-50 border border-slate-200 rounded p-2 max-h-48 overflow-auto">{e.detail}</pre>}
                </div>
              )}
            </li>
          ))}
          </ul>
          <PaginationBar pageInfo={pageInfo} onPageChange={setPage} />
        </div>
      )}

      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Clear All Error Reports"
        message="Clear all operator error reports? Only do this after reviewing or resolving them."
        type="danger"
        onConfirm={handleClearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </section>
  );
}
