import { Language } from '../types/report';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function formatDigits(value: number | string, lang: Language): string {
  const str = String(value);
  if (lang === 'en') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const BN_WEEKDAYS_FULL = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

const EN_WEEKDAYS_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

// Monday-first short labels matching screenshot: সোম মঙ্গল বুধ বৃহঃ শুক্র শনি রবি
const BN_WEEKDAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
const EN_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayStr(): string {
  return toDateStr(new Date());
}

export function addDays(dateStr: string, delta: number): string {
  const date = parseDateStr(dateStr);
  date.setDate(date.getDate() + delta);
  return toDateStr(date);
}

export function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatFullDate(dateStr: string, lang: Language): string {
  const d = parseDateStr(dateStr);
  const weekday = lang === 'bn' ? BN_WEEKDAYS_FULL[d.getDay()] : EN_WEEKDAYS_FULL[d.getDay()];
  const day = formatDigits(d.getDate(), lang);
  const month = lang === 'bn' ? BN_MONTHS[d.getMonth()] : EN_MONTHS[d.getMonth()];
  const year = formatDigits(d.getFullYear(), lang);
  if (lang === 'bn') {
    return `${weekday}, ${day} ${month} ${year}`;
  }
  return `${weekday}, ${month} ${day}, ${year}`;
}

export function formatShortDate(dateStr: string, lang: Language): string {
  const d = parseDateStr(dateStr);
  const day = formatDigits(d.getDate(), lang);
  const month = lang === 'bn' ? BN_MONTHS[d.getMonth()] : EN_MONTHS[d.getMonth()];
  const year = formatDigits(d.getFullYear(), lang);
  if (lang === 'bn') {
    return `${day} ${month} ${year}`;
  }
  return `${month} ${day}, ${year}`;
}

export function formatMonthYear(monthKey: string, lang: Language): string {
  const [y, m] = monthKey.split('-').map(Number);
  const month = lang === 'bn' ? BN_MONTHS[m - 1] : EN_MONTHS[m - 1];
  const year = formatDigits(y, lang);
  return `${month} ${year}`;
}

export interface WeekDayItem {
  dateStr: string;
  shortLabel: string;
  dayNum: string;
}

export function getMondayBasedWeek(selectedDateStr: string, lang: Language): WeekDayItem[] {
  const d = parseDateStr(selectedDateStr);
  // getDay(): 0=Sun, 1=Mon, ..., 6=Sat. Convert so Mon=0 ... Sun=6
  const mondayOffset = (d.getDay() + 6) % 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - mondayOffset);

  const days: WeekDayItem[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const dateStr = toDateStr(cur);
    const shortLabel = lang === 'bn' ? BN_WEEKDAYS_SHORT[cur.getDay()] : EN_WEEKDAYS_SHORT[cur.getDay()];
    const dayNum = formatDigits(cur.getDate(), lang);
    days.push({ dateStr, shortLabel, dayNum });
  }
  return days;
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  const utcFrom = Date.UTC(fy, fm - 1, fd);
  const utcTo = Date.UTC(ty, tm - 1, td);
  return Math.round((utcTo - utcFrom) / 86400000);
}

export function getRollingWeek(endDateStr: string, lang: Language): WeekDayItem[] {
  const end = parseDateStr(endDateStr);
  const days: WeekDayItem[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const cur = new Date(end);
    cur.setDate(end.getDate() + offset);
    const dateStr = toDateStr(cur);
    const shortLabel = lang === 'bn' ? BN_WEEKDAYS_SHORT[cur.getDay()] : EN_WEEKDAYS_SHORT[cur.getDay()];
    const dayNum = formatDigits(cur.getDate(), lang);
    days.push({ dateStr, shortLabel, dayNum });
  }
  return days;
}

export function getDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const count = new Date(y, m, 0).getDate();
  const list: string[] = [];
  for (let day = 1; day <= count; day++) {
    list.push(`${monthKey}-${String(day).padStart(2, '0')}`);
  }
  return list;
}

export function getMonthCalendarGrid(monthKey: string): (string | null)[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  // Monday-based grid: Mon=0..Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const days = getDaysInMonth(monthKey);
  const grid: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    grid.push(null);
  }
  for (const d of days) {
    grid.push(d);
  }
  return grid;
}

export function getWeekdayHeaders(lang: Language): string[] {
  return lang === 'bn'
    ? ['সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি', 'রবি']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
}

export function getSundayBasedMonthGrid(monthKey: string): (string | null)[] {
  const [y, m] = monthKey.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1);
  // Sunday-first grid: Sun=0..Sat=6
  const startOffset = firstDay.getDay();
  const days = getDaysInMonth(monthKey);
  const grid: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    grid.push(null);
  }
  for (const d of days) {
    grid.push(d);
  }
  return grid;
}

export function getSundayFirstWeekdayHeaders(lang: Language): string[] {
  return lang === 'bn'
    ? ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}
