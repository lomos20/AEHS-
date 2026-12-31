// AEHS Integrated Learning & Career Engine
// Unifie les 7 dimensions en un seul parcours cohérent et traçable :
// 1. Classes  2. Formations  3. Évaluations  4. Pratique  5. Projets  6. Stages  7. Certification & Récompenses

import { MASTER_TRAINING_PILLARS, type FormationPillar } from '../data/masterTrainingCatalog';
import {
  getGlobalFormationStats,
  getPillarCompletionStats,
  type FormationProgressState,
} from '../utils/formationProgression';
import type { VirtualLifeState } from '../types/virtualLife';

// ── 1) ÉTATS DE MAÎTRISE (6 états évolutifs) ─────────────────────────────────
export type MasteryState =
  | 'non_commencee'
  | 'en_apprentissage'
  | 'maitrise_provisoire'
  | 'maitrisee'
  | 'maitrise_durable'
  | 'a_reactiver';

export const MASTERY_STATE_META: Record<
  MasteryState,
  { label: string; shortDesc: string; rank: number }
> = {
  non_commencee: {
    label: 'Non commencée',
    shortDesc: 'Aucune activité démontrée sur cette compétence.',
    rank: 0,
  },
  en_apprentissage: {
    label: 'En apprentissage',
    shortDesc: 'Pratique ou cours engagé, preuves encore partielles.',
    rank: 1,
  },
  maitrise_provisoire: {
    label: 'Maîtrise provisoire',
    shortDesc: 'Premiers niveaux validés, à consolider dans la durée.',
    rank: 2,
  },
  maitrisee: {
    label: 'Maîtrisée',
    shortDesc: 'Seuil complet validé avec preuve vérifiable.',
    rank: 3,
  },
  maitrise_durable: {
    label: 'Maîtrise durable',
    shortDesc: 'Maîtrise confirmée dans le temps et transférée en pratique.',
    rank: 4,
  },
  a_reactiver: {
    label: 'À réactiver',
    shortDesc: 'Ancienne maîtrise à rafraîchir suite à une inactivité prolongée.',
    rank: 2,
  },
};

// ── 2) LES 3 MÉCANISMES DISTINCTS DE PROGRESSION ─────────────────────────────
export type ProgressionMechanism =
  | 'recul_pedagogique'
  | 'blocage_progression'
  | 'reorientation_academique';

export interface ProgressionRuleDescriptor {
  id: ProgressionMechanism;
  title: string;
  trigger: string;
  effect: string;
  preservesHistory: boolean;
}

export const PROGRESSION_MECHANISMS: ProgressionRuleDescriptor[] = [
  {
    id: 'recul_pedagogique',
    title: 'Recul pédagogique',
    trigger: 'Baisse durable des réussites sur un prérequis déjà validé ou absence prolongée.',
    effect: 'Propose une remise à niveau ciblée sur la compétence concernée sans supprimer le diplôme ou l’historique.',
    preservesHistory: true,
  },
  {
    id: 'blocage_progression',
    title: 'Blocage de progression',
    trigger: 'Tentative d’accès à un niveau supérieur sans prérequis de classe, de séquence ou de délai minimal.',
    effect: 'Suspend l’ouverture du palier suivant jusqu’à validation réelle des étapes manquantes.',
    preservesHistory: true,
  },
  {
    id: 'reorientation_academique',
    title: 'Réorientation académique',
    trigger: 'Profil de forces plus pertinent vers une autre filière ou objectif métier différent.',
    effect: 'Bascule le plan vers un parcours mieux adapté tout en conservant les acquis transversaux déjà démontrés.',
    preservesHistory: true,
  },
];

// ── 3) COMPETENCY GRAPH ENGINE ───────────────────────────────────────────────
export interface CompetencyNodeSnapshot {
  id: string;
  pillarCode: string;
  title: string;
  requiredStageOrder: number;
  helpsUnlockStageOrder: number;
  completedTiers: number;
  totalTiers: number;
  completionPct: number;
  activeStudyMinutes: number;
  hasDeliverableProof: boolean;
  state: MasteryState;
  simulatorTool: string;
}

const SIMULATOR_BY_PILLAR: Record<string, string> = {
  F01: 'Simulateur Word, Excel & PowerPoint',
  F02: 'Simulateur Comptabilité Sage & SYSCOHADA',
  F03: 'Atelier IA, Prompting & Productivité',
  F04: 'Terminal Termux, HTML/CSS & Python',
  F05: 'Studio Création, Canva & Réseaux',
  F06: 'Cabinet Droit, RH & Contrats',
  F07: 'Salle de Marché, Trading & Risque',
  F08: 'Labo Éloquence, Leadership & Entretien',
  F09: 'Atelier B2B, Vente & Négociation',
  F10: 'Studio Data, PowerBI & Cybersécurité',
  F11: 'Atelier Langues, Recherche & Culture',
  F12: 'Labo Projets, Innovation & Éthique',
};

