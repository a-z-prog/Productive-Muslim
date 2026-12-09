import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DailyLog, Language } from '../types/report';
import { Translations } from '../i18n/translations';
import {
  addMonths,
  formatDigits,
  formatMonthYear,
  getMonthCalendarGrid,
  getMonthKey,
  getTodayStr,
  getWeekdayHeaders,
} from '../utils/dateUtils';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  logs: Record<string, DailyLog>;
  lang: Language;
  t: Translations;
}

export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen,
  onClose,
  selectedDate,
  onSelectDate,
  logs,
  lang,
  t,
}) => {
  const [viewMonth, setViewMonth] = useState(getMonthKey(selectedDate));

  if (!isOpen) return null;

  const grid = getMonthCalendarGrid(viewMonth);
  const weekdays = getWeekdayHeaders(lang);
  const todayStr = getTodayStr();
  const currentMonthKey = getMonthKey(todayStr);
  const canGoNextMonth = viewMonth < currentMonthKey;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md bg-white rounded-[24px] shadow-2xl overflow-hidden border border-[#E2EAE3]">
        <div className="bg-[#136B3D] text-white px-5 py-4 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">{t.calendar.pickDate}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.calendar.close}
            className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, -1))}
              className="w-10 h-10 rounded-xl bg-[#F2F6F3] hover:bg-[#E3EDE5] text-[#136B3D] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="text-[16px] font-bold text-[#1D2822]">
              {formatMonthYear(viewMonth, lang)}
            </div>
            <button
              type="button"
              disabled={!canGoNextMonth}
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className={`w-10 h-10 rounded-xl bg-[#F2F6F3] flex items-center justify-center ${
                canGoNextMonth
                  ? 'hover:bg-[#E3EDE5] text-[#136B3D] cursor-pointer'
                  : 'text-[#A3B3A8] opacity-50 cursor-not-allowed'
              }`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {weekdays.map((wd) => (
              <div key={wd} className="text-xs font-semibold text-[#5E6E65] py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {grid.map((dateStr, idx) => {
              if (!dateStr) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const dayNum = Number(dateStr.split('-')[2]);
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const hasLog = Boolean(logs[dateStr]);

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onSelectDate(dateStr);
                    onClose();
                  }}
                  className={`h-11 rounded-xl flex flex-col items-center justify-center text-sm font-semibold transition-all tabular-nums ${
                    isFuture
                      ? 'text-[#B4C0B9] cursor-not-allowed'
                      : isSelected
                      ? 'bg-[#136B3D] text-white shadow-sm cursor-pointer'
                      : isToday
                      ? 'bg-[#E3F4E8] text-[#136B3D] border border-[#136B3D]/35 cursor-pointer'
                      : 'hover:bg-[#F2F6F3] text-[#1D2822] cursor-pointer'
                  }`}
                >
                  <span>{formatDigits(dayNum, lang)}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      hasLog
                        ? isSelected
                          ? 'bg-[#A6F4C5]'
                          : 'bg-[#136B3D]'
                        : 'bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E9EFEA] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-[#5E6E65]">
              <span className="w-2 h-2 rounded-full bg-[#136B3D]" />
              <span>{t.calendar.hasEntry}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectDate(todayStr);
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-[#D7E8D8] hover:bg-[#C6DFC8] text-[#136B3D] text-xs font-semibold cursor-pointer"
            >
              {t.calendar.today}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
