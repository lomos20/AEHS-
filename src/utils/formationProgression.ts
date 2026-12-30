// Moteur de progression progressive, séquentielle, temporelle et couplée aux classes AEHS
// Empêche tout déverrouillage instantané en bloc :
// 1) Prérequis de classe AEHS (Palier 1..16)
// 2) Prérequis séquentiel (le niveau N exige la validation du niveau N-1)
// 3) Temporisation progressive réelle (compte à rebours entre deux étapes validées)
// 4) Temps actif minimal d'étude/pratique sur l'étape avant validation
// 5) Pont retour Formation → Classe (recommandations / paliers de formation associés)

import {
  FormationPillar,
  FormationStepTier,
  MASTER_TRAINING_PILLARS,
} from '../data/masterTrainingCatalog';

export type FormationSyncStatus = 'local_only' | 'synced' | 'offline_pending';

export interface FormationProgressState {
  completedTierIds: string[];
  tierCompletedAt: Record<string, number>; // timestamp ms de validation
  studySecondsByTier: Record<string, number>; // temps actif cumulé sur le module
  deliverableNotes: Record<string, string>; // preuves/notes de pratique enregistrées
  lastUpdatedAt: number;
  syncStatus?: FormationSyncStatus;
  lastSyncedAtIso?: string;
}

const LEGACY_STORAGE_KEY = 'aehs_master_formation_progress_v1';
const SCOPED_STORAGE_KEY_PREFIX = 'aehs_master_formation_progress_v2_';

function safeScope(uid?: string): string {
  const cleaned = (uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || 'guest';
}

export function getFormationStorageKey(uid?: string): string {
  return `${SCOPED_STORAGE_KEY_PREFIX}${safeScope(uid)}`;
}

export function getDefaultFormationProgress(): FormationProgressState {
  return {
    completedTierIds: [],
    tierCompletedAt: {},
    studySecondsByTier: {},
    deliverableNotes: {},
    lastUpdatedAt: Date.now(),
    syncStatus: 'local_only',
  };
}

function normalizeFormationState(raw: Partial<FormationProgressState> | null | undefined): FormationProgressState {
  if (!raw || typeof raw !== 'object') return getDefaultFormationProgress();
  return {
    completedTierIds: Array.isArray(raw.completedTierIds) ? Array.from(new Set(raw.completedTierIds)) : [],
    tierCompletedAt:
      raw.tierCompletedAt && typeof raw.tierCompletedAt === 'object'
        ? { ...raw.tierCompletedAt }
        : {},
    studySecondsByTier:
      raw.studySecondsByTier && typeof raw.studySecondsByTier === 'object'
        ? { ...raw.studySecondsByTier }
        : {},
    deliverableNotes:
      raw.deliverableNotes && typeof raw.deliverableNotes === 'object'
        ? { ...raw.deliverableNotes }
        : {},
    lastUpdatedAt: typeof raw.lastUpdatedAt === 'number' ? raw.lastUpdatedAt : Date.now(),
    syncStatus:
      raw.syncStatus === 'synced' || raw.syncStatus === 'offline_pending'
        ? raw.syncStatus
        : 'local_only',
    lastSyncedAtIso: typeof raw.lastSyncedAtIso === 'string' ? raw.lastSyncedAtIso : undefined,
  };
}

export function loadFormationProgress(uid?: string): FormationProgressState {
  if (typeof window === 'undefined' || !window.localStorage) return getDefaultFormationProgress();
  try {
    const key = getFormationStorageKey(uid);
    const scopedRaw = window.localStorage.getItem(key);
    if (scopedRaw) {
      return normalizeFormationState(JSON.parse(scopedRaw) as Partial<FormationProgressState>);
    }
    // Non-destructive one-time migration from legacy unscoped v1 cache when no v2 exists yet
    if (!uid || uid === 'guest') {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        return normalizeFormationState(JSON.parse(legacyRaw) as Partial<FormationProgressState>);
      }
    }
    return getDefaultFormationProgress();
  } catch {
    return getDefaultFormationProgress();
  }
}

