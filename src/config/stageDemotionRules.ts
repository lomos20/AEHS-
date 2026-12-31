import { ACADEMIC_STAGES, type AcademicStage } from '../data/curriculumData';
import type {
  DemotionEventRecord,
  StagePenaltyRecord,
  VirtualLifeState,
} from '../types/virtualLife';

export type DemotionTriggerSource =
  | 'exam_fail'
  | 'jury_fail'
  | 'jury_abandon'
  | 'mandatory_revision_fail'
  | 'quiz_fail'
  | 'low_mastery'
  | 'admin_decision';

export interface DemotionCriteriaRuleSpec {
  id: string;
  label: string;
  points: number;
  appliesTo: string;
  description: string;
}

export const STAGE_INEFFICIENCY_RULES: DemotionCriteriaRuleSpec[] = [
  {
    id: 'rule_exam_fail',
    label: 'Échec à l’examen officiel de passage',
    points: 2,
    appliesTo: 'Tous les paliers (1 à 16)',
    description: 'Score inférieur à 80 % lors de l’examen adaptatif de passage vers la classe supérieure.',
  },
  {
    id: 'rule_jury_fail_abandon',
    label: 'Échec ou abandon devant le Jury Oral IA',
    points: 2,
    appliesTo: 'Tous les paliers (1 à 16)',
    description: 'Note de soutenance insuffisante ou interruption volontaire avant la délibération du jury.',
  },
  {
    id: 'rule_mandatory_revision_fail',
    label: 'Échec à un cycle de révision obligatoire (J+1 / J+3 / J+7 / J+30)',
    points: 2,
    appliesTo: 'Tous les paliers (1 à 16)',
    description: 'Incapacité à restituer les notions déjà validées lors du rappel différé obligatoire.',
  },
  {
    id: 'rule_quiz_streak',
    label: 'Série d’échecs aux quiz ou exercices pratiques (< 50 %)',
    points: 1,
    appliesTo: 'Tous les paliers (1 à 16)',
    description: 'Accumulation d’erreurs répétées sur les exercices d’application du palier actif.',
  },
  {
    id: 'rule_low_mastery',
    label: 'Décrochage global des compétences du palier',
    points: 1,
    appliesTo: 'Tous les paliers (2 à 16)',
    description: 'Moyenne des compétences inférieure au plancher minimal exigé pour se maintenir dans la classe.',
  },
];

export const DEMOTION_THRESHOLDS = {
  warningPoints: 2,
  standardDemotionPoints: 4,
  standardConsecutiveFailures: 2,
  severeDemotionPoints: 7,
  severeConsecutiveFailures: 3,
} as const;

export function getPointsForTrigger(source: DemotionTriggerSource): number {
  switch (source) {
    case 'exam_fail':
    case 'jury_fail':
    case 'jury_abandon':
    case 'mandatory_revision_fail':
      return 2;
    case 'quiz_fail':
    case 'low_mastery':
      return 1;
    case 'admin_decision':
      return 4;
  }
}

export function getStageMinSkillsFloor(stageOrder: number): number {
  if (stageOrder <= 1) return 0;
  if (stageOrder <= 3) return Math.max(4, stageOrder * 4);
  if (stageOrder <= 6) return Math.max(12, stageOrder * 5);
  if (stageOrder <= 9) return Math.max(25, stageOrder * 5.5);
  if (stageOrder <= 13) return Math.max(42, stageOrder * 5.5);
  return Math.max(60, stageOrder * 5);
}

export function computeAverageLearnerSkill(life: VirtualLifeState): number {
  const s = life.skills || { langage: 0, logique: 0, economie: 0, social: 0 };
  return Math.round(((s.langage || 0) + (s.logique || 0) + (s.economie || 0) + (s.social || 0)) / 4);
}

export interface InefficiencyEvaluationResult {
  nextInefficiencyPoints: number;
  nextConsecutiveFailures: number;
  decision: 'none' | 'warning' | 'standard_demotion' | 'severe_demotion';
  targetStage: AcademicStage;
  levelsDropped: number;
  triggeredCriteria: string[];
  summary: string;
}

/**
 * Évalue de façon déterministe sur TOUS les 16 niveaux si l'apprenant doit recevoir
 * un avertissement, être rétrogradé d'une classe (-1 palier, ex. 2e Maternelle -> 1re Maternelle),
 * ou être rétrogradé sévèrement vers une classe fondatrice inférieure (ex. 3e Primaire -> 2e Maternelle).
 */
