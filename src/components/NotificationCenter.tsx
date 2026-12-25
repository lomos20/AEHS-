import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';

export interface AcademicNotificationItem {
  id: string;
  level: 'information' | 'rappel' | 'important' | 'urgent';
  title: string;
  summary: string;
  actionLabel?: string;
  onAction?: () => void;
  details?: Array<{
    id: string;
    label: string;
    sublabel: string;
    onSelect: () => void;
  }>;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AcademicNotificationItem[];
}

const LEVEL_META: Record<
  AcademicNotificationItem['level'],
  {
    label: string;
    textClass: string;
    bgClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  urgent: {
    label: 'Urgent',
    textClass: 'text-rose-700 dark:text-rose-300',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800',
    Icon: AlertCircle,
  },
  important: {
    label: 'Important',
    textClass: 'text-amber-800 dark:text-amber-300',
    bgClass: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
    Icon: AlertTriangle,
  },
  rappel: {
    label: 'Rappel',
    textClass: 'text-[#1877F2] dark:text-[#4599FF]',
    bgClass: 'bg-[#E7F3FF] dark:bg-[#263951] border-[#BFD9FA] dark:border-[#3E5775]',
    Icon: Clock,
  },
  information: {
    label: 'Information',
    textClass: 'text-[#65676B] dark:text-[#B0B3B8]',
    bgClass: 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042]',
    Icon: Info,
  },
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications académiques"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-[#242526] border-l border-[#CED0D4] dark:border-[#3E4042] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#263951] flex items-center justify-center">
              <Bell className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
            </span>
            <h2 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
              Notifications
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Fermer les notifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ShieldCheck className="w-9 h-9 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                Tout est à jour
              </div>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                Aucune séance en attente ni alerte académique prioritaire.
              </p>
            </div>
          ) : (
            notifications.map((notif) => {
              const meta = LEVEL_META[notif.level];
              const Icon = meta.Icon;
              const hasDetails = Boolean(notif.details && notif.details.length > 0);
              const isExpanded = expandedId === notif.id;

              return (
                <div
                  key={notif.id}
                  className={`rounded-xl border p-4 space-y-2.5 ${meta.bgClass}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className={`text-[11px] font-bold flex items-center gap-1.5 ${meta.textClass}`}>
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{meta.label}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB] leading-snug">
                        {notif.title}
                      </h3>
                      <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                        {notif.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {notif.onAction && notif.actionLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          notif.onAction?.();
                          onClose();
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        {notif.actionLabel}
                      </button>
                    )}

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : notif.id)}
                        className="px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold flex items-center gap-1 cursor-pointer hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C]"
                      >
                        <span>{isExpanded ? 'Masquer les détails' : `Voir les séances (${notif.details!.length})`}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {hasDetails && isExpanded && (
                    <div className="pt-2 border-t border-[#CED0D4]/70 dark:border-[#3E4042] space-y-1.5 max-h-56 overflow-y-auto">
                      {notif.details!.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            d.onSelect();
                            onClose();
                          }}
                          className="w-full p-2.5 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-left hover:border-[#1877F2] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                            {d.label}
                          </div>
                          <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] truncate">
                            {d.sublabel}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
