import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Compass, Lock, Sparkles, X } from 'lucide-react';
import type { AcademicStage } from '../data/curriculumData';
import type { CognitiveProfile, LearningTrack } from '../types/virtualLife';
import { savePsychometricAttempt } from '../utils/learnerRecordSync';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';
import {
  type CognitiveAxisKey,
  type DiagnosticDifficulty,
  type DiagnosticQuestion,
  adaptDifficultyAfterAnswer,
  buildDiagnosticPool,
  buildDiagnosticSessionSeed,
  computeDiagnosticSummary,
  computeInitialTargetDifficulty,
  getDiagnosticTargetCount,
  pickNextAdaptiveQuestion,
} from '../engine/diagnosticGenerator';

interface InitialDiagnosticModalProps {
  isOpen: boolean;
  learnerName: string;
  learnerAge: number;
  learnerUid?: string;
  attemptCount?: number;
  virtualDay?: number;
  previousScore?: number;
  learningTrack?: LearningTrack;
  completedSessionsCount?: number;
  currentStage: AcademicStage;
  isMandatory?: boolean;
  mode?: 'initial' | 'entry_promotion';
  onComplete: (result: {
    scorePct: number;
    correctCount: number;
    totalCount: number;
    recommendedTrack: LearningTrack;
    cognitiveProfile: CognitiveProfile;
  }) => void | Promise<void>;
  onSkip?: () => void;
}

const DIFFICULTY_LABELS: Record<DiagnosticDifficulty, string> = {
  1: 'Niveau 1 · Fondamentaux',
  2: 'Niveau 2 · Intermédiaire',
  3: 'Niveau 3 · Approfondi',
};

function ensureBalancedOptions(
  question: DiagnosticQuestion,
  bag: PositionBag,
  seedStr: string,
  slotIndex: number
): DiagnosticQuestion {
  const safeIdx = Math.max(0, Math.min(question.correctIndex, question.options.length - 1));
  const correct = question.options[safeIdx];
  const distractors = question.options.filter((_, idx) => idx !== safeIdx);
  const placed = placeCorrect(
    correct,
    distractors,
    bag.next(question.options.length, hashSeed(`${seedStr}::opt::${question.id}::${slotIndex}`)),
    hashSeed(`${seedStr}::mix::${question.id}::${slotIndex}`) + 31
  );
  return {
    ...question,
    options: placed.options,
    correctIndex: placed.correctIndex,
  };
}

