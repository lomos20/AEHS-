import type { LessonExercise } from '../data/curriculumTypes';
import { normalizeExerciseQuestionKey } from './exerciseBankGenerator';

/**
 * Moteur d'apprentissage adaptatif AEHS :
 * - Mémoire anti-répétition étendue au cours entier (pas seulement à la séance)
 * - Empreinte canonique de concept (évite de confondre reformulation / changement de chiffre et nouvelle notion)
 * - Calibrage adaptatif du nombre d'exercices essentiels (jamais un chiffre rigide)
 * - Correction déterministe instantanée pour les réponses calculées/exactes (réduit latence & coûts IA)
 * - Suivi local des indicateurs de validation (avant/après sur groupe pilote)
 */

export type EvalModeKind = 'deterministic' | 'ai';

export interface QuestionAttemptRecord {
  sessionId: string;
  variantKey: string;
  canonicalKey: string;
  competency: string;
  dimension?: string;
  correct: boolean;
  evalMode: EvalModeKind;
  timestampMs: number;
  roundSeed: number;
}

export interface CompetencyMasteryState {
  hits: number;
  misses: number;
  consecutiveHits: number;
  lastAttemptMs: number;
  masteredAtMs?: number;
}

export interface CourseQuestionMemory {
  courseId: string;
  seenVariantKeys: string[];
  seenCanonicalStats: Record<
    string,
    {
      count: number;
      lastSeenMs: number;
      lastCorrect: boolean;
      competency: string;
      sessionIds: string[];
    }
  >;
  competencies: Record<string, CompetencyMasteryState>;
  attempts: QuestionAttemptRecord[];
}

export type SatisfactionPulse = 'trop_long' | 'juste_bien' | 'trop_rapide';

export interface AdaptiveMetricsStore {
  sessionsStarted: number;
  sessionsCompleted: number;
  totalDurationSec: number;
  questionsPresented: number;
  questionsRepeated: number;
  firstAttemptTotal: number;
  firstAttemptCorrect: number;
  durableChecksTotal: number;
  durableChecksHits: number;
  deterministicEvals: number;
  aiEvals: number;
  remediationChecks?: number;
  remediationImproved?: number;
  tutorCalls?: number;
  satisfaction: Record<SatisfactionPulse, number>;
  updatedAtMs: number;
}

export interface AdaptiveMetricsSummary {
  sessionsCompleted: number;
  sessionsStarted: number;
  avgSessionDurationSec: number;
  repetitionRatePct: number;
  successRatePct: number;
  abandonmentRatePct: number;
  durableMasteryPct: number;
  aiSharePct: number;
  deterministicSharePct: number;
  estimatedAiSavingsUsd: number;
  totalEvaluations: number;
  remediationImprovementPct: number;
  tutorCalls: number;
  satisfaction: Record<SatisfactionPulse, number>;
}

const MEMORY_KEY_PREFIX = 'aehs_course_memory_v1_';
const METRICS_STORAGE_KEY = 'aehs_adaptive_metrics_v1';

const FRENCH_STOPWORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'd', 'l', 'au', 'aux',
  'et', 'ou', 'en', 'dans', 'par', 'pour', 'sur', 'avec', 'sans', 'sous',
  'est', 'sont', 'ete', 'etre', 'avoir', 'ont', 'fait', 'faire', 'que', 'qui',
  'quoi', 'quel', 'quelle', 'quels', 'quelles', 'comment', 'combien', 'pourquoi',
  'ce', 'cet', 'cette', 'ces', 'se', 'sa', 'son', 'ses', 'leur', 'leurs',
  'ne', 'pas', 'plus', 'tres', 'bien', 'peut', 'faut', 'si', 'a', 'y', 'on',
  'tu', 'te', 'ton', 'ta', 'tes', 'vous', 'votre', 'vos', 'il', 'elle', 'ils',
  'elles', 'nous', 'notre', 'nos', 'c', 'qu', 'n', 's', 'm', 't',
]);

function safeLearnerKey(learnerName?: string): string {
  const clean = (learnerName || 'aehs_learner')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return clean || 'aehs_learner';
}

function getCourseMemoryKey(courseId: string, learnerName?: string): string {
  return `${MEMORY_KEY_PREFIX}${safeLearnerKey(learnerName)}_${courseId}`;
}

