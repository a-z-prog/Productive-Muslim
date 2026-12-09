import React, { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Menu } from 'lucide-react';
import {
  DailyLog,
  Language,
  NavTab,
} from '../types/report';
import { Translations } from '../i18n/translations';
import {
  addDays,
  addMonths,
  diffDays,
  formatDigits,
  formatMonthYear,
  getRollingWeek,
  getTodayStr,
} from '../utils/dateUtils';

interface HeaderWeekBarProps {
  activeTab: NavTab;
  title: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  onOpenDrawer: () => void;
  onOpenCalendar: () => void;
  logs: Record<string, DailyLog>;
  selectedTagFilter: string;
  onChangeTagFilter: (tag: string) => void;
  tagFilterOptions: Array<{ tag: string; count: number }>;
  totalTargetCount: number;
  lang: Language;
  t: Translations;
}

export const HeaderWeekBar: React.FC<HeaderWeekBarProps> = ({
  activeTab,
  title,
  selectedDate,
  onSelectDate,
  selectedMonth,
  onChangeMonth,
  onOpenDrawer,
  onOpenCalendar,
  logs,
  selectedTagFilter,
  onChangeTagFilter,
  tagFilterOptions,
  totalTargetCount,
  lang,
  t,
}) => {
  const todayStr = getTodayStr();
  const [weekEndDate, setWeekEndDate] = useState<string>(todayStr);

  useEffect(() => {
    setWeekEndDate((curEnd) => {
      const clampedEnd = curEnd > todayStr ? todayStr : curEnd;
      const curStart = addDays(clampedEnd, -6);
      if (selectedDate >= curStart && selectedDate <= clampedEnd) {
        return clampedEnd;
      }
      const daysBack = Math.max(0, diffDays(selectedDate, todayStr));
      const pageIdx = Math.floor(daysBack / 7);
      return addDays(todayStr, -pageIdx * 7);
    });
  }, [selectedDate, todayStr]);

  const weekDays = getRollingWeek(weekEndDate, lang);
  const canGoNextWeek = weekEndDate < todayStr;

  return (
    <header className="bg-[#136B3D] text-white sticky top-0 z-30 no-print">
      {/* Mobile App Bar */}
      <div className="flex items-center justify-between px-4 h-14 lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open menu"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
          <h1 className="text-[20px] font-semibold tracking-tight truncate">{title}</h1>
        </div>

        {activeTab === 'daily' && (
          <div className="flex items-center -mr-2">
            <button
              type="button"
              onClick={onOpenCalendar}
              aria-label="Open calendar"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <Calendar className="w-6 h-6" />
            </button>
          </div>
        )}
      </div>

      {/* Week Scroller Strip (Daily tab) */}
      {activeTab === 'daily' && (
        <div className="px-2 pb-3 pt-1 lg:px-8 lg:py-3.5 max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-1 lg:gap-4">
            <button
              type="button"
              onClick={() => setWeekEndDate((cur) => addDays(cur, -7))}
              aria-label="Previous week"
              className="min-w-[36px] min-h-[44px] lg:min-w-[44px] flex items-center justify-center rounded-xl text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-7 flex-1 gap-1 lg:gap-3">
              {weekDays.map((day) => {
                const isSelected = day.dateStr === selectedDate;
                const hasLog = Boolean(logs[day.dateStr]);
                const isFuture = day.dateStr > todayStr;
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    disabled={isFuture}
                    onClick={() => onSelectDate(day.dateStr)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-[16px] transition-all min-h-[64px] ${
                      isFuture
                        ? 'opacity-35 cursor-not-allowed text-white/60'
                        : isSelected
                        ? 'bg-white text-[#136B3D] shadow-sm cursor-pointer'
                        : 'text-white/90 hover:bg-white/10 cursor-pointer'
                    }`}
                  >
                    <span
                      className={`text-[12px] leading-tight whitespace-nowrap ${
                        isSelected ? 'font-medium text-[#136B3D]' : 'text-white/80'
                      }`}
                    >
                      {day.shortLabel}
                    </span>
                    <span
                      className={`text-[16px] font-bold leading-tight mt-0.5 tabular-nums ${
                        isSelected ? 'text-[#136B3D]' : 'text-white'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-1 ${
                        hasLog
                          ? isSelected
                            ? 'bg-[#136B3D]'
                            : 'bg-[#A7F3C4]'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!canGoNextWeek}
              onClick={() =>
                setWeekEndDate((cur) => {
                  const next = addDays(cur, 7);
                  return next > todayStr ? todayStr : next;
                })
              }
              aria-label="Next week"
              className={`min-w-[36px] min-h-[44px] lg:min-w-[44px] flex items-center justify-center rounded-xl transition-colors shrink-0 ${
                canGoNextWeek
                  ? 'text-white/90 hover:text-white hover:bg-white/10 cursor-pointer'
                  : 'text-white/35 cursor-not-allowed'
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenCalendar}
              aria-label="Pick date"
              className="hidden lg:flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-medium transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              <span>{lang === 'bn' ? 'ক্যালেন্ডার' : 'Calendar'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Month Switcher inside Emerald Header (Monthly Report & Planning tabs) */}
      {(activeTab === 'monthly' || activeTab === 'planning') && (
        <div className="px-4 pb-4 pt-1 lg:px-8 lg:py-4 max-w-6xl mx-auto">
          <div className="hidden lg:flex items-center justify-between mb-3">
            <h1 className="text-[22px] font-bold text-white">
              {title}
            </h1>
          </div>
          <div className="flex items-center justify-between bg-white/16 rounded-[16px] px-2 py-1.5 max-w-2xl lg:max-w-md">
            <button
              type="button"
              onClick={() => onChangeMonth(addMonths(selectedMonth, -1))}
              aria-label="Previous month"
              className="w-10 h-10 rounded-xl hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-[17px] font-semibold tracking-tight text-white whitespace-nowrap">
              {formatMonthYear(selectedMonth, lang)}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(addMonths(selectedMonth, 1))}
              aria-label="Next month"
              className="w-10 h-10 rounded-xl hover:bg-white/15 flex items-center justify-center text-white cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Targets Header & Optional Dynamic Tag Filters */}
      {activeTab === 'targets' && (
        <div
          className={`px-4 lg:px-8 max-w-6xl mx-auto ${
            tagFilterOptions.length > 0 ? 'pb-3.5 pt-1 lg:py-4' : 'lg:py-4'
          }`}
        >
          <div className="hidden lg:flex items-center justify-between">
            <h1 className="text-[22px] font-bold text-white">
              {t.targetList.pageTitle}
            </h1>
          </div>
          {tagFilterOptions.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 lg:mt-3 no-scrollbar">
              <button
                type="button"
                onClick={() => onChangeTagFilter('all')}
                className={`py-2 px-4 rounded-xl text-[14px] transition-all cursor-pointer whitespace-nowrap tabular-nums shrink-0 ${
                  selectedTagFilter === 'all'
                    ? 'bg-white text-[#136B3D] font-bold shadow-xs'
                    : 'bg-white/16 text-white/90 hover:text-white font-medium'
                }`}
              >
                {t.targetList.allTagsFilter} ({formatDigits(totalTargetCount, lang)})
              </button>
              {tagFilterOptions.map((opt) => {
                const isActive = selectedTagFilter === opt.tag;
                return (
                  <button
                    key={opt.tag}
                    type="button"
                    onClick={() => onChangeTagFilter(opt.tag)}
                    className={`py-2 px-4 rounded-xl text-[14px] transition-all cursor-pointer whitespace-nowrap tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white text-[#136B3D] font-bold shadow-xs'
                        : 'bg-white/16 text-white/90 hover:text-white font-medium'
                    }`}
                  >
                    {opt.tag} ({formatDigits(opt.count, lang)})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
