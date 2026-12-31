export type NotificationCategory = 'progression' | 'rappel' | 'systeme' | 'competition';

export type HonestPushState =
  | 'minor_protected'
  | 'disabled'
  | 'unsupported'
  | 'blocked'
  | 'needs_permission'
  | 'granted_local';

export interface HonestPushStatus {
  state: HonestPushState;
  label: string;
  description: string;
  canTestOs: boolean;
}

export interface PersistedNotificationState {
  readIds: string[];
  dismissedIds: string[];
  updatedAtIso: string;
}

export interface StoredInboxEvent {
  id: string;
  category: NotificationCategory;
  level: 'information' | 'rappel' | 'important' | 'urgent';
  title: string;
  summary: string;
  createdAtIso: string;
  actionLabel?: string;
}

const STATE_KEY_PREFIX = 'aehs_notif_state_v1_';
const EVENTS_KEY_PREFIX = 'aehs_notif_events_v1_';
const MAX_EVENTS = 40;
const MAX_TRACKED_IDS = 200;

function safeScope(uid?: string | null): string {
  const cleaned = String(uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return cleaned || 'guest';
}

export function loadNotificationState(uid?: string | null): PersistedNotificationState {
  try {
    const raw = localStorage.getItem(`${STATE_KEY_PREFIX}${safeScope(uid)}`);
    if (!raw) return { readIds: [], dismissedIds: [], updatedAtIso: new Date().toISOString() };
    const parsed = JSON.parse(raw) as Partial<PersistedNotificationState>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.filter((x) => typeof x === 'string').slice(-MAX_TRACKED_IDS) : [],
      dismissedIds: Array.isArray(parsed.dismissedIds) ? parsed.dismissedIds.filter((x) => typeof x === 'string').slice(-MAX_TRACKED_IDS) : [],
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return { readIds: [], dismissedIds: [], updatedAtIso: new Date().toISOString() };
  }
}

export function saveNotificationState(
  state: PersistedNotificationState,
  uid?: string | null
): void {
  try {
    const next: PersistedNotificationState = {
      readIds: Array.from(new Set(state.readIds)).slice(-MAX_TRACKED_IDS),
      dismissedIds: Array.from(new Set(state.dismissedIds)).slice(-MAX_TRACKED_IDS),
      updatedAtIso: new Date().toISOString(),
    };
    localStorage.setItem(`${STATE_KEY_PREFIX}${safeScope(uid)}`, JSON.stringify(next));
  } catch {}
}

export function loadStoredInboxEvents(uid?: string | null): StoredInboxEvent[] {
  try {
    const raw = localStorage.getItem(`${EVENTS_KEY_PREFIX}${safeScope(uid)}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.id === 'string' && typeof e.title === 'string')
      .slice(0, MAX_EVENTS);
  } catch {
    return [];
  }
}

export function appendStoredInboxEvent(
  event: Omit<StoredInboxEvent, 'createdAtIso'> & { createdAtIso?: string },
  uid?: string | null
): StoredInboxEvent[] {
  const existing = loadStoredInboxEvents(uid).filter((item) => item.id !== event.id);
  const next: StoredInboxEvent[] = [
    {
      ...event,
      createdAtIso: event.createdAtIso || new Date().toISOString(),
    },
    ...existing,
  ].slice(0, MAX_EVENTS);
  try {
    localStorage.setItem(`${EVENTS_KEY_PREFIX}${safeScope(uid)}`, JSON.stringify(next));
  } catch {}
  return next;
}

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function getHonestPushStatus(params: {
  isMinorProtected: boolean;
  pushPrefEnabled: boolean;
}): HonestPushStatus {
  if (params.isMinorProtected) {
    return {
      state: 'minor_protected',
      label: 'Mode protégé',
      description: 'Les notifications externes sont désactivées pour les comptes mineurs. Vos alertes restent visibles ici dans la cloche.',
      canTestOs: false,
    };
  }
  if (!params.pushPrefEnabled) {
    return {
      state: 'disabled',
      label: 'Alertes appareil désactivées',
      description: 'Activez les rappels pour autoriser les notifications locales quand l’application est ouverte.',
      canTestOs: false,
    };
  }
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return {
      state: 'unsupported',
      label: 'Cloche interne uniquement',
      description: 'Votre navigateur ne prend pas en charge les notifications système. Vous recevez toutes vos alertes ici.',
      canTestOs: false,
    };
  }
  const perm = window.Notification.permission;
  if (perm === 'denied') {
    return {
      state: 'blocked',
      label: 'Bloquées par le navigateur',
      description: 'Les pop-ups système sont bloqués sur cet appareil (ou dans cet aperçu). Vos alertes restent disponibles ici dans la cloche.',
      canTestOs: false,
    };
  }
  if (perm === 'default') {
    return {
      state: 'needs_permission',
      label: 'Autorisation requise',
      description: 'Cliquez sur « Autoriser » pour demander la permission système au navigateur. Sans cela, les notifications restent uniquement dans la cloche.',
      canTestOs: false,
    };
  }
  if (isRunningInIframe()) {
    return {
      state: 'granted_local',
      label: 'Cloche interne + navigateur local',
      description: 'Dans l’aperçu intégré, les alertes arrière-plan ne sont pas garanties. Elles s’affichent en priorité ici ; l’envoi serveur (app fermée) requiert l’installation FCM.',
      canTestOs: true,
    };
  }
  return {
    state: 'granted_local',
    label: 'Navigateur autorisé (local)',
    description: 'Les alertes locales s’affichent lorsque l’onglet est actif. Les notifications en arrière-plan (app fermée) nécessitent la configuration FCM côté serveur.',
    canTestOs: true,
  };
}

export async function sendHonestTestNotification(uid?: string | null): Promise<{
  osDisplayed: boolean;
  message: string;
  event: StoredInboxEvent;
}> {
  const nowIso = new Date().toISOString();
  const event: StoredInboxEvent = {
    id: `notif_test_${Date.now()}`,
    category: 'systeme',
    level: 'information',
    title: 'Test de notification réussi',
    summary: 'Votre centre de notifications interne AEHS fonctionne correctement et conserve vos alertes.',
    createdAtIso: nowIso,
  };
  appendStoredInboxEvent(event, uid);

  let osDisplayed = false;
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'granted'
  ) {
    try {
      new window.Notification('AEHS · Test de notification', {
        body: 'Les alertes navigateur locales sont actives sur cet appareil.',
        tag: 'aehs-test-notif',
      });
      osDisplayed = true;
    } catch {
      osDisplayed = false;
    }
  }

  return {
    osDisplayed,
    event,
    message: osDisplayed
      ? 'Notification ajoutée ici et envoyée au navigateur.'
      : 'Notification ajoutée dans la cloche. Le navigateur/aperçu n’a pas affiché de pop-up système (permission ou mode intégré).',
  };
}

export function formatRelativeTimeFr(isoString?: string): string {
  if (!isoString) return 'À jour';
  const ts = Date.parse(isoString);
  if (!Number.isFinite(ts)) return 'À jour';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'À l’instant';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Il y a ${diffHr} h`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays} j`;
  return new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
