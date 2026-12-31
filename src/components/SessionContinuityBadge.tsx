import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  HardDrive,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  SYNC_STATE_META,
  type SyncState,
} from '../engine/trustworthyContinuity';

interface SessionContinuityBadgeProps {
  syncState: SyncState;
  activityLabel?: string;
  revisionLabel?: string;
  compact?: boolean;
}

export const SessionContinuityBadge: React.FC<SessionContinuityBadgeProps> = ({
  syncState,
  activityLabel,
  revisionLabel,
  compact = false,
}) => {
  const meta = SYNC_STATE_META[syncState];

  const toneClass =
    syncState === 'submission_accepted' || syncState === 'server_confirmed'
      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
      : syncState === 'pending'
      ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200'
      : syncState === 'conflict' || syncState === 'failed'
      ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
      : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200';

  const Icon =
    syncState === 'submission_accepted'
      ? ShieldCheck
      : syncState === 'server_confirmed'
      ? CheckCircle2
      : syncState === 'pending'
      ? CloudUpload
      : syncState === 'conflict'
      ? AlertTriangle
      : syncState === 'failed'
      ? WifiOff
      : HardDrive;

  if (compact) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${toneClass}`}
        role="status"
        aria-live="polite"
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
    );
  }

  return (
    <div
      className={`rounded-xl border p-4 text-sm ${toneClass}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <Icon className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">{meta.label}</p>
            {activityLabel && (
              <span className="text-xs opacity-80">· {activityLabel}</span>
            )}
            {revisionLabel && (
              <span className="text-xs opacity-80 tabular-nums">({revisionLabel})</span>
            )}
          </div>
          <p className="text-xs leading-relaxed opacity-90">{meta.shortAdvice}</p>
        </div>
      </div>
    </div>
  );
};
