import { LifeJournalEntry, VirtualLifeState } from '../types/virtualLife';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function detectUserTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && typeof resolved === 'string' && resolved.trim().length > 0) {
      return resolved.trim().slice(0, 64);
    }
  } catch {
    // Fallback below
  }
  return 'Africa/Kinshasa';
}

export function isValidTimeZone(tz: string): boolean {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat('fr-FR', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function resolveEffectiveTimeZone(preferredTz?: string): string {
  if (preferredTz && isValidTimeZone(preferredTz)) {
    return preferredTz.trim().slice(0, 64);
  }
  const detected = detectUserTimeZone();
  return isValidTimeZone(detected) ? detected : 'UTC';
}

export function getDateKeyInTimeZone(date: Date = new Date(), timeZone?: string): string {
  const tz = resolveEffectiveTimeZone(timeZone);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local calendar parts below
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyToUtcMs(dateKey: string): number | null {
  if (!DATE_KEY_REGEX.test(dateKey)) return null;
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return Date.UTC(y, m - 1, d);
}

export function getDayDeltaBetweenKeys(prevKey: string, nextKey: string): number {
  const prevMs = parseDateKeyToUtcMs(prevKey);
  const nextMs = parseDateKeyToUtcMs(nextKey);
  if (prevMs === null || nextMs === null) return 0;
  const diffDays = Math.round((nextMs - prevMs) / 86400000);
  return Math.max(0, diffDays);
}

export interface DayRolloverResult {
  updatedLife: VirtualLifeState;
  changedFields: Record<string, unknown>;
  journalEntry?: LifeJournalEntry;
  advancedDays: number;
  currentDateKey: string;
  timeZone: string;
  hasChanges: boolean;
}

export function applyAutomaticDayRollover(
  life: VirtualLifeState,
  currentStageTitle: string,
  now: Date = new Date(),
  preferredTz?: string
): DayRolloverResult {
  const timeZone = resolveEffectiveTimeZone(preferredTz || detectUserTimeZone());
  const currentDateKey = getDateKeyInTimeZone(now, timeZone);

  const prevKey =
    typeof life.lastRealDateKey === 'string' && DATE_KEY_REGEX.test(life.lastRealDateKey)
      ? life.lastRealDateKey
      : '';

  // First-time baseline initialization (legacy profile without lastRealDateKey):
  // Anchor today without artificially skipping days.
  if (!prevKey) {
    const needsSync = life.timeZone !== timeZone || life.lastRealDateKey !== currentDateKey;
    return {
      updatedLife: needsSync
        ? {
            ...life,
            timeZone,
            lastRealDateKey: currentDateKey,
          }
        : life,
      changedFields: needsSync
        ? {
            timeZone,
            lastRealDateKey: currentDateKey,
          }
        : {},
      advancedDays: 0,
      currentDateKey,
      timeZone,
      hasChanges: needsSync,
    };
  }

  const delta = getDayDeltaBetweenKeys(prevKey, currentDateKey);

  if (delta <= 0) {
    // Same real calendar day (or clock moved backwards): keep virtualDay, only sync timezone if changed
    const tzChanged = life.timeZone !== timeZone;
    return {
      updatedLife: tzChanged
        ? {
            ...life,
            timeZone,
          }
        : life,
      changedFields: tzChanged ? { timeZone } : {},
      advancedDays: 0,
      currentDateKey,
      timeZone,
      hasChanges: tzChanged,
    };
  }

  const nextVirtualDay = Math.min(10000, Math.max(1, (life.virtualDay || 1) + delta));
  const journalEntry: LifeJournalEntry = {
    id: `j_rtday_${nextVirtualDay}_${currentDateKey}`,
    age: life.age,
    day: nextVirtualDay,
    stageTitle: currentStageTitle,
    text:
      delta === 1
        ? `Nouveau jour automatique (${currentDateKey} · ${timeZone}) : Jour ${nextVirtualDay}. Énergie rechargée à 100 %.`
        : `${delta} jours écoulés en temps réel (${currentDateKey} · ${timeZone}) : passage automatique au Jour ${nextVirtualDay}. Énergie rechargée à 100 %.`,
  };

  const hasDuplicateJournal = life.journal.some((j) => j.id === journalEntry.id);
  const nextJournal = hasDuplicateJournal ? life.journal : [journalEntry, ...life.journal];

  const updatedLife: VirtualLifeState = {
    ...life,
    virtualDay: nextVirtualDay,
    dailyEnergy: 100,
    timeZone,
    lastRealDateKey: currentDateKey,
    journal: nextJournal,
  };

  return {
    updatedLife,
    changedFields: {
      virtualDay: nextVirtualDay,
      dailyEnergy: 100,
      timeZone,
      lastRealDateKey: currentDateKey,
    },
    journalEntry: hasDuplicateJournal ? undefined : journalEntry,
    advancedDays: delta,
    currentDateKey,
    timeZone,
    hasChanges: true,
  };
}

export interface RealTimeClockSummary {
  timeZone: string;
  dateKey: string;
  formattedDate: string;
  formattedTime: string;
  msUntilMidnight: number;
  countdownLabel: string;
}

export function getRealTimeClockSummary(
  preferredTz?: string,
  now: Date = new Date()
): RealTimeClockSummary {
  const timeZone = resolveEffectiveTimeZone(preferredTz);
  const dateKey = getDateKeyInTimeZone(now, timeZone);

  let hour = now.getHours();
  let minute = now.getMinutes();
  let second = now.getSeconds();
  let formattedDate = dateKey;
  let formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  try {
    const timeParts = new Intl.DateTimeFormat('fr-FR', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(now);

    const hVal = Number(timeParts.find((p) => p.type === 'hour')?.value);
    const mVal = Number(timeParts.find((p) => p.type === 'minute')?.value);
    const sVal = Number(timeParts.find((p) => p.type === 'second')?.value);

    if (Number.isFinite(hVal) && Number.isFinite(mVal) && Number.isFinite(sVal)) {
      hour = hVal % 24;
      minute = mVal;
      second = sVal;
      formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    }

    formattedDate = new Intl.DateTimeFormat('fr-FR', {
      timeZone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(now);
  } catch {
    // Keep local fallback
  }

  const secondsElapsedToday = hour * 3600 + minute * 60 + second;
  const secondsRemaining = Math.max(1, 86400 - secondsElapsedToday);
  const msUntilMidnight = secondsRemaining * 1000;
  const remHours = Math.floor(secondsRemaining / 3600);
  const remMins = Math.floor((secondsRemaining % 3600) / 60);
  const countdownLabel = `${remHours}h ${String(remMins).padStart(2, '0')}m`;

  return {
    timeZone,
    dateKey,
    formattedDate,
    formattedTime,
    msUntilMidnight,
    countdownLabel,
  };
}