/**
 * Calcule une empreinte canonique de concept : retire chiffres, montants, accents
 * et mots vides afin de distinguer une vraie nouvelle notion d'une simple variante numérique.
 */
export function computeCanonicalConceptKey(question: string): string {
  const tokens = (question || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b\d+(?:[.,]\d+)?\b/g, ' NUM ')
    .replace(/[^a-z\s]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 3 && tok !== 'num' && !FRENCH_STOPWORDS.has(tok));
  return Array.from(new Set(tokens)).sort().slice(0, 10).join('_') || normalizeExerciseQuestionKey(question).slice(0, 48);
}

export function inferCompetencyTag(
  ex: Pick<LessonExercise, 'typeLabel' | 'corePrinciple' | 'question' | 'type'>,
  fallbackSessionTitle: string
): string {
  const label = (ex.typeLabel || '').split('·')[0].trim();
  if (label.length >= 4 && label.length <= 48) return label;
  const principle = (ex.corePrinciple || '').trim();
  if (principle.length >= 6 && principle.length <= 52) return principle;
  return fallbackSessionTitle.trim().slice(0, 48) || ex.type || 'Maîtrise du cours';
}

export function createEmptyCourseMemory(courseId: string): CourseQuestionMemory {
  return {
    courseId,
    seenVariantKeys: [],
    seenCanonicalStats: {},
    competencies: {},
    attempts: [],
  };
}

export function loadCourseQuestionMemory(courseId: string, learnerName?: string): CourseQuestionMemory {
  try {
    if (typeof window === 'undefined') return createEmptyCourseMemory(courseId);
    const raw = window.localStorage.getItem(getCourseMemoryKey(courseId, learnerName));
    if (!raw) return createEmptyCourseMemory(courseId);
    const parsed = JSON.parse(raw) as Partial<CourseQuestionMemory>;
    return {
      courseId,
      seenVariantKeys: Array.isArray(parsed.seenVariantKeys)
        ? parsed.seenVariantKeys.filter((k): k is string => typeof k === 'string').slice(-300)
        : [],
      seenCanonicalStats:
        parsed.seenCanonicalStats && typeof parsed.seenCanonicalStats === 'object'
          ? parsed.seenCanonicalStats
          : {},
      competencies:
        parsed.competencies && typeof parsed.competencies === 'object'
          ? parsed.competencies
          : {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts.slice(-120) : [],
    };
  } catch {
    return createEmptyCourseMemory(courseId);
  }
}

export function saveCourseQuestionMemory(memory: CourseQuestionMemory, learnerName?: string): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      getCourseMemoryKey(memory.courseId, learnerName),
      JSON.stringify({
        ...memory,
        seenVariantKeys: memory.seenVariantKeys.slice(-300),
        attempts: memory.attempts.slice(-120),
      })
    );
  } catch {
    // Ignore storage quota errors silently
  }
}

