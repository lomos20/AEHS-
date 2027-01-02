import React from 'react';
import {
  Cloud,
  Coins,
  Compass,
  Info,
  LogOut,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';
import { useI18n } from '../contexts/I18nContext';
import { PWAInstallMenuItem } from './PWAInstallBanner';

interface ProfileMenuProps {
  life: VirtualLifeState;
  currentStageTitle: string;
  isCloudSynced: boolean;
  theme: ThemePreference;
  onClose: () => void;
  onOpenProfile: () => void;
  onOpenAccessibility: () => void;
  onOpenGuidedTour?: () => void;
  onOpenTutorView?: () => void;
  onOpenAboutFeedback?: (tab?: 'about' | 'changelog' | 'feedback') => void;
  onToggleTheme: () => void;
  onLinkGoogle: () => void;
  onSignOut: () => void;
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  life,
  currentStageTitle,
  isCloudSynced,
  theme,
  onClose,
  onOpenProfile,
  onOpenAccessibility,
  onOpenGuidedTour,
  onOpenTutorView,
  onOpenAboutFeedback,
  onToggleTheme,
  onLinkGoogle,
  onSignOut,
}) => {
  const { t } = useI18n();
  return (
    <div
      role="menu"
      aria-label={t.openProfileMenu}
      className="absolute right-0 top-12 w-72 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-xl p-2 z-50 space-y-1"
    >
      <div className="px-3 py-2.5 border-b border-[#D9E1EC] dark:border-[#243146] space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate font-display">
            {life.learnerName}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5" />
            {life.aehsCoins ?? 0} AC
          </span>
        </div>
        <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
          {currentStageTitle} · {life.age} ans
        </div>
        {life.isMinorProtected && (
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 pt-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t.minorProtectedBadge}</span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenProfile}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
        </span>
        <span>{t.profileMenuAccount}</span>
      </button>

      <button
        type="button"
        onClick={onOpenAccessibility}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] flex items-center justify-center shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-[#0F172A] dark:text-[#F1F5F9]" />
        </span>
        <span>{t.profileMenuA11y}</span>
      </button>

      {onOpenTutorView && (
        <button
          type="button"
          onClick={() => {
            onOpenTutorView();
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          </span>
          <span>{t.profileMenuTutor}</span>
        </button>
      )}

      {onOpenGuidedTour && (
        <button
          type="button"
          onClick={() => {
            onOpenGuidedTour();
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          </span>
          <span>{t.profileMenuTour}</span>
        </button>
      )}

      {onOpenAboutFeedback && (
        <button
          type="button"
          onClick={() => {
            onOpenAboutFeedback('feedback');
            onClose();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] flex items-center justify-center shrink-0">
            <Info className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          </span>
          <span>{t.profileMenuAbout}</span>
        </button>
      )}

      <PWAInstallMenuItem onAfterClick={onClose} />

      <button
        type="button"
        onClick={() => {
          onToggleTheme();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] flex items-center justify-center shrink-0">
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[#0F172A]" />
          )}
        </span>
        <span>{theme === 'dark' ? t.lightModeLabel : t.darkModeLabel}</span>
      </button>

      {!isCloudSynced ? (
        <button
          type="button"
          onClick={onLinkGoogle}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-amber-500" />
          </span>
          <span>{t.linkGoogleLabel}</span>
        </button>
      ) : (
        <div className="px-3 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <Cloud className="w-3.5 h-3.5" />
          <span>{t.cloudSyncedLabel}</span>
        </div>
      )}

      <div className="pt-1 border-t border-[#D9E1EC] dark:border-[#243146]">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" />
          </span>
          <span>{t.signOutLabel}</span>
        </button>
      </div>
    </div>
  );
};
