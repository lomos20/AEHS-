export type AgeBandId =
  | 'maternelle'
  | 'primaire'
  | 'secondaire'
  | 'universite_master'
  | 'doctorat_carriere';

export interface AgeAwarePolicy {
  band: AgeBandId;
  label: string;
  ageRangeLabel: string;
  maxSessionMinutes: number;
  maxWordsPerSentence: number;
  speechRate: number;
  allowPublicPortfolio: boolean;
  allowArtificialTraps: boolean;
  avoidPublicRankingPressure: boolean;
  avoidAutomaticSanctions: boolean;
  recommendedParentalControls: boolean;
  aiToneGuidelines: string;
  assessmentMethod: string;
  requiredPostures: string[];
  safetyGuardrails: string[];
}

export function resolveAgeBand(stageOrder: number, ageYears?: number): AgeBandId {
  if (stageOrder <= 3 || (typeof ageYears === 'number' && ageYears <= 5)) return 'maternelle';
  if (stageOrder <= 6 || (typeof ageYears === 'number' && ageYears <= 11)) return 'primaire';
  if (stageOrder <= 9 || (typeof ageYears === 'number' && ageYears <= 17)) return 'secondaire';
  if (stageOrder <= 14) return 'universite_master';
  return 'doctorat_carriere';
}

