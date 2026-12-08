import React from 'react';
import { ArrowLeft, ShieldCheck, FileText, Lock, Database, Clock, Scale, PhoneCall } from 'lucide-react';

const EFFECTIVE_DATE = 'December 8, 2026';

const PRIVACY_SECTIONS = [
  {
    icon: ShieldCheck,
    title: '1. Scope & Product Identity',
    points: [
      'This Privacy Policy applies specifically to FinRoute Collect ("we", "our", "the App"), a weekly collection and route ledger application operated by FinRoute.',
      'By creating an operator account or signing into FinRoute Collect, you acknowledge how your account and ledger data are collected, isolated, and protected.',
    ],
  },
  {
    icon: Database,
    title: '2. Data Isolation & What We Collect',
    points: [
      'Operator Account Data (Master Directory): Business name, lender/owner name, email address, phone number, collection day preference, subscription status, and securely hashed password credentials (BCrypt/Argon2 via Supabase Auth — plaintext passwords are never stored).',
      'Borrower & Route Ledger Data (Isolated Tenant Database): Customer names, phone numbers, village routes, loan principal/payable, weekly repayments, adjustments, cash reconciliations, archives, and audit logs (change_log) are stored in your business’s own isolated PostgreSQL database protected by Row-Level Security (RLS).',
      'Security & Operational Telemetry: Login IP rate-limit counters (brute-force protection), active single-device session IDs, sanitized client error reports (no borrower PII), and anonymous landing-page aggregate counts (visit/contact clicks).',
    ],
  },
  {
    icon: Lock,
    title: '3. How We Use & Protect Your Data',
    points: [
      'Zero Selling or Sharing: We never sell, rent, trade, or share borrower records or lender business data with advertisers, credit bureaus, or third-party marketers.',
      'Transport & Browser Security: All traffic uses HTTPS/TLS with HSTS, strict Content-Security-Policy (CSP), server-side JWT verification, and per-IP/per-account login rate limiting.',
      'Offline & PWA Caching Rule: Pending offline edits are stored locally on your device until synced. The PWA Service Worker caches only static app code (HTML, JS, CSS, icons, fonts) and never caches any Supabase database or API responses.',
    ],
  },
  {
    icon: Clock,
    title: '4. Backups, Retention & Your Rights (DPDP Act, 2023)',
    points: [
      'Automated Backups: Nightly snapshots are encrypted in transit/at rest inside private, access-controlled storage (30 daily + 12 monthly rolling backups).',
      'Period Reports: 4-month closed period reports (PDF, CSV, JSON) are stored in your private period-reports bucket and accessed only via short-lived signed URLs.',
      'Your Rights under India’s Digital Personal Data Protection Act, 2023 (DPDP Act) & IT Act, 2000: You have the right to access, correct, export ("My Data" JSON, CSV, PDF), and request deletion of your account and tenant data.',
      'Lender Responsibility as Data Fiduciary: As the operator entering borrower details, you are responsible for informing your borrowers and obtaining any consent required under applicable law.',
    ],
  },
  {
    icon: PhoneCall,
    title: '5. Grievance Redressal & Early Issue Resolution',
    points: [
      'If you notice any unauthorized access, data discrepancy, or privacy concern, contact our Grievance & Support desk immediately so we can investigate and resolve it before it escalates:',
      'Phone / WhatsApp Support: +91 89783 88567 | Website: https://fin-route.site/',
      'We acknowledge privacy or security complaints promptly and aim to resolve verified issues within 7–15 business days.',
    ],
  },
];

