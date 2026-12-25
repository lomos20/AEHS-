import React from 'react';
import { BookOpen, Home, LayoutGrid, Library, Trophy } from 'lucide-react';
import { PRIMARY_TABS, PrimaryTabId } from '../config/navigationConfig';

interface MobileNavigationProps {
  activeTab: PrimaryTabId;
  onSelectTab: (tab: PrimaryTabId) => void;
  challengesBadgeCount?: number;
}

const TAB_ICONS: Record<PrimaryTabId, React.ComponentType<{ className?: string }>> = {
  accueil: Home,
  etudier: BookOpen,
  ressources: Library,
  defis: Trophy,
  plus: LayoutGrid,
};

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  activeTab,
  onSelectTab,
  challengesBadgeCount = 0,
}) => {
  return (
    <nav
      aria-label="Navigation principale mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#242526] border-t border-[#E4E6EB] dark:border-[#3E4042] pb-safe no-print"
    >
      <div className="grid grid-cols-5 h-15">
        {PRIMARY_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1877F2] dark:text-[#4599FF]'
                  : 'text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-[#E4E6EB]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-3 right-3 h-[3px] bg-[#1877F2] dark:bg-[#4599FF] rounded-b-full"
                />
              )}
              <span className="relative">
                <Icon className="w-5 h-5" />
                {tab.id === 'defis' && challengesBadgeCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#E41E3F] text-white text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {challengesBadgeCount > 9 ? '9+' : challengesBadgeCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[10px] mt-1 leading-none whitespace-nowrap truncate max-w-full ${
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
