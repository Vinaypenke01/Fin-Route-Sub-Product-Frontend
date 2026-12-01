// ==============================================================================
// Guided tour (look-only)
// ------------------------------------------------------------------------------
// Three faces, all loaded only when needed:
//   welcome  small card on first sign-in: start the basics, or not now
//   menu     the guide: list of chapters, with ticks for finished ones
//   run      the tour itself: dims the page, lights up the real element,
//            and explains it in a card (a bottom/top sheet on phones)
//
// Safety: while a tour runs, a transparent layer catches every tap, so nothing
// in the app can be edited, saved or deleted. The tour may only switch the
// ledger tab and open/close the app's own windows; on exit it puts everything
// back (tab, windows, scroll position).
// ==============================================================================

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Compass, PlayCircle, X } from 'lucide-react';
import { TOUR_CHAPTERS, stepsFor, tourText } from './tourSteps';
import { getTourProgress, markChaptersDone, markTourWelcomed } from './tourProgress';
import { findTourTarget } from './tourDom';
import { trackEvent } from '../../services/siteAnalytics';

const Z = 200; // above every app window (they use up to z-[65])
const BASICS = ['welcome', 'ledger'];
const PAD = 6;

const UI = {
  en: {
    welcomeTitle: 'New here?',
    welcomeText: 'Take a 5-minute tour of the basics. It only shows you around: nothing is changed.',
    start: 'Start tour',
    notNow: 'Not now',
    guide: 'Guide',
    guideSub: 'Pick a chapter. The guide moves to each part of the app and explains it. Nothing is changed while it runs.',
    full: 'Full tour',
    min: 'min',
    done: 'Done',
    next: 'Next',
    back: 'Back',
    finish: 'Finish',
    exit: 'Exit tour',
    close: 'Close',
    of: 'of',
    notHere: 'This part is not on your screen yet (for example, before you add customers). This is how it looks:',
  },
  te: {
    welcomeTitle: 'కొత్తగా వచ్చారా?',
    welcomeText: 'ముఖ్యమైన విషయాల 5 నిమిషాల గైడ్ చూడండి. ఇది చూపిస్తుంది మాత్రమే: ఏదీ మారదు.',
    start: 'గైడ్ మొదలుపెట్టండి',
    notNow: 'ఇప్పుడు కాదు',
    guide: 'గైడ్',
    guideSub: 'ఒక అధ్యాయం ఎంచుకోండి. గైడ్ యాప్‌లోని ప్రతి భాగానికి వెళ్లి వివరిస్తుంది. గైడ్ నడుస్తున్నప్పుడు ఏదీ మారదు.',
    full: 'పూర్తి గైడ్',
    min: 'ని.',
    done: 'పూర్తైంది',
    next: 'తర్వాత',
    back: 'వెనక్కి',
    finish: 'ముగించు',
    exit: 'గైడ్ ఆపండి',
    close: 'మూసివేయండి',
    of: '/',
    notHere: 'ఈ భాగం ఇంకా మీ స్క్రీన్‌పై లేదు (ఉదా: కస్టమర్లను జోడించే ముందు). ఇది ఇలా కనిపిస్తుంది:',
  },
};

function prefersReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function rectOf(el) {
  const r = el.getBoundingClientRect();
  let left = r.left;
  let right = r.right;
  // Inside the ledger table: only light up the part not hidden behind the
  // pinned name column or outside the table's scroll area.
  const scroller = el.closest('main');
  if (scroller) {
    const box = scroller.getBoundingClientRect();
    left = Math.max(left, box.left);
    right = Math.min(right, box.right);
    const nameCol = scroller.querySelector('[data-tour="col-name"]')?.closest('th');
    const cell = el.closest('td, th');
    const pinned = !cell || el.tagName === 'TR' || getComputedStyle(cell).left !== 'auto';
    if (nameCol && !pinned) {
      const pinnedRight = nameCol.getBoundingClientRect().right;
      if (left < pinnedRight && right > pinnedRight) left = pinnedRight;
    }
  }
  return { top: r.top - PAD, left: left - PAD, width: Math.max(0, right - left) + PAD * 2, height: r.height + PAD * 2 };
}

function sameRect(a, b) {
  return a && b && Math.abs(a.top - b.top) < 0.5 && Math.abs(a.left - b.left) < 0.5
    && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5;
}

/* ---------------- welcome card ---------------- */

