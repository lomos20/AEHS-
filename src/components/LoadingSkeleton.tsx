import React, { useEffect, useState } from 'react';

interface LoadingSkeletonProps {
  label?: string;
  compact?: boolean;
  onDismiss?: () => void;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  label = 'Ouverture...',
  compact = false,
  onDismiss,
}) => {
  const [tookTooLong, setTookTooLong] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setTookTooLong(true);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="w-full py-6 px-4 flex flex-col items-center justify-center gap-2.5 text-center"
      >
        <div
          aria-hidden="true"
          className="w-5 h-5 rounded-full border-2 border-[#0F4C81]/20 dark:border-[#38BDF8]/25 border-t-[#0F4C81] dark:border-t-[#38BDF8] animate-spin"
        />
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </span>
        {tookTooLong && (
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Actualiser
            </button>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="px-3 py-1.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-xs font-semibold text-white dark:text-[#0B111B] cursor-pointer"
              >
                Fermer
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F7F8FA]/95 dark:bg-[#0B111B]/95 p-6 text-center"
    >
      <div className="w-full max-w-xs flex flex-col items-center gap-3">
        <div
          aria-hidden="true"
          className="w-7 h-7 rounded-full border-[2.5px] border-[#0F4C81]/20 dark:border-[#38BDF8]/25 border-t-[#0F4C81] dark:border-t-[#38BDF8] animate-spin"
        />
        <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
          {label}
        </p>

        {tookTooLong && (
          <div className="pt-3 mt-1 border-t border-slate-200 dark:border-slate-800 w-full space-y-2.5">
            <p className="text-[11px] text-amber-700 dark:text-amber-400">
              Connexion lente détectée.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3.5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Actualiser
              </button>
              {onDismiss && (
                <button
                  type="button"
                  onClick={onDismiss}
                  className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-xs font-semibold text-white dark:text-[#0B111B] cursor-pointer"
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
