import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  LockOpen,
  Sparkles,
  X,
} from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { StageIntuitionRecord } from '../types/virtualLife';
import {
  combineHybridIntuitionScore,
  evaluateStageIntuitionDeterministic,
  getStageIntuitionQuestions,
  type StageIntuitionEvaluationResult,
} from '../data/stageIntuitionBank';

interface StageIntuitionGateModalProps {
  isOpen: boolean;
  stage: AcademicStage;
  learnerName: string;
  existingRecord?: StageIntuitionRecord;
  onClose: () => void;
  onComplete: (record: StageIntuitionRecord) => void;
}

function parseAiIntuitionScore(reply: string): number | undefined {
  if (!reply) return undefined;
  const pctMatch = reply.match(/(\d{1,3})\s*%/);
  if (pctMatch) {
    const val = Number(pctMatch[1]);
    if (val >= 0 && val <= 100) return val;
  }
  const on100Match = reply.match(/(\d{1,3})\s*\/\s*100/);
  if (on100Match) {
    const val = Number(on100Match[1]);
    if (val >= 0 && val <= 100) return val;
  }
  const on20Match = reply.match(/(\d{1,2})\s*\/\s*20/);
  if (on20Match) {
    const val = Number(on20Match[1]);
    if (val >= 0 && val <= 20) return Math.round(val * 5);
  }
  return undefined;
}

