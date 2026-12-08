import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  GitBranch,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Terminal,
} from 'lucide-react';
import { getGithubActionsRuns, getGithubActionJobs } from '../../services/masterAuthService';
import {
  formatActionDuration,
  getActionOutcome,
  filterGithubActionRuns,
} from '../../utils/githubActionsFormat';
import PaginationBar from '../PaginationBar';
import { paginate } from '../../utils/pagination';

const OUTCOME_STYLES = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failure: 'bg-red-50 text-red-700 border-red-200',
  running: 'bg-blue-50 text-blue-700 border-blue-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  skipped: 'bg-slate-100 text-slate-500 border-slate-200',
  unknown: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function GithubActionsTab() {
  const [runs, setRuns] = useState([]);
  const [repo, setRepo] = useState('');
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workflowFilter, setWorkflowFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [expandedRunId, setExpandedRunId] = useState(null);
  const [jobsByRun, setJobsByRun] = useState({});
  const [loadingRunId, setLoadingRunId] = useState(null);

  const loadRuns = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getGithubActionsRuns(25);
    if (!res?.success) {
      setError(res?.message || 'Could not load GitHub Actions runs.');
    } else {
      setConfigured(res.configured !== false);
      setRepo(res.repo || '');
      setRuns(Array.isArray(res.runs) ? res.runs : []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const workflowNames = useMemo(() => {
    const names = new Set();
    for (const r of runs) {
      if (r?.name) names.add(r.name);
    }
    return ['all', ...Array.from(names)];
  }, [runs]);

  const visibleRuns = useMemo(
    () => filterGithubActionRuns(runs, workflowFilter),
    [runs, workflowFilter]
  );

  const [lastFilter, setLastFilter] = useState(workflowFilter);
  if (lastFilter !== workflowFilter) {
    setLastFilter(workflowFilter);
    setPage(1);
  }
  const pageInfo = paginate(visibleRuns, page, 10);

  const toggleRunDetails = async (runId) => {
    if (expandedRunId === runId) {
      setExpandedRunId(null);
      return;
    }
    setExpandedRunId(runId);
    if (jobsByRun[runId]) return;
    setLoadingRunId(runId);
    const res = await getGithubActionJobs(runId);
    if (res?.success) {
      setJobsByRun((prev) => ({ ...prev, [runId]: res.jobs || [] }));
    }
    setLoadingRunId(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-blue-600" />
            <span>GitHub Actions Workflows</span>
            {repo && <span className="text-[11px] font-mono font-semibold text-slate-500">({repo})</span>}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live workflow runs and step statuses for CI, E2E, Nightly Backups, and Keep-Alive.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRuns}
          disabled={loading}
          className="px-3.5 py-2 text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {!configured && !loading && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold mb-1">GitHub Actions token not configured on server</p>
          <p>
            Set <code className="font-mono bg-amber-100 px-1 rounded">GITHUB_ACTIONS_TOKEN</code> in Supabase Edge Function secrets for{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">admin-tenants</code> and redeploy the function.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {workflowNames.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {workflowNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setWorkflowFilter(name)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                workflowFilter === name
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {name === 'all' ? `All (${runs.length})` : name}
            </button>
          ))}
        </div>
      )}

      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10.5px]">
                <th className="px-4 py-3">Workflow</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Branch / Trigger</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3 text-right">Run</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {loading && runs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600 mb-2" />
                    <span>Loading GitHub Actions runs...</span>
                  </td>
                </tr>
              ) : visibleRuns.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-slate-400">
                    No workflow runs found.
                  </td>
                </tr>
              ) : (
                pageInfo.items.map((run) => {
                  const outcome = getActionOutcome(run.status, run.conclusion);
                  const isExpanded = expandedRunId === run.id;
                  const jobs = jobsByRun[run.id] || [];

                  return (
                    <React.Fragment key={run.id}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => toggleRunDetails(run.id)}
                            className="flex items-start gap-2 text-left cursor-pointer group"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                            )}
                            <div>
                              <div className="font-bold text-slate-900 group-hover:text-blue-600">
                                {run.name} {run.runNumber ? `#${run.runNumber}` : ''}
                              </div>
                              {run.commitMessage && (
                                <div className="text-[11px] text-slate-500 truncate max-w-xs">
                                  {run.commitMessage}
                                </div>
                              )}
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${OUTCOME_STYLES[outcome.key]}`}>
                            {outcome.key === 'success' && <CheckCircle className="w-3 h-3" />}
                            {outcome.key === 'failure' && <AlertCircle className="w-3 h-3" />}
                            {outcome.key === 'running' && <RefreshCw className="w-3 h-3 animate-spin" />}
                            <span>{outcome.label}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono">
                              <GitBranch className="w-3 h-3 text-slate-500" />
                              {run.branch || '—'}
                            </span>
                            <span className="text-slate-500">{run.event}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {formatActionDuration(run.durationSec)}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                          {run.createdAt ? new Date(run.createdAt).toLocaleString('en-IN') : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {run.htmlUrl && (
                            <a
                              href={run.htmlUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-semibold"
                            >
                              <span>GitHub</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan="6" className="px-6 py-3">
                            {loadingRunId === run.id ? (
                              <div className="text-xs text-slate-500 flex items-center gap-2 py-2">
                                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                                <span>Loading job steps...</span>
                              </div>
                            ) : jobs.length === 0 ? (
                              <div className="text-xs text-slate-400 py-1">No job details available.</div>
                            ) : (
                              <div className="space-y-3">
                                {jobs.map((job) => {
                                  const jobOutcome = getActionOutcome(job.status, job.conclusion);
                                  return (
                                    <div key={job.id} className="bg-white border border-slate-200 rounded-lg p-3">
                                      <div className="flex items-center justify-between gap-2 mb-2">
                                        <span className="font-bold text-slate-800 text-xs">{job.name}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${OUTCOME_STYLES[jobOutcome.key]}`}>
                                          {jobOutcome.label}
                                        </span>
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                                        {(job.steps || []).map((step) => {
                                          const sOut = getActionOutcome(step.status, step.conclusion);
                                          return (
                                            <div key={step.number} className="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded bg-slate-50">
                                              <span className="text-slate-700 truncate">
                                                {step.number}. {step.name}
                                              </span>
                                              <span className={`shrink-0 font-semibold ${
                                                sOut.key === 'success'
                                                  ? 'text-emerald-600'
                                                  : sOut.key === 'failure'
                                                    ? 'text-red-600'
                                                    : 'text-slate-500'
                                              }`}>
                                                {sOut.label}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-3">
          <PaginationBar pageInfo={pageInfo} onPageChange={setPage} />
        </div>
      </div>
    </div>
  );
}
