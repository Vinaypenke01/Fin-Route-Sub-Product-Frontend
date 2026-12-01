// ==============================================================================
// Super-admin Analytics tab
// Website visits, lender activity, business sizes and health: COUNTS only
// (no money, no customer details). Data: admin-tenants -> analytics_summary.
// ==============================================================================
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Download, Globe, HardDrive, Loader2, RefreshCw, TrendingUp, Users, Wifi } from 'lucide-react';
import { getAnalyticsSummary } from '../services/masterAuthService';

const RANGES = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: 365, label: '12 months' },
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SOURCE_NAMES = {
  direct: 'Direct / typed', whatsapp: 'WhatsApp', google: 'Google', facebook: 'Facebook', instagram: 'Instagram',
  youtube: 'YouTube', poster: 'Posters', status: 'WhatsApp status / stories', other: 'Other',
};
const nf = new Intl.NumberFormat('en-IN');
const fmt = n => (n == null ? '—' : nf.format(n));
const fmtDay = d => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }) : '—');
const mb = b => (b == null ? '—' : `${(b / 1024 / 1024).toFixed(1)} MB`);

function Stat({ label, value, hint, tone = 'slate', testId }) {
  const tones = { slate: 'text-slate-900', blue: 'text-blue-700', emerald: 'text-emerald-700', amber: 'text-amber-700', rose: 'text-rose-700' };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5" data-testid={testId}>
      <p className="text-[11px] font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-black tabular-nums ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

function Section({ icon: Icon, title, sub, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex items-start gap-2.5 mb-4">
        <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
        <div>
          <h3 className="text-sm font-extrabold text-slate-900">{title}</h3>
          {sub && <p className="text-[11px] text-slate-500">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Single-series column chart with a hover readout. */
function Columns({ data, label, valueName = 'value', height = 140 }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map(d => d.count));
  const total = data.reduce((n, d) => n + d.count, 0);
  const n = data.length || 1;
  const gap = n > 60 ? 1 : 2;
  const tickEvery = Math.max(1, Math.ceil(n / 6));
  const shown = hover != null ? data[hover] : null;
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-3">
      <figcaption className="flex items-baseline justify-between gap-2 text-[11px] text-slate-500 mb-2">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="tabular-nums" aria-live="polite">{shown ? `${shown.label}: ${fmt(shown.count)} ${valueName}` : `Total ${fmt(total)}`}</span>
      </figcaption>
      <div role="img" aria-label={`${label}: total ${total}`} onMouseLeave={() => setHover(null)}>
        <div className="flex items-end border-b border-slate-300" style={{ height, gap }}>
          {data.map((d, i) => (
            <div
              key={d.key ?? i}
              className="flex-1 min-w-0 h-full flex items-end cursor-default"
              onMouseEnter={() => setHover(i)}
              title={`${d.label}: ${d.count}`}
            >
              {d.count > 0 && (
                <div
                  className={`w-full rounded-t ${hover === i ? 'bg-blue-700' : 'bg-blue-500'}`}
                  style={{ height: `${Math.max(2, (d.count / max) * 100)}%` }}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex mt-1 text-[10px] text-slate-500" style={{ gap }}>
          {data.map((d, i) => (
            <div key={d.key ?? i} className="flex-1 min-w-0 text-center whitespace-nowrap overflow-visible">
              {i % tickEvery === 0 ? (d.tick ?? d.label) : ''}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}

/** Horizontal bars for a breakdown (sources, devices...). */
function Breakdown({ title, items, names = {} }) {
  const total = items.reduce((n, i) => n + i.count, 0);
  const max = Math.max(1, ...items.map(i => i.count));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-semibold text-slate-700 mb-2">{title}</p>
      {items.length === 0 ? <p className="text-[11px] text-slate-400">No data yet</p> : (
        <ul className="space-y-1.5">
          {items.map(i => (
            <li key={i.name} className="text-[11px]" title={`${names[i.name] || i.name}: ${i.count}`}>
              <div className="flex justify-between gap-2 text-slate-600">
                <span>{names[i.name] || i.name}</span>
                <span className="tabular-nums font-semibold text-slate-800">{fmt(i.count)} <span className="text-slate-400 font-normal">({total ? Math.round((i.count / total) * 100) : 0}%)</span></span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-blue-500" style={{ width: `${(i.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function List({ title, empty, items, render }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-semibold text-slate-700 mb-2">{title}</p>
      {items.length === 0 ? <p className="text-[11px] text-slate-400">{empty}</p> : (
        <ul className="divide-y divide-slate-100">{items.map(render)}</ul>
      )}
    </div>
  );
}

function toCsv(rows) {
  const head = ['Business', 'Status', 'Signed in now', 'Last active', 'Active days (30)', 'Avg minutes / active day', 'Customers', 'Running loans', 'Villages', 'Weeks', 'Payments', 'Archived loans', 'Closed periods', 'Database MB', 'Database % of 500 MB', 'App errors (7 days)', 'Last backup'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map(r => [
    r.name, r.status, r.liveNow ? 'yes' : 'no', r.lastActive || '', r.activeDays30, r.avgMinutesPerActiveDay,
    r.customers ?? r.customersApprox ?? '', r.customersRunning ?? '', r.villages ?? '', r.weeks ?? '', r.payments ?? '',
    r.archivedLoans ?? '', r.closedPeriods ?? '', r.dbBytes != null ? (r.dbBytes / 1048576).toFixed(1) : '', r.dbPercent ?? '',
    r.errors7, r.lastBackup ? `${r.lastBackup.status} ${String(r.lastBackup.at).slice(0, 10)}` : '',
  ].map(esc).join(','));
  return `﻿${head.map(esc).join(',')}\n${lines.join('\n')}`;
}

export default function SuperAdminAnalytics({ loader = getAnalyticsSummary }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [business, setBusiness] = useState('all');

  const load = useCallback(async d => {
    setLoading(true);
    setError('');
    const res = await loader(d);
    if (res.success) setData(res); else setError(res.message || 'Could not load analytics.');
    setLoading(false);
  }, [loader]);

  useEffect(() => { load(days); }, [days, load]);

  const tenants = useMemo(() => data?.tenants || [], [data]);
  const shownRows = business === 'all' ? tenants : tenants.filter(t => t.id === business);
  const growth = business === 'all' ? null : data?.businesses?.growth?.find(g => g.id === business);

  const exportCsv = () => {
    const blob = new Blob([toCsv(shownRows)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finroute-analytics-${data?.today || 'today'}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div className="space-y-5" data-testid="admin-analytics">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Time range">
          {RANGES.map(r => (
            <button key={r.days} type="button" onClick={() => setDays(r.days)} aria-pressed={days === r.days}
              className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${days === r.days ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
              {r.label}
            </button>
          ))}
        </div>
        <select value={business} onChange={e => setBusiness(e.target.value)} aria-label="Business"
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700">
          <option value="all">All businesses</option>
          {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <button type="button" onClick={() => load(days)} disabled={loading}
          className="ml-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} Refresh
        </button>
      </div>

      <p className="text-[11px] text-slate-500">
        Counts only: no money and no customer details. Website visits are counted without cookies or IP addresses.
        Days are India time{data?.today ? `; today is ${fmtDay(data.today)}` : ''}.
      </p>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2" role="alert">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {data && data.supported === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900" role="status">
          Analytics is not set up yet. Run <code className="font-mono">supabase/migrations/20261201_analytics.sql</code> in the
          master project&apos;s SQL Editor, then deploy the <code className="font-mono">track</code> function and the updated
          <code className="font-mono"> tenant-login</code>, <code className="font-mono">tenant-session</code>,
          <code className="font-mono"> tenant-backup</code> and <code className="font-mono">admin-tenants</code> functions.
        </div>
      )}

      {!data && loading && <div className="p-6 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading analytics…</div>}

      {data?.supported && (
        <>
          {/* A. Website */}
          <Section icon={Globe} title="Website" sub="Landing and sign-in pages. A visit is counted once per page per browser tab.">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="Visits today" value={fmt(data.website.visitsToday)} tone="blue" testId="stat-visits-today" />
              <Stat label="Visits, 7 days" value={fmt(data.website.visits7)} />
              <Stat label="Visits, 30 days" value={fmt(data.website.visits30)} />
              <Stat label="WhatsApp contact presses" value={fmt(data.website.contactWhatsapp)} hint="in the selected range" tone="emerald" />
            </div>
            <div className="mt-3">
              <Columns label="Visits per day" valueName="visits"
                data={data.website.perDay.map(d => ({ key: d.day, label: fmtDay(d.day), tick: fmtDay(d.day), count: d.count }))} />
            </div>
            <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Breakdown title="Where visitors come from" items={data.website.sources} names={SOURCE_NAMES} />
              <Breakdown title="Device" items={data.website.devices} names={{ phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop' }} />
              <Breakdown title="Language" items={data.website.languages} names={{ en: 'English', te: 'Telugu' }} />
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-[11px]">
                <p className="font-semibold text-slate-700 mb-2">From visit to sign-in</p>
                {[
                  ['Visits', data.website.visitsInRange],
                  ['Sign-in page opened', data.website.signinOpened],
                  ['Signed in', data.website.signinOk],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-1 border-b border-slate-100 last:border-0"><span className="text-slate-600">{k}</span><span className="font-bold tabular-nums">{fmt(v)}</span></div>
                ))}
                <p className="font-semibold text-slate-700 mt-3 mb-1">Guide</p>
                <div className="flex justify-between py-1"><span className="text-slate-600">Tours started</span><span className="font-bold tabular-nums">{fmt(data.website.tourStarted)}</span></div>
                <div className="flex justify-between py-1"><span className="text-slate-600">Chapters finished</span><span className="font-bold tabular-nums">{fmt(data.website.tourChaptersDone)}</span></div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-slate-400">Tip: add <code className="font-mono">?src=poster</code> or <code className="font-mono">?src=whatsapp-status</code> to links you share to see which ones bring visitors.</p>
          </Section>

          {/* B. Lenders */}
          <Section icon={Users} title="Lenders" sub="Active = signed in or had the app open that day.">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
              <Stat label="Active today" value={fmt(data.lenders.activeToday)} tone="blue" testId="stat-active-today" />
              <Stat label="Active, 7 days" value={fmt(data.lenders.active7)} />
              <Stat label="Active, 30 days" value={fmt(data.lenders.active30)} />
              <Stat label="Signed in now" value={fmt(data.lenders.liveNow)} tone="emerald" />
              <Stat label="Accounts" value={fmt(data.lenders.total)} hint={`${fmt(data.lenders.activeAccounts)} with active status`} />
              <Stat label="New this month" value={fmt(data.lenders.newThisMonth)} />
            </div>
            <div className="mt-3 grid lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2">
                <Columns label="Sign-ins per day" valueName="sign-ins"
                  data={data.lenders.signInsPerDay.map(d => ({ key: d.day, label: fmtDay(d.day), tick: fmtDay(d.day), count: d.count }))} />
              </div>
              <Columns label="Active lender-days by weekday" valueName="lender-days" height={120}
                data={data.lenders.weekdayActivity.map((c, i) => ({ key: i, label: WEEKDAYS[i], count: c }))} />
            </div>
            <div className="mt-3">
              <List title={`Gone quiet (no activity for 14+ days): ${data.lenders.goneQuiet.length}`} empty="Everyone has been active in the last 14 days."
                items={data.lenders.goneQuiet}
                render={q => (
                  <li key={q.id} className="flex justify-between gap-2 py-1.5 text-[11px]">
                    <span className="font-semibold text-slate-800">{q.name}</span>
                    <span className="text-slate-500">{q.lastActive ? `last active ${fmtDay(q.lastActive)} (${q.quietDays} days)` : 'no activity recorded yet'}</span>
                  </li>
                )} />
            </div>
          </Section>

          {/* C. Businesses */}
          <Section icon={TrendingUp} title="Businesses" sub="Counted each night during the backup run. No amounts.">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="Customers (all businesses)" value={fmt(data.businesses.totalCustomers)} tone="blue" testId="stat-total-customers" />
              <Stat label="With a running loan" value={fmt(data.businesses.totalRunning)} />
              <Stat label="Space warnings" value={fmt(data.businesses.spaceWarnings.length)} hint="databases above 50% of 500 MB" tone={data.businesses.spaceWarnings.some(s => s.level === 'high') ? 'rose' : 'slate'} />
              <Stat label="Growing this period" value={fmt(data.businesses.fastestGrowing.length)} hint="businesses that added customers" tone="emerald" />
            </div>
            <div className="mt-3 grid lg:grid-cols-3 gap-3">
              <Columns label="Lenders by number of customers" valueName="lenders" height={120}
                data={data.businesses.sizeGroups.map(g => ({ key: g.key, label: g.label, count: g.count }))} />
              <List title="Fastest growing" empty="No growth recorded in this range yet." items={data.businesses.fastestGrowing}
                render={g => (
                  <li key={g.id} className="flex justify-between gap-2 py-1.5 text-[11px]">
                    <span className="font-semibold text-slate-800">{g.name}</span><span className="text-emerald-700 font-bold tabular-nums">+{fmt(g.change)} customers</span>
                  </li>
                )} />
              <List title="Database space" empty="All databases are below 50% of the free 500 MB." items={data.businesses.spaceWarnings}
                render={s => (
                  <li key={s.id} className="flex justify-between gap-2 py-1.5 text-[11px]">
                    <span className="font-semibold text-slate-800">{s.name}</span>
                    <span className={`font-bold ${s.level === 'high' ? 'text-rose-700' : 'text-amber-700'}`}>{s.level === 'high' ? '⚠ ' : ''}{s.dbPercent}%</span>
                  </li>
                )} />
            </div>
            {growth && growth.series.length > 0 && (
              <div className="mt-3">
                <Columns label={`${growth.name}: customers over time`} valueName="customers"
                  data={growth.series.map(p => ({ key: p.day, label: fmtDay(p.day), tick: fmtDay(p.day), count: p.customers || 0 }))} />
              </div>
            )}
          </Section>

          {/* D. Health */}
          <Section icon={Activity} title="Health">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="App errors, 7 days" value={fmt(data.health.errors7)} tone={data.health.errors7 ? 'amber' : 'slate'} />
              <Stat label="Last backup failed" value={fmt(data.health.failedBackups.length)} tone={data.health.failedBackups.length ? 'rose' : 'slate'} />
              <Stat label="Database not answering" value={fmt(data.health.notAnswering.length)} tone={data.health.notAnswering.length ? 'rose' : 'slate'} />
              <Stat label="Period 2+ weeks overdue" value={fmt(data.health.periodsLate.length)} tone={data.health.periodsLate.length ? 'amber' : 'slate'} />
            </div>
          </Section>

          {/* Per business */}
          <section className="rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-slate-100">
              <div className="flex items-center gap-2"><HardDrive className="w-4 h-4 text-blue-700" /><h3 className="text-sm font-extrabold text-slate-900">Per business</h3></div>
              <button type="button" onClick={exportCsv} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]" data-testid="analytics-table">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    {['Business', 'Last active', 'Active days (30)', 'Min / active day', 'Customers', 'Running', 'Villages', 'Weeks', 'Database', 'Errors (7d)', 'Last backup'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-semibold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shownRows.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="font-semibold text-slate-800">{r.name}</span>
                        {r.liveNow && <span className="ml-1.5 inline-flex items-center gap-1 text-emerald-700 font-bold"><Wifi className="w-3 h-3" />now</span>}
                        {r.status !== 'active' && <span className="ml-1.5 text-slate-400">({r.status})</span>}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.lastActive ? `${fmtDay(r.lastActive)}${r.quietDays >= 14 ? ' ⚠' : ''}` : '—'}</td>
                      <td className="px-3 py-2 tabular-nums">{r.activeDays30}</td>
                      <td className="px-3 py-2 tabular-nums">{r.avgMinutesPerActiveDay || '—'}</td>
                      <td className="px-3 py-2 tabular-nums">{r.customers != null ? fmt(r.customers) : r.customersApprox != null ? `~${fmt(r.customersApprox)}` : '—'}</td>
                      <td className="px-3 py-2 tabular-nums">{fmt(r.customersRunning)}</td>
                      <td className="px-3 py-2 tabular-nums">{fmt(r.villages)}</td>
                      <td className="px-3 py-2 tabular-nums">{fmt(r.weeks)}</td>
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums">{r.dbBytes != null ? `${mb(r.dbBytes)} (${r.dbPercent}%)` : '—'}</td>
                      <td className="px-3 py-2 tabular-nums">{r.errors7 || '—'}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.lastBackup ? <span className={r.lastBackup.status === 'failed' ? 'text-rose-700 font-bold' : ''}>{r.lastBackup.status}, {fmtDay(String(r.lastBackup.at).slice(0, 10))}</span> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-2 text-[11px] text-slate-400">~ = counted from the last backup (includes village rows) until the first nightly count runs.</p>
          </section>
        </>
      )}
    </div>
  );
}
