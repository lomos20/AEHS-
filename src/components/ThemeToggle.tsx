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
      className="min-h-11 min-w-11 px-3 py-2 bg-[#F0F2F5] hover:bg-[#E4E6EB] dark:bg-[#3A3B3C] dark:hover:bg-[#4E4F50] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-amber-400" />
          {!compact && <span className="hidden lg:inline">Lumière</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-[#1877F2]" />
          {!compact && <span className="hidden lg:inline">Sombre</span>}
        </>
      )}
    </button>
  );
};
