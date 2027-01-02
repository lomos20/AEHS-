import React from 'react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Coins,
  Globe,
  GraduationCap,
  Home,
  LayoutGrid,
  Library,
  Lock,
  Moon,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  Trophy,
  User as UserIcon,
  Users,
} from 'lucide-react';
import {
  checkServiceAccess,
  PrimaryTabId,
  ServiceActionId,
} from '../config/navigationConfig';
import { ACADEMIC_STAGES, AcademicStage } from '../data/curriculumData';
import { getLocalizedPrimaryTabs } from '../utils/i18n';
import { useI18n } from '../contexts/I18nContext';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';
import { getRealTimeClockSummary } from '../utils/realTimeCalendar';
import { sanitizePhotoUrl } from '../firebase';

interface DesktopSidebarProps {
  activeTab: PrimaryTabId;
  onSelectTab: (tab: PrimaryTabId) => void;
  onSelectAction: (action: ServiceActionId) => void;
  life: VirtualLifeState;
  currentStage?: AcademicStage;
  currentStageTitle: string;
  stageProgressPct: number;
  challengesBadgeCount?: number;
  theme: ThemePreference;
  onToggleTheme: () => void;
  onOpenAccessibility: () => void;
  onOpenProfile: () => void;
  onOpenProgressTab?: () => void;
  onlineMembersCount?: number;
  onOpenMembers?: () => void;
  isFounder?: boolean;
}

