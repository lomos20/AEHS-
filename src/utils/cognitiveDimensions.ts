import type { AcademicStage } from '../data/curriculumTypes';

/**
 * AEHS — Cadre d'évaluation sur 5 dimensions cognitives
 * Adapté progressivement aux 16 paliers (maternelle → doctorat & exécutif)
 * sans imposer un barème identique ni modifier les conditions de passage existantes.
 */

export type CognitiveDimensionId =
  | 'connaissance'
  | 'comprehension'
  | 'application'
  | 'analyse'
  | 'creation_decision';

export type CognitiveBandId =
  | 'maternelle'
  | 'primaire'
  | 'secondaire'
  | 'superieur'
  | 'doctorat'
  | 'executif';

export interface CognitiveDimensionDescriptor {
  id: CognitiveDimensionId;
  order: 1 | 2 | 3 | 4 | 5;
  label: string;
  bandObjective: string;
  verbs: string[];
  targetWeightPct: number;
}

export interface CognitiveDimensionScore {
  id: CognitiveDimensionId;
  label: string;
  bandObjective: string;
  scorePct: number;
  attempts: number;
  hits: number;
  targetWeightPct: number;
  status: 'a_decouvrir' | 'en_cours' | 'consolide';
}

export function resolveCognitiveBand(stage: Pick<AcademicStage, 'id' | 'category' | 'order'>): CognitiveBandId {
  if (stage.id === 'stage_pro' || stage.order >= 16) return 'executif';
  if (stage.id === 'stage_doc' || stage.order === 15) return 'doctorat';
  if (stage.category === 'universite' || stage.order >= 11) {
    return 'superieur';
  }
  if (stage.category === 'secondaire' || stage.order >= 7) {
    return 'secondaire';
  }
  if (stage.category === 'primaire' || stage.order >= 4) {
    return 'primaire';
  }
  return 'maternelle';
}

export const COGNITIVE_BAND_LABELS: Record<CognitiveBandId, string> = {
  maternelle: 'Maternelle (observer & nommer)',
  primaire: 'Primaire (comprendre & résoudre)',
  secondaire: 'Secondaire (analyser & argumenter)',
  superieur: 'Supérieur (appliquer & structurer)',
  doctorat: 'Doctorat (recherche & critique)',
  executif: 'Exécutif (stratégie & décision)',
};

const DIMENSION_TITLES: Record<CognitiveDimensionId, string> = {
  connaissance: 'Connaissance',
  comprehension: 'Compréhension',
  application: 'Application',
  analyse: 'Analyse',
  creation_decision: 'Création & Décision',
};

const BAND_CONFIG: Record<
  CognitiveBandId,
  Record<CognitiveDimensionId, { objective: string; verbs: string[]; weight: number }>
