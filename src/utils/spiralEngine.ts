import { AcademicStage, Course, LessonSession } from '../data/curriculumTypes';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { ConfidenceLevel, MemoryReviewItem, WeeklyQuestStats } from '../types/virtualLife';
import { seededShuffle, hashSeed, PositionBag } from '../engine/seededRandom';
import { shuffleQuizQuestionWithBag } from '../engine/assessmentEngineV2';
import { getLinksForStage, InterdisciplinaryLink } from '../data/interdisciplinaryGraph';

export type SpiralMicroStepId =
  | 'micro_cours_1'
  | 'rappel_actif'
  | 'micro_cours_2'
  | 'reactivation_anterieure'
  | 'mini_cas_interdisciplinaire'
  | 'remediation_synthese';

export interface SpiralMicroStep {
  id: SpiralMicroStepId;
  order: number;
  title: string;
  phaseLabel: 'Apprendre' | 'Comprendre' | 'Appliquer' | 'Remédier & Ancrer';
  difficultyLabel: string;
  challengePrompt: string;
  masteryGate: string;
  summary: string;
  targetTab: 'cours' | 'exercices' | 'simulateur';
  spacedIntervalsDays: number[];
}

export interface SpiralSessionPlan {
  sessionId: string;
  steps: SpiralMicroStep[];
  spacedScheduleLabels: string[];
  linkedBridge?: InterdisciplinaryLink;
}

export const AEHS_SPACED_INTERVALS_DAYS = [1, 3, 10, 30];

export const LEITNER_5_BOX_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

export type SkillMasteryTier = 'Découverte' | 'Pratique' | 'Maîtrise';

export interface AttemptHistoryEntry {
  itemId: string;
  lastSeenDateKey: string;
  wasCorrect: boolean;
}

export interface DailyPlanSegmentItem {
  id: string;
  segment: 'review_3m' | 'new_5m' | 'blitz_2m';
  isInterleavedPrior: boolean;
  courseId: string;
  courseName: string;
  stageTitle: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: number;
  leitnerBox: 1 | 2 | 3 | 4 | 5;
  highConfidenceMistake?: boolean;
}

export interface DailyTenMinutePlan {
  totalMinutes: 10;
  reviewMinutes: 3;
  newLearningMinutes: 5;
  blitzMinutes: 2;
  interleavedCount: number;
  interleavedPct: number;
  reviewItems: DailyPlanSegmentItem[];
  newLearningItems: DailyPlanSegmentItem[];
  blitzItems: DailyPlanSegmentItem[];
  allItems: DailyPlanSegmentItem[];
}

export interface WeeklyStreakEvaluation {
  streakDays: number;
  graceDaysUsedThisWeek: number;
  graceDayRemaining: boolean;
  activeToday: boolean;
}

export interface WeeklyQuestsStatus {
  weekKey: string;
  quests: Array<{
    id: 'sessions' | 'mock_exam' | 'simulator_case';
    label: string;
    current: number;
    target: number;
    completed: boolean;
  }>;
  completedCount: number;
}

export interface SkillBadgeSummary {
  id: string;
  label: string;
  minLevel: 'maternelle' | 'primaire' | 'secondaire' | 'universite';
  unlocked: boolean;
  tier: SkillMasteryTier;
}

export function getLeitnerBoxIntervalDays(box: number): number {
  const clamped = Math.max(1, Math.min(5, Math.round(box))) as 1 | 2 | 3 | 4 | 5;
  return LEITNER_5_BOX_INTERVALS_DAYS[clamped - 1];
}

export function inferInitialLeitnerBox(item: MemoryReviewItem): 1 | 2 | 3 | 4 | 5 {
  if (item.leitnerBox && item.leitnerBox >= 1 && item.leitnerBox <= 5) {
    return item.leitnerBox;
  }
  if (item.intervalDays >= 30) return 5;
  if (item.intervalDays >= 14) return 4;
  if (item.intervalDays >= 7) return 3;
  if (item.intervalDays >= 3) return 2;
  return 1;
}

