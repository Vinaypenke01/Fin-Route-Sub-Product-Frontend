import React from 'react';
import {
  Shield,
  Database,
  Lock,
  ArrowRight,
  CheckCircle2,
  Smartphone,
  BarChart3,
  Check,
  ChevronRight,
  RefreshCw,
  Sparkles,
  History,
  DatabaseBackup,
  CloudOff,
  KeyRound,
  CalendarRange,
  Languages,
  MapPin,
  FileDown,
  Wrench,
  Activity,
  UserX,
  Eye,
  HardDrive,
  ScrollText,
  Gauge,
  HelpCircle,
} from 'lucide-react';

// Every statement on this page describes what the product actually does.
// Keep it that way when features change (see README "Features").

const FEATURE_GROUPS = [
  {
    title: 'Sunday collections',
    tone: 'blue',
    items: [
      { icon: MapPin, title: 'Village-wise weekly ledger', text: 'Customers grouped by village in your route order, one column per Sunday. Week dates fill in automatically (+7 days), and customers who join later are blocked for the weeks before they joined.' },
      { icon: Languages, title: 'Telugu and English', text: 'Names and villages in Telugu script, the whole app switchable between English and తెలుగు, and exports that open correctly in Excel.' },
      { icon: BarChart3, title: 'Balances worked out for you', text: 'Paid, balance and Paid Off / Active status for every customer, plus totals for the route, capital given out and balance due, updated as you type.' },
      { icon: RefreshCw, title: 'Loan renewals and archive', text: 'Renew a loan and the old cycle stays visible (struck through) while the new balance starts fresh. Finished loans move to the Loan Archive and can be restored.' },
      { icon: Gauge, title: 'Weekly cash settlement', text: 'Opening cash, collections, expenses, new loans given and salaries for every week. Net cash in hand rolls into the next week automatically.' },
      { icon: FileDown, title: 'PDF and Excel reports', text: 'A landscape PDF ledger with the cash settlement, and a CSV for Excel (Telugu-safe, protected against formula tricks). The PDF tool loads only when you ask for a report.' },
    ],
  },
  {
    title: 'Nothing gets lost',
    tone: 'emerald',
    items: [
      { icon: CloudOff, title: 'Works when the signal drops', text: 'Every change is saved on the phone first, then sent to your database in order and retried until the server confirms it. The screen shows "All changes saved" or how many are waiting.' },
      { icon: History, title: 'Change history', text: 'The database itself records every change: what it was, what it became, who changed it and when. Operators can search it under History; nobody can edit it.' },
      { icon: DatabaseBackup, title: 'Nightly backups', text: 'A full copy of every business database is taken every night and kept: the last 30 days, plus one per month for 12 months.' },
      { icon: HardDrive, title: 'Download your data anytime', text: '"My data" downloads your complete ledger as one file in one click, in the same format as the backups, so it can be restored.' },
    ],
  },
  {
    title: '4-month ledger periods',
    tone: 'indigo',
    items: [
      { icon: CalendarRange, title: 'Close a period, start fresh', text: 'Every 4 months the app reminds you to close the period. You review the totals, the cash and every customer, tick "I have checked these figures", and the screen starts again from the next week.' },
      { icon: Lock, title: 'Closed weeks are locked', text: 'The database refuses changes to a closed period, so a saved report can never disagree with the ledger. A mistake found later is fixed with a correction in the current week, with a reason.' },
      { icon: ScrollText, title: 'Reports kept for good', text: 'Each closed period is saved as a PDF (same design as Download PDF), a spreadsheet and a data file, in private storage, and listed under Periods by month.' },
      { icon: Database, title: 'Stays small and fast', text: 'Old payment detail is folded into each customer\'s total after three periods, so the database stays small. Balances never change, and the weekly cash book is never deleted.' },
    ],
  },
  {
    title: 'Security and access',
    tone: 'rose',
    items: [
      { icon: Database, title: 'A private database per business', text: 'Every business gets its own separate database project. No other business shares its tables or can see its rows.' },
      { icon: Shield, title: 'Locked to signed-in operators', text: 'The database rejects anyone who is not your signed-in operator. The public app key alone can read or write nothing. Passwords are never stored in the browser.' },
      { icon: Smartphone, title: 'One device at a time', text: 'While an account is open on one phone, a second device is refused, so two people never overwrite each other. Logging out frees it at once; a closed app frees it after 5 minutes.' },
      { icon: KeyRound, title: 'Strong passwords', text: 'At least 10 characters, weak old passwords must be changed at the next login, repeated wrong attempts lock the account for a while, and operators can change their own password.' },
      { icon: UserX, title: 'Lost phone? End the session', text: 'Your FinRoute administrator can end a session remotely; the phone is signed out within a minute and its database access is cancelled immediately.' },
    ],
  },
  {
    title: 'Run by FinRoute for you',
    tone: 'amber',
    items: [
      { icon: Wrench, title: 'Guided setup', text: 'New businesses are set up with a step-by-step guide, so every database gets the same protections and updates.' },
      { icon: Activity, title: 'Health watched automatically', text: 'Databases are kept awake and checked automatically. App errors are reported with personal details removed, and database size is watched with warnings well before any limit.' },
      { icon: Eye, title: 'Clear support tools', text: 'The administrator can see each business\'s database version and size, active sessions, backups and period reports, and can restore from a backup if ever needed.' },
    ],
  },
];

