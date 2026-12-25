import type { AcademicStage } from '../data/curriculumTypes';
import { tryDeterministicEvaluation } from './adaptiveLearningEngine';

/**
 * AEHS — Moteur du Jeu d'Intelligence Adaptatif (Chantier 4)
 * - 10 catégories filtrées selon l'âge / palier
 * - 4 niveaux de difficulté + mode adaptatif (progression basée sur exactitude & régularité)
 * - Formats diversifiés (QCM, vrai/faux justifié, réponse courte, ouverte/dictée, classement, détection d'erreur, étude de cas, résolution)
 * - Anti-répétition persistant (questions vues, réussies, échouées, catégories récentes)
 * - Correction pédagogique structurée (résultat, réponse attendue, explication, erreur, conseil)
 * - XP et badges strictement pédagogiques (aucune conversion automatique en AEHS Coins)
 * - Idempotence par ID de tentative (aucun double gain d'XP/badge)
 */

export type IntelligenceCategoryId =
  | 'culture_generale'
  | 'logique'
  | 'raisonnement_math'
  | 'comprehension_vocabulaire'
  | 'memoire_observation'
  | 'analyse_situations'
  | 'resolution_problemes'
  | 'creativite'
  | 'sciences_connaissances'
  | 'decision_strategie';

export type DifficultyLevel = 1 | 2 | 3 | 4; // 1=Débutant, 2=Intermédiaire, 3=Avancé, 4=Expert
export type DifficultySelection = DifficultyLevel | 'adaptatif';

export type GameModeId =
  | 'apprentissage'
  | 'defi'
  | 'contre_la_montre'
  | 'reflexion'
  | 'etude_de_cas'
  | 'revision'
  | 'quotidien'
  | 'hebdomadaire';

export type QuestionFormatId =
  | 'qcm'
  | 'vrai_faux_justifie'
  | 'reponse_courte'
  | 'question_ouverte'
  | 'classement_logique'
  | 'detection_erreur'
  | 'etude_de_cas'
  | 'resolution_probleme';

export interface IntelligenceQuestion {
  id: string;
  conceptKey: string;
  category: IntelligenceCategoryId;
  difficulty: DifficultyLevel;
  minStageOrder: number;
  maxStageOrder: number;
  format: QuestionFormatId;
  prompt: string;
  options?: string[];
  correctIndex?: number;
  expectedBoolean?: boolean;
  expectedText?: string;
  acceptableKeywords?: string[];
  explanation: string;
  commonMistakeReason: string;
  improvementTip: string;
  justificationHint?: string;
  orderingItems?: string[]; // ordre correct pour classement_logique
}

export interface IntelligenceCategoryMeta {
  id: IntelligenceCategoryId;
  label: string;
  minStageOrder: number;
}

export const INTELLIGENCE_CATEGORIES: IntelligenceCategoryMeta[] = [
  { id: 'culture_generale', label: 'Culture générale', minStageOrder: 1 },
  { id: 'logique', label: 'Logique', minStageOrder: 1 },
  { id: 'raisonnement_math', label: 'Raisonnement mathématique', minStageOrder: 1 },
  { id: 'comprehension_vocabulaire', label: 'Compréhension & vocabulaire', minStageOrder: 1 },
  { id: 'memoire_observation', label: 'Mémoire & observation', minStageOrder: 1 },
  { id: 'sciences_connaissances', label: 'Sciences & connaissances', minStageOrder: 2 },
  { id: 'creativite', label: 'Créativité', minStageOrder: 1 },
  { id: 'resolution_problemes', label: 'Résolution de problèmes', minStageOrder: 4 },
  { id: 'analyse_situations', label: 'Analyse de situations', minStageOrder: 6 },
  { id: 'decision_strategie', label: 'Décision & stratégie', minStageOrder: 8 },
];

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  1: 'Débutant',
  2: 'Intermédiaire',
  3: 'Avancé',
  4: 'Expert',
};

export interface GameModeMeta {
  id: GameModeId;
  label: string;
  shortDesc: string;
  timedSeconds: number | null;
  requiresOpenAnswer?: boolean;
}

export const GAME_MODES: GameModeMeta[] = [
  {
    id: 'hebdomadaire',
    label: 'Bilan hebdomadaire',
    shortDesc: 'Synthèse cumulative anti-oubli de vos classes validées.',
    timedSeconds: 40,
  },
  {
    id: 'apprentissage',
    label: 'Apprentissage',
    shortDesc: 'Sans pression de temps, avec explications guidées.',
    timedSeconds: null,
  },
  {
    id: 'defi',
    label: 'Défi ciblé',
    shortDesc: 'Série variée et progressive adaptée à votre niveau.',
    timedSeconds: null,
  },
  {
    id: 'contre_la_montre',
    label: 'Contre-la-montre',
    shortDesc: 'Mesure la rapidité en complément de l’exactitude.',
    timedSeconds: 25,
  },
  {
    id: 'reflexion',
    label: 'Réflexion',
    shortDesc: 'Réponses écrites ou dictées vocalement avec correction détaillée.',
    timedSeconds: null,
    requiresOpenAnswer: true,
  },
  {
    id: 'etude_de_cas',
    label: 'Étude de cas',
    shortDesc: 'Situations concrètes à analyser et justifier.',
    timedSeconds: null,
  },
  {
    id: 'revision',
    label: 'Révision d’erreurs',
    shortDesc: 'Reprend en priorité les notions déjà échouées sous un angle neuf.',
    timedSeconds: null,
  },
  {
    id: 'quotidien',
    label: 'Défi quotidien',
    shortDesc: 'Une courte activité intellectuelle chaque jour.',
    timedSeconds: null,
  },
];

