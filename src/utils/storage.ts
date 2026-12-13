import {
  DailyLog,
  Language,
  MonthlyPlan,
  PrayerName,
  PrayerSubOptionConfig,
  TargetGoals,
  TargetPerson,
  TrackerFieldConfig,
  TrackerSchema,
  UserProfile,
} from '../types/report';
const KEYS = {
  logs: 'daily_report_logs_v1',
  targets: 'daily_report_targets_v1',
  plans: 'daily_report_plans_v1',
  profile: 'daily_report_profile_v1',
  schema: 'daily_report_schema_v1',
  peopleTargets: 'daily_report_people_targets_v1',
  iyanatDates: 'daily_report_iyanat_dates_v1',
  seeded: 'daily_report_seeded_v1',
};

export const PRAYER_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function createDefaultPrayerSubOptions(
  lang: Language = 'bn'
): Record<PrayerName, PrayerSubOptionConfig[]> {
  if (lang === 'en') {
    return {
      fajr: [
        { id: 'fajr_sunnah', label: 'Sunnah Muakkadah (2)', enabled: true },
        { id: 'fajr_farz', label: 'Farz (2)', enabled: true },
      ],
      dhuhr: [
        { id: 'dhuhr_sunnah_before', label: 'Sunnah Muakkadah (4)', enabled: true },
        { id: 'dhuhr_farz', label: 'Farz (4)', enabled: true },
        { id: 'dhuhr_sunnah_after', label: 'Sunnah Muakkadah (2)', enabled: true },
        { id: 'dhuhr_nafl', label: 'Nafl (2)', enabled: true },
      ],
      asr: [
        { id: 'asr_sunnah', label: 'Sunnah (4)', enabled: true },
        { id: 'asr_farz', label: 'Farz (4)', enabled: true },
      ],
      maghrib: [
        { id: 'maghrib_farz', label: 'Farz (3)', enabled: true },
        { id: 'maghrib_sunnah', label: 'Sunnah Muakkadah (2)', enabled: true },
        { id: 'maghrib_nafl', label: 'Nafl (2)', enabled: true },
      ],
      isha: [
        { id: 'isha_sunnah_before', label: 'Sunnah (4)', enabled: true },
        { id: 'isha_farz', label: 'Farz (4)', enabled: true },
        { id: 'isha_sunnah_after', label: 'Sunnah Muakkadah (2)', enabled: true },
        { id: 'isha_witr', label: 'Witr (3)', enabled: true },
        { id: 'isha_nafl', label: 'Nafl (2)', enabled: true },
      ],
    };
  }

  return {
    fajr: [
      { id: 'fajr_sunnah', label: 'সুন্নতে মুয়াক্কাদা (২)', enabled: true },
      { id: 'fajr_farz', label: 'ফরজ (২)', enabled: true },
    ],
    dhuhr: [
      { id: 'dhuhr_sunnah_before', label: 'সুন্নতে মুয়াক্কাদা (৪)', enabled: true },
      { id: 'dhuhr_farz', label: 'ফরজ (৪)', enabled: true },
      { id: 'dhuhr_sunnah_after', label: 'সুন্নতে মুয়াক্কাদা (২)', enabled: true },
      { id: 'dhuhr_nafl', label: 'নফল (২)', enabled: true },
    ],
    asr: [
      { id: 'asr_sunnah', label: 'সুন্নত (৪)', enabled: true },
      { id: 'asr_farz', label: 'ফরজ (৪)', enabled: true },
    ],
    maghrib: [
      { id: 'maghrib_farz', label: 'ফরজ (৩)', enabled: true },
      { id: 'maghrib_sunnah', label: 'সুন্নতে মুয়াক্কাদা (২)', enabled: true },
      { id: 'maghrib_nafl', label: 'নফল (২)', enabled: true },
    ],
    isha: [
      { id: 'isha_sunnah_before', label: 'সুন্নত (৪)', enabled: true },
      { id: 'isha_farz', label: 'ফরজ (৪)', enabled: true },
      { id: 'isha_sunnah_after', label: 'সুন্নতে মুয়াক্কাদা (২)', enabled: true },
      { id: 'isha_witr', label: 'বিতর (৩)', enabled: true },
      { id: 'isha_nafl', label: 'নফল (২)', enabled: true },
    ],
  };
}

