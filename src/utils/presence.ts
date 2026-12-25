import { UserPresenceRecord } from '../types/virtualLife';
import { formatFrenchCount } from './frenchGrammar';

/** Heartbeat runs every 60s; allow 2.5 minutes before treating an unclosed session as offline. */
export const ONLINE_STALE_MS = 150_000;

export type PresenceFilterMode = 'all' | 'online' | 'offline';

export function isPresenceOnline(
  record: UserPresenceRecord,
  nowMs: number = Date.now()
): boolean {
  if (!record.isOnline) return false;
  if (!record.lastSeenAtMs) return false;
  return nowMs - record.lastSeenAtMs < ONLINE_STALE_MS;
}

export function formatPresenceStatus(
  record: UserPresenceRecord,
  nowMs: number = Date.now()
): string {
  if (isPresenceOnline(record, nowMs)) return 'En ligne';
  const refMs =
    record.disconnectedAtMs > 0
      ? record.disconnectedAtMs
      : record.lastSeenAtMs;
  if (!refMs) return 'Hors ligne';
  const diffSec = Math.max(0, Math.floor((nowMs - refMs) / 1000));
  if (diffSec < 60) return 'Hors ligne · à l’instant';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hors ligne · il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) {
    const remMin = diffMin % 60;
    return remMin > 0
      ? `Hors ligne · il y a ${diffH} h ${remMin} min`
      : `Hors ligne · il y a ${diffH} h`;
  }
  const diffDays = Math.floor(diffH / 24);
  return `Hors ligne · il y a ${formatFrenchCount(diffDays, 'jour')}`;
}

export function normalizeMemberSearch(text: string): string {
  return text
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function getMemberInitials(displayLabel: string): string {
  const parts = displayLabel
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function filterAndSortPresence(
  records: UserPresenceRecord[],
  queryText: string,
  filter: PresenceFilterMode = 'all',
  nowMs: number = Date.now()
): UserPresenceRecord[] {
  const q = normalizeMemberSearch(queryText);

  const filtered = records.filter((rec) => {
    const online = isPresenceOnline(rec, nowMs);
    if (filter === 'online' && !online) return false;
    if (filter === 'offline' && online) return false;
    if (!q) return true;

    const nameNorm = normalizeMemberSearch(rec.isMinor ? 'Apprenant Mode Enfant' : rec.displayLabel);
    const usernameNorm = rec.isMinor ? '' : normalizeMemberSearch(rec.username || '');
    const stageNorm = normalizeMemberSearch(rec.stageTitle || '');
    return (
      nameNorm.includes(q) ||
      (usernameNorm.length > 0 && usernameNorm.includes(q)) ||
      stageNorm.includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    const aOnline = isPresenceOnline(a, nowMs) ? 1 : 0;
    const bOnline = isPresenceOnline(b, nowMs) ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return (b.lastSeenAtMs || 0) - (a.lastSeenAtMs || 0);
  });
}
