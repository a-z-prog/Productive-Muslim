import React, { Component, useEffect, useMemo, useState } from 'react';
import {
  DailyLog,
  MonthlyPlan,
  NavTab,
  PrayerName,
  PrayerSubOptionConfig,
  TargetPerson,
  TrackerCategoryConfig,
  TrackerSchema,
  UserProfile,
} from './types/report';
import { TRANSLATIONS } from './i18n/translations';
import { getMonthKey, getTodayStr } from './utils/dateUtils';
import {
  clearUserWorkspaceLocalStorage,
  createDefaultPrayerSubOptions,
  createDefaultSchema,
  createEmptyDailyLog,
  createEmptyMonthlyPlan,
  isPlaceholderProfileName,
  loadIyanatDates,
  loadLogs,
  loadPeopleTargets,
  loadPlans,
  loadProfile,
  loadSchema,
  resetAllToStarterData,
  saveIyanatDates,
  saveLogs,
  savePeopleTargets,
  savePlans,
  saveProfile,
  saveSchema,
  zeroOutLegacyDefaultGoals,
} from './utils/storage';
import { exportMonthlyPdfReport } from './utils/pdfExport';
import {
  auth,
  deleteUser,
  isSignInWithEmailLink,
  onAuthStateChanged,
  signInWithEmailLink,
  signOut,
  type User,
} from './firebase';
import {
  clearAllDailyLogsFromFirestore,
  deleteDailyLogFromFirestore,
  deleteTargetPersonFromFirestore,
  deleteUserWorkspaceFromFirestore,
  ensureUserDoc,
  getFirebaseUserDisplayName,
  loadUserWorkspaceFromFirestore,
  syncDailyLogToFirestore,
  syncMonthlyPlanToFirestore,
  syncProfileToFirestore,
  syncSchemaToFirestore,
  syncTargetPersonToFirestore,
} from './utils/firestoreSync';
import { HeaderWeekBar } from './components/HeaderWeekBar';
import { BottomNav } from './components/BottomNav';
import { DailyView } from './components/DailyView';
import { MonthlyReportView } from './components/MonthlyReportView';
import { PlanningView } from './components/PlanningView';
import { TargetsView } from './components/TargetsView';
import { DrawerModal } from './components/DrawerModal';
import {
  APP_NOTICES,
  DrawerModalSection,
  MenuUtilityModals,
} from './components/MenuUtilityModals';
import { CalendarModal } from './components/CalendarModal';
import { CategoryEditorModal } from './components/CategoryEditorModal';
import { SchemaManagerModal } from './components/SchemaManagerModal';
import { LoginScreen } from './components/LoginScreen';
import { MultiMonthReportView } from './components/MultiMonthReportView';
import { OfflineIndicator } from './components/OfflineIndicator';