export const StageIntuitionGateModal: React.FC<StageIntuitionGateModalProps> = ({
  isOpen,
  stage,
  learnerName,
  existingRecord,
  onClose,
  onComplete,
}) => {
  const questions = useMemo(() => getStageIntuitionQuestions(stage.id), [stage.id]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [evaluation, setEvaluation] = useState<StageIntuitionEvaluationResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [useAiEnrichment, setUseAiEnrichment] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (existingRecord?.answers) {
      setAnswers(existingRecord.answers);
      const det = evaluateStageIntuitionDeterministic(questions, existingRecord.answers);
      setEvaluation(
        existingRecord.hybridMode === 'hybrid_deterministic_ai' &&
          typeof existingRecord.aiScorePct === 'number'
          ? combineHybridIntuitionScore(det, existingRecord.aiScorePct, existingRecord.aiSummary)
          : det
      );
    } else {
      setAnswers({});
      setEvaluation(null);
    }
    setNotice(null);
    window.setTimeout(() => closeBtnRef.current?.focus(), 20);
  }, [isOpen, stage.id, existingRecord, questions]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim().length >= 5).length;

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);

    // 1. Always compute the deterministic rubric first (guaranteed offline & non-AI-exclusive)
    const deterministic = evaluateStageIntuitionDeterministic(questions, answers);
    let finalResult: StageIntuitionEvaluationResult = deterministic;

    // 2. Optionally enrich with /api/tutor (30% weight max — AI alone never decides the grade)
    const canCallAi =
      useAiEnrichment &&
      answeredCount > 0 &&
      (typeof navigator === 'undefined' || navigator.onLine);

    if (canCallAi) {
      try {
        const qaSummary = questions
          .map(
            (q, idx) =>
              `Q${idx + 1}: ${q.prompt}\nRéponse élève: ${(answers[q.id] || '(vide)').trim()}`
          )
          .join('\n\n');

        const resp = await fetch('/api/tutor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            learnerName,
            stageTitle: stage.title,
            courseName: `Déclencheur Socratique — Entrée ${stage.title}`,
            question: `Évalue brièvement en français (max 4 phrases) la qualité intuitive de ces 5 réponses avant le début du palier. Donne obligatoirement une note globale au format "XX%" (ex: 72%) et un conseil concret.\n\n${qaSummary}`,
            history: [],
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data?.reply) {
          const replyText = String(data.reply);
          const aiPct = parseAiIntuitionScore(replyText);
          if (typeof aiPct === 'number') {
            finalResult = combineHybridIntuitionScore(deterministic, aiPct, replyText);
          } else {
            // Keep deterministic score if AI didn't emit a clean percentage
            finalResult = {
              ...deterministic,
              aiSummary: replyText,
            };
            setNotice(
              'Avis pédagogique IA ajouté. La note /100% repose sur la grille déterministe vérifiable.'
            );
          }
        } else {
          setNotice(
            'Correction déterministe appliquée immédiatement (service IA momentanément indisponible).'
          );
        }
      } catch {
        setNotice(
          'Mode hors-ligne ou réseau instable : la note /100% a été calculée par la grille déterministe sans blocage.'
        );
      }
    } else if (!useAiEnrichment) {
      setNotice('Correction 100 % grille déterministe appliquée (aucun appel IA effectué).');
    }

    setEvaluation(finalResult);

    const record: StageIntuitionRecord = {
      stageId: stage.id,
      stageTitle: stage.title,
      scorePct: finalResult.scorePct,
      deterministicScorePct: finalResult.deterministicScorePct,
      aiScorePct: finalResult.aiScorePct,
      hybridMode: finalResult.hybridMode,
      xpAwarded: finalResult.xpAwarded,
      impactLabel: finalResult.impactLabel,
      impactSummary: finalResult.impactSummary,
      aiSummary: finalResult.aiSummary,
      answers: { ...answers },
      unlocked: finalResult.unlocked,
      completedAtIso: new Date().toISOString(),
    };

    onComplete(record);
    setSubmitting(false);
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-intuition-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#D9E1EC] dark:border-[#243146] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
              <HelpCircle className="w-4 h-4" />
              <span>Déclencheur Socratique du palier · {stage.title}</span>
            </div>
            <h2
              id="stage-intuition-title"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Évaluation d’intuition d’entrée ({answeredCount}/{questions.length} réponses)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Ce test se passe <strong>une seule fois au début de la classe montante</strong> (pas à chaque chapitre). Note sur <strong>100 %</strong> calculée en mode <strong>hybride</strong> : 70 % grille déterministe de notions + 30 % avis pédagogique IA optionnel. L’IA ne corrige jamais seule.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer le déclencheur socratique"
            className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleEvaluate} className="space-y-4">
          {questions.map((q, idx) => {
            const qBreak = evaluation?.breakdown.find((b) => b.questionId === q.id);
            return (
              <div
                key={q.id}
                className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                    Question {idx + 1} / {questions.length} · {q.points} pts · {q.coreConcept}
                  </span>
                  {qBreak && (
                    <span
                      className={`text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
                        qBreak.score >= 14
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : qBreak.score >= 8
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {qBreak.score} / {qBreak.maxScore}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {q.prompt}
                </p>
                <textarea
                  rows={2}
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder={`Exprimez votre intuition en une phrase claire... (Indice : ${q.hint})`}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-white dark:bg-[#111927] border border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                />
                {qBreak && (
                  <div className="rounded-lg bg-white dark:bg-[#111927] border border-[#E2E8F0] dark:border-[#243146] p-2.5 text-xs space-y-1">
                    <p className="text-[#0F172A] dark:text-[#F1F5F9]">{qBreak.feedback}</p>
                    {qBreak.matchedKeywords.length > 0 && (
                      <p className="text-emerald-700 dark:text-emerald-300">
                        Repères reconnus : {qBreak.matchedKeywords.slice(0, 4).join(', ')}
                      </p>
                    )}
                    <p className="text-[#475569] dark:text-[#94A3B8] italic">
                      Référence : {q.sampleAnswer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          <label className="flex items-start gap-2.5 text-xs text-[#334155] dark:text-[#CBD5E1] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useAiEnrichment}
              onChange={(e) => setUseAiEnrichment(e.target.checked)}
              className="mt-0.5 rounded border-[#94A3B8]"
            />
            <span>
              Enrichir ma correction avec l’analyse pédagogique IA (30 % max de la note). Si désactivé ou hors-ligne, la grille déterministe note immédiatement sur 100 %.
            </span>
          </label>

          {notice && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-300/60 dark:border-amber-700/50 text-xs text-amber-900 dark:text-amber-200"
            >
              {notice}
            </div>
          )}

          {evaluation && (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-xl border p-4 space-y-2 ${
                evaluation.unlocked
                  ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700'
                  : 'bg-amber-50 dark:bg-amber-950/35 border-amber-300 dark:border-amber-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                  {evaluation.unlocked ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  )}
                  <span>
                    Note finale : {evaluation.scorePct} % — {evaluation.impactLabel}
                  </span>
                </div>
                <span className="text-xs font-mono text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                  Grille : {evaluation.deterministicScorePct}%
                  {typeof evaluation.aiScorePct === 'number'
                    ? ` · IA : ${evaluation.aiScorePct}%`
                    : ' · Sans IA'}
                </span>
              </div>
              <p className="text-xs text-[#1E293B] dark:text-[#E2E8F0]">
                {evaluation.impactSummary}
              </p>
              {evaluation.aiSummary && (
                <div className="pt-2 border-t border-black/10 dark:border-white/10 text-xs text-[#334155] dark:text-[#CBD5E1] flex items-start gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <p className="leading-relaxed">{evaluation.aiSummary}</p>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#D9E1EC] dark:border-[#243146]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
            >
              {evaluation?.unlocked ? 'Accéder aux cours débloqués' : 'Fermer'}
            </button>
            <button
              type="submit"
              disabled={submitting || answeredCount === 0}
              className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LockOpen className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Évaluation hybride en cours...'
                  : evaluation?.unlocked
                  ? 'Réévaluer mes intuitions'
                  : 'Analyser & noter sur 100 %'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
