import { Language, PrayerName } from '../types/report';

export interface Translations {
  appTitle: string;
  savedBadge: string;
  unsavedBadge: string;
  saveButton: string;
  savedToast: string;
  tabs: {
    daily: string;
    monthly: string;
    planning: string;
    targets: string;
  };
  sections: {
    quran: string;
    hadith: string;
    prayers: string;
    literatureAndDhikr: string;
    dailyDeeds: string;
    personalTasks: string;
    dailyNote: string;
  };
  fields: {
    studyAyah: string;
    memorizeAyah: string;
    darsCount: string;
    studyCount: string;
    memorizeCount: string;
    tahajjudRakaat: string;
    bookPages: string;
    masnunDua: string;
    tasbihCount: string;
    dawahCount: string;
    charityDone: string;
    selfEvaluation: string;
    notePlaceholder: string;
  };
  prayerNames: Record<PrayerName, string>;
  prayerStatuses: {
    jamaat: string;
    alone: string;
    qaza: string;
    none: string;
  };
  monthly: {
    title: string;
    subtitle: string;
    downloadPdf: string;
    generatingPdf: string;
    printReport: string;
    daysLogged: string;
    prayerConsistency: string;
    jamaatRate: string;
    quranTotal: string;
    hadithTotal: string;
    bookTotal: string;
    calendarTitle: string;
    calendarHint: string;
    breakdownTitle: string;
    metricCol: string;
    achievedCol: string;
    targetCol: string;
    progressCol: string;
    noDataMonth: string;
    ayahUnit: string;
    countUnit: string;
    pageUnit: string;
    dayUnit: string;
  };
  planning: {
    title: string;
    subtitle: string;
    themeLabel: string;
    themePlaceholder: string;
    quranPlanLabel: string;
    quranPlanPlaceholder: string;
    hadithPlanLabel: string;
    hadithPlanPlaceholder: string;
    bookPlanLabel: string;
    bookPlanPlaceholder: string;
    sunnahRoutineLabel: string;
    sunnahOptions: {
      mon_thu: string;
      ayyam_beed: string;
      kahf_friday: string;
      tahajjud_weekly: string;
    };
    milestonesTitle: string;
    addMilestonePlaceholder: string;
    addBtn: string;
    reflectionLabel: string;
    reflectionPlaceholder: string;
    savePlanBtn: string;
    planSavedToast: string;
    categories: {
      quran: string;
      hadith: string;
      ibadah: string;
      literature: string;
      personal: string;
    };
  };
  targets: {
    title: string;
    subtitle: string;
    dailyGoalsTitle: string;
    monthlyGoalsTitle: string;
    customTasksTitle: string;
    addTaskPlaceholder: string;
    addTaskBtn: string;
    saveTargetsBtn: string;
    targetsSavedToast: string;
    currentProgress: string;
    perDay: string;
    perMonth: string;
    customizeCategoriesTitle: string;
    addCategoryBtn: string;
    resetDefaultSchema: string;
    editCategory: string;
    categoryNameLabel: string;
    optionNameLabel: string;
    unitLabel: string;
    unitPlaceholder: string;
    typeLabel: string;
    typeCounter: string;
    typeCheckbox: string;
    typePrayers: string;
    stepLabel: string;
    dailyGoalLabel: string;
    monthlyGoalLabel: string;
    addOptionBtn: string;
    prayerNamesEditTitle: string;
    prayerStatusesEditTitle: string;
    saveChangesBtn: string;
    cancelBtn: string;
    deleteCategoryBtn: string;
    customizeQuickBtn: string;
  };
  targetList: {
    pageTitle: string;
    categories: {
      dawah: string;
      worker: string;
      rukon: string;
    };
    emptyLine1: string;
    emptyLine2: string;
    emptyAllLine1: string;
    emptyTagLine1: string;
    allTagsFilter: string;
    newTargetBtn: string;
    sheetNewTitle: string;
    sheetEditTitle: string;
    namePlaceholder: string;
    tagPlaceholder: string;
    addedDateLabel: string;
    contactDateLabel: string;
    notSelected: string;
    saveBtn: string;
    deleteBtn: string;
    markContactToday: string;
    manageSchemaBtn: string;
  };
  drawer: {
    profileSection: string;
    nameLabel: string;
    languageLabel: string;
    quickExportPdf: string;
    backupTitle: string;
    exportJson: string;
    importJson: string;
    resetSample: string;
    resetConfirm: string;
    close: string;
    jumpToday: string;
  };
  calendar: {
    pickDate: string;
    today: string;
    close: string;
    hasEntry: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  bn: {
    appTitle: 'প্রোডাক্টিভ মুসলিম',
    savedBadge: 'সংরক্ষিত',
    unsavedBadge: 'অসংরক্ষিত',
    saveButton: 'সংরক্ষণ করুন',
    savedToast: 'আজকের রিপোর্ট সংরক্ষিত হয়েছে',
    tabs: {
      daily: 'দৈনিক',
      monthly: 'মাসিক রিপোর্ট',
      planning: 'পরিকল্পনা',
      targets: 'টার্গেট',
    },
    sections: {
      quran: 'কুরআন',
      hadith: 'হাদীস',
      prayers: 'নামাজ (সালাত)',
      literatureAndDhikr: 'ইসলামী সাহিত্য ও জিকির',
      dailyDeeds: 'দৈনন্দিন আমল ও দাওয়াত',
      personalTasks: 'ব্যক্তিগত নিয়মিত কাজ',
      dailyNote: 'আত্মসমালোচনা ও নোট',
    },
    fields: {
      studyAyah: 'অধ্যয়ন (আয়াত)',
      memorizeAyah: 'মুখস্থ (আয়াত)',
      darsCount: 'দারস (টি)',
      studyCount: 'অধ্যয়ন (টি)',
      memorizeCount: 'মুখস্থ (টি)',
      tahajjudRakaat: 'তাহাজ্জুদ / নফল (রাকাত)',
      bookPages: 'ইসলামী বই পড়া (পৃষ্ঠা)',
      masnunDua: 'মাসনূন দোয়া (টি)',
      tasbihCount: 'তাসবিহ ও ইস্তিগফার (x১০)',
      dawahCount: 'দাওয়াত ও কল্যাণকাজ (জন)',
      charityDone: 'দান / সদকা',
      selfEvaluation: 'দিনশেষে মুহাসাবা (আত্মপর্যালোচনা)',
      notePlaceholder: 'আজকের বিশেষ উপলব্ধি, দোয়া বা পরবর্তী দিনের করণীয় লিখে রাখুন...',
    },
    prayerNames: {
      fajr: 'ফজর',
      dhuhr: 'যোহর',
      asr: 'আসর',
      maghrib: 'মাগরিব',
      isha: 'এশা',
    },
    prayerStatuses: {
      jamaat: 'জামাআতে',
      alone: 'একাকী',
      qaza: 'কাজা',
      none: 'বাকি',
    },
    monthly: {
      title: 'মাসিক রিপোর্ট ও অগ্রগতি',
      subtitle: 'মাসব্যাপী আমল, নামাজের ধারাবাহিকতা এবং লক্ষ্যমাত্রার তুলনামূলক চিত্র',
      downloadPdf: 'পিডিএফ ডাউনলোড',
      generatingPdf: 'পিডিএফ তৈরি হচ্ছে...',
      printReport: 'প্রিন্ট করুন',
      daysLogged: 'রিপোর্ট সংরক্ষিত দিন',
      prayerConsistency: 'নামাজ আদায়ের হার',
      jamaatRate: 'জামাআতে আদায়',
      quranTotal: 'কুরআন অধ্যয়ন',
      hadithTotal: 'হাদীস অধ্যয়ন',
      bookTotal: 'বই পড়া',
      calendarTitle: 'মাসিক ধারাবাহিকতা ক্যালেন্ডার',
      calendarHint: 'যেকোনো তারিখে ক্লিক করে সেই দিনের রিপোর্ট দেখুন বা পরিবর্তন করুন',
      breakdownTitle: 'লক্ষ্যমাত্রা ও অর্জনের হিসাব',
      metricCol: 'আমলের বিষয়',
      achievedCol: 'অর্জিত',
      targetCol: 'মাসিক টার্গেট',
      progressCol: 'অগ্রগতি',
      noDataMonth: 'এই মাসে এখনো কোনো দৈনিক রিপোর্ট সংরক্ষণ করা হয়নি।',
      ayahUnit: 'আয়াত',
      countUnit: 'টি',
      pageUnit: 'পৃষ্ঠা',
      dayUnit: 'দিন',
    },
    planning: {
      title: 'আগামী মাসের পরিকল্পনা',
      subtitle: 'আসন্ন মাসের ইবাদত, পড়াশোনা ও ব্যক্তিগত উন্নয়নের রোডম্যাপ সাজিয়ে নিন',
      themeLabel: 'মাসের মূল লক্ষ্য / থিম',
      themePlaceholder: 'যেমন: ফজরের জামাআতে নিয়মিত হওয়া ও সূরা মূলক মুখস্থ করা',
      quranPlanLabel: 'কুরআন অধ্যয়ন ও হিফজ পরিকল্পনা',
      quranPlanPlaceholder: 'নির্ধারিত সূরা বা পারা উল্লেখ করুন...',
      hadithPlanLabel: 'হাদীস অধ্যয়ন পরিকল্পনা',
      hadithPlanPlaceholder: 'যেমন: রিয়াদুস সালেহীন থেকে প্রতিদিন ৩টি হাদীস...',
      bookPlanLabel: 'পাঠ্য ইসলামী সাহিত্য',
      bookPlanPlaceholder: 'মাসের নির্ধারিত বইয়ের নাম ও পৃষ্ঠা সংখ্যা...',
      sunnahRoutineLabel: 'বিশেষ সুন্নাহ ও নফল ইবাদত সূচি',
      sunnahOptions: {
        mon_thu: 'সোম ও বৃহস্পতিবার নফল রোজা',
        ayyam_beed: 'আইয়ামে বীজের রোজা (১৩, ১৪, ১৫ হিজরি)',
        kahf_friday: 'প্রতি জুমুআয় সূরা কাহাফ তিলাওয়াত',
        tahajjud_weekly: 'সপ্তাহে অন্তত ২ দিন তাহাজ্জুদ',
      },
      milestonesTitle: 'মাসিক কর্মতালিকা ও মাইলফলক',
      addMilestonePlaceholder: 'নতুন পরিকল্পিত কাজ যোগ করুন...',
      addBtn: 'যোগ করুন',
      reflectionLabel: 'প্রস্তুতি ও প্রতিবন্ধকতা উত্তরণের নোট',
      reflectionPlaceholder: 'পরিকল্পনা বাস্তবায়নে করণীয় ও সতর্কতা...',
      savePlanBtn: 'পরিকল্পনা সংরক্ষণ করুন',
      planSavedToast: 'মাসিক পরিকল্পনা সংরক্ষিত হয়েছে',
      categories: {
        quran: 'কুরআন',
        hadith: 'হাদীস',
        ibadah: 'ইবাদত',
        literature: 'সাহিত্য',
        personal: 'ব্যক্তিগত',
      },
    },
    targets: {
      title: 'টার্গেট ও কাস্টমাইজেশন',
      subtitle: 'আপনার পছন্দমতো বিভাগ, অপশন, ইউনিট এবং দৈনিক ও মাসিক লক্ষ্যমাত্রা সেট করুন',
      dailyGoalsTitle: 'দৈনিক লক্ষ্যমাত্রা',
      monthlyGoalsTitle: 'মাসিক লক্ষ্যমাত্রা',
      customTasksTitle: 'দৈনিক রিপোর্টের কাস্টম আমল তালিকা',
      addTaskPlaceholder: 'নতুন দৈনিক আমল লিখুন (যেমন: সূরা মুলক তিলাওয়াত)',
      addTaskBtn: 'যুক্ত করুন',
      saveTargetsBtn: 'পরিবর্তন সংরক্ষণ করুন',
      targetsSavedToast: 'সকল পরিবর্তন সংরক্ষিত হয়েছে',
      currentProgress: 'চলতি মাসের অর্জন',
      perDay: 'প্রতিদিন',
      perMonth: 'প্রতি মাসে',
      customizeCategoriesTitle: 'বিভাগ, অপশন ও ইউনিট সাজান',
      addCategoryBtn: 'নতুন বিভাগ যোগ করুন',
      resetDefaultSchema: 'ডিফল্ট তালিকা ফিরিয়ে আনুন',
      editCategory: 'সম্পাদনা করুন',
      categoryNameLabel: 'বিভাগের নাম (যেমন: কুরআন, হাদীস, নামাজ)',
      optionNameLabel: 'অপশনের নাম',
      unitLabel: 'ইউনিট (ঐচ্ছিক)',
      unitPlaceholder: 'যেমন: আয়াত, পৃষ্ঠা, টি, রাকাত, মিনিট',
      typeLabel: 'ধরন',
      typeCounter: 'সংখ্যা (+/-)',
      typeCheckbox: 'চেকলিস্ট (হ্যাঁ/না)',
      typePrayers: '৫ ওয়াক্ত নামাজ',
      stepLabel: 'ধাপ (+/-)',
      dailyGoalLabel: 'দৈনিক টার্গেট',
      monthlyGoalLabel: 'মাসিক টার্গেট',
      addOptionBtn: 'নতুন অপশন যোগ করুন',
      prayerNamesEditTitle: 'নামাজের ওয়াক্তের নামসমূহ',
      prayerStatusesEditTitle: 'অবস্থার নামসমূহ',
      saveChangesBtn: 'সেভ করুন',
      cancelBtn: 'বাতিল',
      deleteCategoryBtn: 'বিভাগ মুছুন',
      customizeQuickBtn: 'নাম ও ইউনিট সাজান',
    },
    targetList: {
      pageTitle: 'টার্গেট তালিকা',
      categories: {
        dawah: 'দাওয়াতি',
        worker: 'কর্মী',
        rukon: 'রুকন',
      },
      emptyLine1: 'টার্গেট-এ এখনো কাউকে যোগ করা হয়নি।',
      emptyLine2: '"নতুন টার্গেট" চেপে যোগ করুন।',
      emptyAllLine1: 'এখনো কোনো টার্গেট যোগ করা হয়নি।',
      emptyTagLine1: 'ট্যাগে এখনো কাউকে যোগ করা হয়নি।',
      allTagsFilter: 'সব',
      newTargetBtn: 'নতুন টার্গেট',
      sheetNewTitle: 'নতুন টার্গেট',
      sheetEditTitle: 'টার্গেট সম্পাদনা',
      namePlaceholder: 'নাম',
      tagPlaceholder: 'ট্যাগ লিখুন (ঐচ্ছিক) — যেমন: দাওয়াতি, কর্মী',
      addedDateLabel: 'টার্গেটভুক্ত করার তারিখ',
      contactDateLabel: 'যোগাযোগের তারিখ',
      notSelected: 'বাছাই করা হয়নি',
      saveBtn: 'সংরক্ষণ করুন',
      deleteBtn: 'মুছে ফেলুন',
      markContactToday: 'আজ যোগাযোগ হয়েছে',
      manageSchemaBtn: 'দৈনিক বিভাগ ও লক্ষ্যমাত্রা সাজান',
    },
    drawer: {
      profileSection: 'ব্যবহারকারী ও সেটিংস',
      nameLabel: 'আপনার নাম (রিপোর্টে প্রদর্শিত হবে)',
      languageLabel: 'ভাষা নির্বাচন / Language',
      quickExportPdf: 'চলতি মাসের পিডিএফ রিপোর্ট',
      backupTitle: 'ডাটা ব্যাকআপ ও রিসেট',
      exportJson: 'ডাটা ব্যাকআপ (JSON)',
      importJson: 'ডাটা ইমপোর্ট করুন',
      resetSample: 'সব ডাটা রিসেট করুন',
      resetConfirm: 'সব সংরক্ষিত তথ্য মুছে শুরু থেকে (০) শুরু করতে চান?',
      close: 'বন্ধ করুন',
      jumpToday: 'আজকের তারিখে যান',
    },
    calendar: {
      pickDate: 'তারিখ নির্বাচন করুন',
      today: 'আজ',
      close: 'বন্ধ',
      hasEntry: 'তথ্য সংরক্ষিত',
    },
  },
  en: {
    appTitle: 'Productive Muslim',
    savedBadge: 'Saved',
    unsavedBadge: 'Unsaved',
    saveButton: 'Save Report',
    savedToast: 'Daily report saved successfully',
    tabs: {
      daily: 'Daily',
      monthly: 'Monthly Report',
      planning: 'Planning',
      targets: 'Targets',
    },
    sections: {
      quran: 'Quran',
      hadith: 'Hadith',
      prayers: 'Daily Prayers (Salah)',
      literatureAndDhikr: 'Islamic Literature & Dhikr',
      dailyDeeds: 'Daily Deeds & Dawah',
      personalTasks: 'Personal Habit Checklist',
      dailyNote: 'Self-Reflection & Notes',
    },
    fields: {
      studyAyah: 'Study (Ayahs)',
      memorizeAyah: 'Memorize (Ayahs)',
      darsCount: 'Dars (Sessions)',
      studyCount: 'Study (Count)',
      memorizeCount: 'Memorize (Count)',
      tahajjudRakaat: 'Tahajjud / Nafl (Rakaat)',
      bookPages: 'Islamic Book Reading (Pages)',
      masnunDua: 'Masnun Dua (Count)',
      tasbihCount: 'Tasbih & Istighfar (x10)',
      dawahCount: 'Dawah & Good Outreach',
      charityDone: 'Daily Charity / Sadaqah',
      selfEvaluation: 'End-of-Day Muhasabah',
      notePlaceholder: 'Write reflections, duas, or priorities for tomorrow...',
    },
    prayerNames: {
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
    },
    prayerStatuses: {
      jamaat: 'Jamaat',
      alone: 'Alone',
      qaza: 'Qaza',
      none: 'Missed',
    },
    monthly: {
      title: 'Monthly Report & Progress',
      subtitle: 'Overview of your prayers, study consistency, and target completion',
      downloadPdf: 'Download PDF',
      generatingPdf: 'Generating PDF...',
      printReport: 'Print Report',
      daysLogged: 'Days Logged',
      prayerConsistency: 'Prayer Consistency',
      jamaatRate: 'In Jamaat',
      quranTotal: 'Quran Studied',
      hadithTotal: 'Hadith Studied',
      bookTotal: 'Books Read',
      calendarTitle: 'Monthly Consistency Calendar',
      calendarHint: 'Click any day to inspect or update its daily log',
      breakdownTitle: 'Goal vs. Achievement Summary',
      metricCol: 'Activity',
      achievedCol: 'Achieved',
      targetCol: 'Monthly Goal',
      progressCol: 'Progress',
      noDataMonth: 'No daily logs recorded for this month yet.',
      ayahUnit: 'ayahs',
      countUnit: 'items',
      pageUnit: 'pages',
      dayUnit: 'days',
    },
    planning: {
      title: 'Monthly Planning',
      subtitle: 'Organize your upcoming month with clear spiritual and study milestones',
      themeLabel: 'Monthly Focus / Theme',
      themePlaceholder: 'e.g., Consistent Fajr in Jamaat & Surah Al-Mulk memorization',
      quranPlanLabel: 'Quran Study & Hifz Plan',
      quranPlanPlaceholder: 'Specify target Surahs or Juz...',
      hadithPlanLabel: 'Hadith Study Plan',
      hadithPlanPlaceholder: 'e.g., 3 Hadiths daily from Riyad-us-Saliheen...',
      bookPlanLabel: 'Islamic Literature Plan',
      bookPlanPlaceholder: 'Book title and page goal...',
      sunnahRoutineLabel: 'Special Sunnah & Fasting Schedule',
      sunnahOptions: {
        mon_thu: 'Monday & Thursday Sunnah Fasting',
        ayyam_beed: 'Ayyam al-Beed Fasting (13th, 14th, 15th)',
        kahf_friday: 'Surah Al-Kahf Every Friday',
        tahajjud_weekly: 'Tahajjud at least 2 nights/week',
      },
      milestonesTitle: 'Monthly Action Checklist',
      addMilestonePlaceholder: 'Add a planned milestone...',
      addBtn: 'Add',
      reflectionLabel: 'Strategy & Preparation Notes',
      reflectionPlaceholder: 'Reminders to overcome obstacles and stay consistent...',
      savePlanBtn: 'Save Monthly Plan',
      planSavedToast: 'Monthly plan saved',
      categories: {
        quran: 'Quran',
        hadith: 'Hadith',
        ibadah: 'Ibadah',
        literature: 'Literature',
        personal: 'Personal',
      },
    },
    targets: {
      title: 'Targets & Customization',
      subtitle: 'Customize categories, options, units, and your daily & monthly goals',
      dailyGoalsTitle: 'Daily Targets',
      monthlyGoalsTitle: 'Monthly Targets',
      customTasksTitle: 'Custom Daily Habits',
      addTaskPlaceholder: 'Add a daily habit (e.g., Recite Surah Mulk)',
      addTaskBtn: 'Add',
      saveTargetsBtn: 'Save Changes',
      targetsSavedToast: 'All changes saved successfully',
      currentProgress: 'This month progress',
      perDay: 'per day',
      perMonth: 'per month',
      customizeCategoriesTitle: 'Customize Categories, Options & Units',
      addCategoryBtn: 'Add New Category',
      resetDefaultSchema: 'Restore Defaults',
      editCategory: 'Edit',
      categoryNameLabel: 'Category Name (e.g., Quran, Hadith, Salah)',
      optionNameLabel: 'Option Name',
      unitLabel: 'Unit (Optional)',
      unitPlaceholder: 'e.g., Ayahs, Pages, Count, Mins',
      typeLabel: 'Input Type',
      typeCounter: 'Counter (+/-)',
      typeCheckbox: 'Checklist (Yes/No)',
      typePrayers: '5 Daily Prayers',
      stepLabel: 'Step (+/-)',
      dailyGoalLabel: 'Daily Goal',
      monthlyGoalLabel: 'Monthly Goal',
      addOptionBtn: 'Add Option',
      prayerNamesEditTitle: 'Prayer Names',
      prayerStatusesEditTitle: 'Status Labels',
      saveChangesBtn: 'Save',
      cancelBtn: 'Cancel',
      deleteCategoryBtn: 'Delete Category',
      customizeQuickBtn: 'Customize Labels & Units',
    },
    targetList: {
      pageTitle: 'Target List',
      categories: {
        dawah: 'Dawati',
        worker: 'Worker',
        rukon: 'Rukon',
      },
      emptyLine1: 'No one has been added to this target list yet.',
      emptyLine2: 'Tap "New Target" to add someone.',
      emptyAllLine1: 'No targets have been added yet.',
      emptyTagLine1: 'No targets added with this tag yet.',
      allTagsFilter: 'All',
      newTargetBtn: 'New Target',
      sheetNewTitle: 'New Target',
      sheetEditTitle: 'Edit Target',
      namePlaceholder: 'Name',
      tagPlaceholder: 'Tag (optional) — e.g. Dawati, Worker',
      addedDateLabel: 'Target Added Date',
      contactDateLabel: 'Contact Date',
      notSelected: 'Not selected',
      saveBtn: 'Save',
      deleteBtn: 'Delete',
      markContactToday: 'Mark contacted today',
      manageSchemaBtn: 'Customize Daily Categories & Goals',
    },
    drawer: {
      profileSection: 'Profile & Preferences',
      nameLabel: 'Your Name (Printed on PDF Reports)',
      languageLabel: 'Language / ভাষা',
      quickExportPdf: 'Export Current Month PDF',
      backupTitle: 'Backup & Data Management',
      exportJson: 'Export Backup (JSON)',
      importJson: 'Import Backup',
      resetSample: 'Reset All Data',
      resetConfirm: 'Reset all saved records back to 0?',
      close: 'Close',
      jumpToday: 'Jump to Today',
    },
    calendar: {
      pickDate: 'Select Date',
      today: 'Today',
      close: 'Close',
      hasEntry: 'Logged',
    },
  },
};
