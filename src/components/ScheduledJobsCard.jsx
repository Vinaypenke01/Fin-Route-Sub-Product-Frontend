// Shows when the two GitHub scheduled jobs last reached the server:
//   keep-alive (every 3 days) -> a "Master Database" row in the health logs
//   nightly backups (every night) -> a batch of rows in master_backup_runs
// A job that fails on GitHub before calling the server (for example a missing
// repository secret) leaves no record here, so an old date is the warning sign.
import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, DatabaseBackup, Loader2, Radio, RefreshCw } from 'lucide-react';
import { getScheduledJobsStatus } from '../services/masterAuthService';

const HOUR = 60 * 60 * 1000;

/** Pure: how fresh a job is. Exported for tests. */
export function jobFreshness(lastRunAt, maxHours, now = Date.now()) {
  if (!lastRunAt) return { state: 'never', hours: null };
  const hours = (now - Date.parse(lastRunAt)) / HOUR;
  return { state: hours <= maxHours ? 'ok' : 'late', hours };
}

function ago(hours) {
  if (hours == null) return '';
  if (hours < 1) return 'less than an hour ago';
  if (hours < 48) return `${Math.round(hours)} hours ago`;
  return `${Math.round(hours / 24)} days ago`;
}

function when(iso) {
  return iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) : '';
}

function JobRow({ icon: Icon, title, schedule, fresh, lastRunAt, detail, fix }) {
  const ok = fresh.state === 'ok';
  return (
    <div className={`rounded-xl border p-3.5 ${ok ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-300 bg-amber-50'}`}>
      <div className="flex items-start gap-3">
        <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          <Icon className="w-4.5 h-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-sm font-extrabold text-slate-900">{title}</p>
            <span className="text-[11px] text-slate-500">{schedule}</span>
          </div>
          <p className={`mt-1 text-xs font-semibold flex items-center gap-1.5 ${ok ? 'text-emerald-800' : 'text-amber-900'}`}>
            {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            {fresh.state === 'never'
              ? 'No run has reached the server yet.'
              : `Last reached the server ${ago(fresh.hours)} (${when(lastRunAt)}).`}
          </p>
          {detail && <p className="mt-0.5 text-[11px] text-slate-600">{detail}</p>}
          {!ok && <p className="mt-1.5 text-[11px] text-amber-900">{fix}</p>}
        </div>
      </div>
    </div>
  );
}

export default function ScheduledJobsCard({ loader = getScheduledJobsStatus }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await loader();
    if (res.success) { setData(res); setError(''); } else setError(res.message || 'Could not check the scheduled jobs.');
    setLoading(false);
  };
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const fix = 'Open GitHub → Actions and look at this job\'s latest run. If it says a repository secret is missing, add it under Settings → Secrets and variables → Actions, then use "Run workflow" to try again.';
  const ka = data?.keepAlive || {};
  const nb = data?.nightly || {};

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4" data-testid="scheduled-jobs">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-700" />
          <h3 className="text-sm font-extrabold text-slate-900">Scheduled jobs (GitHub Actions)</h3>
        </div>
        <button type="button" onClick={load} disabled={loading} className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} Check
        </button>
      </div>
      {error && <p className="text-xs text-rose-700" role="alert">{error}</p>}
      {data && (
        <div className="grid lg:grid-cols-2 gap-3">
          <JobRow
            icon={Radio}
            title="Keep-alive"
            schedule="every 3 days"
            fresh={jobFreshness(ka.lastRunAt, 4 * 24, Date.parse(data.now) || Date.now())}
            lastRunAt={ka.lastRunAt}
            detail={ka.setUp === false
              ? 'The health log table is missing: run supabase/master_db_health_setup.sql in the master SQL Editor.'
              : ka.lastRunAt ? `${ka.databases} business database(s) pinged${ka.issues ? `, ${ka.issues} not answering` : ', all answering'}.` : ''}
            fix={fix}
          />
          <JobRow
            icon={DatabaseBackup}
            title="Nightly backups"
            schedule="every night (planned 3:00 am, GitHub often starts it later)"
            fresh={jobFreshness(nb.lastRunAt, 30, Date.parse(data.now) || Date.now())}
            lastRunAt={nb.lastRunAt}
            detail={nb.lastRunAt ? `Last night: ${nb.saved} saved, ${nb.skipped} skipped, ${nb.failed} failed.` : 'Also needed for the business sizes in Analytics.'}
            fix={fix}
          />
        </div>
      )}
      <p className="mt-2 text-[11px] text-slate-400">
        A job that stops on GitHub before calling the server (for example a missing secret) leaves no record here, so an old date is the warning sign.
        GitHub also emails the repository owner when a scheduled job fails.
      </p>
    </section>
  );
}
