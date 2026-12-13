export type Language = 'bn' | 'en';

export type NavTab = 'daily' | 'monthly' | 'planning' | 'targets';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerStatus = 'jamaat' | 'alone' | 'qaza' | 'none';

export type FieldType = 'counter' | 'checkbox' | 'prayers';

export interface TrackerFieldConfig {
  id: string;
  label: string;
  unit: string;
  type: FieldType;
  step: number;
  dailyGoal: number;
  monthlyGoal: number;
  enabled: boolean;
  // Sub-options of this option (e.g. a field can have its own sub-items).
  // Optional so schemas saved before this change stay valid.
  subFields?: TrackerFieldConfig[];
}

export interface TrackerCategoryConfig {
  id: string;
  title: string;
  enabled: boolean;
  fields: TrackerFieldConfig[];
}

export interface PrayerSubOptionConfig {
  id: string;
  label: string;
  enabled: boolean;
}

export interface TrackerSchema {
  categories: TrackerCategoryConfig[];
  prayerLabels: Record<PrayerName, string>;
  prayerStatusLabels: {
    jamaat: string;
    alone: string;
    qaza: string;
    none: string;
  };
  prayerSubOptions?: Record<PrayerName, PrayerSubOptionConfig[]>;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  quranStudy: number; // আয়াত
  quranMemorize: number; // আয়াত
  quranDars: number; // টি
  hadithStudy: number; // টি
  hadithMemorize: number; // টি
  prayers: Record<PrayerName, PrayerStatus>;
  prayerDetails?: Record<PrayerName, Record<string, boolean | null>>;
  tahajjudRakaat: number; // রাকাত
  islamicBookPages: number; // পৃষ্ঠা
  masnunDua: number; // বার / দোয়া সংখ্যা
  istighfarCount: number; // শত বার বা তাসবিহ
  dawahCount: number; // জন
  charityDone: boolean;
  selfEvaluation: boolean;
  customTasks: Record<string, boolean>;
  values?: Record<string, number>;
  checks?: Record<string, boolean>;
  note: string;
  updatedAt: string;
}

export interface CustomTaskDefinition {
  id: string;
  labelBn: string;
  labelEn: string;
  enabled: boolean;
}

export interface TargetGoals {
  daily: {
    quranStudy: number;
    quranMemorize: number;
    quranDars: number;
    hadithStudy: number;
    hadithMemorize: number;
    islamicBookPages: number;
    tahajjudRakaat: number;
    jamaatPrayers: number;
  };
  monthly: {
    quranStudy: number;
    quranMemorize: number;
    quranDars: number;
    hadithStudy: number;
    hadithMemorize: number;
    islamicBookPages: number;
    dawahCount: number;
    prayerConsistencyPct: number;
  };
  customTasks: CustomTaskDefinition[];
}

export interface PlanMilestone {
  id: string;
  title: string;
  category: 'quran' | 'hadith' | 'ibadah' | 'literature' | 'personal';
  completed: boolean;
}

export interface MonthlyPlan {
  monthKey: string; // YYYY-MM
  themeTitle: string;
  quranGoalNote: string;
  hadithGoalNote: string;
  bookToRead: string;
  specialFastingDays: string[];
  milestones: PlanMilestone[];
  reflectionNote: string;
  goalOverrides?: Record<string, number>;
  activeDayGoals?: Record<string, number>;
}

export interface UserProfile {
  name: string;
  language: Language;
  branch?: string;
  thana?: string;
}

export type TargetPersonCategory = 'dawah' | 'worker' | 'rukon';

export interface TargetPerson {
  id: string;
  name: string;
  tag: string;
  category?: TargetPersonCategory;
  addedDate: string | null;   // YYYY-MM-DD or null
  contactDate: string | null; // YYYY-MM-DD or null
  createdAt: string;
}