export type GameBadgeId =
  | 'first_win'
  | 'comeback_hero'
  | 'streak_3'
  | 'streak_7'
  | 'level_up'
  | 'complex_solver'
  | 'durable_mind'
  | 'daily_regular';

export interface GameBadge {
  id: GameBadgeId;
  label: string;
  description: string;
  unlockedAtIso?: string;
}

export const ALL_GAME_BADGES: Record<GameBadgeId, Omit<GameBadge, 'unlockedAtIso'>> = {
  first_win: {
    id: 'first_win',
    label: 'Première réussite',
    description: 'Première bonne réponse validée dans le jeu d’intelligence.',
  },
  comeback_hero: {
    id: 'comeback_hero',
    label: 'Progression après erreur',
    description: 'Réussir une notion après un ou plusieurs essais difficiles.',
  },
  streak_3: {
    id: 'streak_3',
    label: 'Série de 3 réussites',
    description: 'Trois réponses exactes consécutives.',
  },
  streak_7: {
    id: 'streak_7',
    label: 'Série de 7 réussites',
    description: 'Sept réponses exactes consécutives sans erreur.',
  },
  level_up: {
    id: 'level_up',
    label: 'Cap franchi',
    description: 'Progression méritée vers un niveau de difficulté supérieur.',
  },
  complex_solver: {
    id: 'complex_solver',
    label: 'Esprit analytique',
    description: 'Résoudre une étude de cas ou une question Avancée / Experte.',
  },
  durable_mind: {
    id: 'durable_mind',
    label: 'Mémoire durable',
    description: 'Réussir à nouveau une question reprise en mode Révision.',
  },
  daily_regular: {
    id: 'daily_regular',
    label: 'Régularité quotidienne',
    description: 'Compléter des défis quotidiens sur plusieurs jours distincts.',
  },
};

export interface IntelligenceQuestionStat {
  seenCount: number;
  hits: number;
  misses: number;
  lastSeenMs: number;
  lastCorrect: boolean;
  category: IntelligenceCategoryId;
}

export interface IntelligenceGameAttemptSummary {
  attemptId: string;
  mode: GameModeId;
  difficulty: DifficultyLevel;
  scorePct: number;
  correctCount: number;
  partialCount: number;
  totalCount: number;
  xpEarned: number;
  completedAtIso: string;
}

export interface IntelligenceGameProfile {
  currentLevel: DifficultyLevel;
  xp: number; // XP pédagogiques du jeu uniquement (non convertibles en AC)
  currentStreak: number;
  bestStreak: number;
  totalPlayed: number;
  totalCorrect: number;
  totalPartial: number;
  totalAnswered: number;
  recentCategories: IntelligenceCategoryId[];
  recentAccuracyWindow: number[]; // 1=correct, 0.5=partiel, 0=faux (dernières 16 réponses)
  questionStats: Record<string, IntelligenceQuestionStat>;
  badges: GameBadge[];
  completedAttemptIds: string[]; // idempotence
  dailyCompletedDates: string[]; // YYYY-MM-DD
  history: IntelligenceGameAttemptSummary[];
}

export interface GradedGameAnswer {
  outcome: 'exact' | 'partiel' | 'incorrect';
  scoreCredit: 1 | 0.5 | 0;
  evalMode: 'deterministic' | 'ai' | 'rubric';
  expectedLabel: string;
  feedback: string;
  errorReason: string;
  tip: string;
}

const STORAGE_KEY_PREFIX = 'aehs_iq_game_profile_v1_';

function safeKey(learnerName?: string): string {
  const clean = (learnerName || 'learner')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 28);
  return `${STORAGE_KEY_PREFIX}${clean || 'learner'}`;
}

export function createEmptyGameProfile(): IntelligenceGameProfile {
  return {
    currentLevel: 1,
    xp: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalPlayed: 0,
    totalCorrect: 0,
    totalPartial: 0,
    totalAnswered: 0,
    recentCategories: [],
    recentAccuracyWindow: [],
    questionStats: {},
    badges: [],
    completedAttemptIds: [],
    dailyCompletedDates: [],
    history: [],
  };
}

export function loadIntelligenceGameProfile(learnerName?: string): IntelligenceGameProfile {
  try {
    if (typeof window === 'undefined') return createEmptyGameProfile();
    const raw = window.localStorage.getItem(safeKey(learnerName));
    if (!raw) return createEmptyGameProfile();
    const parsed = JSON.parse(raw) as Partial<IntelligenceGameProfile>;
    return {
      ...createEmptyGameProfile(),
      ...parsed,
      currentLevel: ([1, 2, 3, 4].includes(Number(parsed.currentLevel))
        ? Number(parsed.currentLevel)
        : 1) as DifficultyLevel,
      recentCategories: Array.isArray(parsed.recentCategories)
        ? parsed.recentCategories.slice(-12)
        : [],
      recentAccuracyWindow: Array.isArray(parsed.recentAccuracyWindow)
        ? parsed.recentAccuracyWindow.slice(-16)
        : [],
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      completedAttemptIds: Array.isArray(parsed.completedAttemptIds)
        ? parsed.completedAttemptIds.slice(-120)
        : [],
      dailyCompletedDates: Array.isArray(parsed.dailyCompletedDates)
        ? parsed.dailyCompletedDates.slice(-60)
        : [],
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 30) : [],
      questionStats:
        parsed.questionStats && typeof parsed.questionStats === 'object'
          ? parsed.questionStats
          : {},
    };
  } catch {
    return createEmptyGameProfile();
  }
}

export function saveIntelligenceGameProfile(
  profile: IntelligenceGameProfile,
  learnerName?: string
): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(safeKey(learnerName), JSON.stringify(profile));
  } catch {
    // Ignore quota errors safely
  }
}