const TERMS_SECTIONS = [
  {
    icon: FileText,
    title: '1. Acceptance & Scope of Service',
    points: [
      'These Terms & Conditions govern your use of FinRoute Collect. By signing in or using the application, you agree to these Terms and our Privacy Policy.',
      'FinRoute Collect is a digital bookkeeping and collection-tracking tool for route lenders. FinRoute is NOT a bank, NBFC, payment aggregator, or money-lending entity, and does not disburse loans, hold funds, or process payments.',
    ],
  },
  {
    icon: ShieldCheck,
    title: '2. Explicit Consent & Data Authorization',
    points: [
      'Operator Sign-In Consent: By ticking the consent checkbox and signing in, you explicitly consent to FinRoute Collect recording your login session (including single-device session ID and IP rate-limit security checks), storing your lender/business profile, and processing the ledger records you enter inside your isolated tenant database.',
      'Borrower Consent (Lender Responsibility): You confirm that you have obtained clear, informed consent from your borrowers before recording their names, phone numbers, loan amounts, and repayment histories in the app, and that you will promptly honor any borrower request to update or remove their record.',
      'Consent for Backups, Offline Sync & Telemetry: You consent to automated encrypted nightly backups in private storage, local device Outbox queuing for offline use, and anonymous crash/usage telemetry (without borrower PII) to keep the service reliable.',
      'Withdrawal of Consent: You may withdraw your consent at any time by exporting your records ("My Data" JSON, CSV, or PDF) and requesting account & tenant database deletion through FinRoute Support (+91 89783 88567), subject to statutory retention obligations.',
    ],
  },
  {
    icon: Scale,
    title: '3. Lawful Use & Operator Responsibilities',
    points: [
      'You are solely responsible for complying with all applicable Indian central and state money-lending laws, licensing requirements, interest-rate limits, and fair collection practices.',
      'You agree not to use FinRoute Collect for unlawful, fraudulent, or harassing activities, and not to attempt unauthorized access, scraping, or bypassing rate limits and security controls.',
    ],
  },
  {
    icon: Lock,
    title: '4. Account Security & Single-Device Session Rule',
    points: [
      'You must keep your login credentials confidential and use a strong password. You are responsible for all entries made under your account.',
      'To prevent conflicting edits on shared routes, only one active device session is permitted per operator login at a time. Signing in on a new device or clicking "End Session" from Admin terminates the previous session.',
    ],
  },
  {
    icon: Database,
    title: '5. Offline Sync, Period Closing & Data Accuracy',
    points: [
      'Offline edits are queued in your device’s Outbox and must be synced once internet connectivity returns. Do not clear browser/app storage while unsent changes are pending.',
      'Before closing a 4-month ledger period, you must ensure all pending changes are synced and verify totals. Once closed, a period is locked against edits to preserve financial integrity.',
      'While automated nightly backups are maintained, you are encouraged to periodically download your own local copy using "My Data", PDF, or CSV exports.',
    ],
  },
  {
    icon: ShieldCheck,
    title: '6. Liability, Governing Law & Dispute Resolution',
    points: [
      'FinRoute Collect is provided on an "as-is" and "as-available" basis. FinRoute is not liable for borrower defaults, cash-handling errors, or disputes between lenders and borrowers.',
      'Early Resolution First: Before initiating any formal legal claim, both parties agree to contact FinRoute Support (+91 89783 88567) in writing and allow 15–30 days for good-faith resolution.',
      'Governing Law: These Terms are governed by the laws of India, including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023.',
    ],
  },
];

export default function LegalScreen({ initialTab = 'privacy', onBack, onSwitchTab }) {
  const isTerms = initialTab === 'terms';
  const sections = isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <img src="/finroute_logo.png" alt="FinRoute Logo" className="h-7 w-auto object-contain hidden sm:block" />
            <span className="text-sm font-extrabold text-slate-900">FinRoute Collect Legal</span>
          </div>

          <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => onSwitchTab?.('privacy')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                !isTerms ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitchTab?.('terms')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                isTerms ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white shadow-md">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
            FinRoute Collect • Effective {EFFECTIVE_DATE}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {isTerms ? 'Terms & Conditions' : 'Privacy Policy'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-2 max-w-2xl">
            {isTerms
              ? 'Clear rules on ledger software usage, operator responsibilities, offline sync, and early dispute resolution.'
              : 'How FinRoute Collect isolates your business database, secures borrower records, and protects your privacy.'}
          </p>
        </div>

        <div className="space-y-4">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <section key={sec.title} className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-3">
                  <Icon className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>{sec.title}</span>
                </h2>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-600 leading-relaxed list-disc pl-5">
                  {sec.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