export function recordQuestionAttempt(params: {
  memory: CourseQuestionMemory;
  learnerName?: string;
  sessionId: string;
  question: string;
  competency: string;
  dimension?: string;
  correct: boolean;
  evalMode: EvalModeKind;
  roundSeed: number;
}): { updatedMemory: CourseQuestionMemory; wasRepeatedInCourse: boolean; wasDurableCheck: boolean } {
  const { memory, learnerName, sessionId, question, competency, dimension, correct, evalMode, roundSeed } = params;
  const variantKey = normalizeExerciseQuestionKey(question);
  const canonicalKey = computeCanonicalConceptKey(question);
  const now = Date.now();

  const alreadyVariant = memory.seenVariantKeys.includes(variantKey);
  const prevStat = memory.seenCanonicalStats[canonicalKey];
  const wasRepeatedInCourse = alreadyVariant || Boolean(prevStat && prevStat.count > 0);
  const wasDurableCheck = Boolean(
    prevStat && prevStat.count > 0 && now - prevStat.lastSeenMs >= 1000 * 60 * 5
  );

  const nextSeenVariants = alreadyVariant
    ? memory.seenVariantKeys
    : [...memory.seenVariantKeys, variantKey].slice(-300);

  const nextSessionIds = prevStat
    ? Array.from(new Set([...prevStat.sessionIds, sessionId])).slice(-10)
    : [sessionId];

  const nextCanonicalStats = {
    ...memory.seenCanonicalStats,
    [canonicalKey]: {
      count: (prevStat?.count || 0) + 1,
      lastSeenMs: now,
      lastCorrect: correct,
      competency,
      sessionIds: nextSessionIds,
    },
  };

  const prevComp = memory.competencies[competency] || {
    hits: 0,
    misses: 0,
    consecutiveHits: 0,
    lastAttemptMs: 0,
  };
  const nextConsecutive = correct ? prevComp.consecutiveHits + 1 : 0;
  const nextComp: CompetencyMasteryState = {
    hits: prevComp.hits + (correct ? 1 : 0),
    misses: prevComp.misses + (correct ? 0 : 1),
    consecutiveHits: nextConsecutive,
    lastAttemptMs: now,
    masteredAtMs:
      nextConsecutive >= 2 || (prevComp.hits + (correct ? 1 : 0) >= 2 && prevComp.misses === 0)
        ? prevComp.masteredAtMs || now
        : prevComp.masteredAtMs,
  };

  const nextAttempts: QuestionAttemptRecord[] = [
    ...memory.attempts,
    {
      sessionId,
      variantKey,
      canonicalKey,
      competency,
      dimension,
      correct,
      evalMode,
      timestampMs: now,
      roundSeed,
    },
  ].slice(-120);

  const updatedMemory: CourseQuestionMemory = {
    courseId: memory.courseId,
    seenVariantKeys: nextSeenVariants,
    seenCanonicalStats: nextCanonicalStats,
    competencies: {
      ...memory.competencies,
      [competency]: nextComp,
    },
    attempts: nextAttempts,
  };

  saveCourseQuestionMemory(updatedMemory, learnerName);
  return { updatedMemory, wasRepeatedInCourse, wasDurableCheck };
}

export interface AdaptiveCountPlan {
  essentialCount: number;
  minRequiredToPass: number;
  rationale: string;
  isAcceleratedByMastery: boolean;
}

/**
 * Détermine le nombre d'exercices essentiels de manière adaptative (jamais figé à 3).
 * Une séance complexe ou fragile conserve 5 à 6 exercices ; une séance maîtrisée
 * descend à 4 exercices essentiels avec entraînement supplémentaire facultatif.
 */
export function computeAdaptiveEssentialCount(params: {
  stageCategory: string;
  difficultyTier: string;
  sessionDurationHours: number;
  priorMasteryRate: number | null;
  hasPriorMisses: boolean;
  remediationCount?: number;
}): AdaptiveCountPlan {
  const {
    stageCategory,
    difficultyTier,
    sessionDurationHours,
    priorMasteryRate,
    hasPriorMisses,
    remediationCount,
  } = params;

  if (typeof remediationCount === 'number' && remediationCount > 0) {
    const count = Math.max(1, Math.min(5, remediationCount));
    const minReq = count === 1 ? 1 : Math.max(1, Math.ceil(count * 0.75));
    return {
      essentialCount: count,
      minRequiredToPass: minReq,
      rationale: `Reprise ciblée sur ${count} notion${count > 1 ? 's' : ''} à consolider (exercices déjà maîtrisés non répétés).`,
      isAcceleratedByMastery: false,
    };
  }

  const isAdvancedStage =
    stageCategory === 'universite' ||
    stageCategory === 'superieur' ||
    stageCategory === 'master' ||
    stageCategory === 'doctorat';
  const isAdvancedTier = difficultyTier === 'Maîtrise' || difficultyTier === 'Expertise';
  const isHeavySession = sessionDurationHours >= 4;

  // Séance complexe ou antécédents d'erreurs → exige plus d'approfondissement (6 exercices)
  if (hasPriorMisses || (isAdvancedStage && isHeavySession) || (isAdvancedTier && isHeavySession)) {
    return {
      essentialCount: 6,
      minRequiredToPass: 5,
      rationale: hasPriorMisses
        ? '6 exercices ciblés pour consolider durablement les notions fragiles.'
        : 'Séance complexe : 6 exercices pour garantir la maîtrise complète.',
      isAcceleratedByMastery: false,
    };
  }

  // Maîtrise forte déjà démontrée sur le cours (sans erreur récente) → 4 exercices essentiels
  if (
    priorMasteryRate !== null &&
    priorMasteryRate >= 0.85 &&
    !isHeavySession &&
    !isAdvancedStage
  ) {
    return {
      essentialCount: 4,
      minRequiredToPass: 3,
      rationale: 'Maîtrise solide détectée : 4 exercices essentiels (approfondissement facultatif disponible).',
      isAcceleratedByMastery: true,
    };
  }

  // Niveau maternelle/primaire léger → 4 exercices essentiels pour garder l'attention vive
  if ((stageCategory === 'maternelle' || stageCategory === 'primaire') && !isHeavySession) {
    return {
      essentialCount: 4,
      minRequiredToPass: 3,
      rationale: 'Rythme adapté : 4 exercices essentiels pour apprendre sans fatigue.',
      isAcceleratedByMastery: false,
    };
  }

  // Parcours standard équilibré → 5 exercices essentiels (4/5 = 80 %)
  return {
    essentialCount: 5,
    minRequiredToPass: 4,
    rationale: 'Parcours équilibré : 5 exercices essentiels (entraînement bonus accessible à volonté).',
    isAcceleratedByMastery: false,
  };
}

