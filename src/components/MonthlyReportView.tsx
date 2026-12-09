import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  FileDown,
  Loader2,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import {
  DailyLog,
  Language,
  TargetPerson,
  TrackerSchema,
  UserProfile,
} from '../types/report';
import { Translations } from '../i18n/translations';
import {
  formatDigits,
  formatMonthYear,
  formatShortDate,
  getDaysInMonth,
  getMonthKey,
  getSundayBasedMonthGrid,
  getSundayFirstWeekdayHeaders,
  getTodayStr,
} from '../utils/dateUtils';
import {
  createDefaultPrayerSubOptions,
  getLogCheckValue,
  getLogCounterValue,
  PRAYER_ORDER,
} from '../utils/storage';
import { exportMonthlyPdfReport } from '../utils/pdfExport';

interface MonthlyReportViewProps {
  monthKey: string;
  logs: Record<string, DailyLog>;
  schema: TrackerSchema;
  profile: UserProfile;
  peopleTargets: TargetPerson[];
  iyanatDate: string | null;
  onChangeIyanatDate: (date: string | null) => void;
  onJumpToDate: (date: string) => void;
  onShowToast: (msg: string) => void;
  lang: Language;
  t: Translations;
}

export const MonthlyReportView: React.FC<MonthlyReportViewProps> = ({
  monthKey,
  logs,
  schema,
  profile,
  peopleTargets,
  iyanatDate,
  onChangeIyanatDate,
  onJumpToDate,
  onShowToast,
  lang,
  t,
}) => {
  const [exporting, setExporting] = useState(false);
  const iyanatInputRef = useRef<HTMLInputElement>(null);

  const todayStr = getTodayStr();
  const currentMonthKey = getMonthKey(todayStr);

  const monthDays = useMemo(() => getDaysInMonth(monthKey), [monthKey]);
  const calendarGrid = useMemo(
    () => getSundayBasedMonthGrid(monthKey),
    [monthKey]
  );
  const weekdays = getSundayFirstWeekdayHeaders(lang);

  const stats = useMemo(() => {
    let loggedDays = 0;
    let totalPrayersOffered = 0;
    let totalPrayersJamaat = 0;
    let totalPrayersAlone = 0;
    let totalPrayersQaza = 0;

    const fieldTotals: Record<string, number> = {};
    const fieldActiveDays: Record<string, number> = {};
    const checkDays: Record<string, number> = {};
    const categoryActiveDays: Record<string, number> = {};

    let totalSunnahNaflDone = 0;
    const fallbackSubOptions = createDefaultPrayerSubOptions(lang);

    monthDays.forEach((d) => {
      const l = logs[d];
      if (!l) return;
      loggedDays += 1;

      schema.categories.forEach((cat) => {
        let catActive = false;
        cat.fields.forEach((f) => {
          if (f.type === 'counter') {
            const val = getLogCounterValue(l, f.id);
            fieldTotals[f.id] = (fieldTotals[f.id] || 0) + val;
            if (val > 0) {
              fieldActiveDays[f.id] = (fieldActiveDays[f.id] || 0) + 1;
              catActive = true;
            }
          } else if (f.type === 'checkbox') {
            const checked = getLogCheckValue(l, f.id);
            if (checked) {
              checkDays[f.id] = (checkDays[f.id] || 0) + 1;
              catActive = true;
            }
          }
        });
        if (catActive) {
          categoryActiveDays[cat.id] = (categoryActiveDays[cat.id] || 0) + 1;
        }
      });

      PRAYER_ORDER.forEach((p) => {
        const st = l.prayers[p];
        if (st !== 'none') totalPrayersOffered += 1;
        if (st === 'jamaat') totalPrayersJamaat += 1;
        else if (st === 'alone') totalPrayersAlone += 1;
        else if (st === 'qaza') totalPrayersQaza += 1;

        const subList = (
          schema.prayerSubOptions?.[p] || fallbackSubOptions[p]
        ).filter((s) => s.enabled);
        subList.forEach((sub) => {
          const isFarz = sub.id.includes('farz') || /ফরজ|farz/i.test(sub.label);
          if (!isFarz && l.prayerDetails?.[p]?.[sub.id] === true) {
            totalSunnahNaflDone += 1;
          }
        });
      });
    });

    // Elapsed days for "X / Y দিন" display (matching ১ / ৬ দিন on Dec 6)
    const elapsedDays =
      monthKey === currentMonthKey
        ? Math.min(monthDays.length, Number(todayStr.split('-')[2]))
        : monthKey < currentMonthKey
        ? monthDays.length
        : 0;

    const avgPrayersPerDay =
      loggedDays > 0 ? (totalPrayersOffered / loggedDays).toFixed(1) : '0.0';

    return {
      loggedDays,
      elapsedDays,
      totalPrayersOffered,
      totalPrayersJamaat,
      totalPrayersAlone,
      totalPrayersQaza,
      totalSunnahNaflDone,
      avgPrayersPerDay,
      fieldTotals,
      fieldActiveDays,
      checkDays,
      categoryActiveDays,
    };
  }, [monthDays, logs, schema, monthKey, currentMonthKey, todayStr, lang]);

  const handleDownloadPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportMonthlyPdfReport({
        monthKey,
        logs,
        schema,
        profile,
        iyanatDate,
        peopleTargets,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const monthLabel = formatMonthYear(monthKey, lang);
    const lines: string[] = [
      `${t.appTitle} — ${monthLabel}`,
      `${lang === 'bn' ? 'রিপোর্ট লেখা হয়েছে' : 'Days Logged'}: ${formatDigits(stats.loggedDays, lang)}/${formatDigits(stats.elapsedDays || monthDays.length, lang)}`,
    ];

    schema.categories
      .filter((c) => c.enabled)
      .forEach((cat) => {
        const hasPrayers = cat.fields.some((f) => f.enabled && f.type === 'prayers');
        if (hasPrayers) {
          lines.push(
            `${cat.title}: ${schema.prayerStatusLabels.jamaat} ${formatDigits(stats.totalPrayersJamaat, lang)}, ${schema.prayerStatusLabels.qaza} ${formatDigits(stats.totalPrayersQaza, lang)}`
          );
        }
        cat.fields
          .filter((f) => f.enabled && f.type !== 'prayers')
          .forEach((f) => {
            if (f.type === 'counter') {
              const val = stats.fieldTotals[f.id] || 0;
              lines.push(
                `${cat.title} (${f.label}): ${formatDigits(val, lang)}${f.unit ? ` ${f.unit}` : ''}`
              );
            } else if (f.type === 'checkbox') {
              const days = stats.checkDays[f.id] || 0;
              lines.push(
                `${cat.title} (${f.label}): ${formatDigits(days, lang)} ${lang === 'bn' ? 'দিন' : 'days'}`
              );
            }
          });
      });

    const summaryText = lines.join('\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${t.appTitle} — ${monthLabel}`,
          text: summaryText,
        });
        return;
      } catch {
        // user cancelled or unsupported; fallback to clipboard
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(summaryText);
        onShowToast(
          lang === 'bn' ? 'রিপোর্ট সারসংক্ষেপ কপি হয়েছে' : 'Report summary copied'
        );
      } catch {
        // ignore
      }
    }
  };

  const openIyanatPicker = () => {
    const el = iyanatInputRef.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // fallback
      }
    }
    el.focus();
    el.click();
  };

  const monthLabel = formatMonthYear(monthKey, lang);
  const visibleCategories = schema.categories.filter((c) => c.enabled);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4 pb-44 lg:px-8 lg:pt-6 lg:pb-12">
      {/* Top 2 Cards Row: Calendar + Iyanat (stacked on mobile, 2 cols on desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 mb-4 lg:mb-5 items-start">
        {/* Card 1: রিপোর্ট লেখা হয়েছে (Sunday-first Calendar Card matching Screenshot 3) */}
        <section className="bg-white rounded-[20px] p-5 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[18px] font-semibold text-[#136B3D]">
              {lang === 'bn' ? 'রিপোর্ট লেখা হয়েছে' : 'Reports Logged'}
            </h2>
            <span className="text-[15px] font-bold text-[#1A241E] tabular-nums">
              {formatDigits(stats.loggedDays, lang)} /{' '}
              {formatDigits(stats.elapsedDays || monthDays.length, lang)}{' '}
              {t.monthly.dayUnit}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
            {weekdays.map((wd) => (
              <div key={wd} className="text-xs font-medium text-[#5E6E65] py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarGrid.map((dateStr, idx) => {
              if (!dateStr) return <div key={`empty-${idx}`} className="h-12" />;
              const dayNum = Number(dateStr.split('-')[2]);
              const hasLog = Boolean(logs[dateStr]);
              const isToday = dateStr === todayStr;
              const isPastOrToday = dateStr <= todayStr;

              if (hasLog) {
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => onJumpToDate(dateStr)}
                    className={`h-12 rounded-[12px] bg-[#136B3D] hover:bg-[#0E5430] text-white flex flex-col items-center justify-center transition-colors cursor-pointer tabular-nums ${
                      isToday ? 'ring-2 ring-[#1A241E] ring-offset-1' : ''
                    }`}
                  >
                    <span className="text-[13px] font-bold leading-none">
                      {formatDigits(dayNum, lang)}
                    </span>
                    <Check className="w-3.5 h-3.5 mt-0.5 stroke-[2.8]" />
                  </button>
                );
              }

              if (isToday) {
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => onJumpToDate(dateStr)}
                    className="h-12 rounded-[12px] border-2 border-[#1A241E] bg-white hover:bg-[#F3F7F4] text-[#1A241E] flex items-center justify-center text-[14px] font-bold transition-colors cursor-pointer tabular-nums"
                  >
                    {formatDigits(dayNum, lang)}
                  </button>
                );
              }

              if (isPastOrToday) {
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => onJumpToDate(dateStr)}
                    className="h-12 rounded-[12px] border-[1.8px] border-dashed border-[#6D7A72] bg-white hover:bg-[#F3F7F4] text-[#1A241E] flex items-center justify-center text-[14px] font-medium transition-colors cursor-pointer tabular-nums"
                  >
                    {formatDigits(dayNum, lang)}
                  </button>
                );
              }

              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled
                  className="h-12 rounded-[12px] text-[#9AA69F] flex items-center justify-center text-[14px] font-normal cursor-not-allowed tabular-nums"
                >
                  {formatDigits(dayNum, lang)}
                </button>
              );
            })}
          </div>

          {/* Calendar Legend matching screenshot 3 */}
          <div className="mt-5 pt-3 border-t border-[#F0F4F1] flex flex-wrap items-center gap-5 text-[13px] text-[#3B4840]">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] bg-[#136B3D] text-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5 stroke-[2.8]" />
              </span>
              <span>{lang === 'bn' ? 'লেখা হয়েছে' : 'Logged'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] border-[1.8px] border-dashed border-[#6D7A72]" />
              <span>{lang === 'bn' ? 'লেখা হয়নি' : 'Missed'}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-[7px] border-2 border-[#1A241E]" />
              <span>{lang === 'bn' ? 'আজ' : 'Today'}</span>
            </div>
          </div>
        </section>

        {/* Card 2: মাসিক ইয়ানত আদায় (matching Screenshot 3) */}
        <section className="bg-white rounded-[20px] p-5 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]">
          <h2 className="text-[18px] font-semibold text-[#136B3D] mb-4">
            {lang === 'bn' ? 'মাসিক ইয়ানত আদায়' : 'Monthly Iyanat Payment'}
          </h2>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {iyanatDate ? (
                <span className="w-7 h-7 rounded-full bg-[#136B3D] text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4 stroke-[2.8]" />
                </span>
              ) : (
                <span className="w-7 h-7 rounded-full border-2 border-[#4B5850] shrink-0" />
              )}
              <div className="text-[15px] text-[#34423A] leading-snug">
                {iyanatDate
                  ? lang === 'bn'
                    ? `${monthLabel}-এর ইয়ানত আদায়: ${formatShortDate(iyanatDate, lang)}`
                    : `Paid on ${formatShortDate(iyanatDate, lang)}`
                  : lang === 'bn'
                  ? `${monthLabel}-এর ইয়ানত আদায়ের তারিখ দেওয়া হয়নি`
                  : `No payment date recorded for ${monthLabel}`}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openIyanatPicker}
                className="px-3 py-2 rounded-xl hover:bg-[#EEF5F0] text-[#136B3D] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {iyanatDate
                  ? lang === 'bn'
                    ? 'পরিবর্তন'
                    : 'Change'
                  : lang === 'bn'
                  ? 'তারিখ দিন'
                  : 'Set Date'}
              </button>
              {iyanatDate && (
                <button
                  type="button"
                  onClick={() => onChangeIyanatDate(null)}
                  aria-label="Clear date"
                  className="w-8 h-8 rounded-lg hover:bg-red-50 text-[#7A8A80] hover:text-red-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <input
                ref={iyanatInputRef}
                type="date"
                value={iyanatDate || ''}
                onChange={(e) => onChangeIyanatDate(e.target.value || null)}
                className="sr-only"
                tabIndex={-1}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Dynamic Summary Cards matching Screenshots 1, 2, 4 — Updates automatically with Daily Categories & Options */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
        {visibleCategories.map((category) => {
          const enabledFields = category.fields.filter((f) => f.enabled);
          const hasPrayerBlock = enabledFields.some((f) => f.type === 'prayers');
          const otherFields = enabledFields.filter((f) => f.type !== 'prayers');
          const showActiveDaysForCat =
            category.id === 'quran' || category.id === 'hadith';

          return (
            <section
              key={category.id}
              className="bg-white rounded-[20px] p-5 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]"
            >
              <h2 className="text-[19px] font-semibold text-[#136B3D] mb-4">
                {category.title}
              </h2>

              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                {/* If this category has the 5-waqt Prayers block */}
                {hasPrayerBlock && (
                  <>
                    <div>
                      <div className="text-[13px] text-[#5B6860]">
                        {schema.prayerStatusLabels.jamaat}
                      </div>
                      <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                        {formatDigits(stats.totalPrayersJamaat, lang)}{' '}
                        {lang === 'bn' ? 'ওয়াক্ত' : 'waqt'}
                      </div>
                    </div>

                    <div>
                      <div className="text-[13px] text-[#5B6860]">
                        {lang === 'bn' ? 'দৈনিক গড়' : 'Daily Avg'}
                      </div>
                      <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                        {formatDigits(stats.avgPrayersPerDay, lang)}{' '}
                        {lang === 'bn' ? 'ওয়াক্ত' : 'waqt'}
                      </div>
                    </div>

                    <div>
                      <div className="text-[13px] text-[#5B6860]">
                        {schema.prayerStatusLabels.qaza}
                      </div>
                      <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                        {formatDigits(stats.totalPrayersQaza, lang)}{' '}
                        {lang === 'bn' ? 'ওয়াক্ত' : 'waqt'}
                      </div>
                    </div>

                    {stats.totalPrayersAlone > 0 && (
                      <div>
                        <div className="text-[13px] text-[#5B6860]">
                          {schema.prayerStatusLabels.alone}
                        </div>
                        <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                          {formatDigits(stats.totalPrayersAlone, lang)}{' '}
                          {lang === 'bn' ? 'ওয়াক্ত' : 'waqt'}
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="text-[13px] text-[#5B6860]">
                        {lang === 'bn' ? 'সুন্নত ও নফল' : 'Sunnah & Nafl'}
                      </div>
                      <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                        {formatDigits(stats.totalSunnahNaflDone, lang)}{' '}
                        {lang === 'bn' ? 'টি' : 'times'}
                      </div>
                    </div>
                  </>
                )}

                {/* Dynamic rendering for every enabled option in this category */}
                {otherFields.map((field, fieldIdx) => {
                  const isCounter = field.type === 'counter';
                  const value = isCounter
                    ? stats.fieldTotals[field.id] || 0
                    : stats.checkDays[field.id] || 0;
                  const unitText = isCounter
                    ? field.unit
                    : lang === 'bn'
                    ? 'দিন'
                    : 'days';

                  return (
                    <React.Fragment key={field.id}>
                      <div>
                        <div className="text-[13px] text-[#5B6860]">
                          {field.label}
                        </div>
                        <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                          {formatDigits(value, lang)}
                          {unitText ? ` ${unitText}` : ''}
                        </div>
                      </div>

                      {/* For Quran / Hadith cards, include "পড়েছেন: X দিন" next to the first option as in Screenshot 2 */}
                      {showActiveDaysForCat && fieldIdx === 0 && (
                        <div>
                          <div className="text-[13px] text-[#5B6860]">
                            {lang === 'bn' ? 'পড়েছেন' : 'Active Days'}
                          </div>
                          <div className="text-[20px] font-bold text-[#1A241E] mt-0.5 tabular-nums">
                            {formatDigits(
                              stats.fieldActiveDays[field.id] || 0,
                              lang
                            )}{' '}
                            {t.monthly.dayUnit}
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Action Bar matching Screenshots (`PDF ডাউনলোড` | `শেয়ার` | Print icon) */}
      <div className="fixed bottom-[72px] left-0 right-0 z-30 bg-[#F4F6F4]/95 backdrop-blur-sm px-4 py-2.5 border-t border-[#E0E7E1] lg:static lg:bg-transparent lg:backdrop-blur-none lg:border-0 lg:px-0 lg:py-0 lg:mt-6 no-print">
        <div className="max-w-6xl mx-auto flex items-center gap-2.5 lg:justify-end">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={exporting}
            className="flex-1 lg:flex-none lg:min-w-[200px] h-12 px-5 rounded-[14px] bg-[#136B3D] hover:bg-[#0E5430] disabled:opacity-60 text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4" />
            )}
            <span>
              {exporting
                ? t.monthly.generatingPdf
                : lang === 'bn'
                ? 'PDF ডাউনলোড'
                : t.monthly.downloadPdf}
            </span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="h-12 px-5 rounded-[14px] border-[1.5px] border-[#136B3D] bg-white hover:bg-[#EEF5F0] text-[#136B3D] text-[15px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label={t.monthly.printReport}
            title={t.monthly.printReport}
            className="w-12 h-12 rounded-full border border-[#6E7C73] bg-white hover:bg-[#F2F6F3] text-[#1D2822] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <Printer className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
