import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  Globe,
  Megaphone,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { Language, UserProfile } from '../types/report';
import { Translations } from '../i18n/translations';
import { ROSETTE_PATH } from './SplashScreen';
import { PWAInstallButton } from './PWAInstallButton';

export type DrawerModalSection =
  | 'notice_board'
  | 'profile'
  | 'settings'
  | 'reminders'
  | 'delete_account'
  | 'faq'
  | 'about'
  | null;

export interface NoticeItem {
  id: string;
  titleBn: string;
  titleEn: string;
  bodyBn: string;
  bodyEn: string;
  dateBn: string;
  dateEn: string;
}

export const APP_NOTICES: NoticeItem[] = [
  {
    id: 'notice_cloud_sync',
    titleBn: 'ক্লাউড সিঙ্ক ও গুগল লগইন সক্রিয় হয়েছে',
    titleEn: 'Cloud sync & Google sign-in active',
    bodyBn:
      'আপনার দৈনিক রিপোর্ট, মাসিক পরিকল্পনা ও টার্গেট তালিকা এখন নিরাপদে আপনার অ্যাকাউন্টে সংরক্ষিত থাকছে।',
    bodyEn:
      'Your daily logs, monthly plans, and target lists are now securely backed up under your account.',
    dateBn: 'নতুন আপডেট',
    dateEn: 'New Update',
  },
  {
    id: 'notice_planning_sync',
    titleBn: 'মাসিক পরিকল্পনা ও পিডিএফ রিপোর্ট',
    titleEn: 'Monthly planning & PDF register export',
    bodyBn:
      'মাসিক পরিকল্পনা এখন দৈনিক সেকশনের সকল অপশনের সাথে সমন্বিত এবং ১-ক্লিকেই ২-পৃষ্ঠার পরিপূর্ণ পিডিএফ ডাউনলোড করা যায়।',
    bodyEn:
      'Monthly planning dynamically syncs with your daily fields, and you can export a clean 2-page printable PDF anytime.',
    dateBn: 'টিপস',
    dateEn: 'Tip',
  },
];

interface MenuUtilityModalsProps {
  activeSection: DrawerModalSection;
  onClose: () => void;
  lang: Language;
  t: Translations;
  profile: UserProfile;
  userEmail?: string | null;
  readNoticeIds: string[];
  onMarkAllNoticesRead: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onOpenSchemaManager: () => void;
  onQuickExportPdf: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetSample: () => void;
  onDeleteAccount: () => Promise<void>;
  onShowToast: (msg: string) => void;
}