export function computeSm2ReviewSchedule(params: {
  easeFactor?: number;
  repetitions?: number;
  intervalDays?: number;
  isCorrect: boolean;
  confidenceLevel: ConfidenceLevel;
}): {
  sm2EaseFactor: number;
  sm2Repetitions: number;
  sm2IntervalDays: number;
  retentionScore: number;
} {
  const prevEf = typeof params.easeFactor === 'number' && Number.isFinite(params.easeFactor)
    ? Math.max(1.3, Math.min(3.0, params.easeFactor))
    : 2.5;
  const prevReps = Math.max(0, Math.round(params.repetitions || 0));
  const prevInterval = Math.max(1, Math.round(params.intervalDays || 1));

  // Map AEHS confidence + correctness onto SM-2 quality grade (0..5)
  const quality = !params.isCorrect
    ? params.confidenceLevel === 'maitrise'
      ? 1
      : 2
    : params.confidenceLevel === 'maitrise'
    ? 5
    : params.confidenceLevel === 'hesite'
    ? 4
    : 3;

  const efDelta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02);
  const nextEf = Math.round(Math.max(1.3, Math.min(2.8, prevEf + efDelta)) * 100) / 100;

  let nextReps = 0;
  let nextInterval = 1;
  if (quality >= 3) {
    nextReps = prevReps + 1;
    if (nextReps === 1) nextInterval = 1;
    else if (nextReps === 2) nextInterval = 6;
    else nextInterval = Math.max(1, Math.min(90, Math.round(prevInterval * nextEf)));
  } else {
    nextReps = 0;
    nextInterval = 1;
  }

  const retentionScore = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        (quality / 5) * 55 + Math.min(4, nextReps) * 8 + (nextEf - 1.3) * 8
      )
    )
  );

  return {
    sm2EaseFactor: nextEf,
    sm2Repetitions: nextReps,
    sm2IntervalDays: nextInterval,
    retentionScore,
  };
}

export function computeStreakXpMultiplier(streakDays: number): {
  multiplier: number;
  label: string;
  badgeLabel: string;
} {
  const days = Math.max(0, Math.round(streakDays || 0));
  if (days >= 90) return { multiplier: 1.5, label: '1.5x', badgeLabel: 'Flamme Or 90j+ · +50% XP' };
  if (days >= 30) return { multiplier: 1.25, label: '1.25x', badgeLabel: 'Série 30j+ · +25% XP' };
  if (days >= 7) return { multiplier: 1.1, label: '1.1x', badgeLabel: 'Élan 7j+ · +10% XP' };
  return { multiplier: 1.0, label: '1.0x', badgeLabel: 'Rythme Standard · 1.0x XP' };
}

/**
 * Règle pédagogique AEHS : les séries encouragent la régularité mais ne
 * multiplient jamais les XP liés à la preuve de maîtrise réelle d'une compétence.
 */
export function computeMasteryProofXpMultiplier(): 1.0 {
  return 1.0;
}

export function scheduleLeitnerReview(
  item: MemoryReviewItem,
  isCorrect: boolean,
  confidenceLevel: ConfidenceLevel,
  currentVirtualDay: number,
  todayDateKey?: string
): MemoryReviewItem {
  const currentBox = inferInitialLeitnerBox(item);
  const nextBox = (isCorrect ? Math.min(5, currentBox + 1) : 1) as 1 | 2 | 3 | 4 | 5;
  const leitnerInterval = getLeitnerBoxIntervalDays(nextBox);
  const sm2 = computeSm2ReviewSchedule({
    easeFactor: item.sm2EaseFactor,
    repetitions: item.sm2Repetitions ?? item.masteryLevel,
    intervalDays: item.intervalDays,
    isCorrect,
    confidenceLevel,
  });
  const intervalDays = leitnerInterval;
  const highConfidenceMistake = !isCorrect && confidenceLevel === 'maitrise';

  return {
    ...item,
    leitnerBox: nextBox,
    intervalDays,
    nextReviewDay: currentVirtualDay + intervalDays,
    masteryLevel: isCorrect
      ? Math.min(5, (item.masteryLevel || 0) + 1)
      : Math.max(0, (item.masteryLevel || 0) - 1),
    lastConfidence: confidenceLevel,
    highConfidenceMistake,
    lastReviewedDateKey: todayDateKey || item.lastReviewedDateKey,
    lastResult: isCorrect ? 'correct' : 'wrong',
    sm2EaseFactor: sm2.sm2EaseFactor,
    sm2Repetitions: sm2.sm2Repetitions,
    retentionScore: sm2.retentionScore,
  };
}

