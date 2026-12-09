import {
  DailyLog,
  Language,
  TrackerSchema,
  UserProfile,
} from '../types/report';
import { addMonths, formatDigits, formatMonthYear } from './dateUtils';
import { getLogCheckValue, getLogCounterValue, PRAYER_ORDER } from './storage';

export interface MultiMonthCellStats {
  total: number;
  days: number;
}

export interface MultiMonthRowItem {
  id: string;
  categoryId: string;
  label: string; // e.g., "অধ্যয়ন (আয়াত)"
  shortLabel: string; // e.g., "অধ্যয়ন"
  kind:
    | 'study_primary'
    | 'counter'
    | 'checkbox'
    | 'prayer_jamaat'
    | 'prayer_alone'
    | 'prayer_qaza';
  perMonth: Record<string, MultiMonthCellStats>;
  grandTotal: number;
  grandDays: number;
}

export interface MultiMonthCategorySection {
  id: string;
  title: string;
  rows: MultiMonthRowItem[];
}

export interface MultiMonthReportData {
  monthKeys: string[];
  sections: MultiMonthCategorySection[];
  flatRows: MultiMonthRowItem[];
  loggedDaysByMonth: Record<string, number>;
  totalLoggedDays: number;
}

export function getMonthRangeKeys(fromMonth: string, toMonth: string): string[] {
  const start = fromMonth <= toMonth ? fromMonth : toMonth;
  const end = fromMonth <= toMonth ? toMonth : fromMonth;
  const result: string[] = [];
  let cur = start;
  let guard = 0;
  while (cur <= end && guard < 36) {
    result.push(cur);
    cur = addMonths(cur, 1);
    guard += 1;
  }
  return result;
}

export function getShortMonthLabel(monthKey: string, lang: Language): string {
  const full = formatMonthYear(monthKey, lang);
  return full.split(' ')[0] || full;
}

export function getMonthYearSplit(
  monthKey: string,
  lang: Language
): { month: string; year: string } {
  const parts = formatMonthYear(monthKey, lang).split(' ');
  return {
    month: parts[0] || monthKey,
    year: parts[1] || formatDigits(monthKey.slice(0, 4), lang),
  };
}

export function formatMonthRangeSummary(
  monthKeys: string[],
  lang: Language
): string {
  if (monthKeys.length === 0) return '';
  const first = monthKeys[0];
  const last = monthKeys[monthKeys.length - 1];
  const firstSplit = getMonthYearSplit(first, lang);
  const lastSplit = getMonthYearSplit(last, lang);
  const count = formatDigits(monthKeys.length, lang);

  if (monthKeys.length === 1) {
    return lang === 'bn'
      ? `${firstSplit.month} ${firstSplit.year} · ${count} মাস`
      : `${firstSplit.month} ${firstSplit.year} · ${count} month`;
  }

  if (first.slice(0, 4) === last.slice(0, 4)) {
    return lang === 'bn'
      ? `${firstSplit.month} – ${lastSplit.month} ${lastSplit.year} · ${count} মাস`
      : `${firstSplit.month} – ${lastSplit.month} ${lastSplit.year} · ${count} months`;
  }

  return lang === 'bn'
    ? `${firstSplit.month} ${firstSplit.year} – ${lastSplit.month} ${lastSplit.year} · ${count} মাস`
    : `${firstSplit.month} ${firstSplit.year} – ${lastSplit.month} ${lastSplit.year} · ${count} months`;
}

