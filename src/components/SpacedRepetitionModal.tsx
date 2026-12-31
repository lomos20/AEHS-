import React, { useState, useMemo, useEffect } from 'react';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import {
  ConfidenceLevel,
  MandatoryChallengeState,
  MemoryReviewItem,
} from '../types/virtualLife';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';
import { PositionBag, seededShuffle, hashSeed } from '../engine/seededRandom';
import { shuffleQuizQuestionWithBag } from '../engine/assessmentEngineV2';
import { generateVariableExercises } from '../utils/variableExercises';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';
import {
  buildDailyTenMinutePlan,
  computeDifficultyWeightedXp,
  getStrategyEncouragement,
  inferInitialLeitnerBox,
  scheduleLeitnerReview,
  sortLeitnerDeck,
} from '../utils/spiralEngine';
import { detectAutomaticRevisionBudgetMinutes } from '../utils/workedExampleEngine';
import {
  Brain,
  CheckCircle2,
  AlertCircle,
  X,
  Clock,
  ArrowRight,
  Zap,
  ShieldAlert,
  Sparkles,
  BookOpen,
  Volume2,
} from 'lucide-react';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

interface SpacedRepetitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedStageIds: string[];
  currentStageId?: string;
  completedSessionIds?: string[];
  currentVirtualDay: number;
  todayDateKey?: string;
  memoryReviews: MemoryReviewItem[];
  initialMode?: 'leitner' | 'daily_10m';
  isMandatory?: boolean;
  mandatoryState?: MandatoryChallengeState;
  onMandatoryRevisionClick?: (courseId: string, stageId: string) => void;
  onMandatoryFail?: (failedCourseIds: string[], failedStageIds: string[], scorePct: number) => void;
  onMandatoryPass?: () => void;
  onRecordReviewResult: (
    updatedItems: MemoryReviewItem[],
    scorePct: number,
    xpEarned?: number
  ) => void;
  onPenalty?: (
    code: 'timed_exam_abandon' | 'exam_failure_moderate' | 'rushed_guess_pattern',
    detail: string
  ) => void;
}

const CONFIDENCE_LABELS: Array<{ id: ConfidenceLevel; label: string }> = [
  { id: 'maitrise', label: 'Je maîtrise' },
  { id: 'hesite', label: 'J’hésite' },
  { id: 'ne_sais_pas', label: 'Je ne sais pas' },
];

