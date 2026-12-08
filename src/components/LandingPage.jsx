import React from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  CloudOff,
  Lock,
  Smartphone,
  ShieldCheck,
  History,
  DatabaseBackup,
  Wrench,
  Activity,
  Eye,
  XCircle,
  Languages,
  MessageCircle,
  Phone,
  Sparkles,
  Download,
} from 'lucide-react';
import { LANDING_TEXT } from './landingContent';
import { trackEvent } from '../services/siteAnalytics';

const WHATSAPP_NUMBER = '918978388567';
const WHATSAPP = `https://wa.me/${WHATSAPP_NUMBER}?text=Hello!%20I%20am%20interested%20in%20FinRoute%20Collect%20for%20our%20collection%20routes.`;

/** Builds the WhatsApp link with the contact form's details as the message. */
export function buildContactMessage(c, form) {
  const lines = [c.msgIntro, ''];
  const add = (label, value) => {
    const v = String(value || '').trim();
    if (v) lines.push(`${label}: ${v}`);
  };
  add(c.name, form.name);
  add(c.phone, form.phone);
  add(c.business, form.business);
  add(c.town, form.town);
  add(c.customers, form.customers);
  const note = String(form.message || '').trim();
  if (note) lines.push('', note);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const EMPTY_CONTACT = { name: '', phone: '', business: '', town: '', customers: '', message: '' };

function ContactForm({ c }) {
  const [form, setForm] = React.useState(EMPTY_CONTACT);
  const [error, setError] = React.useState('');
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const submit = e => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError(c.nameRequired);
      return;
    }
    setError('');
    trackEvent('contact_whatsapp', 'landing');
    window.open(buildContactMessage(c, form), '_blank', 'noopener,noreferrer');
  };

  const input = 'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500';
  const label = 'block text-xs font-bold text-slate-700 mb-1.5';

  return (
    <form onSubmit={submit} noValidate aria-label={c.title} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor="contact-name" className={label}>{c.name} *</label>
        <input id="contact-name" type="text" autoComplete="name" maxLength={80} value={form.name} onChange={set('name')} className={input} aria-invalid={Boolean(error)} aria-describedby={error ? 'contact-error' : undefined} />
      </div>
      <div>
        <label htmlFor="contact-phone" className={label}>{c.phone}</label>
        <input id="contact-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={form.phone} onChange={set('phone')} className={input} />
      </div>
      <div>
        <label htmlFor="contact-business" className={label}>{c.business}</label>
        <input id="contact-business" type="text" autoComplete="organization" maxLength={80} value={form.business} onChange={set('business')} className={input} />
      </div>
      <div>
        <label htmlFor="contact-town" className={label}>{c.town}</label>
        <input id="contact-town" type="text" maxLength={60} value={form.town} onChange={set('town')} className={input} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-customers" className={label}>{c.customers}</label>
        <select id="contact-customers" value={form.customers} onChange={set('customers')} className={input}>
          <option value="">{c.choose}</option>
          {c.customerOptions.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-message" className={label}>{c.message}</label>
        <textarea id="contact-message" rows={3} maxLength={500} value={form.message} onChange={set('message')} placeholder={c.messageHint} className={input} />
      </div>
      <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3">
        <button type="submit" className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all inline-flex items-center justify-center gap-2 cursor-pointer">
          <MessageCircle className="w-4 h-4" /> {c.submit}
        </button>
        {error
          ? <p id="contact-error" role="alert" className="text-xs font-bold text-rose-600">{error}</p>
          : <p className="text-xs text-slate-500">{c.note}</p>}
      </div>
    </form>
  );
}

/* ---------- small drawn illustrations (no images) ---------- */

