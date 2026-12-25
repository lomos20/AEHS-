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
  cyan: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
  amber: 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400',
  indigo: 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]',
  slate: 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]',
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
      className={`group w-full text-left rounded-xl border transition-colors flex items-center justify-between gap-3 min-h-[62px] ${
        compact ? 'p-3.5' : 'p-4'
      } ${
        locked
          ? 'bg-[#EFF3F8] dark:bg-[#182235]/60 border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
          : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] cursor-pointer shadow-xs'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
            locked
              ? 'bg-[#D9E1EC] dark:bg-[#243146] text-[#475569] dark:text-[#94A3B8]'
              : TONE_CLASSES[tone]
          }`}
        >
          {locked ? <Lock className="w-4.5 h-4.5" /> : <ServiceIcon name={iconName} className="w-5 h-5" />}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug truncate">
            {title}
          </div>
          {locked && lockLabel ? (
            <div className="text-xs font-semibold text-[#B45309] dark:text-amber-400 leading-snug line-clamp-2 mt-0.5">
              Débloqué au {lockLabel}
            </div>
          ) : (
            <div className="text-xs text-[#475569] dark:text-[#94A3B8] leading-snug line-clamp-2 mt-0.5">
              {subtitle}
            </div>
          )}
        </div>
      </div>
      {locked ? (
        <Lock className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] shrink-0" />
      ) : (
        <ChevronRight className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] group-hover:text-[#0F4C81] dark:group-hover:text-[#38BDF8] shrink-0 transition-colors" />
      )}
    </button>
  );
};