export const AGE_AWARE_POLICIES: Record<AgeBandId, AgeAwarePolicy> = {
  maternelle: {
    band: 'maternelle',
    label: 'Maternelle (Petite, Moyenne & Grande Section)',
    ageRangeLabel: '2–5 ans',
    maxSessionMinutes: 10,
    maxWordsPerSentence: 12,
    speechRate: 0.85,
    allowPublicPortfolio: false,
    allowArtificialTraps: false,
    avoidPublicRankingPressure: true,
    avoidAutomaticSanctions: true,
    recommendedParentalControls: true,
    aiToneGuidelines:
      'Voix douce et lente, phrases très courtes, vocabulaire concret du quotidien, encouragement positif sans sanction ni pression de série.',
    assessmentMethod:
      'Manipulation visuelle et sonore, histoires courtes et reconnaissance. Le pavé 0–10 et le micro vocal restent optionnels selon l’enfant.',
    requiredPostures: ['Découvrir en jouant', 'Observer et nommer'],
    safetyGuardrails: [
      'Aucun portfolio public autorisé',
      'Aucun classement public ni sanction automatique',
      'Protection renforcée des contenus inappropriés',
      'Temps d’écran conseillé : sessions courtes de 5 à 10 minutes',
    ],
  },
  primaire: {
    band: 'primaire',
    label: 'Primaire (1re à 6e)',
    ageRangeLabel: '6–11 ans',
    maxSessionMinutes: 25,
    maxWordsPerSentence: 20,
    speechRate: 0.92,
    allowPublicPortfolio: false,
    allowArtificialTraps: false,
    avoidPublicRankingPressure: true,
    avoidAutomaticSanctions: true,
    recommendedParentalControls: true,
    aiToneGuidelines:
      'Pédagogie claire et bienveillante, exemples de la vie quotidienne (marché, jardin, école, budget familial simple), sans jargon universitaire.',
    assessmentMethod:
      'Lecture, calcul appliqué, raisonnement concret, sciences et culture générale (préserver l’équilibre hors entrepreneuriat pur).',
    requiredPostures: ['Comprendre et expliquer avec ses mots', 'Résoudre un problème concret'],
    safetyGuardrails: [
      'Aucun portfolio public pour les moins de 13 ans',
      'Aucune sanction punitive automatique sur les distractions',
      'Filtrage strict des réponses IA adaptées à l’enfance',
    ],
  },
  secondaire: {
    band: 'secondaire',
    label: 'Secondaire & Humanités',
    ageRangeLabel: '12–17 ans',
    maxSessionMinutes: 40,
    maxWordsPerSentence: 28,
    speechRate: 0.98,
    allowPublicPortfolio: false, // Only >= 13 with explicit opt-in checked in safetyGuards
    allowArtificialTraps: true,
    avoidPublicRankingPressure: false,
    avoidAutomaticSanctions: true,
    recommendedParentalControls: true,
    aiToneGuidelines:
      'Ton académique rigoureux et encourageant, argumentation structurée, vérification des sources, projets interdisciplinaires (mini-entreprise fictive en fin de trimestre).',
    assessmentMethod:
      'Argumentation, sciences, culture générale, mathématiques appliquées, recherche documentaire et soutenance orale.',
    requiredPostures: ['Comprendre', 'Argumenter', 'Vérifier les sources', 'Présenter'],
    safetyGuardrails: [
      'Portfolio public désactivé avant 13 ans et soumis à accord explicite',
      'Ne jamais sanctionner automatiquement sur un seul détecteur d’IA',
      'Préserver la place des sciences, langues, histoire et créativité',
    ],
  },
  universite_master: {
    band: 'universite_master',
    label: 'Préparatoire, Licence & Master',
    ageRangeLabel: '18–25 ans',
    maxSessionMinutes: 60,
    maxWordsPerSentence: 35,
    speechRate: 1.0,
    allowPublicPortfolio: true,
    allowArtificialTraps: true,
    avoidPublicRankingPressure: false,
    avoidAutomaticSanctions: true,
    recommendedParentalControls: false,
    aiToneGuidelines:
      'Exigence universitaire élevée : précision terminologique (SYSCOHADA, OHADA, DGI), démonstration chiffrée, esprit critique et confrontation d’hypothèses.',
    assessmentMethod:
      'Études de cas, travaux chiffrés, diagnostics financiers, soutenances de dossier et déclaration des contributions IA.',
    requiredPostures: [
      '1. L’étudiant qui apprend',
      '2. L’utilisateur qui apprend à expliquer à l’IA',
      '3. Le chercheur qui approfondit et compare les sources',
      '4. Le candidat qui affronte une évaluation exigeante',
    ],
    safetyGuardrails: [
      'Aucune source réglementaire inventée (citer le registre AEHS)',
      'Droit de recours indépendant via Academic Justice System',
    ],
  },
  doctorat_carriere: {
    band: 'doctorat_carriere',
    label: 'Doctorat (Accompagnement Recherche) & Vie Professionnelle',
    ageRangeLabel: 'Adultes',
    maxSessionMinutes: 60,
    maxWordsPerSentence: 40,
    speechRate: 1.0,
    allowPublicPortfolio: true,
    allowArtificialTraps: true,
    avoidPublicRankingPressure: false,
    avoidAutomaticSanctions: true,
    recommendedParentalControls: false,
    aiToneGuidelines:
      'Niveau expert et rigueur scientifique/exécutive : méthodologie, limites, risques, gouvernance et transférabilité opérationnelle. Le parcours Doctorat reste un accompagnement pédagogique à la recherche, pas un diplôme d’État.',
    assessmentMethod:
      'Missions métiers, livrables professionnels vérifiables, analyse critique originale et défense contradictoire.',
    requiredPostures: [
      '1. L’étudiant qui apprend',
      '2. L’utilisateur qui apprend à expliquer',
      '3. Le chercheur qui approfondit',
      '4. Le candidat qui affronte une évaluation exigeante',
    ],
    safetyGuardrails: [
      'Confidentialité stricte du Coffre documentaire professionnel privé',
      'Avertissement explicite : pas de délivrance de diplôme universitaire officiel',
    ],
  },
};

export function getAgeAwarePolicy(stageOrder: number, ageYears?: number): AgeAwarePolicy {
  return AGE_AWARE_POLICIES[resolveAgeBand(stageOrder, ageYears)];
}

export function buildAgeAwarePromptBlock(stageOrder: number, ageYears?: number): string {
  const policy = getAgeAwarePolicy(stageOrder, ageYears);
  return `[POLITIQUE AGE-AWARE AEHS — ${policy.label}]
- Ton & vocabulaire : ${policy.aiToneGuidelines}
- Longueur maximale conseillée par phrase : ${policy.maxWordsPerSentence} mots.
- Méthode d’évaluation attendue : ${policy.assessmentMethod}
- Postures à valoriser : ${policy.requiredPostures.join(' | ')}
- Règles de protection non négociables : ${policy.safetyGuardrails.join(' ; ')}.`;
}