export function evaluateInefficiencyStatus(
  life: VirtualLifeState,
  trigger: {
    source: DemotionTriggerSource;
    reason: string;
    extraPoints?: number;
  }
): InefficiencyEvaluationResult {
  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const prevPoints = Math.max(0, life.progressionRecords?.inefficiencyPoints ?? 0);
  const prevFailures = Math.max(0, life.progressionRecords?.consecutiveFailures ?? 0);

  const deltaPoints =
    typeof trigger.extraPoints === 'number'
      ? Math.max(0, Math.round(trigger.extraPoints))
      : getPointsForTrigger(trigger.source);

  const avgSkill = computeAverageLearnerSkill(life);
  const stageFloor = getStageMinSkillsFloor(currentStage.order);
  const skillDeficitPoint = currentStage.order >= 2 && avgSkill < stageFloor ? 1 : 0;

  const nextInefficiencyPoints = prevPoints + deltaPoints + skillDeficitPoint;
  const isFailureEvent =
    trigger.source === 'exam_fail' ||
    trigger.source === 'jury_fail' ||
    trigger.source === 'jury_abandon' ||
    trigger.source === 'mandatory_revision_fail';
  const nextConsecutiveFailures = isFailureEvent ? prevFailures + 1 : prevFailures;

  const triggeredCriteria: string[] = [trigger.reason];
  if (skillDeficitPoint > 0) {
    triggeredCriteria.push(
      `Moyenne de compétences (${avgSkill}/100) inférieure au plancher du ${currentStage.title} (${stageFloor}/100).`
    );
  }

  // Palier 1 (1re Année Maternelle) ne peut pas descendre plus bas : remédiation intensive sur place
  if (currentStage.order <= 1) {
    return {
      nextInefficiencyPoints,
      nextConsecutiveFailures,
      decision: nextInefficiencyPoints >= DEMOTION_THRESHOLDS.warningPoints ? 'warning' : 'none',
      targetStage: currentStage,
      levelsDropped: 0,
      triggeredCriteria,
      summary:
        nextInefficiencyPoints >= DEMOTION_THRESHOLDS.warningPoints
          ? `Palier 1 atteint (${nextInefficiencyPoints} pts d’inefficacité) : remise à niveau intensive obligatoire en 1re Maternelle.`
          : 'Alerte légère en 1re Maternelle.',
    };
  }

  // Rétrogradation sévère (multi-niveaux, ex. 3e Primaire order 5 -> 2e Maternelle order 2)
  const severeTriggered =
    nextInefficiencyPoints >= DEMOTION_THRESHOLDS.severeDemotionPoints ||
    nextConsecutiveFailures >= DEMOTION_THRESHOLDS.severeConsecutiveFailures ||
    (currentStage.order >= 5 &&
      nextInefficiencyPoints >= 5 &&
      avgSkill < Math.max(18, stageFloor - 12));

  if (severeTriggered) {
    const dropSpan = currentStage.order >= 5 ? 3 : 2;
    const targetOrder = Math.max(1, currentStage.order - dropSpan);
    const targetStage =
      ACADEMIC_STAGES.find((s) => s.order === targetOrder) || ACADEMIC_STAGES[0];
    triggeredCriteria.push(
      `Seuil critique d’inefficacité franchi (${nextInefficiencyPoints} pts / ${nextConsecutiveFailures} échecs consécutifs).`
    );
    return {
      nextInefficiencyPoints,
      nextConsecutiveFailures,
      decision: 'severe_demotion',
      targetStage,
      levelsDropped: currentStage.order - targetStage.order,
      triggeredCriteria,
      summary: `Rétrogradation sévère multi-niveaux : retour de « ${currentStage.title} » vers « ${targetStage.title} » pour consolider les bases.`,
    };
  }

  // Rétrogradation standard (-1 classe, ex. 2e Maternelle -> 1re Maternelle)
  const standardTriggered =
    nextInefficiencyPoints >= DEMOTION_THRESHOLDS.standardDemotionPoints ||
    nextConsecutiveFailures >= DEMOTION_THRESHOLDS.standardConsecutiveFailures;

  if (standardTriggered) {
    const targetOrder = Math.max(1, currentStage.order - 1);
    const targetStage =
      ACADEMIC_STAGES.find((s) => s.order === targetOrder) || ACADEMIC_STAGES[0];
    triggeredCriteria.push(
      `Seuil de rétrogradation standard atteint (${nextInefficiencyPoints} pts / ${nextConsecutiveFailures} échecs consécutifs).`
    );
    return {
      nextInefficiencyPoints,
      nextConsecutiveFailures,
      decision: 'standard_demotion',
      targetStage,
      levelsDropped: currentStage.order - targetStage.order,
      triggeredCriteria,
      summary: `Rétrogradation en classe inférieure : retour de « ${currentStage.title} » vers « ${targetStage.title} ».`,
    };
  }

  if (nextInefficiencyPoints >= DEMOTION_THRESHOLDS.warningPoints) {
    return {
      nextInefficiencyPoints,
      nextConsecutiveFailures,
      decision: 'warning',
      targetStage: currentStage,
      levelsDropped: 0,
      triggeredCriteria,
      summary: `Avertissement d’inefficacité (${nextInefficiencyPoints}/${DEMOTION_THRESHOLDS.standardDemotionPoints} pts avant rétrogradation automatique).`,
    };
  }

  return {
    nextInefficiencyPoints,
    nextConsecutiveFailures,
    decision: 'none',
    targetStage: currentStage,
    levelsDropped: 0,
    triggeredCriteria,
    summary: 'Incident enregistré sans rétrogradation immédiate.',
  };
}