> = {
  maternelle: {
    connaissance: {
      objective: 'Reconnaître et nommer les repères essentiels',
      verbs: ['observer', 'reconnaître', 'nommer'],
      weight: 30,
    },
    comprehension: {
      objective: 'Expliquer simplement avec ses mots ou un geste',
      verbs: ['associer', 'décrire', 'expliquer simplement'],
      weight: 30,
    },
    application: {
      objective: 'Réutiliser la notion dans un jeu ou un exemple concret',
      verbs: ['montrer', 'classer', 'trier'],
      weight: 25,
    },
    analyse: {
      objective: 'Repérer ce qui est pareil ou différent',
      verbs: ['comparer', 'repérer'],
      weight: 10,
    },
    creation_decision: {
      objective: 'Imaginer un exemple ou choisir la bonne action',
      verbs: ['inventer', 'choisir'],
      weight: 5,
    },
  },
  primaire: {
    connaissance: {
      objective: 'Mémoriser les règles, définitions et faits utiles',
      verbs: ['rappeler', 'identifier', 'citer'],
      weight: 25,
    },
    comprehension: {
      objective: 'Reformuler une règle et comprendre pourquoi elle fonctionne',
      verbs: ['comprendre', 'reformuler', 'classer'],
      weight: 25,
    },
    application: {
      objective: 'Calculer et résoudre un exercice concret du quotidien',
      verbs: ['calculer', 'résoudre', 'appliquer'],
      weight: 30,
    },
    analyse: {
      objective: 'Repérer une erreur simple et expliquer la correction',
      verbs: ['vérifier', 'comparer', 'corriger'],
      weight: 15,
    },
    creation_decision: {
      objective: 'Proposer une solution ou un mini-problème personnel',
      verbs: ['proposer', 'imaginer'],
      weight: 5,
    },
  },
  secondaire: {
    connaissance: {
      objective: 'Restituer avec précision notions, formules et repères',
      verbs: ['définir', 'restituer', 'situer'],
      weight: 15,
    },
    comprehension: {
      objective: 'Expliquer le mécanisme et relier les idées entre elles',
      verbs: ['expliquer', 'relier', 'illustrer'],
      weight: 20,
    },
    application: {
      objective: 'Mettre en œuvre méthodes et calculs dans des cas variés',
      verbs: ['appliquer', 'exécuter', 'modéliser'],
      weight: 25,
    },
    analyse: {
      objective: 'Analyser, démontrer et détecter les biais ou erreurs',
      verbs: ['analyser', 'démontrer', 'argumenter'],
      weight: 25,
    },
    creation_decision: {
      objective: 'Construire une démarche structurée et justifier un choix',
      verbs: ['structurer', 'élaborer', 'défendre'],
      weight: 15,
    },
  },
  superieur: {
    connaissance: {
      objective: 'Maîtriser le socle conceptuel, normatif et technique',
      verbs: ['formaliser', 'référencer'],
      weight: 10,
    },
    comprehension: {
      objective: 'Interpréter les hypothèses et limites d’une méthode',
      verbs: ['interpréter', 'synthétiser'],
      weight: 15,
    },
    application: {
      objective: 'Appliquer les méthodes professionnelles sur cas chiffrés',
      verbs: ['résoudre', 'chiffrer', 'mettre en œuvre'],
      weight: 25,
    },
    analyse: {
      objective: 'Construire une analyse critique et diagnostiquer les écarts',
      verbs: ['diagnostiquer', 'auditer', 'comparer'],
      weight: 30,
    },
    creation_decision: {
      objective: 'Recommander une solution défendable et opérationnelle',
      verbs: ['concevoir', 'recommander', 'arbitrer'],
      weight: 20,
    },
  },
  doctorat: {
    connaissance: {
      objective: 'Situer précisément l’état de l’art et les cadres théoriques',
      verbs: ['cartographier', 'contextualiser'],
      weight: 10,
    },
    comprehension: {
      objective: 'Discerner les fondements épistémologiques et postulats',
      verbs: ['problematiser', 'nuancer'],
      weight: 15,
    },
    application: {
      objective: 'Déployer un protocole empirique ou analytique reproductible',
      verbs: ['prototyper', 'tester', 'valider'],
      weight: 20,
    },
    analyse: {
      objective: 'Critiquer la méthodologie, l’endogénéité et les biais',
      verbs: ['critiquer', 'réfuter', 'évaluer'],
      weight: 25,
    },
    creation_decision: {
      objective: 'Produire une contribution originale et soutenable',
      verbs: ['innover', 'contribuer', 'soutenir'],
      weight: 30,
    },
  },
  executif: {
    connaissance: {
      objective: 'Mobiliser les cadres réglementaires, financiers et marché',
      verbs: ['maîtriser', 'repérer'],
      weight: 10,
    },
    comprehension: {
      objective: 'Lire les signaux faibles et les dépendances systémiques',
      verbs: ['comprendre', 'anticiper'],
      weight: 15,
    },
    application: {
      objective: 'Piloter l’exécution, le budget et la conformité',
      verbs: ['piloter', 'exécuter', 'sécuriser'],
      weight: 20,
    },
    analyse: {
      objective: 'Évaluer risques, scénarios et impacts croisés',
      verbs: ['évaluer', 'modéliser', 'comparer'],
      weight: 25,
    },
    creation_decision: {
      objective: 'Arbitrer sous incertitude et décider en situation complexe',
      verbs: ['arbitrer', 'décider', 'gérer une crise'],
      weight: 30,
    },
  },
};

export function getCognitiveDimensionsForStage(
  stage: Pick<AcademicStage, 'id' | 'category' | 'order'>
): CognitiveDimensionDescriptor[] {
  const band = resolveCognitiveBand(stage);
  const cfg = BAND_CONFIG[band];
  const ids: CognitiveDimensionId[] = [
    'connaissance',
    'comprehension',
    'application',
    'analyse',
    'creation_decision',
  ];
  return ids.map((id, idx) => ({
    id,
    order: (idx + 1) as 1 | 2 | 3 | 4 | 5,
    label: DIMENSION_TITLES[id],
    bandObjective: cfg[id].objective,
    verbs: cfg[id].verbs,
    targetWeightPct: cfg[id].weight,
  }));
}

/**
 * Classe un exercice ou une évaluation dans l'une des 5 dimensions cognitives
 * à partir de son type, de son libellé et de sa difficulté.
 */
