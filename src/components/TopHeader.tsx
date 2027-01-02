import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  BookOpen,
  Camera,
  Compass,
  Globe,
  Home,
  LayoutGrid,
  Library,
  Lock,
  Search,
  ShieldCheck,
  Timer,
  Trophy,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';
import { sanitizePhotoUrl } from '../firebase';
import { ProfileMenu } from './ProfileMenu';
import { BrandLogo } from './BrandLogo';
import { checkServiceAccess, PrimaryTabId } from '../config/navigationConfig';
import { ACADEMIC_STAGES, AcademicStage } from '../data/curriculumData';
import { getLocalizedPrimaryTabs } from '../utils/i18n';
import { useI18n } from '../contexts/I18nContext';
import { PWAInstallButton } from './PWAInstallBanner';

interface TopHeaderProps {
  life: VirtualLifeState;
  currentStage?: AcademicStage;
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
  onOpenVisionModal?: () => void;
  onOpenCoworkingModal?: () => void;
  onOpenGuidedTour?: () => void;
  onOpenTutorView?: () => void;
  onOpenAboutFeedback?: (tab?: 'about' | 'changelog' | 'feedback') => void;
  soundMuted?: boolean;
  onToggleSound?: () => void;
}

const CENTER_TAB_ICONS: Record<PrimaryTabId, React.ComponentType<{ className?: string }>> = {
  accueil: Home,
  etudier: BookOpen,
  ressources: Library,
  social: Globe,
  defis: Trophy,
  plus: LayoutGrid,
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  life,
  currentStage,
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
  canAccessAdminDashboard = false,
  onOpenAdminDashboard,
  onOpenVisionModal,
  onOpenCoworkingModal,
  onOpenGuidedTour,
  onOpenTutorView,
  onOpenAboutFeedback,
  soundMuted = false,
  onToggleSound,
}) => {
  const { t, language } = useI18n();
  const localizedTabs = getLocalizedPrimaryTabs(language);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const safeAvatar = sanitizePhotoUrl(life.photoUrl);
  const resolvedStage =
    currentStage ||
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) ||
    ACADEMIC_STAGES[0];
  const visionAccess = checkServiceAccess(
    { kind: 'modal', modal: 'vision_ia' },
    life,
    resolvedStage,
    { founderUnlimited: false }
  );
  const coworkingAccess = checkServiceAccess(
    { kind: 'modal', modal: 'coworking_study' },
    life,
    resolvedStage,
    { founderUnlimited: false }
  );
  const directorAccess = checkServiceAccess(
    { kind: 'modal', modal: 'director' },
    life,
    resolvedStage,
    { founderUnlimited: false }
  );

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.('[data-pwa-install-modal="true"]')) return;
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-[#111927] border-b border-[#E2E6EC] dark:border-[#1F2A3C] pt-safe no-print">
      <div className="h-15 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Atelier Brand Identity + Contextual Stage Breadcrumb + Quick Search */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C81] rounded-lg pr-1"
            aria-label={t.heroSubtitle}
          >
            <BrandLogo sizeClass="w-9 h-9" />
            <div className="hidden xl:flex flex-col text-left leading-tight">
              <span className="text-[15px] font-extrabold tracking-tight text-[#0F4C81] dark:text-[#F1F5F9] whitespace-nowrap">
                Atelier AEHS
              </span>
              <span className="text-[10px] font-medium text-[#475467] dark:text-[#94A3B8] max-w-[170px] truncate">
                {currentStageTitle}
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="h-9 w-9 xl:w-56 xl:px-3 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 dark:hover:border-[#38BDF8]/40 text-[#475467] dark:text-[#94A3B8] flex items-center justify-center xl:justify-between gap-2 transition-colors cursor-pointer shrink-0"
            aria-label={t.searchAria}
            title={`${t.searchAria} (Ctrl+K)`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="w-4 h-4 shrink-0 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span className="hidden xl:inline text-xs truncate">{t.searchPlaceholder}</span>
            </span>
            <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded text-[#475467] dark:text-[#94A3B8]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Center: Clean 5-Workspace Switcher */}
        <nav
          aria-label={t.navMainAria}
          className="hidden md:flex items-center justify-center flex-1 max-w-2xl gap-1"
        >
          {localizedTabs.map((tab) => {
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
                className={`relative flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 text-[#0F4C81] dark:text-[#38BDF8]'
                    : 'text-[#475467] dark:text-[#94A3B8] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] hover:text-[#101828] dark:hover:text-[#F1F5F9]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                  {tab.id === 'defis' && challengesBadgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-white dark:text-[#0B111B] text-[9px] font-mono font-bold flex items-center justify-center tabular-nums">
                      {challengesBadgeCount > 9 ? '9+' : challengesBadgeCount}
                    </span>
                  )}
                </span>
                <span className="hidden lg:inline">{tab.id === 'social' ? tab.label : tab.shortLabel}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[11px] left-2 right-2 h-[2px] bg-[#0F4C81] dark:bg-[#38BDF8] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Atelier Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {canAccessAdminDashboard && onOpenAdminDashboard && (
            <button
              type="button"
              onClick={onOpenAdminDashboard}
              className="h-9 px-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3A63] text-white flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label={t.governanceLabel}
              title={t.governanceLabel}
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden xl:inline">{t.governanceLabel}</span>
            </button>
          )}

          <PWAInstallButton compactOnMobile />

          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                soundMuted
                  ? 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9]'
                  : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#0F4C81] dark:text-[#38BDF8]'
              }`}
              aria-label={soundMuted ? 'Activer les effets sonores' : 'Couper les effets sonores'}
              title={soundMuted ? 'Son désactivé' : 'Son activé'}
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('plus')}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              activeTab === 'plus'
                ? 'bg-[#0F4C81] border-[#0F4C81] text-white dark:bg-[#38BDF8] dark:border-[#38BDF8] dark:text-[#0B111B]'
                : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9]'
            }`}
            aria-label={t.catalogueShortcutAria}
            title={t.catalogueShortcutAria}
          >
            <Compass className="w-4 h-4" />
          </button>

          {onOpenVisionModal && (
            <button
              type="button"
              disabled={!visionAccess.allowed}
              onClick={visionAccess.allowed ? onOpenVisionModal : undefined}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                visionAccess.allowed
                  ? 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] cursor-pointer'
                  : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#94A3B8] opacity-60 cursor-not-allowed'
              }`}
              aria-label={visionAccess.allowed ? t.visionShortcutAria : visionAccess.reason}
              title={visionAccess.allowed ? t.visionShortcutAria : visionAccess.reason}
            >
              {visionAccess.allowed ? (
                <Camera className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          {onOpenCoworkingModal && (
            <button
              type="button"
              disabled={!coworkingAccess.allowed}
              onClick={coworkingAccess.allowed ? onOpenCoworkingModal : undefined}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                coworkingAccess.allowed
                  ? 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] cursor-pointer'
                  : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#94A3B8] opacity-60 cursor-not-allowed'
              }`}
              aria-label={coworkingAccess.allowed ? t.coworkingShortcutAria : coworkingAccess.reason}
              title={coworkingAccess.allowed ? t.coworkingShortcutAria : coworkingAccess.reason}
            >
              {coworkingAccess.allowed ? (
                <Timer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative w-9 h-9 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 text-[#101828] dark:text-[#F1F5F9] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={`${t.notificationsTitle} (${unreadNotificationsCount})`}
            title={t.notificationsTitle}
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-md bg-[#B45309] dark:bg-[#F59E0B] text-white dark:text-[#0B111B] font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
              </span>
            )}
          </button>

          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="h-9 pl-1 pr-2 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 flex items-center gap-2 transition-colors cursor-pointer"
              aria-label={t.openProfileMenu}
              aria-expanded={menuOpen}
            >
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={life.learnerName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-md bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
                  <UserIcon className="w-4 h-4" />
                </span>
              )}
              <span className="hidden sm:inline text-xs font-semibold text-[#101828] dark:text-[#F1F5F9] max-w-[96px] truncate">
                {life.learnerName.split(' ')[0]}
              </span>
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
                onOpenGuidedTour={onOpenGuidedTour}
                onOpenTutorView={directorAccess.allowed ? onOpenTutorView : undefined}
                onOpenAboutFeedback={onOpenAboutFeedback}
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