// The phone shows a real screenshot of the customer table (sample data) at
// phone width: public/landing/ledger-phone.png (732 x 854, 2x).
function PhoneLedger({ t, lang = 'en' }) {
  const [screenView, setScreenView] = React.useState('overview'); // 'overview' | 'ledger'
  return (
    <div className="relative mx-auto w-[252px] sm:w-[268px] h-[525px] sm:h-[555px] drop-shadow-[0_28px_45px_rgba(15,23,42,0.28)]">
      {/* Side hardware buttons */}
      <span className="absolute -left-[3px] top-[104px] w-[3px] h-8 rounded-l bg-slate-700" aria-hidden="true" />
      <span className="absolute -left-[3px] top-[146px] w-[3px] h-8 rounded-l bg-slate-700" aria-hidden="true" />
      <span className="absolute -right-[3px] top-[124px] w-[3px] h-12 rounded-r bg-slate-700" aria-hidden="true" />

      {/* Outer smartphone chassis */}
      <div className="relative w-full h-full rounded-[2.8rem] bg-gradient-to-br from-slate-700 via-slate-900 to-slate-950 p-[9px] ring-1 ring-white/20 shadow-inner">
        <div className="relative w-full h-full rounded-[2.25rem] bg-white overflow-hidden flex flex-col ring-1 ring-black/60">
          {/* Status bar + Dynamic Island */}
          <div className="relative flex items-center justify-between px-5 pt-2.5 pb-1.5 bg-white text-slate-900 text-[9px] font-bold shrink-0">
            <span>9:41</span>
            <div className="absolute left-1/2 top-1.5 -translate-x-1/2 w-16 h-4 rounded-full bg-slate-950 flex items-center justify-end pr-1.5 ring-1 ring-white/10" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400/70 ring-1 ring-slate-800" />
            </div>
            <div className="flex items-center gap-1" aria-hidden="true">
              <span className="inline-flex items-end gap-[1.5px] h-2">
                <span className="w-[2px] h-[3px] bg-slate-900 rounded-xs" />
                <span className="w-[2px] h-[5px] bg-slate-900 rounded-xs" />
                <span className="w-[2px] h-[7px] bg-slate-900 rounded-xs" />
                <span className="w-[2px] h-[8px] bg-slate-900 rounded-xs" />
              </span>
              <span className="w-4 h-2 rounded-[2px] border border-slate-900/80 p-[1px] flex items-center">
                <span className="w-2.5 h-full bg-slate-900 rounded-[1px]" />
              </span>
            </div>
          </div>

          {/* Interactive in-phone screen switcher (Overview vs Customer Ledger) */}
          <div className="grid grid-cols-2 gap-1 px-2.5 py-1 bg-slate-100 border-y border-slate-200 text-[9.5px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setScreenView('overview')}
              className={`py-1 rounded-md transition-colors cursor-pointer ${
                screenView === 'overview' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {lang === 'te' ? 'డాష్‌బోర్డ్' : 'Dashboard'}
            </button>
            <button
              type="button"
              onClick={() => setScreenView('ledger')}
              className={`py-1 rounded-md transition-colors cursor-pointer ${
                screenView === 'ledger' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {lang === 'te' ? 'వారపు పట్టిక' : 'Customer Ledger'}
            </button>
          </div>

          {/* Live mobile app screenshot */}
          <div className="flex-1 min-h-0 overflow-hidden bg-white lp-row-in" style={{ '--d': '600ms' }}>
            <img
              src={screenView === 'overview' ? '/landing/app-mobile-screen.png' : '/landing/ledger-phone.png'}
              alt={t.phone.alt}
              className="block w-full h-full object-cover object-top"
              loading="eager"
              decoding="async"
            />
          </div>

          {/* Sync confirmation + home indicator */}
          <div className="bg-white border-t border-slate-100 px-2.5 pt-1.5 pb-2 shrink-0">
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[10px] font-bold text-emerald-700 text-center lp-row-in" style={{ '--d': '1400ms' }}>
              {t.phone.saved}
            </div>
            <div className="mt-2 flex justify-center" aria-hidden="true">
              <span className="w-20 h-1 rounded-full bg-slate-900/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisualCollect() {
  const weeks = ['W15', 'W16', 'W17', 'W18'];
  const data = [
    ['రాము', [600, 600, 0, 600]],
    ['సీత', [900, 900, 900, 900]],
    ['వెంకట్', [500, 0, 500, 500]],
  ];
  return (
    <div className="rounded-2xl bg-white shadow-xl shadow-slate-200 ring-1 ring-slate-200 overflow-hidden">
      <div className="grid grid-cols-5 bg-slate-50 text-[10px] font-bold text-slate-500 px-4 py-2">
        <span />
        {weeks.map(w => <span key={w} className="text-right">{w}</span>)}
      </div>
      {data.map(([name, vals]) => (
        <div key={name} className="grid grid-cols-5 px-4 py-2.5 text-xs border-t border-slate-100">
          <span className="font-telugu font-semibold text-slate-800">{name}</span>
          {vals.map((v, i) => (
            <span key={i} className={`text-right font-bold ${v ? 'text-emerald-600' : 'text-slate-300'}`}>{v ? `₹${v}` : '—'}</span>
          ))}
        </div>
      ))}
      <div className="grid grid-cols-5 px-4 py-2.5 text-xs border-t-2 border-slate-200 bg-sky-50 font-extrabold text-sky-800">
        <span>Σ</span>
        {[2000, 1500, 1400, 2000].map((v, i) => <span key={i} className="text-right">₹{v.toLocaleString('en-IN')}</span>)}
      </div>
    </div>
  );
}

function VisualSafe({ t }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-2xl bg-amber-50 ring-1 ring-amber-200 px-4 py-3">
        <CloudOff className="w-5 h-5 text-amber-600 shrink-0" />
        <span className="text-xs font-bold text-amber-900">{t.visuals.waiting}</span>
        <ArrowRight className="w-4 h-4 text-amber-500 ml-auto" />
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 px-4 py-3">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        <span className="text-xs font-bold text-emerald-800">{t.visuals.sent}</span>
      </div>
      <div className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-lg shadow-slate-200 p-4">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 mb-2"><History className="w-4 h-4 text-indigo-600" /> {t.visuals.history}</div>
        <ul className="space-y-1.5">
          {t.visuals.historyRows.map(r => (
            <li key={r} className="flex items-center gap-2 text-[11px] text-slate-600 font-telugu"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />{r}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl bg-white ring-1 ring-slate-200 p-4">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800 mb-2"><DatabaseBackup className="w-4 h-4 text-emerald-600" /> {t.visuals.backups}</div>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 30 }, (_, i) => <span key={i} className={`h-2.5 rounded-sm ${i < 29 ? 'bg-emerald-400' : 'bg-emerald-600'}`} />)}
        </div>
      </div>
    </div>
  );
}

function VisualPeriods({ t }) {
  const [p1, p2, p3, open] = t.visuals.periods;
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200 shadow-xl shadow-slate-200 p-5">
      <div className="flex gap-1.5">
        {[p1, p2, p3].map(p => (
          <div key={p} className="flex-1 rounded-xl bg-indigo-50 ring-1 ring-indigo-200 px-2 py-3 text-center">
            <Lock className="w-4 h-4 text-indigo-600 mx-auto" />
            <div className="mt-1 text-[11px] font-extrabold text-indigo-900">{p}</div>
            <div className="text-[9px] font-semibold text-indigo-500 uppercase">{t.visuals.locked}</div>
          </div>
        ))}
        <div className="flex-[1.3] rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 px-2 py-3 text-center text-white">
          <div className="w-4 h-4 mx-auto rounded-full bg-white/30 animate-pulse" />
          <div className="mt-1 text-[11px] font-extrabold">{open}</div>
          <div className="text-[9px] font-semibold opacity-80 uppercase">{t.visuals.open}</div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-[10px] font-bold text-slate-600">
        {['PDF', 'CSV', 'JSON'].map(f => (
          <div key={f} className="flex items-center justify-center gap-1 rounded-lg bg-slate-50 ring-1 ring-slate-200 py-2"><Check className="w-3 h-3 text-emerald-600" />{f}</div>
        ))}
      </div>
    </div>
  );
}

function VisualSecure({ t }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl bg-white ring-1 ring-emerald-200 shadow-lg shadow-emerald-100 p-4 text-center">
        <Smartphone className="w-9 h-9 mx-auto text-emerald-600" />
        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5" />{t.visuals.deviceA}</div>
      </div>
      <div className="rounded-2xl bg-white ring-1 ring-rose-200 shadow-lg shadow-rose-100 p-4 text-center">
        <Smartphone className="w-9 h-9 mx-auto text-rose-400" />
        <div className="mt-2 inline-flex items-start gap-1 text-[11px] font-bold text-rose-700 text-left"><XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />{t.visuals.deviceB}</div>
      </div>
      <div className="col-span-2 flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-4 py-3">
        <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
        <div className="h-2 flex-1 rounded-full bg-gradient-to-r from-emerald-400 via-sky-400 to-indigo-400" />
        <Lock className="w-5 h-5 text-slate-300 shrink-0" />
      </div>
    </div>
  );
}