export function saveFormationProgress(state: FormationProgressState, uid?: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const next: FormationProgressState = {
      ...state,
      lastUpdatedAt: Date.now(),
    };
    window.localStorage.setItem(getFormationStorageKey(uid), JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fusion monotone sans perte entre le cache local et l'état serveur :
 * - Union des niveaux validés
 * - Date de validation la plus ancienne conservée
 * - Temps actif = maximum cumulé
 * - Notes de livrables non vides préservées
 */
export function mergeFormationProgress(
  local: FormationProgressState,
  server: Partial<FormationProgressState> | null | undefined
): FormationProgressState {
  if (!server) return normalizeFormationState(local);
  const s = normalizeFormationState(server);
  const l = normalizeFormationState(local);

  const completedTierIds = Array.from(new Set([...l.completedTierIds, ...s.completedTierIds]));
  const tierCompletedAt: Record<string, number> = { ...s.tierCompletedAt };
  for (const [k, v] of Object.entries(l.tierCompletedAt)) {
    tierCompletedAt[k] = tierCompletedAt[k] ? Math.min(tierCompletedAt[k], v) : v;
  }
  const studySecondsByTier: Record<string, number> = { ...s.studySecondsByTier };
  for (const [k, v] of Object.entries(l.studySecondsByTier)) {
    studySecondsByTier[k] = Math.max(studySecondsByTier[k] || 0, v);
  }
  const deliverableNotes: Record<string, string> = { ...s.deliverableNotes };
  for (const [k, v] of Object.entries(l.deliverableNotes)) {
    if (v && v.trim().length > 0 && (!deliverableNotes[k] || v.length >= deliverableNotes[k].length)) {
      deliverableNotes[k] = v;
    }
  }

  return {
    completedTierIds,
    tierCompletedAt,
    studySecondsByTier,
    deliverableNotes,
    lastUpdatedAt: Math.max(l.lastUpdatedAt, s.lastUpdatedAt, Date.now()),
    syncStatus: 'synced',
    lastSyncedAtIso: s.lastSyncedAtIso || new Date().toISOString(),
  };
}

export async function pullFormationProgressFromServer(
  getIdToken: () => Promise<string | null>,
  uid?: string
): Promise<FormationProgressState | null> {
  try {
    const token = await getIdToken();
    if (!token) return null;
    const resp = await fetch('/api/integrated-learning/formation-progress', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      ok?: boolean;
      progress?: Partial<FormationProgressState> | null;
    };
    if (!data?.progress) return null;
    const local = loadFormationProgress(uid);
    const merged = mergeFormationProgress(local, data.progress);
    saveFormationProgress(merged, uid);
    return merged;
  } catch {
    return null;
  }
}

export async function pushFormationProgressToServer(
  state: FormationProgressState,
  getIdToken: () => Promise<string | null>,
  uid?: string
): Promise<FormationProgressState> {
  const localSaved: FormationProgressState = {
    ...state,
    lastUpdatedAt: Date.now(),
    syncStatus: 'offline_pending',
  };
  saveFormationProgress(localSaved, uid);
  try {
    const token = await getIdToken();
    if (!token) {
      return { ...localSaved, syncStatus: 'local_only' };
    }
    const resp = await fetch('/api/integrated-learning/formation-sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        completedTierIds: state.completedTierIds,
        tierCompletedAt: state.tierCompletedAt,
        studySecondsByTier: state.studySecondsByTier,
        deliverableNotes: state.deliverableNotes,
        idempotencyKey: `sync_${safeScope(uid)}_${state.completedTierIds.length}_${Object.keys(state.deliverableNotes).length}`,
      }),
    });
    if (!resp.ok) {
      return localSaved;
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      progress?: Partial<FormationProgressState>;
    };
    const merged = mergeFormationProgress(state, data.progress);
    saveFormationProgress(merged, uid);
    return merged;
  } catch {
    return localSaved;
  }
}

export type TierLockReason =
  | 'unlocked'
  | 'completed'
  | 'locked_stage'
  | 'locked_sequence'
  | 'locked_cooldown';

export interface TierAccessStatus {
  status: TierLockReason;
  allowed: boolean;
  isCompleted: boolean;
  remainingCooldownMs: number;
  remainingStudySeconds: number;
  requiredStageOrder: number;
  blockingTier?: FormationStepTier;
  message: string;
}

export function formatDurationShort(msOrSec: number, unit: 'ms' | 'sec' = 'sec'): string {
  const totalSec = Math.max(0, Math.ceil(unit === 'ms' ? msOrSec / 1000 : msOrSec));
  if (totalSec < 60) return `${totalSec} s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins} min ${secs} s` : `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours} h ${remMins} min` : `${hours} h`;
}

