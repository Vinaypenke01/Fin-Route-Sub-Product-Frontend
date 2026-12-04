import React from 'react';
import { Table, Archive, Search, Zap } from 'lucide-react';
import { t } from '../utils/translations';

export default function Toolbar({
  activeTab,
  setActiveTab,
  activeCount,
  archiveCount,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  villages = [],
  villageFilter = 'all',
  setVillageFilter,
  trackerViewMode = 'table',
  setTrackerViewMode,
  language = 'en'
}) {
  return (
    <section className="px-4 sm:px-6 py-2.5 flex flex-col gap-2.5 relative z-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Navigation Tabs */}
          <div data-tour="tabs" className="flex items-center bg-slate-200/70 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('tracker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'tracker'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>{t('nav.tracker', language)}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'tracker' ? 'bg-blue-100 text-blue-700' : 'bg-slate-300 text-slate-700'
              }`}>
                {activeCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'archive'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>{t('nav.archive', language)}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === 'archive' ? 'bg-amber-100 text-amber-700' : 'bg-slate-300 text-slate-700'
              }`}>
                {archiveCount}
              </span>
            </button>
          </div>

          {/* Table vs Sunday Quick-Collect Toggle */}
          {activeTab === 'tracker' && setTrackerViewMode && (
            <div className="inline-flex items-center bg-indigo-50 border border-indigo-200/80 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setTrackerViewMode('table')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  trackerViewMode === 'table'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {language === 'te' ? 'పూర్తి పట్టిక' : 'Full Table'}
              </button>
              <button
                type="button"
                onClick={() => setTrackerViewMode('quick')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  trackerViewMode === 'quick'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-indigo-700 hover:bg-indigo-100/70'
                }`}
                title={language === 'te' ? 'ఆదివారం వేగంగా వసూళ్లు నమోదు చేయడానికి' : 'Enter this Sunday’s collections quickly'}
              >
                <Zap className="w-3 h-3" />
                <span>{language === 'te' ? 'త్వరిత వసూలు' : 'Quick Collect'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64" data-tour="search">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('toolbar.searchPlaceholder', language)}
              className="w-full pl-9 pr-3.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            />
          </div>

          {activeTab === 'tracker' && villages.length > 0 && setVillageFilter && (
            <select
              value={villageFilter}
              onChange={(e) => setVillageFilter(e.target.value)}
              aria-label={t('toolbar.filterVillage', language)}
              className="px-2.5 py-1.5 bg-white border border-indigo-200 rounded-lg text-xs text-indigo-800 font-semibold font-telugu focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors cursor-pointer max-w-[160px]"
            >
              <option value="all">🏡 {t('toolbar.allVillages', language)}</option>
              {villages.map(v => (
                <option key={v.rowId} value={v.rowId}>
                  🏡 {v.name}
                </option>
              ))}
            </select>
          )}

          <select
            data-tour="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors cursor-pointer"
          >
            <option value="all">{t('toolbar.allStatuses', language)}</option>
            <option value="active">{t('toolbar.activeOnly', language)}</option>
            <option value="paidoff">{t('toolbar.paidOffOnly', language)}</option>
          </select>
        </div>
      </div>

      {/* Quick Village Jump Pills when multiple villages exist */}
      {activeTab === 'tracker' && villages.length > 1 && setVillageFilter && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
          <button
            type="button"
            onClick={() => setVillageFilter('all')}
            className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
              villageFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
            }`}
          >
            {t('toolbar.allVillages', language)}
          </button>
          {villages.map(v => (
            <button
              key={v.rowId}
              type="button"
              onClick={() => setVillageFilter(villageFilter === v.rowId ? 'all' : v.rowId)}
              className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold font-telugu transition-colors cursor-pointer ${
                villageFilter === v.rowId
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
              }`}
            >
              🏡 {v.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
