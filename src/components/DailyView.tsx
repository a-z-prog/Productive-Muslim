import React, { useState } from 'react';
import { Check, RotateCcw, Trash2, X } from 'lucide-react';
import {
  DailyLog,
  Language,
  PrayerName,
  PrayerStatus,
  PrayerSubOptionConfig,
  TrackerFieldConfig,
  TrackerSchema,
} from '../types/report';
import { Translations } from '../i18n/translations';
import { formatDigits, formatFullDate } from '../utils/dateUtils';
import {
  createDefaultPrayerSubOptions,
  getLogCheckValue,
  getLogCounterValue,
  getSubFields,
  PRAYER_ORDER,
  setLogCheckValue,
  setLogCounterValue,
} from '../utils/storage';
import { StepperRow } from './StepperRow';

interface DailyViewProps {
  selectedDate: string;
  draftLog: DailyLog;
  isDirty: boolean;
  hasSavedEntry: boolean;
  onChangeLog: (updater: (prev: DailyLog) => DailyLog) => void;
  onSave: () => void;
  onResetDay: () => void;
  onResetAllDailyLogs: () => void;
  schema: TrackerSchema;
  lang: Language;
  t: Translations;
}

function isFarzSubOption(sub: PrayerSubOptionConfig): boolean {
  return sub.id.includes('farz') || /ফরজ|farz/i.test(sub.label);
}

const ToggleSwitchVisual: React.FC<{ checked: boolean }> = ({ checked }) => (
  <span
    aria-hidden="true"
    className={`relative inline-flex items-center w-[48px] h-[28px] rounded-full border-2 transition-colors duration-200 shrink-0 ${
      checked
        ? 'bg-[#136B3D] border-[#136B3D]'
        : 'bg-[#E5ECE6] border-[#6A756F]'
    }`}
  >
    <span
      className={`inline-block rounded-full transition-transform duration-200 ${
        checked
          ? 'w-[18px] h-[18px] bg-white translate-x-[22px] shadow-xs'
          : 'w-[16px] h-[16px] bg-[#6A756F] translate-x-[3px]'
      }`}
    />
  </span>
);

