import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { AehsSkillDomain } from './spatialTheme';

export type ArcadeLeaderboardKind = 'odyssee' | 'qpuc';

export const ODYSSEE_LEADERBOARD_COLLECTION = 'leaderboard_odyssee';
export const QPUC_LEADERBOARD_COLLECTION = 'leaderboard_qpuc';

const BEST_SCORE_STORAGE_KEYS: Record<ArcadeLeaderboardKind, string> = {
  odyssee: 'aehs_arcade_best_odyssee_v1',
  qpuc: 'aehs_arcade_best_qpuc_v1',
};

export interface LocalBestScore {
  score: number;
  maxStage: number;
  gatesCorrect: number;
  gatesTotal: number;
  maxStreak: number;
  updatedAtIso: string;
}

export interface ArcadeLeaderboardEntry {
  userId: string;
  pseudo: string;
  score: number;
  gatesCorrect: number;
  gatesTotal: number;
  maxStage: number;
  maxStreak: number;
  domainMastery: Record<AehsSkillDomain, number>;
  isPublic: true;
  updatedAtMs: number;
}

export type ArcadeSyncResult =
  | { synced: true; isNewRecord: boolean; score: number }
  | {
      synced: false;
      reason: 'minor_protected' | 'signed_out' | 'email_unverified' | 'not_a_record' | 'error';
      message: string;
    };

