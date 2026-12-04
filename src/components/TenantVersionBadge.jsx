import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { LATEST_TENANT_VERSION, missingUpdatesFor, buildMissingUpdatesSql } from '../config/tenantUpdates';
import { describeDbSize } from '../utils/dbSize';

/**
 * Shows which tenant database update a tenant has applied, exact missing script numbers,
 * and a 1-click button to copy only the missing SQL updates.
 * info: { status: 'ok'|'no_key'|'unconfigured'|'error', version, message } | undefined (still loading)
 */
export default function TenantVersionBadge({ info, onOpenGuide }) {
  const [copied, setCopied] = useState(false);
  const base = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border';

  if (!info) {
    return <span className={`${base} bg-slate-50 text-slate-400 border-slate-200`}>DB version…</span>;
  }
  if (info.status === 'unconfigured') return null;
  if (info.status === 'no_key') {
    return (
      <span className={`${base} bg-slate-100 text-slate-600 border-slate-200`} title="Save the tenant secret key to check its database version">
        DB version unknown (no secret key)
      </span>
    );
  }
  if (info.status === 'error') {
    return (
      <span className={`${base} bg-amber-50 text-amber-700 border-amber-200`} title={info.message || ''}>
        DB version check failed
      </span>
    );
  }

  const v = Number(info.version) || 0;
  const size = describeDbSize(info.sizeBytes);
  const sizeBadge = size && (
    <span
      className={`${base} ${size.level === 'danger' ? 'bg-red-50 text-red-700 border-red-300' : size.level === 'warn' ? 'bg-amber-50 text-amber-800 border-amber-300' : 'bg-slate-50 text-slate-600 border-slate-200'}`}
      title={size.level === 'ok' ? 'Database size' : 'Nearly full: plan an upgrade of this Supabase project (see Setup Guide)'}
    >
      {size.level !== 'ok' && '⚠ '}{size.text}
    </span>
  );

  if (v >= LATEST_TENANT_VERSION) {
    return (
      <span className="inline-flex flex-wrap gap-1">
        <span className={`${base} bg-emerald-50 text-emerald-700 border-emerald-200`} title="All tenant updates applied">
          DB v{v} · up to date
        </span>
        {sizeBadge}
      </span>
    );
  }

  const missing = missingUpdatesFor(v);
  const missingNums = missing.map(u => String(u.version).padStart(3, '0')).join(', ');

  const handleCopyMissing = (e) => {
    e.stopPropagation();
    const sql = buildMissingUpdatesSql(v);
    if (!sql || !navigator.clipboard) return;
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={onOpenGuide}
        className={`${base} bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100 cursor-pointer`}
        title={`Missing updates: ${missingNums}. Click to open Setup Guide.`}
      >
        DB v{v} · Missing {missingNums}
      </button>
      <button
        type="button"
        onClick={handleCopyMissing}
        className={`${base} ${copied ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'} cursor-pointer`}
        title={`Copy combined SQL for missing update(s): ${missingNums}`}
      >
        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        <span>{copied ? 'Copied SQL' : 'Copy SQL'}</span>
      </button>
      {sizeBadge}
    </span>
  );
}
