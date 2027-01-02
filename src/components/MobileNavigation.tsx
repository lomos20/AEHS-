import React from 'react';
import { BookOpen, Globe, Home, LayoutGrid, Library, Trophy } from 'lucide-react';
import { PrimaryTabId } from '../config/navigationConfig';
import { getLocalizedPrimaryTabs } from '../utils/i18n';
import { useI18n } from '../contexts/I18nContext';

interface MobileNavigationProps {
  activeTab: PrimaryTabId;
  onSelectTab: (tab: PrimaryTabId) => void;
  challengesBadgeCount?: number;
  forceVisible?: boolean;
}

const TAB_ICONS: Record<PrimaryTabId, React.ComponentType<{ className?: string }>> = {
  accueil: Home,
  etudier: BookOpen,
  ressources: Library,
  social: Globe,
  defis: Trophy,
  plus: LayoutGrid,
};

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  activeTab,
  onSelectTab,
  challengesBadgeCount = 0,
  forceVisible = false,
}) => {
  const { t, language } = useI18n();
  const localizedTabs = getLocalizedPrimaryTabs(language);

  return (
    <nav
      aria-label={t.navMobileAria}
      className={`${
        forceVisible ? '' : 'md:hidden '
      }fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#111927] border-t border-[#E2E6EC] dark:border-[#1F2A3C] pb-safe pl-safe pr-safe no-print`}
    >
      <div className="grid grid-cols-6 min-h-16 max-w-5xl mx-auto">
        {localizedTabs.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;
          const accessibleLabel =
            tab.id === 'defis' && challengesBadgeCount > 0
              ? `${tab.label} (${challengesBadgeCount})`
              : tab.label;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex min-w-0 flex-col items-center justify-center min-h-[56px] px-0.5 sm:px-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#0F4C81] dark:text-[#38BDF8]'
                  : 'text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9]'
              }`}
              aria-label={accessibleLabel}
              aria-current={isActive ? 'page' : undefined}
              aria-controls="main-content"
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[2.5px] bg-[#0F4C81] dark:bg-[#38BDF8] rounded-b-full"
                />
              )}
              <span className="relative">
                <Icon className="w-5 h-5" />
                {tab.id === 'defis' && challengesBadgeCount > 0 && (
                  <span aria-hidden="true" className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-white dark:text-[#0B111B] text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {challengesBadgeCount > 9 ? '9+' : challengesBadgeCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] mt-1 leading-tight whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