export const MenuUtilityModals: React.FC<MenuUtilityModalsProps> = ({
  activeSection,
  onClose,
  lang,
  t,
  profile,
  userEmail,
  readNoticeIds,
  onMarkAllNoticesRead,
  onUpdateProfile,
  onOpenSchemaManager,
  onQuickExportPdf,
  onExportJson,
  onImportJson,
  onResetSample,
  onDeleteAccount,
  onShowToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pm_reminder_enabled') !== '0';
    } catch {
      return true;
    }
  });
  const [reminderTime, setReminderTime] = useState<string>(() => {
    try {
      return localStorage.getItem('pm_reminder_time') || '21:30';
    } catch {
      return '21:30';
    }
  });
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // অ্যাকাউন্ট মোছার আগে ইউজারকে "Delete" লিখে নিশ্চিত করতে হবে
  const [deleteTyped, setDeleteTyped] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  if (!activeSection) return null;

  const titleMap: Record<Exclude<DrawerModalSection, null>, string> = {
    notice_board: lang === 'bn' ? 'নোটিশ বোর্ড' : 'Notice Board',
    profile: lang === 'bn' ? 'প্রোফাইল' : 'Profile',
    settings: lang === 'bn' ? 'সেটিংস' : 'Settings',
    reminders: lang === 'bn' ? 'রিমাইন্ডার' : 'Reminders',
    delete_account: lang === 'bn' ? 'অ্যাকাউন্ট মুছুন' : 'Delete Account',
    faq: lang === 'bn' ? 'সাহায্য ও প্রশ্নোত্তর' : 'Help & FAQ',
    about: lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About App',
  };

  const faqItems = [
    {
      q:
        lang === 'bn'
          ? 'কীভাবে প্রতিদিনের নামাজ ও আমল যোগ করবো?'
          : 'How do I record daily prayers and activities?',
      a:
        lang === 'bn'
          ? 'দৈনিক রিপোর্ট ট্যাবে গিয়ে প্রতিটি ওয়াক্তের নামাজ ও সুন্নত-নফল টগল অন করুন, কুরআন-হাদীস ও অন্যান্য সংখ্যার ঘরে + / - দিয়ে মান বসান এবং নিচের "সংরক্ষণ করুন" বাটনে চাপ দিন।'
          : 'Open the Daily tab, toggle prayer sub-options, update counters, and tap Save at the bottom.',
    },
    {
      q:
        lang === 'bn'
          ? 'নামাজ বা দৈনিক কাজের অপশন কি পরিবর্তন করা যায়?'
          : 'Can I customize categories and prayer options?',
      a:
        lang === 'bn'
          ? 'হ্যাঁ, থ্রি-ডট মেনু অথবা এই মেনুর "সেটিংস > বিভাগ ও অপশন সাজান" থেকে নিজের মতো নাম, একক ও সাব-অপশন এডিট বা যোগ করতে পারবেন।'
          : 'Yes! Open Settings from the top menu or drawer Settings to edit, add, or reorder categories and prayer sub-options.',
    },
    {
      q:
        lang === 'bn'
          ? 'মাসিক রিপোর্ট কীভাবে পিডিএফ ডাউনলোড করবো?'
          : 'How do I download the monthly PDF register?',
      a:
        lang === 'bn'
          ? 'মাসিক রিপোর্ট বা মাসিক পরিকল্পনা সেকশনের নিচে থাকা "PDF ডাউনলোড" বাটনে চাপ দিলে সুন্দর ২-পৃষ্ঠার প্রিন্টেবল পিডিএফ ফাইল তৈরি হয়ে যাবে।'
          : 'Go to Monthly Report or Planning and tap PDF Download to generate a clean printable A4 PDF.',
    },
  ];

  const handleSaveReminder = async (enabled: boolean, time: string) => {
    setReminderEnabled(enabled);
    setReminderTime(time);
    try {
      localStorage.setItem('pm_reminder_enabled', enabled ? '1' : '0');
      localStorage.setItem('pm_reminder_time', time);
    } catch {
      // ignore
    }
    if (enabled && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    onShowToast(lang === 'bn' ? 'রিমাইন্ডার সেট করা হয়েছে' : 'Reminder updated');
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await onDeleteAccount();
      onClose();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setDeleteError(
          lang === 'bn'
            ? 'নিরাপত্তার জন্য অ্যাকাউন্ট মুছতে অনুগ্রহ করে সাইন আউট করে পুনরায় লগইন করুন, তারপর আবার চেষ্টা করুন।'
            : 'For security, please sign out and sign in again before deleting your account.'
        );
      } else {
        setDeleteError(
          lang === 'bn'
            ? 'অ্যাকাউন্ট মুছতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : 'Could not delete account. Please try again.'
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-[24px] sm:rounded-[24px] max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#136B3D] text-white px-5 py-4 flex items-center justify-between shrink-0">
          <h2 className="text-[18px] font-bold">{titleMap[activeSection]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-[#1D2822]">
          {activeSection === 'notice_board' && (
            <>
              <div className="space-y-3">
                {APP_NOTICES.map((notice) => {
                  const isRead = readNoticeIds.includes(notice.id);
                  return (
                    <div
                      key={notice.id}
                      className={`p-4 rounded-2xl border ${
                        isRead
                          ? 'bg-[#FAFBF9] border-[#E4EBE5]'
                          : 'bg-[#EEF7F1] border-[#B9DFC7]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-[15px] text-[#145834]">
                          <Megaphone className="w-4 h-4 shrink-0" />
                          <span>
                            {lang === 'bn' ? notice.titleBn : notice.titleEn}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#136B3D] shrink-0">
                          {lang === 'bn' ? notice.dateBn : notice.dateEn}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-[#45524B] leading-relaxed">
                        {lang === 'bn' ? notice.bodyBn : notice.bodyEn}
                      </p>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={onMarkAllNoticesRead}
                className="w-full h-11 rounded-xl bg-[#EFF4F0] hover:bg-[#E1ECE4] text-[#136B3D] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {lang === 'bn'
                    ? 'সবগুলো পঠিত হিসেবে চিহ্নিত করুন'
                    : 'Mark all as read'}
                </span>
              </button>
            </>
          )}

          {activeSection === 'profile' && (
            <div className="space-y-4">
              {userEmail && (
                <div className="p-3.5 rounded-2xl bg-[#F4F8F5] border border-[#DCE6DF]">
                  <div className="text-xs text-[#5B6860]">
                    {lang === 'bn' ? 'অ্যাকাউন্ট ইমেইল' : 'Account Email'}
                  </div>
                  <div className="text-[14.5px] font-semibold mt-0.5 break-all">
                    {userEmail}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[#34423A] mb-1.5">
                  {t.drawer.nameLabel}
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) =>
                    onUpdateProfile({ ...profile, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-[15px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#34423A] mb-1.5">
                    {lang === 'bn' ? 'শাখা' : 'Branch'}
                  </label>
                  <input
                    type="text"
                    value={profile.branch || ''}
                    placeholder={lang === 'bn' ? 'যেমন: ঢাকা মহানগর' : 'Branch name'}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, branch: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-[15px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#34423A] mb-1.5">
                    {lang === 'bn' ? 'থানা' : 'Thana'}
                  </label>
                  <input
                    type="text"
                    value={profile.thana || ''}
                    placeholder={lang === 'bn' ? 'যেমন: ধানমন্ডি' : 'Thana name'}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, thana: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFD7] focus:border-[#136B3D] outline-none text-[15px]"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onShowToast(
                    lang === 'bn'
                      ? 'প্রোফাইল তথ্য সংরক্ষিত হয়েছে'
                      : 'Profile updated'
                  );
                  onClose();
                }}
                className="w-full h-11 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Profile'}</span>
              </button>
            </div>
          )}

          {activeSection === 'settings' && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-[#34423A] mb-2">
                  <Globe className="w-4 h-4 text-[#136B3D]" />
                  <span>{t.drawer.languageLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFF4F0] rounded-xl">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({ ...profile, language: 'bn' })
                    }
                    className={`py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                      profile.language === 'bn'
                        ? 'bg-white text-[#136B3D] shadow-xs'
                        : 'text-[#54635B]'
                    }`}
                  >
                    বাংলা
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile({ ...profile, language: 'en' })
                    }
                    className={`py-2.5 rounded-lg text-sm font-semibold cursor-pointer ${
                      profile.language === 'en'
                        ? 'bg-white text-[#136B3D] shadow-xs'
                        : 'text-[#54635B]'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#E8EFE9]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSchemaManager();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#F4F8F5] hover:bg-[#E7F1E9] text-sm font-semibold cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#136B3D]" />
                  <span>
                    {lang === 'bn'
                      ? 'বিভাগ ও অপশন সাজান (নামাজ, কাজ ইত্যাদি)'
                      : 'Customize Categories & Options'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onQuickExportPdf();
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#136B3D] hover:bg-[#0E5430] text-white text-sm font-semibold cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{t.drawer.quickExportPdf}</span>
                </button>

                <PWAInstallButton lang={lang} variant="card" />
              </div>

              <div className="space-y-2.5 pt-3 border-t border-[#E8EFE9]">
                <div className="text-xs font-semibold text-[#607067]">
                  {t.drawer.backupTitle}
                </div>
                <button
                  type="button"
                  onClick={onExportJson}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#DCE6DF] hover:bg-[#F7FAF8] text-sm font-medium cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#136B3D]" />
                  <span>{t.drawer.exportJson}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#DCE6DF] hover:bg-[#F7FAF8] text-sm font-medium cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#136B3D]" />
                  <span>{t.drawer.importJson}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportJson(file);
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  onClick={onResetSample}
                  className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-sm font-medium text-red-700 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.drawer.resetSample}</span>
                </button>
              </div>
            </div>
          )}

          {activeSection === 'reminders' && (
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-[#DCE6DF] cursor-pointer">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-[#136B3D] shrink-0" />
                  <div>
                    <div className="font-semibold text-[15px]">
                      {lang === 'bn'
                        ? 'দৈনিক রিপোর্ট রিমাইন্ডার'
                        : 'Daily Report Reminder'}
                    </div>
                    <div className="text-xs text-[#5B6860] mt-0.5">
                      {lang === 'bn'
                        ? 'প্রতিদিন রাতে আমল হিসাব লিখতে মনে করিয়ে দেবে'
                        : 'Reminds you every evening to log your daily report'}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) =>
                    void handleSaveReminder(e.target.checked, reminderTime)
                  }
                  className="w-5 h-5 accent-[#136B3D] cursor-pointer"
                />
              </label>

              <div className="p-4 rounded-2xl border border-[#DCE6DF] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm font-medium">
                  <Calendar className="w-4 h-4 text-[#136B3D]" />
                  <span>
                    {lang === 'bn' ? 'রিমাইন্ডার সময়' : 'Reminder Time'}
                  </span>
                </div>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) =>
                    void handleSaveReminder(reminderEnabled, e.target.value)
                  }
                  className="px-3 py-1.5 rounded-xl border border-[#C6D1C9] text-sm font-semibold"
                />
              </div>
            </div>
          )}

          {activeSection === 'delete_account' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-sm text-red-900 leading-relaxed">
                  {lang === 'bn'
                    ? 'অ্যাকাউন্ট মুছে ফেললে আপনার সংরক্ষিত সকল দৈনিক রিপোর্ট, মাসিক পরিকল্পনা এবং টার্গেট তালিকা স্থায়ীভাবে মুছে যাবে। এই কাজটি আর ফিরিয়ে আনা যাবে না।'
                    : 'Deleting your account permanently removes all saved daily reports, monthly plans, and target lists. This cannot be undone.'}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3B4A41] mb-1.5">
                  {lang === 'bn'
                    ? 'নিশ্চিত করতে নিচের ঘরে Delete লিখুন'
                    : 'Type Delete below to confirm'}
                </label>
                <input
                  type="text"
                  value={deleteTyped}
                  onChange={(e) => setDeleteTyped(e.target.value)}
                  placeholder="Delete"
                  autoComplete="off"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4DFD7] focus:border-red-500 outline-none text-sm"
                />
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {deleteError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteTyped('');
                    onClose();
                  }}
                  className="h-11 rounded-xl border border-[#DCE6DF] font-semibold text-sm cursor-pointer"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={deletingAccount || deleteTyped !== 'Delete'}
                  onClick={() => void handleConfirmDeleteAccount()}
                  className="h-11 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
                >
                  {deletingAccount
                    ? lang === 'bn'
                      ? 'মুছে ফেলা হচ্ছে...'
                      : 'Deleting...'
                    : lang === 'bn'
                    ? 'হ্যাঁ, অ্যাকাউন্ট মুছুন'
                    : 'Delete Forever'}
                </button>
              </div>
            </div>
          )}

          {activeSection === 'faq' && (
            <div className="space-y-2.5">
              {faqItems.map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="border border-[#DCE6DF] rounded-2xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left font-semibold text-[14.5px] bg-[#FAFBF9] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#136B3D]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#5B6860]" />
                      )}
                    </button>
                    {open && (
                      <div className="px-4 py-3 text-sm text-[#4E5C54] leading-relaxed border-t border-[#E8EFE9]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeSection === 'about' && (
            <div className="text-center space-y-4 py-2">
              <div className="w-20 h-20 mx-auto rounded-[20px] bg-[#2BB673] flex items-center justify-center shadow-md">
                <svg
                  viewBox="0 0 400 400"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-14 h-14"
                  aria-hidden="true"
                >
                  <path d={ROSETTE_PATH} fill="#FFFFFF" fillRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#136B3D]">
                  {lang === 'bn' ? 'প্রোডাক্টিভ মুসলিম' : 'Productive Muslim'}
                </h3>
                <p className="text-xs text-[#5B6860] mt-0.5">
                  {lang === 'bn'
                    ? 'ব্যক্তিগত রিপোর্ট ও আমল ট্র্যাকার'
                    : 'Personal Report & Worship Tracker'}
                </p>
              </div>
              <p className="text-sm text-[#4E5C54] leading-relaxed text-left bg-[#F4F8F5] p-4 rounded-2xl border border-[#DCE6DF]">
                {lang === 'bn'
                  ? 'পাঁচ ওয়াক্ত সালাত, কুরআন ও হাদীস অধ্যয়ন, ইসলামী সাহিত্য পাঠ, মাসিক পরিকল্পনা, দাওয়াতি টার্গেট তালিকা এবং প্রিন্টেবল পিডিএফ রিপোর্ট সংরক্ষণের জন্য নির্মিত একটি সহজ ও পূর্ণাঙ্গ অ্যাপ।'
                  : 'A complete personal companion for tracking daily prayers, Quran & Hadith study, monthly goals, target contacts, and printable PDF reports.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
