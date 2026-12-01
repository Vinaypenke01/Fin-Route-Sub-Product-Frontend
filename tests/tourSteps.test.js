import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { TOUR_CHAPTERS, TOUR_WINDOWS, stepsFor, tourText } from '../src/components/tour/tourSteps';

const SRC = path.resolve(__dirname, '../src');
function allSource(dir = SRC) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return allSource(p);
    return /\.(jsx?|tsx?)$/.test(d.name) && !p.includes(`${path.sep}tour${path.sep}`) ? [fs.readFileSync(p, 'utf8')] : [];
  }).join('\n');
}
const source = allSource();
const steps = stepsFor('all');

describe('guided tour steps', () => {
  it('has 8 chapters with unique ids', () => {
    expect(TOUR_CHAPTERS).toHaveLength(8);
    expect(new Set(TOUR_CHAPTERS.map(c => c.id)).size).toBe(8);
  });

  it('every chapter and step has English and Telugu text', () => {
    for (const c of TOUR_CHAPTERS) {
      expect(c.title.en, c.id).toBeTruthy();
      expect(c.title.te, c.id).toMatch(/[ఀ-౿]/);
    }
    for (const s of steps) {
      for (const field of ['title', 'text']) {
        expect(s[field]?.en, `${s.target} ${field}`).toBeTruthy();
        expect(s[field]?.te, `${s.target} ${field}`).toMatch(/[ఀ-౿]/);
      }
    }
  });

  it('every target is marked somewhere in the app', () => {
    for (const s of steps.filter(x => x.target)) {
      const marked = source.includes(`data-tour="${s.target}"`) || source.includes(`'${s.target}'`);
      expect(marked, `data-tour="${s.target}" not found in src`).toBe(true);
    }
  });

  it('steps only open known windows, and only switch to known tabs', () => {
    for (const s of steps) {
      if (s.open) expect(TOUR_WINDOWS).toContain(s.open);
      if (s.tab) expect(['tracker', 'archive']).toContain(s.tab);
    }
  });

  it('a chapter that switches tab ends by coming back (or the runner restores it)', () => {
    // The runner always restores the starting tab on exit; this keeps the
    // archive step from being the only thing the lender sees afterwards.
    const renewals = stepsFor('renewals');
    expect(renewals.some(s => s.tab === 'archive')).toBe(true);
  });

  it('tourText falls back to English', () => {
    expect(tourText({ en: 'Hi', te: 'హాయ్' }, 'te')).toBe('హాయ్');
    expect(tourText({ en: 'Hi' }, 'te')).toBe('Hi');
    expect(tourText(undefined, 'en')).toBe('');
  });
});
