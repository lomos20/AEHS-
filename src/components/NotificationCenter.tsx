import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellRing,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  isSmartPushEnabled,
  registerDevicePushChannel,
  setSmartPushEnabled,
} from '../utils/pushReminders';
import { useI18n } from '../contexts/I18nContext';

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
  uid?: string | null;
  onRequestIdToken?: () => Promise<string | null>;
  isMinorProtected?: boolean;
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
    textClass: 'text-[#0F4C81] dark:text-[#38BDF8]',
    bgClass: 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#BFD9F2] dark:border-[#264366]',
    Icon: Clock,
  },
  information: {
    label: 'Information',
    textClass: 'text-[#475569] dark:text-[#94A3B8]',
    bgClass: 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]',
    Icon: Info,
  },
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  uid = null,
  onRequestIdToken,
  isMinorProtected = false,
}) => {
  const { t, language } = useI18n();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => !isMinorProtected && isSmartPushEnabled());
  const [pushNotice, setPushNotice] = useState<string>('');
  const [registeringPush, setRegisteringPush] = useState<boolean>(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const node = panelRef.current;
    node?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && node) {
        const focusable = node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  const handleToggleSmartPush = async () => {
    if (isMinorProtected) {
      setSmartPushEnabled(false);
      setPushEnabled(false);
      setPushNotice(t.notifPushMinorBlocked);
      return;
    }

    if (pushEnabled) {
      await registerDevicePushChannel({
        uid,
        getIdToken: onRequestIdToken,
        isMinorProtected: false,
        optIn: false,
        language,
      });
      setPushEnabled(false);
      setPushNotice(t.notifPushTurnedOff);
      return;
    }

    setRegisteringPush(true);
    try {
      const outcome = await registerDevicePushChannel({
        uid,
        getIdToken: onRequestIdToken,
        isMinorProtected: false,
        optIn: true,
        language,
      });
      setSmartPushEnabled(true);
      setPushEnabled(true);
      setPushNotice(outcome.tokenRegistered ? t.notifPushEnabledOk : t.notifPushInAppOnly);
    } finally {
      setRegisteringPush(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t.notificationsTitle}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="w-full max-w-md bg-white dark:bg-[#111927] border-l border-[#D9E1EC] dark:border-[#243146] h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex items-center justify-center">
              <Bell className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            </span>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.notificationsTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center cursor-pointer transition-colors"
            aria-label={t.a11yClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>{t.notifPushTitle}</span>
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                {isMinorProtected
                  ? t.notifPushMinorBlocked
                  : pushNotice || (pushEnabled ? t.notifPushActiveDesc : t.notifPushIdleDesc)}
              </p>
            </div>
            <button
              type="button"
              disabled={isMinorProtected || registeringPush}
              onClick={handleToggleSmartPush}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                pushEnabled
                  ? 'bg-[#047857] text-white'
                  : 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
              }`}
            >
              {pushEnabled ? t.notifPushActiveBtn : t.notifPushActivate}
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <ShieldCheck className="w-9 h-9 text-[#047857] dark:text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {t.notifAllClearTitle}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {t.notifAllClearDesc}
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
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                        {notif.title}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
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
                        className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        {notif.actionLabel}
                      </button>
                    )}

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : notif.id)}
                        className="px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center gap-1 cursor-pointer hover:bg-[#EFF3F8] dark:hover:bg-[#182235]"
                      >
                        <span>
                          {isExpanded
                            ? t.notifHideDetails
                            : `${t.notifViewDetails} (${notif.details!.length})`}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {hasDetails && isExpanded && (
                    <div className="pt-2 border-t border-[#D9E1EC]/70 dark:border-[#243146] space-y-1.5 max-h-56 overflow-y-auto">
                      {notif.details!.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            d.onSelect();
                            onClose();
                          }}
                          className="w-full p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-left hover:border-[#0F4C81] dark:hover:border-[#38BDF8] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {d.label}
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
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
