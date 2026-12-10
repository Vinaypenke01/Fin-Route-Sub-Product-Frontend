import React, { useState } from 'react';
import { AlertTriangle, MessageCircle, X } from 'lucide-react';
import { getPlanExpiryStatus, toIsoDate } from '../utils/planExpiry';

const SUPPORT_WHATSAPP_BASE = 'https://wa.me/918978388567?text=';

/**
 * Non-intrusive renewal alert banner shown to lenders starting 3 days before
 * their plan_end_date (and if past the end date).
 */
export default function PlanExpiryBanner({ planEndDate, businessName = '', email = '', language = 'en' }) {
  const status = getPlanExpiryStatus(planEndDate);
  const todayKey = email ? `FINROUTE_PLAN_DISMISS_${email.toLowerCase()}_${toIsoDate(new Date())}` : '';
  const [dismissedToday, setDismissedToday] = useState(() => {
    if (!todayKey) return false;
    try {
      return localStorage.getItem(todayKey) === '1';
    } catch {
      return false;
    }
  });

  if (status.state !== 'expiring_soon' && status.state !== 'expired') return null;
  if (status.state === 'expiring_soon' && dismissedToday) return null;

  const isTe = language === 'te';
  const isExpired = status.state === 'expired';
  const isToday = status.daysLeft === 0;

  let message = '';
  if (isExpired) {
    message = isTe
      ? `మీ FinRoute Collect ప్లాన్ ${status.formattedDate} తో ముగిసింది. కొనసాగించడానికి దయచేసి FinRoute సపోర్ట్‌ను సంప్రదించి రెన్యూ చేయండి.`
      : `Your FinRoute Collect plan ended on ${status.formattedDate}. Please contact FinRoute support to renew your plan.`;
  } else if (isToday) {
    message = isTe
      ? `మీ FinRoute Collect ప్లాన్ ఈరోజు (${status.formattedDate}) ముగుస్తోంది. అంతరాయం లేకుండా ఉండటానికి త్వరగా రెన్యూ చేయండి.`
      : `Your FinRoute Collect plan is closing today (${status.formattedDate}). Please renew soon to avoid any interruption.`;
  } else {
    message = isTe
      ? `మీ FinRoute Collect ప్లాన్ మరో ${status.daysLeft} రోజుల్లో (${status.formattedDate}) ముగుస్తోంది. దయచేసి FinRoute సపోర్ట్‌ను సంప్రదించి రెన్యూ చేయండి.`
      : `Your FinRoute Collect plan is closing in ${status.daysLeft} day${status.daysLeft === 1 ? '' : 's'} (ends ${status.formattedDate}). Please contact FinRoute support to renew.`;
  }

  const renewText = encodeURIComponent(
    `Hello FinRoute Support, I would like to renew my FinRoute Collect plan for ${businessName || email || 'my business'} (End date: ${status.formattedDate}).`
  );

  const handleDismissToday = () => {
    setDismissedToday(true);
    if (todayKey) {
      try { localStorage.setItem(todayKey, '1'); } catch { /* ignore */ }
    }
  };

  return (
    <div
      role="alert"
      className={`mx-4 sm:mx-6 mt-3 rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs shadow-2xs ${
        isExpired
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}
    >
      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
        <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${isExpired ? 'text-red-600' : 'text-amber-600'}`} />
        <span className="font-semibold leading-snug">{message}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={`${SUPPORT_WHATSAPP_BASE}${renewText}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white transition-colors ${
            isExpired ? 'bg-red-600 hover:bg-red-700' : 'bg-amber-600 hover:bg-amber-700'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{isTe ? 'రెన్యూ చేయండి' : 'Renew Now'}</span>
        </a>

        {!isExpired && (
          <button
            type="button"
            onClick={handleDismissToday}
            className="p-1 rounded-lg hover:bg-amber-100 text-amber-700 transition-colors cursor-pointer"
            title={isTe ? 'ఈరోజుకు మూసివేయండి' : 'Dismiss for today'}
            aria-label="Dismiss for today"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
