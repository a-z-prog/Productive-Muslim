import React from 'react';
import { BarChart2, Calendar, FileDown, FileEdit, Globe, Menu, Settings, Target, Users } from 'lucide-react';
import { NavTab, UserProfile } from '../types/report';
import { Translations } from '../i18n/translations';
import { PWAInstallButton } from './PWAInstallButton';

interface BottomNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  t: Translations;
  profile: UserProfile;
  onToggleLang: () => void;
  onOpenDrawer: () => void;
  onOpenSettings: () => void;
  onQuickExportPdf: () => void;
  onOpenCalendar: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  t,
  profile,
  onToggleLang,
  onOpenDrawer,
  onOpenSettings,
  onQuickExportPdf,
  onOpenCalendar,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'daily',
      label: t.tabs.daily,
      icon: <FileEdit className="w-[21px] h-[21px]" />,
    },
    {
      id: 'monthly',
      label: t.tabs.monthly,
      icon: <BarChart2 className="w-[21px] h-[21px]" />,
    },
    {
      id: 'planning',
      label: t.tabs.planning,
      icon: <Target className="w-[21px] h-[21px]" />,
    },
    {
      id: 'targets',
      label: t.tabs.targets,
      icon: <Users className="w-[21px] h-[21px]" />,
    },
  ];

  return (
    <>
      {/* Mobile Bottom Navigation Bar matching screenshot */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#E6EDE7] border-t border-[#D3DFD5] lg:hidden no-print"
      >
        <div className="grid grid-cols-4 items-center h-[72px] px-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className="flex flex-col items-center justify-center gap-1 min-h-[56px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#136B3D]"
              >
                <span
                  className={`px-4 py-1 rounded-full transition-colors flex items-center justify-center ${
                    isActive ? 'bg-[#CBE1CD] text-[#136B3D]' : 'text-[#313D36]'
                  }`}
                >
                  {item.icon}
                </span>
                <span
                  className={`text-[12px] leading-tight whitespace-nowrap ${
                    isActive ? 'font-semibold text-[#136B3D]' : 'font-medium text-[#313D36]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Desktop Sidebar Rail (1024px+): full viewport presence */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 lg:shrink-0 bg-[#115E35] text-white min-h-screen sticky top-0 h-screen no-print">
        <div className="px-6 py-6 border-b border-white/12 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight whitespace-nowrap">
              {t.appTitle}
            </h1>
            <p className="text-xs text-[#CBE1CD] mt-0.5 truncate max-w-[165px]">
              {profile.name.trim() ||
                (profile.language === 'bn' ? 'ব্যবহারকারী' : 'User')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Settings and backup"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Primary desktop navigation">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[15px] transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#136B3D] font-semibold shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white font-medium'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/12 space-y-2.5">
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>{profile.language === 'bn' ? 'সেটিংস' : 'Settings'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCalendar}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span>{t.calendar.pickDate}</span>
          </button>

          <button
            type="button"
            onClick={onQuickExportPdf}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#A6F4C5] hover:bg-[#91EBB5] text-[#0E4A29] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>{t.monthly.downloadPdf}</span>
          </button>

          <PWAInstallButton lang={profile.language} variant="sidebar" />

          <button
            type="button"
            onClick={onToggleLang}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-medium text-white/90 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span>{profile.language === 'bn' ? 'ভাষা: বাংলা' : 'Language: English'}</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-white/15 font-semibold">
              {profile.language === 'bn' ? 'EN' : 'বাং'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
};