/**
 * Banque structurée et vérifiée couvrant les 10 catégories, 4 difficultés et 8 formats.
 */
export const INTELLIGENCE_QUESTION_BANK: IntelligenceQuestion[] = [
  // === NIVEAU 1 — DÉBUTANT (maternelle → primaire → adultes débutants) ===
  {
    id: 'iq_log_1_intrus',
    conceptKey: 'classification_intrus',
    category: 'logique',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Lequel de ces éléments ne va pas avec les autres ?',
    options: ['Mangue', 'Banane', 'Chaise', 'Orange'],
    correctIndex: 2,
    explanation: 'Mangue, banane et orange sont des fruits ; la chaise est un meuble.',
    commonMistakeReason: 'On regarde parfois la couleur ou la taille au lieu de la famille commune.',
    improvementTip: 'Cherche d’abord ce que trois éléments ont en commun.',
  },
  {
    id: 'iq_mem_1_ordre',
    conceptKey: 'ordre_grandeur_simple',
    category: 'memoire_observation',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 10,
    format: 'classement_logique',
    prompt: 'Range ces moments de la journée du plus tôt au plus tard :',
    orderingItems: ['Matin', 'Midi', 'Après-midi', 'Soir'],
    explanation: 'La journée suit toujours la progression : Matin → Midi → Après-midi → Soir.',
    commonMistakeReason: 'Confondre l’ordre chronologique avec l’ordre alphabétique.',
    improvementTip: 'Imagine la position du soleil dans le ciel pour vérifier l’ordre.',
  },
  {
    id: 'iq_math_1_suite',
    conceptKey: 'suite_addition_2',
    category: 'raisonnement_math',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 12,
    format: 'reponse_courte',
    prompt: 'Quel nombre continue la suite : 2, 4, 6, 8, ?',
    expectedText: '10',
    explanation: 'On ajoute 2 à chaque étape : 8 + 2 = 10.',
    commonMistakeReason: 'Ajouter 1 au lieu de vérifier l’écart entre deux nombres voisins.',
    improvementTip: 'Calcule toujours la différence entre les deux premiers nombres.',
  },
  {
    id: 'iq_voc_1_contraire',
    conceptKey: 'antonyme_simple',
    category: 'comprehension_vocabulaire',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 10,
    format: 'qcm',
    prompt: 'Quel est le contraire du mot « rapide » ?',
    options: ['Lent', 'Fort', 'Grand', 'Clair'],
    correctIndex: 0,
    explanation: '« Lent » exprime une vitesse faible, à l’opposé de « rapide ».',
    commonMistakeReason: 'Choisir un mot de la même famille au lieu d’un mot opposé.',
    improvementTip: 'Teste le mot dans une phrase courte pour vérifier le contraste.',
  },
  {
    id: 'iq_sci_1_etat_eau',
    conceptKey: 'eau_glace_chaleur',
    category: 'sciences_connaissances',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 12,
    format: 'vrai_faux_justifie',
    prompt: 'Vrai ou faux : quand on chauffe de la glace, elle se transforme en eau liquide.',
    expectedBoolean: true,
    justificationHint: 'Parle de la chaleur qui fait fondre la glace.',
    acceptableKeywords: ['chaleur', 'fond', 'liquide', 'temperature', 'chaud'],
    explanation: 'Vrai : en recevant de la chaleur, la glace fond et devient de l’eau liquide.',
    commonMistakeReason: 'Confondre la fusion (solide → liquide) avec l’évaporation.',
    improvementTip: 'Observe un glaçon posé au soleil pour ancrer la règle.',
  },
  {
    id: 'iq_cult_1_continents',
    conceptKey: 'afrique_continent',
    category: 'culture_generale',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Sur quel continent se trouve la République Démocratique du Congo ?',
    options: ['Afrique', 'Asie', 'Europe', 'Amérique'],
    correctIndex: 0,
    explanation: 'La RDC est située en Afrique centrale.',
    commonMistakeReason: 'Confondre le nom d’un pays avec celui d’un continent.',
    improvementTip: 'Repère la région (Afrique centrale) sur une carte du monde.',
  },
  {
    id: 'iq_crea_1_usage',
    conceptKey: 'creativite_usage_objet',
    category: 'creativite',
    difficulty: 1,
    minStageOrder: 1,
    maxStageOrder: 16,
    format: 'question_ouverte',
    prompt: 'Imagine deux façons utiles et originales de réutiliser une bouteille vide propre.',
    acceptableKeywords: ['arrosoir', 'pot', 'plante', 'crayon', 'lampe', 'entonoir', 'entonnoir', 'stock', 'eau', 'range', 'fleur'],
    explanation: 'Exemple : en faire un pot de fleur, un arrosoir percé ou un range-crayons.',
    commonMistakeReason: 'Ne citer qu’un seul usage au lieu de deux idées distinctes.',
    improvementTip: 'Pense à la forme, à la solidité et à la capacité à contenir quelque chose.',
  },

  // === NIVEAU 2 — INTERMÉDIAIRE ===
  {
    id: 'iq_res_2_budget',
    conceptKey: 'budget_rendu_monnaie',
    category: 'resolution_problemes',
    difficulty: 2,
    minStageOrder: 4,
    maxStageOrder: 16,
    format: 'reponse_courte',
    prompt: 'Un cahier coûte 350 FC et un stylo 150 FC. Tu paies avec 1 000 FC. Combien te rend-on ?',
    expectedText: '500',
    explanation: 'Total dépensé : 350 + 150 = 500 FC. Monnaie rendue : 1 000 − 500 = 500 FC.',
    commonMistakeReason: 'Oublier d’additionner les deux articles avant de soustraire.',
    improvementTip: 'Procède toujours en deux étapes : d’abord le total, puis le rendu.',
  },
  {
    id: 'iq_log_2_syllogisme',
    conceptKey: 'deduction_simple',
    category: 'logique',
    difficulty: 2,
    minStageOrder: 4,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Tous les membres du club de lecture lisent un livre par mois. Aline est membre du club. Que peut-on affirmer ?',
    options: [
      'Aline lit un livre par mois',
      'Toutes les personnes qui lisent sont dans le club',
      'Aline lit uniquement des romans',
      'On ne peut rien conclure',
    ],
    correctIndex: 0,
    explanation: 'Appartenir au groupe entraîne la règle du groupe : Aline lit donc un livre par mois.',
    commonMistakeReason: 'Inverser la règle (« si A alors B » ne veut pas dire « si B alors A »).',
    improvementTip: 'Vérifie toujours le sens exact de la règle de départ.',
  },
  {
    id: 'iq_err_2_pourcentage',
    conceptKey: 'detection_erreur_remise',
    category: 'raisonnement_math',
    difficulty: 2,
    minStageOrder: 4,
    maxStageOrder: 16,
    format: 'detection_erreur',
    prompt: 'Un élève affirme : « Une remise de 10 % sur 200 $ enlève 10 $, donc le prix devient 190 $. » Est-ce exact ? Explique.',
    expectedBoolean: false,
    acceptableKeywords: ['20', '180', 'dixieme', 'pourcent', 'pour cent'],
    explanation: 'Faux : 10 % de 200 $ = 20 $, pas 10 $. Le nouveau prix est donc 180 $.',
    commonMistakeReason: 'Confondre un pourcentage (%) avec une valeur fixe en argent.',
    improvementTip: 'Calcule toujours X % sur la base réelle (10 % = diviser par 10).',
  },
  {
    id: 'iq_voc_2_nuance',
    conceptKey: 'sens_mot_contexte',
    category: 'comprehension_vocabulaire',
    difficulty: 2,
    minStageOrder: 4,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Dans « son argument est fragile », que signifie le mot « fragile » ?',
    options: [
      'Peu solide et facile à contester',
      'Très long à lire',
      'Écrit avec beaucoup de soin',
      'Impossible à comprendre',
    ],
    correctIndex: 0,
    explanation: 'Au sens figuré, un argument fragile manque de preuves solides.',
    commonMistakeReason: 'S’arrêter au sens matériel (qui casse) sans lire le contexte.',
    improvementTip: 'Remplace le mot par un synonyme pour tester le sens de la phrase.',
  },
  {
    id: 'iq_sci_2_cycle',
    conceptKey: 'cycle_eau_ordre',
    category: 'sciences_connaissances',
    difficulty: 2,
    minStageOrder: 4,
    maxStageOrder: 16,
    format: 'classement_logique',
    prompt: 'Ordonne les étapes naturelles du cycle de l’eau :',
    orderingItems: ['Évaporation', 'Condensation en nuages', 'Précipitation (pluie)', 'Ruissellement'],
    explanation: 'L’eau s’évapore, forme des nuages, retombe en pluie puis ruisselle vers les cours d’eau.',
    commonMistakeReason: 'Inverser évaporation et condensation.',
    improvementTip: 'Suis le trajet de l’eau : du sol vers le ciel, puis retour vers le sol.',
  },
  {
    id: 'iq_ana_2_sources',
    conceptKey: 'verification_information',
    category: 'analyse_situations',
    difficulty: 2,
    minStageOrder: 5,
    maxStageOrder: 16,
    format: 'vrai_faux_justifie',
    prompt: 'Vrai ou faux : une rumeur partagée très souvent sur un réseau social devient forcément vraie.',
    expectedBoolean: false,
    acceptableKeywords: ['source', 'verifier', 'preuve', 'faux', 'biais', 'rumeur', 'fiable'],
    explanation: 'Faux : la répétition ne prouve rien. Il faut vérifier la source originale et les faits.',
    commonMistakeReason: 'Confondre popularité d’un message et véracité.',
    improvementTip: 'Pose trois questions : qui parle, quelle preuve, quelle date ?',
  },

  // === NIVEAU 3 — AVANCÉ ===
  {
    id: 'iq_log_3_contraposee',
    conceptKey: 'contraposee_logique',
    category: 'logique',
    difficulty: 3,
    minStageOrder: 7,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Si une facture est conforme, alors elle est validée. La facture X n’a pas été validée. Quelle conclusion est certaine ?',
    options: [
      'La facture X n’est pas conforme',
      'La facture X est conforme mais en retard',
      'Toute facture validée est payée',
      'Impossible de conclure',
    ],
    correctIndex: 0,
    explanation: 'Par contraposée : si (Conforme ⇒ Validée) et ¬Validée, alors nécessairement ¬Conforme.',
    commonMistakeReason: 'Hésiter par crainte d’affirmer une négation.',
    improvementTip: 'Teste la négation : si elle était conforme, la règle obligerait à la valider.',
  },
  {
    id: 'iq_math_3_mediane',
    conceptKey: 'mediane_vs_moyenne',
    category: 'raisonnement_math',
    difficulty: 3,
    minStageOrder: 7,
    maxStageOrder: 16,
    format: 'detection_erreur',
    prompt: 'Cinq salaires valent [200, 220, 240, 260, 4 000] $. Un rapport cite la moyenne (984 $) comme « salaire typique ». Quelle est l’erreur ?',
    expectedBoolean: false,
    acceptableKeywords: ['mediane', 'extreme', 'aberrant', '240', 'tire', 'asymetr'],
    explanation: 'La valeur extrême (4 000 $) gonfle fortement la moyenne. La médiane (240 $) décrit bien mieux le salaire typique.',
    commonMistakeReason: 'Utiliser automatiquement la moyenne sans inspecter la dispersion.',
    improvementTip: 'Vérifie toujours la présence de valeurs extrêmes avant de résumer une série.',
  },
  {
    id: 'iq_cas_3_tresorerie',
    conceptKey: 'cas_rentabilite_vs_cash',
    category: 'analyse_situations',
    difficulty: 3,
    minStageOrder: 7,
    maxStageOrder: 16,
    format: 'etude_de_cas',
    prompt: 'Une boutique affiche un bénéfice positif ce mois-ci, mais n’arrive plus à payer ses fournisseurs. Quelle explication est la plus probable ?',
    options: [
      'Les clients paient à crédit trop tard, ce qui vide la trésorerie',
      'Le bénéfice est toujours égal à l’argent en caisse',
      'Les ventes augmentent donc la caisse augmente forcément',
      'La boutique n’a aucun coût fixe',
    ],
    correctIndex: 0,
    explanation: 'Une entreprise peut être rentable sur le papier tout en manquant de liquidités si ses créances clients s’accumulent.',
    commonMistakeReason: 'Confondre résultat comptable (bénéfice) et trésorerie disponible.',
    improvementTip: 'Distingue toujours la date de facturation de la date réelle d’encaissement.',
  },
  {
    id: 'iq_dec_3_priorite',
    conceptKey: 'arbitrage_urgence_impact',
    category: 'decision_strategie',
    difficulty: 3,
    minStageOrder: 8,
    maxStageOrder: 16,
    format: 'qcm',
    prompt: 'Tu as 2 heures libres. Quelle tâche traiter en premier selon l’impact et l’urgence ?',
    options: [
      'Corriger une erreur bloquante avant une échéance proche',
      'Réorganiser les couleurs d’un dossier sans urgence',
      'Répondre à des messages informatifs non prioritaires',
      'Ajouter une option esthétique facultative',
    ],
    correctIndex: 0,
    explanation: 'Une tâche à fort impact et forte urgence passe toujours avant les optimisations secondaires.',
    commonMistakeReason: 'Commencer par les tâches faciles qui donnent l’impression d’avancer.',
    improvementTip: 'Classe tes actions par deux critères : impact réel et échéance.',
  },
  {
    id: 'iq_sci_3_correlation',
    conceptKey: 'correlation_vs_causalite',
    category: 'sciences_connaissances',
    difficulty: 3,
    minStageOrder: 7,
    maxStageOrder: 16,
    format: 'question_ouverte',
    prompt: 'Les ventes de glaces et les noyades augmentent en même temps. Peut-on conclure que les glaces causent les noyades ? Explique en une ou deux phrases.',
    acceptableKeywords: ['chaleur', 'ete', 'soleil', 'variable', 'facteur', 'correlation', 'causalit', 'hasard', 'tiers'],
    explanation: 'Non : corrélation n’est pas causalité. Un troisième facteur (la chaleur / la saison chaude) fait monter les deux en même temps.',
    commonMistakeReason: 'Déduire un lien de cause à effet dès que deux courbes bougent ensemble.',
    improvementTip: 'Cherche toujours un facteur caché qui pourrait expliquer les deux phénomènes.',
  },

  // === NIVEAU 4 — EXPERT ===
  {
    id: 'iq_dec_4_crise',
    conceptKey: 'strategie_decision_incertitude',
    category: 'decision_strategie',
    difficulty: 4,
    minStageOrder: 10,
    maxStageOrder: 16,
    format: 'etude_de_cas',
    prompt: 'Un fournisseur clé annonce une rupture de 3 semaines alors que vous avez deux gros clients. Quelle approche stratégique minimise à la fois le risque financier et réputationnel ?',
    options: [
      'Activer un fournisseur alternatif partiel, prioriser les engagements critiques et informer les clients avec un calendrier réaliste',
      'Ne rien dire aux clients en espérant un miracle logistique',
      'Annuler immédiatement tous les contrats sans proposer d’alternative',
      'Emprunter à taux très élevé pour acheter au hasard sans vérifier la qualité',
    ],
    correctIndex: 0,
    explanation: 'La transparence maîtrisée combinée à une diversification rapide limite les pénalités et préserve la confiance long terme.',
    commonMistakeReason: 'Choisir une réaction extrême (silence ou rupture totale) plutôt qu’une gestion graduée.',
    improvementTip: 'En crise, combine toujours continuité opérationnelle, communication claire et maîtrise des coûts.',
  },
  {
    id: 'iq_res_4_biais_survivant',
    conceptKey: 'biais_survivant_analyse',
    category: 'resolution_problemes',
    difficulty: 4,
    minStageOrder: 10,
    maxStageOrder: 16,
    format: 'question_ouverte',
    prompt: 'Tu étudies uniquement 10 entreprises ayant réussi pour copier leurs pratiques. Quel biais méthodologique guette ton analyse et comment le corriger ?',
    acceptableKeywords: ['survivant', 'echec', 'echantillon', 'selection', 'compar', 'faillit', 'echoue'],
    explanation: 'C’est le biais du survivant : sans observer les entreprises qui ont appliqué les mêmes pratiques mais échoué, on surestime leur efficacité.',
    commonMistakeReason: 'Croire qu’un échantillon de réussites suffit à isoler la vraie cause du succès.',
    improvementTip: 'Compare toujours les groupes qui ont réussi avec un groupe témoin ayant échoué.',
  },
  {
    id: 'iq_crea_4_offre',
    conceptKey: 'modele_economique_robuste',
    category: 'creativite',
    difficulty: 4,
    minStageOrder: 10,
    maxStageOrder: 16,
    format: 'resolution_probleme',
    prompt: 'Propose deux leviers concrets pour augmenter la valeur perçue d’un service éducatif sans promettre de gain financier irréaliste.',
    acceptableKeywords: ['certif', 'mentor', 'suivi', 'feedback', 'pratique', 'projet', 'portfolio', 'personnalis', 'qualit', 'accompan', 'tuteur'],
    explanation: 'On peut miser sur le suivi personnalisé, les projets concrets évalués, le portfolio vérifiable et la remédiation ciblée.',
    commonMistakeReason: 'Chercher une astuce marketing plutôt qu’une amélioration réelle du résultat apprenant.',
    improvementTip: 'Relie chaque amélioration à une preuve concrète de progression pour l’utilisateur.',
  },
  {
    id: 'iq_ana_4_endogeneite',
    conceptKey: 'endogeneite_causale',
    category: 'analyse_situations',
    difficulty: 4,
    minStageOrder: 11,
    maxStageOrder: 16,
    format: 'vrai_faux_justifie',
    prompt: 'Vrai ou faux : si les élèves qui utilisent un tutorat ont de meilleures notes, cela prouve à lui seul que le tutorat cause la hausse.',
    expectedBoolean: false,
    acceptableKeywords: ['selection', 'motivation', 'endogen', 'avant', 'biais', 'niveau', 'aleatoire', 'groupe', 'temoin'],
    explanation: 'Faux : les élèves déjà plus motivés choisissent souvent le tutorat (biais de sélection / endogénéité). Il faut comparer la progression avant/après ou un groupe témoin.',
    commonMistakeReason: 'Oublier la différence initiale entre les participants et les non-participants.',
    improvementTip: 'Vérifie toujours qui s’auto-sélectionne dans un programme avant d’estimer son effet.',
  },
];

