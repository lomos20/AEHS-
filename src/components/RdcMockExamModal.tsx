import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  X,
  XCircle,
} from 'lucide-react';
import {
  evaluateRdcMockExam,
  type RdcMockExamDefinition,
  type RdcMockExamEvaluation,
} from '../data/rdcMockExams';
import { exportRdcMockExamPdf } from '../utils/rdcMockExamPdf';
import { useI18n } from '../contexts/I18nContext';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

export interface RdcMockExamModalProps {
  exam: RdcMockExamDefinition;
  learnerName: string;
  onClose: () => void;
  onCompleted?: (evaluation: RdcMockExamEvaluation) => void;
  onPenalty?: (
    code: 'timed_exam_abandon' | 'exam_failure_severe' | 'exam_failure_moderate' | 'rushed_guess_pattern',
    detail: string
  ) => void;
}

export const RdcMockExamModal: React.FC<RdcMockExamModalProps> = ({
  exam,
  learnerName,
  onClose,
  onCompleted,
  onPenalty,
}) => {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const totalSeconds = exam.durationMinutes * 60;
  const [remainingSeconds, setRemainingSeconds] = useState(totalSeconds);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [focusedQIdx, setFocusedQIdx] = useState(0);
  const [evaluation, setEvaluation] = useState<RdcMockExamEvaluation | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRequestClose = useCallback(() => {
    const usedSeconds = totalSeconds - remainingSeconds;
    if (!evaluation && (Object.keys(answers).length > 0 || usedSeconds >= 10)) {
      onPenalty?.(
        'timed_exam_abandon',
        `Abandon d’examen blanc (${exam.code}) avant soumission`
      );
    }
    onClose();
  }, [answers, evaluation, exam.code, onClose, onPenalty, remainingSeconds, totalSeconds]);

  const handleSubmit = useCallback(() => {
    if (evaluation || isSubmitting) return;
    setIsSubmitting(true);
    const usedSeconds = Math.max(1, totalSeconds - remainingSeconds);
    const result = evaluateRdcMockExam(exam, answers, usedSeconds);
    setEvaluation(result);
    setIsSubmitting(false);
    if (result.percentage < 50) {
      onPenalty?.(
        'exam_failure_severe',
        `Échec sévère examen blanc ${exam.code} (${result.percentage}%)`
      );
    } else if (result.percentage < 65) {
      onPenalty?.(
        'exam_failure_moderate',
        `Échec modéré examen blanc ${exam.code} (${result.percentage}%)`
      );
    } else if (exam.questions.length >= 3 && usedSeconds < exam.questions.length * 2) {
      onPenalty?.(
        'rushed_guess_pattern',
        `Réponses précipitées examen blanc ${exam.code} (${usedSeconds}s)`
      );
    }
    onCompleted?.(result);
  }, [answers, evaluation, exam, isSubmitting, onCompleted, onPenalty, remainingSeconds, totalSeconds]);

  // Countdown timer (auto-submits when reaching 0)
  useEffect(() => {
    if (evaluation) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [evaluation]);

  useEffect(() => {
    if (remainingSeconds === 0 && !evaluation) {
      handleSubmit();
    }
  }, [remainingSeconds, evaluation, handleSubmit]);

  // Accessible Escape key + focus trap
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const node = dialogRef.current;
    node?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleRequestClose();
        return;
      }
      if (e.key === 'Tab' && node) {
        const focusable = node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [handleRequestClose]);

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const answeredCount = Object.keys(answers).length;
  const isUrgent = remainingSeconds <= 180 && !evaluation;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5"
      role="presentation"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rdc-mock-exam-title"
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
      >
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="rdc-mock-exam-title"
              className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate"
            >
              {exam.title}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {exam.levelLabel} · {exam.questions.length} questions
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {!evaluation && (
              <div
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums border ${
                  isUrgent
                    ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                    : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-200'
                }`}
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Fermer l’examen blanc"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Strict no-AI banner */}
        <div
          className="flex items-center gap-2.5 border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-5 py-2.5 text-xs font-semibold text-amber-900 dark:text-amber-200"
          role="note"
        >
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.rdcMockExamNoAiNotice}</span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!evaluation ? (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {exam.officialNotice}
              </p>

              {exam.questions[focusedQIdx] && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sky-800 dark:text-sky-300">
                      Question ciblée #{focusedQIdx + 1} / {exam.questions.length} · {exam.questions[focusedQIdx].subject}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={focusedQIdx === 0}
                        onClick={() => setFocusedQIdx((i) => Math.max(0, i - 1))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Préc.
                      </button>
                      <button
                        type="button"
                        disabled={focusedQIdx >= exam.questions.length - 1}
                        onClick={() => setFocusedQIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Suiv.
                      </button>
                    </div>
                  </div>
                  <QuizInteractive3DStage
                    questionKey={`rdc_${exam.code}_${exam.questions[focusedQIdx].id}`}
                    options={exam.questions[focusedQIdx].options}
                    selectedIndex={
                      typeof answers[exam.questions[focusedQIdx].id] === 'number'
                        ? answers[exam.questions[focusedQIdx].id]
                        : null
                    }
                    domainLabel={`${exam.code} · ${exam.questions[focusedQIdx].subject}`}
                    onSelectOption={(optIdx) => {
                      const activeQ = exam.questions[focusedQIdx];
                      if (!activeQ) return;
                      setAnswers((prev) => ({ ...prev, [activeQ.id]: optIdx }));
                    }}
                  />
                </div>
              )}

              {exam.questions.map((q, idx) => (
                <fieldset
                  key={q.id}
                  onFocus={() => setFocusedQIdx(idx)}
                  onClick={() => setFocusedQIdx(idx)}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    focusedQIdx === idx
                      ? 'border-sky-500/70 bg-sky-50/30 dark:bg-sky-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
                  }`}
                >
                  <legend className="text-xs font-bold uppercase tracking-wide text-sky-800 dark:text-sky-300 px-1">
                    Question {idx + 1}/{exam.questions.length} · {q.subject} ({q.points} pts)
                  </legend>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {q.prompt}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => {
                      const selected = answers[q.id] === optIdx;
                      return (
                        <label
                          key={optIdx}
                          className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs font-medium cursor-pointer transition-colors ${
                            selected
                              ? 'border-sky-600 bg-sky-50 text-sky-950 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-100'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`rdc_q_${q.id}`}
                            checked={selected}
                            onChange={() => {
                              setFocusedQIdx(idx);
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: optIdx,
                              }));
                            }}
                            className="mt-0.5 accent-sky-700"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </>
          ) : (
            <div className="space-y-5" aria-live="polite">
              {/* Verdict card */}
              <div
                className={`rounded-3xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
                  evaluation.passed
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40'
                }`}
              >
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                    {evaluation.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    )}
                    <span>{evaluation.mention}</span>
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {evaluation.percentage}%{' '}
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      ({evaluation.scorePoints}/{evaluation.maxPoints} pts)
                    </span>
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    Temps utilisé : {Math.floor(evaluation.durationUsedSeconds / 60)} min{' '}
                    {String(evaluation.durationUsedSeconds % 60).padStart(2, '0')} s · Seuil requis :{' '}
                    {exam.passingPercent}%
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    exportRdcMockExamPdf({
                      learnerName,
                      exam,
                      evaluation,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-white px-4 py-2.5 text-xs font-bold text-white dark:text-slate-900 hover:opacity-90 cursor-pointer"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t.rdcMockExamExportPdfBtn}</span>
                </button>
              </div>

              {/* Correction breakdown */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Correction complète détaillée
                </h3>
                {evaluation.corrections.map((c, idx) => {
                  const q = exam.questions[idx];
                  const userOpt =
                    c.selectedIndex >= 0 ? q.options[c.selectedIndex] : 'Aucune réponse';
                  return (
                    <div
                      key={c.questionId}
                      className={`rounded-2xl border p-4 space-y-1.5 ${
                        c.isCorrect
                          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20'
                          : 'border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          {idx + 1}. [{c.subject}] {c.prompt}
                        </p>
                        <span className="shrink-0 inline-flex items-center gap-1 text-xs font-bold">
                          {c.isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-4 w-4 text-rose-600" aria-hidden="true" />
                          )}
                          <span>
                            {c.pointsEarned}/{c.maxPoints}
                          </span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        <strong>Votre réponse :</strong> {userOpt} ·{' '}
                        <strong>Attendu :</strong> {q.options[c.correctIndex]}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {c.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-5 py-3.5">
          {!evaluation ? (
            <>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Réponses saisies : {answeredCount} / {exam.questions.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRequestClose}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="rounded-xl bg-sky-700 hover:bg-sky-800 dark:bg-sky-500 dark:hover:bg-sky-400 px-5 py-2 text-xs font-bold text-white dark:text-slate-950 cursor-pointer"
                >
                  {t.rdcMockExamSubmitBtn}
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="text-xs text-slate-600 dark:text-slate-400">
                Aucune aide IA n’a été utilisée pendant cette épreuve chronométrée.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-slate-900 dark:bg-white px-5 py-2 text-xs font-bold text-white dark:text-slate-900 cursor-pointer"
              >
                Fermer le rapport
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
};