function WelcomeCard({ ui, onStart, onLater }) {
  const startRef = useRef(null);
  useEffect(() => { startRef.current?.focus(); }, []);
  return (
    <div
      role="dialog"
      aria-labelledby="tour-welcome-title"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-5 sm:bottom-5 sm:w-[340px] rounded-2xl bg-white border border-sky-200 shadow-2xl shadow-slate-900/20 p-4"
      style={{ zIndex: Z }}
      data-testid="tour-welcome"
    >
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 shrink-0 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center"><Compass className="w-5 h-5" /></span>
        <div className="min-w-0">
          <p id="tour-welcome-title" className="text-sm font-extrabold text-slate-900">{ui.welcomeTitle}</p>
          <p className="mt-1 text-xs text-slate-600 leading-relaxed">{ui.welcomeText}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2 justify-end">
        <button type="button" onClick={onLater} className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">{ui.notNow}</button>
        <button ref={startRef} type="button" onClick={onStart} className="px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 inline-flex items-center gap-1.5 cursor-pointer">
          <PlayCircle className="w-4 h-4" /> {ui.start}
        </button>
      </div>
    </div>
  );
}

/* ---------------- guide menu ---------------- */

function GuideMenu({ ui, lang, done, onPick, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const total = TOUR_CHAPTERS.reduce((n, c) => n + c.minutes, 0);
  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ zIndex: Z }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="tour-menu-title" data-testid="tour-menu" className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-2 p-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center"><Compass className="w-5 h-5" /></span>
            <div>
              <h2 id="tour-menu-title" className="text-sm font-extrabold text-slate-900">{ui.guide}</h2>
              <p className="text-[11px] text-slate-500 leading-snug">{ui.guideSub}</p>
            </div>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={ui.close} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <ol className="overflow-y-auto p-2">
          {TOUR_CHAPTERS.map((c, i) => {
            const isDone = done.includes(c.id);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => onPick([c.id])} data-testid={`tour-chapter-${c.id}`} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sky-50 cursor-pointer">
                  <span className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    {isDone ? <Check className="w-4 h-4" aria-label={ui.done} /> : i + 1}
                  </span>
                  <span className="flex-1 min-w-0 text-sm font-semibold text-slate-800">{tourText(c.title, lang)}</span>
                  <span className="text-[11px] text-slate-400 shrink-0">{c.minutes} {ui.min}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="p-3 border-t border-slate-100">
          <button type="button" onClick={() => onPick(TOUR_CHAPTERS.map(c => c.id))} className="w-full px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 inline-flex items-center justify-center gap-2 cursor-pointer">
            <PlayCircle className="w-4 h-4" /> {ui.full} ({total} {ui.min})
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- the running tour ---------------- */

function TourRunner({ chapters, ui, lang, controls, onEnd }) {
  const steps = useMemo(() => chapters.flatMap(id => stepsFor(id)), [chapters]);
  const [view, setView] = useState(null); // { index, el, rect }
  const [isPhone, setIsPhone] = useState(() => window.innerWidth < 640);
  const tokenRef = useRef(0);
  const busyRef = useRef(false); // a step is being prepared: ignore extra taps
  const openRef = useRef(null);
  const nextRef = useRef(null);
  const cardRef = useRef(null);
  const endedRef = useRef(false);

  // Remember where the lender was, so Exit puts it all back.
  const [saved] = useState(() => {
    const main = document.querySelector('main');
    return {
      tab: controls.getTab(),
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      main: main ? { el: main, left: main.scrollLeft, top: main.scrollTop } : null,
    };
  });

  const cleanup = useCallback(() => {
    if (openRef.current) controls.closeWindow(openRef.current);
    openRef.current = null;
    const s = saved;
    controls.setTab(s.tab);
    requestAnimationFrame(() => {
      window.scrollTo(s.scrollX, s.scrollY);
      if (s.main?.el?.isConnected) { s.main.el.scrollLeft = s.main.left; s.main.el.scrollTop = s.main.top; }
      document.querySelector('[data-tour="help"]')?.focus();
    });
  }, [controls, saved]);

  const end = useCallback(finished => {
    if (endedRef.current) return;
    endedRef.current = true;
    tokenRef.current += 1;
    cleanup();
    onEnd(finished);
  }, [cleanup, onEnd]);

  const show = useCallback(async (index, dir = 1) => {
    const token = ++tokenRef.current;
    busyRef.current = true;
    let i = index;
    for (;;) {
      if (i < 0) { dir = 1; i = 0; } // nothing earlier to go back to: go forward
      if (i >= steps.length) break;
      const step = steps[i];
      if (step.tab) controls.setTab(step.tab);
      if ((step.open || null) !== openRef.current) {
        if (openRef.current) controls.closeWindow(openRef.current);
        openRef.current = null;
        if (step.open && controls.openWindow(step.open)) openRef.current = step.open;
      }
      let el = null;
      if (step.target) {
        // Windows and tabs load lazily: give their target a moment to appear.
        const tries = step.open || step.tab ? 15 : 2;
        for (let t = 0; t < tries && !el; t++) {
          el = findTourTarget(step.target);
          if (!el) await new Promise(r => setTimeout(r, 100));
          if (token !== tokenRef.current) return;
        }
      }
      if (!step.target || el || step.picture) {
        if (el) {
          // Wide things (a whole village row) only need to be in view; small ones go to the middle.
          const wide = el.getBoundingClientRect().width > window.innerWidth / 2;
          el.scrollIntoView({ block: 'center', inline: wide ? 'nearest' : 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
        setView({ index: i, el, rect: el ? rectOf(el) : null });
        busyRef.current = false;
        return;
      }
      i += dir; // not on this screen: skip it
    }
    end(true);
  }, [steps, controls, end]);

  useEffect(() => {
    // A cell being edited must not receive the tour's key presses.
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur?.();
    show(0, 1);
    return () => { tokenRef.current += 1; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the element while the page scrolls or resizes.
  useEffect(() => {
    if (!view?.el) return undefined;
    let raf = 0;
    const tick = () => {
      if (view.el.isConnected) {
        const r = rectOf(view.el);
        setView(v => (v && v.el === view.el && !sameRect(v.rect, r) ? { ...v, rect: r } : v));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view?.el]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onResize = () => setIsPhone(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const index = view?.index ?? 0;
  const goNext = useCallback(() => {
    if (busyRef.current) return;
    if (index >= steps.length - 1) end(true); else show(index + 1, 1);
  }, [index, steps.length, end, show]);
  const goBack = useCallback(() => {
    if (busyRef.current) return;
    if (index > 0) show(index - 1, -1);
  }, [index, show]);

  // Keyboard: arrows move, Esc exits, Tab stays inside the card. Other keys
  // are stopped so nothing in the app reacts while the tour runs.
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); goNext(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); goBack(); return; }
      if (e.key === 'Tab') {
        const items = cardRef.current ? [...cardRef.current.querySelectorAll('button')] : [];
        if (!items.length) return;
        const at = items.indexOf(document.activeElement);
        e.preventDefault();
        const nextAt = e.shiftKey ? (at <= 0 ? items.length - 1 : at - 1) : (at + 1) % items.length;
        items[nextAt].focus();
        return;
      }
      if (cardRef.current && cardRef.current.contains(e.target) && (e.key === 'Enter' || e.key === ' ')) return;
      e.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [goNext, goBack, end]);

  useLayoutEffect(() => { nextRef.current?.focus({ preventScroll: true }); }, [index]);

  if (!view) {
    return <div className="fixed inset-0 bg-slate-900/40" style={{ zIndex: Z }} aria-hidden="true" />;
  }

  const step = steps[index];
  const chapter = TOUR_CHAPTERS.find(c => c.id === step.chapter);
  const rect = view.rect;
  const isLast = index === steps.length - 1;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Where the card goes
  let cardStyle;
  let cardClass = 'fixed bg-white shadow-2xl shadow-slate-900/30 border border-slate-200';
  if (isPhone) {
    const elCenter = rect ? rect.top + rect.height / 2 : vh / 2;
    const atTop = rect && elCenter > vh * 0.55;
    cardClass += atTop ? ' left-0 right-0 top-0 rounded-b-2xl' : ' left-0 right-0 bottom-0 rounded-t-2xl';
    cardStyle = { zIndex: Z + 2 };
  } else if (!rect) {
    cardClass += ' rounded-2xl';
    cardStyle = { zIndex: Z + 2, width: 380, left: Math.max(16, (vw - 380) / 2), top: Math.max(16, vh / 2 - 150) };
  } else {
    const w = 340;
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - w / 2), vw - w - 12);
    const below = rect.top + rect.height + 12;
    const spaceBelow = vh - below;
    cardClass += ' rounded-2xl';
    cardStyle = spaceBelow > 230
      ? { zIndex: Z + 2, width: w, left, top: below }
      : rect.top > 240
        ? { zIndex: Z + 2, width: w, left, bottom: vh - rect.top + 12 }
        : { zIndex: Z + 2, width: w, left: vw - w - 16, bottom: 16 };
  }

  return (
    <>
      {/* Dimmed page, with a lit hole around the element */}
      {rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-xl pointer-events-none ring-4 ring-sky-400/90"
          style={{
            zIndex: Z,
            top: rect.top, left: rect.left, width: rect.width, height: rect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.58)',
            transition: prefersReducedMotion() ? 'none' : 'top .25s ease, left .25s ease, width .25s ease, height .25s ease',
          }}
          data-testid="tour-spotlight"
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 pointer-events-none" style={{ zIndex: Z, background: 'rgba(15, 23, 42, 0.58)' }} />
      )}
      {/* Catches every tap: the tour is look-only */}
      <div className="fixed inset-0" style={{ zIndex: Z + 1 }} aria-hidden="true" data-testid="tour-blocker" />

      <div ref={cardRef} role="dialog" aria-modal="true" aria-labelledby="tour-step-title" aria-describedby="tour-step-text" className={cardClass} style={cardStyle} data-testid="tour-card">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-sky-700 truncate">{tourText(chapter?.title, lang)}</p>
            <button type="button" onClick={() => end(false)} aria-label={ui.exit} title={ui.exit} className="p-1 -m-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <h2 id="tour-step-title" className="mt-1 text-[15px] font-extrabold text-slate-900">{tourText(step.title, lang)}</h2>
          <p id="tour-step-text" aria-live="polite" className="mt-1.5 text-[13px] text-slate-600 leading-relaxed">{tourText(step.text, lang)}</p>
          {!view.el && step.picture && (
            <div className="mt-3">
              <p className="text-[11px] text-slate-500">{ui.notHere}</p>
              <img src={step.picture} alt="" className="mt-2 w-full max-h-40 object-cover object-top rounded-lg ring-1 ring-slate-200" />
            </div>
          )}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400 tabular-nums mr-auto" data-testid="tour-progress">{index + 1} {ui.of} {steps.length}</span>
            {index > 0 && (
              <button type="button" onClick={goBack} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> {ui.back}
              </button>
            )}
            <button ref={nextRef} type="button" onClick={goNext} data-testid="tour-next" className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 inline-flex items-center gap-1 cursor-pointer">
              {isLast ? <><CheckCircle2 className="w-3.5 h-3.5" /> {ui.finish}</> : <>{ui.next} <ArrowRight className="w-3.5 h-3.5" /></>}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------- root ---------------- */

/**
 * mode: 'welcome' | 'menu' | 'run'
 * controls: { getTab(), setTab(tab), openWindow(name) -> boolean, closeWindow(name) }
 */
export default function GuidedTour({ mode: initialMode, chapters: initialChapters, language = 'en', userKey, controls, onClose }) {
  const lang = language === 'te' ? 'te' : 'en';
  const ui = UI[lang];
  const [mode, setMode] = useState(initialMode);
  const [chapters, setChapters] = useState(initialChapters || BASICS);
  const [progress, setProgress] = useState(() => getTourProgress(userKey));

  const run = ids => { setChapters(ids); setMode('run'); trackEvent('tour_start', 'app'); };

  if (mode === 'welcome') {
    return (
      <WelcomeCard
        ui={ui}
        onStart={() => { markTourWelcomed(userKey); run(BASICS); }}
        onLater={() => { markTourWelcomed(userKey); onClose(); }}
      />
    );
  }
  if (mode === 'menu') {
    return <GuideMenu ui={ui} lang={lang} done={progress.done} onPick={run} onClose={onClose} />;
  }
  return (
    <TourRunner
      key={chapters.join(',')}
      chapters={chapters}
      ui={ui}
      lang={lang}
      controls={controls}
      onEnd={finished => {
        if (finished) {
          markChaptersDone(userKey, chapters);
          chapters.forEach(() => trackEvent('tour_chapter_done', 'app'));
          setProgress(getTourProgress(userKey));
        }
        onClose();
      }}
    />
  );
}