export const SpacedRepetitionModal: React.FC<SpacedRepetitionModalProps> = ({
  isOpen,
  onClose,
  unlockedStageIds,
  currentStageId,
  completedSessionIds = [],
  currentVirtualDay,
  todayDateKey,
  memoryReviews,
  initialMode = 'daily_10m',
  isMandatory = false,
  mandatoryState,
  onMandatoryRevisionClick,
  onMandatoryFail,
  onMandatoryPass,
  onRecordReviewResult,
  onPenalty,
}) => {
  const [sessionMode, setSessionMode] = useState<'leitner' | 'daily_10m'>(
    isMandatory ? 'leitner' : initialMode
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [xpEarned, setXpEarned] = useState(0);
  const [finished, setFinished] = useState(false);
  const [sessionUpdates, setSessionUpdates] = useState<Record<string, MemoryReviewItem>>({});
  const [wrongCourseMap, setWrongCourseMap] = useState<Record<string, string>>({});
  const startedAtRef = React.useRef<number>(Date.now());
  const speechAvailable = isSpeechSupported();
  const attemptSeed = mandatoryState?.attemptSeed || 0;
  const mustReviseBeforeRetry = Boolean(
    isMandatory &&
      mandatoryState?.active &&
      mandatoryState.failureCount > 0 &&
      !mandatoryState.revisionConfirmed
  );

  const activeStage = useMemo(
    () =>
      ACADEMIC_STAGES.find((s) => s.id === currentStageId) ||
      ACADEMIC_STAGES.find((s) => unlockedStageIds.includes(s.id)) ||
      ACADEMIC_STAGES[0],
    [currentStageId, unlockedStageIds]
  );

  const unlockedStages = useMemo(
    () => ACADEMIC_STAGES.filter((st) => unlockedStageIds.includes(st.id)),
    [unlockedStageIds]
  );

  const dailyPlan = useMemo(
    () =>
      buildDailyTenMinutePlan({
        currentStage: activeStage,
        unlockedStages: unlockedStages.length > 0 ? unlockedStages : [activeStage],
        completedSessionIds,
        memoryReviews,
        currentVirtualDay,
        seedKey: todayDateKey || `day_${currentVirtualDay}`,
      }),
    [activeStage, unlockedStages, completedSessionIds, memoryReviews, currentVirtualDay, todayDateKey]
  );

  // Build deck according to mode (10-min interleaved session OR 5-box Leitner due review)
  const deck = useMemo<
    Array<
      MemoryReviewItem & {
        segmentLabel?: string;
        isInterleavedPrior?: boolean;
        difficulty?: number;
      }
    >
  >(() => {
    if (sessionMode === 'daily_10m') {
      return dailyPlan.allItems.map((it) => ({
        id: it.id,
        courseId: it.courseId,
        courseName: it.courseName,
        stageTitle: it.stageTitle,
        prompt: it.prompt,
        options: it.options,
        correctIndex: it.correctIndex,
        explanation: it.explanation,
        nextReviewDay: currentVirtualDay,
        intervalDays: 1,
        masteryLevel: 0,
        leitnerBox: it.leitnerBox,
        highConfidenceMistake: it.highConfidenceMistake,
        segmentLabel:
          it.segment === 'review_3m'
            ? '3 min · Révision espacée'
            : it.segment === 'new_5m'
            ? '5 min · Notion active'
            : '2 min · Défi éclair',
        isInterleavedPrior: it.isInterleavedPrior,
        difficulty: it.difficulty,
      }));
    }

    const bag = new PositionBag();
    const seedStr = `${todayDateKey || `day_${currentVirtualDay}`}_att${attemptSeed}`;
    const shuffleMem = (m: MemoryReviewItem): MemoryReviewItem => {
      const shuffled = shuffleQuizQuestionWithBag(
        {
          question: m.prompt,
          options: m.options,
          correctIndex: m.correctIndex,
          explanation: m.explanation,
        },
        `${m.id}_att${attemptSeed}`,
        'srs_learner',
        seedStr,
        bag
      );
      return {
        ...m,
        options: shuffled.options,
        correctIndex: shuffled.correctIndex,
        leitnerBox: inferInitialLeitnerBox(m),
      };
    };

    const sortedReviews = sortLeitnerDeck(memoryReviews, currentVirtualDay);
    const due = sortedReviews.filter(
      (m) => m.highConfidenceMistake || m.nextReviewDay <= currentVirtualDay
    );

    // En mode défi obligatoire après échec (attemptSeed > 0), on compose une NOUVELLE série de questions
    if (isMandatory && attemptSeed > 0) {
      const targetStagePool = unlockedStages.length > 0 ? unlockedStages : [activeStage];
      const targetCourseIds = new Set(mandatoryState?.failedCourseIds || []);
      const freshPool: MemoryReviewItem[] = [];

      for (const st of targetStagePool) {
        const prioritizedCourses = st.courses.filter(
          (c) => targetCourseIds.size === 0 || targetCourseIds.has(c.id)
        );
        const courseList = prioritizedCourses.length > 0 ? prioritizedCourses : st.courses;
        for (const course of courseList) {
          // 1) Varier l'index dans quizQuestions selon attemptSeed
          if (course.quizQuestions.length > 0) {
            const qIdx = (attemptSeed + hashSeed(course.id)) % course.quizQuestions.length;
            const q = course.quizQuestions[qIdx];
            if (q?.question && q.options) {
              freshPool.push({
                id: `mem_${course.id}_q${qIdx}_att${attemptSeed}`,
                courseId: course.id,
                courseName: course.name,
                stageTitle: st.title,
                prompt: q.question,
                options: q.options,
                correctIndex: q.correctIndex,
                explanation: q.explanation,
                nextReviewDay: currentVirtualDay,
                intervalDays: 1,
                masteryLevel: 0,
                leitnerBox: 1,
              });
            }
          }

          // 2) Injecter des exercices dynamiques régénérés avec la nouvelle graine attemptSeed
          const ses = course.sessions[attemptSeed % Math.max(1, course.sessions.length)];
          if (ses) {
            const varExs = generateVariableExercises({
              course,
              session: ses,
              stage: st,
              seed: attemptSeed + 1,
              difficultyTier: 'Application',
              count: 2,
            });
            for (const vx of varExs) {
              freshPool.push({
                id: `mem_var_${course.id}_${vx.id}_att${attemptSeed}`,
                courseId: course.id,
                courseName: course.name,
                stageTitle: st.title,
                prompt: vx.question,
                options: vx.options,
                correctIndex: vx.correctIndex,
                explanation: vx.explanation,
                nextReviewDay: currentVirtualDay,
                intervalDays: 1,
                masteryLevel: 0,
                leitnerBox: 1,
              });
            }
          }
        }
      }

      if (freshPool.length > 0) {
        return seededShuffle(freshPool, hashSeed(`mandatory_${attemptSeed}_${currentVirtualDay}`))
          .slice(0, 6)
          .map(shuffleMem);
      }
    }

    if (due.length >= 3) return due.slice(0, 6).map(shuffleMem);

    const existingIds = new Set(memoryReviews.map((m) => m.id));
    const candidates: MemoryReviewItem[] = [...due];

    for (const st of unlockedStages) {
      for (const course of st.courses) {
        const q = course.quizQuestions[0] || {
          question: course.sessions[0]?.checkQuestion,
          options: course.sessions[0]?.checkOptions,
          correctIndex: course.sessions[0]?.correctIndex ?? 0,
          explanation: course.sessions[0]?.checkExplanation || '',
        };
        if (!q.question || !q.options) continue;
        const itemId = `mem_${course.id}`;
        if (existingIds.has(itemId)) continue;
        candidates.push({
          id: itemId,
          courseId: course.id,
          courseName: course.name,
          stageTitle: st.title,
          prompt: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          nextReviewDay: currentVirtualDay,
          intervalDays: 1,
          masteryLevel: 0,
          leitnerBox: 1,
        });
      }
    }

    const tail = seededShuffle(candidates.slice(due.length), hashSeed(`srs_tail_${currentVirtualDay}_${attemptSeed}`));
    return [...due, ...tail].slice(0, 6).map(shuffleMem);
  }, [
    sessionMode,
    dailyPlan,
    memoryReviews,
    unlockedStages,
    activeStage,
    currentVirtualDay,
    todayDateKey,
    isMandatory,
    attemptSeed,
    mandatoryState?.failedCourseIds,
  ]);

  useEffect(() => {
    if (isOpen) {
      setSessionMode(isMandatory ? 'leitner' : initialMode);
      setCurrentIdx(0);
      setSelectedOpt(null);
      setConfidence(null);
      setAnswered(false);
      setCorrectCount(0);
      setXpEarned(0);
      setFinished(false);
      setSessionUpdates({});
      setWrongCourseMap({});
      startedAtRef.current = Date.now();
    } else {
      stopSpeech();
    }
  }, [isOpen, initialMode, isMandatory, attemptSeed]);

  const switchMode = (nextMode: 'leitner' | 'daily_10m') => {
    if (isMandatory) return;
    setSessionMode(nextMode);
    setCurrentIdx(0);
    setSelectedOpt(null);
    setConfidence(null);
    setAnswered(false);
    setCorrectCount(0);
    setXpEarned(0);
    setFinished(false);
    setSessionUpdates({});
    setWrongCourseMap({});
  };

  if (!isOpen) return null;

  const currentItem = deck[currentIdx];

  const handleValidate = () => {
    if (selectedOpt === null || confidence === null || !currentItem || answered) return;
    const isOk = selectedOpt === currentItem.correctIndex;
    setAnswered(true);

    const nextCorrect = isOk ? correctCount + 1 : correctCount;
    setCorrectCount(nextCorrect);

    if (!isOk) {
      setWrongCourseMap((prev) => ({
        ...prev,
        [currentItem.courseId]: currentItem.stageTitle,
      }));
    }

    const itemXp = computeDifficultyWeightedXp(
      currentItem.difficulty || inferInitialLeitnerBox(currentItem),
      isOk,
      confidence === 'maitrise'
    );
    setXpEarned((x) => x + itemXp);

    const updatedItem = scheduleLeitnerReview(
      currentItem,
      isOk,
      confidence,
      currentVirtualDay,
      todayDateKey
    );

    setSessionUpdates((prev) => ({ ...prev, [updatedItem.id]: updatedItem }));
  };

  const resolveStageIdByTitle = (stageTitle: string): string => {
    const match = ACADEMIC_STAGES.find((s) => s.title === stageTitle);
    return match?.id || activeStage.id;
  };

  const handleNext = () => {
    stopSpeech();
    if (currentIdx < deck.length - 1) {
      setCurrentIdx((i) => i + 1);
      setSelectedOpt(null);
      setConfidence(null);
      setAnswered(false);
    } else {
      const mergedMap = new Map<string, MemoryReviewItem>();
      memoryReviews.forEach((m) => mergedMap.set(m.id, m));
      Object.values(sessionUpdates).forEach((u) => mergedMap.set(u.id, u));
      const finalScore = deck.length > 0 ? Math.round((correctCount / deck.length) * 100) : 100;
      const elapsedMs = Date.now() - startedAtRef.current;
      onRecordReviewResult(Array.from(mergedMap.values()).slice(0, 80), finalScore, xpEarned);
      if (finalScore < 55) {
        onPenalty?.(
          'exam_failure_moderate',
          `Rappel espacé insuffisant (${finalScore}% < 55%)`
        );
      } else if (deck.length >= 3 && elapsedMs < deck.length * 2000) {
        onPenalty?.(
          'rushed_guess_pattern',
          `Réponses précipitées lors du rappel espacé (${Math.round(elapsedMs / 1000)}s)`
        );
      }

      if (isMandatory) {
        if (finalScore >= 70) {
          onMandatoryPass?.();
        } else {
          const failedCourseIds =
            Object.keys(wrongCourseMap).length > 0
              ? Object.keys(wrongCourseMap)
              : [deck[0]?.courseId || activeStage.courses[0]?.id || ''];
          const failedStageIds = Array.from(
            new Set(
              failedCourseIds.map((cid) => {
                const stMatch = ACADEMIC_STAGES.find((st) =>
                  st.courses.some((c) => c.id === cid)
                );
                return stMatch?.id || resolveStageIdByTitle(wrongCourseMap[cid] || activeStage.title);
              })
            )
          );
          onMandatoryFail?.(failedCourseIds.filter(Boolean), failedStageIds, finalScore);
        }
      }
      setFinished(true);
    }
  };

  const handleRequestClose = () => {
    stopSpeech();
    if (!finished && Object.keys(sessionUpdates).length > 0) {
      onPenalty?.(
        'timed_exam_abandon',
        `Abandon d’une session de révision espacée (${Object.keys(sessionUpdates).length}/${deck.length})`
      );
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col shadow-xl">
        <div
          className={`px-6 py-4 border-b flex items-center justify-between gap-3 ${
            isMandatory
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900'
              : 'border-[#D9E1EC] dark:border-[#243146]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isMandatory
                  ? 'bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300'
                  : 'bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-[#0F4C81] dark:text-[#38BDF8]'
              }`}
            >
              {isMandatory ? <ShieldAlert className="w-5 h-5" /> : <Brain className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {isMandatory
                  ? `Défi Obligatoire ${mandatoryState?.cycleLabel || 'J+1'} (Seuil 70%)`
                  : sessionMode === 'daily_10m'
                  ? 'Ma Séance Quotidienne (10 min hors-ligne)'
                  : 'Boîtes de Leitner (5 boîtes · J+1 à J+30)'}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
                {isMandatory
                  ? attemptSeed > 0
                    ? `Nouvelle composition de questions (Tentative #${attemptSeed + 1}) — Reste obligatoire jusqu’à réussite`
                    : 'Rappel espacé obligatoire avant de poursuivre votre progression'
                  : sessionMode === 'daily_10m'
                  ? `Budget auto AEHS : ${detectAutomaticRevisionBudgetMinutes({ dueReviewsCount: memoryReviews.length, recentSessionMinutesAvg: 10, daysSinceLastActive: 0 })} min · Entrelacement ${dailyPlan.interleavedPct}%`
                  : 'Boîte 1 (1j) · Boîte 2 (3j) · Boîte 3 (7j) · Boîte 4 (14j) · Boîte 5 (30j)'}
              </p>
            </div>
          </div>
          {!isMandatory && (
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Fermer"
              className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Mode Switcher */}
        {!isMandatory && (
          <div className="px-6 py-2.5 bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchMode('daily_10m')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sessionMode === 'daily_10m'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border border-[#D9E1EC] dark:border-[#243146]'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Séance 10 min (3+5+2)</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('leitner')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  sessionMode === 'leitner'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border border-[#D9E1EC] dark:border-[#243146]'
                }`}
              >
                <Brain className="w-3.5 h-3.5" />
                <span>Boîtes de Leitner</span>
              </button>
            </div>
            <div className="text-[11px] font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
              +{xpEarned} XP acquis
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {mustReviseBeforeRetry && mandatoryState ? (
            <div className="py-4 space-y-5">
              <div className="p-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 space-y-3 text-xs text-red-950 dark:text-red-100">
                <div className="flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-300">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <span>
                    Révision obligatoire avant nouvelle tentative (Échec #{mandatoryState.failureCount})
                  </span>
                </div>
                <p className="leading-relaxed">
                  Votre dernier score ({mandatoryState.lastScorePct ?? 0}%) est inférieur au seuil obligatoire de 70%. Vous devez d’abord revoir la matière concernée, puis repasser le défi avec une <strong>nouvelle composition de questions</strong>.
                </p>

                {mandatoryState.failedCourseNames.length > 0 && (
                  <div className="p-3 rounded-lg bg-white/80 dark:bg-[#111927] border border-red-200 dark:border-red-900 space-y-1">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Matière(s) à revoir obligatoirement :
                    </div>
                    <ul className="list-disc list-inside text-[#0F172A] dark:text-[#F1F5F9]">
                      {mandatoryState.failedCourseNames.map((name, i) => (
                        <li key={i}>{name}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {mandatoryState.consequencesLog.length > 0 && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 space-y-1 text-amber-950 dark:text-amber-100">
                    <div className="font-bold">Conséquences progressives appliquées :</div>
                    <ul className="space-y-1 text-[11px]">
                      {mandatoryState.consequencesLog.slice(0, 4).map((line, idx) => (
                        <li key={idx}>• {line}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {onMandatoryRevisionClick && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetCourseId =
                        mandatoryState.mustReviseCourseId ||
                        mandatoryState.failedCourseIds[0] ||
                        activeStage.courses[0]?.id ||
                        '';
                      const targetStageId =
                        mandatoryState.failedStageIds[0] || activeStage.id;
                      onMandatoryRevisionClick(targetCourseId, targetStageId);
                    }}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Réviser la matière obligatoire</span>
                  </button>
                )}
              </div>
            </div>
          ) : deck.length === 0 ? (
            <div className="p-6 text-center space-y-3 text-sm text-[#475569] dark:text-[#94A3B8]">
              <p>Complétez quelques séances de cours pour alimenter votre cycle de mémoire espacée.</p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl cursor-pointer"
              >
                Fermer
              </button>
            </div>
          ) : !finished && currentItem ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                <span>
                  Item {currentIdx + 1} / {deck.length} · {currentItem.stageTitle}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {currentItem.segmentLabel && (
                    <span className="px-2 py-0.5 rounded bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] font-sans font-semibold text-[11px]">
                      {currentItem.segmentLabel}
                    </span>
                  )}
                  {currentItem.isInterleavedPrior && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-sans font-semibold text-[11px]">
                      Entrelacement antérieur
                    </span>
                  )}
                  {currentItem.highConfidenceMistake && (
                    <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-sans font-semibold text-[11px] flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" />
                      Priorité haute
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8]">
                    <Clock className="w-3.5 h-3.5" />
                    Boîte {inferInitialLeitnerBox(currentItem)}/5 · SM-2{' '}
                    {(currentItem.sm2EaseFactor ?? 2.5).toFixed(2)} ·{' '}
                    {currentItem.retentionScore ?? 65}%
                  </span>
                </div>
              </div>

              {/* Segmented progress bar */}
              <div className="flex items-center gap-1">
                {deck.map((_, sIdx) => (
                  <div
                    key={sIdx}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      sIdx < currentIdx
                        ? 'bg-[#047857] dark:bg-[#10B981]'
                        : sIdx === currentIdx
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                        : 'bg-[#D9E1EC] dark:bg-[#243146]'
                    }`}
                  />
                ))}
              </div>

              <QuizInteractive3DStage
                questionKey={`srs_${currentItem.id}_${currentIdx}`}
                options={currentItem.options}
                selectedIndex={selectedOpt}
                correctIndex={answered ? currentItem.correctIndex : null}
                evaluationState={
                  answered
                    ? selectedOpt === currentItem.correctIndex
                      ? 'correct'
                      : 'incorrect'
                    : 'idle'
                }
                disabled={answered}
                domainLabel={currentItem.courseName}
                onSelectOption={(oIdx) => {
                  if (!answered) setSelectedOpt(oIdx);
                }}
              />

              <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                    {currentItem.courseName}
                  </div>
                  {speechAvailable && (
                    <button
                      type="button"
                      onClick={() => speakFrench(currentItem.prompt, { rate: 0.92 })}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Écouter</span>
                    </button>
                  )}
                </div>
                <ProtectedTextCanvas text={currentItem.prompt} fontSize={15} />

                <div className="space-y-2 pt-1">
                  {currentItem.options.map((opt, idx) => {
                    const isSelected = selectedOpt === idx;
                    const isCorrect = idx === currentItem.correctIndex;
                    let cls =
                      'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/50 dark:hover:border-[#38BDF8]/50';
                    if (answered) {
                      if (isCorrect)
                        cls =
                          'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-200 font-semibold';
                      else if (isSelected)
                        cls =
                          'bg-red-50 dark:bg-red-950/60 border-red-400 text-red-900 dark:text-red-200';
                    } else if (isSelected) {
                      cls = 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F172A] dark:text-white border-[#0F4C81] dark:border-[#38BDF8] ring-1 ring-[#0F4C81] dark:ring-[#38BDF8]';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => setSelectedOpt(idx)}
                        className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all active:scale-[0.99] cursor-pointer flex items-center gap-3 ${cls}`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                            isSelected
                              ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                              : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pre-Answer Confidence Rating */}
              <div className="p-3.5 rounded-xl bg-[#EFF3F8]/70 dark:bg-[#182235]/70 border border-[#D9E1EC] dark:border-[#243146] space-y-2">
                <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Degré de confiance avant validation :
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {CONFIDENCE_LABELS.map((c) => {
                    const active = confidence === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={answered}
                        onClick={() => setConfidence(c.id)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                            : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81] dark:hover:border-[#38BDF8]'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {answered && confidence && (
                <div
                  className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1.5 ${
                    selectedOpt === currentItem.correctIndex
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <div>
                    <strong>
                      {selectedOpt === currentItem.correctIndex
                        ? `Montée vers Boîte ${Math.min(5, inferInitialLeitnerBox(currentItem) + 1)} ! `
                        : 'Retour en Boîte 1 (rappel dès J+1) : '}
                    </strong>
                    {currentItem.explanation}
                  </div>
                  <div className="flex items-start gap-1.5 pt-1 border-t border-current/15 font-medium">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {getStrategyEncouragement(
                        selectedOpt === currentItem.correctIndex,
                        confidence,
                        'srs'
                      )}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3">
                {!answered ? (
                  <button
                    type="button"
                    disabled={selectedOpt === null || confidence === null}
                    onClick={handleValidate}
                    className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Valider avec ma confiance
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{currentIdx < deck.length - 1 ? 'Question suivante' : 'Terminer le rappel'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center space-y-5">
              {(() => {
                const finalPct = Math.round((correctCount / Math.max(1, deck.length)) * 100);
                const passedMandatory = !isMandatory || finalPct >= 70;
                return (
                  <>
                    <div
                      className={`w-16 h-16 mx-auto rounded-xl flex items-center justify-center text-lg font-mono font-bold tabular-nums border ${
                        passedMandatory
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700'
                      }`}
                    >
                      {finalPct}%
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center gap-2">
                        {passedMandatory ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 text-[#047857] dark:text-emerald-400" />
                            <span>
                              {isMandatory
                                ? `Défi ${mandatoryState?.cycleLabel || 'J+1'} réussi ! (+${xpEarned} XP)`
                                : `Séance consolidée (+${xpEarned} XP)`}
                            </span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                            <span>Échec au défi obligatoire (seuil 70% non atteint)</span>
                          </>
                        )}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto leading-relaxed">
                        {passedMandatory
                          ? 'Vos boîtes de Leitner et le moteur adaptatif SM-2 ajustent chaque notion sur 1, 3, 7, 14 et 30+ jours, en donnant la priorité aux erreurs commises avec une forte confiance.'
                          : 'Des conséquences progressives ont été appliquées. Vous devez obligatoirement réviser la matière échouée avant de retenter ce défi avec de nouvelles questions.'}
                      </p>
                    </div>
                    {passedMandatory ? (
                      <button
                        type="button"
                        onClick={onClose}
                        className="px-6 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl cursor-pointer"
                      >
                        Retour à mon espace
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const targetCourseId =
                            mandatoryState?.mustReviseCourseId ||
                            mandatoryState?.failedCourseIds[0] ||
                            Object.keys(wrongCourseMap)[0] ||
                            deck[0]?.courseId ||
                            activeStage.courses[0]?.id ||
                            '';
                          const stMatch = ACADEMIC_STAGES.find((st) =>
                            st.courses.some((c) => c.id === targetCourseId)
                          );
                          onMandatoryRevisionClick?.(targetCourseId, stMatch?.id || activeStage.id);
                        }}
                        className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>Réviser la matière obligatoire</span>
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

