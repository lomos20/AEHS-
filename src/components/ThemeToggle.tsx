import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { ThemePreference } from '../types/virtualLife';

interface ThemeToggleProps {
  theme: ThemePreference;
  onToggle: () => void;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
  compact = false,
}) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Activer le mode lumière' : 'Activer le mode sombre confort des yeux'}
      title={isDark ? 'Passer en mode lumière' : 'Passer en mode sombre (confort des yeux)'}
      className="min-h-11 min-w-11 px-3 py-2 bg-[#EEF1F5] hover:bg-[#E2E6EC] dark:bg-[#182234] dark:hover:bg-[#1F2A3C] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-amber-400" />
          {!compact && <span className="hidden lg:inline">Lumière</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-[#0F4C81]" />
          {!compact && <span className="hidden lg:inline">Sombre</span>}
        </>
      )}
    </button>
  );
};
