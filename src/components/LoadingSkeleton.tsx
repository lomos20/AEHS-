import React from 'react';

interface LoadingSkeletonProps {
  label?: string;
  compact?: boolean;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  label = 'Chargement du module...',
  compact = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={
        compact
          ? 'w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4'
      }
    >
      <div
        className={
          compact
            ? 'space-y-3'
            : 'w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4'
        }
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 motion-safe:animate-pulse shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded-md bg-slate-200 dark:bg-slate-800 motion-safe:animate-pulse" />
            <div className="h-3 w-1/2 rounded-md bg-slate-100 dark:bg-slate-800/70 motion-safe:animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-full rounded-md bg-slate-100 dark:bg-slate-800/80 motion-safe:animate-pulse" />
          <div className="h-3 w-5/6 rounded-md bg-slate-100 dark:bg-slate-800/80 motion-safe:animate-pulse" />
          {!compact && (
            <div className="h-24 w-full rounded-xl bg-slate-100 dark:bg-slate-800/60 motion-safe:animate-pulse mt-2" />
          )}
        </div>
        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 text-center">
          {label}
        </p>
      </div>
    </div>
  );
};
