import React, { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, RefreshCw, ShieldCheck, Trophy, X, XCircle } from 'lucide-react';
import type { CompetitionSkillDomain } from '../config/aehsEconomy';
import { COMPETITION_DOMAIN_LABELS } from '../data/competitionQuestionBank';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

export interface ArenaQuestion {
  id: string;
  domain: CompetitionSkillDomain;
  domainLabel: string;
  tier: number;
  prompt: string;
  options: string[];
}

export interface CompetitionSubmissionResult {
  scorePct: number;
  correctCount: number;
  totalQuestions: number;
  durationSec: number;
  domainScores: Record<CompetitionSkillDomain, number>;
  skillDeltas: Record<CompetitionSkillDomain, number>;
  xpAwarded: number;
  rank: number;
  winsPrize: boolean;
  estimatedPrizeXp: number;
  coinsAwardedAc: number;
  review: Array<{
    id: string;
    domain: CompetitionSkillDomain;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

interface LeaderboardRow {
  rank: number;
  uid: string;
  learnerName: string;
  stageOrder: number;
  scorePct: number;
  attemptDurationSec: number;
  winsPrize: boolean;
  prizeXp: number;
}

interface CompetitionArenaModalProps {
  isOpen: boolean;
  editionId: string;
  editionTitle: string;
  frequencyLabel: string;
  learnerName: string;
  onRequestIdToken?: () => Promise<string | null>;
  onApplySkillImpact?: (payload: {
    xp: number;
    skillDeltas: Partial<Record<CompetitionSkillDomain, number>>;
    reason: string;
  }) => void;
  onCompleted?: () => void;
  onPenalty?: (
    code: 'timed_exam_abandon' | 'exam_failure_severe' | 'exam_failure_moderate' | 'rushed_guess_pattern',
    detail: string
  ) => void;
  onClose: () => void;
}

export const CompetitionArenaModal: React.FC<CompetitionArenaModalProps> = ({
  isOpen,
  editionId,
  editionTitle,
  frequencyLabel,
  learnerName,
  onRequestIdToken,
  onApplySkillImpact,
  onCompleted,
  onPenalty,
  onClose,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ArenaQuestion[]>([]);
  const [questionDurationSec, setQuestionDurationSec] = useState(40);
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(40);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CompetitionSubmissionResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [tab, setTab] = useState<'results' | 'leaderboard' | 'review'>('results');
  const startedAtRef = useRef<number>(Date.now());
  const impactAppliedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen || !editionId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setQuestions([]);
    setIdx(0);
    setAnswers({});
    setResult(null);
    setLeaderboard([]);
    setTab('results');
    impactAppliedRef.current = false;

    const load = async () => {
      try {
        const token = onRequestIdToken ? await onRequestIdToken() : null;
        if (!token) {
          if (!cancelled) {
            setError('Connexion requise (E-mail / Identifiant ou Google) pour accéder à votre épreuve officielle.');
            setLoading(false);
          }
          return;
        }
        const resp = await fetch(`/api/competitions/${encodeURIComponent(editionId)}/questions`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const data = await resp.json();
        if (cancelled) return;
        if (!resp.ok || !data?.success) {
          setError(data?.error || 'Impossible de charger les questions de cette édition.');
          setLoading(false);
          return;
        }
        const dur = Math.max(20, Number(data.questionDurationSec) || 40);
        setQuestionDurationSec(dur);
        setSecondsLeft(dur);
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
        startedAtRef.current = Date.now();
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError('Erreur réseau lors du chargement de l’épreuve.');
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, editionId]);

  const currentQuestion = questions[idx];

  // Reflective countdown timer (no rushing lottery)
  useEffect(() => {
    if (!isOpen || loading || error || result || submitting || !currentQuestion) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Record timeout (-1) and advance
          setAnswers((a) => ({ ...a, [currentQuestion.id]: -1 }));
          if (idx + 1 < questions.length) {
            setIdx((i) => i + 1);
            return questionDurationSec;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, loading, error, result, submitting, currentQuestion, idx, questions.length, questionDurationSec]);

  if (!isOpen) return null;

  const submitAll = async (finalAnswers: Record<string, number>) => {
    setSubmitting(true);
    setError(null);
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      if (!token) {
        setError('Session expirée. Veuillez vous reconnecter.');
        setSubmitting(false);
        return;
      }
      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const payload = {
        durationSec,
        answers: questions.map((q) => ({
          questionId: q.id,
          selectedIndex: typeof finalAnswers[q.id] === 'number' ? finalAnswers[q.id] : -1,
        })),
      };
      const resp = await fetch(`/api/competitions/${encodeURIComponent(editionId)}/submit-attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.success) {
        setError(data?.error || 'Impossible de valider votre tentative.');
        setSubmitting(false);
        return;
      }
      setResult(data.result);
      setLeaderboard(Array.isArray(data.leaderboard) ? data.leaderboard : []);
      if (!impactAppliedRef.current && onApplySkillImpact && data.result) {
        impactAppliedRef.current = true;
        onApplySkillImpact({
          xp: data.result.xpAwarded,
          skillDeltas: data.result.skillDeltas,
          reason: `Concours « ${editionTitle} » (${data.result.scorePct}%, rang #${data.result.rank})`,
        });
        if (data.result.scorePct < 50) {
          onPenalty?.(
            'exam_failure_severe',
            `Échec sévère concours « ${editionTitle} » (${data.result.scorePct}%)`
          );
        } else if (data.result.scorePct < 65) {
          onPenalty?.(
            'exam_failure_moderate',
            `Score fragile concours « ${editionTitle} » (${data.result.scorePct}%)`
          );
        } else if (questions.length >= 3 && durationSec < questions.length * 2) {
          onPenalty?.(
            'rushed_guess_pattern',
            `Réponses précipitées concours « ${editionTitle} » (${durationSec}s)`
          );
        }
      }
      onCompleted?.();
    } catch {
      setError('Erreur réseau lors de la soumission.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChoose = (optIdx: number) => {
    if (!currentQuestion || submitting || result) return;
    const nextAnswers = { ...answers, [currentQuestion.id]: optIdx };
    setAnswers(nextAnswers);
  };

  const handleNext = () => {
    if (!currentQuestion) return;
    const nextAnswers =
      typeof answers[currentQuestion.id] === 'number'
        ? answers
        : { ...answers, [currentQuestion.id]: -1 };
    setAnswers(nextAnswers);
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSecondsLeft(questionDurationSec);
    } else {
      void submitAll(nextAnswers);
    }
  };

  const handleRequestClose = () => {
    if (!loading && !error && !result && Object.keys(answers).length > 0) {
      onPenalty?.(
        'timed_exam_abandon',
        `Abandon d’épreuve officielle en cours (« ${editionTitle} »)`
      );
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[96] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={handleRequestClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0E1624] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#D9E1EC] dark:border-[#243146] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
              <Trophy className="w-4 h-4" />
              <span>{frequencyLabel} · Essai unique · Sans aide IA</span>
            </div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">{editionTitle}</h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Temps de réflexion : {questionDurationSec}s par question. Vos réponses impactent réellement vos 4 compétences (0 AC gelés).
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Fermer l’épreuve"
            className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading && (
          <div className="py-12 text-center space-y-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0F4C81] dark:text-[#38BDF8]" />
            <div>Préparation des questions multi-compétences...</div>
          </div>
        )}

        {!loading && error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700/60 text-xs text-rose-800 dark:text-rose-200 space-y-2">
            <div className="font-bold flex items-center gap-1.5">
              <XCircle className="w-4 h-4" />
              <span>Accès impossible à l’épreuve</span>
            </div>
            <p>{error}</p>
          </div>
        )}

        {!loading && !error && !result && currentQuestion && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                {currentQuestion.domainLabel} · Question {idx + 1} / {questions.length}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-mono font-bold tabular-nums ${
                  secondsLeft <= 8
                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {secondsLeft}s
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
              <div
                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-all"
                style={{ width: `${Math.round(((idx + 1) / Math.max(1, questions.length)) * 100)}%` }}
              />
            </div>

            <QuizInteractive3DStage
              questionKey={`comp_${currentQuestion.id}_${idx}`}
              options={currentQuestion.options}
              selectedIndex={
                typeof answers[currentQuestion.id] === 'number' ? answers[currentQuestion.id] : null
              }
              domainLabel={currentQuestion.domainLabel}
              onSelectOption={handleChoose}
            />

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4">
              <p className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {currentQuestion.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuestion.options.map((opt, optIdx) => {
                  const chosen = answers[currentQuestion.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleChoose(optIdx)}
                      className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        chosen
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-white'
                          : 'bg-white dark:bg-[#182235] border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]'
                      }`}
                    >
                      <span className="font-mono text-[#0F4C81] dark:text-[#38BDF8] mr-2">
                        {String.fromCharCode(65 + optIdx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {typeof answers[currentQuestion.id] === 'number'
                  ? 'Réponse sélectionnée — prenez le temps de vérifier avant de valider.'
                  : 'Choisissez une réponse pour poursuivre.'}
              </span>
              <button
                type="button"
                disabled={submitting || typeof answers[currentQuestion.id] !== 'number'}
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {submitting
                  ? 'Correction serveur...'
                  : idx + 1 < questions.length
                  ? 'Valider & Suivant'
                  : 'Soumettre mon essai unique'}
              </button>
            </div>
          </div>
        )}

        {!loading && result && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-5 text-center space-y-2">
              <Award className="w-10 h-10 mx-auto text-[#B45309] dark:text-[#F59E0B]" />
              <div className="text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {result.scorePct}% ({result.correctCount} / {result.totalQuestions})
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Bravo {learnerName} ! Rang provisoire : <strong className="text-[#0F4C81] dark:text-[#38BDF8]">#{result.rank}</strong> · Durée : {result.durationSec}s · Gain immédiat : <strong>+{result.xpAwarded} XP</strong> (0 AC gelés)
                {result.winsPrize && result.estimatedPrizeXp > 0
                  ? ` · En zone primée (+${result.estimatedPrizeXp} XP à la clôture !)`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'results', label: 'Impact compétences' },
                  { id: 'leaderboard', label: `Classement (${leaderboard.length})` },
                  { id: 'review', label: 'Correction détaillée' },
                ] as const
              ).map((tItem) => (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => setTab(tItem.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
                    tab === tItem.id
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-transparent'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146]'
                  }`}
                >
                  {tItem.label}
                </button>
              ))}
            </div>

            {tab === 'results' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['langage', 'logique', 'economie', 'social'] as CompetitionSkillDomain[]).map((dom) => {
                  const pct = result.domainScores[dom];
                  const delta = result.skillDeltas[dom] ?? 0;
                  return (
                    <div
                      key={dom}
                      className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {COMPETITION_DOMAIN_LABELS[dom]}
                        </div>
                        <div className="text-[#475569] dark:text-[#94A3B8]">
                          {pct >= 0 ? `Score : ${pct}%` : 'Non évalué sur ce lot'}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-md font-mono font-bold ${
                          delta > 0
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : delta < 0
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta} pt
                      </span>
                    </div>
                  );
                })}
                <div className="sm:col-span-2 text-[11px] text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Tentative enregistrée de façon unique et définitive sur le serveur (anti-replay actif).</span>
                </div>
              </div>
            )}

            {tab === 'leaderboard' && (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {leaderboard.map((row) => (
                  <div
                    key={`${row.rank}-${row.uid}`}
                    className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] w-7">#{row.rank}</span>
                      <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">{row.learnerName}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="font-bold">{row.scorePct}%</span>
                      <span className="text-[#475569] dark:text-[#94A3B8]">{row.attemptDurationSec}s</span>
                      {row.winsPrize && row.prizeXp > 0 && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                          +{row.prizeXp} XP
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'review' && (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {result.review.map((r, i) => {
                  const q = questions.find((x) => x.id === r.id);
                  return (
                    <div
                      key={r.id}
                      className={`p-3 rounded-lg border text-xs space-y-1 ${
                        r.isCorrect
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400/50'
                          : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-400/50'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {r.isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        )}
                        <span>Q{i + 1} · {q?.prompt || r.id}</span>
                      </div>
                      <p className="text-[#334155] dark:text-[#CBD5E1]">{r.explanation}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-bold cursor-pointer"
              >
                Retour aux concours
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
