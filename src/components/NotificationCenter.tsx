import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Send,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import {
  isSmartPushEnabled,
  registerDevicePushChannel,
  setSmartPushEnabled,
} from '../utils/pushReminders';
import {
  formatRelativeTimeFr,
  getHonestPushStatus,
  sendHonestTestNotification,
  type NotificationCategory,
} from '../utils/notificationInbox';
import { useI18n } from '../contexts/I18nContext';

export interface AcademicNotificationItem {
  id: string;
  level: 'information' | 'rappel' | 'important' | 'urgent';
  category?: NotificationCategory;
  title: string;
  summary: string;
  createdAtIso?: string;
  read?: boolean;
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
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: (ids: string[]) => void;
  onDismiss?: (id: string) => void;
  onRefreshInbox?: () => void;
}

type FilterId = 'all' | 'unread' | 'progression' | 'rappel' | 'systeme';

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
    label: 'Info',
    textClass: 'text-[#475569] dark:text-[#94A3B8]',
    bgClass: 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]',
    Icon: Info,
  },
};

const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  progression: 'Progression',
  rappel: 'Rappel',
  competition: 'Défi',
  systeme: 'Système',
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  uid = null,
  onRequestIdToken,
  isMinorProtected = false,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onRefreshInbox,
}) => {
  const { t, language } = useI18n();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterId>('all');
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => !isMinorProtected && isSmartPushEnabled());
  const [pushNotice, setPushNotice] = useState<string>('');
  const [registeringPush, setRegisteringPush] = useState<boolean>(false);
  const [sendingTest, setSendingTest] = useState<boolean>(false);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const pushStatus = useMemo(
    () => getHonestPushStatus({ isMinorProtected, pushPrefEnabled: pushEnabled }),
    [isMinorProtected, pushEnabled, pushNotice, isOpen]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (filter === 'all') return notifications;
    if (filter === 'unread') return notifications.filter((n) => !n.read);
    if (filter === 'progression') {
      return notifications.filter((n) => n.category === 'progression' || n.category === 'competition');
    }
    if (filter === 'rappel') {
      return notifications.filter((n) => n.category === 'rappel' || (!n.category && n.level === 'rappel'));
    }
    return notifications.filter((n) => n.category === 'systeme' || (!n.category && n.level === 'information'));
  }, [notifications, filter]);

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

    if (pushEnabled && pushStatus.state === 'granted_local') {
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
      if (outcome.reason === 'denied') {
        setPushNotice('Autorisation refusée par le navigateur : les alertes restent disponibles ici dans la cloche.');
      } else if (outcome.tokenRegistered) {
        setPushNotice('Appareil enregistré : alertes actives (cloche + push serveur).');
      } else {
        setPushNotice('Alertes locales enregistrées. En mode aperçu web ou sans FCM serveur, elles s’affichent surtout ici dans la cloche.');
      }
    } finally {
      setRegisteringPush(false);
    }
  };

  const handleSendTest = async () => {
    setSendingTest(true);
    try {
      const result = await sendHonestTestNotification(uid);
      setPushNotice(result.message);
      onRefreshInbox?.();
    } finally {
      setSendingTest(false);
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
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
                {t.notificationsTitle}
              </h2>
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {unreadCount === 0
                  ? 'Tout est lu'
                  : `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {unreadCount > 0 && onMarkAllRead && (
              <button
                type="button"
                onClick={() => onMarkAllRead(notifications.map((n) => n.id))}
                className="px-2.5 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F4C81] dark:text-[#38BDF8] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                title="Tout marquer comme lu"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tout lire</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center cursor-pointer transition-colors"
              aria-label={t.a11yClose}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {/* Honest Delivery Status Card */}
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  {pushStatus.state === 'granted_local' ? (
                    <BellRing className="w-3.5 h-3.5 text-[#047857] dark:text-emerald-400 shrink-0" />
                  ) : pushStatus.state === 'blocked' || pushStatus.state === 'minor_protected' ? (
                    <BellOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  ) : (
                    <Bell className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                  )}
                  <span>{pushStatus.label}</span>
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-snug">
                  {pushNotice || pushStatus.description}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isMinorProtected || registeringPush}
                onClick={handleToggleSmartPush}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                  pushStatus.state === 'granted_local'
                    ? 'bg-[#047857] text-white'
                    : 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                }`}
              >
                {registeringPush
                  ? 'Vérification…'
                  : pushStatus.state === 'granted_local'
                  ? 'Désactiver'
                  : pushStatus.state === 'needs_permission'
                  ? 'Autoriser'
                  : 'Activer'}
              </button>

              <button
                type="button"
                disabled={sendingTest}
                onClick={() => void handleSendTest()}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{sendingTest ? 'Envoi…' : 'Tester une alerte'}</span>
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Toutes (${notifications.length})` },
                { id: 'unread', label: `Non lues (${unreadCount})` },
                { id: 'progression', label: 'Progression' },
                { id: 'rappel', label: 'Rappels' },
                { id: 'systeme', label: 'Système' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  filter === tab.id
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-transparent'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] border-[#D9E1EC] dark:border-[#243146]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Notification List */}
          {filteredNotifications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <ShieldCheck className="w-9 h-9 text-[#047857] dark:text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {filter === 'unread' ? 'Aucune notification non lue' : t.notifAllClearTitle}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {filter === 'unread'
                  ? 'Vous êtes à jour sur toutes vos alertes.'
                  : t.notifAllClearDesc}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const meta = LEVEL_META[notif.level];
              const Icon = notif.category === 'competition' ? Trophy : meta.Icon;
              const hasDetails = Boolean(notif.details && notif.details.length > 0);
              const isExpanded = expandedId === notif.id;
              const catLabel = notif.category ? CATEGORY_LABEL[notif.category] : meta.label;

              return (
                <div
                  key={notif.id}
                  onClick={() => {
                    if (!notif.read && onMarkRead) onMarkRead(notif.id);
                  }}
                  className={`rounded-xl border p-3.5 space-y-2 transition-opacity ${meta.bgClass} ${
                    notif.read ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!notif.read && (
                          <span
                            className="w-2 h-2 rounded-full bg-[#0F4C81] dark:bg-[#38BDF8] shrink-0"
                            aria-label="Non lue"
                          />
                        )}
                        <span className={`text-[10px] font-bold uppercase tracking-wide flex items-center gap-1 ${meta.textClass}`}>
                          <Icon className="w-3 h-3 shrink-0" />
                          <span>{catLabel}</span>
                        </span>
                        <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                          · {formatRelativeTimeFr(notif.createdAtIso)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                        {notif.title}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {notif.summary}
                      </p>
                    </div>

                    {onDismiss && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDismiss(notif.id);
                        }}
                        className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-white hover:bg-white/60 dark:hover:bg-[#111927]/60 cursor-pointer shrink-0"
                        aria-label="Masquer cette notification"
                        title="Masquer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {notif.onAction && notif.actionLabel && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onMarkRead) onMarkRead(notif.id);
                          notif.onAction?.();
                          onClose();
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer transition-colors"
                      >
                        {notif.actionLabel}
                      </button>
                    )}

                    {hasDetails && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : notif.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center gap-1 cursor-pointer hover:bg-[#EFF3F8] dark:hover:bg-[#182235]"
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

                    {!notif.read && onMarkRead && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMarkRead(notif.id);
                        }}
                        className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] cursor-pointer ml-auto"
                      >
                        Marquer lu
                      </button>
                    )}
                  </div>

                  {hasDetails && isExpanded && (
                    <div className="pt-2 border-t border-[#D9E1EC]/70 dark:border-[#243146] space-y-1.5 max-h-56 overflow-y-auto">
                      {notif.details!.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onMarkRead) onMarkRead(notif.id);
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
