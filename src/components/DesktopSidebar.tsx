import React from 'react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Calendar,
  Coins,
  GraduationCap,
  Home,
  LayoutGrid,
  Library,
  Moon,
  SlidersHorizontal,
  Sun,
  Trophy,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { PRIMARY_TABS, PrimaryTabId, ServiceActionId } from '../config/navigationConfig';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';
import { getRealTimeClockSummary } from '../utils/realTimeCalendar';
import { sanitizePhotoUrl } from '../firebase';

interface DesktopSidebarProps {
  activeTab: PrimaryTabId;
  onSelectTab: (tab: PrimaryTabId) => void;
  onSelectAction: (action: ServiceActionId) => void;
  life: VirtualLifeState;
  currentStageTitle: string;
  stageProgressPct: number;
  challengesBadgeCount?: number;
  theme: ThemePreference;
  onToggleTheme: () => void;
  onOpenAccessibility: () => void;
  onOpenProfile: () => void;
  onlineMembersCount?: number;
  onOpenMembers?: () => void;
  isFounder?: boolean;
}

const TAB_ICONS: Record<PrimaryTabId, { Icon: React.ComponentType<{ className?: string }>; colorClass: string }> = {
  accueil: { Icon: Home, colorClass: 'text-[#1877F2]' },
  etudier: { Icon: BookOpen, colorClass: 'text-emerald-600 dark:text-emerald-400' },
  ressources: { Icon: Library, colorClass: 'text-[#1877F2] dark:text-[#4599FF]' },
  defis: { Icon: Trophy, colorClass: 'text-amber-500' },
  plus: { Icon: LayoutGrid, colorClass: 'text-[#1877F2] dark:text-[#4599FF]' },
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onSelectTab,
  onSelectAction,
  life,
  currentStageTitle,
  stageProgressPct,
  challengesBadgeCount = 0,
  theme,
  onToggleTheme,
  onOpenAccessibility,
  onOpenProfile,
  onlineMembersCount = 0,
  onOpenMembers,
  isFounder = false,
}) => {
  const clock = getRealTimeClockSummary(life.timeZone);
  const safeAvatar = sanitizePhotoUrl(life.photoUrl);

  return (
    <aside
      aria-label="Raccourcis Facebook Académie AEHS"
      className="hidden md:flex md:flex-col md:w-20 lg:w-[270px] shrink-0 bg-[#F0F2F5] dark:bg-[#18191A] sticky top-14 h-[calc(100vh-3.5rem)] justify-between p-2 lg:px-2.5 lg:py-3 overflow-y-auto no-print"
    >
      <div className="space-y-1">
        {/* Profile Row (Facebook Left-Rail Top Entry) */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="w-full flex items-center justify-center lg:justify-start gap-3 px-2 py-2 rounded-lg hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
          title={life.learnerName}
        >
          {safeAvatar ? (
            <img
              src={safeAvatar}
              alt={life.learnerName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border border-[#CED0D4] dark:border-[#3E4042] shrink-0"
            />
          ) : (
            <span className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
              <UserIcon className="w-4.5 h-4.5" />
            </span>
          )}
          <div className="hidden lg:block text-left min-w-0">
            <div className="text-[14px] font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
              {life.learnerName}
            </div>
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] truncate">
              {currentStageTitle}
            </div>
          </div>
        </button>

        {/* Primary Shortcuts */}
        <nav className="space-y-0.5 pt-1">
          {PRIMARY_TABS.map((tab) => {
            const { Icon, colorClass } = TAB_ICONS[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                title={tab.label}
                className={`w-full flex items-center justify-center lg:justify-between gap-3 px-2 py-2 rounded-lg text-[14px] transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] font-semibold'
                    : 'text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 font-medium'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-center shrink-0">
                    <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-[#1877F2] dark:text-[#4599FF]' : colorClass}`} />
                  </span>
                  <span className="hidden lg:inline truncate">{tab.label}</span>
                </span>
                {tab.id === 'defis' && challengesBadgeCount > 0 && (
                  <span className="hidden lg:inline-flex min-w-[20px] h-5 px-1.5 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold items-center justify-center tabular-nums">
                    {challengesBadgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Facebook-style Divider & Quick Study Shortcuts */}
        <div className="hidden lg:block pt-2 mt-2 border-t border-[#CED0D4] dark:border-[#3E4042] space-y-1">
          <div className="px-2 py-1 text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
            Vos raccourcis d’étude
          </div>
          <button
            type="button"
            onClick={() => onSelectAction({ kind: 'primary', tab: 'etudier', studyView: 'paliers' })}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-[13px] font-medium text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] flex items-center justify-center shrink-0">
              <GraduationCap className="w-4 h-4" />
            </span>
            <span className="truncate">Les 16 Paliers</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectAction({ kind: 'primary', tab: 'etudier', studyView: 'coach' })}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-[13px] font-medium text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </span>
            <span className="truncate">Professeurs IA</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectAction({ kind: 'route', service: 'workshops' })}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-[13px] font-medium text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" />
            </span>
            <span className="truncate">Stages & Missions</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectAction({ kind: 'route', service: 'journal' })}
            className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-[13px] font-medium text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </span>
            <span className="truncate">Journal de Vie</span>
          </button>
          {onOpenMembers && (
            <button
              type="button"
              onClick={onOpenMembers}
              className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-[13px] font-medium text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <span className="truncate">Membres en ligne</span>
              </span>
              {onlineMembersCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#31A24C] dark:text-emerald-400 tabular-nums shrink-0">
                  <span className="w-2 h-2 rounded-full bg-[#31A24C]" />
                  {onlineMembersCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Compact Progress Card */}
        <div className="hidden lg:block mt-3 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-3 space-y-2 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
          <div className="flex items-center justify-between text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
            <span>Progression palier</span>
            <span className="font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
              {stageProgressPct}%
            </span>
          </div>
          <div className="h-1.5 bg-[#E4E6EB] dark:bg-[#3A3B3C] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1877F2] rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(4, stageProgressPct))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
            <span>Jour {life.virtualDay} · {life.age} ans</span>
            <span
              className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums"
              title={
                isFounder
                  ? 'Coins illustratifs Fondateur uniquement (non éligibles aux retraits financiers)'
                  : 'AEHS Coins verrouillés à 0 AC pendant la phase de pré-monétisation (XP utilisés pour la progression)'
              }
            >
              <Coins className="w-3 h-3" />
              {life.aehsCoins ?? 0} {isFounder ? 'AC illustratifs' : 'AC'}
            </span>
          </div>
          <div className="text-[10px] font-mono text-[#65676B] dark:text-[#B0B3B8] truncate">
            {clock.timeZone} · {clock.formattedTime}
          </div>
        </div>
      </div>

      {/* Bottom Secondary Comfort & Theme Controls */}
      <div className="space-y-0.5 pt-2 border-t border-[#CED0D4] dark:border-[#3E4042]">
        <button
          type="button"
          onClick={onOpenAccessibility}
          title="Confort & Accessibilité"
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-2 py-2 rounded-lg text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span className="hidden lg:inline truncate">Confort & Accessibilité</span>
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="w-full flex items-center justify-center lg:justify-start gap-2.5 px-2 py-2 rounded-lg text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C]/70 transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 shrink-0" />
          ) : (
            <Moon className="w-4 h-4 text-[#050505] shrink-0" />
          )}
          <span className="hidden lg:inline truncate">
            {theme === 'dark' ? 'Mode Clair' : 'Mode Sombre'}
          </span>
        </button>
      </div>
    </aside>
  );
};