export function buildMultiMonthReportData(params: {
  monthKeys: string[];
  logs: Record<string, DailyLog>;
  schema: TrackerSchema;
}): MultiMonthReportData {
  const { monthKeys, logs, schema } = params;

  const logsByMonth: Record<string, DailyLog[]> = {};
  const loggedDaysByMonth: Record<string, number> = {};
  let totalLoggedDays = 0;

  monthKeys.forEach((mk) => {
    const matched = Object.values(logs).filter((l) => l.date.startsWith(mk));
    logsByMonth[mk] = matched;
    loggedDaysByMonth[mk] = matched.length;
    totalLoggedDays += matched.length;
  });

  const sections: MultiMonthCategorySection[] = [];
  const flatRows: MultiMonthRowItem[] = [];

  schema.categories
    .filter((c) => c.enabled)
    .forEach((cat) => {
      const enabledFields = cat.fields.filter((f) => f.enabled);
      if (enabledFields.length === 0) return;

      const rows: MultiMonthRowItem[] = [];
      let seenPrimaryStudyForCat = false;

      enabledFields.forEach((f) => {
        if (f.type === 'prayers') {
          const prayerKinds: {
            kind: 'prayer_jamaat' | 'prayer_alone' | 'prayer_qaza';
            status: 'jamaat' | 'alone' | 'qaza';
            label: string;
          }[] = [
            {
              kind: 'prayer_jamaat',
              status: 'jamaat',
              label: schema.prayerStatusLabels.jamaat,
            },
            {
              kind: 'prayer_alone',
              status: 'alone',
              label: schema.prayerStatusLabels.alone,
            },
            {
              kind: 'prayer_qaza',
              status: 'qaza',
              label: schema.prayerStatusLabels.qaza,
            },
          ];

          prayerKinds.forEach((pk) => {
            const perMonth: Record<string, MultiMonthCellStats> = {};
            let grandTotal = 0;
            let grandDays = 0;

            monthKeys.forEach((mk) => {
              let mTotal = 0;
              let mDays = 0;
              logsByMonth[mk].forEach((log) => {
                const count = PRAYER_ORDER.filter(
                  (p) => log.prayers?.[p] === pk.status
                ).length;
                if (count > 0) {
                  mTotal += count;
                  mDays += 1;
                }
              });
              perMonth[mk] = { total: mTotal, days: mDays };
              grandTotal += mTotal;
              grandDays += mDays;
            });

            const row: MultiMonthRowItem = {
              id: `${cat.id}__${pk.kind}`,
              categoryId: cat.id,
              label: pk.label,
              shortLabel: pk.label,
              kind: pk.kind,
              perMonth,
              grandTotal,
              grandDays,
            };
            rows.push(row);
            flatRows.push(row);
          });
          return;
        }

        if (f.type === 'counter') {
          const isPrimaryStudy =
            !seenPrimaryStudyForCat &&
            (cat.id === 'quran' || cat.id === 'hadith');
          seenPrimaryStudyForCat = true;

          const perMonth: Record<string, MultiMonthCellStats> = {};
          let grandTotal = 0;
          let grandDays = 0;

          monthKeys.forEach((mk) => {
            let mTotal = 0;
            let mDays = 0;
            logsByMonth[mk].forEach((log) => {
              const val = getLogCounterValue(log, f.id);
              if (val > 0) {
                mTotal += val;
                mDays += 1;
              }
            });
            perMonth[mk] = { total: mTotal, days: mDays };
            grandTotal += mTotal;
            grandDays += mDays;
          });

          const fullLabel = f.unit ? `${f.label} (${f.unit})` : f.label;
          const row: MultiMonthRowItem = {
            id: `${cat.id}__${f.id}`,
            categoryId: cat.id,
            label: fullLabel,
            shortLabel: f.label,
            kind: isPrimaryStudy ? 'study_primary' : 'counter',
            perMonth,
            grandTotal,
            grandDays,
          };
          rows.push(row);
          flatRows.push(row);
          return;
        }

        if (f.type === 'checkbox') {
          const perMonth: Record<string, MultiMonthCellStats> = {};
          let grandTotal = 0;
          let grandDays = 0;

          monthKeys.forEach((mk) => {
            let mTotal = 0;
            logsByMonth[mk].forEach((log) => {
              if (getLogCheckValue(log, f.id)) {
                mTotal += 1;
              }
            });
            perMonth[mk] = { total: mTotal, days: mTotal };
            grandTotal += mTotal;
            grandDays += mTotal;
          });

          const row: MultiMonthRowItem = {
            id: `${cat.id}__${f.id}`,
            categoryId: cat.id,
            label: f.label,
            shortLabel: f.label,
            kind: 'checkbox',
            perMonth,
            grandTotal,
            grandDays,
          };
          rows.push(row);
          flatRows.push(row);
        }
      });

      if (rows.length > 0) {
        sections.push({
          id: cat.id,
          title: cat.title,
          rows,
        });
      }
    });

  return {
    monthKeys,
    sections,
    flatRows,
    loggedDaysByMonth,
    totalLoggedDays,
  };
}

export function formatRowGrandTotalText(
  row: MultiMonthRowItem,
  lang: Language
): string {
  if (row.kind === 'study_primary') {
    return lang === 'bn'
      ? `মোট ${formatDigits(row.grandDays, lang)} দিন, ${formatDigits(row.grandTotal, lang)}`
      : `Total ${row.grandDays} d, ${row.grandTotal}`;
  }
  if (row.kind === 'checkbox') {
    return lang === 'bn'
      ? `মোট ${formatDigits(row.grandTotal, lang)} দিন`
      : `Total ${row.grandTotal} d`;
  }
  return lang === 'bn'
    ? `মোট ${formatDigits(row.grandTotal, lang)}`
    : `Total ${row.grandTotal}`;
}

export function formatRowMonthInlineValue(
  row: MultiMonthRowItem,
  stats: MultiMonthCellStats,
  lang: Language
): string {
  if (stats.total <= 0) return '–';
  if (row.kind === 'study_primary') {
    return lang === 'bn'
      ? `${formatDigits(stats.days, lang)} দিন, ${formatDigits(stats.total, lang)}`
      : `${stats.days}d, ${stats.total}`;
  }
  if (row.kind === 'checkbox') {
    return lang === 'bn'
      ? `${formatDigits(stats.total, lang)} দিন`
      : `${stats.total}d`;
  }
  return formatDigits(stats.total, lang);
}

export function buildMultiMonthShareText(params: {
  report: MultiMonthReportData;
  profile: UserProfile;
  lang: Language;
}): string {
  const { report, profile, lang } = params;
  const headerRange = formatMonthRangeSummary(report.monthKeys, lang);
  const lines: string[] = [
    lang === 'bn' ? 'কয়েক মাসের রিপোর্ট' : 'Multi-Month Report',
    `${lang === 'bn' ? 'নাম' : 'Name'}: ${profile.name || '—'}`,
  ];
  if (profile.branch?.trim()) {
    lines.push(`${lang === 'bn' ? 'শাখা' : 'Branch'}: ${profile.branch.trim()}`);
  }
  if (profile.thana?.trim()) {
    lines.push(`${lang === 'bn' ? 'থানা' : 'Thana'}: ${profile.thana.trim()}`);
  }
  lines.push(headerRange, '');

  report.sections.forEach((sec) => {
    lines.push(`▸ ${sec.title}`);
    sec.rows.forEach((row) => {
      const totalTxt = formatRowGrandTotalText(row, lang);
      const breakdown = report.monthKeys
        .map(
          (mk) =>
            `${getShortMonthLabel(mk, lang)}: ${formatRowMonthInlineValue(
              row,
              row.perMonth[mk] || { total: 0, days: 0 },
              lang
            )}`
        )
        .join(' · ');
      lines.push(`• ${row.label} — ${totalTxt}`);
      lines.push(`  ${breakdown}`);
    });
    lines.push('');
  });

  return lines.join('\n').trim();
}
