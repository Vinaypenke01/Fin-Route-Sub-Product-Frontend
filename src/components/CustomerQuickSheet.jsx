import React, { useEffect, useState } from 'react';
import { X, Phone, MessageCircle, ArrowRightLeft, Archive, Trash2, Calendar, User } from 'lucide-react';
import { formatINR, formatDecimalINR, getCustomerTotalPaid, getCustomerBalance, getCustomerStatus } from '../utils/formatters';
import { t } from '../utils/translations';

export default function CustomerQuickSheet({
  customer,
  villageName = '',
  villages = [],
  onClose,
  onMoveToVillage,
  onOpenRenew,
  onDelete,
  language = 'en'
}) {
  const [targetVillageRowId, setTargetVillageRowId] = useState('');

  useEffect(() => {
    if (!customer) return undefined;
    setTargetVillageRowId('');
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [customer, onClose]);

  if (!customer) return null;

  const totalPaid = getCustomerTotalPaid(customer);
  const balance = getCustomerBalance(customer);
  const status = getCustomerStatus(customer);
  const digits = String(customer.phone || '').replace(/[^0-9]/g, '');
  const canCall = digits.length >= 7;
  const canWhatsApp = digits.length >= 10;

  const waHref = canWhatsApp
    ? `https://wa.me/91${digits.slice(-10)}?text=${encodeURIComponent(
        t('whatsapp.paymentReminder', language, {
          name: customer.name || 'Customer',
          amount: formatINR(balance > 0 ? Math.min(balance, 500) : 0),
          balance: formatINR(balance)
        })
      )}`
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={customer.name || customer.id}
      onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
    >
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-telugu font-extrabold text-slate-900 text-base truncate">{customer.name || customer.id}</h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs">
                <span className="font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{customer.id}</span>
                {villageName && (
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold font-telugu">
                    🏡 {villageName}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  status === 'Paid Off'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {status === 'Paid Off' ? t('status.paidOff', language) : t('status.active', language)}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Grid */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">{t('kpis.originalAmount', language)}</div>
            <div className="text-sm font-extrabold text-slate-900 mt-0.5">
              {formatDecimalINR(customer.originalAmount ?? customer.disbursed)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-[10px] font-bold uppercase text-slate-500">{t('kpis.totalPayable', language)}</div>
            <div className="text-sm font-extrabold text-indigo-700 mt-0.5">
              {formatDecimalINR(customer.disbursed)}
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
            <div className="text-[10px] font-bold uppercase text-emerald-700">{t('table.paid', language)}</div>
            <div className="text-sm font-extrabold text-emerald-700 mt-0.5">
              {formatDecimalINR(totalPaid)}
            </div>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50/50 p-3">
            <div className="text-[10px] font-bold uppercase text-red-700">{t('table.balance', language)}</div>
            <div className="text-sm font-extrabold text-red-600 mt-0.5">
              {formatDecimalINR(balance)}
            </div>
          </div>
        </div>

        {/* Issue Date & Phone Actions */}
        <div className="rounded-xl border border-slate-200 p-3 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> {t('table.disbursedDate', language)}
            </span>
            <span className="font-bold text-slate-900">{customer.disbursedDate || '—'}</span>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Phone className="w-3.5 h-3.5 text-slate-400" /> {t('table.phone', language)}
            </span>
            <span className="font-bold text-slate-900">{customer.phone || '—'}</span>
          </div>

          {(canCall || canWhatsApp) && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {canCall && (
                <a
                  href={`tel:${digits}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{language === 'te' ? 'కాల్ చేయండి' : 'Call'}</span>
                </a>
              )}
              {canWhatsApp && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* 1-Click Move to Village */}
        {villages.length > 0 && onMoveToVillage && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2 text-xs">
            <label className="block font-bold text-indigo-900 flex items-center gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600" />
              <span>{language === 'te' ? 'మరొక గ్రామానికి మార్చండి' : 'Move to Village'}</span>
            </label>
            <div className="flex items-center gap-2">
              <select
                value={targetVillageRowId}
                onChange={(e) => setTargetVillageRowId(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-indigo-200 font-semibold font-telugu text-slate-800 focus:outline-none"
              >
                <option value="">{language === 'te' ? 'గ్రామం ఎంచుకోండి...' : 'Choose village...'}</option>
                <option value="__top__">{language === 'te' ? 'జాబితా పైభాగానికి (General)' : 'Top of list (General)'}</option>
                {villages.map(v => (
                  <option key={v.rowId} value={v.rowId}>🏡 {v.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!targetVillageRowId}
                onClick={() => {
                  if (!targetVillageRowId) return;
                  onMoveToVillage(customer._rowId, targetVillageRowId);
                  onClose?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {language === 'te' ? 'మార్చు' : 'Move'}
              </button>
            </div>
          </div>
        )}

        {/* Quick Actions Footer */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onOpenRenew?.(customer);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-xs font-bold cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{t('actions.archiveRenew', language)}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose?.();
              onDelete?.(customer._rowId, customer.name);
            }}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('actions.delete', language)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