// ── MASTERY EVIDENCE GATE (4 dimensions obligatoires pour maîtrise durable) ──
export type MasteryEvidenceDimension =
  | 'acquisition'
  | 'retention'
  | 'transfer'
  | 'autonomy';

export interface MasteryEvidence {
  id: string;
  competencyId: string;
  dimension: MasteryEvidenceDimension;
  activityId: string;
  assessmentId?: string;
  result: 'validated' | 'needs_review' | 'failed';
  evaluatedBy: string;
  evaluatorRole: 'tutor' | 'jury';
  rubricVersion: string;
  evidenceReference?: string;
  createdAt: number;
}

export interface MasteryDimensionCoverage {
  acquisition: boolean;
  retention: boolean;
  transfer: boolean;
  autonomy: boolean;
  missingDimensions: MasteryEvidenceDimension[];
  hasConflict: boolean;
}

export function evaluateMasteryDimensions(
  competencyId: string,
  evidences: MasteryEvidence[] = []
): MasteryDimensionCoverage {
  const relevant = evidences.filter((e) => e.competencyId === competencyId);
  const byDim: Record<MasteryEvidenceDimension, MasteryEvidence[]> = {
    acquisition: [],
    retention: [],
    transfer: [],
    autonomy: [],
  };
  for (const e of relevant) byDim[e.dimension].push(e);

  let hasConflict = false;
  const checkDim = (dim: MasteryEvidenceDimension): boolean => {
    const items = byDim[dim];
    const hasValid = items.some((i) => i.result === 'validated');
    const hasFail = items.some((i) => i.result === 'failed');
    if (hasValid && hasFail) hasConflict = true;
    return hasValid && !hasFail;
  };

  const acquisition = checkDim('acquisition');
  const retention = checkDim('retention');
  const transfer = checkDim('transfer');
  const autonomy = checkDim('autonomy');
  const missingDimensions: MasteryEvidenceDimension[] = [];
  if (!acquisition) missingDimensions.push('acquisition');
  if (!retention) missingDimensions.push('retention');
  if (!transfer) missingDimensions.push('transfer');
  if (!autonomy) missingDimensions.push('autonomy');

  return { acquisition, retention, transfer, autonomy, missingDimensions, hasConflict };
}

function evaluatePillarMastery(
  pillar: FormationPillar,
  progress: FormationProgressState,
  nowMs: number,
  evidences: MasteryEvidence[] = []
): {
  state: MasteryState;
  completed: number;
  total: number;
  pct: number;
  activeStudyMinutes: number;
  hasDeliverableProof: boolean;
  dimensionCoverage: MasteryDimensionCoverage;
} {
  const { completed, total, pct } = getPillarCompletionStats(pillar, progress);
  const studySeconds = pillar.tiers.reduce(
    (sum, t) => sum + (progress.studySecondsByTier[t.id] || 0),
    0
  );
  const activeStudyMinutes = Math.round(studySeconds / 60);
  const hasDeliverableProof = pillar.tiers.some((t) =>
    Boolean((progress.deliverableNotes[t.id] || '').trim().length >= 15)
  );
  const dimensionCoverage = evaluateMasteryDimensions(pillar.id, evidences);

  if (completed === 0 && studySeconds === 0 && !hasDeliverableProof && evidences.length === 0) {
    return {
      state: 'non_commencee',
      completed,
      total,
      pct,
      activeStudyMinutes,
      hasDeliverableProof,
      dimensionCoverage,
    };
  }

  const latestCompletionTs = pillar.tiers.reduce(
    (latest, t) => Math.max(latest, progress.tierCompletedAt[t.id] || 0),
    0
  );
  const daysSinceLastActivity =
    latestCompletionTs > 0 ? (nowMs - latestCompletionTs) / (1000 * 60 * 60 * 24) : 0;

  if (completed >= total && total > 0) {
    if (daysSinceLastActivity > 90) {
      return {
        state: 'a_reactiver',
        completed,
        total,
        pct,
        activeStudyMinutes,
        hasDeliverableProof,
        dimensionCoverage,
      };
    }
    // Le seul passage du temps + une note textuelle ne suffisent JAMAIS pour « maitrise_durable »
    // Il faut les 4 preuves vérifiables : acquisition, rétention, transfert et autonomie (sans conflit).
    const allFourVerified =
      dimensionCoverage.missingDimensions.length === 0 && !dimensionCoverage.hasConflict;
    if (allFourVerified && hasDeliverableProof) {
      return {
        state: 'maitrise_durable',
        completed,
        total,
        pct,
        activeStudyMinutes,
        hasDeliverableProof,
        dimensionCoverage,
      };
    }
    return {
      state: dimensionCoverage.hasConflict ? 'maitrise_provisoire' : 'maitrisee',
      completed,
      total,
      pct,
      activeStudyMinutes,
      hasDeliverableProof,
      dimensionCoverage,
    };
  }

  if (completed >= 1) {
    return {
      state: daysSinceLastActivity > 60 ? 'a_reactiver' : 'maitrise_provisoire',
      completed,
      total,
      pct,
      activeStudyMinutes,
      hasDeliverableProof,
      dimensionCoverage,
    };
  }

  return {
    state: 'en_apprentissage',
    completed,
    total,
    pct,
    activeStudyMinutes,
    hasDeliverableProof,
    dimensionCoverage,
  };
}

