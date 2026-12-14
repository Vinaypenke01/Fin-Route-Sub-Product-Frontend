import React, { useState } from 'react';
import { AlertTriangle, Database, Loader2, ShieldCheck, X } from 'lucide-react';
import { clearTenantDatabase } from '../services/masterAuthService';

/**
 * High-safety Super-Admin modal to permanently wipe a lender's ledger data
 * (customers, villages, weeks, payments, reconciliations, archives, periods)
 * while preserving their personal details, settings, and login credentials.
 * Requires a proper reason (>= 10 chars) and email confirmation.
 */
export default function ClearTenantDbModal({ tenant, onClose, onCleared }) {
  const [reason, setReason] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!tenant) return null;

  const expectedEmail = String(tenant.email || '').trim().toLowerCase();
  const reasonValid = reason.trim().length >= 10;
  const emailMatches = confirmEmail.trim().toLowerCase() === expectedEmail;
  const canSubmit = reasonValid && emailMatches && !busy;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError('');
    const res = await clearTenantDatabase(tenant.id, reason.trim());
    setBusy(false);
    if (res?.success) {
      onCleared?.(res.message);
      onClose?.();
    } else {
      setError(res?.message || 'Failed to clear lender database.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Clear Lender Database"
    >
      <div className="bg-white border border-red-200 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/15">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold leading-tight">
                Clear Lender Ledger Database
              </h3>
              <p className="text-[11px] text-red-100">
                {tenant.business_name || tenant.client_name} ({tenant.email})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-red-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-red-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Permanent Data Deletion Warning</span>
            </div>
            <p className="text-[11.5px] leading-relaxed">
              This will <strong>permanently delete</strong> all <strong>customers, villages, weeks, weekly payments, cash reconciliations, loan archives, adjustments, and periods</strong> for this lender.
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-emerald-900 flex items-start gap-2 text-[11.5px]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Preserved safely:</strong> Lender personal details, business profile, plan duration/end date, database connection, and login credentials remain intact.
            </span>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-red-700 font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reason for clearing this database * <span className="text-slate-400 font-normal">(min. 10 characters)</span>
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Lender completed trial testing and requested a clean ledger before live collections."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900"
            />
            {reason.length > 0 && !reasonValid && (
              <p className="text-[11px] text-amber-700 mt-1">
                Please provide at least {10 - reason.trim().length} more character(s).
              </p>
            )}
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Type <span className="font-mono text-red-700">{expectedEmail}</span> to confirm *
            </label>
            <input
              type="text"
              required
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={expectedEmail}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-900 font-mono"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5" />}
              <span>{busy ? 'Clearing DB...' : 'Permanently Clear DB'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