export function sanitizeArcadePseudo(rawName: string | null | undefined): string {
  const base = String(rawName || 'Apprenant')
    .replace(/@.*/g, '') // Strip any accidental email suffix
    .replace(/[^a-zA-Z0-9À-ÿ _-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
  return base.length >= 2 ? base : 'Apprenant';
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeDomainMastery(
  input: Partial<Record<AehsSkillDomain, number>>
): Record<AehsSkillDomain, number> {
  return {
    langage: clampInt(Number(input.langage ?? 0), 0, 100),
    logique: clampInt(Number(input.logique ?? 0), 0, 100),
    economie: clampInt(Number(input.economie ?? 0), 0, 100),
    social: clampInt(Number(input.social ?? 0), 0, 100),
  };
}

export function loadLocalBestScore(kind: ArcadeLeaderboardKind): LocalBestScore | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEYS[kind]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalBestScore>;
    if (typeof parsed.score !== 'number' || !Number.isFinite(parsed.score)) return null;
    return {
      score: clampInt(parsed.score, 0, 5_000_000),
      maxStage: clampInt(Number(parsed.maxStage ?? 1), 1, 16),
      gatesCorrect: clampInt(Number(parsed.gatesCorrect ?? 0), 0, 10000),
      gatesTotal: Math.max(
        clampInt(Number(parsed.gatesCorrect ?? 0), 0, 10000),
        clampInt(Number(parsed.gatesTotal ?? 0), 0, 10000)
      ),
      maxStreak: clampInt(Number(parsed.maxStreak ?? 0), 0, 10000),
      updatedAtIso:
        typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveLocalBestScore(
  kind: ArcadeLeaderboardKind,
  candidate: Omit<LocalBestScore, 'updatedAtIso'>
): { best: LocalBestScore; isNewBest: boolean } {
  const prev = loadLocalBestScore(kind);
  const cleanScore = clampInt(candidate.score, 0, 5_000_000);
  const cleanCorrect = clampInt(candidate.gatesCorrect, 0, 10000);
  const cleanTotal = Math.max(cleanCorrect, clampInt(candidate.gatesTotal, 0, 10000));
  const cleanCandidate: LocalBestScore = {
    score: cleanScore,
    maxStage: clampInt(candidate.maxStage, 1, 16),
    gatesCorrect: cleanCorrect,
    gatesTotal: cleanTotal,
    maxStreak: clampInt(candidate.maxStreak, 0, 10000),
    updatedAtIso: new Date().toISOString(),
  };

  if (prev && prev.score >= cleanCandidate.score) {
    return { best: prev, isNewBest: false };
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BEST_SCORE_STORAGE_KEYS[kind], JSON.stringify(cleanCandidate));
    } catch {
      // Ignore storage quota issues
    }
  }
  return { best: cleanCandidate, isNewBest: true };
}

export async function syncArcadeLeaderboardScore(params: {
  kind: ArcadeLeaderboardKind;
  userId?: string | null;
  emailVerified?: boolean;
  isMinorProtected: boolean;
  displayName: string;
  score: number;
  gatesCorrect: number;
  gatesTotal: number;
  maxStage: number;
  maxStreak: number;
  domainMastery: Partial<Record<AehsSkillDomain, number>>;
}): Promise<ArcadeSyncResult> {
  if (params.isMinorProtected) {
    return {
      synced: false,
      reason: 'minor_protected',
      message: 'Protection mineur active : score conservé uniquement sur cet appareil.',
    };
  }
  if (!params.userId) {
    return {
      synced: false,
      reason: 'signed_out',
      message: 'Connectez-vous pour publier votre record en ligne.',
    };
  }
  if (!params.emailVerified) {
    return {
      synced: false,
      reason: 'email_unverified',
      message: 'Vérifiez votre adresse e-mail pour apparaître dans le classement public.',
    };
  }

  const colName =
    params.kind === 'odyssee' ? ODYSSEE_LEADERBOARD_COLLECTION : QPUC_LEADERBOARD_COLLECTION;
  const score = clampInt(params.score, 0, 5_000_000);
  const gatesCorrect = clampInt(params.gatesCorrect, 0, 10000);
  const gatesTotal = Math.max(gatesCorrect, clampInt(params.gatesTotal, 0, 10000));
  const maxStage = clampInt(params.maxStage, 1, 16);
  const maxStreak = clampInt(params.maxStreak, 0, 10000);
  const pseudo = sanitizeArcadePseudo(params.displayName);
  const domainMastery = normalizeDomainMastery(params.domainMastery);

  try {
    const ref = doc(db, colName, params.userId);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const existingData = snap.data();
      const prevScore = Number(existingData.score ?? 0);
      if (score <= prevScore) {
        return {
          synced: false,
          reason: 'not_a_record',
          message: `Record personnel en ligne conservé (${prevScore.toLocaleString('fr-FR')} pts).`,
        };
      }
      await updateDoc(ref, {
        pseudo,
        score,
        gatesCorrect,
        gatesTotal,
        maxStage,
        maxStreak,
        domainMastery,
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
      return { synced: true, isNewRecord: true, score };
    }

    await setDoc(ref, {
      userId: params.userId,
      pseudo,
      score,
      gatesCorrect,
      gatesTotal,
      maxStage,
      maxStreak,
      domainMastery,
      isPublic: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { synced: true, isNewRecord: true, score };
  } catch (err) {
    console.warn('Arcade leaderboard sync skipped:', err instanceof Error ? err.message : err);
    return {
      synced: false,
      reason: 'error',
      message: 'Classement hors ligne pour le moment. Record enregistré localement.',
    };
  }
}

export async function fetchArcadeLeaderboard(
  kind: ArcadeLeaderboardKind
): Promise<{ rows: ArcadeLeaderboardEntry[]; error: string | null }> {
  const colName =
    kind === 'odyssee' ? ODYSSEE_LEADERBOARD_COLLECTION : QPUC_LEADERBOARD_COLLECTION;
  try {
    const q = query(collection(db, colName), where('isPublic', '==', true), limit(50));
    const snap = await getDocs(q);
    const rows: ArcadeLeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const updatedTs = data.updatedAt as { toMillis?: () => number } | undefined;
      return {
        userId: String(data.userId || d.id),
        pseudo: sanitizeArcadePseudo(String(data.pseudo || 'Apprenant')),
        score: clampInt(Number(data.score ?? 0), 0, 5_000_000),
        gatesCorrect: clampInt(Number(data.gatesCorrect ?? 0), 0, 10000),
        gatesTotal: clampInt(Number(data.gatesTotal ?? 0), 0, 10000),
        maxStage: clampInt(Number(data.maxStage ?? 1), 1, 16),
        maxStreak: clampInt(Number(data.maxStreak ?? 0), 0, 10000),
        domainMastery: normalizeDomainMastery((data.domainMastery || {}) as Partial<Record<AehsSkillDomain, number>>),
        isPublic: true,
        updatedAtMs: typeof updatedTs?.toMillis === 'function' ? updatedTs.toMillis() : 0,
      };
    });
    rows.sort((a, b) => b.score - a.score || b.gatesCorrect - a.gatesCorrect);
    return { rows, error: null };
  } catch (err) {
    console.warn('Arcade leaderboard read error:', err instanceof Error ? err.message : err);
    return {
      rows: [],
      error: 'Impossible de charger le classement en ligne pour le moment (vérifiez votre connexion).',
    };
  }
}
