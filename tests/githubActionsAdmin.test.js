import { describe, it, expect } from 'vitest';
import {
  formatActionDuration,
  getActionOutcome,
  filterGithubActionRuns,
} from '../src/utils/githubActionsFormat.js';

describe('GitHub Actions Admin helpers', () => {
  it('formats durations into seconds and minutes cleanly', () => {
    expect(formatActionDuration(null)).toBe('—');
    expect(formatActionDuration(-5)).toBe('—');
    expect(formatActionDuration(0)).toBe('0s');
    expect(formatActionDuration(32)).toBe('32s');
    expect(formatActionDuration(120)).toBe('2m');
    expect(formatActionDuration(135)).toBe('2m 15s');
  });

  it('maps status and conclusion to display outcomes', () => {
    expect(getActionOutcome('in_progress', null)).toEqual({ key: 'running', label: 'Running' });
    expect(getActionOutcome('queued', null)).toEqual({ key: 'running', label: 'Queued' });
    expect(getActionOutcome('completed', 'success')).toEqual({ key: 'success', label: 'Success' });
    expect(getActionOutcome('completed', 'failure')).toEqual({ key: 'failure', label: 'Failed' });
    expect(getActionOutcome('completed', 'cancelled')).toEqual({ key: 'cancelled', label: 'Cancelled' });
  });

  it('filters workflow runs by workflow name', () => {
    const runs = [
      { id: 1, name: 'CI' },
      { id: 2, name: 'Nightly tenant backups' },
      { id: 3, name: 'CI' },
    ];
    expect(filterGithubActionRuns(runs, 'all')).toHaveLength(3);
    expect(filterGithubActionRuns(runs, 'CI')).toEqual([
      { id: 1, name: 'CI' },
      { id: 3, name: 'CI' },
    ]);
    expect(filterGithubActionRuns(runs, 'Nightly tenant backups')).toEqual([
      { id: 2, name: 'Nightly tenant backups' },
    ]);
  });
});
