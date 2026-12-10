import React, { useState } from 'react';
import { X, Building2, User, Mail, Phone, Calendar, FileText, Save, Edit3, Loader2, Clock } from 'lucide-react';
import { getPlanExpiryStatus } from '../utils/planExpiry';

export const COLLECTION_DAY_OPTIONS = [
  { value: '', labelEn: 'Weekly (Flexible / Any Day)', labelTe: 'వారపు వసూలు (ఏ రోజు అయినా)' },
  { value: 'Sunday', labelEn: 'Sunday', labelTe: 'ఆదివారం (Sunday)' },
  { value: 'Monday', labelEn: 'Monday', labelTe: 'సోమవారం (Monday)' },
  { value: 'Tuesday', labelEn: 'Tuesday', labelTe: 'మంగళవారం (Tuesday)' },
  { value: 'Wednesday', labelEn: 'Wednesday', labelTe: 'బుధవారం (Wednesday)' },
  { value: 'Thursday', labelEn: 'Thursday', labelTe: 'గురువారం (Thursday)' },
  { value: 'Friday', labelEn: 'Friday', labelTe: 'శుక్రవారం (Friday)' },
  { value: 'Saturday', labelEn: 'Saturday', labelTe: 'శనివారం (Saturday)' },
  { value: 'Daily', labelEn: 'Daily', labelTe: 'ప్రతిరోజూ (Daily)' },
];

export default function LenderProfileModal({
  profile = {},
  email = '',
  planDurationMonths = null,
  planEndDate = null,
  language = 'en',
  onSave,
  onClose,
}) {
  const isTe = language === 'te';
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    businessName: profile.businessName || '',
    lenderName: profile.lenderName || '',
    phone: profile.phone || '',
    collectionDay: profile.collectionDay || '',
    notes: profile.notes || '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isEditing || isSaving) return;
    if (!form.businessName.trim()) return;
    setIsSaving(true);
    try {
      await onSave?.({
        businessName: form.businessName.trim(),
        lenderName: form.lenderName.trim(),
        phone: form.phone.trim(),
        collectionDay: form.collectionDay,
        notes: form.notes.trim(),
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const selectedDayOption = COLLECTION_DAY_OPTIONS.find((o) => o.value === form.collectionDay) || COLLECTION_DAY_OPTIONS[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Lender Details">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/15">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold leading-tight">
                {isTe ? 'లెండర్ & వ్యాపార వివరాలు' : 'Lender & Business Details'}
              </h2>
              <p className="text-[11px] text-blue-100">
                {isTe ? 'వ్యాపార పేరు, వసూలు రోజు మరియు సంప్రదింపు వివరాలు' : 'Manage business name, collection day & contact info'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>{isTe ? 'వ్యాపారం పేరు *' : 'Business Name *'}</span>
              </label>
              {isEditing ? (
                <input
                  type="text"
                  required
                  value={form.businessName}
                  onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-semibold"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">
                  {form.businessName || '—'}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span>{isTe ? 'లెండర్ / యజమాని పేరు' : 'Lender / Owner Name'}</span>
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={form.lenderName}
                  onChange={(e) => setForm((f) => ({ ...f, lenderName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                  {form.lenderName || '—'}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isTe ? 'ఫోన్ నంబర్' : 'Phone Number'}</span>
              </label>
              {isEditing ? (
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+91 ..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-800">
                  {form.phone || '—'}
                </div>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>{isTe ? 'వసూలు రోజు' : 'Collection Day'}</span>
              </label>
              {isEditing ? (
                <select
                  value={form.collectionDay}
                  onChange={(e) => setForm((f) => ({ ...f, collectionDay: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 bg-white"
                >
                  {COLLECTION_DAY_OPTIONS.map((opt) => (
                    <option key={opt.value || 'weekly'} value={opt.value}>
                      {isTe ? opt.labelTe : opt.labelEn}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="px-3 py-2 rounded-lg bg-blue-50/70 border border-blue-200 font-semibold text-blue-800">
                  {isTe ? selectedDayOption.labelTe : selectedDayOption.labelEn}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>{isTe ? 'ఖాతా ఇమెయిల్' : 'Account Email'}</span>
            </label>
            <div className="px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 font-mono text-slate-600">
              {email || '—'}
            </div>
          </div>

          {(planDurationMonths || planEndDate) && (() => {
            const plan = getPlanExpiryStatus(planEndDate);
            return (
              <div className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
                plan.state === 'expired'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : plan.state === 'expiring_soon'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <div className="flex items-center gap-2 font-semibold">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>
                    {isTe ? 'ప్లాన్ కాలపరిమితి:' : 'Plan Duration:'}{' '}
                    <strong>{planDurationMonths ? `${planDurationMonths} ${isTe ? 'నెలలు' : 'month(s)'}` : '—'}</strong>
                  </span>
                </div>
                {plan.formattedDate && (
                  <span className="font-bold">
                    {isTe ? 'ముగింపు తేదీ:' : 'Ends:'} {plan.formattedDate}
                  </span>
                )}
              </div>
            );
          })()}

          <div>
            <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>{isTe ? 'రూట్ / కార్యాలయ గమనికలు' : 'Route / Office Notes'}</span>
            </label>
            {isEditing ? (
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder={isTe ? 'చిరునామా లేదా రూట్ వివరాలు...' : 'Office address, route notes...'}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900"
              />
            ) : (
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 min-h-[42px]">
                {form.notes || '—'}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            {isEditing ? (
              <>
                <button
                  key="btn-cancel"
                  type="button"
                  onClick={() => {
                    setForm({
                      businessName: profile.businessName || '',
                      lenderName: profile.lenderName || '',
                      phone: profile.phone || '',
                      collectionDay: profile.collectionDay || '',
                      notes: profile.notes || '',
                    });
                    setIsEditing(false);
                  }}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {isTe ? 'రద్దు' : 'Cancel'}
                </button>
                <button
                  key="btn-save"
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{isTe ? 'సేవ్ చేయండి' : 'Save Details'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  key="btn-close"
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  {isTe ? 'మూసివేయండి' : 'Close'}
                </button>
                <button
                  key="btn-edit"
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsEditing(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isTe ? 'వివరాలు మార్చండి' : 'Edit Details'}</span>
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