export function createDefaultSchema(lang: Language = 'bn'): TrackerSchema {
  if (lang === 'en') {
    return {
      prayerLabels: {
        fajr: 'Fajr',
        dhuhr: 'Dhuhr',
        asr: 'Asr',
        maghrib: 'Maghrib',
        isha: 'Isha',
      },
      prayerStatusLabels: {
        jamaat: 'Jamaat',
        alone: 'Alone',
        qaza: 'Qaza',
        none: 'Missed',
      },
      prayerSubOptions: createDefaultPrayerSubOptions('en'),
      categories: [
        {
          id: 'quran',
          title: 'Quran',
          enabled: true,
          fields: [
            { id: 'quranStudy', label: 'Study', unit: 'Ayahs', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'quranMemorize', label: 'Memorize', unit: 'Ayahs', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'quranDars', label: 'Dars', unit: 'Sessions', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          ],
        },
        {
          id: 'hadith',
          title: 'Hadith',
          enabled: true,
          fields: [
            { id: 'hadithStudy', label: 'Study', unit: 'Count', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'hadithMemorize', label: 'Memorize', unit: 'Count', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          ],
        },
        {
          id: 'prayers',
          title: 'Prayers (Salah)',
          enabled: true,
          fields: [
            { id: 'dailyPrayersBlock', label: '5 Daily Prayers', unit: '', type: 'prayers', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'tahajjudRakaat', label: 'Tahajjud / Nafl', unit: 'Rakaat', type: 'counter', step: 2, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          ],
        },
        {
          id: 'literature',
          title: 'Islamic Literature & Dhikr',
          enabled: true,
          fields: [
            { id: 'islamicBookPages', label: 'Islamic Book Reading', unit: 'Pages', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'masnunDua', label: 'Masnun Dua', unit: 'Count', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'istighfarCount', label: 'Tasbih & Istighfar', unit: 'x10', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'dawahCount', label: 'Dawah & Outreach', unit: 'People', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          ],
        },
        {
          id: 'personal',
          title: 'Personal Daily Tasks',
          enabled: true,
          fields: [
            { id: 'charityDone', label: 'Daily Charity / Sadaqah', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'selfEvaluation', label: 'End-of-Day Muhasabah', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'morning_evening_adhkar', label: 'Morning & Evening Adhkar', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'surah_mulk', label: 'Recite Surah Al-Mulk before sleep', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
            { id: 'parents_service', label: 'Check on parents & family', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          ],
        },
      ],
    };
  }

  return {
    prayerLabels: {
      fajr: 'ফজর',
      dhuhr: 'যোহর',
      asr: 'আসর',
      maghrib: 'মাগরিব',
      isha: 'এশা',
    },
    prayerStatusLabels: {
      jamaat: 'জামাআতে',
      alone: 'একাকী',
      qaza: 'কাজা',
      none: 'বাকি',
    },
    prayerSubOptions: createDefaultPrayerSubOptions('bn'),
    categories: [
      {
        id: 'quran',
        title: 'কুরআন',
        enabled: true,
        fields: [
          { id: 'quranStudy', label: 'অধ্যয়ন', unit: 'আয়াত', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'quranMemorize', label: 'মুখস্থ', unit: 'আয়াত', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'quranDars', label: 'দারস', unit: 'টি', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
        ],
      },
      {
        id: 'hadith',
        title: 'হাদীস',
        enabled: true,
        fields: [
          { id: 'hadithStudy', label: 'অধ্যয়ন', unit: 'টি', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'hadithMemorize', label: 'মুখস্থ', unit: 'টি', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
        ],
      },
      {
        id: 'prayers',
        title: 'নামাজ (সালাত)',
        enabled: true,
        fields: [
          { id: 'dailyPrayersBlock', label: 'পাঁচ ওয়াক্ত সালাত', unit: '', type: 'prayers', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'tahajjudRakaat', label: 'তাহাজ্জুদ / নফল', unit: 'রাকাত', type: 'counter', step: 2, dailyGoal: 0, monthlyGoal: 0, enabled: true },
        ],
      },
      {
        id: 'literature',
        title: 'ইসলামী সাহিত্য ও জিকির',
        enabled: true,
        fields: [
          { id: 'islamicBookPages', label: 'ইসলামী বই পড়া', unit: 'পৃষ্ঠা', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'masnunDua', label: 'মাসনূন দোয়া', unit: 'টি', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'istighfarCount', label: 'তাসবিহ ও ইস্তিগফার', unit: 'x১০', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'dawahCount', label: 'দাওয়াত ও কল্যাণকাজ', unit: 'জন', type: 'counter', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
        ],
      },
      {
        id: 'personal',
        title: 'ব্যক্তিগত নিয়মিত কাজ',
        enabled: true,
        fields: [
          { id: 'charityDone', label: 'দান / সদকা', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'selfEvaluation', label: 'দিনশেষে মুহাসাবা (আত্মপর্যালোচনা)', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'morning_evening_adhkar', label: 'সকাল-সন্ধ্যা মাসনূন জিকির', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'surah_mulk', label: 'ঘুমানোর আগে সূরা মুলক তিলাওয়াত', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
          { id: 'parents_service', label: 'মাতা-পিতা ও পরিবারের খোঁজখবর', unit: '', type: 'checkbox', step: 1, dailyGoal: 0, monthlyGoal: 0, enabled: true },
        ],
      },
    ],
  };
}

// Helpers to read/write any field seamlessly (supports both legacy properties and dynamic custom field IDs)
const LEGACY_NUMBER_KEYS = new Set([
  'quranStudy',
  'quranMemorize',
  'quranDars',
  'hadithStudy',
  'hadithMemorize',
  'tahajjudRakaat',
  'islamicBookPages',
  'masnunDua',
  'istighfarCount',
  'dawahCount',
]);

export function getLogCounterValue(log: DailyLog, fieldId: string): number {
  if (log.values && typeof log.values[fieldId] === 'number') {
    return log.values[fieldId];
  }
  if (LEGACY_NUMBER_KEYS.has(fieldId)) {
    const val = log[fieldId as keyof DailyLog];
    if (typeof val === 'number') return val;
  }
  return 0;
}

export function setLogCounterValue(log: DailyLog, fieldId: string, value: number): DailyLog {
  const next: DailyLog = {
    ...log,
    values: { ...(log.values || {}), [fieldId]: value },
  };
  if (LEGACY_NUMBER_KEYS.has(fieldId)) {
    (next as unknown as Record<string, unknown>)[fieldId] = value;
  }
  return next;
}

export function getLogCheckValue(log: DailyLog, fieldId: string): boolean {
  if (log.checks && typeof log.checks[fieldId] === 'boolean') {
    return log.checks[fieldId];
  }
  if (fieldId === 'charityDone') return Boolean(log.charityDone);
  if (fieldId === 'selfEvaluation') return Boolean(log.selfEvaluation);
  return Boolean(log.customTasks?.[fieldId]);
}

export function setLogCheckValue(log: DailyLog, fieldId: string, value: boolean): DailyLog {
  const next: DailyLog = {
    ...log,
    checks: { ...(log.checks || {}), [fieldId]: value },
    customTasks: { ...(log.customTasks || {}), [fieldId]: value },
  };
  if (fieldId === 'charityDone') next.charityDone = value;
  if (fieldId === 'selfEvaluation') next.selfEvaluation = value;
  return next;
}

export function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    quranStudy: 0,
    quranMemorize: 0,
    quranDars: 0,
    hadithStudy: 0,
    hadithMemorize: 0,
    prayers: {
      fajr: 'none',
      dhuhr: 'none',
      asr: 'none',
      maghrib: 'none',
      isha: 'none',
    },
    tahajjudRakaat: 0,
    islamicBookPages: 0,
    masnunDua: 0,
    istighfarCount: 0,
    dawahCount: 0,
    charityDone: false,
    selfEvaluation: false,
    customTasks: {},
    values: {},
    checks: {},
    note: '',
    updatedAt: '',
  };
}

export const DEFAULT_TARGETS: TargetGoals = {
  daily: {
    quranStudy: 0,
    quranMemorize: 0,
    quranDars: 0,
    hadithStudy: 0,
    hadithMemorize: 0,
    islamicBookPages: 0,
    tahajjudRakaat: 0,
    jamaatPrayers: 0,
  },
  monthly: {
    quranStudy: 0,
    quranMemorize: 0,
    quranDars: 0,
    hadithStudy: 0,
    hadithMemorize: 0,
    islamicBookPages: 0,
    dawahCount: 0,
    prayerConsistencyPct: 0,
  },
  customTasks: [
    {
      id: 'morning_evening_adhkar',
      labelBn: 'সকাল-সন্ধ্যা মাসনূন জিকির',
      labelEn: 'Morning & Evening Adhkar',
      enabled: true,
    },
    {
      id: 'surah_mulk',
      labelBn: 'ঘুমানোর আগে সূরা মুলক তিলাওয়াত',
      labelEn: 'Recite Surah Al-Mulk before sleep',
      enabled: true,
    },
    {
      id: 'parents_service',
      labelBn: 'মাতা-পিতা ও পরিবারের খোঁজখবর',
      labelEn: 'Check on parents & family',
      enabled: true,
    },
  ],
};

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  language: 'bn',
  branch: '',
  thana: '',
};

const PLACEHOLDER_NAMES = new Set([
  'আব্দুল্লাহ আল মামুন',
  'প্রোডাক্টিভ মুসলিম',
  'productive muslim',
]);

export function isPlaceholderProfileName(name?: string | null): boolean {
  if (typeof name !== 'string') return true;
  const trimmed = name.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_NAMES.has(trimmed.toLowerCase());
}

const LEGACY_DEFAULT_GOALS: Record<string, { daily: number; monthly: number }> = {
  quranStudy: { daily: 20, monthly: 600 },
  quranMemorize: { daily: 5, monthly: 150 },
  quranDars: { daily: 1, monthly: 20 },
  hadithStudy: { daily: 3, monthly: 90 },
  hadithMemorize: { daily: 1, monthly: 30 },
  dailyPrayersBlock: { daily: 5, monthly: 150 },
  tahajjudRakaat: { daily: 4, monthly: 60 },
  islamicBookPages: { daily: 10, monthly: 300 },
  masnunDua: { daily: 3, monthly: 90 },
  istighfarCount: { daily: 10, monthly: 300 },
  dawahCount: { daily: 1, monthly: 15 },
  charityDone: { daily: 1, monthly: 15 },
  selfEvaluation: { daily: 1, monthly: 30 },
  morning_evening_adhkar: { daily: 1, monthly: 30 },
  surah_mulk: { daily: 1, monthly: 30 },
  parents_service: { daily: 1, monthly: 30 },
};

export function zeroOutLegacyDefaultGoals(schema: TrackerSchema): {
  schema: TrackerSchema;
  changed: boolean;
} {
  let hasAnyNonZeroLegacy = false;
  let allMatchLegacyDefaults = true;

  for (const cat of schema.categories) {
    for (const f of cat.fields) {
      const legacy = LEGACY_DEFAULT_GOALS[f.id];
      if (!legacy) {
        if (f.dailyGoal !== 0 || f.monthlyGoal !== 0) {
          allMatchLegacyDefaults = false;
        }
        continue;
      }
      if (f.dailyGoal === legacy.daily && f.monthlyGoal === legacy.monthly) {
        hasAnyNonZeroLegacy = true;
      } else if (f.dailyGoal !== 0 || f.monthlyGoal !== 0) {
        allMatchLegacyDefaults = false;
      }
    }
  }

  if (!hasAnyNonZeroLegacy || !allMatchLegacyDefaults) {
    return { schema, changed: false };
  }

  const nextSchema: TrackerSchema = {
    ...schema,
    categories: schema.categories.map((cat) => ({
      ...cat,
      fields: cat.fields.map((f) => ({
        ...f,
        dailyGoal: 0,
        monthlyGoal: 0,
      })),
    })),
  };

  return { schema: nextSchema, changed: true };
}

function isUntouchedStarterLogs(logs: Record<string, DailyLog>): boolean {
  const entries = Object.values(logs);
  if (entries.length === 0 || entries.length > 6) return false;
  const hasTodaySeedPattern = entries.some(
    (l) =>
      l.quranMemorize === 10 &&
      l.quranStudy === 0 &&
      l.prayers?.fajr === 'jamaat' &&
      l.prayers?.isha === 'alone' &&
      l.customTasks?.morning_evening_adhkar === true
  );
  if (!hasTodaySeedPattern) return false;
  const allowedStudySums = new Set([0, 24, 18, 30, 15, 22]);
  return entries.every((l) => allowedStudySums.has(l.quranStudy || 0));
}

function isUntouchedStarterPlans(plans: Record<string, MonthlyPlan>): boolean {
  const entries = Object.values(plans);
  if (entries.length !== 1) return false;
  const p = entries[0];
  return (
    p.themeTitle ===
      'পাঁচ ওয়াক্ত সালাত জামাআতে আদায় ও সূরা মূলক হিফজ সম্পন্ন করা' ||
    (Array.isArray(p.milestones) &&
      p.milestones.length === 3 &&
      p.milestones[0]?.id === 'm1' &&
      p.milestones[1]?.id === 'm2' &&
      p.milestones[2]?.id === 'm3')
  );
}

export function ensureSeeded(): void {
  const seedVersion = localStorage.getItem(KEYS.seeded);
  if (seedVersion === '2') return;

  if (!seedVersion) {
    localStorage.setItem(KEYS.logs, JSON.stringify({}));
    localStorage.setItem(KEYS.targets, JSON.stringify(DEFAULT_TARGETS));
    localStorage.setItem(KEYS.plans, JSON.stringify({}));
    localStorage.setItem(KEYS.profile, JSON.stringify(DEFAULT_PROFILE));
    localStorage.setItem(KEYS.schema, JSON.stringify(createDefaultSchema('bn')));
    localStorage.setItem(KEYS.peopleTargets, JSON.stringify([]));
    localStorage.setItem(KEYS.iyanatDates, JSON.stringify({}));
    localStorage.setItem(KEYS.seeded, '2');
    return;
  }

  // Migrate legacy v1 seeded data: strip hardcoded placeholder name, untouched starter logs/plans, and legacy non-zero defaults
  try {
    const rawProf = localStorage.getItem(KEYS.profile);
    if (rawProf) {
      const parsedProf = JSON.parse(rawProf) as UserProfile;
      if (isPlaceholderProfileName(parsedProf.name)) {
        localStorage.setItem(
          KEYS.profile,
          JSON.stringify({ ...parsedProf, name: '' })
        );
      }
    }
  } catch {
    localStorage.setItem(KEYS.profile, JSON.stringify(DEFAULT_PROFILE));
  }

  try {
    const rawSchema = localStorage.getItem(KEYS.schema);
    if (rawSchema) {
      const parsedSchema = JSON.parse(rawSchema) as TrackerSchema;
      const { schema: migratedSchema, changed } =
        zeroOutLegacyDefaultGoals(parsedSchema);
      if (changed) {
        localStorage.setItem(KEYS.schema, JSON.stringify(migratedSchema));
      }
    }
  } catch {
    localStorage.setItem(KEYS.schema, JSON.stringify(createDefaultSchema('bn')));
  }

  try {
    const rawLogs = localStorage.getItem(KEYS.logs);
    if (rawLogs) {
      const parsedLogs = JSON.parse(rawLogs) as Record<string, DailyLog>;
      if (isUntouchedStarterLogs(parsedLogs)) {
        localStorage.setItem(KEYS.logs, JSON.stringify({}));
      }
    }
  } catch {
    // keep existing if unparseable
  }

  try {
    const rawPlans = localStorage.getItem(KEYS.plans);
    if (rawPlans) {
      const parsedPlans = JSON.parse(rawPlans) as Record<string, MonthlyPlan>;
      if (isUntouchedStarterPlans(parsedPlans)) {
        localStorage.setItem(KEYS.plans, JSON.stringify({}));
      }
    }
  } catch {
    // keep existing if unparseable
  }

  localStorage.setItem(KEYS.targets, JSON.stringify(DEFAULT_TARGETS));
  localStorage.setItem(KEYS.seeded, '2');
}

export function clearUserWorkspaceLocalStorage(language: Language = 'bn'): void {
  localStorage.setItem(KEYS.logs, JSON.stringify({}));
  localStorage.setItem(KEYS.targets, JSON.stringify(DEFAULT_TARGETS));
  localStorage.setItem(KEYS.plans, JSON.stringify({}));
  localStorage.setItem(
    KEYS.profile,
    JSON.stringify({ ...DEFAULT_PROFILE, language })
  );
  localStorage.setItem(
    KEYS.schema,
    JSON.stringify(createDefaultSchema(language))
  );
  localStorage.setItem(KEYS.peopleTargets, JSON.stringify([]));
  localStorage.setItem(KEYS.iyanatDates, JSON.stringify({}));
  localStorage.setItem(KEYS.seeded, '2');
}

// Older saved schemas have no subFields; give every field an empty list so readers never see undefined.
export function getSubFields(field: TrackerFieldConfig): TrackerFieldConfig[] {
  return field.subFields ?? [];
}

export function normalizeSchemaSubFields(schema: TrackerSchema): TrackerSchema {
  return {
    ...schema,
    categories: schema.categories.map(cat => ({
      ...cat,
      fields: cat.fields.map(f => ({ ...f, subFields: getSubFields(f) })),
    })),
  };
}

export function loadSchema(): TrackerSchema {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.schema);
    if (raw) {
      const parsed: TrackerSchema = JSON.parse(raw);
      if (!parsed.prayerSubOptions) {
        parsed.prayerSubOptions = createDefaultPrayerSubOptions('bn');
        saveSchema(parsed);
      }
      return normalizeSchemaSubFields(parsed);
    }
  } catch {
    // ignore
  }
  const def = createDefaultSchema('bn');
  saveSchema(def);
  return def;
}

export function saveSchema(schema: TrackerSchema): void {
  localStorage.setItem(KEYS.schema, JSON.stringify(schema));
}

export function loadLogs(): Record<string, DailyLog> {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.logs);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLogs(logs: Record<string, DailyLog>): void {
  localStorage.setItem(KEYS.logs, JSON.stringify(logs));
}

export function loadTargets(): TargetGoals {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.targets);
    return raw ? JSON.parse(raw) : DEFAULT_TARGETS;
  } catch {
    return DEFAULT_TARGETS;
  }
}

export function saveTargets(targets: TargetGoals): void {
  localStorage.setItem(KEYS.targets, JSON.stringify(targets));
}

export function loadPlans(): Record<string, MonthlyPlan> {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.plans);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function savePlans(plans: Record<string, MonthlyPlan>): void {
  localStorage.setItem(KEYS.plans, JSON.stringify(plans));
}

export function loadProfile(): UserProfile {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.profile);
    return raw ? JSON.parse(raw) : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(KEYS.profile, JSON.stringify(profile));
}

export function loadPeopleTargets(): TargetPerson[] {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.peopleTargets);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      id: typeof item?.id === 'string' ? item.id : `person_${Date.now()}`,
      name: typeof item?.name === 'string' ? item.name : '',
      tag: typeof item?.tag === 'string' ? item.tag : '',
      category:
        item?.category === 'worker' || item?.category === 'rukon'
          ? item.category
          : 'dawah',
      addedDate:
        typeof item?.addedDate === 'string' && item.addedDate
          ? item.addedDate
          : null,
      contactDate:
        typeof item?.contactDate === 'string' && item.contactDate
          ? item.contactDate
          : null,
      createdAt:
        typeof item?.createdAt === 'string'
          ? item.createdAt
          : new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export function savePeopleTargets(items: TargetPerson[]): void {
  localStorage.setItem(KEYS.peopleTargets, JSON.stringify(items));
}

export function loadIyanatDates(): Record<string, string> {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(KEYS.iyanatDates);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveIyanatDates(dates: Record<string, string>): void {
  localStorage.setItem(KEYS.iyanatDates, JSON.stringify(dates));
}

export function resetAllToStarterData(language: Language = 'bn'): {
  logs: Record<string, DailyLog>;
  targets: TargetGoals;
  plans: Record<string, MonthlyPlan>;
  profile: UserProfile;
  schema: TrackerSchema;
  peopleTargets: TargetPerson[];
  iyanatDates: Record<string, string>;
} {
  const logs: Record<string, DailyLog> = {};
  const targets = DEFAULT_TARGETS;
  const plans: Record<string, MonthlyPlan> = {};
  const profile: UserProfile = { ...DEFAULT_PROFILE, language };
  const schema = createDefaultSchema(language);
  const peopleTargets: TargetPerson[] = [];
  const iyanatDates: Record<string, string> = {};
  saveLogs(logs);
  saveTargets(targets);
  savePlans(plans);
  saveProfile(profile);
  saveSchema(schema);
  savePeopleTargets(peopleTargets);
  saveIyanatDates(iyanatDates);
  return { logs, targets, plans, profile, schema, peopleTargets, iyanatDates };
}

export function createEmptyMonthlyPlan(monthKey: string): MonthlyPlan {
  return {
    monthKey,
    themeTitle: '',
    quranGoalNote: '',
    hadithGoalNote: '',
    bookToRead: '',
    specialFastingDays: [],
    milestones: [],
    reflectionNote: '',
    goalOverrides: {},
    activeDayGoals: {},
  };
}