export function getTierAccessStatus(
  pillar: FormationPillar,
  tierIndex: number,
  effectiveStageOrder: number,
  progress: FormationProgressState,
  nowMs = Date.now(),
  founderUnlimited = false
): TierAccessStatus {
  const tier = pillar.tiers[tierIndex];
  const isCompleted = progress.completedTierIds.includes(tier.id);
  const activeStudy = progress.studySecondsByTier[tier.id] || 0;
  const remainingStudySeconds = founderUnlimited
    ? 0
    : Math.max(0, tier.minStudySeconds - activeStudy);

  if (isCompleted) {
    return {
      status: 'completed',
      allowed: true,
      isCompleted: true,
      remainingCooldownMs: 0,
      remainingStudySeconds: 0,
      requiredStageOrder: tier.minStageOrder,
      message: 'Niveau validé — révision et pratique accessibles à tout moment.',
    };
  }

  if (founderUnlimited) {
    return {
      status: 'unlocked',
      allowed: true,
      isCompleted: false,
      remainingCooldownMs: 0,
      remainingStudySeconds: 0,
      requiredStageOrder: tier.minStageOrder,
      message: 'Accès ouvert (prévisualisation complète activée).',
    };
  }

  // 1. Vérification du prérequis de classe AEHS
  if (effectiveStageOrder < tier.minStageOrder) {
    return {
      status: 'locked_stage',
      allowed: false,
      isCompleted: false,
      remainingCooldownMs: 0,
      remainingStudySeconds,
      requiredStageOrder: tier.minStageOrder,
      message: `Requiert d’avoir débloqué le Palier de classe ${tier.minStageOrder} dans votre parcours AEHS (niveau actuel : Palier ${effectiveStageOrder}).`,
    };
  }

  // 2. Vérification de l'ordre séquentiel strict
  if (tierIndex > 0) {
    const prevTier = pillar.tiers[tierIndex - 1];
    if (!progress.completedTierIds.includes(prevTier.id)) {
      return {
        status: 'locked_sequence',
        allowed: false,
        isCompleted: false,
        remainingCooldownMs: 0,
        remainingStudySeconds,
        requiredStageOrder: tier.minStageOrder,
        blockingTier: prevTier,
        message: `Terminez d’abord le niveau précédent : ${prevTier.levelCode} · ${prevTier.title}.`,
      };
    }

    // 3. Délai court de consolidation obligatoire entre deux niveaux consécutifs
    //    (15 à 60 min pour ancrer les acquis — sans aucune attente d'année scolaire civile de plusieurs mois).
    const prevCompletedAt = progress.tierCompletedAt[prevTier.id] || 0;
    const cooldownMs = tier.unlockCooldownMinutes * 60 * 1000;
    const elapsedMs = nowMs - prevCompletedAt;
    if (cooldownMs > 0 && prevCompletedAt > 0 && elapsedMs < cooldownMs) {
      const remaining = cooldownMs - elapsedMs;
      return {
        status: 'locked_cooldown',
        allowed: false,
        isCompleted: false,
        remainingCooldownMs: remaining,
        remainingStudySeconds,
        requiredStageOrder: tier.minStageOrder,
        blockingTier: prevTier,
        message: `Délai de consolidation actif : disponible dans ${formatDurationShort(remaining, 'ms')} (courte pause d’ancrage — aucune attente de calendrier scolaire annuel).`,
      };
    }
  }

  return {
    status: 'unlocked',
    allowed: true,
    isCompleted: false,
    remainingCooldownMs: 0,
    remainingStudySeconds,
    requiredStageOrder: tier.minStageOrder,
    message:
      remainingStudySeconds > 0
        ? `Étudiez et pratiquez encore ${formatDurationShort(remainingStudySeconds, 'sec')} avant de valider l’examen de ce niveau.`
        : 'Temps de pratique atteint : vous pouvez valider le quiz pour débloquer l’étape suivante.',
  };
}

export function getPillarCompletionStats(
  pillar: FormationPillar,
  progress: FormationProgressState
): { completed: number; total: number; pct: number } {
  const total = pillar.tiers.length;
  const completed = pillar.tiers.filter((t) => progress.completedTierIds.includes(t.id)).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, pct };
}

export function getGlobalFormationStats(progress: FormationProgressState): {
  completedTiers: number;
  totalTiers: number;
  completedPillars: number;
  totalPillars: number;
  pct: number;
} {
  let completedTiers = 0;
  let totalTiers = 0;
  let completedPillars = 0;
  for (const pillar of MASTER_TRAINING_PILLARS) {
    const s = getPillarCompletionStats(pillar, progress);
    completedTiers += s.completed;
    totalTiers += s.total;
    if (s.total > 0 && s.completed === s.total) completedPillars += 1;
  }
  return {
    completedTiers,
    totalTiers,
    completedPillars,
    totalPillars: MASTER_TRAINING_PILLARS.length,
    pct: totalTiers > 0 ? Math.round((completedTiers / totalTiers) * 100) : 0,
  };
}

/**
 * Pont Formation → Classe : indique quels pôles pratiques renforcent ou
 * conditionnent le passage vers un palier de classe donné.
 */
export interface ClassFormationBridge {
  targetStageOrder: number;
  recommendedPillars: Array<{
    pillar: FormationPillar;
    completed: number;
    total: number;
    atLeastOneTierDone: boolean;
  }>;
  readyCount: number;
  totalRequired: number;
  allReady: boolean;
}

export function getClassFormationBridge(
  targetStageOrder: number,
  progress: FormationProgressState
): ClassFormationBridge {
  const linked = MASTER_TRAINING_PILLARS.filter(
    (p) => p.helpsUnlockStageOrder === targetStageOrder
  );
  const recommendedPillars = linked.map((pillar) => {
    const s = getPillarCompletionStats(pillar, progress);
    return {
      pillar,
      completed: s.completed,
      total: s.total,
      atLeastOneTierDone: s.completed >= 1,
    };
  });
  const readyCount = recommendedPillars.filter((r) => r.atLeastOneTierDone).length;
  return {
    targetStageOrder,
    recommendedPillars,
    readyCount,
    totalRequired: recommendedPillars.length,
    allReady: recommendedPillars.length === 0 || readyCount === recommendedPillars.length,
  };
}
