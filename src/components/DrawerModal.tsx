import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  HelpCircle,
  Info,
  LogOut,
  Settings,
  Share2,
  Trash2,
  User,
} from 'lucide-react';
import { Language, UserProfile } from '../types/report';
import { DrawerModalSection } from './MenuUtilityModals';
import { PWAInstallButton } from './PWAInstallButton';

interface DrawerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMultiMonthOpen?: boolean;
  onOpenMultiMonth: () => void;
  profile: UserProfile;
  userPhotoUrl?: string | null;
  onOpenSection: (section: Exclude<DrawerModalSection, null>) => void;
  onShareApp: () => void;
  onSignOut: () => void;
  lang: Language;
}

export const DrawerModal: React.FC<DrawerModalProps> = ({
  isOpen,
  onClose,
  isMultiMonthOpen = false,
  onOpenMultiMonth,
  profile,
  userPhotoUrl,
  onOpenSection,
  onShareApp,
  onSignOut,
  lang,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!isOpen) return null;

  const displayName =
    profile.name.trim() || (lang === 'bn' ? 'ব্যবহারকারী' : 'User');
  const initialChar = Array.from(displayName)[0] || (lang === 'bn' ? 'ব' : 'U');

  const reportItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    isActive?: boolean;
    onClick: () => void;
  }[] = [
    {
      id: 'multi_month',
      label: lang === 'bn' ? 'কয়েক মাসের রিপোর্ট' : 'Multi-Month Report',
      icon: <Calendar className="w-5 h-5" />,
      isActive: isMultiMonthOpen,
      onClick: () => {
        onClose();
        onOpenMultiMonth();
      },
    },
  ];

  const accountItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      id: 'profile',
      label: lang === 'bn' ? 'প্রোফাইল' : 'Profile',
      icon: <User className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('profile');
      },
    },
    {
      id: 'settings',
      label: lang === 'bn' ? 'সেটিংস' : 'Settings',
      icon: <Settings className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('settings');
      },
    },
    {
      id: 'reminders',
      label: lang === 'bn' ? 'রিমাইন্ডার' : 'Reminders',
      icon: <Bell className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('reminders');
      },
    },
    {
      id: 'delete_account',
      label: lang === 'bn' ? 'অ্যাকাউন্ট মুছুন' : 'Delete Account',
      icon: <Trash2 className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('delete_account');
      },
    },
  ];

  const supportItems: {
    id: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }[] = [
    {
      id: 'faq',
      label: lang === 'bn' ? 'সাহায্য ও প্রশ্নোত্তর' : 'Help & FAQ',
      icon: <HelpCircle className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('faq');
      },
    },
    {
      id: 'share',
      label: lang === 'bn' ? 'অ্যাপ শেয়ার করুন' : 'Share App',
      icon: <Share2 className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onShareApp();
      },
    },
    {
      id: 'about',
      label: lang === 'bn' ? 'অ্যাপ সম্পর্কে' : 'About App',
      icon: <Info className="w-5 h-5" />,
      onClick: () => {
        onClose();
        onOpenSection('about');
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex no-print"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-[86%] max-w-[348px] bg-[#F7F9F7] h-full shadow-2xl flex flex-col">
        {/* Emerald Profile Header matching screenshot */}
        <div className="bg-[#136B3D] text-white px-4 pt-7 pb-6 flex items-center gap-3 shrink-0">
          <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/25 bg-[#0E5430] flex items-center justify-center shrink-0">
            {userPhotoUrl && !imgFailed ? (
              <img
                src={userPhotoUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-lg font-bold text-white">{initialChar}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div
              className={`font-medium leading-snug whitespace-nowrap truncate ${
                displayName.length > 26
                  ? 'text-[13px]'
                  : displayName.length > 17
                  ? 'text-[15px]'
                  : 'text-[17px]'
              }`}
            >
              {displayName}
            </div>
          </div>
        </div>

        {/* Scrollable Menu Groups */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {/* Group 1: রিপোর্ট */}
          <div>
            <div className="px-3 pb-2 text-[13px] font-semibold text-[#5E6C63]">
              {lang === 'bn' ? 'রিপোর্ট' : 'Reports'}
            </div>
            <div className="space-y-1">
              {reportItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full min-h-[48px] px-4 rounded-full flex items-center justify-between gap-3 text-[15.5px] transition-colors cursor-pointer ${
                    item.isActive
                      ? 'bg-[#C8EED6] text-[#115E35] font-semibold'
                      : 'text-[#1D2822] hover:bg-[#EBF2EC] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={
                        item.isActive ? 'text-[#115E35]' : 'text-[#136B3D]'
                      }
                    >
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Group 2: অ্যাকাউন্ট */}
          <div>
            <div className="px-3 pb-2 text-[13px] font-semibold text-[#5E6C63]">
              {lang === 'bn' ? 'অ্যাকাউন্ট' : 'Account'}
            </div>
            <div className="space-y-1">
              {accountItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full min-h-[48px] px-4 rounded-full flex items-center gap-3.5 text-[15.5px] font-medium text-[#1D2822] hover:bg-[#EBF2EC] transition-colors cursor-pointer text-left"
                >
                  <span className="text-[#136B3D] shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Group 3: তথ্য ও সহায়তা */}
          <div>
            <div className="px-3 pb-2 text-[13px] font-semibold text-[#5E6C63]">
              {lang === 'bn' ? 'তথ্য ও সহায়তা' : 'Info & Support'}
            </div>
            <div className="space-y-1">
              {supportItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full min-h-[48px] px-4 rounded-full flex items-center gap-3.5 text-[15.5px] font-medium text-[#1D2822] hover:bg-[#EBF2EC] transition-colors cursor-pointer text-left"
                >
                  <span className="text-[#136B3D] shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
              <PWAInstallButton
                lang={lang}
                variant="drawer"
                onInstalledOrTriggered={onClose}
              />
            </div>
          </div>
        </div>

        {/* Pinned Bottom Sign Out Footer */}
        <div className="bg-[#FAFBF9] border-t border-[#E3EAE5] px-4 pt-2.5 pb-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full min-h-[46px] px-3 rounded-xl hover:bg-red-50 flex items-center gap-3.5 text-[15.5px] font-medium text-[#C62828] transition-colors cursor-pointer"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>{lang === 'bn' ? 'সাইন আউট' : 'Sign Out'}</span>
          </button>

          <div className="mt-1.5 text-center text-[12px] text-[#5B6860]">
            {lang === 'bn'
              ? 'প্রোডাক্টিভ মুসলিম · ব্যক্তিগত রিপোর্ট'
              : 'Productive Muslim · Personal Report'}
          </div>
        </div>
      </aside>
    </div>
  );
};
