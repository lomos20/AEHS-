import React, { useEffect, useState } from 'react';

interface LoadingSkeletonProps {
  label?: string;
  compact?: boolean;
  onDismiss?: () => void;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  label = 'Chargement du module...',
  compact = false,
  onDismiss,
}) => {
  const [tookTooLong, setTookTooLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTookTooLong(true);
    }, 4500);
    return () => clearTimeout(timer);
  }, []);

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

        {tookTooLong && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-center space-y-2 animate-fade-in">
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Le chargement prend plus de temps que prévu (connexion lente ou mise à jour).
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Actualiser la page
              </button>
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-xs font-semibold text-white dark:text-[#0B111B] cursor-pointer"
                >
                  Continuer
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
