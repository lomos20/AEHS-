import React from 'react';
import { ChevronRight, Lock } from 'lucide-react';
import { ServiceIcon } from './ServiceIcon';

interface FeatureCardProps {
  title: string;
  subtitle: string;
  iconName: string;
  tone?: 'cyan' | 'amber' | 'emerald' | 'slate' | 'indigo';
  onClick: () => void;
  compact?: boolean;
  locked?: boolean;
  lockLabel?: string;
}

const TONE_CLASSES: Record<NonNullable<FeatureCardProps['tone']>, string> = {
  cyan: 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
  indigo: 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]',
  slate: 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]',
};

export const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  subtitle,
  iconName,
  tone = 'cyan',
  onClick,
  compact = false,
  locked = false,
  lockLabel,
}) => {
  return (
    <button
      type="button"
      disabled={locked}
      aria-disabled={locked}
      onClick={() => {
        if (!locked) onClick();
      }}
      className={`group w-full text-left rounded-xl border transition-colors flex items-center justify-between gap-3 min-h-[60px] shadow-xs ${
        compact ? 'p-3.5' : 'p-4'
      } ${
        locked
          ? 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
          : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] cursor-pointer'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            locked
              ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8]'
              : TONE_CLASSES[tone]
          }`}
        >
          {locked ? <Lock className="w-4.5 h-4.5" /> : <ServiceIcon name={iconName} className="w-5 h-5" />}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] leading-snug truncate">
            {title}
          </div>
          {locked && lockLabel ? (
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 leading-snug line-clamp-2 mt-0.5">
              Débloqué au {lockLabel}
            </div>
          ) : (
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-snug line-clamp-2 mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      {locked ? (
        <Lock className="w-4 h-4 text-[#65676B] shrink-0" />
      ) : (
        <ChevronRight className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] group-hover:text-[#1877F2] shrink-0 transition-colors" />
      )}
    </button>
  );
};
