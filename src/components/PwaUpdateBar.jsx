import React from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Non-intrusive update banner shown when a new Service Worker is waiting.
 */
export default function PwaUpdateBar({ updateAvailable, onReload }) {
  if (!updateAvailable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-xl bg-slate-900 text-white px-4 py-2.5 shadow-xl border border-slate-700 text-xs sm:text-sm"
    >
      <span className="font-medium">New version available</span>
      <button
        type="button"
        onClick={onReload}
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 px-3 py-1 text-xs font-bold text-white transition-colors cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Reload</span>
      </button>
    </div>
  );
}
