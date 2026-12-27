import { VirtualLifeState } from '../types/virtualLife';
import { AcademicStage } from '../data/curriculumData';

const PUSH_PREF_KEY = 'aehs_smart_push_enabled_v1';
const PUSH_LAST_SENT_DAY_KEY = 'aehs_smart_push_last_day_v1';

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
    const body = `Ancrez « ${suggestedTopic} » maintenant en 10 minutes pour préserver votre série et votre bonus XP.`;
    return {
      id: `rem_mem_${todayIso}`,
      level: 'rappel',
      daysInactive,
      suggestedTopic,
      title: `${dueMemoryCount} notion${dueMemoryCount > 1 ? 's' : ''} prête${dueMemoryCount > 1 ? 's' : ''} pour révision SM-2`,
      body,
      summary: body,
      actionLabel: 'Réviser maintenant',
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
