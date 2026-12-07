import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Calendar, CornerDownLeft, CheckCircle2, Info, Sparkles } from 'lucide-react';
import { formatINR, formatDecimalINR, getCustomerBalance, getCustomerStatus } from '../utils/formatters';
import { t } from '../utils/translations';

function QuickPaymentCard({
  cust,
  week,
  prevWeek,
  index,
  onSavePayment,
  onFocusNext,
  onOpenCustomerSheet,
  onOpenRenewCustomer,
  inputRefCallback,
  language
}) {
  const currentPaidForWeek = Number(cust.payments?.[week?.id]) || 0;
  const prevWeekAmount = prevWeek ? (Number(cust.payments?.[prevWeek.id]) || 0) : 0;
  const [val, setVal] = useState(currentPaidForWeek === 0 ? '' : String(currentPaidForWeek));

  useEffect(() => {
    const next = Number(cust.payments?.[week?.id]) || 0;
    setVal(next === 0 ? '' : String(next));
  }, [cust.payments, week?.id]);

  const balance = getCustomerBalance(cust);
  const status = getCustomerStatus(cust);
  const isPaidOff = status === 'Paid Off';

  const commit = (rawValue) => {
    if (!week) return;
    const num = Number(rawValue) || 0;
    if (num !== currentPaidForWeek) {
      onSavePayment(cust._rowId, week.id, num);
    }
  };

  const applyQuickAmount = (amount) => {
    setVal(String(amount));
    commit(amount);
    onFocusNext(index);
  };

  // Balance before this week's entry so "Clear Balance" sets exact full payoff for this week
  const balanceBeforeThisWeek = balance + currentPaidForWeek;

  return (
    <div className={`rounded-xl border p-3 sm:p-3.5 bg-white shadow-2xs transition-colors ${currentPaidForWeek > 0 ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenCustomerSheet?.(cust)}
              className="text-left font-telugu font-bold text-sm text-slate-900 hover:text-blue-700 truncate cursor-pointer inline-flex items-center gap-1"
              title={language === 'te' ? 'కస్టమర్ వివరాలు చూడండి' : 'View customer details'}
            >
              <span>{cust.name || cust.id}</span>
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{cust.id}</span>
            {isPaidOff && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3" />
                {t('status.paidOff', language)}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
            <span className="text-slate-500">
              {t('table.balance', language)}:{' '}
              <strong className={balance > 0 ? 'text-red-600' : 'text-emerald-700'}>{formatINR(balance)}</strong>
            </span>
            {isPaidOff && onOpenRenewCustomer && (
              <button
                type="button"
                onClick={() => onOpenRenewCustomer(cust)}
                className="text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md cursor-pointer"
              >
                📦 {language === 'te' ? 'పునరుద్ధరించు' : 'Renew Loan'}
              </button>
            )}
          </div>
        </div>

        {/* Always-ready payment input + Next button */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 select-none">₹</span>
            <input
              ref={(el) => inputRefCallback(index, el)}
              type="number"
              inputMode="decimal"
              min="0"
              value={val}
              placeholder="0"
              onChange={(e) => setVal(e.target.value)}
              onBlur={() => commit(val)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit(val);
                  onFocusNext(index);
                } else if (e.key === 'Escape') {
                  setVal(currentPaidForWeek === 0 ? '' : String(currentPaidForWeek));
                  e.currentTarget.blur();
                }
              }}
              aria-label={`${cust.name || cust.id} ${week?.label || ''}`}
              className={`w-28 sm:w-32 pl-6 pr-2.5 py-2 text-right text-sm font-extrabold rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                currentPaidForWeek > 0
                  ? 'border-emerald-400 bg-white text-emerald-800'
                  : 'border-slate-300 bg-slate-50 focus:bg-white text-slate-900'
              }`}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              commit(val);
              onFocusNext(index);
            }}
            className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-2xs cursor-pointer"
            title={language === 'te' ? 'సేవ్ చేసి తదుపరి కస్టమర్‌కు వెళ్ళండి (Enter)' : 'Save & jump to next customer (Enter)'}
            aria-label={language === 'te' ? 'తదుపరి కస్టమర్' : 'Next customer'}
          >
            <CornerDownLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1-Tap Quick-Fill Chips */}
      {(prevWeekAmount > 0 || balanceBeforeThisWeek > 0) && (
        <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold text-slate-400 inline-flex items-center gap-0.5">
            <Sparkles className="w-3 h-3" /> {language === 'te' ? 'త్వరిత నమోదు:' : 'Quick fill:'}
          </span>
          {prevWeekAmount > 0 && prevWeekAmount !== currentPaidForWeek && (
            <button
              type="button"
              onClick={() => applyQuickAmount(prevWeekAmount)}
              className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[11px] font-bold cursor-pointer"
            >
              {language === 'te' ? `గత వారం ${formatINR(prevWeekAmount)}` : `Last wk ${formatINR(prevWeekAmount)}`}
            </button>
          )}
          {balanceBeforeThisWeek > 0 && balanceBeforeThisWeek !== prevWeekAmount && balanceBeforeThisWeek !== currentPaidForWeek && (
            <button
              type="button"
              onClick={() => applyQuickAmount(balanceBeforeThisWeek)}
              className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-bold cursor-pointer"
            >
              {language === 'te' ? `పూర్తి బకాయి ${formatINR(balanceBeforeThisWeek)}` : `Clear ${formatINR(balanceBeforeThisWeek)}`}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function QuickCollectView({
  weeks = [],
  customers = [],
  onUpdatePayment,
  onOpenCustomerSheet,
  onOpenRenewCustomer,
  onOpenAddCustomerUnderVillage,
  language = 'en',
  collectionDay = ''
}) {
  const [selectedWeekId, setSelectedWeekId] = useState(() => weeks[weeks.length - 1]?.id || '');
  const inputRefs = useRef(new Map());

  // Keep selected week valid when weeks change (default to latest week)
  const activeWeekIndex = useMemo(() => {
    if (!weeks.length) return -1;
    const idx = weeks.findIndex(w => w.id === selectedWeekId);
    return idx >= 0 ? idx : weeks.length - 1;
  }, [weeks, selectedWeekId]);

  const activeWeek = activeWeekIndex >= 0 ? weeks[activeWeekIndex] : null;
  const prevWeek = activeWeekIndex > 0 ? weeks[activeWeekIndex - 1] : null;

  // Group customers by village section while tracking global input index for Next (↵) focus
  const { sections, totalWeekCollected, paidCustomersCount, totalRealCustomers } = useMemo(() => {
    const groups = [];
    let current = {
      id: 'general',
      rowId: null,
      name: language === 'te' ? 'సాధారణ జాబితా' : 'General',
      isDefault: true,
      items: [],
      collected: 0,
      balance: 0
    };
    let flatIndex = 0;
    let weekSum = 0;
    let paidCount = 0;

    customers.forEach((c) => {
      if (c.isVillageDivider) {
        if (current.items.length > 0 || !current.isDefault) groups.push(current);
        current = {
          id: c._rowId || c.id,
          rowId: c._rowId,
          name: c.villageName || c.name || (language === 'te' ? 'గ్రామం' : 'Village'),
          isDefault: false,
          items: [],
          collected: 0,
          balance: 0
        };
        return;
      }
      const wkPaid = activeWeek ? (Number(c.payments?.[activeWeek.id]) || 0) : 0;
      const bal = getCustomerBalance(c);
      if (wkPaid > 0) paidCount++;
      weekSum += wkPaid;
      current.collected += wkPaid;
      current.balance += bal;
      current.items.push({ cust: c, flatIndex });
      flatIndex++;
    });

    if (current.items.length > 0 || !current.isDefault) groups.push(current);

    return {
      sections: groups,
      totalWeekCollected: weekSum,
      paidCustomersCount: paidCount,
      totalRealCustomers: flatIndex
    };
  }, [customers, activeWeek, language]);

  const setInputRef = (idx, el) => {
    if (el) inputRefs.current.set(idx, el);
    else inputRefs.current.delete(idx);
  };

  const focusNext = (currentIdx) => {
    const nextEl = inputRefs.current.get(currentIdx + 1);
    if (nextEl) {
      nextEl.focus();
      nextEl.select?.();
      nextEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }
  };

  if (!weeks.length) {
    return (
      <main className="flex-1 mx-4 sm:mx-6 mb-6 bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
        {language === 'te' ? 'ముందుగా పైన ఉన్న "+ వారం చేర్చండి" బటన్ నొక్కండి.' : 'Add a week column first using "+ Add Week" above.'}
      </main>
    );
  }

  return (
    <main className="flex-1 mx-3 sm:mx-6 mb-6 space-y-4" data-testid="quick-collect-view">
      {/* Sticky Week Summary & Selector Bar */}
      <div className="sticky top-0 z-20 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3.5 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calendar className="w-4 h-4 shrink-0 opacity-90" />
          <div>
            <div className="text-[10px] uppercase tracking-wider font-bold text-blue-100">
              {language === 'te'
                ? (collectionDay ? `${collectionDay} త్వరిత వసూలు` : 'వారపు త్వరిత వసూలు')
                : (collectionDay ? `${collectionDay} Quick Collect` : 'Weekly Quick Collect')}
            </div>
            <div className="text-sm font-extrabold">
              {activeWeek?.label} {activeWeek?.date ? `(${activeWeek.date})` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-right">
            <div className="text-[10px] font-semibold text-blue-100">
              {language === 'te' ? `${paidCustomersCount}/${totalRealCustomers} చెల్లించారు` : `${paidCustomersCount}/${totalRealCustomers} paid`}
            </div>
            <div className="text-sm font-black">{formatDecimalINR(totalWeekCollected)}</div>
          </div>

          <select
            value={activeWeek?.id || ''}
            onChange={(e) => setSelectedWeekId(e.target.value)}
            aria-label={language === 'te' ? 'వారం ఎంచుకోండి' : 'Select week'}
            className="px-2.5 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold focus:outline-none cursor-pointer"
          >
            {weeks.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label} {w.date ? `(${w.date})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Village-Grouped Quick Payment Cards */}
      {totalRealCustomers === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          {t('table.noCustomersFound', language)}
        </div>
      ) : (
        sections.map((sec) => (
          <section key={sec.id} className="space-y-2">
            {(!sec.isDefault || sections.length > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950">
                <div className="flex items-center gap-1.5 font-telugu font-extrabold text-xs">
                  <span>🏡 {sec.name}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-white text-indigo-700 text-[10px] font-bold border border-indigo-200">
                    {sec.items.length}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="text-emerald-700">
                    {language === 'te' ? 'ఈ వారం:' : 'Week:'} {formatINR(sec.collected)}
                  </span>
                  <span className="text-red-700">
                    {language === 'te' ? 'బకాయి:' : 'Due:'} {formatINR(sec.balance)}
                  </span>
                  {sec.rowId && onOpenAddCustomerUnderVillage && (
                    <button
                      type="button"
                      onClick={() => onOpenAddCustomerUnderVillage(sec.rowId, sec.name)}
                      className="px-2 py-0.5 rounded bg-white hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-semibold cursor-pointer"
                    >
                      + {language === 'te' ? 'కస్టమర్' : 'Add'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {sec.items.map(({ cust, flatIndex }) => (
                <QuickPaymentCard
                  key={cust._rowId || cust.id}
                  cust={cust}
                  week={activeWeek}
                  prevWeek={prevWeek}
                  index={flatIndex}
                  onSavePayment={onUpdatePayment}
                  onFocusNext={focusNext}
                  onOpenCustomerSheet={onOpenCustomerSheet}
                  onOpenRenewCustomer={onOpenRenewCustomer}
                  inputRefCallback={setInputRef}
                  language={language}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