export function getCourseMasteryRate(memory: CourseQuestionMemory): {
  rate: number | null;
  totalAttempts: number;
  hasRecentMisses: boolean;
} {
  const recent = memory.attempts.slice(-12);
  if (recent.length < 3) {
    return { rate: null, totalAttempts: recent.length, hasRecentMisses: false };
  }
  const hits = recent.filter((a) => a.correct).length;
  const lastFourMisses = recent.slice(-4).filter((a) => !a.correct).length;
  return {
    rate: hits / recent.length,
    totalAttempts: recent.length,
    hasRecentMisses: lastFourMisses >= 2,
  };
}

/**
 * Trie un pool d'exercices pour éviter les répétitions inutiles au niveau du cours :
 * 0 = notion ET formulation jamais vues dans le cours
 * 1 = nouvelle variante d'une notion précédemment ratée (priorité de remédiation)
 * 2 = nouvelle variante d'une notion déjà vue
 * 3 = question exacte déjà vue (en dernier recours / révision)
 */
export function rankPoolAntiRepetition<T extends LessonExercise>(params: {
  pool: T[];
  memory: CourseQuestionMemory;
  targetCompetencies?: string[];
  sessionTitle: string;
}): Array<{ exercise: T; noveltyRank: number; isAlreadySeen: boolean; isVariantOfSeen: boolean }> {
  const { pool, memory, targetCompetencies, sessionTitle } = params;
  const seenVariants = new Set(memory.seenVariantKeys);
  const targetSet =
    targetCompetencies && targetCompetencies.length > 0 ? new Set(targetCompetencies) : null;

  return pool
    .map((exercise, origIdx) => {
      const vKey = normalizeExerciseQuestionKey(exercise.question);
      const cKey = computeCanonicalConceptKey(exercise.question);
      const comp = inferCompetencyTag(exercise, sessionTitle);
      const stat = memory.seenCanonicalStats[cKey];
      const exactSeen = seenVariants.has(vKey);
      const canonicalSeen = Boolean(stat && stat.count > 0);
      const compMatchesTarget = targetSet ? targetSet.has(comp) : false;

      let noveltyRank = 0;
      if (targetSet && compMatchesTarget && !exactSeen) {
        noveltyRank = -1; // Priorité absolue : nouvelle variante de la compétence ratée
      } else if (!exactSeen && !canonicalSeen) {
        noveltyRank = 0;
      } else if (!exactSeen && canonicalSeen && stat && !stat.lastCorrect) {
        noveltyRank = 1;
      } else if (!exactSeen && canonicalSeen) {
        noveltyRank = 2;
      } else {
        noveltyRank = 3;
      }

      return {
        exercise,
        noveltyRank,
        isAlreadySeen: exactSeen,
        isVariantOfSeen: !exactSeen && canonicalSeen,
        lastSeenMs: stat?.lastSeenMs || 0,
        origIdx,
      };
    })
    .sort((a, b) => {
      if (a.noveltyRank !== b.noveltyRank) return a.noveltyRank - b.noveltyRank;
      if (a.lastSeenMs !== b.lastSeenMs) return a.lastSeenMs - b.lastSeenMs;
      return a.origIdx - b.origIdx;
    })
    .map(({ exercise, noveltyRank, isAlreadySeen, isVariantOfSeen }) => ({
      exercise,
      noveltyRank,
      isAlreadySeen,
      isVariantOfSeen,
    }));
}

