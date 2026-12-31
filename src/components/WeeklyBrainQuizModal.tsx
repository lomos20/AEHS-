import React, { useState, useEffect, useMemo } from 'react';
import { ACADEMIC_STAGES, AcademicStage, QuizQuestion } from '../data/curriculumData';
import { WeeklyQuizResultItem } from '../types/virtualLife';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { saveQuizHistoryRecord } from '../utils/learnerRecordSync';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';
import { getFormationQuizQuestionsForStage } from '../data/masterTrainingCatalog';
import { loadFormationProgress } from '../utils/formationProgression';
import {
  VisualMatrixQuestion,
  TrappedAuditQuestion,
  VisualMatrixRenderer,
  TrappedAuditRenderer,
  generateVisualMatrixChallenge,
  generateTrappedAuditChallenge,
} from './VisualIQChallenge';
import { IntelligenceGamePanel } from './IntelligenceGamePanel';
import {
  Brain,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  CalendarCheck,
  ShieldAlert,
  Play,
} from 'lucide-react';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

interface WeeklyBrainQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedStageIds: string[];
  currentStage: AcademicStage;
  lastWeeklyQuizAt: number;
  weeklyQuizzesCompleted: number;
  weeklyQuizHistory: WeeklyQuizResultItem[];
  learnerName?: string;
  onCompleteWeeklyQuiz: (scorePct: number, questionsCount: number, stageSpan: string) => void;
  onQuizPenalty?: (
    code: 'timed_exam_abandon' | 'exam_failure_severe' | 'exam_failure_moderate' | 'rushed_guess_pattern',
    detail: string
  ) => void;
}

type WeeklyItem =
  | { kind: 'standard'; sourceStage: string; q: QuizQuestion }
  | VisualMatrixQuestion
  | TrappedAuditQuestion;

function shuffleQuestion(q: QuizQuestion, bag: PositionBag, seed: number): QuizQuestion {
  const safeIdx = Math.max(0, Math.min(q.correctIndex, q.options.length - 1));
  const correct = q.options[safeIdx];
  const distractors = q.options.filter((_, idx) => idx !== safeIdx);
  const pos = bag.next(q.options.length, seed);
  const placed = placeCorrect(correct, distractors, pos, seed + 13);
  return {
    ...q,
    options: placed.options,
    correctIndex: placed.correctIndex,
  };
}