const EMAIL_STORAGE_KEY = 'productive_muslim_email_signin';
const SESSION_HINT_KEY = 'productive_muslim_has_session_v1';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center p-6 text-center">
          <div className="max-w-sm bg-white rounded-2xl p-6 border border-[#DCE6DF] shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#151E19]">
              কিছু একটা সমস্যা হয়েছে
            </h2>
            <p className="text-sm text-[#4E5C54]">
              অনুগ্রহ করে পেজটি রিলোড করুন অথবা আবার লগইন করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-11 rounded-xl bg-[#17784A] text-white text-sm font-semibold cursor-pointer"
            >
              রিলোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MainTrackerApp() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [logs, setLogs] = useState<Record<string, DailyLog>>(() => loadLogs());
  const [schema, setSchema] = useState<TrackerSchema>(() => loadSchema());
  const [plans, setPlans] = useState<Record<string, MonthlyPlan>>(() => loadPlans());
  const [peopleTargets, setPeopleTargets] = useState<TargetPerson[]>(() =>
    loadPeopleTargets()
  );
  const [iyanatDates, setIyanatDates] = useState<Record<string, string>>(() =>
    loadIyanatDates()
  );

  const todayStr = getTodayStr();
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('tab');
      if (
        param === 'daily' ||
        param === 'monthly' ||
        param === 'planning' ||
        param === 'targets'
      ) {
        return param;
      }
    }
    return 'daily';
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey(todayStr));
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');

  const [draftLog, setDraftLog] = useState<DailyLog>(
    () => loadLogs()[todayStr] || createEmptyDailyLog(todayStr)
  );
  const [isDirty, setIsDirty] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [multiMonthOpen, setMultiMonthOpen] = useState(false);
  const [utilitySection, setUtilitySection] = useState<DrawerModalSection>(null);
  const [readNoticeIds, setReadNoticeIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('pm_read_notices_v1');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [schemaManagerOpen, setSchemaManagerOpen] = useState(false);
  const [editorState, setEditorState] = useState<{
    open: boolean;
    category: TrackerCategoryConfig | null;
    // বিভাগের একটি নির্দিষ্ট অপশন এডিট করতে চাইলে তার id; না হলে পুরো বিভাগ
    fieldId?: string | null;
  }>({ open: false, category: null, fieldId: null });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<User | null>(() => auth.currentUser);
  const [hasSessionHint, setHasSessionHint] = useState<boolean>(() => {
    if (auth.currentUser) return true;
    try {
      return localStorage.getItem(SESSION_HINT_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [authReady, setAuthReady] = useState<boolean>(() =>
    Boolean(auth.currentUser)
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const lang = profile.language;
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const savedEmail = window.localStorage.getItem(EMAIL_STORAGE_KEY);
      if (savedEmail) {
        signInWithEmailLink(auth, savedEmail, window.location.href)
          .then(() => {
            window.localStorage.removeItem(EMAIL_STORAGE_KEY);
            window.history.replaceState({}, document.title, window.location.pathname);
          })
          .catch(() => {
            setAuthError(
              'ইমেইল লগইন লিংকটি মেয়াদোত্তীর্ণ বা অবৈধ। আবার কোড পাঠান।'
            );
          });
      }
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        try {
          localStorage.removeItem(SESSION_HINT_KEY);
        } catch {
          // ignore
        }
        setHasSessionHint(false);
        const currentLang = loadProfile().language;
        clearUserWorkspaceLocalStorage(currentLang);
        setAuthUser(null);
        setProfile({
          name: '',
          language: currentLang,
          branch: '',
          thana: '',
        });
        setSchema(createDefaultSchema(currentLang));
        setLogs({});
        setDraftLog(createEmptyDailyLog(todayStr));
        setIsDirty(false);
        setPlans({});
        setPeopleTargets([]);
        setIyanatDates({});
        setAuthReady(true);
        return;
      }

      try {
        localStorage.setItem(SESSION_HINT_KEY, '1');
      } catch {
        // ignore
      }
      setHasSessionHint(true);
      setAuthUser(firebaseUser);
      const localProf = loadProfile();
      const authDisplayName = getFirebaseUserDisplayName(firebaseUser);
      const emailPrefix = firebaseUser.email
        ? firebaseUser.email.split('@')[0].trim()
        : '';
      const sanitizedLocalProf: UserProfile = {
        ...localProf,
        name: !isPlaceholderProfileName(localProf.name)
          ? localProf.name
          : authDisplayName || emailPrefix || '',
      };
      if (authDisplayName && isPlaceholderProfileName(localProf.name)) {
        sanitizedLocalProf.name = authDisplayName;
      }
      setProfile(sanitizedLocalProf);
      saveProfile(sanitizedLocalProf);
      setAuthReady(true);

      try {
        const remoteProf = await ensureUserDoc(firebaseUser, sanitizedLocalProf);
        setProfile(remoteProf);
        saveProfile(remoteProf);

        const workspace = await loadUserWorkspaceFromFirestore(firebaseUser.uid);
        if (workspace.hasRemoteData) {
          if (workspace.schema) {
            const normalizedSchema: TrackerSchema = {
              ...workspace.schema,
              prayerSubOptions:
                workspace.schema.prayerSubOptions ||
                createDefaultPrayerSubOptions(remoteProf.language),
            };
            const { schema: cleanedSchema, changed: schemaChanged } =
              zeroOutLegacyDefaultGoals(normalizedSchema);
            setSchema(cleanedSchema);
            saveSchema(cleanedSchema);
            if (schemaChanged) {
              void syncSchemaToFirestore(firebaseUser.uid, cleanedSchema).catch(
                () => {}
              );
            }
          }
          setLogs(workspace.logs);
          saveLogs(workspace.logs);
          setDraftLog(workspace.logs[todayStr] || createEmptyDailyLog(todayStr));
          setIsDirty(false);

          setPlans(workspace.plans);
          savePlans(workspace.plans);

          setIyanatDates(workspace.iyanatDates);
          saveIyanatDates(workspace.iyanatDates);

          setPeopleTargets(workspace.peopleTargets);
          savePeopleTargets(workspace.peopleTargets);
        } else {
          setLogs({});
          saveLogs({});
          setDraftLog(createEmptyDailyLog(todayStr));
          setIsDirty(false);
          setPlans({});
          savePlans({});
          setIyanatDates({});
          saveIyanatDates({});
          setPeopleTargets([]);
          savePeopleTargets([]);

          const initialSchema = zeroOutLegacyDefaultGoals(loadSchema()).schema;
          setSchema(initialSchema);
          saveSchema(initialSchema);
          await syncSchemaToFirestore(firebaseUser.uid, initialSchema);
        }
      } catch (err) {
        console.error('Failed to sync workspace:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [todayStr]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleSelectDate = (dateStr: string) => {
    const safeDate = dateStr > todayStr ? todayStr : dateStr;
    setSelectedDate(safeDate);
    setSelectedMonth(getMonthKey(safeDate));
    setDraftLog(logs[safeDate] || createEmptyDailyLog(safeDate));
    setIsDirty(false);
  };

  const handleChangeDraftLog = (updater: (prev: DailyLog) => DailyLog) => {
    setDraftLog((prev) => updater(prev));
    setIsDirty(true);
  };

  const handleSaveDailyLog = () => {
    const updated: DailyLog = {
      ...draftLog,
      date: selectedDate,
      updatedAt: new Date().toISOString(),
    };
    const nextLogs = { ...logs, [selectedDate]: updated };
    setLogs(nextLogs);
    saveLogs(nextLogs);
    setDraftLog(updated);
    setIsDirty(false);
    showToast(t.savedToast);
    if (authUser) {
      void syncDailyLogToFirestore(authUser.uid, updated).catch(() => {});
    }
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
    if (authUser) {
      void syncProfileToFirestore(authUser.uid, next).catch(() => {});
    }
  };

  const handleToggleLanguage = () => {
    const nextLang = profile.language === 'bn' ? 'en' : 'bn';
    handleUpdateProfile({ ...profile, language: nextLang });
  };

  const handleUpdateSchema = (next: TrackerSchema) => {
    setSchema(next);
    saveSchema(next);
    if (authUser) {
      void syncSchemaToFirestore(authUser.uid, next).catch(() => {});
    }
  };

  const handleSaveCategoryFromEditor = (
    updatedCategory: TrackerCategoryConfig,
    updatedPrayerLabels?: Record<PrayerName, string>,
    updatedPrayerStatusLabels?: TrackerSchema['prayerStatusLabels'],
    updatedPrayerSubOptions?: Record<PrayerName, PrayerSubOptionConfig[]>
  ) => {
    const exists = schema.categories.some((c) => c.id === updatedCategory.id);
    const nextCategories = exists
      ? schema.categories.map((c) =>
          c.id === updatedCategory.id ? updatedCategory : c
        )
      : [...schema.categories, updatedCategory];

    const nextSchema: TrackerSchema = {
      categories: nextCategories,
      prayerLabels: updatedPrayerLabels || schema.prayerLabels,
      prayerStatusLabels:
        updatedPrayerStatusLabels || schema.prayerStatusLabels,
      prayerSubOptions: updatedPrayerSubOptions || schema.prayerSubOptions,
    };
    handleUpdateSchema(nextSchema);
    showToast(t.targets.targetsSavedToast);
  };

  const handleDeleteCategory = (categoryId: string) => {
    const nextSchema: TrackerSchema = {
      ...schema,
      categories: schema.categories.filter((c) => c.id !== categoryId),
    };
    handleUpdateSchema(nextSchema);
    showToast(t.targets.targetsSavedToast);
  };

  const handleResetDefaultSchema = () => {
    const def = createDefaultSchema(lang);
    handleUpdateSchema(def);
    showToast(t.targets.targetsSavedToast);
  };

  const handleSavePlan = (plan: MonthlyPlan) => {
    const nextPlans = { ...plans, [plan.monthKey]: plan };
    setPlans(nextPlans);
    savePlans(nextPlans);
    if (authUser) {
      void syncMonthlyPlanToFirestore(
        authUser.uid,
        plan,
        iyanatDates[plan.monthKey] || null
      ).catch(() => {});
    }
  };

  const handleSavePersonTarget = (person: TargetPerson) => {
    const exists = peopleTargets.some((p) => p.id === person.id);
    const next = exists
      ? peopleTargets.map((p) => (p.id === person.id ? person : p))
      : [person, ...peopleTargets];
    setPeopleTargets(next);
    savePeopleTargets(next);
    if (
      selectedTagFilter !== 'all' &&
      (person.tag || '').trim() !== selectedTagFilter
    ) {
      setSelectedTagFilter('all');
    }
    showToast(lang === 'bn' ? 'টার্গেট সংরক্ষিত হয়েছে' : 'Target saved');
    if (authUser) {
      void syncTargetPersonToFirestore(authUser.uid, person).catch(() => {});
    }
  };

  const handleDeletePersonTarget = (id: string) => {
    const next = peopleTargets.filter((p) => p.id !== id);
    setPeopleTargets(next);
    savePeopleTargets(next);
    if (
      selectedTagFilter !== 'all' &&
      !next.some((p) => (p.tag || '').trim() === selectedTagFilter)
    ) {
      setSelectedTagFilter('all');
    }
    if (authUser) {
      void deleteTargetPersonFromFirestore(authUser.uid, id).catch(() => {});
    }
  };

  const handleChangeIyanatDate = (monthKey: string, date: string | null) => {
    const next = { ...iyanatDates };
    if (date) {
      next[monthKey] = date;
    } else {
      delete next[monthKey];
    }
    setIyanatDates(next);
    saveIyanatDates(next);
    if (authUser) {
      const plan = plans[monthKey] || createEmptyMonthlyPlan(monthKey);
      void syncMonthlyPlanToFirestore(authUser.uid, plan, date).catch(() => {});
    }
  };

  const tagFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    peopleTargets.forEach((p) => {
      const tag = (p.tag || '').trim();
      if (tag) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    });
    return Array.from(counts.entries()).map(([tag, count]) => ({
      tag,
      count,
    }));
  }, [peopleTargets]);

  const handleQuickExportPdf = async () => {
    await exportMonthlyPdfReport({
      monthKey: selectedMonth,
      logs,
      schema,
      profile,
      iyanatDate: iyanatDates[selectedMonth] || null,
      peopleTargets,
    });
  };

  const handleExportJson = () => {
    const payload = {
      version: 4,
      exportedAt: new Date().toISOString(),
      profile,
      schema,
      logs,
      plans,
      peopleTargets,
      iyanatDates,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productive-muslim-backup-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.logs) {
          setLogs(parsed.logs);
          saveLogs(parsed.logs);
          setDraftLog(parsed.logs[selectedDate] || createEmptyDailyLog(selectedDate));
          setIsDirty(false);
        }
        if (parsed.schema) {
          const normalizedSchema: TrackerSchema = {
            ...parsed.schema,
            prayerSubOptions:
              parsed.schema.prayerSubOptions ||
              createDefaultPrayerSubOptions(lang),
          };
          setSchema(normalizedSchema);
          saveSchema(normalizedSchema);
          if (authUser) void syncSchemaToFirestore(authUser.uid, normalizedSchema);
        }
        if (parsed.plans) {
          setPlans(parsed.plans);
          savePlans(parsed.plans);
        }
        if (parsed.peopleTargets) {
          setPeopleTargets(parsed.peopleTargets);
          savePeopleTargets(parsed.peopleTargets);
        }
        if (parsed.iyanatDates) {
          setIyanatDates(parsed.iyanatDates);
          saveIyanatDates(parsed.iyanatDates);
        }
        if (parsed.profile) {
          setProfile(parsed.profile);
          saveProfile(parsed.profile);
          if (authUser) void syncProfileToFirestore(authUser.uid, parsed.profile);
        }
        showToast(lang === 'bn' ? 'ব্যাকআপ ইমপোর্ট সম্পন্ন' : 'Backup imported');
      } catch {
        showToast(lang === 'bn' ? 'অবৈধ JSON ফাইল' : 'Invalid JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleResetSample = () => {
    const existingLogKeys = Object.keys(logs);
    const fresh = resetAllToStarterData(lang);
    const preservedName = authUser
      ? getFirebaseUserDisplayName(authUser) || profile.name
      : profile.name;
    const nextProfile: UserProfile = {
      ...fresh.profile,
      name: !isPlaceholderProfileName(preservedName) ? preservedName : '',
    };
    setLogs(fresh.logs);
    setSchema(fresh.schema);
    setPlans(fresh.plans);
    setPeopleTargets(fresh.peopleTargets);
    setIyanatDates(fresh.iyanatDates);
    setProfile(nextProfile);
    saveProfile(nextProfile);
    setSelectedDate(todayStr);
    setDraftLog(createEmptyDailyLog(todayStr));
    setIsDirty(false);
    setDrawerOpen(false);
    if (authUser) {
      void clearAllDailyLogsFromFirestore(authUser.uid, existingLogKeys).catch(
        () => {}
      );
      void syncSchemaToFirestore(authUser.uid, fresh.schema).catch(() => {});
    }
    showToast(lang === 'bn' ? 'সব ডাটা ০-তে রিসেট হয়েছে' : 'All data reset to 0');
  };

  const handleResetDay = () => {
    const nextLogs = { ...logs };
    delete nextLogs[selectedDate];
    setLogs(nextLogs);
    saveLogs(nextLogs);
    setDraftLog(createEmptyDailyLog(selectedDate));
    setIsDirty(false);
    showToast(lang === 'bn' ? 'এই দিনের তথ্য রিসেট হয়েছে' : 'Selected day reset');
    if (authUser) {
      void deleteDailyLogFromFirestore(authUser.uid, selectedDate).catch(() => {});
    }
  };

  const handleResetAllDailyLogs = () => {
    const existingKeys = Object.keys(logs);
    setLogs({});
    saveLogs({});
    setDraftLog(createEmptyDailyLog(selectedDate));
    setIsDirty(false);
    showToast(lang === 'bn' ? 'সকল দৈনিক তথ্য মুছে ফেলা হয়েছে' : 'All daily logs cleared');
    if (authUser) {
      void clearAllDailyLogsFromFirestore(authUser.uid, existingKeys).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    try {
      localStorage.removeItem(SESSION_HINT_KEY);
    } catch {
      // ignore
    }
    setHasSessionHint(false);
    clearUserWorkspaceLocalStorage(profile.language);
    await signOut(auth);
  };

  const handleMarkAllNoticesRead = () => {
    const allIds = APP_NOTICES.map((n) => n.id);
    setReadNoticeIds(allIds);
    try {
      localStorage.setItem('pm_read_notices_v1', JSON.stringify(allIds));
    } catch {
      // ignore
    }
    showToast(
      lang === 'bn' ? 'সব নোটিশ পঠিত হিসেবে চিহ্নিত হয়েছে' : 'All notices marked read'
    );
  };

  const handleShareApp = async () => {
    const shareData = {
      title: lang === 'bn' ? 'প্রোডাক্টিভ মুসলিম' : 'Productive Muslim',
      text:
        lang === 'bn'
          ? 'প্রোডাক্টিভ মুসলিম — প্রতিদিনের সালাত, কুরআন-হাদীস ও আমল ট্র্যাক করার অ্যাপ'
          : 'Productive Muslim — Track daily prayers, Quran & Hadith study, and monthly goals',
      url: window.location.origin,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
      showToast(
        lang === 'bn' ? 'অ্যাপের লিংক কপি করা হয়েছে' : 'App link copied to clipboard'
      );
    } catch {
      showToast(window.location.origin);
    }
  };

  const handleDeleteAccount = async () => {
    if (!authUser) return;
    await deleteUserWorkspaceFromFirestore(authUser.uid);
    await deleteUser(authUser);
    localStorage.clear();
  };

  const headerTitle = useMemo(() => {
    if (activeTab === 'daily') return t.appTitle;
    if (activeTab === 'monthly') return t.tabs.monthly;
    if (activeTab === 'planning')
      return lang === 'bn' ? 'মাসিক পরিকল্পনা' : t.planning.title;
    return t.targetList.pageTitle;
  }, [activeTab, t, lang]);

  if (!authUser && (authReady || !hasSessionHint)) {
    return <LoginScreen lang={lang} initialError={authError} />;
  }

  return (
    <div className="min-h-screen bg-[#F4F6F4] text-[#1A241E] lg:flex">
      {multiMonthOpen ? (
        <div className="flex-1 min-w-0">
          <MultiMonthReportView
            onBack={() => setMultiMonthOpen(false)}
            logs={logs}
            schema={schema}
            profile={profile}
            iyanatDates={iyanatDates}
            lang={lang}
            onOpenProfileSettings={() => setUtilitySection('profile')}
            onShowToast={showToast}
          />
        </div>
      ) : (
        <>
          <BottomNav
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            t={t}
            profile={profile}
            onToggleLang={handleToggleLanguage}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenSettings={() => setSchemaManagerOpen(true)}
            onQuickExportPdf={handleQuickExportPdf}
            onOpenCalendar={() => setCalendarOpen(true)}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <HeaderWeekBar
              activeTab={activeTab}
              title={headerTitle}
              selectedDate={selectedDate}
              onSelectDate={handleSelectDate}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onOpenDrawer={() => setDrawerOpen(true)}
              onOpenCalendar={() => setCalendarOpen(true)}
              logs={logs}
              selectedTagFilter={selectedTagFilter}
              onChangeTagFilter={setSelectedTagFilter}
              tagFilterOptions={tagFilterOptions}
              totalTargetCount={peopleTargets.length}
              lang={lang}
              t={t}
            />

            <main className="flex-1">
              {activeTab === 'daily' && (
                <DailyView
                  selectedDate={selectedDate}
                  draftLog={draftLog}
                  isDirty={isDirty}
                  hasSavedEntry={Boolean(logs[selectedDate])}
                  onChangeLog={handleChangeDraftLog}
                  onSave={handleSaveDailyLog}
                  onResetDay={handleResetDay}
                  onResetAllDailyLogs={handleResetAllDailyLogs}
                  schema={schema}
                  lang={lang}
                  t={t}
                />
              )}

              {activeTab === 'monthly' && (
                <MonthlyReportView
                  monthKey={selectedMonth}
                  logs={logs}
                  schema={schema}
                  profile={profile}
                  peopleTargets={peopleTargets}
                  iyanatDate={iyanatDates[selectedMonth] || null}
                  onChangeIyanatDate={(d) =>
                    handleChangeIyanatDate(selectedMonth, d)
                  }
                  onJumpToDate={(dateStr) => {
                    handleSelectDate(dateStr);
                    setActiveTab('daily');
                  }}
                  onShowToast={showToast}
                  lang={lang}
                  t={t}
                />
              )}

              {activeTab === 'planning' && (
                <PlanningView
                  monthKey={selectedMonth}
                  plans={plans}
                  logs={logs}
                  schema={schema}
                  profile={profile}
                  onSavePlan={handleSavePlan}
                  onUpdateSchema={handleUpdateSchema}
                  onShowToast={showToast}
                  lang={lang}
                  t={t}
                />
              )}

              {activeTab === 'targets' && (
                <TargetsView
                  peopleTargets={peopleTargets}
                  selectedTagFilter={selectedTagFilter}
                  onSavePerson={handleSavePersonTarget}
                  onDeletePerson={handleDeletePersonTarget}
                  lang={lang}
                  t={t}
                />
              )}
            </main>
          </div>
        </>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#115E35] text-white text-sm font-semibold shadow-lg no-print"
        >
          {toastMsg}
        </div>
      )}

      <OfflineIndicator lang={lang} />

      <DrawerModal
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        isMultiMonthOpen={multiMonthOpen}
        onOpenMultiMonth={() => setMultiMonthOpen(true)}
        profile={profile}
        userPhotoUrl={authUser?.photoURL ?? null}
        onOpenSection={(section) => setUtilitySection(section)}
        onShareApp={() => void handleShareApp()}
        onSignOut={() => void handleSignOut()}
        lang={lang}
      />

      <MenuUtilityModals
        activeSection={utilitySection}
        onClose={() => setUtilitySection(null)}
        lang={lang}
        t={t}
        profile={profile}
        userEmail={authUser?.email ?? null}
        readNoticeIds={readNoticeIds}
        onMarkAllNoticesRead={handleMarkAllNoticesRead}
        onUpdateProfile={handleUpdateProfile}
        onOpenSchemaManager={() => setSchemaManagerOpen(true)}
        onQuickExportPdf={handleQuickExportPdf}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetSample={handleResetSample}
        onDeleteAccount={handleDeleteAccount}
        onShowToast={showToast}
      />

      <CalendarModal
        isOpen={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        selectedDate={selectedDate}
        onSelectDate={(dateStr) => {
          handleSelectDate(dateStr);
          setActiveTab('daily');
        }}
        logs={logs}
        lang={lang}
        t={t}
      />

      <CategoryEditorModal
        isOpen={editorState.open}
        onClose={() =>
          setEditorState({ open: false, category: null, fieldId: null })
        }
        category={editorState.category}
        focusFieldId={editorState.fieldId ?? null}
        schema={schema}
        onSaveCategory={handleSaveCategoryFromEditor}
        onDeleteCategory={handleDeleteCategory}
        lang={lang}
        t={t}
      />

      <SchemaManagerModal
        isOpen={schemaManagerOpen}
        onClose={() => setSchemaManagerOpen(false)}
        schema={schema}
        onUpdateSchema={handleUpdateSchema}
        onEditCategory={(cat) =>
          setEditorState({ open: true, category: cat, fieldId: null })
        }
        onEditOption={(cat, fieldId) =>
          setEditorState({ open: true, category: cat, fieldId })
        }
        onAddCategory={() =>
          setEditorState({ open: true, category: null, fieldId: null })
        }
        onResetDefaultSchema={handleResetDefaultSchema}
        lang={lang}
        t={t}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MainTrackerApp />
    </AppErrorBoundary>
  );
}