function normalizeAnswerText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, ' ')
    .replace(/\b(le|la|les|un|une|des|du|de|l|d)\b/g, ' ')
    .replace(/[^a-z0-9.,%-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSingleNumber(raw: string): { value: number; hasPct: boolean } | null {
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  const matches = cleaned.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length !== 1) return null;
  const val = Number(matches[0]);
  if (!Number.isFinite(val)) return null;
  return { value: val, hasPct: cleaned.includes('%') };
}

export interface DeterministicEvalResult {
  handled: boolean;
  passed?: boolean;
  scorePct?: number;
  feedback?: string;
  levelCriterion?: string;
  passThreshold?: number;
  reasoningSteps?: string[];
  evalMode: EvalModeKind;
}

/**
 * Correction déterministe rapide : traite localement et instantanément les réponses
 * numériques simples (calculs, quantités, pourcentages) et les réponses exactes courtes,
 * réservant l'IA aux raisonnements ouverts qui la nécessitent vraiment.
 */
export function tryDeterministicEvaluation(params: {
  expectedAnswer: string;
  learnerInput: string;
  explanation?: string;
  stageCategory?: string;
}): DeterministicEvalResult {
  const { expectedAnswer, learnerInput, explanation, stageCategory } = params;
  const exp = (expectedAnswer || '').trim();
  const inp = (learnerInput || '').trim();
  if (!exp || !inp) return { handled: false, evalMode: 'ai' };

  // Refuse les réponses trop longues / argumentées → laisse l'IA analyser le raisonnement
  if (inp.length > 52 || inp.split(/\s+/).length > 7) {
    return { handled: false, evalMode: 'ai' };
  }

  // 1) Équivalence exacte normalisée (réponses courtes factuelles, vocabulaire, vrai/faux)
  const normExp = normalizeAnswerText(exp);
  const normInp = normalizeAnswerText(inp);
  if (normExp && normInp && normExp.length <= 36) {
    if (normInp === normExp) {
      return {
        handled: true,
        passed: true,
        scorePct: 100,
        evalMode: 'deterministic',
        levelCriterion: 'Correction déterministe instantanée (correspondance exacte)',
        passThreshold: 80,
        feedback: `Exact ! « ${exp} » est bien la réponse attendue.${explanation ? ` ${explanation}` : ''}`,
        reasoningSteps: ['Comparaison directe après normalisation des accents et de la casse.'],
      };
    }
    // Pour une réponse oui/non ou vrai/faux explicite
    const boolMap: Record<string, boolean> = {
      oui: true, vrai: true, exact: true, 'c est vrai': true,
      non: false, faux: false, 'c est faux': false,
    };
    if (normExp in boolMap && normInp in boolMap) {
      const ok = boolMap[normExp] === boolMap[normInp];
      return {
        handled: true,
        passed: ok,
        scorePct: ok ? 100 : 0,
        evalMode: 'deterministic',
        levelCriterion: 'Correction déterministe instantanée (validation logique)',
        passThreshold: 80,
        feedback: ok
          ? `Bonne réponse !${explanation ? ` ${explanation}` : ''}`
          : `Réponse attendue : « ${exp} ».${explanation ? ` ${explanation}` : ''}`,
      };
    }
  }

  // 2) Réponse purement numérique / calcul (addition, comptage, pourcentage, montant simple)
  const expNum = extractSingleNumber(exp);
  const inpNum = extractSingleNumber(inp);
  if (
    expNum &&
    inpNum &&
    exp.length <= 28 &&
    !/[a-z]{5,}/i.test(exp.replace(/\b(jetons|euros?|dollars?|francs?|minutes?|heures?|jours?|mois|pourcent|billes|pommes|eleves|points|metres?|litres?)\b/gi, ''))
  ) {
    const tol = Math.max(0.01, Math.abs(expNum.value) * 0.005);
    const sameValue = Math.abs(inpNum.value - expNum.value) <= tol;
    const isYoung = stageCategory === 'maternelle' || stageCategory === 'primaire';
    return {
      handled: true,
      passed: sameValue,
      scorePct: sameValue ? 100 : 10,
      evalMode: 'deterministic',
      levelCriterion: 'Correction déterministe instantanée (calcul vérifié)',
      passThreshold: 80,
      feedback: sameValue
        ? isYoung
          ? `Bravo ! La valeur ${exp} est exacte.${explanation ? ` ${explanation}` : ''}`
          : `Calcul exact (${exp}).${explanation ? ` ${explanation}` : ''}`
        : `Ce n’est pas tout à fait cela : le résultat attendu est ${exp}.${explanation ? ` ${explanation}` : ''}`,
      reasoningSteps: [
        `Valeur saisie : ${inpNum.value} · Valeur attendue : ${expNum.value} (tolérance arithmétique appliquée).`,
      ],
    };
  }

  // Tout le reste (raisonnement, phrase explicative, nuance) passe par l'IA
  return { handled: false, evalMode: 'ai' };
}

function defaultMetricsStore(): AdaptiveMetricsStore {
  return {
    sessionsStarted: 0,
    sessionsCompleted: 0,
    totalDurationSec: 0,
    questionsPresented: 0,
    questionsRepeated: 0,
    firstAttemptTotal: 0,
    firstAttemptCorrect: 0,
    durableChecksTotal: 0,
    durableChecksHits: 0,
    deterministicEvals: 0,
    aiEvals: 0,
    satisfaction: {
      trop_long: 0,
      juste_bien: 0,
      trop_rapide: 0,
    },
    updatedAtMs: Date.now(),
  };
}

export function loadAdaptiveMetrics(): AdaptiveMetricsStore {
  try {
    if (typeof window === 'undefined') return defaultMetricsStore();
    const raw = window.localStorage.getItem(METRICS_STORAGE_KEY);
    if (!raw) return defaultMetricsStore();
    const parsed = JSON.parse(raw) as Partial<AdaptiveMetricsStore>;
    return {
      ...defaultMetricsStore(),
      ...parsed,
      satisfaction: {
        trop_long: Number(parsed.satisfaction?.trop_long) || 0,
        juste_bien: Number(parsed.satisfaction?.juste_bien) || 0,
        trop_rapide: Number(parsed.satisfaction?.trop_rapide) || 0,
      },
    };
  } catch {
    return defaultMetricsStore();
  }
}

function saveAdaptiveMetrics(store: AdaptiveMetricsStore): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      METRICS_STORAGE_KEY,
      JSON.stringify({ ...store, updatedAtMs: Date.now() })
    );
  } catch {
    // Ignore quota errors
  }
}