const TONES = {
  blue: { chip: 'text-blue-700 bg-blue-50 border-blue-200', icon: 'bg-blue-100 text-blue-600', hover: 'hover:border-blue-300' },
  emerald: { chip: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: 'bg-emerald-100 text-emerald-600', hover: 'hover:border-emerald-300' },
  indigo: { chip: 'text-indigo-700 bg-indigo-50 border-indigo-200', icon: 'bg-indigo-100 text-indigo-600', hover: 'hover:border-indigo-300' },
  rose: { chip: 'text-rose-700 bg-rose-50 border-rose-200', icon: 'bg-rose-100 text-rose-600', hover: 'hover:border-rose-300' },
  amber: { chip: 'text-amber-800 bg-amber-50 border-amber-200', icon: 'bg-amber-100 text-amber-700', hover: 'hover:border-amber-300' },
};

const DATA_PRINCIPLES = [
  { title: 'Your data belongs to your business', text: 'Your customers, payments and cash records sit in a database set up only for your business. You can download all of it at any time, and every closed period comes with a PDF, a spreadsheet and a data file.' },
  { title: 'Kept apart, and locked', text: 'One business can never see another\'s records. The database itself checks that the request comes from your signed-in operator, so a leaked app link or key is useless on its own.' },
  { title: 'Saved twice before it counts', text: 'A change is kept on the phone until your database confirms it. On top of that come nightly backups (30 daily, 12 monthly) and the period reports, which are never deleted automatically.' },
  { title: 'Every change leaves a trace', text: 'The database records who changed what and when, and closed periods cannot be edited. Corrections are added openly, with a reason, instead of quietly changing old numbers.' },
  { title: 'Only what is needed', text: 'The ledger stores what a collection business needs: names, villages, phone numbers, loan amounts, payments and cash. App error reports have names, phone numbers and amounts removed before they are sent.' },
  { title: 'Kept small on purpose', text: 'Closing periods keeps the live database lean (around 25–35 MB for 200 customers), so the app stays fast on a phone and well inside storage limits, without losing any balance or report.' },
];

const STEPS = [
  { title: 'Collect on Sunday', text: 'Open the route, tap each customer\'s cell and enter the amount. It is saved on the phone at once, even without signal.' },
  { title: 'It reaches your database', text: 'As soon as there is a connection, changes go to your private database in order. "All changes saved" confirms it.' },
  { title: 'Settle the cash', text: 'Enter expenses, new loans and salaries. Net cash in hand is worked out and carried into next Sunday.' },
  { title: 'Close every 4 months', text: 'Review the period, close it, and its reports are saved for good. The screen starts fresh from the next week.' },
];

const FAQ = [
  { q: 'What happens if there is no internet in the village?', a: 'Keep collecting. Every entry is stored on the phone and sent automatically, in the right order, once the signal is back. The screen shows how many changes are still waiting.' },
  { q: 'Can two collectors use the same account at once?', a: 'No. One account works on one device at a time, so entries can never overwrite each other. Logging out frees the account immediately.' },
  { q: 'What if a phone is lost or stolen?', a: 'Ask your FinRoute administrator to end the session. The phone is signed out within a minute and can no longer reach your data. Change the password afterwards.' },
  { q: 'I found a mistake in an old week. Can I fix it?', a: 'In the open period, just edit the cell; History keeps the old value. In a closed period, add a correction in the current week with a reason. It updates the balance and shows in the next report.' },
  { q: 'How long are records kept?', a: 'Period reports (PDF, spreadsheet and data file) are kept permanently. Full backups are kept for 30 days plus one per month for a year. Change history is kept for two years.' },
  { q: 'Can I get all my data out?', a: 'Yes. "My data" downloads the complete ledger in one click, and Download PDF / Export CSV give readable reports of the current period at any time.' },
  { q: 'Does it work in Telugu?', a: 'Yes. Customer names and villages can be written in Telugu, the app can be switched to తెలుగు, and the PDF and Excel exports keep the Telugu text intact.' },
];