export function getAvailableCategoriesForStage(
  stage: Pick<AcademicStage, 'order'>
): IntelligenceCategoryMeta[] {
  return INTELLIGENCE_CATEGORIES.filter((c) => c.minStageOrder <= stage.order);
}

/**
 * Sélectionne une série anti-répétition selon le palier, le mode, la difficulté et l'historique.
 */
export function selectIntelligenceQuestions(params: {
  stage: Pick<AcademicStage, 'order'>;
  profile: IntelligenceGameProfile;
  mode: GameModeId;
  difficultySelection: DifficultySelection;
  categoryFilter?: IntelligenceCategoryId | 'all';
  count?: number;
  seedOffset?: number;
}): IntelligenceQuestion[] {
  const {
    stage,
    profile,
    mode,
    difficultySelection,
    categoryFilter = 'all',
    count = mode === 'quotidien' ? 3 : 5,
    seedOffset = 0,
  } = params;

  const targetDifficulty: DifficultyLevel =
    difficultySelection === 'adaptatif' ? profile.currentLevel : difficultySelection;

  // Filtrage strict par palier + catégorie optionnelle
  let eligible = INTELLIGENCE_QUESTION_BANK.filter(
    (q) =>
      q.minStageOrder <= stage.order &&
      q.maxStageOrder >= stage.order &&
      (categoryFilter === 'all' || q.category === categoryFilter)
  );

  // Filtrage spécifique par mode (en conservant un repli sûr si la banque filtrée est petite)
  if (mode === 'reflexion') {
    const open = eligible.filter(
      (q) =>
        q.format === 'question_ouverte' ||
        q.format === 'vrai_faux_justifie' ||
        q.format === 'detection_erreur' ||
        q.format === 'resolution_probleme'
    );
    if (open.length >= 2) eligible = open;
  } else if (mode === 'etude_de_cas') {
    const cases = eligible.filter(
      (q) => q.format === 'etude_de_cas' || q.format === 'detection_erreur'
    );
    if (cases.length >= 2) eligible = cases;
  } else if (mode === 'revision') {
    const missed = eligible.filter((q) => {
      const st = profile.questionStats[q.id];
      return st && st.misses > 0 && !st.lastCorrect;
    });
    if (missed.length > 0) eligible = missed;
  }

  if (eligible.length === 0) {
    eligible = INTELLIGENCE_QUESTION_BANK.filter((q) => q.minStageOrder <= stage.order);
  }

  const recentCatSet = new Set(profile.recentCategories.slice(-4));
  const dailySeed =
    mode === 'quotidien'
      ? Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''))
      : Date.now() + seedOffset * 97;

  const scored = eligible.map((q, idx) => {
    const stat = profile.questionStats[q.id];
    const diffGap = Math.abs(q.difficulty - targetDifficulty);
    // Score bas = prioritaire
    let priority = diffGap * 20;
    if (mode === 'revision' && stat && !stat.lastCorrect) {
      priority -= 40;
    } else if (!stat || stat.seenCount === 0) {
      priority -= 25; // Jamais vue → priorité anti-répétition
    } else if (!stat.lastCorrect) {
      priority -= 10; // Ratée → bonne candidate de reprise
    } else {
      priority += 30 + stat.seenCount * 10; // Déjà réussie → repoussée
    }
    if (recentCatSet.has(q.category)) priority += 8;
    // Petit brassage déterministe
    const jitter = Math.abs(Math.sin((dailySeed + idx * 17 + seedOffset * 31) * 12.9898)) * 6;
    return { q, score: priority + jitter };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, Math.min(count, scored.length)).map((item) => item.q);
}