export function trackSessionStartMetric(): void {
  const s = loadAdaptiveMetrics();
  s.sessionsStarted += 1;
  saveAdaptiveMetrics(s);
}

export function trackQuestionEvalMetric(params: {
  correct: boolean;
  evalMode: EvalModeKind;
  wasRepeatedInCourse: boolean;
  wasDurableCheck: boolean;
  isFirstAttempt: boolean;
}): void {
  const s = loadAdaptiveMetrics();
  s.questionsPresented += 1;
  if (params.wasRepeatedInCourse) s.questionsRepeated += 1;
  if (params.isFirstAttempt) {
    s.firstAttemptTotal += 1;
    if (params.correct) s.firstAttemptCorrect += 1;
  }
  if (params.wasDurableCheck) {
    s.durableChecksTotal += 1;
    if (params.correct) s.durableChecksHits += 1;
  }
  if (params.evalMode === 'deterministic') s.deterministicEvals += 1;
  else s.aiEvals += 1;
  saveAdaptiveMetrics(s);
}

export function trackSessionCompleteMetric(durationSec: number): void {
  const s = loadAdaptiveMetrics();
  s.sessionsCompleted += 1;
  s.totalDurationSec += Math.max(10, Math.min(7200, Math.round(durationSec)));
  saveAdaptiveMetrics(s);
}

export function trackSatisfactionPulse(pulse: SatisfactionPulse): void {
  const s = loadAdaptiveMetrics();
  s.satisfaction[pulse] = (s.satisfaction[pulse] || 0) + 1;
  saveAdaptiveMetrics(s);
}

