/**
 * Format duration in seconds into a compact human-readable label (e.g. "32s", "2m 15s").
 */
export function formatActionDuration(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole}s`;
  const mins = Math.floor(whole / 60);
  const rem = whole % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

/**
 * Derive a display status key & label from GitHub Actions status + conclusion.
 */
export function getActionOutcome(status, conclusion) {
  if (status === 'in_progress' || status === 'queued' || status === 'waiting') {
    return { key: 'running', label: status === 'queued' ? 'Queued' : 'Running' };
  }
  if (conclusion === 'success') return { key: 'success', label: 'Success' };
  if (conclusion === 'failure' || conclusion === 'timed_out') return { key: 'failure', label: 'Failed' };
  if (conclusion === 'cancelled') return { key: 'cancelled', label: 'Cancelled' };
  if (conclusion === 'skipped') return { key: 'skipped', label: 'Skipped' };
  return { key: 'unknown', label: conclusion || status || 'Unknown' };
}

/**
 * Filter runs by workflow name ('all' returns all).
 */
export function filterGithubActionRuns(runs, workflowFilter = 'all') {
  const list = Array.isArray(runs) ? runs : [];
  if (!workflowFilter || workflowFilter === 'all') return list;
  return list.filter((r) => r?.name === workflowFilter);
}