export const InitialDiagnosticModal: React.FC<InitialDiagnosticModalProps> = ({
  isOpen,
  learnerName,
  learnerAge,
  learnerUid,
  attemptCount = 0,
  virtualDay = 1,
  previousScore,
  learningTrack,
  completedSessionsCount = 0,
  currentStage,
  isMandatory = false,
  mode = 'initial',
  onComplete,
  onSkip,
}) => {
  const sessionKey = `${learnerUid || 'anon'}|${learnerName}|${currentStage.id}|${mode}|${attemptCount}|${virtualDay}`;

  const ctx = useMemo(
    () => ({
      stage: currentStage,
      mode,
      learnerUid,
      learnerName,
      attemptCount,
      virtualDay,
      previousScore,
      learningTrack,
      completedSessionsCount,
    }),
    [
      currentStage,
      mode,
      learnerUid,
      learnerName,
      attemptCount,
      virtualDay,
      previousScore,
      learningTrack,
      completedSessionsCount,
    ]
  );

  const seedStr = useMemo(() => buildDiagnosticSessionSeed(ctx), [ctx]);
  const pool = useMemo(() => buildDiagnosticPool(ctx), [ctx]);
  const totalTarget = Math.min(getDiagnosticTargetCount(mode), pool.length);
  const initialDifficulty = useMemo(() => computeInitialTargetDifficulty(ctx), [ctx]);

  const bagRef = useRef<PositionBag>(new PositionBag());
  const [shownQuestions, setShownQuestions] = useState<DiagnosticQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [targetDifficulty, setTargetDifficulty] = useState<DiagnosticDifficulty>(initialDifficulty);
  const [finished, setFinished] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const initializedKeyRef = useRef<string>('');

  // Initialize a fresh unique adaptive sequence once per session identity
  useEffect(() => {
    if (!isOpen) return;
    if (initializedKeyRef.current === sessionKey && shownQuestions.length > 0) return;
    initializedKeyRef.current = sessionKey;
    bagRef.current = new PositionBag();
    const startDiff = computeInitialTargetDifficulty(ctx);
    const first = pickNextAdaptiveQuestion(
      pool,
      new Set(),
      startDiff,
      {},
      seedStr,
      0,
      bagRef.current
    );
    setShownQuestions(first ? [ensureBalancedOptions(first, bagRef.current, seedStr, 0)] : []);
    setIdx(0);
    setAnswers({});
    setTargetDifficulty(startDiff);
    setFinished(false);
    setSubmitting(false);
  }, [isOpen, sessionKey, pool, seedStr, ctx, shownQuestions.length]);

  // Block Escape dismissal while mandatory
  useEffect(() => {
    if (!isOpen || !isMandatory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, isMandatory]);

  if (!isOpen || shownQuestions.length === 0) return null;

  const q = shownQuestions[idx] || shownQuestions[0];
  const answeredCount = shownQuestions.reduce(
    (acc, _item, i) => (answers[i] !== undefined ? acc + 1 : acc),
    0
  );
  const currentAnswered = answers[idx] !== undefined;
  const isLastSlot = idx >= totalTarget - 1;
  const canFinish = answeredCount >= totalTarget && shownQuestions.length >= totalTarget;

  const handleSelectOption = (oIdx: number) => {
    setAnswers((prev) => ({ ...prev, [idx]: oIdx }));
  };

  const handleNext = () => {
    if (answers[idx] === undefined) return;

    if (idx < shownQuestions.length - 1) {
      setIdx(idx + 1);
      return;
    }

    if (shownQuestions.length >= totalTarget) {
      setFinished(true);
      return;
    }

    // Compute live streak and adapt difficulty for the next unseen question
    let consecutiveCorrect = 0;
    for (let i = shownQuestions.length - 1; i >= 0; i--) {
      const item = shownQuestions[i];
      if (answers[i] === item.correctIndex) {
        consecutiveCorrect += 1;
      } else {
        break;
      }
    }
    const wasCurrentCorrect = answers[idx] === q.correctIndex;
    const nextDiff = adaptDifficultyAfterAnswer(
      targetDifficulty,
      wasCurrentCorrect,
      consecutiveCorrect
    );

    const usedIds = new Set(shownQuestions.map((item) => item.id));
    const axisCounts: Partial<Record<CognitiveAxisKey, number>> = {};
    for (const item of shownQuestions) {
      axisCounts[item.axis] = (axisCounts[item.axis] ?? 0) + 1;
    }

    const nextSlot = shownQuestions.length;
    const picked = pickNextAdaptiveQuestion(
      pool,
      usedIds,
      nextDiff,
      axisCounts,
      seedStr,
      nextSlot,
      bagRef.current
    );

    if (!picked) {
      setFinished(true);
      return;
    }

    const balanced = ensureBalancedOptions(picked, bagRef.current, seedStr, nextSlot);
    setTargetDifficulty(nextDiff);
    setShownQuestions((prev) => [...prev, balanced]);
    setIdx(nextSlot);
  };

  const summary = finished ? computeDiagnosticSummary(shownQuestions, answers) : null;

  const handleApplyAndEnter = async () => {
    if (!summary || submitting) return;
    setSubmitting(true);
    try {
      void savePsychometricAttempt({
        testVersion: 'aehs_diag_v3_adaptive',
        ageAtTesting: learnerAge,
        stageId: currentStage.id,
        status: 'submitted',
        provisionalScore: summary.scorePct,
        domainSummary: summary.cognitiveProfile as unknown as Record<string, unknown>,
      });
      await onComplete(summary);
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round(((idx + 1) / Math.max(1, totalTarget)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="aehs-diagnostic-title"
      onClick={(e) => {
        if (!isMandatory && onSkip && e.target === e.currentTarget) {
          onSkip();
        }
      }}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-4 sm:p-6 space-y-4 my-auto">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
              <span className="inline-flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {mode === 'entry_promotion'
                    ? `Test Adaptatif d’Entrée · ${totalTarget} Q.`
                    : `Diagnostic Adaptatif · ${totalTarget} Q.`}
                </span>
              </span>
              {isMandatory && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 border border-amber-300/80 dark:border-amber-700 text-[#B45309] dark:text-amber-300 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  <span>Obligatoire</span>
                </span>
              )}
            </div>
            <h2
              id="aehs-diagnostic-title"
              className="font-display text-base sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug mt-1"
            >
              {mode === 'entry_promotion'
                ? `Évaluation adaptative — ${currentStage.title}`
                : `Calibrage de ${learnerName} (${learnerAge} ans)`}
            </h2>
            <p className="text-[11px] sm:text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 leading-relaxed">
              {currentStage.title} · Séquence unique générée pour votre profil et ajustée à chaque réponse.
            </p>
          </div>
          {!isMandatory && onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className="text-xs text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] flex items-center gap-1 cursor-pointer shrink-0 py-1 px-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] transition-colors"
              title="Faire le test plus tard"
            >
              <X className="w-4 h-4" />
              <span>Plus tard</span>
            </button>
          )}
        </div>

        {!finished ? (
          <div className="space-y-3.5 sm:space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#475569] dark:text-[#94A3B8]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8] truncate">
                  {q.axisLabel}
                </span>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#CBD5E1] shrink-0">
                  {DIFFICULTY_LABELS[q.difficulty]}
                </span>
              </div>
              <span className="font-mono tabular-nums shrink-0">
                Q {idx + 1} / {totalTarget} ({answeredCount} rép.)
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
              <div
                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-opacity"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
              {q.prompt}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
              {q.options.map((opt, oIdx) => {
                const selected = answers[idx] === oIdx;
                return (
                  <button
                    key={`${q.id}_opt_${oIdx}`}
                    type="button"
                    onClick={() => handleSelectOption(oIdx)}
                    className={`p-3 sm:p-3.5 rounded-xl border text-left text-xs sm:text-[13px] font-medium transition-colors cursor-pointer flex items-center gap-3 ${
                      selected
                        ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-white ring-1 ring-[#0F4C81] dark:ring-[#38BDF8]'
                        : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-mono font-bold shrink-0 ${
                        selected
                          ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            {!currentAnswered && (
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {isMandatory
                  ? 'Répondez à cette question pour débloquer la suivante.'
                  : 'Sélectionnez une réponse pour continuer.'}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="px-3.5 sm:px-4 py-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] disabled:opacity-40 cursor-pointer transition-colors"
              >
                Précédent
              </button>

              <div className="flex items-center gap-2">
                {!isMandatory && onSkip && (
                  <button
                    type="button"
                    onClick={onSkip}
                    className="px-3 py-2 text-xs text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer transition-colors"
                  >
                    Passer
                  </button>
                )}
                {!isLastSlot ? (
                  <button
                    type="button"
                    disabled={!currentAnswered}
                    onClick={handleNext}
                    className="px-4 sm:px-5 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-40 text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Suivant →
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!currentAnswered || !canFinish}
                    onClick={() => setFinished(true)}
                    className="px-4 sm:px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Valider mon profil</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : summary ? (
          <div className="space-y-4">
            <div className="p-4 sm:p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#047857] dark:text-emerald-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Profil de raisonnement AEHS (provisoire)</span>
                </div>
                <div className="font-display text-2xl font-bold text-[#0F172A] dark:text-white mt-1 tabular-nums">
                  {summary.correctCount} / {summary.totalCount} ({summary.scorePct}%)
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  {summary.cognitiveProfile.lastSummary} Aucun QI ni percentile n’est attribué avant étalonnage sur données réelles.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B111B] border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-[#047857] dark:text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
                <span>Profil enregistré · 0 AC</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[
                { k: 'Mémoire', v: summary.cognitiveProfile.memoire },
                { k: 'Logique', v: summary.cognitiveProfile.logique },
                { k: 'Comm.', v: summary.cognitiveProfile.communication },
                { k: 'Leadership', v: summary.cognitiveProfile.leadership },
                { k: 'Créativité', v: summary.cognitiveProfile.creativite },
                { k: 'Finance', v: summary.cognitiveProfile.capaciteFinanciere },
                { k: 'Entreprise', v: summary.cognitiveProfile.capaciteEntrepreneuriale },
              ].map((ax) => (
                <div
                  key={ax.k}
                  className="p-2.5 rounded-xl bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between"
                >
                  <span className="text-[#475569] dark:text-[#94A3B8]">{ax.k}</span>
                  <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {ax.v}%
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleApplyAndEnter}
              className="w-full py-3 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-60 text-white dark:text-[#0B111B] text-sm font-semibold cursor-pointer transition-colors"
            >
              {submitting
                ? 'Enregistrement de votre parcours...'
                : 'Appliquer mon parcours recommandé et entrer en classe'}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
};