export const WeeklyBrainQuizModal: React.FC<WeeklyBrainQuizModalProps> = ({
  isOpen,
  onClose,
  unlockedStageIds,
  currentStage,
  lastWeeklyQuizAt,
  weeklyQuizzesCompleted,
  weeklyQuizHistory,
  learnerName,
  onCompleteWeeklyQuiz,
  onQuizPenalty,
}) => {
  const [modalMode, setModalMode] = useState<'weekly' | 'intelligence_game'>('weekly');
  const [phase, setPhase] = useState<'overview' | 'quiz' | 'result'>('overview');
  const [attemptSeed, setAttemptSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [manualAnswers, setManualAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(40);
  const [finalScorePct, setFinalScorePct] = useState(0);
  const [recorded, setRecorded] = useState(false);
  const quizStartedAtRef = React.useRef<number>(Date.now());

  const daysElapsed = Math.max(0, Math.floor((Date.now() - lastWeeklyQuizAt) / 86400000));
  const isDue = weeklyQuizzesCompleted === 0 || Date.now() - lastWeeklyQuizAt >= 7 * 86400000;
  const daysRemaining = Math.max(0, 7 - daysElapsed);

  const coveredStages = useMemo(
    () =>
      ACADEMIC_STAGES.filter(
        (st) => unlockedStageIds.includes(st.id) || st.order <= currentStage.order
      ).sort((a, b) => a.order - b.order),
    [unlockedStageIds, currentStage.order]
  );

  const stageSpan =
    coveredStages.length <= 1
      ? currentStage.title
      : `${coveredStages[0].title} -> ${currentStage.title}`;

  const quizItems = useMemo<WeeklyItem[]>(() => {
    const pastPool: { sourceStage: string; q: QuizQuestion }[] = [];
    const currentPool: { sourceStage: string; q: QuizQuestion }[] = [];

    const bag = new PositionBag();
    const quizSeedBase = hashSeed(`${currentStage.id}_${attemptSeed}_${weeklyQuizzesCompleted}`);
    let qCounter = 0;

    coveredStages.forEach((st) => {
      const targetPool = st.id === currentStage.id ? currentPool : pastPool;
      st.courses.forEach((c) => {
        c.quizQuestions.forEach((q) => {
          qCounter += 1;
          targetPool.push({
            sourceStage: `${st.title} · ${c.name}`,
            q: shuffleQuestion(q, bag, quizSeedBase + qCounter * 31),
          });
        });
      });
      st.passageExamQuestions.forEach((q) => {
        qCounter += 1;
        targetPool.push({
          sourceStage: `${st.title} · Synthèse`,
          q: shuffleQuestion(q, bag, quizSeedBase + qCounter * 31),
        });
      });
    });

    const shuffleArr = <T,>(arr: T[]): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const pickedPast = shuffleArr(pastPool).slice(0, 2);
    const pickedCurr = shuffleArr(currentPool).slice(0, pastPool.length > 0 ? 3 : 5);

    const formationProgress = loadFormationProgress();
    const formationPool = getFormationQuizQuestionsForStage(
      currentStage.order,
      formationProgress.completedTierIds
    );
    const pickedFormation = shuffleArr(formationPool)
      .slice(0, 1)
      .map((fq) => {
        qCounter += 1;
        return {
          kind: 'standard' as const,
          sourceStage: `Formation · ${fq.pillarTitle} (${fq.tierLabel})`,
          q: shuffleQuestion(
            {
              question: fq.question,
              options: fq.options,
              correctIndex: fq.correctIndex,
              explanation: fq.explanation,
            },
            bag,
            quizSeedBase + qCounter * 31
          ),
        };
      });

    const standardItems: WeeklyItem[] = [
      ...pickedPast,
      ...pickedCurr,
    ].map((item) => ({
      kind: 'standard',
      sourceStage: item.sourceStage,
      q: item.q,
    }));

    const visualMatrix = generateVisualMatrixChallenge(attemptSeed + weeklyQuizzesCompleted);
    const trappedAudit = generateTrappedAuditChallenge(
      currentStage.category === 'maternelle' || currentStage.category === 'primaire'
    );

    return [...standardItems, ...pickedFormation, visualMatrix, trappedAudit].slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coveredStages, currentStage.id, currentStage.category, attemptSeed, weeklyQuizzesCompleted]);

  useEffect(() => {
    if (isOpen) {
      setModalMode('weekly');
      setCurrentIdx(0);
      setAnswers({});
      setManualAnswers({});
      setSecondsLeft(40);
      setRecorded(false);
      // Automatically open scheduled weekly quiz when due (no manual launch gate!)
      if (isDue) {
        setAttemptSeed((s) => s + 1);
        setPhase('quiz');
      } else {
        setPhase('overview');
      }
    }
  }, [isOpen, isDue]);

  // Automatically program up to 2 manual-input slots on standard questions (NO user toggle)
  const manualSlotIndices = useMemo(() => {
    const standardIndices = quizItems
      .map((it, idx) => (it.kind === 'standard' ? idx : -1))
      .filter((i) => i >= 0);
    return new Set(standardIndices.slice(0, Math.min(2, standardIndices.length)));
  }, [quizItems]);

  const computeAndFinish = (finalAnswers: Record<number, number>) => {
    let correct = 0;
    const fingerprints: string[] = [];
    quizItems.forEach((item, idx) => {
      const label = item.kind === 'standard' ? item.q.question : item.title;
      fingerprints.push(label.toLowerCase().slice(0, 60));
      if (item.kind === 'standard' && manualSlotIndices.has(idx)) {
        const expected = (item.q.options[item.q.correctIndex] || '').toLowerCase().trim();
        const typed = (manualAnswers[idx] || '').toLowerCase().trim();
        const expectedTokens = expected.split(/\s+/).filter((t) => t.length >= 4);
        const tokenHits = expectedTokens.filter((t) => typed.includes(t)).length;
        const ok =
          typed.length >= 2 &&
          (typed === expected ||
            expected.includes(typed) ||
            typed.includes(expected) ||
            (expectedTokens.length > 0 && tokenHits >= Math.ceil(expectedTokens.length * 0.5)));
        if (ok) correct += 1;
      } else {
        const targetIdx = item.kind === 'standard' ? item.q.correctIndex : item.correctIndex;
        if (finalAnswers[idx] === targetIdx) correct += 1;
      }
    });
    const pct = quizItems.length > 0 ? Math.round((correct / quizItems.length) * 100) : 0;
    const elapsedMs = Date.now() - quizStartedAtRef.current;
    setFinalScorePct(pct);
    void saveQuizHistoryRecord({
      quizId: `weekly_${currentStage.id}_${weeklyQuizzesCompleted + 1}`,
      scorePct: pct,
      manualCount: manualSlotIndices.size,
      totalCount: quizItems.length,
      fingerprints,
    });
    if (pct < 50) {
      onQuizPenalty?.(
        'exam_failure_severe',
        `Bilan hebdomadaire insuffisant (${pct}% < 50%) — ${currentStage.title}`
      );
    } else if (pct < 65) {
      onQuizPenalty?.(
        'exam_failure_moderate',
        `Bilan hebdomadaire fragile (${pct}% < 65%) — ${currentStage.title}`
      );
    } else if (quizItems.length >= 3 && elapsedMs < quizItems.length * 2000) {
      onQuizPenalty?.(
        'rushed_guess_pattern',
        `Bilan hebdomadaire validé trop vite (${Math.round(elapsedMs / 1000)}s)`
      );
    }
    setPhase('result');
  };

  useEffect(() => {
    if (!isOpen || phase !== 'quiz') return;
    if (secondsLeft <= 0) {
      if (currentIdx + 1 < quizItems.length) {
        setCurrentIdx((i) => i + 1);
        setSecondsLeft(40);
      } else {
        computeAndFinish(answers);
      }
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((s) => s - 1);
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, secondsLeft, currentIdx, quizItems.length]);

  if (!isOpen) return null;

  const startQuiz = () => {
    setAttemptSeed((s) => s + 1);
    setCurrentIdx(0);
    setAnswers({});
    setManualAnswers({});
    setSecondsLeft(40);
    setRecorded(false);
    quizStartedAtRef.current = Date.now();
    setPhase('quiz');
  };

  const handleCloseWithCheck = () => {
    if (
      phase === 'quiz' &&
      !recorded &&
      (Object.keys(answers).length > 0 || Object.keys(manualAnswers).length > 0)
    ) {
      onQuizPenalty?.(
        'timed_exam_abandon',
        `Abandon du bilan hebdomadaire en cours (${currentStage.title})`
      );
    }
    onClose();
  };

  const handleNextOrSubmit = () => {
    if (currentIdx + 1 < quizItems.length) {
      setCurrentIdx((i) => i + 1);
      setSecondsLeft(40);
    } else {
      computeAndFinish(answers);
    }
  };

  const handleSaveResult = () => {
    if (!recorded) {
      setRecorded(true);
      onCompleteWeeklyQuiz(finalScorePct, quizItems.length, stageSpan);
    }
    onClose();
  };

  const currentItem = quizItems[currentIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 select-none">
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex items-center justify-center shrink-0">
              <Brain className="w-4.5 h-4.5 text-[#0F4C81] dark:text-[#38BDF8]" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Réévaluation Cérébrale Hebdomadaire
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Synthèse cumulative de la 1re Maternelle jusqu’à {currentStage.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseWithCheck}
            className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Automatic weekly status bar (no manual mode selector) */}
        <div className="px-6 py-2.5 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2 bg-[#EFF3F8]/70 dark:bg-[#182235]/70 text-xs">
          <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
            {isDue ? 'Cycle hebdomadaire programmé automatiquement' : `Prochain cycle automatique dans ${formatFrenchCount(daysRemaining, 'jour')}`}
          </span>
          <span className="font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {formatFrenchCount(weeklyQuizzesCompleted, 'bilan validé', 'bilans validés')}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {modalMode === 'intelligence_game' ? (
            <IntelligenceGamePanel currentStage={currentStage} learnerName={learnerName} />
          ) : (
            <>
          {phase === 'overview' && (
            <div className="space-y-5">
              <div
                className={`p-5 rounded-xl border space-y-3 ${
                  isDue
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#BFD9F2] dark:border-[#264366]'
                    : 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    <CalendarCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>
                      {isDue
                        ? 'Bilan hebdomadaire recommandé dès maintenant'
                        : `Prochain cycle recommandé dans ${formatFrenchCount(daysRemaining, 'jour')}`}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    {formatFrenchCount(weeklyQuizzesCompleted, 'bilan validé', 'bilans validés')}
                  </span>
                </div>
                <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  Chaque semaine, votre cerveau est réévalué sur vos acquis depuis le début de votre parcours ({formatFrenchCount(coveredStages.length, 'palier couvert', 'paliers couverts')}) afin que rien ne quitte votre esprit : rappels fondamentaux, défis de classe actuelle, matrice logique visuelle QI et audit comptable/pratique piégé.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    Dernier bilan : il y a {formatFrenchCount(daysElapsed, 'jour')} · Prochain déclenchement automatique dans {formatFrenchCount(daysRemaining, 'jour')}.
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] uppercase tracking-wider">
                  Historique de rétention & scores hebdomadaires
                </h3>
                {weeklyQuizHistory.length === 0 ? (
                  <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-xs text-[#475569] dark:text-[#94A3B8]">
                    Aucun bilan hebdomadaire enregistré pour le moment. Passez votre premier test de consolidation ci-dessus pour démarrer votre suivi cognitif.
                  </div>
                ) : (
                  <div className="divide-y divide-[#D9E1EC] dark:divide-[#243146] border border-[#D9E1EC] dark:border-[#243146] rounded-xl overflow-hidden">
                    {weeklyQuizHistory.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 bg-white dark:bg-[#111927] flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {item.stageTitle}
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                            {new Date(item.completedAt).toLocaleDateString('fr-FR')} · {item.questionsCount} épreuves
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg font-mono font-bold tabular-nums ${
                            item.scorePct >= 75
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {item.scorePct}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {phase === 'quiz' && currentItem && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
                <span className="text-xs font-mono font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  Épreuve {currentIdx + 1} / {quizItems.length}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-medium text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Mode anti-copie actif
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 tabular-nums ${
                      secondsLeft <= 10
                        ? 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300'
                        : 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {secondsLeft}s
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {quizItems.map((_, wIdx) => (
                  <div
                    key={wIdx}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      wIdx < currentIdx
                        ? 'bg-[#047857] dark:bg-[#10B981]'
                        : wIdx === currentIdx
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                        : 'bg-[#D9E1EC] dark:bg-[#243146]'
                    }`}
                  />
                ))}
              </div>

              <QuizInteractive3DStage
                questionKey={`weekly_${currentIdx}_${currentItem.kind}`}
                options={
                  currentItem.kind === 'visual_matrix'
                    ? currentItem.options.map((_, i) => `Option ${String.fromCharCode(65 + i)}`)
                    : currentItem.kind === 'trapped_audit'
                    ? currentItem.options
                    : currentItem.q.options
                }
                selectedIndex={typeof answers[currentIdx] === 'number' ? answers[currentIdx] : null}
                inputMode={currentItem.kind === 'standard' && manualSlotIndices.has(currentIdx) ? 'manual' : 'qcm'}
                domainLabel={
                  currentItem.kind === 'standard' ? currentItem.sourceStage : 'Raisonnement'
                }
                onSelectOption={
                  currentItem.kind === 'standard' && manualSlotIndices.has(currentIdx)
                    ? undefined
                    : (optIdx) => setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))
                }
              />

              {currentItem.kind === 'visual_matrix' ? (
                <VisualMatrixRenderer
                  challenge={currentItem}
                  selectedOption={answers[currentIdx]}
                  onSelect={(optIdx) => setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))}
                />
              ) : currentItem.kind === 'trapped_audit' ? (
                <TrappedAuditRenderer
                  challenge={currentItem}
                  selectedOption={answers[currentIdx]}
                  onSelect={(optIdx) => setAnswers((prev) => ({ ...prev, [currentIdx]: optIdx }))}
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                      Origine : {currentItem.sourceStage}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#EFF3F8] dark:bg-[#182235] font-semibold">
                      {manualSlotIndices.has(currentIdx)
                        ? 'Format programmé : saisie manuelle'
                        : 'Format programmé : QCM'}
                    </span>
                  </div>
                  <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                    <ProtectedTextCanvas text={currentItem.q.question} fontSize={14} />
                  </div>
                  {manualSlotIndices.has(currentIdx) ? (
                    <textarea
                      rows={3}
                      value={manualAnswers[currentIdx] || ''}
                      onChange={(e) =>
                        setManualAnswers((prev) => ({ ...prev, [currentIdx]: e.target.value }))
                      }
                      placeholder="Saisissez votre réponse directement avec vos mots ou votre résultat..."
                      className="w-full p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  ) : (
                    <div className="space-y-2">
                      {currentItem.q.options.map((opt, idx) => {
                        const selected = answers[currentIdx] === idx;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: idx }))}
                            className={`w-full text-left p-3.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] font-semibold'
                                : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextOrSubmit}
                  className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>
                    {currentIdx + 1 < quizItems.length
                      ? 'Question suivante'
                      : 'Terminer et calculer le bilan'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {phase === 'result' && (
            <div className="space-y-5">
              <div
                className={`p-5 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                  finalScorePct >= 75
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  {finalScorePct >= 75 ? (
                    <CheckCircle2 className="w-6 h-6 text-[#047857] dark:text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-amber-700 dark:text-amber-400 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-bold">
                      Score de Rétention Hebdomadaire : {finalScorePct}%
                    </div>
                    <p className="text-xs opacity-90 mt-0.5">
                      {finalScorePct >= 75
                        ? 'Mémoire solide confirmée sur l’ensemble de vos classes précédentes et actuelles.'
                        : 'Quelques notions anciennes demandent une relecture ciblée en classe pour rester ancrées.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSaveResult}
                  className="px-4 py-2.5 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0"
                >
                  Enregistrer mon bilan hebdomadaire
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] uppercase tracking-wider">
                  Corrigé explicatif
                </h3>
                {quizItems.map((item, idx) => {
                  const targetIdx = item.kind === 'standard' ? item.q.correctIndex : item.correctIndex;
                  const ok = answers[idx] === targetIdx;
                  const title = item.kind === 'standard' ? item.q.question : item.title;
                  const expl = item.kind === 'standard' ? item.q.explanation : item.explanation;
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                        ok
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                          : 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-800'
                      }`}
                    >
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {idx + 1}. {title}
                      </div>
                      <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{expl}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