export function getAdaptiveMetricsSummary(): AdaptiveMetricsSummary {
  const s = loadAdaptiveMetrics();
  const totalEvals = s.deterministicEvals + s.aiEvals;
  const avgSessionDurationSec =
    s.sessionsCompleted > 0 ? Math.round(s.totalDurationSec / s.sessionsCompleted) : 0;
  const repetitionRatePct =
    s.questionsPresented > 0
      ? Math.round((s.questionsRepeated / s.questionsPresented) * 100)
      : 0;
  const successRatePct =
    s.firstAttemptTotal > 0
      ? Math.round((s.firstAttemptCorrect / s.firstAttemptTotal) * 100)
      : 0;
  const abandonmentRatePct =
    s.sessionsStarted > 0
      ? Math.max(0, Math.round(((s.sessionsStarted - s.sessionsCompleted) / s.sessionsStarted) * 100))
      : 0;
  const durableMasteryPct =
    s.durableChecksTotal > 0
      ? Math.round((s.durableChecksHits / s.durableChecksTotal) * 100)
      : 0;
  const aiSharePct = totalEvals > 0 ? Math.round((s.aiEvals / totalEvals) * 100) : 0;
  const deterministicSharePct = totalEvals > 0 ? 100 - aiSharePct : 0;
  // Estimation prudente ~0,0008 $ économisé par appel IA évité
  const estimatedAiSavingsUsd = Math.round(s.deterministicEvals * 0.0008 * 1000) / 1000;

  const remediationChecks = s.remediationChecks || 0;
  const remediationImproved = s.remediationImproved || 0;
  const remediationImprovementPct =
    remediationChecks > 0 ? Math.round((remediationImproved / remediationChecks) * 100) : 0;

  return {
    sessionsCompleted: s.sessionsCompleted,
    sessionsStarted: s.sessionsStarted,
    avgSessionDurationSec,
    repetitionRatePct,
    successRatePct,
    abandonmentRatePct,
    durableMasteryPct,
    aiSharePct,
    deterministicSharePct,
    estimatedAiSavingsUsd,
    totalEvaluations: totalEvals,
    remediationImprovementPct,
    tutorCalls: s.tutorCalls || 0,
    satisfaction: s.satisfaction,
  };
}

export function trackRemediationOutcomeMetric(improved: boolean): void {
  const s = loadAdaptiveMetrics();
  s.remediationChecks = (s.remediationChecks || 0) + 1;
  if (improved) s.remediationImproved = (s.remediationImproved || 0) + 1;
  saveAdaptiveMetrics(s);
}

export function trackTutorCallMetric(): void {
  const s = loadAdaptiveMetrics();
  s.tutorCalls = (s.tutorCalls || 0) + 1;
  saveAdaptiveMetrics(s);
}

// === CHANTIER 1 : 4 NIVEAUX DE MAÎTRISE DURABLE & DIAGNOSTIC GLOBAL ===

export type DurableMasteryTier =
  | 'non_maitrisee'
  | 'reussite_ponctuelle'
  | 'comprehension_confirmee'
  | 'maitrise_consolidee'
  | 'maitrise_durable';

export const DURABLE_MASTERY_LABELS: Record<DurableMasteryTier, string> = {
  non_maitrisee: 'À travailler',
  reussite_ponctuelle: 'Réussite ponctuelle',
  comprehension_confirmee: 'Compréhension confirmée',
  maitrise_consolidee: 'Maîtrise consolidée',
  maitrise_durable: 'Maîtrise durable (J+10 / J+30)',
};

/**
 * Classifie une compétence en 4 paliers de maîtrise durable (jamais d'incapacité
 * déduite d'une seule mauvaise réponse ; une seule réussite reste « ponctuelle »).
 */
export function classifyDurableMastery(
  stat: CompetencyMasteryState,
  nowMs = Date.now()
): DurableMasteryTier {
  const total = stat.hits + stat.misses;
  if (total === 0) return 'non_maitrisee';
  const rate = stat.hits / total;
  const daysSinceMastery = stat.masteredAtMs
    ? Math.max(0, (nowMs - stat.masteredAtMs) / 86_400_000)
    : 0;
  const daysSinceLast = stat.lastAttemptMs
    ? Math.max(0, (nowMs - stat.lastAttemptMs) / 86_400_000)
    : 0;

  if (stat.hits >= 4 && stat.consecutiveHits >= 3 && rate >= 0.85 && (daysSinceMastery >= 10 || daysSinceLast >= 10)) {
    return 'maitrise_durable';
  }
  if (stat.hits >= 3 && stat.consecutiveHits >= 2 && rate >= 0.75) {
    return 'maitrise_consolidee';
  }
  if (stat.hits >= 2 && rate >= 0.65) {
    return 'comprehension_confirmee';
  }
  if (stat.hits >= 1 && (stat.misses === 0 || stat.consecutiveHits >= 1)) {
    return 'reussite_ponctuelle';
  }
  return 'non_maitrisee';
}