const TAB_ICONS: Record<PrimaryTabId, { Icon: React.ComponentType<{ className?: string }> }> = {
  accueil: { Icon: Home },
  etudier: { Icon: BookOpen },
  ressources: { Icon: Library },
  social: { Icon: Globe },
  defis: { Icon: Trophy },
  plus: { Icon: LayoutGrid },
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onSelectTab,
  onSelectAction,
  life,
  currentStage,
  currentStageTitle,
  stageProgressPct,
  challengesBadgeCount = 0,
  theme,
  onToggleTheme,
  onOpenAccessibility,
  onOpenProfile,
  onOpenProgressTab,
  onlineMembersCount = 0,
  onOpenMembers,
  isFounder = false,
}) => {
  const { t, language } = useI18n();
  const localizedTabs = getLocalizedPrimaryTabs(language);
  const clock = getRealTimeClockSummary(life.timeZone);
  const safeAvatar = sanitizePhotoUrl(life.photoUrl);
  const resolvedStage =
    currentStage ||
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) ||
    ACADEMIC_STAGES[0];
  const paliersAccess = checkServiceAccess(
    { kind: 'primary', tab: 'etudier', studyView: 'paliers' },
    life,
    resolvedStage,
    { founderUnlimited: isFounder }
  );
  const coachAccess = checkServiceAccess(
    { kind: 'primary', tab: 'etudier', studyView: 'coach' },
    life,
    resolvedStage,
    { founderUnlimited: isFounder }
  );
  const workshopsAccess = checkServiceAccess(
    { kind: 'route', service: 'workshops' },
    life,
    resolvedStage,
    { founderUnlimited: isFounder }
  );
  const journalAccess = checkServiceAccess(
    { kind: 'route', service: 'journal' },
    life,
    resolvedStage,
    { founderUnlimited: isFounder }
  );
  const membersAccess = checkServiceAccess(
    { kind: 'modal', modal: 'members' },
    life,
    resolvedStage,
    { founderUnlimited: isFounder }
  );

  return (
    <aside
      aria-label={t.navSidebarAria}
      className="hidden md:flex md:flex-col md:w-20 lg:w-[264px] shrink-0 bg-white dark:bg-[#111927] border-r border-[#E2E6EC] dark:border-[#1F2A3C] sticky top-15 h-[calc(100vh-3.75rem)] justify-between p-2.5 lg:p-3.5 overflow-y-auto no-print"
    >
      <div className="space-y-4">
        {/* Identity & Active Stage Instrument Card */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full flex items-center justify-center lg:justify-start gap-3 p-2.5 rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81]/40 dark:hover:border-[#38BDF8]/40 transition-colors cursor-pointer"
          title={life.learnerName}
        >
          {safeAvatar ? (
            <img
              src={safeAvatar}
              alt={life.learnerName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#E2E6EC] dark:border-[#1F2A3C] shrink-0"
            />
          ) : (
            <span className="w-9 h-9 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] flex items-center justify-center shrink-0">
              <UserIcon className="w-4 h-4" />
            </span>
          )}
          <div className="hidden lg:block text-left min-w-0">
            <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] truncate">
              {life.learnerName}
            </div>
            <div className="text-[11px] text-[#475467] dark:text-[#94A3B8] truncate">
              {currentStageTitle}
            </div>
          </div>
        </button>

        {/* Primary Workspaces */}
        <div className="space-y-1">
          <div className="hidden lg:block px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#475467] dark:text-[#94A3B8]">
            {t.spacesLabel}
          </div>
          <nav className="space-y-1">
            {localizedTabs.map((tab) => {
              const { Icon } = TAB_ICONS[tab.id];
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  title={tab.label}
                  className={`w-full flex items-center justify-center lg:justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                      : 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235]'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive
                          ? 'text-white dark:text-[#0B111B]'
                          : 'text-[#0F4C81] dark:text-[#38BDF8]'
                      }`}
                    />
                    <span className="hidden lg:inline truncate">{tab.label}</span>
                  </span>
                  {tab.id === 'defis' && challengesBadgeCount > 0 && (
                    <span
                      className={`hidden lg:inline-flex min-w-[20px] h-5 px-1.5 rounded-md text-[10px] font-mono font-bold items-center justify-center tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white dark:bg-[#0B111B]/20 dark:text-[#0B111B]'
                          : 'bg-[#B45309] dark:bg-[#F59E0B] text-white dark:text-[#0B111B]'
                      }`}
                    >
                      {challengesBadgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Atelier Direct Accesses */}
        <div className="hidden lg:block pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1">
          <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#475467] dark:text-[#94A3B8]">
            {t.navDirectAccess}
          </div>
          {onOpenProgressTab && (
            <button
              type="button"
              onClick={onOpenProgressTab}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] transition-colors cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
              <span className="truncate">{t.navProgress}</span>
            </button>
          )}
          <button
            type="button"
            disabled={!paliersAccess.allowed}
            title={paliersAccess.allowed ? t.navStages16 : paliersAccess.reason}
            onClick={() => {
              if (!paliersAccess.allowed) return;
              onSelectAction({ kind: 'primary', tab: 'etudier', studyView: 'paliers' });
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              paliersAccess.allowed
                ? 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] cursor-pointer'
                : 'text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {paliersAccess.allowed ? (
                <GraduationCap className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{t.navStages16}</span>
            </span>
            {!paliersAccess.allowed && (
              <span className="font-mono text-[10px] shrink-0">P.{paliersAccess.requiredStageOrder}</span>
            )}
          </button>
          <button
            type="button"
            disabled={!coachAccess.allowed}
            title={coachAccess.allowed ? t.navAiMentor : coachAccess.reason}
            onClick={() => {
              if (!coachAccess.allowed) return;
              onSelectAction({ kind: 'primary', tab: 'etudier', studyView: 'coach' });
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              coachAccess.allowed
                ? 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] cursor-pointer'
                : 'text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {coachAccess.allowed ? (
                <Bot className="w-4 h-4 text-[#047857] dark:text-[#10B981] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{t.navAiMentor}</span>
            </span>
            {!coachAccess.allowed && (
              <span className="font-mono text-[10px] shrink-0">P.{coachAccess.requiredStageOrder}</span>
            )}
          </button>
          <button
            type="button"
            disabled={!workshopsAccess.allowed}
            title={workshopsAccess.allowed ? t.navWorkshops : workshopsAccess.reason}
            onClick={() => {
              if (!workshopsAccess.allowed) return;
              onSelectAction({ kind: 'route', service: 'workshops' });
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              workshopsAccess.allowed
                ? 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] cursor-pointer'
                : 'text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {workshopsAccess.allowed ? (
                <Briefcase className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{t.navWorkshops}</span>
            </span>
            {!workshopsAccess.allowed && (
              <span className="font-mono text-[10px] shrink-0">P.{workshopsAccess.requiredStageOrder}</span>
            )}
          </button>
          <button
            type="button"
            disabled={!journalAccess.allowed}
            title={journalAccess.allowed ? t.navJournal : journalAccess.reason}
            onClick={() => {
              if (!journalAccess.allowed) return;
              onSelectAction({ kind: 'route', service: 'journal' });
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              journalAccess.allowed
                ? 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] cursor-pointer'
                : 'text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              {journalAccess.allowed ? (
                <Calendar className="w-4 h-4 text-[#475467] dark:text-[#94A3B8] shrink-0" />
              ) : (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{t.navJournal}</span>
            </span>
            {!journalAccess.allowed && (
              <span className="font-mono text-[10px] shrink-0">P.{journalAccess.requiredStageOrder}</span>
            )}
          </button>
          {onOpenMembers && (
            <button
              type="button"
              disabled={!membersAccess.allowed}
              title={membersAccess.allowed ? t.navCohortOnline : membersAccess.reason}
              onClick={() => {
                if (!membersAccess.allowed) return;
                onOpenMembers();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                membersAccess.allowed
                  ? 'text-[#101828] dark:text-[#F1F5F9] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] cursor-pointer'
                  : 'text-[#64748B] dark:text-[#64748B] opacity-70 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {membersAccess.allowed ? (
                  <Users className="w-4 h-4 text-[#047857] dark:text-[#10B981] shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{t.navCohortOnline}</span>
              </span>
              {!membersAccess.allowed ? (
                <span className="font-mono text-[10px] shrink-0">P.{membersAccess.requiredStageOrder}</span>
              ) : (
                onlineMembersCount > 0 && (
                  <span className="font-mono text-[11px] font-bold text-[#047857] dark:text-[#10B981] tabular-nums shrink-0">
                    {onlineMembersCount}
                  </span>
                )
              )}
            </button>
          )}
        </div>

        {/* Compact Stage Readout */}
        <div className="hidden lg:block rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#475467] dark:text-[#94A3B8]">
            <span>{t.navStageMastery}</span>
            <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
              {stageProgressPct}%
            </span>
          </div>
          <div className="h-1.5 bg-[#E2E6EC] dark:bg-[#1F2A3C] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-full transition-colors"
              style={{ width: `${Math.min(100, Math.max(4, stageProgressPct))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#475467] dark:text-[#94A3B8] tabular-nums">
            <span>
              J{life.virtualDay} · {life.age} ans
            </span>
            <span
              className="inline-flex items-center gap-1 font-mono font-bold text-[#B45309] dark:text-[#F59E0B]"
              title={t.streakZeroAcNotice}
            >
              <Coins className="w-3 h-3" />
              {life.aehsCoins ?? 0} {isFounder ? 'AC' : 'AC'}
            </span>
          </div>
          <div className="text-[10px] font-mono text-[#475467] dark:text-[#94A3B8] truncate">
            {clock.timeZone} · {clock.formattedTime}
          </div>
        </div>
      </div>

      {/* Bottom Accessibility & Appearance */}
      <div className="space-y-1 pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
        <button
          type="button"
          onClick={onOpenAccessibility}
          title={t.profileMenuA11y}
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#475467] dark:text-[#94A3B8] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span className="hidden lg:inline truncate">{t.profileMenuA11y}</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#475467] dark:text-[#94A3B8] hover:bg-[#F7F8FA] dark:hover:bg-[#182235] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#F59E0B] shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-[#0F4C81] shrink-0" />
          )}
          <span className="hidden lg:inline truncate">
            {theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}
          </span>
        </button>
      </div>
    </aside>
  );
};
