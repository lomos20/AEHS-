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

export interface FormationProgressState {
  completedTierIds: string[];
  tierCompletedAt: Record<string, number>; // timestamp ms de validation
  studySecondsByTier: Record<string, number>; // temps actif cumulé sur le module
  deliverableNotes: Record<string, string>; // preuves/notes de pratique enregistrées
  lastUpdatedAt: number;
}

const STORAGE_KEY = 'aehs_master_formation_progress_v1';

export function getDefaultFormationProgress(): FormationProgressState {
  return {
    completedTierIds: [],
    tierCompletedAt: {},
    studySecondsByTier: {},
    deliverableNotes: {},
    lastUpdatedAt: Date.now(),
  };
}

export function loadFormationProgress(): FormationProgressState {
  if (typeof window === 'undefined') return getDefaultFormationProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultFormationProgress();
    const parsed = JSON.parse(raw) as Partial<FormationProgressState>;
    return {
      completedTierIds: Array.isArray(parsed.completedTierIds) ? parsed.completedTierIds : [],
      tierCompletedAt:
        parsed.tierCompletedAt && typeof parsed.tierCompletedAt === 'object'
          ? parsed.tierCompletedAt
          : {},
      studySecondsByTier:
        parsed.studySecondsByTier && typeof parsed.studySecondsByTier === 'object'
          ? parsed.studySecondsByTier
          : {},
      deliverableNotes:
        parsed.deliverableNotes && typeof parsed.deliverableNotes === 'object'
          ? parsed.deliverableNotes
          : {},
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'number' ? parsed.lastUpdatedAt : Date.now(),
    };
  } catch {
    return getDefaultFormationProgress();
  }
}

export function saveFormationProgress(state: FormationProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, lastUpdatedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors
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

    // 3. Vérification de la temporisation progressive entre deux étapes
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
        message: `Déblocage progressif en cours : consolidation recommandée. Disponible dans ${formatDurationShort(remaining, 'ms')}.`,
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