export function sortLeitnerDeck(
  items: MemoryReviewItem[],
  currentVirtualDay: number
): MemoryReviewItem[] {
  return [...items].sort((a, b) => {
    const aHighErr = a.highConfidenceMistake ? 1 : 0;
    const bHighErr = b.highConfidenceMistake ? 1 : 0;
    if (aHighErr !== bHighErr) return bHighErr - aHighErr;

    const aOverdue = currentVirtualDay - a.nextReviewDay;
    const bOverdue = currentVirtualDay - b.nextReviewDay;
    if (aOverdue !== bOverdue) return bOverdue - aOverdue;

    return inferInitialLeitnerBox(a) - inferInitialLeitnerBox(b);
  });
}

function parseIsoDayNumber(dateKey: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) return NaN;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.floor(utc / 86400000);
}

function formatDayNumberToIso(dayNum: number): string {
  const d = new Date(dayNum * 86400000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentIsoWeekKey(dateKey: string): string {
  const dayNum = parseIsoDayNumber(dateKey);
  if (Number.isNaN(dayNum)) return 'week_current';
  const d = new Date(dayNum * 86400000);
  const dayOfWeek = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayOfWeek);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function countActiveDaysInIsoWeek(activeDateKeys: string[], referenceDateKey: string): number {
  const refDay = parseIsoDayNumber(referenceDateKey);
  if (Number.isNaN(refDay)) return 0;
  const d = new Date(refDay * 86400000);
  const dayOfWeek = d.getUTCDay() || 7;
  const mondayDay = refDay - dayOfWeek + 1;
  const activeSet = new Set(activeDateKeys);
  let count = 0;
  for (let offset = 0; offset < 7; offset++) {
    if (activeSet.has(formatDayNumberToIso(mondayDay + offset))) count += 1;
  }
  return count;
}

export function shouldSuppressMasteredItem(
  history: AttemptHistoryEntry[],
  itemId: string,
  todayDateKey: string,
  antiRepetitionDays = 14
): boolean {
  const todayNum = parseIsoDayNumber(todayDateKey);
  if (Number.isNaN(todayNum)) return false;

  const latest = history.find((h) => h.itemId === itemId);
  if (!latest) return false;
  if (!latest.wasCorrect) return false;

  const seenNum = parseIsoDayNumber(latest.lastSeenDateKey);
  if (Number.isNaN(seenNum)) return false;

  const diffDays = todayNum - seenNum;
  return diffDays >= 0 && diffDays < antiRepetitionDays;
}

export function computeDifficultyWeightedXp(
  difficulty: number,
  isCorrect: boolean,
  isHighConfidence: boolean
): number {
  const level = Math.max(1, Math.min(5, Math.round(difficulty || 1)));
  if (!isCorrect) return 3;
  const base = level * 12;
  const bonus = isHighConfidence ? 4 : 0;
  return base + bonus;
}

export function evaluateSkillMasteryTier(successDateKeys: string[]): SkillMasteryTier {
  const uniqueDates = new Set(
    successDateKeys.map((k) => k.trim()).filter((k) => k.length > 0)
  );
  if (uniqueDates.size >= 3) return 'Maîtrise';
  if (uniqueDates.size >= 1) return 'Pratique';
  return 'Découverte';
}

export function evaluateWeeklyStreakWithGrace(
  activeDateKeys: string[],
  referenceDateKey: string
): WeeklyStreakEvaluation {
  const refDay = parseIsoDayNumber(referenceDateKey);
  if (Number.isNaN(refDay)) {
    return {
      streakDays: 0,
      graceDaysUsedThisWeek: 0,
      graceDayRemaining: true,
      activeToday: false,
    };
  }

  const activeSet = new Set(
    activeDateKeys
      .map((k) => parseIsoDayNumber(k))
      .filter((n) => !Number.isNaN(n) && n <= refDay)
  );

  const activeToday = activeSet.has(refDay);
  if (!activeSet.has(refDay) && !activeSet.has(refDay - 1) && !activeSet.has(refDay - 2)) {
    return {
      streakDays: 0,
      graceDaysUsedThisWeek: 0,
      graceDayRemaining: true,
      activeToday: false,
    };
  }

  let streakDays = 0;
  const graceUsedByWeek = new Map<string, number>();
  let cursor = activeToday ? refDay : refDay - 1;

  if (!activeToday && !activeSet.has(refDay - 1) && activeSet.has(refDay - 2)) {
    const yesterdayIso = formatDayNumberToIso(refDay - 1);
    const weekKey = getCurrentIsoWeekKey(yesterdayIso);
    graceUsedByWeek.set(weekKey, 1);
    cursor = refDay - 2;
  }

  for (let steps = 0; steps < 365; steps++) {
    if (activeSet.has(cursor)) {
      streakDays += 1;
      cursor -= 1;
      continue;
    }

    const cursorIso = formatDayNumberToIso(cursor);
    const weekKey = getCurrentIsoWeekKey(cursorIso);
    const usedInWeek = graceUsedByWeek.get(weekKey) || 0;

    if (usedInWeek < 1 && activeSet.has(cursor - 1) && streakDays > 0) {
      graceUsedByWeek.set(weekKey, usedInWeek + 1);
      cursor -= 1;
      continue;
    }
    break;
  }

  const currentWeekKey = getCurrentIsoWeekKey(referenceDateKey);
  const graceDaysUsedThisWeek = graceUsedByWeek.get(currentWeekKey) || 0;

  return {
    streakDays,
    graceDaysUsedThisWeek,
    graceDayRemaining: graceDaysUsedThisWeek < 1,
    activeToday,
  };
}

export function isLeaderboardAllowedForStage(
  stageId: string,
  isMinorProtected?: boolean
): boolean {
  if (isMinorProtected) return false;
  if (!stageId) return false;
  if (stageId.startsWith('stage_m') || stageId.startsWith('stage_p')) {
    return false;
  }
  return true;
}

export function evaluateWeeklyQuests(
  stats: WeeklyQuestStats | undefined,
  targetWeekKey: string
): WeeklyQuestsStatus {
  const effective =
    stats && stats.weekKey === targetWeekKey
      ? stats
      : { weekKey: targetWeekKey, sessionsCount: 0, mockExamsCount: 0, simulatorCasesCount: 0 };

  const quests: WeeklyQuestsStatus['quests'] = [
    {
      id: 'sessions',
      label: 'Compléter 3 séances de cours ou révision',
      current: Math.min(3, effective.sessionsCount || 0),
      target: 3,
      completed: (effective.sessionsCount || 0) >= 3,
    },
    {
      id: 'mock_exam',
      label: 'Réussir 1 examen blanc / bilan hebdo',
      current: Math.min(1, effective.mockExamsCount || 0),
      target: 1,
      completed: (effective.mockExamsCount || 0) >= 1,
    },
    {
      id: 'simulator_case',
      label: 'Résoudre 1 cas du simulateur d’entreprise',
      current: Math.min(1, effective.simulatorCasesCount || 0),
      target: 1,
      completed: (effective.simulatorCasesCount || 0) >= 1,
    },
  ];

  return {
    weekKey: targetWeekKey,
    quests,
    completedCount: quests.filter((q) => q.completed).length,
  };
}

export function getSkillBadgesForLearner(params: {
  stageCategory: 'maternelle' | 'primaire' | 'secondaire' | 'universite';
  skillSuccessDates: Record<string, string[]>;
  completedPracticesCount: number;
  passedJuriesCount: number;
}): SkillBadgeSummary[] {
  const { stageCategory, skillSuccessDates, completedPracticesCount, passedJuriesCount } = params;

  const evalKey = (key: string): SkillMasteryTier =>
    evaluateSkillMasteryTier(skillSuccessDates[key] || []);

  return [
    {
      id: 'badge_observation',
      label: stageCategory === 'maternelle' ? 'Explorateur attentif' : 'Précision & Observation',
      minLevel: 'maternelle',
      tier: evalKey('comp_observation'),
      unlocked: evalKey('comp_observation') === 'Maîtrise' || completedPracticesCount >= 2,
    },
    {
      id: 'badge_calcul_logique',
      label:
        stageCategory === 'maternelle'
          ? 'As des quantités'
          : stageCategory === 'primaire'
          ? 'Calculateur du marché'
          : 'Rigueur quantitative',
      minLevel: 'maternelle',
      tier: evalKey('comp_calcul'),
      unlocked: evalKey('comp_calcul') === 'Maîtrise' || completedPracticesCount >= 3,
    },
    {
      id: 'badge_syscohada_droit',
      label:
        stageCategory === 'universite'
          ? 'Conformité SYSCOHADA & OHADA'
          : 'Esprit d’analyse & Règles',
      minLevel: 'secondaire',
      tier: evalKey('comp_gestion'),
      unlocked:
        evalKey('comp_gestion') === 'Maîtrise' ||
        (passedJuriesCount >= 1 && completedPracticesCount >= 4),
    },
  ];
}

export function getStrategyEncouragement(
  isCorrect: boolean,
  confidence: ConfidenceLevel,
  context: 'srs' | 'quiz' | 'exam'
): string {
  if (!isCorrect && confidence === 'maitrise') {
    return 'Confronter une certitude à une erreur est le levier le plus puissant : fiche placée en priorité dans la boîte 1 (J+1).';
  }
  if (!isCorrect && confidence === 'hesite') {
    return 'Bonne lucidité d’avoir repéré ton hésitation : relis chaque mot-clé de l’énoncé pour lever l’ambiguïté.';
  }
  if (!isCorrect) {
    return 'Tu as identifié une notion à rebâtir : observe l’étape intermédiaire de la correction avant de retenter demain.';
  }
  if (context === 'srs' && confidence === 'hesite') {
    return 'Ta méthode de vérification a levé le doute : tu progresses d’une boîte Leitner.';
  }
  return 'Ta lecture attentive de l’énoncé et ta démarche structurée ont porté leurs fruits.';
}

export function buildDailyTenMinutePlan(params: {
  currentStage: AcademicStage;
  unlockedStages?: AcademicStage[];
  completedSessionIds: string[];
  memoryReviews: MemoryReviewItem[];
  currentVirtualDay: number;
  seedKey?: string;
}): DailyTenMinutePlan {
  const {
    currentStage,
    unlockedStages = ACADEMIC_STAGES.filter((s) => s.order <= currentStage.order),
    completedSessionIds,
    memoryReviews,
    currentVirtualDay,
    seedKey = `day_${currentVirtualDay}`,
  } = params;

  const bag = new PositionBag();

  const shuffleForPlan = (
    id: string,
    courseId: string,
    courseName: string,
    stageTitle: string,
    prompt: string,
    options: string[],
    correctIndex: number,
    explanation: string,
    segment: DailyPlanSegmentItem['segment'],
    isInterleavedPrior: boolean,
    difficulty: number,
    leitnerBox: 1 | 2 | 3 | 4 | 5,
    highConfidenceMistake?: boolean
  ): DailyPlanSegmentItem => {
    const shuffled = shuffleQuizQuestionWithBag(
      { question: prompt, options, correctIndex, explanation },
      id,
      'daily_10m',
      seedKey,
      bag
    );
    return {
      id,
      segment,
      isInterleavedPrior,
      courseId,
      courseName,
      stageTitle,
      prompt,
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      explanation,
      difficulty,
      leitnerBox,
      highConfidenceMistake,
    };
  };

  const sortedReviews = sortLeitnerDeck(memoryReviews, currentVirtualDay);
  const dueOrPriority = sortedReviews.filter(
    (m) => m.highConfidenceMistake || m.nextReviewDay <= currentVirtualDay
  );
  const reviewPool = (dueOrPriority.length > 0 ? dueOrPriority : sortedReviews).slice(0, 3);
  const reviewItems: DailyPlanSegmentItem[] = reviewPool.map((m) =>
    shuffleForPlan(
      m.id,
      m.courseId,
      m.courseName,
      m.stageTitle,
      m.prompt,
      m.options,
      m.correctIndex,
      m.explanation,
      'review_3m',
      true,
      Math.max(1, Math.min(5, inferInitialLeitnerBox(m))),
      inferInitialLeitnerBox(m),
      m.highConfidenceMistake
    )
  );

  const currentCandidates: DailyPlanSegmentItem[] = [];
  for (const course of currentStage.courses) {
    const nextSession =
      course.sessions.find((s) => !completedSessionIds.includes(s.id)) || course.sessions[0];
    if (nextSession?.checkQuestion && nextSession.checkOptions?.length >= 2) {
      currentCandidates.push(
        shuffleForPlan(
          `new_${nextSession.id}`,
          course.id,
          course.name,
          currentStage.title,
          nextSession.checkQuestion,
          nextSession.checkOptions,
          nextSession.correctIndex,
          nextSession.checkExplanation,
          'new_5m',
          false,
          Math.min(5, Math.max(1, Math.ceil(currentStage.order / 3))),
          1
        )
      );
    }
    for (let qi = 0; qi < course.quizQuestions.length; qi++) {
      const q = course.quizQuestions[qi];
      currentCandidates.push(
        shuffleForPlan(
          `curr_${course.id}_q${qi}`,
          course.id,
          course.name,
          currentStage.title,
          q.question,
          q.options,
          q.correctIndex,
          q.explanation,
          'new_5m',
          false,
          Math.min(5, Math.max(1, Math.ceil(currentStage.order / 3))),
          1
        )
      );
    }
  }

  const priorCandidates: DailyPlanSegmentItem[] = [];
  const priorStages = unlockedStages.filter((s) => s.id !== currentStage.id);
  for (const st of priorStages) {
    for (const course of st.courses) {
      const q = course.quizQuestions[0];
      if (!q) continue;
      priorCandidates.push(
        shuffleForPlan(
          `prior_${course.id}`,
          course.id,
          course.name,
          st.title,
          q.question,
          q.options,
          q.correctIndex,
          q.explanation,
          'new_5m',
          true,
          Math.min(5, Math.max(1, Math.ceil(st.order / 3))),
          2
        )
      );
    }
  }

  const shuffledCurr = seededShuffle(currentCandidates, hashSeed(`plan_curr_${seedKey}`));
  const shuffledPrior = seededShuffle(priorCandidates, hashSeed(`plan_prior_${seedKey}`));

  const usedIds = new Set(reviewItems.map((i) => i.id));
  for (const cand of [...shuffledPrior, ...shuffledCurr]) {
    if (reviewItems.length >= 3) break;
    if (usedIds.has(cand.id)) continue;
    usedIds.add(cand.id);
    reviewItems.push({ ...cand, segment: 'review_3m' });
  }

  const newLearningItems: DailyPlanSegmentItem[] = [];
  for (const cand of shuffledCurr) {
    if (newLearningItems.length >= (shuffledPrior.length > 0 ? 3 : 4)) break;
    if (usedIds.has(cand.id)) continue;
    usedIds.add(cand.id);
    newLearningItems.push({ ...cand, segment: 'new_5m', isInterleavedPrior: false });
  }
  for (const cand of shuffledPrior) {
    if (newLearningItems.length >= 4) break;
    if (usedIds.has(cand.id)) continue;
    usedIds.add(cand.id);
    newLearningItems.push({ ...cand, segment: 'new_5m', isInterleavedPrior: true });
  }

  const blitzItems: DailyPlanSegmentItem[] = [];
  const blitzPool = [
    ...shuffledPrior.slice(0, 2).map((i) => ({ ...i, isInterleavedPrior: true })),
    ...shuffledCurr.slice(0, 4).map((i) => ({ ...i, isInterleavedPrior: false })),
  ];
  for (const cand of blitzPool) {
    if (blitzItems.length >= 3) break;
    if (usedIds.has(cand.id)) continue;
    usedIds.add(cand.id);
    blitzItems.push({ ...cand, segment: 'blitz_2m' });
  }

  const allItems = [...reviewItems, ...newLearningItems, ...blitzItems];
  const interleavedCount = allItems.filter((i) => i.isInterleavedPrior).length;
  const interleavedPct =
    allItems.length > 0 ? Math.round((interleavedCount / allItems.length) * 100) : 0;

  return {
    totalMinutes: 10,
    reviewMinutes: 3,
    newLearningMinutes: 5,
    blitzMinutes: 2,
    interleavedCount,
    interleavedPct,
    reviewItems,
    newLearningItems,
    blitzItems,
    allItems,
  };
}

export function buildSpiralSessionPlan(
  course: Course,
  session: LessonSession,
  stageOrder: number,
  priorRecallHint?: string
): SpiralSessionPlan {
  const bridges = getLinksForStage(stageOrder);
  const linkedBridge = bridges[0];
  const isMaternelle = stageOrder <= 3;
  const isPrimaire = stageOrder >= 4 && stageOrder <= 6;
  const isMasterPlus = stageOrder >= 14;
  const rigorTag = isMaternelle
    ? 'Éveil guidé'
    : isPrimaire
    ? 'Calcul & sens'
    : isMasterPlus
    ? 'Exigence Master / critique'
    : 'Analyse & pièges';
  const topicA = course.keyTopics[0] || session.title;
  const topicB = course.keyTopics[1] || course.name;

  const steps: SpiralMicroStep[] = [
    {
      id: 'micro_cours_1',
      order: 1,
      title: '1. Notions clés',
      phaseLabel: 'Apprendre',
      difficultyLabel: rigorTag,
      summary: `Découverte guidée de « ${topicA} » avec un exemple concret commenté.`,
      challengePrompt: isMaternelle
        ? `Montre ou nomme « ${topicA} » avec tes propres mots.`
        : `Résume en deux phrases pourquoi « ${topicA} » fonctionne ainsi.`,
      masteryGate: 'Lire ou écouter la leçon puis passer aux exercices.',
      targetTab: 'cours',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
    {
      id: 'rappel_actif',
      order: 2,
      title: '2. Rappel actif',
      phaseLabel: 'Comprendre',
      difficultyLabel: 'Effort actif',
      summary: 'Exercices essentiels adaptés à la complexité de la séance et à votre maîtrise.',
      challengePrompt: isMaternelle
        ? 'Réponds sans aide puis dis si tu es sûr ou si tu hésites.'
        : 'Indiquez votre niveau de certitude avant chaque réponse pour cibler vos révisions.',
      masteryGate: 'Répondre aux exercices essentiels de la séance.',
      targetTab: 'exercices',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
    {
      id: 'micro_cours_2',
      order: 3,
      title: '3. Pièges fréquents',
      phaseLabel: 'Apprendre',
      difficultyLabel: 'Discernement',
      summary: `Repérage des confusions courantes autour de « ${topicB} ».`,
      challengePrompt: isMaternelle
        ? 'Repère ce qui est différent ou ne va pas dans l’exemple.'
        : `Identifiez l’erreur classique sur « ${topicB} » et comment l’éviter.`,
      masteryGate: 'Distinguer la réponse exacte des confusions proches.',
      targetTab: 'cours',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
    {
      id: 'reactivation_anterieure',
      order: 4,
      title: '4. Liens & transfert',
      phaseLabel: 'Comprendre',
      difficultyLabel: 'Transfert',
      summary:
        priorRecallHint ||
        `Connexion entre « ${topicA} » et « ${topicB} » dans des situations variées.`,
      challengePrompt: isMasterPlus
        ? 'Rédigez une analyse argumentée (normes, limites et chiffrage exact).'
        : `Reliez « ${topicA} » et « ${topicB} » sur un exemple nouveau.`,
      masteryGate: 'Atteindre le seuil de validation de la séance.',
      targetTab: 'exercices',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
    {
      id: 'mini_cas_interdisciplinaire',
      order: 5,
      title: '5. Application réelle',
      phaseLabel: 'Appliquer',
      difficultyLabel: 'Pratique',
      summary: linkedBridge
        ? `Lien pratique : ${linkedBridge.fromDomain} → ${linkedBridge.toDomain}.`
        : `Mise en situation concrète autour de ${course.name}.`,
      challengePrompt: linkedBridge
        ? `Expliquez comment « ${session.title} » s’applique à « ${linkedBridge.toDomain} ».`
        : `Appliquez « ${session.title} » dans une situation concrète.`,
      masteryGate: 'Terminer la mise en pratique ou le défi de synthèse.',
      targetTab: course.simType !== 'general' ? 'simulateur' : 'exercices',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
    {
      id: 'remediation_synthese',
      order: 6,
      title: '6. Révision espacée',
      phaseLabel: 'Remédier & Ancrer',
      difficultyLabel: 'Mémoire durable',
      summary: 'En cas d’erreur, reprise ciblée uniquement sur les notions à consolider.',
      challengePrompt: 'Des rappels courts reviennent à J+1, J+3, J+10 et J+30 pour ancrer la notion.',
      masteryGate: 'Valider la séance puis réussir le rappel court J+1.',
      targetTab: 'exercices',
      spacedIntervalsDays: AEHS_SPACED_INTERVALS_DAYS,
    },
  ];

  return {
    sessionId: session.id,
    steps,
    spacedScheduleLabels: AEHS_SPACED_INTERVALS_DAYS.map((d) => `J+${d}`),
    linkedBridge,
  };
}
