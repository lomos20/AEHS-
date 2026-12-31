import { VirtualLifeState } from '../types/virtualLife';
import { AcademicStage } from '../data/curriculumData';

const PUSH_PREF_KEY = 'aehs_smart_push_enabled_v1';
const PUSH_LAST_SENT_DAY_KEY = 'aehs_smart_push_last_day_v1';
const PUSH_TOKEN_CACHE_KEY = 'aehs_fcm_device_token_v1';

export interface SmartStudyReminder {
  id: string;
  level: 'rappel' | 'important';
  daysInactive: number;
  suggestedTopic: string;
  title: string;
  body: string;
  summary: string;
  actionLabel: string;
}

export interface PushRegistrationOutcome {
  ok: boolean;
  platform: 'web' | 'android';
  tokenRegistered: boolean;
  reason?: string;
}

function parseIsoDayUtc(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateKey || '').trim());
  if (!m) return NaN;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

export function isSmartPushEnabled(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PUSH_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSmartPushEnabled(enabled: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PUSH_PREF_KEY, enabled ? 'true' : 'false');
    }
  } catch {}
}

export async function requestBrowserNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (window.Notification.permission === 'granted') return 'granted';
  if (window.Notification.permission === 'denied') return 'denied';
  try {
    const res = await window.Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

function makePushTokenDocId(uid: string, token: string): string {
  let hash = 5381;
  for (let i = 0; i < token.length; i += 1) {
    hash = ((hash << 5) + hash) ^ token.charCodeAt(i);
  }
  const cleanUid = uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return `${cleanUid}_${Math.abs(hash >>> 0).toString(36)}`;
}

async function persistPushTokenServerAndFirestore(params: {
  idToken: string;
  uid: string;
  token: string;
  platform: 'web' | 'android';
  optIn: boolean;
  isMinorProtected: boolean;
  language: 'fr' | 'en' | 'ln' | 'sw';
}): Promise<boolean> {
  if (params.isMinorProtected) return false;
  try {
    localStorage.setItem(PUSH_TOKEN_CACHE_KEY, params.token);
  } catch {}

  let serverOk = false;
  try {
    const resp = await fetch('/api/push/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        token: params.token,
        platform: params.platform,
        optIn: params.optIn,
        isMinorProtected: params.isMinorProtected,
        language: params.language,
      }),
    });
    serverOk = resp.ok;
  } catch {
    serverOk = false;
  }

  try {
    const { doc, setDoc, serverTimestamp } = await import('firebase/firestore');
    const { db } = await import('../firebase');
    const docId = makePushTokenDocId(params.uid, params.token);
    await setDoc(doc(db, 'pushTokens', docId), {
      uid: params.uid,
      token: params.token.slice(0, 400),
      platform: params.platform,
      optIn: params.optIn,
      isMinorProtected: false,
      language: params.language,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Firestore write best-effort (owner-write strict rules)
  }

  return serverOk;
}

export async function registerDevicePushChannel(params: {
  uid?: string | null;
  getIdToken?: () => Promise<string | null>;
  isMinorProtected: boolean;
  optIn: boolean;
  language?: 'fr' | 'en' | 'ln' | 'sw';
}): Promise<PushRegistrationOutcome> {
  const language = params.language || 'fr';
  if (params.isMinorProtected) {
    setSmartPushEnabled(false);
    return { ok: false, platform: 'web', tokenRegistered: false, reason: 'minor_protected' };
  }
  if (!params.optIn) {
    setSmartPushEnabled(false);
    return { ok: true, platform: 'web', tokenRegistered: false, reason: 'opted_out' };
  }

  try {
    const { Capacitor } = await import('@capacitor/core');
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      let perm = await PushNotifications.checkPermissions();
      if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
        perm = await PushNotifications.requestPermissions();
      }
      if (perm.receive !== 'granted') {
        return { ok: false, platform: 'android', tokenRegistered: false, reason: 'permission_denied' };
      }

      return await new Promise<PushRegistrationOutcome>((resolve) => {
        let settled = false;
        const finish = (outcome: PushRegistrationOutcome) => {
          if (settled) return;
          settled = true;
          resolve(outcome);
        };

        void PushNotifications.addListener('registration', async ({ value }) => {
          const idToken = params.getIdToken ? await params.getIdToken().catch(() => null) : null;
          if (params.uid && idToken && value) {
            const ok = await persistPushTokenServerAndFirestore({
              idToken,
              uid: params.uid,
              token: value,
              platform: 'android',
              optIn: true,
              isMinorProtected: false,
              language,
            });
            finish({ ok, platform: 'android', tokenRegistered: Boolean(value) });
            return;
          }
          finish({ ok: true, platform: 'android', tokenRegistered: Boolean(value), reason: 'local_only' });
        });

        void PushNotifications.addListener('registrationError', () => {
          finish({ ok: false, platform: 'android', tokenRegistered: false, reason: 'fcm_android_error' });
        });

        void PushNotifications.register();
        setTimeout(() => {
          finish({ ok: false, platform: 'android', tokenRegistered: false, reason: 'registration_timeout' });
        }, 7000);
      });
    }
  } catch {
    // Non-native environment: continue with Web Push / FCM PWA flow
  }

  const browserPerm = await requestBrowserNotificationPermission();
  if (browserPerm !== 'granted') {
    return { ok: false, platform: 'web', tokenRegistered: false, reason: browserPerm };
  }

  const vapidKey = (import.meta.env?.VITE_FIREBASE_VAPID_KEY as string | undefined)?.trim();
  if (!vapidKey || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return { ok: true, platform: 'web', tokenRegistered: false, reason: 'local_notification_only' };
  }

  try {
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) {
      return { ok: true, platform: 'web', tokenRegistered: false, reason: 'fcm_unsupported' };
    }
    const { getApp } = await import('firebase/app');
    const registration = await navigator.serviceWorker.ready;
    const messaging = getMessaging(getApp());
    const fcmToken = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    const idToken = params.getIdToken ? await params.getIdToken().catch(() => null) : null;
    if (fcmToken && params.uid && idToken) {
      const ok = await persistPushTokenServerAndFirestore({
        idToken,
        uid: params.uid,
        token: fcmToken,
        platform: 'web',
        optIn: true,
        isMinorProtected: false,
        language,
      });
      return { ok, platform: 'web', tokenRegistered: true };
    }
    return { ok: true, platform: 'web', tokenRegistered: Boolean(fcmToken), reason: 'no_auth_token' };
  } catch {
    return { ok: true, platform: 'web', tokenRegistered: false, reason: 'fcm_web_fallback' };
  }
}