const VISUALS = { collect: VisualCollect, safe: VisualSafe, periods: VisualPeriods, secure: VisualSecure };
const ACCENTS = {
  collect: 'text-blue-700',
  safe: 'text-emerald-700',
  periods: 'text-indigo-700',
  secure: 'text-rose-700',
};
const BACKDROPS = {
  collect: 'from-blue-100/70 to-sky-50',
  safe: 'from-emerald-100/70 to-teal-50',
  periods: 'from-indigo-100/70 to-violet-50',
  secure: 'from-rose-100/70 to-orange-50',
};

/* ---------- page ---------- */

export default function LandingPage({ onOpenLogin, onOpenAdmin, language = 'en', onLanguageChange, pwaInstall }) {
  const lang = language === 'te' ? 'te' : 'en';
  const t = LANDING_TEXT[lang];
  const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const runIcons = [Wrench, Activity, Eye];
  const rootRef = React.useRef(null);
  React.useEffect(() => { trackEvent('visit', 'landing', { once: true }); }, []);
  const [scrolled, setScrolled] = React.useState(false);
  const [activeStep, setActiveStep] = React.useState(0);
  const [showAllFaq, setShowAllFaq] = React.useState(false);
  const [showIosHint, setShowIosHint] = React.useState(false);
  const highlights = t.sections.flatMap(s => s.items.map(([title]) => title));

  // Scroll reveal: mark elements with data-shown once they come on screen.
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const items = [...root.querySelectorAll('[data-reveal]:not([data-shown])')];
    if (typeof IntersectionObserver === 'undefined') {
      items.forEach(el => { el.dataset.shown = '1'; });
      return undefined;
    }
    root.dataset.anim = '1';
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.dataset.shown = '1';
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [lang]);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div ref={rootRef} lang={lang} className={`min-h-screen overflow-x-clip bg-white text-slate-900 flex flex-col selection:bg-blue-600 selection:text-white ${lang === 'te' ? 'font-telugu' : 'font-sans'}`}>
      {/* Header */}
      <header className={`border-b bg-white/85 backdrop-blur-md sticky top-0 z-40 transition-shadow duration-300 ${scrolled ? 'border-slate-200 shadow-lg shadow-slate-900/5' : 'border-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a href="https://fin-route.site/" target="_blank" rel="noopener noreferrer" className="block hover:opacity-90 transition-opacity shrink-0">
              <img src="/finroute_logo.png" alt="FinRoute Logo" className="h-8 sm:h-9 w-auto object-contain" />
            </a>
            <span className="hidden sm:inline text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Collect 2.0</span>
          </div>

          <nav className="hidden lg:flex items-center gap-1 text-[13px] font-semibold text-slate-600" aria-label="Page sections">
            {[['features', t.nav.features], ['your-data', t.nav.data], ['how-it-works', t.nav.how], ['faq', t.nav.faq], ['contact', t.nav.contact]].map(([id, label]) => (
              <button key={id} type="button" onClick={() => scrollTo(id)} className="group relative px-3 py-1.5 rounded-lg hover:text-slate-900 cursor-pointer">
                {label}
                <span className="absolute left-3 right-3 -bottom-0.5 h-0.5 rounded-full bg-gradient-to-r from-blue-600 to-violet-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" aria-hidden="true" />
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0 relative">
            {(pwaInstall?.canInstall || pwaInstall?.isIosInstallable) && (
              <button
                type="button"
                onClick={() => {
                  if (pwaInstall.canInstall) {
                    pwaInstall.promptInstall();
                  } else {
                    setShowIosHint(v => !v);
                  }
                }}
                className="px-2.5 py-1.5 whitespace-nowrap text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                title={lang === 'te' ? 'యాప్‌ను ఇన్‌స్టాల్ చేయండి' : 'Install app'}
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{lang === 'te' ? 'యాప్ ఇన్‌స్టాల్' : 'Install app'}</span>
              </button>
            )}
            {showIosHint && (
              <div
                role="dialog"
                aria-label="Install on iPhone"
                className="absolute right-0 top-11 z-50 w-64 rounded-xl bg-slate-900 text-white p-3 text-xs shadow-xl border border-slate-700"
              >
                <p className="font-semibold mb-1">
                  {lang === 'te' ? 'iPhone లో ఇన్‌స్టాల్ చేయండి' : 'Install on iPhone'}
                </p>
                <p className="text-slate-300">
                  {lang === 'te'
                    ? 'Safari లో Share బటన్ నొక్కి "Add to Home Screen" ఎంచుకోండి.'
                    : 'Tap Share in Safari, then choose "Add to Home Screen".'}
                </p>
              </div>
            )}
            {onLanguageChange && (
              <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 ring-1 ring-slate-200" role="group" aria-label="Language">
                <Languages className="w-3.5 h-3.5 text-slate-500 mx-1 hidden sm:block" />
                {[['en', 'EN'], ['te', 'తెలుగు']].map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onLanguageChange(code)}
                    aria-pressed={lang === code}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${lang === code ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'} ${code === 'te' ? 'font-telugu' : ''}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <button
              onClick={onOpenLogin}
              className="group px-3.5 py-1.5 whitespace-nowrap text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-lg shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t.nav.signIn}</span>
              <ArrowRight className="w-3.5 h-3.5 hidden sm:block transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
        {/* Mobile section quick-nav */}
        <nav className="lg:hidden border-t border-slate-100 bg-white/95 px-4 py-2 flex items-center gap-1.5 overflow-x-auto" aria-label="Mobile page sections">
          {[['features', t.nav.features], ['your-data', t.nav.data], ['how-it-works', t.nav.how], ['faq', t.nav.faq], ['contact', t.nav.contact]].map(([id, label]) => (
            <button key={id} type="button" onClick={() => scrollTo(id)} className="shrink-0 px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer">
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Hero: split layout */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-indigo-50">
        <div className="absolute inset-0 lp-grid-bg" aria-hidden="true" />
        <div className="absolute -top-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-indigo-300/40 blur-3xl lp-blob" aria-hidden="true" />
        <div className="absolute -bottom-32 -left-24 w-[24rem] h-[24rem] rounded-full bg-sky-300/40 blur-3xl lp-blob" style={{ animationDelay: '-6s' }} aria-hidden="true" />
        <div className="absolute top-1/3 left-1/2 w-[18rem] h-[18rem] rounded-full bg-violet-300/30 blur-3xl lp-blob" style={{ animationDelay: '-11s' }} aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid lg:grid-cols-[1.15fr_0.85fr] gap-12 items-center">
          <div className="text-center lg:text-left">
            <span data-reveal="up" className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/90 ring-1 ring-blue-200 text-blue-700 text-xs font-bold shadow-sm">
              <span className="relative flex w-2 h-2" aria-hidden="true">
                <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
              </span>
              <ShieldCheck className="w-3.5 h-3.5" /> {t.hero.badge}
            </span>
            <h1 data-reveal="up" style={{ '--d': '100ms' }} className={`mt-5 font-black tracking-tight text-slate-900 ${lang === 'te' ? 'text-3xl sm:text-5xl leading-snug' : 'text-4xl sm:text-6xl leading-[1.05]'}`}>
              {t.hero.title1}
              <span className="block bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent lp-gradient-text">{t.hero.title2}</span>
            </h1>
            <p data-reveal="up" style={{ '--d': '200ms' }} className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">{t.hero.sub}</p>
            <div data-reveal="up" style={{ '--d': '300ms' }} className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <button
                onClick={onOpenLogin}
                className="group lp-shine px-6 py-3 text-sm font-extrabold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 lp-gradient-bg rounded-xl shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:-translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                {t.hero.cta} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => scrollTo('features')}
                className="px-5 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 bg-white/90 hover:bg-white ring-1 ring-slate-200 hover:ring-indigo-300 rounded-xl hover:-translate-y-0.5 transition-all cursor-pointer"
              >
                {t.hero.more}
              </button>
            </div>
            {/* Mobile highlight chips (visible on small screens where floating chips are hidden) */}
            <div className="flex sm:hidden flex-wrap items-center justify-center gap-2 mt-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> {t.hero.chips[0]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-700">
                ₹ {t.hero.chips[1]}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold text-white">
                <CloudOff className="w-3.5 h-3.5 text-amber-300" /> {t.hero.chips[2]}
              </span>
            </div>
          </div>
          <div data-reveal="zoom" style={{ '--d': '250ms' }} className="relative">
            <div className="absolute inset-0 m-auto w-72 h-72 rounded-full border-2 border-dashed border-indigo-200 lp-spin-slow" aria-hidden="true" />
            <div className="lp-float">
              <PhoneLedger t={t} lang={lang} />
            </div>
            {/* Floating highlight chips around the phone */}
            <div className="hidden sm:flex absolute top-8 -left-2 lg:-left-10 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-emerald-700 shadow-xl shadow-emerald-900/10 ring-1 ring-emerald-100 lp-float-sm">
              <CheckCircle2 className="w-4 h-4" /> {t.hero.chips[0]}
            </div>
            <div className="hidden sm:flex absolute top-1/2 -right-2 lg:-right-8 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[11px] font-bold text-indigo-700 shadow-xl shadow-indigo-900/10 ring-1 ring-indigo-100 lp-float-sm" style={{ animationDelay: '-1.5s' }}>
              <span className="text-base leading-none">₹</span> {t.hero.chips[1]}
            </div>
            <div className="hidden sm:flex absolute bottom-10 -left-4 lg:-left-6 items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-[11px] font-bold text-white shadow-xl lp-float-sm" style={{ animationDelay: '-3s' }}>
              <CloudOff className="w-4 h-4 text-amber-300" /> {t.hero.chips[2]}
            </div>
          </div>
        </div>

        {/* Key numbers */}
        <div className="relative border-y border-slate-200/80 bg-white/70 backdrop-blur">
          <dl className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 divide-x divide-slate-200">
            {t.stats.map((s, i) => (
              <div key={s.label} data-reveal="zoom" style={{ '--d': `${i * 100}ms` }} className="group px-4 py-6 text-center">
                <dt className="sr-only">{s.label}</dt>
                <dd className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-blue-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent lp-gradient-text transition-transform duration-300 group-hover:scale-110">{s.value}</dd>
                <dd className="mt-1 text-xs font-semibold text-slate-500">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Highlight Marquee: Continuous scrolling strip of feature pills */}
      <div className="lp-marquee-wrap relative overflow-hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 lp-gradient-bg text-white py-3.5" aria-hidden="true">
        <div className="lp-marquee flex w-max gap-3">
          {[...highlights, ...highlights].map((h, i) => (
            <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-white/10 ring-1 ring-white/20 px-4 py-1.5 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> {h}
            </span>
          ))}
        </div>
      </div>

      {/* Features: Alternating Feature Rows + Quick-Jump Bar */}
      <section id="features" className="scroll-mt-16">
        <div className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 text-xs font-bold">
            <span className="text-slate-300">
              {lang === 'te' ? 'ప్రతి విభాగానికి నేరుగా వెళ్ళండి:' : 'Jump to capability:'}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {t.sections.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollTo(`feature-${s.id}`)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/15 px-3 py-1 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{s.eyebrow}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {t.sections.map((s, i) => {
          const Visual = VISUALS[s.id];
          const flip = i % 2 === 1;
          return (
            <div key={s.id} id={`feature-${s.id}`} className={`scroll-mt-24 ${i % 2 ? 'bg-slate-50' : 'bg-white'}`}>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
                <div className={flip ? 'lg:order-2' : ''}>
                  <p data-reveal="up" className={`inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest ${ACCENTS[s.id]}`}>
                    <span className="w-6 h-0.5 rounded-full bg-current" aria-hidden="true" />{s.eyebrow}
                  </p>
                  <h2 data-reveal="up" style={{ '--d': '80ms' }} className="mt-2 text-2xl sm:text-3xl font-black text-slate-900 leading-tight">{s.title}</h2>
                  <ul className="mt-6 space-y-3.5">
                    {s.items.map(([title, text], j) => (
                      <li key={title} data-reveal={flip ? 'right' : 'left'} style={{ '--d': `${120 + j * 90}ms` }} className="group flex gap-3 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-100 hover:border-slate-200 hover:shadow-md hover:shadow-slate-200/60 px-3.5 py-2.5 transition-all">
                        <CheckCircle2 className={`w-5 h-5 shrink-0 mt-0.5 transition-transform group-hover:scale-110 ${ACCENTS[s.id]}`} />
                        <div>
                          <p className="text-sm font-bold text-slate-900">{title}</p>
                          <p className="mt-0.5 text-sm text-slate-600 leading-relaxed">{text}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
                <div data-reveal={flip ? 'left' : 'right'} style={{ '--d': '150ms' }} className={`relative ${flip ? 'lg:order-1' : ''}`}>
                  <div className={`absolute inset-0 -m-3 sm:-m-6 rounded-[2rem] bg-gradient-to-br ${BACKDROPS[s.id]} transition-transform duration-500 ${flip ? '-rotate-2' : 'rotate-2'}`} aria-hidden="true" />
                  <div className="relative lp-lift">
                    <Visual t={t} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Run by FinRoute: one compact strip */}
        <div className="bg-white border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="text-lg font-black text-slate-900 text-center lg:text-left">{t.run.title}</h2>
            <div className="mt-6 grid md:grid-cols-3 gap-8">
              {t.run.items.map(([title, text], idx) => {
                const Icon = runIcons[idx];
                return (
                  <div key={title} data-reveal="up" style={{ '--d': `${idx * 120}ms` }} className="group flex gap-3 rounded-2xl p-3 -m-3 hover:bg-amber-50 transition-colors">
                    <span className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{title}</p>
                      <p className="mt-0.5 text-sm text-slate-600 leading-relaxed">{text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Your data: numbered list on dark */}
      <section id="your-data" className="relative overflow-hidden scroll-mt-16 bg-slate-950 text-white">
        <div className="absolute -top-40 right-0 w-[30rem] h-[30rem] rounded-full bg-emerald-500/15 blur-3xl lp-blob" aria-hidden="true" />
        <div className="absolute -bottom-40 -left-20 w-[26rem] h-[26rem] rounded-full bg-indigo-500/20 blur-3xl lp-blob" style={{ animationDelay: '-8s' }} aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div data-reveal="up" className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-400">{t.data.eyebrow}</p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-black leading-tight">{t.data.title}</h2>
            <p className="mt-4 text-slate-300">{t.data.sub}</p>
          </div>
          <ol className="mt-12 grid md:grid-cols-2 gap-x-14 gap-y-10">
            {t.data.principles.map(([title, text], i) => (
              <li key={title} data-reveal="up" style={{ '--d': `${(i % 2) * 120}ms` }} className="group flex gap-5">
                <span className="text-4xl font-black leading-none bg-gradient-to-b from-emerald-300 to-emerald-600 bg-clip-text text-transparent tabular-nums transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">{String(i + 1).padStart(2, '0')}</span>
                <div className="border-l border-white/10 group-hover:border-emerald-400/60 transition-colors pl-5">
                  <p className="font-bold">{title}</p>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          {/* Mobile retention cards */}
          <div data-reveal="up" className="mt-14 md:hidden space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{t.data.table.caption}</p>
            {t.data.table.rows.map(r => (
              <div key={r[0]} className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-1.5">
                <p className="font-bold text-white text-sm">{r[0]}</p>
                <p className="text-xs text-slate-300"><span className="text-slate-400">{t.data.table.head[1]}:</span> {r[1]}</p>
                <p className="text-xs font-semibold text-emerald-300"><span className="text-slate-400 font-normal">{t.data.table.head[2]}:</span> {r[2]}</p>
              </div>
            ))}
          </div>
          {/* Desktop retention table */}
          <div data-reveal="up" className="mt-14 hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <caption className="text-left text-xs font-bold uppercase tracking-widest text-slate-400 pb-3">{t.data.table.caption}</caption>
              <thead className="text-slate-400 border-b border-white/15">
                <tr>{t.data.table.head.map(h => <th key={h} className="py-2.5 pr-6 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                {t.data.table.rows.map(r => (
                  <tr key={r[0]} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 pr-6 font-semibold text-white">{r[0]}</td>
                    <td className="py-3 pr-6">{r[1]}</td>
                    <td className="py-3 pr-6 text-emerald-300 font-semibold">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* How it works: connected timeline */}
      <section id="how-it-works" className="scroll-mt-16 bg-gradient-to-b from-white to-indigo-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div data-reveal="up" className="text-center max-w-3xl mx-auto">
            <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-700">{t.how.eyebrow}</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{t.how.title}</h2>
          </div>
          <ol data-reveal="up" className="relative mt-14 grid lg:grid-cols-4 gap-5 lg:gap-6">
            <div className="hidden lg:block absolute top-5 left-[12.5%] right-[12.5%] h-1 rounded-full bg-gradient-to-r from-blue-400 via-indigo-400 to-violet-400 lp-draw" aria-hidden="true" />
            {t.how.steps.map(([title, text], i) => {
              const selected = activeStep === i;
              return (
                <li
                  key={title}
                  onClick={() => setActiveStep(i)}
                  className={`group relative flex lg:block gap-4 lg:text-center rounded-2xl p-4 transition-all cursor-pointer ${
                    selected
                      ? 'bg-white shadow-xl shadow-indigo-900/10 ring-2 ring-indigo-500'
                      : 'hover:bg-white/70'
                  }`}
                >
                  <span className={`relative z-10 shrink-0 w-10 h-10 lg:mx-auto rounded-full font-black flex items-center justify-center ring-4 ring-white shadow-lg transition-transform duration-300 ${
                    selected
                      ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white scale-110 shadow-indigo-500/30'
                      : 'bg-slate-200 text-slate-700 group-hover:scale-105'
                  }`}>{i + 1}</span>
                  <div className="lg:mt-4">
                    <p className="font-bold text-slate-900">{title}</p>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Questions: two columns */}
      <section id="faq" className="scroll-mt-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid lg:grid-cols-[0.8fr_1.2fr] gap-10">
          <div data-reveal="up">
            <p className="text-xs font-extrabold uppercase tracking-widest text-slate-500">{t.faq.eyebrow}</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{t.faq.title}</h2>
            <a href={WHATSAPP} onClick={() => trackEvent('contact_whatsapp', 'landing')} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800">
              {t.cta.whatsapp} <ChevronRight className="w-4 h-4" />
            </a>
          </div>
          <div data-reveal="up" style={{ '--d': '120ms' }}>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {(showAllFaq ? t.faq.items : t.faq.items.slice(0, 4)).map(([q, a]) => (
                <details key={q} className="group py-1">
                  <summary className="flex items-center justify-between gap-4 py-3.5 cursor-pointer list-none font-bold text-slate-900 hover:text-indigo-700 transition-colors">
                    <span>{q}</span>
                    <span className="shrink-0 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 transition-all duration-300 group-open:rotate-45 group-open:bg-indigo-600 group-open:text-white group-hover:bg-indigo-100">+</span>
                  </summary>
                  <p className="pb-4 pr-10 text-sm text-slate-600 leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
            {t.faq.items.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllFaq(v => !v)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                {showAllFaq
                  ? (lang === 'te' ? 'తక్కువ చూపించు' : 'Show fewer questions')
                  : (lang === 'te' ? `అన్ని ${t.faq.items.length} ప్రశ్నలు చూడండి` : `Show all ${t.faq.items.length} questions`)}
                <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showAllFaq ? '-rotate-90' : 'rotate-90'}`} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Contact form: opens WhatsApp with the details filled in */}
      <section id="contact" className="scroll-mt-16 bg-gradient-to-b from-emerald-50/70 to-white border-t border-emerald-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
          <div data-reveal="left" className="lg:col-span-2 text-center lg:text-left">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">{t.contact.eyebrow}</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{t.contact.title}</h2>
            <p className="mt-3 text-slate-600">{t.contact.sub}</p>
            <ul className="mt-6 space-y-2 text-sm text-slate-700 inline-block text-left">
              {t.contact.points.map(p => (
                <li key={p} className="flex items-start gap-2"><Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />{p}</li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-4">
              <a href="tel:+918978388567" className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 hover:text-emerald-700">
                <Phone className="w-4 h-4 text-emerald-600" /> +91 89783 88567
              </a>
              <a
                href={WHATSAPP}
                onClick={() => trackEvent('contact_whatsapp', 'landing')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.cta.whatsapp}</span>
              </a>
            </div>
          </div>
          <div data-reveal="right" style={{ '--d': '120ms' }} className="lg:col-span-3 rounded-3xl bg-white border border-slate-200 shadow-2xl shadow-emerald-900/10 ring-1 ring-emerald-100 p-5 sm:p-8 hover:shadow-emerald-900/20 transition-shadow duration-500">
            <ContactForm key={lang} c={t.contact} />
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-violet-700 to-fuchsia-700 lp-gradient-bg text-white">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/15 blur-2xl lp-blob" aria-hidden="true" />
        <div className="absolute -left-16 -bottom-24 w-72 h-72 rounded-full bg-sky-300/20 blur-2xl lp-blob" style={{ animationDelay: '-7s' }} aria-hidden="true" />
        <div data-reveal="zoom" className="relative max-w-5xl mx-auto px-4 py-16 sm:py-20 text-center">
          <Sparkles className="w-8 h-8 mx-auto text-amber-300 lp-float-sm" aria-hidden="true" />
          <h2 className="mt-3 text-2xl sm:text-4xl font-black">{t.cta.title}</h2>
          <p className="mt-3 text-blue-100 max-w-2xl mx-auto">{t.cta.sub}</p>
          <div className="mt-8 flex flex-wrap justify-center items-center gap-3">
            <button onClick={onOpenLogin} className="group lp-shine px-6 py-3 bg-white text-indigo-800 hover:-translate-y-0.5 font-extrabold text-sm rounded-xl shadow-xl shadow-black/20 transition-all flex items-center gap-2 cursor-pointer">
              {t.cta.signIn} <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <a href={WHATSAPP} onClick={() => trackEvent('contact_whatsapp', 'landing')} target="_blank" rel="noopener noreferrer" className="group px-6 py-3 border border-white/40 hover:bg-white/15 hover:-translate-y-0.5 font-bold text-sm rounded-xl transition-all flex items-center gap-2">
              {t.cta.whatsapp} <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-3">
            <img src="/finroute_logo.png" alt="FinRoute Logo" className="h-6 w-auto object-contain opacity-80" />
            <span className="font-bold text-slate-700">FinRoute Collect</span>
            <span>• {t.footer.tagline}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button onClick={onOpenLogin} className="text-slate-600 hover:text-blue-600 font-semibold cursor-pointer">{t.footer.login}</button>
            <span>•</span>
            <button type="button" onClick={() => { window.location.hash = '#privacy'; }} className="text-slate-600 hover:text-blue-600 font-semibold cursor-pointer">Privacy Policy</button>
            <span>•</span>
            <button type="button" onClick={() => { window.location.hash = '#terms'; }} className="text-slate-600 hover:text-blue-600 font-semibold cursor-pointer">Terms &amp; Conditions</button>
            <span>•</span>
            <button onClick={onOpenAdmin} className="text-slate-400 hover:text-slate-700 font-mono text-[11px] transition-colors cursor-pointer" title="FinRoute Administrator Gateway">
              finroute-collector
            </button>
            <span>•</span>
            <span>© {new Date().getFullYear()} FinRoute. {t.footer.rights}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
