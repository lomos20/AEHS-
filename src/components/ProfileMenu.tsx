import React from 'react';
import {
  Cloud,
  Coins,
  LogOut,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { ThemePreference, VirtualLifeState } from '../types/virtualLife';

interface ProfileMenuProps {
  life: VirtualLifeState;
  currentStageTitle: string;
  isCloudSynced: boolean;
  theme: ThemePreference;
  onClose: () => void;
  onOpenProfile: () => void;
  onOpenAccessibility: () => void;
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
  onToggleTheme,
  onLinkGoogle,
  onSignOut,
}) => {
  return (
    <div
      role="menu"
      aria-label="Menu compte apprenant"
      className="absolute right-0 top-12 w-72 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] shadow-xl p-2 z-50 space-y-1"
    >
      <div className="px-3 py-2.5 border-b border-[#E4E6EB] dark:border-[#3E4042] space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] truncate">
            {life.learnerName}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
            <Coins className="w-3.5 h-3.5" />
            {life.aehsCoins ?? 120}
          </span>
        </div>
        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
          {currentStageTitle} · {life.age} ans
        </div>
        {life.isMinorProtected && (
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 pt-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Mode Enfant protégé actif</span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenProfile}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
        </span>
        <span>Mon Profil, CV & Attestations</span>
      </button>

      <button
        type="button"
        onClick={onOpenAccessibility}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-[#050505] dark:text-[#E4E6EB]" />
        </span>
        <span>Confort, Accessibilité & Hors-ligne</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onToggleTheme();
          onClose();
        }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] cursor-pointer text-left transition-colors"
      >
        <span className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-[#050505]" />
          )}
        </span>
        <span>{theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}</span>
      </button>

      {!isCloudSynced ? (
        <button
          type="button"
          onClick={onLinkGoogle}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-amber-500" />
          </span>
          <span>Lier mon compte Google (Cloud)</span>
        </button>
      ) : (
        <div className="px-3 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <Cloud className="w-3.5 h-3.5" />
          <span>Sauvegarde Cloud synchronisée</span>
        </div>
      )}

      <div className="pt-1 border-t border-[#E4E6EB] dark:border-[#3E4042]">
        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" />
          </span>
          <span>Fermer la session</span>
        </button>
      </div>
    </div>
  );
};
