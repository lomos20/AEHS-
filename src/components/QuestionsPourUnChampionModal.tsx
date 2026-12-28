import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Clock, Flame, Trophy, X, Zap } from 'lucide-react';
import {
  QPUC_PHASES_ORDER,
  QPUC_QUESTIONS,
  type QpucPhase,
  type QpucSkillDomain,
} from '../data/qpucQuestions';
import { COMPETITION_DOMAIN_LABELS } from '../data/competitionQuestionBank';

interface QuestionsPourUnChampionModalProps {
  isOpen: boolean;
  learnerName: string;
  onClose: () => void;
  onAwardXp?: (xp: number, reason: string) => void;
  onApplySkillImpact?: (payload: {
    xp: number;
    skillDeltas: Partial<Record<QpucSkillDomain, number>>;
    reason: string;
  }) => void;
  /** Si renseigné, l'épreuve est enregistrée officiellement (essai unique serveur + classement) */
  officialEditionId?: string;
  officialEditionTitle?: string;
  questionDurationSec?: number;
  clueDurationSec?: number;
  onRequestIdToken?: () => Promise<string | null>;
  onOfficialCompleted?: () => void;
}

export const QuestionsPourUnChampionModal: React.FC<QuestionsPourUnChampionModalProps> = ({
  isOpen,
  learnerName,
  onClose,
  onAwardXp,
  onApplySkillImpact,
  officialEditionId,
  officialEditionTitle,
  questionDurationSec,
  clueDurationSec,
  onRequestIdToken,
  onOfficialCompleted,
}) => {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [clueStep, setClueStep] = useState(0); // 0..3 for Face à Face (4 -> 3 -> 2 -> 1 pts)
  const [secondsLeft, setSecondsLeft] = useState(questionDurationSec ?? 35);
  const [buzzed, setBuzzed] = useState(false);
  const [finished, setFinished] = useState(false);
  const [rewarded, setRewarded] = useState(false);
  const [answersMap, setAnswersMap] = useState<Record<string, number>>({});
  const [domainResults, setDomainResults] = useState<Array<{ domain: QpucSkillDomain; isCorrect: boolean }>>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverRank, setServerRank] = useState<number | null>(null);
  const [serverWinsPrize, setServerWinsPrize] = useState(false);
  const [serverPrizeXp, setServerPrizeXp] = useState(0);
  const [serverSkillDeltas, setServerSkillDeltas] = useState<Record<QpucSkillDomain, number> | null>(null);
  const [serverXpAwarded, setServerXpAwarded] = useState<number | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const getPhaseDuration = (phase: QpucPhase) => {
    if (phase === 'face_a_face') return clueDurationSec ?? 20;
    if (phase === '4_a_la_suite') return Math.max(20, (questionDurationSec ?? 35) - 10);
    return questionDurationSec ?? 35;
  };

  const activePhaseMeta = QPUC_PHASES_ORDER[phaseIdx] || QPUC_PHASES_ORDER[0];
  const phaseQuestions = useMemo(
    () => QPUC_QUESTIONS.filter((q) => q.phase === activePhaseMeta.id),
    [activePhaseMeta.id]
  );
  const currentQuestion = phaseQuestions[qIdx];

  const resetGame = () => {
    setPhaseIdx(0);
    setQIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setSelectedIdx(null);
    setClueStep(0);
    setSecondsLeft(getPhaseDuration('9_points_gagnants'));
    setBuzzed(false);
    setFinished(false);
    setRewarded(false);
    setAnswersMap({});
    setDomainResults([]);
    setServerError(null);
    setServerRank(null);
    setServerWinsPrize(false);
    setServerPrizeXp(0);
    setServerSkillDeltas(null);
    setServerXpAwarded(null);
    startedAtRef.current = Date.now();
  };

  useEffect(() => {
    if (!isOpen) return;
    resetGame();
    window.setTimeout(() => closeBtnRef.current?.focus(), 20);
  }, [isOpen, officialEditionId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || finished || selectedIdx !== null) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (activePhaseMeta.id === 'face_a_face' && clueStep < 3) {
            setClueStep((c) => Math.min(3, c + 1));
            return getPhaseDuration('face_a_face');
          }
          setSelectedIdx(-1); // Timeout
          setAnsweredCount((n) => n + 1);
          if (currentQuestion) {
            setAnswersMap((m) => ({ ...m, [currentQuestion.id]: -1 }));
            setDomainResults((d) => [...d, { domain: currentQuestion.skillDomain, isCorrect: false }]);
          }
          setStreak(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, finished, selectedIdx, activePhaseMeta.id, clueStep, currentQuestion]);

  const computeLocalDeltas = (): Record<QpucSkillDomain, number> => {
    const domains: QpucSkillDomain[] = ['langage', 'logique', 'economie', 'social'];
    const deltas: Record<QpucSkillDomain, number> = { langage: 0, logique: 0, economie: 0, social: 0 };
    for (const d of domains) {
      const bucket = domainResults.filter((x) => x.domain === d);
      if (bucket.length === 0) continue;
      const pct = (bucket.filter((x) => x.isCorrect).length / bucket.length) * 100;
      deltas[d] = pct >= 85 ? 2 : pct >= 60 ? 1 : pct >= 35 ? 0 : -1;
    }
    return deltas;
  };

  useEffect(() => {
    if (!finished || rewarded) return;
    setRewarded(true);

    const finalize = async () => {
      if (officialEditionId && onRequestIdToken) {
        try {
          const token = await onRequestIdToken();
          if (token) {
            const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
            const resp = await fetch(`/api/competitions/${encodeURIComponent(officialEditionId)}/submit-attempt`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                durationSec,
                answers: QPUC_QUESTIONS.map((q) => ({
                  questionId: q.id,
                  selectedIndex: typeof answersMap[q.id] === 'number' ? answersMap[q.id] : -1,
                })),
              }),
            });
            const data = await resp.json();
            if (resp.ok && data?.success && data.result) {
              setServerRank(data.result.rank);
              setServerWinsPrize(Boolean(data.result.winsPrize));
              setServerPrizeXp(data.result.estimatedPrizeXp || 0);
              setServerSkillDeltas(data.result.skillDeltas);
              setServerXpAwarded(data.result.xpAwarded);
              if (onApplySkillImpact) {
                onApplySkillImpact({
                  xp: data.result.xpAwarded,
                  skillDeltas: data.result.skillDeltas,
                  reason: `QPUC officiel « ${officialEditionTitle || officialEditionId} » (${data.result.scorePct}%, rang #${data.result.rank})`,
                });
              } else {
                onAwardXp?.(data.result.xpAwarded, `QPUC officiel (${data.result.scorePct}%)`);
              }
              onOfficialCompleted?.();
              return;
            }
            setServerError(data?.error || 'Impossible d’enregistrer cette tentative officielle.');
          }
        } catch {
          setServerError('Erreur réseau lors de la soumission officielle.');
        }
      }

      // Local practice fallback: still updates real learner skills & XP!
      const deltas = computeLocalDeltas();
      const xp = Math.min(100, Math.max(15, score * 3));
      setServerSkillDeltas(deltas);
      setServerXpAwarded(xp);
      if (onApplySkillImpact) {
        onApplySkillImpact({
          xp,
          skillDeltas: deltas,
          reason: `Entraînement QPUC (${score} pts)`,
        });
      } else {
        onAwardXp?.(xp, `Questions pour un Champion (${score} pts)`);
      }
    };

    void finalize();
  }, [finished, rewarded]);

  if (!isOpen) return null;

  const currentPointValue =
    activePhaseMeta.id === 'face_a_face'
      ? Math.max(1, 4 - clueStep)
      : currentQuestion?.difficultyPoints || 1;

  const handleAnswer = (choiceIdx: number) => {
    if (selectedIdx !== null || !currentQuestion) return;
    setSelectedIdx(choiceIdx);
    setAnsweredCount((n) => n + 1);
    const isCorrect = choiceIdx === currentQuestion.correctIndex;
    setAnswersMap((m) => ({ ...m, [currentQuestion.id]: choiceIdx }));
    setDomainResults((d) => [...d, { domain: currentQuestion.skillDomain, isCorrect }]);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      const bonus = activePhaseMeta.id === '4_a_la_suite' && nextStreak >= 4 ? 2 : 0;
      setScore((s) => s + currentPointValue + bonus);
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (qIdx + 1 < phaseQuestions.length) {
      setQIdx((i) => i + 1);
      setSelectedIdx(null);
      setClueStep(0);
      setBuzzed(false);
      setSecondsLeft(getPhaseDuration(activePhaseMeta.id));
      return;
    }
    if (phaseIdx + 1 < QPUC_PHASES_ORDER.length) {
      const nextPhase: QpucPhase = QPUC_PHASES_ORDER[phaseIdx + 1].id;
      setPhaseIdx((p) => p + 1);
      setQIdx(0);
      setSelectedIdx(null);
      setClueStep(0);
      setBuzzed(false);
      setSecondsLeft(getPhaseDuration(nextPhase));
      return;
    }
    setFinished(true);
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qpuc-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#0E1624] border border-[#D9E1EC] dark:border-[#243146] shadow-2xl p-5 sm:p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#D9E1EC] dark:border-[#243146] pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
              <Trophy className="w-4 h-4" />
              <span>
                {officialEditionId
                  ? `Épreuve Officielle · Essai Unique · ${officialEditionTitle || 'QPUC'}`
                  : 'Questions pour un Champion · Entraînement Libre'}
              </span>
            </div>
            <h2
              id="qpuc-modal-title"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {finished ? 'Palmarès final' : activePhaseMeta.title}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {finished
                ? `Bravo ${learnerName} ! Épreuve jouée sans assistance IA (récompenses en XP uniquement — 0 AC gelés).`
                : activePhaseMeta.subtitle}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer Questions pour un Champion"
            className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Scoreboard */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-3">
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">Score</div>
            <div className="text-lg font-extrabold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
              {score} pts
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-3">
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] flex items-center justify-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>Série</span>
            </div>
            <div className="text-lg font-extrabold text-[#B45309] dark:text-[#F59E0B] tabular-nums">
              {streak} (max {bestStreak})
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-3">
            <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Chrono</span>
            </div>
            <div
              className={`text-lg font-extrabold tabular-nums ${
                secondsLeft <= 5
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {finished ? 'Terminé' : `${secondsLeft}s`}
            </div>
          </div>
        </div>

        {/* Game Body */}
        {!finished && currentQuestion ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                {currentQuestion.domain} · Question {qIdx + 1}/{phaseQuestions.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold tabular-nums">
                Enjeu : {currentPointValue} pt{currentPointValue > 1 ? 's' : ''}
              </span>
            </div>

            {activePhaseMeta.id === 'face_a_face' && currentQuestion.clues && (
              <div className="rounded-xl bg-[#0F4C81]/5 dark:bg-[#38BDF8]/10 border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 p-4 space-y-2">
                {currentQuestion.clues.slice(0, clueStep + 1).map((clue, i) => (
                  <p
                    key={i}
                    className="text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {clue}
                  </p>
                ))}
                {selectedIdx === null && !buzzed && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setBuzzed(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Zap className="w-4 h-4" />
                      <span>Je buzze ({currentPointValue} pts) !</span>
                    </button>
                    {clueStep < 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setClueStep((c) => Math.min(3, c + 1));
                          setSecondsLeft(getPhaseDuration('face_a_face'));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                      >
                        Indice suivant (-1 pt)
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4">
              <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {currentQuestion.prompt}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const locked =
                    selectedIdx !== null ||
                    (activePhaseMeta.id === 'face_a_face' && !buzzed && clueStep < 3);
                  const isChosen = selectedIdx === idx;
                  const isRight = idx === currentQuestion.correctIndex;
                  let style =
                    'bg-white dark:bg-[#182235] border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]';
                  if (selectedIdx !== null) {
                    if (isRight) {
                      style =
                        'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                    } else if (isChosen) {
                      style =
                        'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={locked}
                      onClick={() => handleAnswer(idx)}
                      className={`p-3 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${style}`}
                    >
                      <span className="font-mono text-[#0F4C81] dark:text-[#38BDF8] mr-2">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-3 rounded-lg bg-white dark:bg-[#0E1624] border border-[#D9E1EC] dark:border-[#243146] text-xs space-y-1.5"
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {selectedIdx === currentQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-700 dark:text-emerald-300">
                          Bonne réponse ! (+{currentPointValue} pt{currentPointValue > 1 ? 's' : ''})
                        </span>
                      </>
                    ) : (
                      <span className="text-rose-700 dark:text-rose-300">
                        {selectedIdx === -1 ? 'Temps écoulé !' : 'Réponse incorrecte.'}
                      </span>
                    )}
                  </div>
                  <p className="text-[#334155] dark:text-[#CBD5E1]">{currentQuestion.explanation}</p>
                </div>
              )}
            </div>

            {selectedIdx !== null && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold cursor-pointer"
                >
                  {qIdx + 1 < phaseQuestions.length
                    ? 'Question suivante'
                    : phaseIdx + 1 < QPUC_PHASES_ORDER.length
                    ? `Passer à : ${QPUC_PHASES_ORDER[phaseIdx + 1].title}`
                    : 'Voir mon palmarès'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#111D30] border border-[#D9E1EC] dark:border-[#243146] p-6 text-center space-y-4">
            <Award className="w-10 h-10 mx-auto text-[#B45309] dark:text-[#F59E0B]" />
            <h3 className="text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
              Score final : {score} points
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
              {correctCount} bonne{correctCount > 1 ? 's' : ''} réponse{correctCount > 1 ? 's' : ''} sur {answeredCount} · Meilleure série : {bestStreak} · Gain : +{serverXpAwarded ?? Math.min(100, Math.max(15, score * 3))} XP (0 AC — gel pré-monétisation).
              {serverRank !== null && (
                <>
                  {' '}
                  · Rang officiel : <strong className="text-[#0F4C81] dark:text-[#38BDF8]">#{serverRank}</strong>
                  {serverWinsPrize && serverPrizeXp > 0 ? ` (zone primée +${serverPrizeXp} XP)` : ''}
                </>
              )}
            </p>
            {serverError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-700/50 text-xs text-rose-700 dark:text-rose-200">
                {serverError}
              </div>
            )}
            {serverSkillDeltas && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left pt-1">
                {(['langage', 'logique', 'economie', 'social'] as QpucSkillDomain[]).map((d) => {
                  const delta = serverSkillDeltas[d] ?? 0;
                  return (
                    <div
                      key={d}
                      className="p-2.5 rounded-lg bg-white dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[11px]"
                    >
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {COMPETITION_DOMAIN_LABELS[d]}
                      </div>
                      <div
                        className={`font-mono font-bold mt-0.5 ${
                          delta > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : delta < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta} pt niveau
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {!officialEditionId && (
                <button
                  type="button"
                  onClick={resetGame}
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold cursor-pointer"
                >
                  Rejouer un entraînement
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-white dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