/**
 * Applique une rétrogradation complète et verrouille à nouveau les classes supérieures.
 * Préserve les acquis historiques dans `progressionRecords.historicalValidatedStageIds`.
 */
export function applyDemotionToLifeState(
  life: VirtualLifeState,
  params: {
    targetStageId: string;
    tier: DemotionEventRecord['tier'];
    reason: string;
    triggeredCriteria: string[];
    inefficiencyPointsAtDemotion: number;
    triggeredBy: 'system_rules' | 'admin';
    actorEmail?: string;
  }
): {
  nextLife: VirtualLifeState;
  demotionEvent: DemotionEventRecord;
} {
  const fromStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const requestedTarget =
    ACADEMIC_STAGES.find((s) => s.id === params.targetStageId) || ACADEMIC_STAGES[0];
  // Ne jamais promouvoir via une fonction de rétrogradation
  const targetStage =
    requestedTarget.order <= fromStage.order ? requestedTarget : fromStage;

  const trimmedUnlocked = ACADEMIC_STAGES.filter((s) => s.order <= targetStage.order).map(
    (s) => s.id
  );
  const historicalSet = new Set([
    ...(life.progressionRecords?.historicalValidatedStageIds || []),
    ...(life.unlockedStageIds || []),
  ]);

  const nowIso = new Date().toISOString();
  const demotionEvent: DemotionEventRecord = {
    id: `DEM-${Date.now().toString(36).toUpperCase()}`,
    fromStageId: fromStage.id,
    fromStageTitle: fromStage.title,
    toStageId: targetStage.id,
    toStageTitle: targetStage.title,
    tier: params.tier,
    inefficiencyPointsAtDemotion: params.inefficiencyPointsAtDemotion,
    triggeredCriteria: params.triggeredCriteria.slice(0, 6),
    reason: params.reason.slice(0, 320),
    triggeredBy: params.triggeredBy,
    ...(params.actorEmail ? { actorEmail: params.actorEmail } : {}),
    createdAtIso: nowIso,
  };

  // Remise à zéro ou résiduel contrôlé après rétrogradation pour permettre la reprise réelle
  const residualPoints = params.tier === 'standard' ? 1 : 0;
  const nextAge = Math.max(
    life.startingAge || 2,
    Math.min(life.age, Math.max(targetStage.nextAge - 1, life.startingAge || 2))
  );
  const nextSchoolYear = Math.max(1, targetStage.order);

  const journalEntry = {
    id: `j_dem_${Date.now()}`,
    age: nextAge,
    day: life.virtualDay,
    stageTitle: targetStage.title,
    text: `Rétrogradation académique (${params.tier === 'severe' ? 'Sévère multi-niveaux' : params.triggeredBy === 'admin' ? 'Décision administrative' : 'Standard'}) : ${fromStage.title} → ${targetStage.title}. Motif : ${params.reason}`,
  };

  const penaltyNote: StagePenaltyRecord = {
    id: `pen_dem_${Date.now()}`,
    stageId: fromStage.id,
    type: 'exam_fail',
    pointsPenalty: 10,
    energyPenalty: 15,
    reason: `Rétrogradation vers ${targetStage.title} : ${params.reason}`,
    createdAtIso: nowIso,
  };

  const { pendingEntryDiagnosticStageId: _clearedPendingDiag, ...restProgression } =
    life.progressionRecords || {};

  const nextLife: VirtualLifeState = {
    ...life,
    age: nextAge,
    schoolYear: nextSchoolYear,
    currentStageId: targetStage.id,
    unlockedStageIds: trimmedUnlocked.length > 0 ? trimmedUnlocked : ['stage_m1'],
    dailyEnergy: Math.max(30, life.dailyEnergy - 15),
    progressionRecords: {
      ...restProgression,
      inefficiencyPoints: residualPoints,
      consecutiveFailures: 0,
      historicalValidatedStageIds: Array.from(historicalSet).slice(0, 20),
      demotionHistory: [
        demotionEvent,
        ...(life.progressionRecords?.demotionHistory || []),
      ].slice(0, 30),
      stagePenalties: [
        penaltyNote,
        ...(life.progressionRecords?.stagePenalties || []),
      ].slice(0, 40),
      lastDemotionAlert: {
        id: demotionEvent.id,
        fromStageId: fromStage.id,
        toStageId: targetStage.id,
        tier: params.tier,
        reason: params.reason,
        createdAtIso: nowIso,
      },
    },
    journal: [journalEntry, ...life.journal].slice(0, 200),
  };

  return { nextLife, demotionEvent };
}