export interface DiagnosticCompetencyItem {
  courseId: string;
  competency: string;
  tier: DurableMasteryTier;
  hits: number;
  misses: number;
  accuracyPct: number;
  isRecurringError: boolean;
  needsReview: boolean;
}

export interface LearnerDiagnosticSnapshot {
  totalTrackedCompetencies: number;
  mastered: DiagnosticCompetencyItem[]; // consolidée ou durable
  partial: DiagnosticCompetencyItem[]; // ponctuelle ou confirmée
  needsWork: DiagnosticCompetencyItem[]; // non maîtrisée ou erreurs récurrentes
  recurringErrors: DiagnosticCompetencyItem[]; // misses >= 2 et pas encore maîtrisée
  byDimension: Record<string, { hits: number; attempts: number }>;
  totalAttemptsLogged: number;
}

/**
 * Agrège l'ensemble des mémoires par cours de l'apprenant en un diagnostic évolutif.
 */
export function buildLearnerDiagnosticSnapshot(learnerName?: string): LearnerDiagnosticSnapshot {
  const empty: LearnerDiagnosticSnapshot = {
    totalTrackedCompetencies: 0,
    mastered: [],
    partial: [],
    needsWork: [],
    recurringErrors: [],
    byDimension: {},
    totalAttemptsLogged: 0,
  };
  if (typeof window === 'undefined') return empty;

  const prefix = `${MEMORY_KEY_PREFIX}${safeLearnerKey(learnerName)}_`;
  const allItems: DiagnosticCompetencyItem[] = [];
  const byDimension: Record<string, { hits: number; attempts: number }> = {};
  let totalAttemptsLogged = 0;
  const nowMs = Date.now();

  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const mem = JSON.parse(raw) as Partial<CourseQuestionMemory>;
      const courseId = mem.courseId || k.slice(prefix.length);

      if (mem.competencies && typeof mem.competencies === 'object') {
        for (const [comp, stat] of Object.entries(mem.competencies)) {
          if (!stat) continue;
          const total = stat.hits + stat.misses;
          if (total === 0) continue;
          const tier = classifyDurableMastery(stat, nowMs);
          const accuracyPct = Math.round((stat.hits / total) * 100);
          const isRecurringError = stat.misses >= 2 && stat.consecutiveHits < 2;
          const daysSince = stat.lastAttemptMs ? (nowMs - stat.lastAttemptMs) / 86_400_000 : 0;
          const needsReview =
            tier === 'non_maitrisee' ||
            isRecurringError ||
            (tier === 'reussite_ponctuelle' && daysSince >= 1) ||
            (tier === 'comprehension_confirmee' && daysSince >= 3) ||
            (tier === 'maitrise_consolidee' && daysSince >= 10);

          allItems.push({
            courseId,
            competency: comp,
            tier,
            hits: stat.hits,
            misses: stat.misses,
            accuracyPct,
            isRecurringError,
            needsReview,
          });
        }
      }

      if (Array.isArray(mem.attempts)) {
        totalAttemptsLogged += mem.attempts.length;
        for (const att of mem.attempts) {
          if (!att?.dimension) continue;
          const cur = byDimension[att.dimension] || { hits: 0, attempts: 0 };
          cur.attempts += 1;
          if (att.correct) cur.hits += 1;
          byDimension[att.dimension] = cur;
        }
      }
    }
  } catch {
    return empty;
  }

  return {
    totalTrackedCompetencies: allItems.length,
    mastered: allItems.filter(
      (i) => i.tier === 'maitrise_consolidee' || i.tier === 'maitrise_durable'
    ),
    partial: allItems.filter(
      (i) => i.tier === 'reussite_ponctuelle' || i.tier === 'comprehension_confirmee'
    ),
    needsWork: allItems.filter((i) => i.tier === 'non_maitrisee' || i.isRecurringError),
    recurringErrors: allItems
      .filter((i) => i.isRecurringError)
      .sort((a, b) => b.misses - a.misses),
    byDimension,
    totalAttemptsLogged,
  };
}