/**
 * Corrige une question de manière déterministe en priorité (exact, partiel, incorrect)
 * et retourne une explication proportionnée et bienveillante.
 */
export function gradeIntelligenceAnswer(params: {
  question: IntelligenceQuestion;
  selectedOptionIndex?: number;
  selectedBoolean?: boolean;
  typedText?: string;
  orderedItems?: string[];
  stageCategory?: string;
}): GradedGameAnswer {
  const { question, selectedOptionIndex, selectedBoolean, typedText, orderedItems, stageCategory } =
    params;

  const buildResult = (
    outcome: GradedGameAnswer['outcome'],
    expectedLabel: string,
    customFeedback?: string,
    evalMode: GradedGameAnswer['evalMode'] = 'deterministic'
  ): GradedGameAnswer => {
    const scoreCredit: GradedGameAnswer['scoreCredit'] =
      outcome === 'exact' ? 1 : outcome === 'partiel' ? 0.5 : 0;
    return {
      outcome,
      scoreCredit,
      evalMode,
      expectedLabel,
      feedback: customFeedback || question.explanation,
      errorReason: outcome === 'exact' ? '' : question.commonMistakeReason,
      tip: outcome === 'exact' ? 'Continue sur cette lancée en explorant un niveau supérieur.' : question.improvementTip,
    };
  };

  // QCM / Étude de cas
  if (
    (question.format === 'qcm' || question.format === 'etude_de_cas') &&
    question.options &&
    typeof question.correctIndex === 'number'
  ) {
    const expected = question.options[question.correctIndex];
    const ok = selectedOptionIndex === question.correctIndex;
    return buildResult(
      ok ? 'exact' : 'incorrect',
      expected,
      ok ? `Exact ! ${question.explanation}` : `Réponse attendue : « ${expected} ». ${question.explanation}`
    );
  }

  // Classement logique
  if (question.format === 'classement_logique' && question.orderingItems) {
    const expected = question.orderingItems.join(' → ');
    const actual = orderedItems || [];
    if (actual.length === question.orderingItems.length) {
      let exactPos = 0;
      actual.forEach((it, i) => {
        if (it === question.orderingItems![i]) exactPos += 1;
      });
      if (exactPos === question.orderingItems.length) {
        return buildResult('exact', expected, `Ordre parfait ! ${question.explanation}`);
      }
      if (exactPos >= Math.ceil(question.orderingItems.length * 0.5)) {
        return buildResult(
          'partiel',
          expected,
          `Presque (${exactPos}/${question.orderingItems.length} bien placés). Ordre attendu : ${expected}. ${question.explanation}`
        );
      }
    }
    return buildResult('incorrect', expected, `Ordre attendu : ${expected}. ${question.explanation}`);
  }

  // Vrai / Faux avec justification ou détection d'erreur
  if (
    (question.format === 'vrai_faux_justifie' || question.format === 'detection_erreur') &&
    typeof question.expectedBoolean === 'boolean'
  ) {
    const boolLabel = question.expectedBoolean ? 'Vrai' : 'Faux';
    const rawTyped = (typedText || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const boolOk = selectedBoolean === question.expectedBoolean;
    const kwHits = (question.acceptableKeywords || []).filter((kw) => rawTyped.includes(kw)).length;

    if (boolOk && (kwHits >= 1 || rawTyped.length >= 20)) {
      return buildResult('exact', boolLabel, `Exact et bien justifié ! ${question.explanation}`, 'rubric');
    }
    if (boolOk) {
      return buildResult(
        'partiel',
        boolLabel,
        `Bonne réponse (${boolLabel}), mais ajoute une courte justification pour ancrer le raisonnement. ${question.explanation}`,
        'rubric'
      );
    }
    if (kwHits >= 1) {
      return buildResult(
        'partiel',
        boolLabel,
        `Tu as repéré une idée utile, mais la réponse attendue est « ${boolLabel} ». ${question.explanation}`,
        'rubric'
      );
    }
    return buildResult(
      'incorrect',
      boolLabel,
      `Réponse attendue : « ${boolLabel} ». ${question.explanation}`,
      'rubric'
    );
  }

  // Réponse courte (fast-path déterministe)
  if (question.format === 'reponse_courte' && question.expectedText) {
    const det = tryDeterministicEvaluation({
      expectedAnswer: question.expectedText,
      learnerInput: typedText || '',
      explanation: question.explanation,
      stageCategory,
    });
    if (det.handled) {
      return buildResult(det.passed ? 'exact' : 'incorrect', question.expectedText, det.feedback, 'deterministic');
    }
  }

  // Question ouverte / résolution de problème (grille de mots-clés en secours local avant appel IA)
  const normTyped = (typedText || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  const kws = question.acceptableKeywords || [];
  const hits = kws.filter((kw) => normTyped.includes(kw)).length;
  if (hits >= 2 || (hits >= 1 && normTyped.split(/\s+/).length >= 8)) {
    return buildResult('exact', 'Raisonnement cohérent', `Bonne analyse ! ${question.explanation}`, 'rubric');
  }
  if (hits === 1 || normTyped.length >= 25) {
    return buildResult(
      'partiel',
      'Raisonnement à préciser',
      `Piste intéressante à développer davantage. ${question.explanation}`,
      'rubric'
    );
  }
  return buildResult(
    'incorrect',
    'Réponse argumentée attendue',
    `Idée attendue : ${question.explanation}`,
    'rubric'
  );
}

/**
 * Met à jour le profil de jeu de manière idempotente (évite les doubles XP/badges)
 * et ajuste la difficulté adaptative selon les résultats et la régularité.
 */
export function recordIntelligenceSession(params: {
  profile: IntelligenceGameProfile;
  attemptId: string;
  mode: GameModeId;
  playedDifficulty: DifficultyLevel;
  results: Array<{ question: IntelligenceQuestion; graded: GradedGameAnswer }>;
  todayDateKey?: string;
}): {
  updatedProfile: IntelligenceGameProfile;
  xpEarned: number;
  newlyUnlockedBadges: GameBadge[];
  leveledUp: boolean;
  wasDuplicate: boolean;
} {
  const {
    profile,
    attemptId,
    mode,
    playedDifficulty,
    results,
    todayDateKey = new Date().toISOString().slice(0, 10),
  } = params;

  if (profile.completedAttemptIds.includes(attemptId)) {
    return {
      updatedProfile: profile,
      xpEarned: 0,
      newlyUnlockedBadges: [],
      leveledUp: false,
      wasDuplicate: true,
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const nextStats = { ...profile.questionStats };
  let streak = profile.currentStreak;
  let bestStreak = profile.bestStreak;
  let correctCount = 0;
  let partialCount = 0;
  let comebackHit = false;
  let complexSolved = false;
  let durableHit = false;
  const accuracyAdditions: number[] = [];
  const catAdditions: IntelligenceCategoryId[] = [];

  for (const { question, graded } of results) {
    const prev = nextStats[question.id] || {
      seenCount: 0,
      hits: 0,
      misses: 0,
      lastSeenMs: 0,
      lastCorrect: false,
      category: question.category,
    };
    const isOk = graded.outcome === 'exact';
    const isPart = graded.outcome === 'partiel';
    if (isOk) {
      correctCount += 1;
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
      if (prev.misses > 0) comebackHit = true;
      if (question.difficulty >= 3 || question.format === 'etude_de_cas') complexSolved = true;
      if (mode === 'revision' && prev.seenCount > 0) durableHit = true;
    } else if (isPart) {
      partialCount += 1;
    } else {
      streak = 0;
    }
    accuracyAdditions.push(graded.scoreCredit);
    catAdditions.push(question.category);
    nextStats[question.id] = {
      seenCount: prev.seenCount + 1,
      hits: prev.hits + (isOk ? 1 : 0),
      misses: prev.misses + (graded.outcome === 'incorrect' ? 1 : 0),
      lastSeenMs: nowMs,
      lastCorrect: isOk,
      category: question.category,
    };
  }

  const totalCount = Math.max(1, results.length);
  const rawCredit = correctCount + partialCount * 0.5;
  const scorePct = Math.round((rawCredit / totalCount) * 100);

  // XP pédagogiques : valorise effort, exactitude, difficulté et progression (jamais uniquement la vitesse)
  const xpEarned = Math.min(
    120,
    Math.round(
      10 +
        correctCount * (8 + playedDifficulty * 2) +
        partialCount * 4 +
        (comebackHit ? 10 : 0) +
        (mode === 'quotidien' ? 12 : 0)
    )
  );

  // Progression de niveau basée sur résultats ET régularité (fenêtre glissante des 16 dernières réponses)
  const nextWindow = [...profile.recentAccuracyWindow, ...accuracyAdditions].slice(-16);
  let nextLevel = profile.currentLevel;
  let leveledUp = false;
  if (nextWindow.length >= 6) {
    const avg = nextWindow.reduce((s, v) => s + v, 0) / nextWindow.length;
    if (avg >= 0.8 && nextLevel < 4) {
      nextLevel = (nextLevel + 1) as DifficultyLevel;
      leveledUp = true;
    } else if (avg < 0.35 && nextLevel > 1) {
      nextLevel = (nextLevel - 1) as DifficultyLevel;
    }
  }

  const nextDailyDates =
    mode === 'quotidien' && !profile.dailyCompletedDates.includes(todayDateKey)
      ? [...profile.dailyCompletedDates, todayDateKey].slice(-60)
      : profile.dailyCompletedDates;

  // Attribution des badges (strictement idempotente)
  const existingIds = new Set(profile.badges.map((b) => b.id));
  const newlyUnlockedBadges: GameBadge[] = [];
  const tryGrant = (id: GameBadgeId, cond: boolean) => {
    if (cond && !existingIds.has(id)) {
      existingIds.add(id);
      newlyUnlockedBadges.push({ ...ALL_GAME_BADGES[id], unlockedAtIso: nowIso });
    }
  };

  tryGrant('first_win', correctCount > 0 || profile.totalCorrect > 0);
  tryGrant('comeback_hero', comebackHit);
  tryGrant('streak_3', bestStreak >= 3);
  tryGrant('streak_7', bestStreak >= 7);
  tryGrant('level_up', leveledUp);
  tryGrant('complex_solver', complexSolved);
  tryGrant('durable_mind', durableHit);
  tryGrant('daily_regular', nextDailyDates.length >= 3);

  const summary: IntelligenceGameAttemptSummary = {
    attemptId,
    mode,
    difficulty: playedDifficulty,
    scorePct,
    correctCount,
    partialCount,
    totalCount: results.length,
    xpEarned,
    completedAtIso: nowIso,
  };

  const updatedProfile: IntelligenceGameProfile = {
    currentLevel: nextLevel,
    xp: profile.xp + xpEarned,
    currentStreak: streak,
    bestStreak,
    totalPlayed: profile.totalPlayed + 1,
    totalCorrect: profile.totalCorrect + correctCount,
    totalPartial: profile.totalPartial + partialCount,
    totalAnswered: profile.totalAnswered + results.length,
    recentCategories: [...profile.recentCategories, ...catAdditions].slice(-12),
    recentAccuracyWindow: nextWindow,
    questionStats: nextStats,
    badges: [...profile.badges, ...newlyUnlockedBadges],
    completedAttemptIds: [...profile.completedAttemptIds, attemptId].slice(-120),
    dailyCompletedDates: nextDailyDates,
    history: [summary, ...profile.history].slice(0, 30),
  };

  return { updatedProfile, xpEarned, newlyUnlockedBadges, leveledUp, wasDuplicate: false };
}