export const CompetencyGraphEngine = {
  buildNodes(
    progress: FormationProgressState,
    nowMs = Date.now(),
    evidences: MasteryEvidence[] = []
  ): CompetencyNodeSnapshot[] {
    return MASTER_TRAINING_PILLARS.map((pillar) => {
      const m = evaluatePillarMastery(pillar, progress, nowMs, evidences);
      const minStage = pillar.tiers[0]?.minStageOrder ?? 1;
      return {
        id: pillar.id,
        pillarCode: pillar.code,
        title: pillar.title,
        requiredStageOrder: minStage,
        helpsUnlockStageOrder: pillar.helpsUnlockStageOrder,
        completedTiers: m.completed,
        totalTiers: m.total,
        completionPct: m.pct,
        activeStudyMinutes: m.activeStudyMinutes,
        hasDeliverableProof: m.hasDeliverableProof,
        state: m.state,
        simulatorTool: SIMULATOR_BY_PILLAR[pillar.id] || 'Atelier Virtuel AEHS',
      };
    });
  },
  evaluatePillarMastery,
  evaluateMasteryDimensions,
};

// ── 4) ADAPTIVE ASSESSMENT ENGINE (anti-biais de longueur) ───────────────────
export interface McqBiasAuditItem {
  options: string[];
  correctIndex: number;
}

export interface McqBiasAuditResult {
  total: number;
  longestIsCorrectCount: number;
  longestIsCorrectPct: number;
  flagged: boolean;
  message: string;
}

