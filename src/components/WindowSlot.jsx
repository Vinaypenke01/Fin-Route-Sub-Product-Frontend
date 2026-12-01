import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import ErrorBoundary from './ErrorBoundary';

/** Shown while a window's code is still downloading (slow network). */
export function WindowLoading() {
  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/20 flex items-center justify-center p-4" role="status" aria-live="polite" data-testid="window-loading">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 px-4 py-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
        <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Opening…
      </div>
    </div>
  );
}

/**
 * A lazily loaded window (History, Periods, the guide...): shows "Opening…"
 * while its code downloads, and a small closable card if it can't be opened,
 * so the ledger underneath always keeps working.
 */
export default function WindowSlot({ onClose, fallback = <WindowLoading />, children }) {
  return (
    <ErrorBoundary variant="window" onClose={onClose}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ErrorBoundary>
  );
}
