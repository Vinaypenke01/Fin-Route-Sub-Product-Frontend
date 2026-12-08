import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { pageButtons } from '../utils/pagination';

/**
 * Reusable compact pagination bar powered by src/utils/pagination.js.
 */
export default function PaginationBar({ pageInfo, onPageChange }) {
  if (!pageInfo || pageInfo.total <= pageInfo.pageSize) return null;

  const { page, pages, total, start, end } = pageInfo;
  const buttons = pageButtons(page, pages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
      <span>
        Showing <strong className="text-slate-700">{start + 1}–{end}</strong> of{' '}
        <strong className="text-slate-700">{total}</strong>
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {buttons.map((b, i) =>
          b === '…' ? (
            <span key={`gap-${i}`} className="px-1.5 text-slate-400">…</span>
          ) : (
            <button
              key={b}
              type="button"
              onClick={() => onPageChange(b)}
              className={`min-w-[26px] px-1.5 py-0.5 rounded-lg border font-semibold cursor-pointer ${
                b === page
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {b}
            </button>
          )
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          aria-label="Next page"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