export function inferCognitiveDimension(params: {
  type?: string;
  typeLabel?: string;
  difficulty?: string;
  question?: string;
}): CognitiveDimensionId {
  const txt = `${params.type || ''} ${params.typeLabel || ''} ${params.difficulty || ''} ${params.question || ''}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (
    /creer|proposer|elaborer|strategie|arbitr|decider|recommand|concevoir|expertise|soutenance|plan d.action|redigez/.test(
      txt
    )
  ) {
    return 'creation_decision';
  }
  if (
    /analy|compar|erreur|piege|biais|audit|justifi|pourquoi|critiqu|demontr|maitrise|detect/.test(
      txt
    )
  ) {
    return 'analyse';
  }
  if (
    /calcul|appliq|resoud|cas|scenario|pratiq|combien|executer|bilan|ecriture|exercice/.test(txt)
  ) {
    return 'application';
  }
  if (
    /expliqu|reformul|resume|sens|signifi|exemple|decrit|associer|classer|comprehension/.test(txt)
  ) {
    return 'comprehension';
  }
  return 'connaissance';
}

export function buildEmptyCognitiveStats(): Record<
  CognitiveDimensionId,
  { hits: number; attempts: number }
> {
  return {
    connaissance: { hits: 0, attempts: 0 },
    comprehension: { hits: 0, attempts: 0 },
    application: { hits: 0, attempts: 0 },
    analyse: { hits: 0, attempts: 0 },
    creation_decision: { hits: 0, attempts: 0 },
  };
}

export function computeCognitiveDimensionScores(params: {
  stage: Pick<AcademicStage, 'id' | 'category' | 'order'>;
  rawStats: Partial<Record<CognitiveDimensionId, { hits: number; attempts: number }>>;
}): CognitiveDimensionScore[] {
  const descriptors = getCognitiveDimensionsForStage(params.stage);
  return descriptors.map((d) => {
    const stat = params.rawStats[d.id] || { hits: 0, attempts: 0 };
    const attempts = Math.max(0, stat.attempts || 0);
    const hits = Math.max(0, Math.min(attempts, stat.hits || 0));
    const scorePct = attempts > 0 ? Math.round((hits / attempts) * 100) : 0;
    const status: CognitiveDimensionScore['status'] =
      attempts === 0
        ? 'a_decouvrir'
        : attempts >= 3 && scorePct >= 80
        ? 'consolide'
        : 'en_cours';
    return {
      id: d.id,
      label: d.label,
      bandObjective: d.bandObjective,
      scorePct,
      attempts,
      hits,
      targetWeightPct: d.targetWeightPct,
      status,
    };
  });
}

/**
 * Détecte la situation pédagogique probable de l'apprenant pour guider le tuteur IA
 * (6 situations clés : incompréhension cours, blocage application, erreur raisonnement,
 * réponse partielle, erreur répétée, maîtrise -> approfondissement).
 */
export type TutorPedagogicalSituation =
  | 'course_incomprehension'
  | 'application_block'
  | 'reasoning_error'
  | 'partial_answer'
  | 'repeated_error'
  | 'mastery_deepening';

export function detectTutorSituation(params: {
  question: string;
  hasRecurringErrorOnConcept?: boolean;
  isCurrentExerciseWrong?: boolean;
  isCurrentExercisePartial?: boolean;
  isConceptMastered?: boolean;
}): TutorPedagogicalSituation {
  const q = (params.question || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (params.hasRecurringErrorOnConcept) {
    return 'repeated_error';
  }
  if (
    params.isConceptMastered ||
    /approfond|aller plus loin|defi|niveau superieur|plus difficile|variante avancee/.test(q)
  ) {
    return 'mastery_deepening';
  }
  if (params.isCurrentExercisePartial || /presque|en partie|moitie|il manque/.test(q)) {
    return 'partial_answer';
  }
  if (
    params.isCurrentExerciseWrong ||
    /mon erreur|pourquoi faux|pourquoi j.ai faux|ou est l.erreur|je me suis tromp/.test(q)
  ) {
    return 'reasoning_error';
  }
  if (
    /appliqu|comment faire|comment calculer|commencer l.exercice|indice|etape par etape|resoudre/.test(
      q
    )
  ) {
    return 'application_block';
  }
  return 'course_incomprehension';
}

export const TUTOR_SITUATION_LABELS: Record<TutorPedagogicalSituation, string> = {
  course_incomprehension: 'Incompréhension de la notion du cours',
  application_block: 'Comprend la notion mais bloque sur l’application',
  reasoning_error: 'Erreur de raisonnement à corriger',
  partial_answer: 'Réponse partiellement correcte à valoriser puis compléter',
  repeated_error: 'Erreur récurrente déjà identifiée',
  mastery_deepening: 'Notion maîtrisée — demande d’approfondissement',
};
