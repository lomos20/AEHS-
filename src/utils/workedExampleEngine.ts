/**
 * Moteur unifié d'exemples résolus (Worked Examples) avec fading progressif (0/1/2),
 * mode inversé, clinique d'erreur (contrastif) et variantes de transfert RDC.
 */

export type ExampleFadeLevel = 0 | 1 | 2; // 0 = complet, 1 = partiel, 2 = autonome
export type WorkedExampleMode =
  | 'progressive'
  | 'reversed'
  | 'contrastive'
  | 'transfer';

export interface WorkedExampleStep {
  order: number;
  instruction: string;
  solution: string;
  explanation: string;
  maskedAtFade?: ExampleFadeLevel;
}

export interface UnifiedWorkedExample {
  id: string;
  competencyId: string;
  title: string;
  mode: WorkedExampleMode;
  contextLabel: string;
  steps: WorkedExampleStep[];
  commonMistake: string;
  correctAlternative: string;
  transferPrompt: string;
}

export interface CompetencyScaffoldingState {
  competencyId: string;
  currentFadeLevel: ExampleFadeLevel;
  consecutiveSuccesses: number;
  recentErrors: number;
  recommendedAction: 'hint' | 'review_example' | 'alternate_explanation' | 'transfer';
}

export function computeNextScaffoldingState(
  prev: CompetencyScaffoldingState | undefined,
  competencyId: string,
  succeeded: boolean
): CompetencyScaffoldingState {
  const base: CompetencyScaffoldingState = prev || {
    competencyId,
    currentFadeLevel: 0,
    consecutiveSuccesses: 0,
    recentErrors: 0,
    recommendedAction: 'review_example',
  };

  if (succeeded) {
    const nextSucc = base.consecutiveSuccesses + 1;
    const nextFade: ExampleFadeLevel =
      nextSucc >= 3 ? 2 : nextSucc >= 1 ? 1 : base.currentFadeLevel;
    return {
      competencyId,
      currentFadeLevel: nextFade,
      consecutiveSuccesses: nextSucc,
      recentErrors: 0,
      recommendedAction: nextFade === 2 ? 'transfer' : 'hint',
    };
  }

  const nextErr = base.recentErrors + 1;
  const nextFade: ExampleFadeLevel =
    nextErr >= 2 ? 0 : (Math.max(0, base.currentFadeLevel - 1) as ExampleFadeLevel);
  const recommendedAction: CompetencyScaffoldingState['recommendedAction'] =
    nextErr === 1
      ? 'hint'
      : nextErr === 2
      ? 'review_example'
      : 'alternate_explanation';

  return {
    competencyId,
    currentFadeLevel: nextFade,
    consecutiveSuccesses: 0,
    recentErrors: nextErr,
    recommendedAction,
  };
}

export function buildWorkedExampleFromTopic(params: {
  id: string;
  competencyId: string;
  title: string;
  conceptSummary: string;
  mode: WorkedExampleMode;
  locationContext?: string;
}): UnifiedWorkedExample {
  const loc = params.locationContext || 'Kinshasa (PME fictive)';
  const baseSteps: WorkedExampleStep[] = [
    {
      order: 1,
      instruction: 'Identifier exactement les données utiles et l’objectif',
      solution: `Contexte ${loc} : isoler les grandeurs vérifiables et la règle applicable (${params.title}).`,
      explanation: 'Séparer les faits donnés des informations secondaires évite 50 % des erreurs de méthode.',
      maskedAtFade: 2,
    },
    {
      order: 2,
      instruction: 'Appliquer la méthode ou la formule étape par étape',
      solution: 'Poser le raisonnement intermédiaire avant tout calcul final et vérifier les unités.',
      explanation: params.conceptSummary.slice(0, 220) || 'Appliquer rigoureusement le principe étudié.',
      maskedAtFade: 1,
    },
    {
      order: 3,
      instruction: 'Contrôler la cohérence et formuler une conclusion claire',
      solution: 'Recouper l’ordre de grandeur, justifier le choix retenu et signaler la limite principale.',
      explanation: 'Une réponse professionnelle associe toujours résultat exact et justification vérifiable.',
      maskedAtFade: 1,
    },
  ];

  const steps = params.mode === 'reversed' ? [...baseSteps].reverse() : baseSteps;

  return {
    id: `wex_${params.id}_${params.mode}`,
    competencyId: params.competencyId,
    title: params.title,
    mode: params.mode,
    contextLabel: loc,
    steps,
    commonMistake: 'Confondre deux grandeurs voisines (ex. chiffre d’affaires et bénéfice, ou montant HT et TTC) ou sauter l’étape de vérification.',
    correctAlternative: 'Nommer explicitement chaque grandeur, écrire la formule complète puis contrôler l’unité et le signe.',
    transferPrompt: `Transférez cette même méthode à un nouveau secteur (ex. coopérative agricole à Lubumbashi ou transport fluvial à Kisangani) sans copier les valeurs initiales.`,
  };
}

/**
 * Détecte automatiquement le budget de révision adapté d'après l'usage réel et la présence,
 * sans demander à l'utilisateur de choisir une durée manuellement (§12.7 △).
 */
export function detectAutomaticRevisionBudgetMinutes(params: {
  dueReviewsCount: number;
  recentSessionMinutesAvg: number;
  daysSinceLastActive: number;
}): { minutes: 5 | 10 | 20 | 30 | 45; rationale: string } {
  const avg = Math.max(3, Math.round(params.recentSessionMinutesAvg || 10));
  if (params.daysSinceLastActive >= 5 || params.dueReviewsCount === 0) {
    return {
      minutes: 5,
      rationale: 'Reprise douce automatique (5 min) détectée après une pause ou peu de révisions échues.',
    };
  }
  if (params.dueReviewsCount >= 12 && avg >= 25) {
    return {
      minutes: 30,
      rationale: 'Budget automatique 30 min aligné sur votre rythme habituel et le volume de notions à consolider.',
    };
  }
  if (params.dueReviewsCount >= 8 && avg >= 18) {
    return {
      minutes: 20,
      rationale: 'Budget automatique 20 min calculé d’après votre présence régulière.',
    };
  }
  return {
    minutes: 10,
    rationale: 'Budget automatique 10 min adapté à votre fréquence de connexion actuelle.',
  };
}
