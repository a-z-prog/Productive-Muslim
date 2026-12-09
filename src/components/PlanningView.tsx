import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  FileDown,
  Loader2,
  Pencil,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import {
  DailyLog,
  Language,
  MonthlyPlan,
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
  getTodayStr,
} from '../utils/dateUtils';
import {
  createEmptyMonthlyPlan,
  getLogCheckValue,
  getLogCounterValue,
  PRAYER_ORDER,
} from '../utils/storage';
import {
  exportPlanningPdfReport,
  PlanningPdfCategorySection,
} from '../utils/pdfExport';

interface PlanningViewProps {
  monthKey: string;
  plans: Record<string, MonthlyPlan>;
  logs: Record<string, DailyLog>;
  schema: TrackerSchema;
  profile: UserProfile;
  onSavePlan: (plan: MonthlyPlan) => void;
  onUpdateSchema: (next: TrackerSchema) => void;
  onShowToast: (msg: string) => void;
  lang: Language;
  t: Translations;
}

interface PlanRowItem {
  key: string;
  kind: 'active_days' | 'field' | 'prayer_total' | 'prayer_jamaat';
  categoryId: string;
  fieldId?: string;
  label: string;
  achieved: number;
  target: number;
  unit: string;
  pct: number;
}

interface CategoryPlanGroup {
  categoryId: string;
  title: string;
  rows: PlanRowItem[];
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  monthKey,
  plans,
  logs,
  schema,
  profile,
  onSavePlan,
  onShowToast,
  lang,
  t,
}) => {
  const [editOpen, setEditOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const currentPlan = useMemo(
    () => plans[monthKey] || createEmptyMonthlyPlan(monthKey),
    [plans, monthKey]
  );

  const [draftGoals, setDraftGoals] = useState<Record<string, number>>({});
  const [draftActiveDayGoals, setDraftActiveDayGoals] = useState<
    Record<string, number>
  >({});

  const todayStr = getTodayStr();
  const currentMonthKey = getMonthKey(todayStr);
  const monthDays = useMemo(() => getDaysInMonth(monthKey), [monthKey]);

  const asOfLabel = useMemo(() => {
    if (monthKey === currentMonthKey) {
      return lang === 'bn'
        ? `বাস্তবায়ন: ${formatShortDate(todayStr, lang)} পর্যন্ত`
        : `Progress: up to ${formatShortDate(todayStr, lang)}`;
    }
    if (monthKey < currentMonthKey) {
      const lastDay = monthDays[monthDays.length - 1] || todayStr;
      return lang === 'bn'
        ? `বাস্তবায়ন: ${formatShortDate(lastDay, lang)} পর্যন্ত`
        : `Progress: up to ${formatShortDate(lastDay, lang)}`;
    }
    return lang === 'bn'
      ? `${formatMonthYear(monthKey, lang)}-এর নির্ধারিত লক্ষ্যমাত্রা`
      : `Planned targets for ${formatMonthYear(monthKey, lang)}`;
  }, [monthKey, currentMonthKey, todayStr, monthDays, lang]);

  const groups: CategoryPlanGroup[] = useMemo(() => {
    const visibleCategories = schema.categories.filter((c) => c.enabled);

    const fieldTotals: Record<string, number> = {};
    const checkDays: Record<string, number> = {};
    const categoryActiveDays: Record<string, number> = {};
    let totalPrayersOffered = 0;
    let totalPrayersJamaat = 0;

    monthDays.forEach((d) => {
      const l = logs[d];
      if (!l) return;

      visibleCategories.forEach((cat) => {
        let catActive = false;
        cat.fields
          .filter((f) => f.enabled)
          .forEach((f) => {
            if (f.type === 'counter') {
              const val = getLogCounterValue(l, f.id);
              fieldTotals[f.id] = (fieldTotals[f.id] || 0) + val;
              if (val > 0) catActive = true;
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
        if (l.prayers[p] !== 'none') totalPrayersOffered += 1;
        if (l.prayers[p] === 'jamaat') totalPrayersJamaat += 1;
      });
    });

    return visibleCategories.map((cat) => {
      const rows: PlanRowItem[] = [];
      const enabledFields = cat.fields.filter((f) => f.enabled);
      const prayerField = enabledFields.find((f) => f.type === 'prayers');
      const otherFields = enabledFields.filter((f) => f.type !== 'prayers');

      const calcPct = (achieved: number, target: number) =>
        target > 0 ? Math.round((achieved / target) * 100) : 0;

      // Study/Active days row for Quran & Hadith
      if (cat.id === 'quran' || cat.id === 'hadith') {
        const defaultDayGoal = 0;
        const dayTarget =
          currentPlan.activeDayGoals?.[cat.id] ?? defaultDayGoal;
        const achievedDays = categoryActiveDays[cat.id] || 0;
        rows.push({
          key: `active_days:${cat.id}`,
          kind: 'active_days',
          categoryId: cat.id,
          label: lang === 'bn' ? 'অধ্যয়নের দিন' : 'Study Days',
          achieved: achievedDays,
          target: dayTarget,
          unit: lang === 'bn' ? 'দিন' : 'days',
          pct: calcPct(achievedDays, dayTarget),
        });
      }

      if (prayerField) {
        const totalTarget =
          currentPlan.goalOverrides?.['__prayers_total__'] ??
          (prayerField.monthlyGoal || 0);
        rows.push({
          key: '__prayers_total__',
          kind: 'prayer_total',
          categoryId: cat.id,
          label: lang === 'bn' ? 'মোট সালাত আদায়' : 'Total Prayers',
          achieved: totalPrayersOffered,
          target: totalTarget,
          unit: lang === 'bn' ? 'ওয়াক্ত' : 'waqt',
          pct: calcPct(totalPrayersOffered, totalTarget),
        });

        const jamaatTarget =
          currentPlan.goalOverrides?.['__prayers_jamaat__'] ?? 0;
        rows.push({
          key: '__prayers_jamaat__',
          kind: 'prayer_jamaat',
          categoryId: cat.id,
          label: `${schema.prayerStatusLabels.jamaat} ${lang === 'bn' ? 'আদায়' : 'Prayers'}`,
          achieved: totalPrayersJamaat,
          target: jamaatTarget,
          unit: lang === 'bn' ? 'ওয়াক্ত' : 'waqt',
          pct: calcPct(totalPrayersJamaat, jamaatTarget),
        });
      }

      otherFields.forEach((field) => {
        const isCounter = field.type === 'counter';
        const achieved = isCounter
          ? fieldTotals[field.id] || 0
          : checkDays[field.id] || 0;
        const target =
          currentPlan.goalOverrides?.[field.id] ?? (field.monthlyGoal || 0);
        const unit = isCounter ? field.unit : lang === 'bn' ? 'দিন' : 'days';
        rows.push({
          key: field.id,
          kind: 'field',
          categoryId: cat.id,
          fieldId: field.id,
          label: field.label,
          achieved,
          target,
          unit,
          pct: calcPct(achieved, target),
        });
      });

      return {
        categoryId: cat.id,
        title: cat.title,
        rows,
      };
    });
  }, [schema, logs, monthDays, currentPlan, lang]);

  useEffect(() => {
    if (!editOpen) return;
    const gMap: Record<string, number> = {};
    const dMap: Record<string, number> = {};
    groups.forEach((grp) => {
      grp.rows.forEach((row) => {
        if (row.kind === 'active_days') {
          dMap[row.categoryId] = row.target;
        } else {
          gMap[row.key] = row.target;
        }
      });
    });
    setDraftGoals(gMap);
    setDraftActiveDayGoals(dMap);
  }, [editOpen, groups]);

  const handleSaveTargets = () => {
    const nextPlan: MonthlyPlan = {
      ...currentPlan,
      monthKey,
      goalOverrides: {
        ...(currentPlan.goalOverrides || {}),
        ...draftGoals,
      },
      activeDayGoals: {
        ...(currentPlan.activeDayGoals || {}),
        ...draftActiveDayGoals,
      },
    };
    onSavePlan(nextPlan);
    setEditOpen(false);
    onShowToast(t.planning.planSavedToast);
  };

  const handleDownloadPdf = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const pdfSections: PlanningPdfCategorySection[] = groups.map((g) => ({
        title: g.title,
        items: g.rows.map((r) => ({
          label: r.label,
          achieved: r.achieved,
          target: r.target,
          unit: r.unit,
          pct: r.pct,
        })),
      }));
      await exportPlanningPdfReport({
        monthKey,
        asOfLabel,
        sections: pdfSections,
        profile,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const monthLabel = formatMonthYear(monthKey, lang);
    const lines: string[] = [
      `${lang === 'bn' ? 'মাসিক পরিকল্পনা' : t.planning.title} — ${monthLabel}`,
      asOfLabel,
    ];
    groups.forEach((g) => {
      lines.push(`\n${g.title}:`);
      g.rows.forEach((r) => {
        const u = r.unit ? ` ${r.unit}` : '';
        lines.push(
          `• ${r.label}: ${formatDigits(r.achieved, lang)} / ${formatDigits(r.target, lang)}${u} (${formatDigits(r.pct, lang)}%)`
        );
      });
    });

    const text = lines.join('\n');
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${lang === 'bn' ? 'মাসিক পরিকল্পনা' : t.planning.title} — ${monthLabel}`,
          text,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        onShowToast(
          lang === 'bn'
            ? 'পরিকল্পনার সারসংক্ষেপ কপি হয়েছে'
            : 'Plan summary copied'
        );
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4 pb-44 lg:px-8 lg:pt-6 lg:pb-12">
      {/* Top Implementation Date + Edit Button Row matching Screenshot */}
      <div className="flex items-center justify-between gap-3 mb-4 lg:mb-5">
        <div className="text-[14.5px] lg:text-[16px] font-medium text-[#46534B]">
          {asOfLabel}
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="px-4 py-2 min-h-[42px] rounded-[16px] border-[1.5px] border-[#136B3D] bg-white hover:bg-[#EEF5F0] text-[#136B3D] text-[15px] font-semibold flex items-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Pencil className="w-4 h-4" />
          <span>{lang === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
        </button>
      </div>

      {/* Category Progress Cards driven directly by Daily Schema */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-start">
        {groups.map((group) => (
          <section
            key={group.categoryId}
            className="bg-white rounded-[20px] p-5 border border-[#E5EBE6] shadow-[0_1px_2px_rgba(19,107,61,0.03)]"
          >
            <h2 className="text-[19px] font-semibold text-[#136B3D] mb-4">
              {group.title}
            </h2>

            <div className="space-y-4">
              {group.rows.map((row) => {
                const isComplete = row.pct >= 100;
                const isMid = row.pct >= 50 && row.pct < 100;
                const clampedWidth = Math.max(0, Math.min(100, row.pct));

                const barColor = isComplete
                  ? 'bg-[#136B3D]'
                  : isMid
                  ? 'bg-[#D97706]'
                  : 'bg-[#B91C1C]';

                const pctColor = isComplete
                  ? 'text-[#136B3D]'
                  : isMid
                  ? 'text-[#B45309]'
                  : 'text-[#B91C1C]';

                return (
                  <div key={row.key}>
                    <div className="flex items-baseline justify-between gap-3 mb-2">
                      <span className="text-[15.5px] font-medium text-[#1D2822]">
                        {row.label}
                      </span>
                      <span className="text-[15px] tabular-nums shrink-0">
                        <strong className="font-bold text-[#1A241E]">
                          {formatDigits(row.achieved, lang)}
                        </strong>
                        <span className="text-[#5B6860] font-normal">
                          {' '}
                          / {formatDigits(row.target, lang)}
                          {row.unit ? ` ${row.unit}` : ''}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2.5 rounded-full bg-[#E3E7E4] overflow-hidden">
                        {clampedWidth > 0 && (
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${clampedWidth}%` }}
                          />
                        )}
                      </div>
                      <div
                        className={`min-w-[54px] flex items-center justify-end gap-1 text-[13.5px] font-bold tabular-nums shrink-0 ${pctColor}`}
                      >
                        {isComplete && (
                          <CheckCircle2 className="w-4 h-4 text-[#136B3D] shrink-0" />
                        )}
                        <span>{formatDigits(row.pct, lang)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {group.rows.length === 0 && (
                <div className="text-sm text-[#6B7971] py-2">
                  {lang === 'bn'
                    ? 'এই বিভাগে কোনো সক্রিয় অপশন নেই।'
                    : 'No active options in this category.'}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Bottom Action Bar matching Screenshot (`PDF ডাউনলোড` | `শেয়ার` | Print icon) */}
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

      {/* Edit Monthly Targets Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setEditOpen(false)}
          />

          <div className="relative z-10 w-full sm:max-w-2xl bg-white rounded-t-[24px] sm:rounded-[24px] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="bg-[#136B3D] text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-[18px] font-semibold">
                  {lang === 'bn'
                    ? `${formatMonthYear(monthKey, lang)} — মাসিক লক্ষ্যমাত্রা সম্পাদনা`
                    : `Edit Monthly Targets — ${formatMonthYear(monthKey, lang)}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label={t.targets.cancelBtn}
                className="w-9 h-9 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {groups.map((grp) => (
                <div
                  key={grp.categoryId}
                  className="rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] p-4 space-y-3"
                >
                  <h3 className="text-[16px] font-semibold text-[#136B3D]">
                    {grp.title}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {grp.rows.map((row) => {
                      const val =
                        row.kind === 'active_days'
                          ? draftActiveDayGoals[row.categoryId] ?? row.target
                          : draftGoals[row.key] ?? row.target;
                      return (
                        <div key={row.key}>
                          <label className="block text-xs font-medium text-[#4A5850] mb-1">
                            {row.label}
                            {row.unit ? ` (${row.unit})` : ''}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={val}
                            onChange={(e) => {
                              const nextVal = Math.max(
                                0,
                                Number(e.target.value) || 0
                              );
                              if (row.kind === 'active_days') {
                                setDraftActiveDayGoals((prev) => ({
                                  ...prev,
                                  [row.categoryId]: nextVal,
                                }));
                              } else {
                                setDraftGoals((prev) => ({
                                  ...prev,
                                  [row.key]: nextVal,
                                }));
                              }
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-[15px] font-semibold text-[#1D2822] tabular-nums"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-4 border-t border-[#E5EBE6] bg-[#FAFBF9] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[#D4DFD7] hover:bg-white text-[#3E4C44] text-sm font-medium cursor-pointer"
              >
                {t.targets.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleSaveTargets}
                className="px-5 py-2.5 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{t.targets.saveChangesBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