export const AdaptiveAssessmentEngine = {
  /**
   * Mesure la fréquence à laquelle l'option la plus longue est la bonne réponse.
   * Un seuil > 35 % signale un biais exploitable par devinette.
   */
  auditLongestOptionBias(items: McqBiasAuditItem[], targetMaxPct = 35): McqBiasAuditResult {
    const valid = items.filter((it) => Array.isArray(it.options) && it.options.length >= 2);
    if (valid.length === 0) {
      return {
        total: 0,
        longestIsCorrectCount: 0,
        longestIsCorrectPct: 0,
        flagged: false,
        message: 'Aucune question à analyser.',
      };
    }
    let longestIsCorrectCount = 0;
    for (const item of valid) {
      const lengths = item.options.map((opt) => String(opt || '').trim().length);
      const maxLen = Math.max(...lengths);
      const correctLen = lengths[item.correctIndex] ?? -1;
      // Only flag strictly longest option (ties do not leak uniquely)
      const isUniqueLongest =
        correctLen === maxLen && lengths.filter((len) => len === maxLen).length === 1;
      if (isUniqueLongest) longestIsCorrectCount += 1;
    }
    const pct = Math.round((longestIsCorrectCount / valid.length) * 1000) / 10;
    const flagged = pct > targetMaxPct;
    return {
      total: valid.length,
      longestIsCorrectCount,
      longestIsCorrectPct: pct,
      flagged,
      message: flagged
        ? `Biais détecté (${pct} % > ${targetMaxPct} %) : enrichir les distracteurs courts.`
        : `Distribution équilibrée (${pct} % ≤ ${targetMaxPct} %).`,
    };
  },

  /**
   * Mélange déterministe des options de QCM selon un identifiant de graine afin
   * d'éviter que la bonne réponse reste fixée à la même position.
   */
  buildBalancedMcqOrder(optionCount: number, seed: string): number[] {
    const order = Array.from({ length: Math.max(0, optionCount) }, (_, idx) => idx);
    let hash = 0;
    for (let i = 0; i < seed.length; i += 1) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    for (let i = order.length - 1; i > 0; i -= 1) {
      hash = (hash * 1664525 + 1013904223) >>> 0;
      const j = hash % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  },
};

// ── 5) PRACTICAL MISSION ENGINE ──────────────────────────────────────────────
export interface PracticalMissionLink {
  pillarId: string;
  pillarTitle: string;
  simulatorTool: string;
  requiredStageOrder: number;
  status: 'disponible' | 'verrouille_palier' | 'valide';
}

export const PracticalMissionEngine = {
  listMissionsForStage(
    currentStageOrder: number,
    progress: FormationProgressState
  ): PracticalMissionLink[] {
    return CompetencyGraphEngine.buildNodes(progress).map((node) => ({
      pillarId: node.id,
      pillarTitle: node.title,
      simulatorTool: node.simulatorTool,
      requiredStageOrder: node.requiredStageOrder,
      status:
        node.state === 'maitrisee' || node.state === 'maitrise_durable'
          ? 'valide'
          : currentStageOrder >= node.requiredStageOrder
          ? 'disponible'
          : 'verrouille_palier',
    }));
  },
};

// ── 6) PROJECT LIFECYCLE ENGINE (Preuves & paternité) ────────────────────────
export interface ContributionLedgerSummary {
  totalDeliverablesWithProof: number;
  aiAssistanceDeclaredRule: string;
  versioningRule: string;
  status: 'conforme' | 'en_attente_preuves';
}

export const ProjectLifecycleEngine = {
  summarizeDeliverableProofs(progress: FormationProgressState): ContributionLedgerSummary {
    const entries = Object.values(progress.deliverableNotes).filter(
      (note) => typeof note === 'string' && note.trim().length >= 15
    );
    return {
      totalDeliverablesWithProof: entries.length,
      aiAssistanceDeclaredRule:
        'Chaque livrable distingue le travail personnel de l’apprenant, l’aide IA éventuelle et les sources citées.',
      versioningRule: 'Les révisions successives sont conservées en historique horodaté non destructif.',
      status: entries.length > 0 ? 'conforme' : 'en_attente_preuves',
    };
  },
};

// ── 7) INTERNSHIP & CAREER ENGINE (Simulé vs Réel) ───────────────────────────
export interface InternshipEligibilitySnapshot {
  eligibleSimulated: boolean;
  eligibleRealExternal: boolean;
  completedPillars: number;
  verifiedProofs: number;
  natureNotice: string;
  nextStepHint: string;
}

export const InternshipCareerEngine = {
  evaluateEligibility(
    currentStageOrder: number,
    progress: FormationProgressState
  ): InternshipEligibilitySnapshot {
    const stats = getGlobalFormationStats(progress);
    const proofCount = ProjectLifecycleEngine.summarizeDeliverableProofs(progress).totalDeliverablesWithProof;
    const eligibleSimulated = currentStageOrder >= 6 || stats.completedTiers >= 2;
    const eligibleRealExternal = currentStageOrder >= 13 && stats.completedPillars >= 2 && proofCount >= 2;

    return {
      eligibleSimulated,
      eligibleRealExternal,
      completedPillars: stats.completedPillars,
      verifiedProofs: proofCount,
      natureNotice:
        'Un stage simulé AEHS est un entraînement encadré. Il n’est jamais présenté comme une expérience salariée chez un employeur réel.',
      nextStepHint: eligibleRealExternal
        ? 'Profil prêt pour une recommandation de stage externe partenaire (sous réserve d’accord de l’entreprise).'
        : !eligibleSimulated
        ? 'Atteignez le Palier 6 ou validez 2 niveaux pratiques pour ouvrir les stages simulés guidés.'
        : 'Complétez 2 pôles complets + 2 livrables documentés et atteignez le Palier 13 pour le dossier de stage externe.',
    };
  },
};

// ── 8) UNIFIED REWARD ENGINE (XP ≠ AC, gel 0 AC, anti-passivité) ─────────────
export interface RewardEligibilityCheck {
  allowed: boolean;
  xpAmount: number;
  acAmount: 0; // Gel pré-monétisation strict
  reason: string;
  idempotencyKey: string;
}

export const UnifiedRewardEngine = {
  evaluateEvent(params: {
    eventType: 'passive_view' | 'quiz_passed' | 'deliverable_submitted' | 'tier_completed';
    refId: string;
    scorePct?: number;
    existingKeys?: string[];
  }): RewardEligibilityCheck {
    const key = `${params.eventType}:${params.refId}`;
    if (params.existingKeys?.includes(key)) {
      return {
        allowed: false,
        xpAmount: 0,
        acAmount: 0,
        reason: 'Événement déjà crédité (protection anti-doublon active).',
        idempotencyKey: key,
      };
    }
    if (params.eventType === 'passive_view') {
      return {
        allowed: false,
        xpAmount: 0,
        acAmount: 0,
        reason: 'Le temps d’écran passif ou la simple ouverture d’un cours ne génère aucun XP ni AC.',
        idempotencyKey: key,
      };
    }
    const score = typeof params.scorePct === 'number' ? params.scorePct : 0;
    if (params.eventType === 'quiz_passed' && score < 60) {
      return {
        allowed: false,
        xpAmount: 0,
        acAmount: 0,
        reason: 'Seuil minimal de 60 % non atteint pour créditer la validation.',
        idempotencyKey: key,
      };
    }
    const xpMap: Record<Exclude<typeof params.eventType, 'passive_view'>, number> = {
      quiz_passed: 40,
      deliverable_submitted: 65,
      tier_completed: 120,
    };
    return {
      allowed: true,
      xpAmount: xpMap[params.eventType],
      acAmount: 0,
      reason: 'XP pédagogique éligible. Solde AC maintenu à 0 AC (gel pré-monétisation actif).',
      idempotencyKey: key,
    };
  },
};

// ── 9) INTEGRATED LEARNING ENGINE (Passeport unifié 7 dimensions) ────────────
export interface DimensionSummary {
  id: 'classes' | 'formations' | 'questions' | 'pratique' | 'projets' | 'stages' | 'certification';
  order: number;
  title: string;
  metricLabel: string;
  progressPct: number;
  detail: string;
}

export interface DigitalSkillsPassport {
  generatedAtIso: string;
  currentStageOrder: number;
  xpTotal: number;
  acFrozenBalance: 0;
  overallReadinessPct: number;
  dimensions: DimensionSummary[];
  competencies: CompetencyNodeSnapshot[];
  contributionLedger: ContributionLedgerSummary;
  internship: InternshipEligibilitySnapshot;
  masteryCounts: Record<MasteryState, number>;
}

export const IntegratedLearningEngine = {
  buildPassport(
    life: VirtualLifeState,
    currentStageOrder: number,
    formationProgress: FormationProgressState
  ): DigitalSkillsPassport {
    const formationStats = getGlobalFormationStats(formationProgress);
    const competencies = CompetencyGraphEngine.buildNodes(formationProgress);
    const contributionLedger = ProjectLifecycleEngine.summarizeDeliverableProofs(formationProgress);
    const internship = InternshipCareerEngine.evaluateEligibility(currentStageOrder, formationProgress);

    const masteryCounts: Record<MasteryState, number> = {
      non_commencee: 0,
      en_apprentissage: 0,
      maitrise_provisoire: 0,
      maitrisee: 0,
      maitrise_durable: 0,
      a_reactiver: 0,
    };
    for (const c of competencies) masteryCounts[c.state] += 1;

    const totalSessionsDone = Math.max(0, life.completedSessionIds?.length || 0);
    const classPct = Math.min(100, Math.round((currentStageOrder / 16) * 100));
    const questionCount = Math.max(
      0,
      (life.weeklyQuizzesCompleted || 0) + (life.weeklyQuizHistory?.length || 0)
    );
    const practiceMinutes = competencies.reduce((sum, c) => sum + c.activeStudyMinutes, 0);
    const practicePct = Math.min(100, Math.round((practiceMinutes / 240) * 100));
    const projectPct = Math.min(100, Math.round((contributionLedger.totalDeliverablesWithProof / 6) * 100));
    const stagePct = internship.eligibleRealExternal
      ? 100
      : internship.eligibleSimulated
      ? 55
      : Math.min(40, Math.round((currentStageOrder / 6) * 40));
    const certPct = Math.round(
      ((masteryCounts.maitrisee + masteryCounts.maitrise_durable) / Math.max(1, competencies.length)) * 100
    );

    const xpTotal = Math.max(0, life.xpPoints || 0);

    const dimensions: DimensionSummary[] = [
      {
        id: 'classes',
        order: 1,
        title: 'Classes',
        metricLabel: `Palier ${currentStageOrder}/16`,
        progressPct: classPct,
        detail: `${totalSessionsDone} session${totalSessionsDone > 1 ? 's' : ''} académique${totalSessionsDone > 1 ? 's' : ''} validée${totalSessionsDone > 1 ? 's' : ''}.`,
      },
      {
        id: 'formations',
        order: 2,
        title: 'Formations A→Z',
        metricLabel: `${formationStats.completedTiers}/${formationStats.totalTiers} niveaux`,
        progressPct: formationStats.pct,
        detail: `${formationStats.completedPillars}/${formationStats.totalPillars} pôles métiers entièrement complétés.`,
      },
      {
        id: 'questions',
        order: 3,
        title: 'Questions & Évaluations',
        metricLabel: `${questionCount} bilan${questionCount > 1 ? 's' : ''}`,
        progressPct: Math.min(100, Math.round((questionCount / 20) * 100)),
        detail: 'Évaluations reliées aux compétences avec correction anti-biais de longueur.',
      },
      {
        id: 'pratique',
        order: 4,
        title: 'Pratique & Simulateurs',
        metricLabel: `${practiceMinutes} min`,
        progressPct: practicePct,
        detail: 'Temps actif réel sur la machine virtuelle et les 10 outils intégrés.',
      },
      {
        id: 'projets',
        order: 5,
        title: 'Projets & Preuves',
        metricLabel: `${contributionLedger.totalDeliverablesWithProof} preuve${contributionLedger.totalDeliverablesWithProof > 1 ? 's' : ''}`,
        progressPct: projectPct,
        detail: 'Livrables documentés avec registre de contribution personnelle vs IA.',
      },
      {
        id: 'stages',
        order: 6,
        title: 'Stages (simulés / réels)',
        metricLabel: internship.eligibleRealExternal
          ? 'Prêt externe'
          : internship.eligibleSimulated
          ? 'Simulé ouvert'
          : 'En préparation',
        progressPct: stagePct,
        detail: internship.eligibleRealExternal
          ? 'Éligible à un dossier partenaire (externe) ou stage simulé avancé.'
          : internship.eligibleSimulated
          ? 'Stages simulés encadrés ouverts (non présentés comme emploi réel).'
          : 'Déblocage dès le Palier 6 ou 2 niveaux pratiques validés.',
      },
      {
        id: 'certification',
        order: 7,
        title: 'Certification & Récompenses',
        metricLabel: `${xpTotal} XP · 0 AC`,
        progressPct: certPct,
        detail: 'XP d’effort séparé des AEHS Coins (gelés à 0 AC avant monétisation légale).',
      },
    ];

    const overallReadinessPct = Math.round(
      dimensions.reduce((sum, d) => sum + d.progressPct, 0) / dimensions.length
    );

    return {
      generatedAtIso: new Date().toISOString(),
      currentStageOrder,
      xpTotal,
      acFrozenBalance: 0,
      overallReadinessPct,
      dimensions,
      competencies,
      contributionLedger,
      internship,
      masteryCounts,
    };
  },
};

// ── 10) ASSESSMENT DECISION CONTRACT (9 dimensions, déterministe) ────────────
export type AssessmentPurpose =
  | 'diagnostic'
  | 'formative'
  | 'certificative'
  | 'transfer';

export interface AssessmentDecisionContract {
  id: string;
  assessmentId: string;
  purpose: AssessmentPurpose;
  competencyIds: string[];
  conditions: {
    allowedAssistance: string[];
    requiredEvidence: string[];
  };
  authorizedDecisions: string[];
  prohibitedDecisions: string[];
  interpretationRules: {
    criteriaVersion: string;
    uncertaintyPolicy: string;
    appealEnabled: boolean;
  };
  version: number;
}

export const AssessmentDecisionContractEngine = {
  evaluateDecisionPermission(
    contract: AssessmentDecisionContract,
    requestedDecision:
      | 'adapt_path'
      | 'remediate'
      | 'record_formative_evidence'
      | 'validate_course'
      | 'certify_competency'
      | 'record_transfer_evidence'
  ): { allowed: boolean; reason: string } {
    if (contract.prohibitedDecisions.includes(requestedDecision)) {
      return {
        allowed: false,
        reason: `Décision "${requestedDecision}" explicitement interdite par le contrat (${contract.id} v${contract.version}).`,
      };
    }
    if (
      contract.purpose === 'formative' &&
      (requestedDecision === 'validate_course' || requestedDecision === 'certify_competency')
    ) {
      return {
        allowed: false,
        reason: 'Une évaluation formative ne peut jamais valider définitivement un cours ni certifier une compétence seule.',
      };
    }
    if (
      contract.purpose === 'diagnostic' &&
      (requestedDecision === 'validate_course' || requestedDecision === 'certify_competency')
    ) {
      return {
        allowed: false,
        reason: 'Une évaluation diagnostique sert uniquement à situer et adapter le parcours.',
      };
    }
    const allowed = contract.authorizedDecisions.includes(requestedDecision);
    return {
      allowed,
      reason: allowed
        ? `Décision "${requestedDecision}" autorisée par le contrat ${contract.id} v${contract.version}.`
        : `Décision "${requestedDecision}" non prévue dans la liste autorisée du contrat.`,
    };
  },
};

// ── 11) EVIDENCE SUFFICIENCY GATE & CONFLICT RESOLUTION ──────────────────────
export type EvidenceSufficiencyStatus = 'sufficient' | 'insufficient' | 'conflicting';

export type EvidenceReconciliationStatus =
  | 'convergent'
  | 'conflicting'
  | 'insufficient'
  | 'non_comparable';

export interface EvidenceReconciliation {
  competencyId: string;
  status: EvidenceReconciliationStatus;
  evidenceIds: string[];
  conflictReason?: string;
  nextAction: 'continue' | 'diagnostic' | 'remediation' | 'reassessment';
  ruleVersion: string;
  createdAt: number;
}

export const EvidenceSufficiencyEngine = {
  checkSufficiency(
    competencyId: string,
    evidences: MasteryEvidence[],
    requiredDimensions: MasteryEvidenceDimension[] = ['acquisition', 'autonomy']
  ): {
    status: EvidenceSufficiencyStatus;
    missingDimensions: MasteryEvidenceDimension[];
    reason: string;
  } {
    const relevant = evidences.filter((e) => e.competencyId === competencyId);
    const coverage = evaluateMasteryDimensions(competencyId, relevant);
    if (coverage.hasConflict) {
      return {
        status: 'conflicting',
        missingDimensions: coverage.missingDimensions,
        reason: 'Des preuves contradictoires ont été détectées : suspension de validation jusqu’à réexamen.',
      };
    }
    const missing = requiredDimensions.filter((d) => !coverage[d]);
    if (missing.length > 0) {
      return {
        status: 'insufficient',
        missingDimensions: missing,
        reason: `Preuves encore insuffisantes (dimensions attendues : ${missing.join(', ')}). L’absence de preuve n’est pas un constat d’incompétence.`,
      };
    }
    return {
      status: 'sufficient',
      missingDimensions: [],
      reason: 'Preuves pertinentes, cohérentes et suffisantes pour la décision demandée.',
    };
  },

  reconcile(
    competencyId: string,
    observations: Array<{
      evidenceId: string;
      scorePct: number;
      assisted: boolean;
      difficulty: 'basic' | 'standard' | 'advanced';
      nature: 'restitution' | 'application' | 'transfer';
      timestamp: number;
    }>
  ): EvidenceReconciliation {
    const now = Date.now();
    if (observations.length < 2) {
      return {
        competencyId,
        status: 'insufficient',
        evidenceIds: observations.map((o) => o.evidenceId),
        nextAction: 'diagnostic',
        ruleVersion: 'reconcile-v1',
        createdAt: now,
      };
    }
    const comparableGroups = new Map<string, typeof observations>();
    for (const obs of observations) {
      const key = `${obs.difficulty}|${obs.nature}|${obs.assisted ? 'A' : 'I'}`;
      const list = comparableGroups.get(key) || [];
      list.push(obs);
      comparableGroups.set(key, list);
    }
    let hasComparablePair = false;
    for (const group of comparableGroups.values()) {
      if (group.length >= 2) {
        hasComparablePair = true;
        const scores = group.map((g) => g.scorePct);
        const spread = Math.max(...scores) - Math.min(...scores);
        if (spread >= 35) {
          return {
            competencyId,
            status: 'conflicting',
            evidenceIds: observations.map((o) => o.evidenceId),
            conflictReason: `Écart important (${spread} pts) entre deux épreuves comparables.`,
            nextAction: 'reassessment',
            ruleVersion: 'reconcile-v1',
            createdAt: now,
          };
        }
      }
    }
    if (!hasComparablePair) {
      return {
        competencyId,
        status: 'non_comparable',
        evidenceIds: observations.map((o) => o.evidenceId),
        conflictReason: 'Conditions d’assistance ou de difficulté trop différentes pour une moyenne directe.',
        nextAction: 'diagnostic',
        ruleVersion: 'reconcile-v1',
        createdAt: now,
      };
    }
    return {
      competencyId,
      status: 'convergent',
      evidenceIds: observations.map((o) => o.evidenceId),
      nextAction: 'continue',
      ruleVersion: 'reconcile-v1',
      createdAt: now,
    };
  },
};

// ── 12) FEEDBACK ENACTMENT, QUALITY AUDIT, SCAFFOLDING & KNOWLEDGE BOUNDARY ──
export interface FeedbackAction {
  id: string;
  learnerId: string;
  competencyId: string;
  originalEvidenceId: string;
  feedbackId: string;
  actionType: 'revision' | 'targeted_exercise' | 'new_application' | 'explanation';
  status: 'pending' | 'in_progress' | 'submitted' | 'verified' | 'partially_resolved';
  resultingEvidenceId?: string;
  createdAt: number;
  updatedAt: number;
}

export interface FeedbackQualityAuditResult {
  exactitude: boolean;
  precision: boolean;
  comprehensibility: boolean;
  actionability: boolean;
  traceability: boolean;
  acceptableForRemediation: boolean;
  missingCriteria: string[];
}

export function auditFeedbackQuality(input: {
  matchesReference: boolean;
  identifiesSpecificError: boolean;
  adaptedToStageLevel: boolean;
  givesNextActionStep: boolean;
  linkedCompetencyOrCriteria: boolean;
}): FeedbackQualityAuditResult {
  const missingCriteria: string[] = [];
  if (!input.matchesReference) missingCriteria.push('exactitude');
  if (!input.identifiesSpecificError) missingCriteria.push('precision');
  if (!input.adaptedToStageLevel) missingCriteria.push('comprehensibility');
  if (!input.givesNextActionStep) missingCriteria.push('actionability');
  if (!input.linkedCompetencyOrCriteria) missingCriteria.push('traceability');
  return {
    exactitude: input.matchesReference,
    precision: input.identifiesSpecificError,
    comprehensibility: input.adaptedToStageLevel,
    actionability: input.givesNextActionStep,
    traceability: input.linkedCompetencyOrCriteria,
    acceptableForRemediation: missingCriteria.length === 0,
    missingCriteria,
  };
}

export function resolveFeedbackActionStatus(action: FeedbackAction): FeedbackAction['status'] {
  if (!action.resultingEvidenceId && (action.status === 'verified' || action.status === 'partially_resolved')) {
    return 'pending'; // Une tâche sans nouvelle preuve ne peut jamais être marquée résolue
  }
  return action.status;
}

export type AssistanceLevel = 1 | 2 | 3 | 4;

export interface ScaffoldingEvent {
  learnerId: string;
  competencyId: string;
  activityId: string;
  assistanceLevel: AssistanceLevel;
  action: 'hint_requested' | 'hint_used' | 'task_completed' | 'independent_recovery';
  assistanceUsed: boolean;
  timestamp: number;
  ruleVersion: string;
}

export const ProgressiveScaffoldingEngine = {
  LABELS: {
    1: 'Explication complète guidée',
    2: 'Indice ciblé (sans solution)',
    3: 'Question de réflexion socratique',
    4: 'Autonomie complète',
  } as Record<AssistanceLevel, string>,

  suggestNextLevel(current: AssistanceLevel, recentOutcomes: Array<{ success: boolean; assisted: boolean }>): AssistanceLevel {
    const tail = recentOutcomes.slice(-3);
    if (tail.length === 0) return current;
    const failures = tail.filter((t) => !t.success).length;
    if (failures >= 2) {
      return Math.max(1, current - 1) as AssistanceLevel; // Retour réversible à plus de soutien
    }
    const cleanSuccesses = tail.filter((t) => t.success).length;
    if (cleanSuccesses >= 2 && tail[tail.length - 1]?.success) {
      return Math.min(4, current + 1) as AssistanceLevel;
    }
    return current;
  },
};

export type KnowledgeBoundaryType =
  | 'missing_knowledge'
  | 'insufficient_comprehension'
  | 'weak_procedure'
  | 'wrong_method_choice'
  | 'insufficient_transfer'
  | 'insufficient_autonomy';

export const KNOWLEDGE_BOUNDARY_REMEDIATION: Record<
  KnowledgeBoundaryType,
  { label: string; remediation: string }
> = {
  missing_knowledge: {
    label: 'Connaissance manquante',
    remediation: 'Réenseignement ciblé du concept fondamental avec fiche synthétique.',
  },
  insufficient_comprehension: {
    label: 'Compréhension insuffisante',
    remediation: 'Nouvelle explication imagée accompagnée d’un exemple et contre-exemple.',
  },
  weak_procedure: {
    label: 'Procédure mal maîtrisée',
    remediation: 'Série d’exercices gradués pas-à-pas avec vérification d’étape.',
  },
  wrong_method_choice: {
    label: 'Mauvais choix de méthode',
    remediation: 'Comparaison guidée de situations proches pour choisir le bon outil.',
  },
  insufficient_transfer: {
    label: 'Transfert insuffisant',
    remediation: 'Mise en situation inédite différente de l’exemple du cours.',
  },
  insufficient_autonomy: {
    label: 'Autonomie insuffisante',
    remediation: 'Retrait progressif de l’assistance (indices puis question socratique).',
  },
};
