import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  BookOpen,
  Home,
  LayoutGrid,
  Library,
  Search,
  ShieldCheck,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';
import { sanitizePhotoUrl } from '../firebase';
import { ProfileMenu } from './ProfileMenu';
import { BrandLogo } from './BrandLogo';
import { PRIMARY_TABS, PrimaryTabId } from '../config/navigationConfig';

interface TopHeaderProps {
  life: VirtualLifeState;
  currentStageTitle: string;
  activeTab: PrimaryTabId;
  onSelectTab: (tab: PrimaryTabId) => void;
  challengesBadgeCount?: number;
  unreadNotificationsCount: number;
  isCloudSynced: boolean;
  theme: ThemePreference;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenProfileModal: () => void;
  onOpenAccessibility: () => void;
  onToggleTheme: () => void;
  onLinkGoogle: () => void;
  onSignOut: () => void;
  onNavigateHome: () => void;
  isFounder?: boolean;
  canAccessAdminDashboard?: boolean;
  onOpenAdminDashboard?: () => void;
}

const CENTER_TAB_ICONS: Record<PrimaryTabId, React.ComponentType<{ className?: string }>> = {
  accueil: Home,
  etudier: BookOpen,
  ressources: Library,
  defis: Trophy,
  plus: LayoutGrid,
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  life,
  currentStageTitle,
  activeTab,
  onSelectTab,
  challengesBadgeCount = 0,
  unreadNotificationsCount,
  isCloudSynced,
  theme,
  onOpenSearch,
  onOpenNotifications,
  onOpenProfileModal,
  onOpenAccessibility,
  onToggleTheme,
  onLinkGoogle,
  onSignOut,
  onNavigateHome,
  isFounder = false,
  canAccessAdminDashboard = false,
  onOpenAdminDashboard,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const safeAvatar = sanitizePhotoUrl(life.photoUrl);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-[#242526] border-b border-[#E4E6EB] dark:border-[#3E4042] shadow-[0_1px_2px_rgba(0,0,0,0.08)] pt-safe no-print">
      <div className="h-14 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Facebook-style Circular Brand Mark + Pill Search Trigger */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2] rounded-full"
            aria-label="Aller à l'accueil Académie AEHS"
          >
            <BrandLogo sizeClass="w-10 h-10" />
            <span className="hidden xl:inline text-base font-bold tracking-tight text-[#1877F2] dark:text-[#E4E6EB] whitespace-nowrap">
              Académie AEHS
            </span>
            {isFounder && (
              <span
                title="Accès Fondateur illimité vérifié côté serveur (gains illustratifs non financiers)"
                className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 text-[10px] font-bold whitespace-nowrap"
              >
                Fondateur
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="h-10 w-10 xl:w-60 xl:px-3.5 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#65676B] dark:text-[#B0B3B8] flex items-center justify-center xl:justify-start gap-2 transition-colors cursor-pointer shrink-0"
            aria-label="Rechercher sur Académie AEHS"
            title="Recherche globale (Ctrl+K)"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline text-[13px] truncate">
              Rechercher sur AEHS...
            </span>
          </button>
        </div>

        {/* Center: Iconic Facebook 5-Tab Top Navigation (Tablet & Desktop) */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-stretch justify-center flex-1 max-w-xl h-14 gap-1"
        >
          {PRIMARY_TABS.map((tab) => {
            const Icon = CENTER_TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex-1 max-w-[116px] flex items-center justify-center gap-1.5 px-2 my-1 rounded-lg transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#1877F2] dark:text-[#4599FF]'
                    : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {tab.id === 'defis' && challengesBadgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {challengesBadgeCount > 9 ? '9+' : challengesBadgeCount}
                    </span>
                  )}
                </span>
                <span className="hidden lg:inline text-xs font-semibold whitespace-nowrap">
                  {tab.shortLabel}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 left-1 right-1 h-[3px] bg-[#1877F2] dark:bg-[#4599FF] rounded-t-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Facebook-style 40px Circular Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {canAccessAdminDashboard && onOpenAdminDashboard && (
            <button
              type="button"
              onClick={onOpenAdminDashboard}
              className="w-10 h-10 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Ouvrir le tableau de bord d'administration économique"
              title="Administration économique & conformité"
            >
              <ShieldCheck className="w-4.5 h-4.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab('plus')}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'plus'
                ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]'
                : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB]'
            }`}
            aria-label="Menu des services"
            title="Menu des services"
          >
            <LayoutGrid className="w-4.5 h-4.5" />
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative w-10 h-10 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={`Notifications (${unreadNotificationsCount})`}
            title="Notifications académiques"
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </button>

          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-10 h-10 rounded-full overflow-hidden border border-[#CED0D4] dark:border-[#3E4042] hover:brightness-95 flex items-center justify-center transition-all cursor-pointer"
              aria-label="Ouvrir le menu profil"
              aria-expanded={menuOpen}
            >
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={life.learnerName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="w-full h-full bg-[#1877F2] text-white flex items-center justify-center">
                  <UserIcon className="w-5 h-5" />
                </span>
              )}
            </button>

            {menuOpen && (
              <ProfileMenu
                life={life}
                currentStageTitle={currentStageTitle}
                isCloudSynced={isCloudSynced}
                theme={theme}
                onClose={() => setMenuOpen(false)}
                onOpenProfile={() => {
                  setMenuOpen(false);
                  onOpenProfileModal();
                }}
                onOpenAccessibility={() => {
                  setMenuOpen(false);
                  onOpenAccessibility();
                }}
                onToggleTheme={onToggleTheme}
                onLinkGoogle={() => {
                  setMenuOpen(false);
                  onLinkGoogle();
                }}
                onSignOut={() => {
                  setMenuOpen(false);
                  onSignOut();
                }}
              />
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