export async function syncSmartPushReminderToServer(params: {
  reminder: SmartStudyReminder;
  idToken?: string | null;
  isMinorProtected: boolean;
  todayIso?: string;
}): Promise<boolean> {
  if (params.isMinorProtected || !isSmartPushEnabled() || !params.idToken) return false;
  const todayIso = params.todayIso || new Date().toISOString().slice(0, 10);
  try {
    const lastDay = localStorage.getItem(PUSH_LAST_SENT_DAY_KEY);
    if (lastDay === todayIso) return false;
    const resp = await fetch('/api/push/dispatch-reminder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        isMinorProtected: false,
        title: params.reminder.title,
        body: params.reminder.body,
      }),
    });
    if (resp.ok) {
      localStorage.setItem(PUSH_LAST_SENT_DAY_KEY, todayIso);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildSmartStudyReminder(
  life: VirtualLifeState,
  currentStage: AcademicStage,
  dueMemoryCount: number,
  todayIso: string = new Date().toISOString().slice(0, 10)
): SmartStudyReminder | null {
  const activeDates = (life.activeDateKeys || []).slice().sort();
  const lastActiveKey = activeDates[activeDates.length - 1] || life.lastRealDateKey || todayIso;
  const todayNum = parseIsoDayUtc(todayIso);
  const lastNum = parseIsoDayUtc(lastActiveKey);
  const daysInactive =
    Number.isFinite(todayNum) && Number.isFinite(lastNum) ? Math.max(0, todayNum - lastNum) : 0;

  const dueReview = (life.memoryReviews || []).find((m) => m.nextReviewDay <= life.virtualDay);
  const pendingCourse = currentStage.courses.find(
    (c) => !life.completedCourseIds.includes(c.id)
  );
  const suggestedTopic =
    dueReview?.courseName || pendingCourse?.name || currentStage.title;

  if (daysInactive >= 2) {
    const body = `Tu n’as pas pratiqué depuis ${daysInactive} jours. Veux-tu revoir « ${suggestedTopic} » (5 min) ?`;
    return {
      id: `rem_gap_${todayIso}`,
      level: 'important',
      daysInactive,
      suggestedTopic,
      title: `Reprise en douceur · ${daysInactive} jours sans pratique`,
      body,
      summary: body,
      actionLabel: 'Reprendre maintenant',
    };
  }

  if (dueMemoryCount > 0) {
    const isEvening = new Date().getHours() >= 18;
    const title = isEvening
      ? `Rappel du soir · ${dueMemoryCount} révision${dueMemoryCount > 1 ? 's' : ''} espacée${dueMemoryCount > 1 ? 's' : ''} en attente`
      : `${dueMemoryCount} notion${dueMemoryCount > 1 ? 's' : ''} prête${dueMemoryCount > 1 ? 's' : ''} pour révision SM-2`;
    const body = isEvening
      ? `Clôturez votre journée en ancrant « ${suggestedTopic} » avant minuit pour consolider votre mémoire à long terme.`
      : `Ancrez « ${suggestedTopic} » maintenant en 10 minutes pour préserver votre série et votre bonus XP.`;
    return {
      id: `rem_mem_${todayIso}`,
      level: 'rappel',
      daysInactive,
      suggestedTopic,
      title,
      body,
      summary: body,
      actionLabel: 'Réviser maintenant',
    };
  }

  // Même sans retard, proposer une révision consolidée en fin de journée (à partir de 18h)
  const currentHour = new Date().getHours();
  if (currentHour >= 18) {
    const eveningTopic = pendingCourse?.name || currentStage.title;
    const body = `Bilan du soir : consolidez 10 minutes de révision espacée sur « ${eveningTopic} » pour sécuriser vos acquis du jour.`;
    return {
      id: `rem_eve_${todayIso}`,
      level: 'rappel',
      daysInactive: 0,
      suggestedTopic: eveningTopic,
      title: 'Point d’ancrage vespéral · Révision espacée',
      body,
      summary: body,
      actionLabel: 'Lancer la révision du soir',
    };
  }

  return null;
}

export function dispatchBrowserReminderOncePerDay(
  reminder: SmartStudyReminder,
  todayIso: string = new Date().toISOString().slice(0, 10)
): boolean {
  if (!isSmartPushEnabled()) return false;
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (window.Notification.permission !== 'granted') return false;
  try {
    const lastDay = localStorage.getItem(PUSH_LAST_SENT_DAY_KEY);
    if (lastDay === todayIso) return false;
    new window.Notification(reminder.title, {
      body: reminder.body,
      tag: 'aehs-study-reminder',
    });
    localStorage.setItem(PUSH_LAST_SENT_DAY_KEY, todayIso);
    return true;
  } catch {
    return false;
  }
}
