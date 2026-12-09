import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  Lock,
  Printer,
  Share2,
  Table,
} from 'lucide-react';
import {
  DailyLog,
  Language,
  TrackerSchema,
  UserProfile,
} from '../types/report';
import {
  addMonths,
  formatDigits,
  formatMonthYear,
  getMonthKey,
  getTodayStr,
} from '../utils/dateUtils';
import {
  buildMultiMonthReportData,
  buildMultiMonthShareText,
  formatMonthRangeSummary,
  formatRowGrandTotalText,
  formatRowMonthInlineValue,
  getMonthRangeKeys,
  getMonthYearSplit,
  getShortMonthLabel,
} from '../utils/multiMonthReport';
import { exportMultiMonthPdfReport } from '../utils/pdfExport';

interface MultiMonthReportViewProps {
  onBack: () => void;
  logs: Record<string, DailyLog>;
  schema: TrackerSchema;
  profile: UserProfile;
  iyanatDates?: Record<string, string>;
  lang: Language;
  onOpenProfileSettings: () => void;
  onShowToast: (msg: string) => void;
}

type ViewStyle = 'pdf' | 'text';

export const MultiMonthReportView: React.FC<MultiMonthReportViewProps> = ({
  onBack,
  logs,
  schema,
  profile,
  iyanatDates = {},
  lang,
  onOpenProfileSettings,
  onShowToast,
}) => {
  const currentMonth = getMonthKey(getTodayStr());

  const monthOptions = useMemo(() => {
    let earliest = addMonths(currentMonth, -23);
    Object.keys(logs).forEach((dateStr) => {
      const mk = dateStr.slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(mk) && mk < earliest) {
        earliest = mk;
      }
    });
    return getMonthRangeKeys(earliest, currentMonth);
  }, [logs, currentMonth]);

  const [fromMonth, setFromMonth] = useState<string>(() =>
    addMonths(currentMonth, -6)
  );
  const [toMonth, setToMonth] = useState<string>(currentMonth);
  const [viewStyle, setViewStyle] = useState<ViewStyle>('pdf');
  const [exporting, setExporting] = useState(false);

  const handleChangeFromMonth = (nextFrom: string) => {
    setFromMonth(nextFrom);
    if (nextFrom > toMonth) {
      setToMonth(nextFrom);
    }
  };

  const handleChangeToMonth = (nextTo: string) => {
    setToMonth(nextTo);
    if (nextTo < fromMonth) {
      setFromMonth(nextTo);
    }
  };

  const selectedMonthKeys = useMemo(
    () => getMonthRangeKeys(fromMonth, toMonth),
    [fromMonth, toMonth]
  );

  const reportData = useMemo(
    () =>
      buildMultiMonthReportData({
        monthKeys: selectedMonthKeys,
        logs,
        schema,
      }),
    [selectedMonthKeys, logs, schema]
  );

  const rangeSummary = useMemo(
    () => formatMonthRangeSummary(selectedMonthKeys, lang),
    [selectedMonthKeys, lang]
  );

  const categoryTitleMap = useMemo(() => {
    const map: Record<string, string> = {};
    reportData.sections.forEach((sec) => {
      map[sec.id] = sec.title;
    });
    return map;
  }, [reportData.sections]);

  const handleDownloadPdf = async () => {
    setExporting(true);
    try {
      await exportMultiMonthPdfReport({
        report: reportData,
        profile,
        iyanatDates,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleShareSummary = async () => {
    const text = buildMultiMonthShareText({
      report: reportData,
      profile,
      lang,
    });
    if (navigator.share) {
      try {
        await navigator.share({
          title:
            lang === 'bn'
              ? `কয়েক মাসের রিপোর্ট (${rangeSummary})`
              : `Multi-Month Report (${rangeSummary})`,
          text,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      onShowToast(
        lang === 'bn'
          ? 'রিপোর্টের সারসংক্ষেপ কপি করা হয়েছে'
          : 'Report summary copied to clipboard'
      );
    } catch {
      onShowToast(
        lang === 'bn'
          ? 'শেয়ার করতে সমস্যা হয়েছে'
          : 'Could not share summary'
      );
    }
  };

  const hasThana = Boolean(profile.thana && profile.thana.trim());
  const hasBranch = Boolean(profile.branch && profile.branch.trim());

  const profileNoticeText = useMemo(() => {
    if (lang === 'bn') {
      if (!hasThana) return 'প্রোফাইল থেকে নেওয়া · থানা দেওয়া নেই';
      if (!hasBranch) return 'প্রোফাইল থেকে নেওয়া · শাখা দেওয়া নেই';
      return 'প্রোফাইল থেকে নেওয়া';
    }
    if (!hasThana) return 'From profile · Thana not added';
    if (!hasBranch) return 'From profile · Branch not added';
    return 'Loaded from profile';
  }, [hasThana, hasBranch, lang]);

  return (
    <div className="min-h-screen bg-[#F4F7F5] text-[#1D2822] flex flex-col">
      {/* Emerald Top Header matching screenshot */}
      <header className="bg-[#136B3D] text-white h-[64px] px-3 sm:px-5 flex items-center gap-2.5 sticky top-0 z-30 shadow-xs no-print">
        <button
          type="button"
          onClick={onBack}
          aria-label={lang === 'bn' ? 'পেছনে যান' : 'Back'}
          className="w-11 h-11 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h1 className="text-[20px] font-bold tracking-tight truncate">
          {lang === 'bn' ? 'কয়েক মাসের রিপোর্ট' : 'Multi-Month Report'}
        </h1>
      </header>

      <div className="w-full max-w-3xl mx-auto px-4 py-4 pb-12 space-y-4">
        {/* মাস বাছাই Card */}
        <section className="bg-white rounded-[22px] border border-[#DCE5DE] p-5 shadow-2xs space-y-4">
          <h2 className="text-[17px] font-bold text-[#136B3D]">
            {lang === 'bn' ? 'মাস বাছাই' : 'Select Months'}
          </h2>

          {/* Outlined floating-label dropdowns */}
          <div className="space-y-4 pt-1">
            <div className="relative rounded-2xl border border-[#C7D2CB] focus-within:border-[#136B3D] focus-within:ring-1 focus-within:ring-[#136B3D] bg-white transition-colors">
              <label
                htmlFor="multi-from-month"
                className="absolute -top-2.5 left-3.5 bg-white px-1.5 text-[12px] font-medium text-[#4E5C54]"
              >
                {lang === 'bn' ? 'যে মাস থেকে' : 'From Month'}
              </label>
              <select
                id="multi-from-month"
                value={fromMonth}
                onChange={(e) => handleChangeFromMonth(e.target.value)}
                className="w-full h-[54px] px-4 pr-10 bg-transparent text-[16px] font-medium text-[#151E19] appearance-none outline-none cursor-pointer"
              >
                {monthOptions.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthYear(mk, lang)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-5 h-5 text-[#4E5C54] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="relative rounded-2xl border border-[#C7D2CB] focus-within:border-[#136B3D] focus-within:ring-1 focus-within:ring-[#136B3D] bg-white transition-colors">
              <label
                htmlFor="multi-to-month"
                className="absolute -top-2.5 left-3.5 bg-white px-1.5 text-[12px] font-medium text-[#4E5C54]"
              >
                {lang === 'bn' ? 'যে মাস পর্যন্ত' : 'To Month'}
              </label>
              <select
                id="multi-to-month"
                value={toMonth}
                onChange={(e) => handleChangeToMonth(e.target.value)}
                className="w-full h-[54px] px-4 pr-10 bg-transparent text-[16px] font-medium text-[#151E19] appearance-none outline-none cursor-pointer"
              >
                {monthOptions.map((mk) => (
                  <option key={mk} value={mk}>
                    {formatMonthYear(mk, lang)}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-5 h-5 text-[#4E5C54] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Profile Name / Branch / Thana Rows */}
          <div className="grid grid-cols-[72px_1fr] gap-y-2 text-[15px] pt-1">
            <span className="text-[#5C6A62]">
              {lang === 'bn' ? 'নাম' : 'Name'}
            </span>
            <span className="font-medium text-[#151E19] break-words">
              {profile.name?.trim() || '—'}
            </span>

            <span className="text-[#5C6A62]">
              {lang === 'bn' ? 'শাখা' : 'Branch'}
            </span>
            <span className="font-medium text-[#151E19] break-words">
              {profile.branch?.trim() || '—'}
            </span>

            <span className="text-[#5C6A62]">
              {lang === 'bn' ? 'থানা' : 'Thana'}
            </span>
            <span className="font-medium text-[#151E19] break-words">
              {profile.thana?.trim() || '—'}
            </span>
          </div>

          {/* Bottom Lock Row */}
          <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5 text-[12.5px] text-[#5C6A62] leading-snug">
              <Lock className="w-4 h-4 shrink-0 text-[#5C6A62]" />
              <span>{profileNoticeText}</span>
            </div>

            <button
              type="button"
              onClick={onOpenProfileSettings}
              className="text-[13.5px] font-semibold text-[#136B3D] hover:underline py-1 cursor-pointer shrink-0 no-print"
            >
              {!hasThana
                ? lang === 'bn'
                  ? 'প্রোফাইলে থানা দিন'
                  : 'Add Thana in Profile'
                : lang === 'bn'
                ? 'প্রোফাইল আপডেট'
                : 'Edit Profile'}
            </button>
          </div>
        </section>

        {/* Segmented Control (PDF | লেখায়) */}
        <div className="no-print">
          <div
            className="inline-flex rounded-full border border-[#7E8C84] overflow-hidden bg-white"
            role="tablist"
            aria-label={lang === 'bn' ? 'ভিউ ধরন' : 'Report View Mode'}
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewStyle === 'pdf'}
              onClick={() => setViewStyle('pdf')}
              className={`h-[44px] px-5 flex items-center gap-2 text-[14.5px] font-semibold border-r border-[#7E8C84] transition-colors cursor-pointer ${
                viewStyle === 'pdf'
                  ? 'bg-[#CBE5D4] text-[#153524]'
                  : 'bg-white text-[#1D2822] hover:bg-[#F4F8F5]'
              }`}
            >
              {viewStyle === 'pdf' ? (
                <Check className="w-4 h-4 stroke-[2.5]" />
              ) : (
                <Table className="w-4 h-4" />
              )}
              <span>PDF</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewStyle === 'text'}
              onClick={() => setViewStyle('text')}
              className={`h-[44px] px-5 flex items-center gap-2 text-[14.5px] font-semibold transition-colors cursor-pointer ${
                viewStyle === 'text'
                  ? 'bg-[#CBE5D4] text-[#153524]'
                  : 'bg-white text-[#1D2822] hover:bg-[#F4F8F5]'
              }`}
            >
              {viewStyle === 'text' ? (
                <Check className="w-4 h-4 stroke-[2.5]" />
              ) : (
                <AlignLeft className="w-4 h-4" />
              )}
              <span>{lang === 'bn' ? 'লেখায়' : 'Text'}</span>
            </button>
          </div>
        </div>

        {/* Action Row: PDF ডাউনলোড | শেয়ার | Print */}
        <div className="flex items-center gap-2.5 flex-wrap no-print">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadPdf()}
            className="h-[44px] px-5 rounded-full bg-[#136B3D] hover:bg-[#0E5430] disabled:opacity-60 text-white text-[14.5px] font-semibold flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {exporting
                ? lang === 'bn'
                  ? 'তৈরি হচ্ছে...'
                  : 'Generating...'
                : lang === 'bn'
                ? 'PDF ডাউনলোড'
                : 'PDF Download'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleShareSummary()}
            className="h-[44px] px-5 rounded-full bg-white hover:bg-[#F4F8F5] border border-[#136B3D] text-[#136B3D] text-[14.5px] font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{lang === 'bn' ? 'শেয়ার' : 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label={lang === 'bn' ? 'প্রিন্ট করুন' : 'Print'}
            className="w-[44px] h-[44px] rounded-full bg-white hover:bg-[#F4F8F5] border border-[#7E8C84] text-[#1D2822] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>

        {/* Mode 1: PDF Register Table Preview */}
        {viewStyle === 'pdf' && (
          <section className="bg-white rounded-[20px] border border-[#DCE5DE] p-3 shadow-2xs">
            <div className="overflow-x-auto rounded-lg border border-[#D3DDD6]">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-20 bg-white border-b border-r border-[#D3DDD6] px-3 py-2.5 text-left text-[13px] font-bold text-[#1D2822] min-w-[148px]">
                      {lang === 'bn' ? 'বিষয়' : 'Subject'}
                    </th>
                    {selectedMonthKeys.map((mk) => {
                      const split = getMonthYearSplit(mk, lang);
                      return (
                        <th
                          key={mk}
                          className="border-b border-r border-[#D3DDD6] px-3 py-2.5 min-w-[82px] bg-white align-middle"
                        >
                          <div className="text-[13.5px] font-bold text-[#151E19] leading-tight">
                            {split.month}
                          </div>
                          <div className="text-[13px] font-bold text-[#151E19] leading-tight mt-0.5 tabular-nums">
                            {split.year}
                          </div>
                        </th>
                      );
                    })}
                    <th className="sticky right-0 z-20 bg-[#D9F1DF] border-b border-[#C5DFCD] px-3 py-2.5 min-w-[78px] text-[14px] font-bold text-[#124A29] align-middle">
                      {lang === 'bn' ? 'মোট' : 'Total'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.flatRows.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAFCFA]">
                      <td className="sticky left-0 z-10 bg-white border-b border-r border-[#D3DDD6] px-3 py-2.5 text-left align-middle">
                        <span className="block text-[11px] font-semibold text-[#136B3D] leading-tight">
                          {categoryTitleMap[row.categoryId] || ''}
                        </span>
                        <span className="block text-[13px] font-medium text-[#1D2822] leading-snug">
                          {row.label}
                        </span>
                      </td>

                      {selectedMonthKeys.map((mk) => {
                        const stats = row.perMonth[mk] || { total: 0, days: 0 };
                        return (
                          <td
                            key={mk}
                            className="border-b border-r border-[#D3DDD6] px-2.5 py-2.5 text-[13.5px] text-[#1D2822] tabular-nums align-middle"
                          >
                            {stats.total > 0 &&
                              (row.kind === 'study_primary' ? (
                                <div className="leading-tight">
                                  <div className="text-[12px] font-medium text-[#3B4840]">
                                    {formatDigits(stats.days, lang)}{' '}
                                    {lang === 'bn' ? 'দিন' : 'd'}
                                  </div>
                                  <div className="text-[13.5px] font-bold mt-0.5">
                                    {formatDigits(stats.total, lang)}
                                  </div>
                                </div>
                              ) : (
                                <span className="font-semibold">
                                  {formatDigits(stats.total, lang)}
                                </span>
                              ))}
                          </td>
                        );
                      })}

                      <td className="sticky right-0 z-10 bg-[#DDF2E3] border-b border-[#C5DFCD] px-2.5 py-2.5 text-[14px] font-bold text-[#124A29] tabular-nums align-middle">
                        {row.kind === 'study_primary' ? (
                          <div className="leading-tight">
                            <div className="text-[12px] font-semibold">
                              {formatDigits(row.grandDays, lang)}{' '}
                              {lang === 'bn' ? 'দিন' : 'd'}
                            </div>
                            <div className="text-[14px] font-bold mt-0.5">
                              {formatDigits(row.grandTotal, lang)}
                            </div>
                          </div>
                        ) : row.kind === 'checkbox' ? (
                          <div className="leading-tight">
                            <div>{formatDigits(row.grandTotal, lang)}</div>
                            <div className="text-[11px] font-medium">
                              {lang === 'bn' ? 'দিন' : 'd'}
                            </div>
                          </div>
                        ) : (
                          <span>{formatDigits(row.grandTotal, lang)}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Mode 2: লেখায় (Text Summary Cards) */}
        {viewStyle === 'text' && (
          <div className="space-y-4">
            <div className="px-1 text-[15px] font-medium text-[#4E5C54]">
              {rangeSummary}
            </div>

            {reportData.sections.map((section) => (
              <section
                key={section.id}
                className="bg-white rounded-[22px] border border-[#DCE5DE] p-5 shadow-2xs"
              >
                <h3 className="text-[18px] font-bold text-[#136B3D] mb-3.5">
                  {section.title}
                </h3>

                <div className="space-y-4">
                  {section.rows.map((row) => {
                    const breakdown = selectedMonthKeys
                      .map((mk) => {
                        const stats = row.perMonth[mk] || { total: 0, days: 0 };
                        return `${getShortMonthLabel(
                          mk,
                          lang
                        )}: ${formatRowMonthInlineValue(row, stats, lang)}`;
                      })
                      .join(' · ');

                    return (
                      <div key={row.id}>
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[16px] font-medium text-[#1D2822]">
                            {row.label}
                          </span>
                          <span className="text-[15.5px] font-bold text-[#151E19] tabular-nums shrink-0">
                            {formatRowGrandTotalText(row, lang)}
                          </span>
                        </div>
                        <p className="mt-1 text-[13.5px] text-[#5C6A62] leading-relaxed">
                          {breakdown}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