export const DailyView: React.FC<DailyViewProps> = ({
  selectedDate,
  draftLog,
  isDirty,
  hasSavedEntry,
  onChangeLog,
  onSave,
  onResetDay,
  onResetAllDailyLogs,
  schema,
  lang,
  t,
}) => {
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const isSavedState = hasSavedEntry && !isDirty;

  const fallbackSubOptions = createDefaultPrayerSubOptions(lang);
  const getWaqtSubOptions = (prayer: PrayerName): PrayerSubOptionConfig[] => {
    const list = schema.prayerSubOptions?.[prayer] || fallbackSubOptions[prayer];
    return list.filter((s) => s.enabled);
  };

  const getSubOptionAnswer = (
    log: DailyLog,
    prayer: PrayerName,
    sub: PrayerSubOptionConfig
  ): boolean | null => {
    const explicit = log.prayerDetails?.[prayer]?.[sub.id];
    if (explicit !== undefined) return explicit;
    if (isFarzSubOption(sub) && log.prayers[prayer] !== 'none') return true;
    return null;
  };

  const setPrayerStatus = (prayer: PrayerName, status: PrayerStatus) => {
    const subs = getWaqtSubOptions(prayer);
    onChangeLog((prev) => {
      const nextStatus: PrayerStatus =
        prev.prayers[prayer] === status ? 'none' : status;
      const prevWaqtDetails = prev.prayerDetails?.[prayer] || {};
      const nextWaqtDetails = { ...prevWaqtDetails };
      subs.forEach((sub) => {
        if (isFarzSubOption(sub)) {
          nextWaqtDetails[sub.id] = nextStatus !== 'none' ? true : null;
        }
      });
      return {
        ...prev,
        prayers: {
          ...prev.prayers,
          [prayer]: nextStatus,
        },
        prayerDetails: {
          ...(prev.prayerDetails || ({} as NonNullable<DailyLog['prayerDetails']>)),
          [prayer]: nextWaqtDetails,
        },
      };
    });
  };

  const togglePrayerSubOption = (
    prayer: PrayerName,
    sub: PrayerSubOptionConfig
  ) => {
    onChangeLog((prev) => {
      const currentAnswer = getSubOptionAnswer(prev, prayer, sub) === true;
      const nextAnswer = !currentAnswer;
      const prevWaqtDetails = prev.prayerDetails?.[prayer] || {};
      const nextWaqtDetails = {
        ...prevWaqtDetails,
        [sub.id]: nextAnswer,
      };

      const nextPrayers = { ...prev.prayers };
      if (isFarzSubOption(sub)) {
        if (nextAnswer && nextPrayers[prayer] === 'none') {
          nextPrayers[prayer] = 'alone';
        } else if (!nextAnswer) {
          nextPrayers[prayer] = 'none';
        }
      }

      return {
        ...prev,
        prayers: nextPrayers,
        prayerDetails: {
          ...(prev.prayerDetails || ({} as NonNullable<DailyLog['prayerDetails']>)),
          [prayer]: nextWaqtDetails,
        },
      };
    });
  };

  const completedPrayersCount = PRAYER_ORDER.filter(
    (p) => draftLog.prayers[p] !== 'none'
  ).length;
  const jamaatCount = PRAYER_ORDER.filter(
    (p) => draftLog.prayers[p] === 'jamaat'
  ).length;

  const visibleCategories = schema.categories.filter((c) => c.enabled);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-3.5 pb-28 lg:px-8 lg:pt-6 lg:pb-12">
      {/* Top Date & Save Status Row matching screenshot */}
      <div className="flex items-center justify-between gap-3 mb-3.5 lg:mb-5">
        <div className="text-[16px] lg:text-[18px] font-medium text-[#424E47]">
          {formatFullDate(selectedDate, lang)}
        </div>
        <span
          className={`px-3.5 py-1 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isSavedState
              ? 'bg-[#A6F4C5] text-[#115E34]'
              : 'bg-[#FDE68A] text-[#78350F]'
          }`}
        >
          {isSavedState ? t.savedBadge : t.unsavedBadge}
        </span>
      </div>

      {/* Clean Category Cards Grid (no inline edit/reorder clutter) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
        {visibleCategories.map((category) => {
          const enabledFields = category.fields.filter((f) => f.enabled);
          const hasPrayerField = enabledFields.some((f) => f.type === 'prayers');

          return (
            <section
              key={category.id}
              className="bg-white rounded-[20px] px-5 py-4 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="text-[19px] font-semibold text-[#136B3D] truncate">
                  {category.title}
                </h2>
                {hasPrayerField && (
                  <span className="text-xs font-medium text-[#56645C] tabular-nums shrink-0">
                    {lang === 'bn'
                      ? `${formatDigits(completedPrayersCount, lang)}/৫ · ${schema.prayerStatusLabels.jamaat} ${formatDigits(jamaatCount, lang)}`
                      : `${completedPrayersCount}/5 · ${schema.prayerStatusLabels.jamaat} ${jamaatCount}`}
                  </span>
                )}
              </div>

              <div className="divide-y divide-[#F0F4F1]">
                {enabledFields.map((field) => {
                  if (field.type === 'prayers') {
                    return (
                      <div key={field.id} className="divide-y divide-[#EEF3EF]">
                        {PRAYER_ORDER.map((prayer) => {
                          const current = draftLog.prayers[prayer];
                          const subOptions = getWaqtSubOptions(prayer);
                          const yesCount = subOptions.filter(
                            (sub) => getSubOptionAnswer(draftLog, prayer, sub) === true
                          ).length;

                          return (
                            <div key={prayer} className="py-3 first:pt-2 last:pb-2">
                              {/* Waqt Title + Jamaat/Alone/Qaza Segmented Row */}
                              <div className="flex items-center justify-between gap-2 min-h-[44px]">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[16px] font-semibold text-[#1D2822] truncate">
                                    {schema.prayerLabels[prayer]}
                                  </span>
                                  {subOptions.length > 0 && (
                                    <span className="text-[11px] font-semibold text-[#5B6B62] bg-[#F1F6F2] px-2 py-0.5 rounded-full tabular-nums shrink-0">
                                      {formatDigits(yesCount, lang)}/{formatDigits(subOptions.length, lang)}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 bg-[#F2F6F3] p-1 rounded-[12px] shrink-0">
                                  {(['jamaat', 'alone', 'qaza'] as const).map(
                                    (status) => {
                                      const active = current === status;
                                      const activeStyle =
                                        status === 'jamaat'
                                          ? 'bg-[#136B3D] text-white shadow-xs'
                                          : status === 'alone'
                                          ? 'bg-[#2B6CB0] text-white shadow-xs'
                                          : 'bg-[#B45309] text-white shadow-xs';
                                      return (
                                        <button
                                          key={status}
                                          type="button"
                                          onClick={() =>
                                            setPrayerStatus(prayer, status)
                                          }
                                          className={`px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded-[9px] text-[12.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                                            active
                                              ? activeStyle
                                              : 'text-[#4B5B52] hover:text-[#1D2822] hover:bg-white/70'
                                          }`}
                                        >
                                          {schema.prayerStatusLabels[status]}
                                        </button>
                                      );
                                    }
                                  )}
                                </div>
                              </div>

                              {/* Waqt Sub-options with Clean Toggle Switches */}
                              {subOptions.length > 0 && (
                                <div className="mt-2.5 pl-4 space-y-1">
                                  {subOptions.map((sub) => {
                                    const checked =
                                      getSubOptionAnswer(
                                        draftLog,
                                        prayer,
                                        sub
                                      ) === true;
                                    return (
                                      <button
                                        key={sub.id}
                                        type="button"
                                        role="switch"
                                        aria-checked={checked}
                                        onClick={() =>
                                          togglePrayerSubOption(prayer, sub)
                                        }
                                        className="w-full flex items-center justify-between gap-3 py-1.5 min-h-[44px] text-left cursor-pointer group rounded-xl hover:bg-[#F7FAF8] px-1.5 -mx-1.5 transition-colors"
                                      >
                                        <span className="text-[14px] text-[#334139] truncate">
                                          {sub.label}
                                        </span>
                                        <ToggleSwitchVisual checked={checked} />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  }

                  // একটি মান-সারি (অপশন বা তার সাব-অপশন)
                  const renderValueRow = (
                    row: TrackerFieldConfig,
                    isSub: boolean
                  ) => {
                    if (row.type === 'checkbox') {
                      const checked = getLogCheckValue(draftLog, row.id);
                      return (
                        <button
                          key={row.id}
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          onClick={() =>
                            onChangeLog((p) =>
                              setLogCheckValue(p, row.id, !checked)
                            )
                          }
                          className={`w-full flex items-center justify-between gap-3 py-3 min-h-[52px] text-left cursor-pointer group ${
                            isSub ? 'pl-5' : ''
                          }`}
                        >
                          <span className="text-[15px] text-[#1D2822] font-normal pr-2">
                            {isSub ? `↳ ${row.label}` : row.label}
                          </span>
                          <ToggleSwitchVisual checked={checked} />
                        </button>
                      );
                    }

                    const displayLabel = row.unit
                      ? `${row.label} (${row.unit})`
                      : row.label;

                    return (
                      <StepperRow
                        key={row.id}
                        label={isSub ? `↳ ${displayLabel}` : displayLabel}
                        value={getLogCounterValue(draftLog, row.id)}
                        step={row.step}
                        onChange={(val) =>
                          onChangeLog((p) =>
                            setLogCounterValue(p, row.id, val)
                          )
                        }
                        lang={lang}
                        targetHint={row.dailyGoal}
                      />
                    );
                  };

                  // শুধু চালু আছে ও নাম আছে এমন সাব-অপশন দেখানো হবে
                  const subRows = getSubFields(field).filter(
                    (s) => s.enabled && s.label.trim().length > 0
                  );

                  return (
                    <React.Fragment key={field.id}>
                      {renderValueRow(field, false)}
                      {subRows.map((s) => renderValueRow(s, true))}
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* দৈনিক নোট */}
        <section className="bg-white rounded-[20px] px-5 py-4 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]">
          <h2 className="text-[19px] font-semibold text-[#136B3D] mb-3">
            {t.sections.dailyNote}
          </h2>
          <textarea
            rows={4}
            value={draftLog.note}
            onChange={(e) => onChangeLog((p) => ({ ...p, note: e.target.value }))}
            placeholder={t.fields.notePlaceholder}
            className="w-full rounded-[14px] bg-[#F7FAF8] border border-[#DCE5DE] focus:border-[#136B3D] focus:bg-white p-3.5 text-[15px] text-[#1D2822] placeholder:text-[#7D8C83] outline-none transition-colors resize-none"
          />
        </section>
      </div>

      {/* Bottom Action Row: Reset + Save CTA */}
      <div className="mt-5 lg:mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="h-[48px] px-4 rounded-[14px] bg-white hover:bg-red-50 border border-red-200 text-red-700 font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{lang === 'bn' ? 'তথ্য রিসেট' : 'Reset Data'}</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          className="sm:min-w-[260px] h-[54px] px-6 rounded-[14px] bg-[#136B3D] hover:bg-[#0E5430] active:scale-[0.99] text-white font-semibold text-[17px] flex items-center justify-center gap-2.5 shadow-sm transition-all cursor-pointer"
        >
          <Check className="w-5 h-5 stroke-[2.5]" />
          <span>{t.saveButton}</span>
        </button>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setResetModalOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-[24px] sm:rounded-[24px] p-5 shadow-2xl border border-[#E5EBE6]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[18px] font-bold text-[#1A241E]">
                {lang === 'bn' ? 'দৈনিক তথ্য রিসেট করুন' : 'Reset Daily Data'}
              </h3>
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-xl hover:bg-[#F2F6F3] text-[#49554E] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#58655E] mb-4 leading-relaxed">
              {lang === 'bn'
                ? 'আপনি শুধু আজকের নির্বাচিত দিনের তথ্য রিসেট করতে চান, নাকি সব দিনের সংরক্ষিত দৈনিক তথ্য মুছে ফেলতে চান? (আপনার বিভাগ ও অপশন সেটিংস অক্ষুণ্ণ থাকবে)'
                : 'Reset only the selected day, or clear all saved daily logs? (Your customized categories and options will stay intact.)'}
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onResetDay();
                  setResetModalOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-[#F4F8F5] hover:bg-[#E7F1E9] border border-[#DCE6DF] text-[#1D2822] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-[#136B3D]" />
                <span>
                  {lang === 'bn'
                    ? `এই দিনের তথ্য রিসেট (${formatFullDate(selectedDate, lang)})`
                    : `Reset Selected Day (${formatFullDate(selectedDate, lang)})`}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetAllDailyLogs();
                  setResetModalOpen(false);
                }}
                className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {lang === 'bn'
                    ? 'সব দিনের দৈনিক তথ্য মুছে ফেলুন'
                    : 'Clear All Daily Logs'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="w-full py-2.5 px-4 rounded-xl border border-[#DCE6DF] hover:bg-[#F7FAF8] text-[#49554E] font-medium text-sm transition-colors cursor-pointer"
              >
                {t.targets.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
