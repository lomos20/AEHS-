import type { MemoryReviewItem, VirtualLifeState } from '../types/virtualLife.ts';

// ---------------------------------------------------------------------------
// 1. Intellectual Authorship Ledger (non-punitive transparency ledger)
// ---------------------------------------------------------------------------
export interface AuthorshipEntry {
  id: string;
  title: string;
  stageTitle: string;
  version: number;
  updatedAtIso: string;
  learnerContribution: string;
  aiAssistanceUsed: string;
  sourcesCited: string[];
  methodologyNote: string;
  oralDefenseQuestions: string[];
}

export function buildOralDefenseQuestions(params: {
  title: string;
  stageOrder: number;
  sourcesCited: string[];
}): string[] {
  if (params.stageOrder <= 6) {
    return [
      `Explique avec tes propres mots ce que tu as compris dans « ${params.title} ».`,
      'Comment as-tu trouvé ta réponse étape par étape ?',
    ];
  }
  if (params.stageOrder <= 10) {
    return [
      `Quelle est l’idée principale de « ${params.title} » et quel exemple concret l’illustre ?`,
      'Si l’un des chiffres changeait, que devrais-tu recalculer en premier ?',
      params.sourcesCited.length > 0
        ? `Pourquoi as-tu choisi la source « ${params.sourcesCited[0]} » ?`
        : 'Sur quelle leçon ou règle officielle appuies-tu ta réponse ?',
    ];
  }
  return [
    `Quelle problématique centrale résout « ${params.title} » et quelles en sont les hypothèses ?`,
    'Reproduis oralement le calcul ou le raisonnement clé sans relire l’aide de l’IA.',
    'Quelles sont les limites de ta conclusion et quel risque majeur dois-tu surveiller ?',
  ];
}

// ---------------------------------------------------------------------------
// 2. Academic Load Intelligence (balanced workload across courses & reviews)
// ---------------------------------------------------------------------------
export interface AcademicLoadAssessment {
  pendingReviewsCount: number;
  estimatedDailyMinutes: number;
  loadStatus: 'leger' | 'equilibre' | 'surcharge';
  recommendedDailySessions: number;
  recommendedReviewCap: number;
  guidanceMessage: string;
  priorityOrder: string[];
}

export function computeAcademicLoad(params: {
  life: VirtualLifeState;
  stageOrder: number;
  availableMinutesPerDay?: number;
  remainingSessionsInCourse: number;
}): AcademicLoadAssessment {
  const { life, stageOrder } = params;
  const budget = Math.max(10, params.availableMinutesPerDay ?? (stageOrder <= 3 ? 10 : stageOrder <= 6 ? 25 : 45));
  const pendingReviews = (life.memoryReviews || []).filter(
    (r: MemoryReviewItem) => r.nextReviewDay <= life.virtualDay
  );
  const failedMandatory = pendingReviews.filter(
    (r) => Boolean(r.highConfidenceMistake) || r.leitnerBox === 1
  ).length;

  const estReviewMin = pendingReviews.length * (stageOrder <= 3 ? 2 : 4);
  const estSessionMin = params.remainingSessionsInCourse > 0 ? (stageOrder <= 3 ? 8 : stageOrder <= 6 ? 15 : 22) : 0;
  const estimatedDailyMinutes = estReviewMin + estSessionMin;

  const ratio = estimatedDailyMinutes / budget;
  const loadStatus: AcademicLoadAssessment['loadStatus'] =
    ratio > 1.35 ? 'surcharge' : ratio >= 0.7 ? 'equilibre' : 'leger';

  const recommendedReviewCap =
    loadStatus === 'surcharge' ? Math.max(2, Math.min(4, Math.floor((budget * 0.55) / 4))) : Math.min(6, pendingReviews.length);
  const recommendedDailySessions =
    loadStatus === 'surcharge' && failedMandatory > 0 ? 0 : 1;

  const priorityOrder: string[] = [];
  if (failedMandatory > 0) {
    priorityOrder.push(`Remédiation prioritaire (${failedMandatory} révision(s) en attente après échec)`);
  }
  if (pendingReviews.length > 0) {
    priorityOrder.push(`Révisions espacées du jour (plafonnées à ${recommendedReviewCap} pour éviter la fatigue)`);
  }
  if (recommendedDailySessions > 0 && params.remainingSessionsInCourse > 0) {
    priorityOrder.push('1 séance principale du cours actuel (validation 5/6 sans blocage)');
  }
  priorityOrder.push('Application pratique courte (hors surcharge)');

  const guidanceMessage =
    loadStatus === 'surcharge'
      ? `Charge estimée (${estimatedDailyMinutes} min) supérieure à votre temps disponible (${budget} min). Les échéances officielles sont conservées, mais les révisions sont étalées sans épuisement.`
      : loadStatus === 'equilibre'
      ? `Charge réaliste et équilibrée (${estimatedDailyMinutes} min / ${budget} min disponibles).`
      : `Charge légère (${estimatedDailyMinutes} min / ${budget} min disponibles) : vous pouvez approfondir un cas pratique ou un exercice facultatif.`;

  return {
    pendingReviewsCount: pendingReviews.length,
    estimatedDailyMinutes,
    loadStatus,
    recommendedDailySessions,
    recommendedReviewCap,
    guidanceMessage,
    priorityOrder,
  };
}

// ---------------------------------------------------------------------------
// 3. Learning Re-Entry System (zero-loss restart after inactivity gap)
// ---------------------------------------------------------------------------
export interface ReEntryPlan {
  isReturningAfterGap: boolean;
  daysInactive: number;
  preservedCoursesCount: number;
  preservedSessionsCount: number;
  stepPlan: string[];
  disclaimer: string;
}

export function evaluateLearningReEntry(life: VirtualLifeState): ReEntryPlan {
  const parsedLastMs = life.lastRealDateKey
    ? new Date(`${life.lastRealDateKey}T00:00:00`).getTime()
    : Date.now();
  const lastMs = Number.isFinite(parsedLastMs) ? parsedLastMs : Date.now();
  const daysInactive = Math.max(0, Math.floor((Date.now() - lastMs) / (1000 * 60 * 60 * 24)));
  const isReturningAfterGap = daysInactive >= 7 && (life.completedSessionIds?.length || 0) > 0;

  return {
    isReturningAfterGap,
    daysInactive,
    preservedCoursesCount: life.completedCourseIds?.length || 0,
    preservedSessionsCount: life.completedSessionIds?.length || 0,
    stepPlan: [
      `Tous vos acquis AEHS (${life.completedSessionIds?.length || 0} séances, ${life.completedCourseIds?.length || 0} cours) restent intégralement conservés.`,
      '1. Mini-diagnostic de reprise (5 min) pour vérifier les automatismes clés.',
      '2. Révision ciblée des notions fragiles à J+1 avant de rouvrir un nouveau module.',
      '3. Reprise progressive : 1 micro-séance par jour pendant la première semaine.',
    ],
    disclaimer:
      'La conservation interne des acquis AEHS ne vaut pas équivalence académique officielle.',
  };
}