export default function LandingPage({ onOpenLogin, onOpenAdmin }) {
  const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* 1. Header Bar */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <a
              href="https://fin-route.site/"
              target="_blank"
              rel="noopener noreferrer"
              className="block hover:opacity-90 transition-opacity shrink-0"
            >
              <img
                src="/finroute_logo.png"
                alt="FinRoute Logo"
                className="h-8 sm:h-9 w-auto object-contain"
              />
            </a>
            <div className="h-5 w-[1px] bg-slate-200 hidden sm:block shrink-0" />
            <div className="hidden sm:flex items-center gap-1.5">
              <span className="font-extrabold text-base text-slate-900 tracking-tight">FinRoute</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Collect 2.0
              </span>
            </div>
          </div>

          {/* Navigation Links & Actions */}
          <div className="flex items-center gap-2 sm:gap-4">
            <nav className="hidden md:flex items-center gap-1 text-xs font-semibold text-slate-600" aria-label="Page sections">
              {[['features', 'Features'], ['your-data', 'Your data'], ['how-it-works', 'How it works'], ['faq', 'Questions']].map(([id, label]) => (
                <button key={id} type="button" onClick={() => scrollTo(id)} className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-900 cursor-pointer">
                  {label}
                </button>
              ))}
            </nav>

            <button
              onClick={onOpenLogin}
              className="px-4 py-1.5 whitespace-nowrap text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer hover:shadow-blue-500/20"
            >
              <span>Partner Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative pt-12 pb-16 sm:pt-16 sm:pb-20 overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-100 border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold mb-6 shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>A private database for every business • Telugu &amp; English</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight sm:leading-none">
            The Sunday Collection <br />
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-800 bg-clip-text text-transparent">
              Ledger for Microfinance Routes
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-sm sm:text-base lg:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed font-normal">
            Record weekly payments village by village, see every balance instantly, settle the week&apos;s cash, and close each 4-month period with a report you can keep. Your records stay in your own private database, saved on the phone first so nothing is lost when the signal drops.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={onOpenLogin}
              className="px-6 py-3 text-sm font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-600/20 hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-98"
            >
              <span>Open Collection Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => scrollTo('features')}
              className="px-5 py-3 text-sm font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl shadow-2xs transition-all cursor-pointer"
            >
              See all features
            </button>
          </div>

          {/* Quick Pillars */}
          <div className="mt-10 pt-6 border-t border-slate-200/60 flex flex-wrap justify-center items-center gap-5 sm:gap-8 text-xs text-slate-600 font-semibold">
            {['Your own private database', 'Saves even without signal', 'One device at a time', 'Nightly backups and period reports'].map(t => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{t}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive Route Ledger Showcase (Mockup) */}
      <section className="py-12 bg-slate-100/60 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6">
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full uppercase tracking-wider">
              Live Product Experience
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
              Intuitive, Lightning-Fast Field Ledger UI
            </h2>
          </div>

          {/* Mock Window Container */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden">
            {/* Window Title Bar */}
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs font-bold text-slate-700">
                  FinRoute Collect — Route 1 (Sunday Ledger)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> PostgreSQL Live Sync
                </span>
              </div>
            </div>

            {/* KPI Deck Mockup */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-4 bg-slate-50/50 border-b border-slate-200/80">
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Original Amount</span>
                <div className="text-base font-black text-slate-900 mt-0.5">₹8,45,000</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-indigo-600 uppercase">Total Payable</span>
                <div className="text-base font-black text-indigo-700 mt-0.5">₹9,30,000</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-emerald-600 uppercase">Total Collected</span>
                <div className="text-base font-black text-emerald-700 mt-0.5">₹6,20,000</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-amber-600 uppercase">Remaining Balance</span>
                <div className="text-base font-black text-amber-700 mt-0.5">₹3,10,000</div>
              </div>
              <div className="bg-white p-3 rounded-xl border border-blue-200 bg-blue-50/30 shadow-2xs col-span-2 sm:col-span-1">
                <span className="text-[10px] font-bold text-blue-700 uppercase">Rolling Net Cash</span>
                <div className="text-base font-black text-blue-900 mt-0.5">₹48,500</div>
              </div>
            </div>

            {/* Ledger Table Mockup */}
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                  <tr>
                    <th className="px-3 py-2 w-12 text-center">#</th>
                    <th className="px-3 py-2">Customer (Telugu & English)</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2 text-right">Payable</th>
                    <th className="px-3 py-2 text-center">W1 (01/10)</th>
                    <th className="px-3 py-2 text-center">W2 (08/10)</th>
                    <th className="px-3 py-2 text-center">W3 (15/10)</th>
                    <th className="px-3 py-2 text-center">W4 (22/10)</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                    <th className="px-3 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {/* Village / Route Divider */}
                  <tr className="bg-blue-50/70 border-y border-blue-100 font-bold text-blue-900">
                    <td colSpan="10" className="px-4 py-2">
                      📍 ROUTE 1 (రూట్ 1) — Field Collections
                    </td>
                  </tr>

                  {/* Customer Row 1 */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-center text-slate-400 font-mono">1</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">శ్రీను</div>
                      <div className="text-[10px] text-slate-500 font-mono">CUST-1 • Srinu</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">9848022338</td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">₹10,000</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,000 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,000 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,000 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-400 font-mono text-[10px]">
                        -
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-amber-600 font-mono">₹7,000</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Active
                      </span>
                    </td>
                  </tr>

                  {/* Customer Row 2 */}
                  <tr className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 text-center text-slate-400 font-mono">2</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">శ్రీను</div>
                      <div className="text-[10px] text-slate-500 font-mono">CUST-2 • Srinu</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">9988776655</td>
                    <td className="px-3 py-2.5 text-right font-bold text-slate-900">₹15,000</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,500 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,500 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,500 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold text-[10px]">
                        ₹1,500 ✓
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-emerald-700 font-mono">₹0</td>
                    <td className="px-3 py-2.5 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        Paid Off
                      </span>
                    </td>
                  </tr>

                  {/* Cash Settlement Summary Row */}
                  <tr className="bg-slate-50 font-bold border-t-2 border-slate-200 text-slate-900">
                    <td colSpan="4" className="px-3 py-2 text-right">
                      Weekly Collections Total:
                    </td>
                    <td className="px-3 py-2 text-center text-emerald-700 font-mono">₹2,500</td>
                    <td className="px-3 py-2 text-center text-emerald-700 font-mono">₹2,500</td>
                    <td className="px-3 py-2 text-center text-emerald-700 font-mono">₹2,500</td>
                    <td className="px-3 py-2 text-center text-emerald-700 font-mono">₹1,500</td>
                    <td colSpan="2" className="px-3 py-2 text-right text-blue-700 font-mono">
                      Net: ₹9,000
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Footer Bar */}
            <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Saved on the phone first, then to your private database
              </span>
              <a
                href="https://wa.me/918978388567?text=Hello!%20I%20am%20interested%20in%20FinRoute%20Collect.%20I%20would%20like%20to%20launch%20the%20live%20system%20for%20our%20collection%20routes."
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                title="Contact via WhatsApp (+91 8978388567) to Launch Live System"
              >
                <span>Launch Live System</span>
                <ChevronRight className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Features, grouped */}
      <section id="features" className="py-16 sm:py-20 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full uppercase tracking-wider">
              What you get
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Everything a collection route needs, in one ledger
            </h2>
            <p className="mt-3 text-slate-600 text-sm">
              Built for field collectors on a phone and owners who need numbers they can trust.
            </p>
          </div>

          <div className="space-y-12">
            {FEATURE_GROUPS.map(group => {
              const tone = TONES[group.tone];
              return (
                <div key={group.title}>
                  <h3 className="mb-4">
                    <span className={`text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider border ${tone.chip}`}>{group.title}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {group.items.map(({ icon: Icon, title, text }) => (
                      <div key={title} className={`p-5 rounded-2xl bg-slate-50 border border-slate-200/90 ${tone.hover} hover:shadow-md transition-all`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${tone.icon}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mb-1.5">{title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. How we treat your data */}
      <section id="your-data" className="py-16 sm:py-20 bg-slate-900 text-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-[11px] font-bold text-emerald-300 bg-emerald-400/10 border border-emerald-400/30 px-3 py-1 rounded-full uppercase tracking-wider">
              Your data
            </span>
            <h2 className="text-2xl sm:text-3xl font-black mt-2">How we think about your records</h2>
            <p className="mt-3 text-slate-300 text-sm">
              A collection business runs on trust: in the numbers, and in who can see them. These are the rules the product is built around.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DATA_PRINCIPLES.map((p, i) => (
              <div key={p.title} className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-400/15 text-emerald-300 text-xs font-black flex items-center justify-center">{i + 1}</span>
                  <h3 className="text-sm font-bold">{p.title}</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>

          {/* Retention at a glance */}
          <div className="mt-10 overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-xs text-left">
              <caption className="sr-only">How long each kind of record is kept</caption>
              <thead className="bg-white/5 text-slate-300">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Record</th>
                  <th className="px-4 py-2.5 font-semibold">Where it is kept</th>
                  <th className="px-4 py-2.5 font-semibold">How long</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-slate-200">
                <tr><td className="px-4 py-2.5 font-semibold">Current period ledger</td><td className="px-4 py-2.5">Your private database</td><td className="px-4 py-2.5">Until the period is closed and 3 more periods have passed</td></tr>
                <tr><td className="px-4 py-2.5 font-semibold">Customer balances and weekly cash book</td><td className="px-4 py-2.5">Your private database</td><td className="px-4 py-2.5">Always (never deleted)</td></tr>
                <tr><td className="px-4 py-2.5 font-semibold">Period reports (PDF, spreadsheet, data file)</td><td className="px-4 py-2.5">Private storage, with a copy in the backups</td><td className="px-4 py-2.5">Permanently</td></tr>
                <tr><td className="px-4 py-2.5 font-semibold">Full backups</td><td className="px-4 py-2.5">FinRoute backup storage (private)</td><td className="px-4 py-2.5">30 daily + 12 monthly</td></tr>
                <tr><td className="px-4 py-2.5 font-semibold">Change history</td><td className="px-4 py-2.5">Your private database</td><td className="px-4 py-2.5">2 years</td></tr>
                <tr><td className="px-4 py-2.5 font-semibold">Unsent changes</td><td className="px-4 py-2.5">The phone, until the database confirms them</td><td className="px-4 py-2.5">Until sent</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 6. How a week works */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-slate-50 border-b border-slate-200 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full uppercase tracking-wider">
              How it works
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">From Sunday collection to a closed period</h2>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <span className="w-8 h-8 rounded-full bg-indigo-600 text-white text-sm font-black flex items-center justify-center mb-3">{i + 1}</span>
                <h3 className="text-sm font-bold text-slate-900 mb-1.5">{s.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 7. Common questions */}
      <section id="faq" className="py-16 sm:py-20 bg-white scroll-mt-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-3 py-1 rounded-full uppercase tracking-wider">
              Questions
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">Common questions</h2>
          </div>
          <div className="space-y-2">
            {FAQ.map(item => (
              <details key={item.q} className="group rounded-xl border border-slate-200 bg-slate-50 open:bg-white open:shadow-sm">
                <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer list-none text-sm font-bold text-slate-900">
                  <span className="flex items-center gap-2"><HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />{item.q}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-open:rotate-90" />
                </summary>
                <p className="px-4 pb-4 pl-10 text-xs text-slate-600 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Bottom Call to Action */}
      <section className="py-14 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl font-black">
            Ready to move your routes off paper and spreadsheets?
          </h2>
          <p className="mt-3 text-sm text-blue-100 max-w-2xl mx-auto">
            Talk to FinRoute to set up your private database, or sign in if your business already has an account.
          </p>

          <div className="mt-8 flex flex-wrap justify-center items-center gap-3">
            <button
              onClick={onOpenLogin}
              className="px-6 py-3 bg-white text-blue-800 hover:bg-blue-50 font-extrabold text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
            >
              <span>Partner Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="https://wa.me/918978388567?text=Hello!%20I%20am%20interested%20in%20FinRoute%20Collect%20for%20our%20collection%20routes."
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-transparent border border-white/40 hover:bg-white/10 font-bold text-sm rounded-xl transition-all flex items-center gap-2"
            >
              <span>Contact on WhatsApp</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="mt-auto border-t border-slate-200 py-8 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/finroute_logo.png"
              alt="FinRoute Logo"
              className="h-6 w-auto object-contain opacity-80"
            />
            <span className="font-bold text-slate-700">FinRoute Collect</span>
            <span>• Microfinance &amp; Weekly Route Ledger</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onOpenLogin}
              className="text-slate-600 hover:text-blue-600 font-semibold cursor-pointer"
            >
              Partner Login
            </button>
            <span>•</span>
            <button
              onClick={onOpenAdmin}
              className="text-slate-400 hover:text-slate-700 font-mono text-[11px] transition-colors cursor-pointer"
              title="FinRoute Administrator Gateway"
            >
              finroute-collector
            </button>
            <span>•</span>
            <span>© {new Date().getFullYear()} FinRoute. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
