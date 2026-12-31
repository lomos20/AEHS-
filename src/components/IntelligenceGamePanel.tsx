import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { AcademicStage } from '../data/curriculumData';
import { VoiceMicButton } from './VoiceMicButton';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';
import {
  isGameSoundMuted,
  playGateError,
  playGateSuccess,
  playOrbPickup,
  playTick,
  toggleGameSoundMuted,
} from '../utils/gameSoundEngine';
import {
  DIFFICULTY_LABELS,
  GAME_MODES,
  getAvailableCategoriesForStage,
  gradeIntelligenceAnswer,
  loadIntelligenceGameProfile,
  recordIntelligenceSession,
  saveIntelligenceGameProfile,
  selectIntelligenceQuestions,
  type DifficultyLevel,
  type DifficultySelection,
  type GameBadge,
  type GameModeId,
  type GradedGameAnswer,
  type IntelligenceCategoryId,
  type IntelligenceGameProfile,
  type IntelligenceQuestion,
} from '../utils/intelligenceGameEngine';

interface IntelligenceGamePanelProps {
  currentStage: AcademicStage;
  learnerName?: string;
}

const FORMAT_LABELS: Record<IntelligenceQuestion['format'], string> = {
  qcm: 'QCM',
  vrai_faux_justifie: 'Vrai / Faux justifié',
  reponse_courte: 'Réponse courte',
  question_ouverte: 'Question ouverte',
  classement_logique: 'Classement logique',
  detection_erreur: 'Détection d’erreur',
  etude_de_cas: 'Étude de cas',
  resolution_probleme: 'Résolution de problème',
};

function shuffleItems<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.abs(Math.sin((seed + i * 19) * 12.9898)) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const IntelligenceGamePanel: React.FC<IntelligenceGamePanelProps> = ({
  currentStage,
  learnerName,
}) => {
  const [profile, setProfile] = useState<IntelligenceGameProfile>(() =>
    loadIntelligenceGameProfile(learnerName)
  );
  const availableCategories = useMemo(
    () => getAvailableCategoriesForStage(currentStage),
    [currentStage]
  );
  const selectableModes = useMemo(
    () => GAME_MODES.filter((m) => m.id !== 'hebdomadaire'),
    []
  );
  // Automatic programming: NO user selection for mode, difficulty, or category
  const autoConfig = useMemo<{
    mode: GameModeId;
    difficultySelection: DifficultySelection;
    categoryFilter: IntelligenceCategoryId | 'all';
    categoryLabel: string;
  }>(() => {
    const cycleModes: GameModeId[] = ['apprentissage', 'quotidien', 'revision', 'contre_la_montre'];
    const totalDone = profile.totalPlayed || 0;
    const autoMode = selectableModes.find((m) => m.id === cycleModes[totalDone % cycleModes.length])?.id || 'apprentissage';
    const pickedCat =
      availableCategories.length > 0
        ? availableCategories[totalDone % availableCategories.length]
        : null;
    return {
      mode: autoMode,
      difficultySelection: 'adaptatif',
      categoryFilter: pickedCat ? pickedCat.id : 'all',
      categoryLabel: pickedCat ? pickedCat.label : 'Toutes les notions',
    };
  }, [profile.totalPlayed, selectableModes, availableCategories]);

  const mode = autoConfig.mode;
  const difficultySel: DifficultySelection = 'adaptatif';
  const categoryFilter = autoConfig.categoryFilter;

  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');

  const [questions, setQuestions] = useState<IntelligenceQuestion[]>([]);
  const [attemptId, setAttemptId] = useState('');
  const [qIdx, setQIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | undefined>(undefined);
  const [selectedBool, setSelectedBool] = useState<boolean | undefined>(undefined);
  const [typedText, setTypedText] = useState('');
  const [orderedList, setOrderedList] = useState<string[]>([]);
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<GradedGameAnswer | null>(null);
  const [sessionResults, setSessionResults] = useState<
    Array<{ question: IntelligenceQuestion; graded: GradedGameAnswer }>
  >([]);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [liveStreak, setLiveStreak] = useState(0);
  const [muted, setMuted] = useState<boolean>(() => isGameSoundMuted());
  const [lastSummary, setLastSummary] = useState<{
    xpEarned: number;
    newlyUnlockedBadges: GameBadge[];
    leveledUp: boolean;
  } | null>(null);

  const currentModeMeta = selectableModes.find((m) => m.id === mode) || selectableModes[0];
  const activeQuestion = questions[qIdx];

  const resetItemInputs = (item?: IntelligenceQuestion, seed = 1) => {
    setSelectedOpt(undefined);
    setSelectedBool(undefined);
    setTypedText('');
    setFeedback(null);
    if (item?.format === 'classement_logique' && item.orderingItems) {
      setOrderedList(shuffleItems(item.orderingItems, seed));
    } else {
      setOrderedList([]);
    }
    setSecondsLeft(currentModeMeta.timedSeconds);
  };

  const startSession = () => {
    const seed = Date.now() % 10000;
    const picked = selectIntelligenceQuestions({
      stage: currentStage,
      profile,
      mode,
      difficultySelection: difficultySel,
      categoryFilter,
      count: mode === 'quotidien' ? 3 : 5,
      seedOffset: seed,
    });
    if (picked.length === 0) return;
    setQuestions(picked);
    setAttemptId(`iq_${mode}_${Date.now()}_${Math.floor(Math.random() * 1000)}`);
    setQIdx(0);
    setSessionResults([]);
    setLiveStreak(0);
    setLastSummary(null);
    resetItemInputs(picked[0], seed);
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing' || feedback || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      void handleValidateAnswer(true);
      return;
    }
    const timer = window.setInterval(
      () =>
        setSecondsLeft((s) => {
          if (s === null) return null;
          const next = s - 1;
          if (next <= 5 && next > 0) playTick(true);
          return next;
        }),
      1000
    );
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, feedback, secondsLeft, qIdx]);

  const moveOrderItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedList.length) return;
    const next = [...orderedList];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrderedList(next);
  };

  const handleValidateAnswer = async (timedOut = false) => {
    if (!activeQuestion || feedback || grading) return;
    setGrading(true);

    // 1) Correction déterministe / grille locale en priorité
    let graded = timedOut
      ? {
          outcome: 'incorrect' as const,
          scoreCredit: 0 as const,
          evalMode: 'deterministic' as const,
          expectedLabel:
            activeQuestion.options?.[activeQuestion.correctIndex ?? 0] ||
            activeQuestion.expectedText ||
            (typeof activeQuestion.expectedBoolean === 'boolean'
              ? activeQuestion.expectedBoolean
                ? 'Vrai'
                : 'Faux'
              : 'Réponse attendue'),
          feedback: `Temps écoulé. ${activeQuestion.explanation}`,
          errorReason: 'Le chronomètre s’est terminé avant la validation.',
          tip: 'Essaie le mode Apprentissage (sans chrono) pour prendre le temps de raisonner.',
        }
      : gradeIntelligenceAnswer({
          question: activeQuestion,
          selectedOptionIndex: selectedOpt,
          selectedBoolean: selectedBool,
          typedText,
          orderedItems: orderedList,
          stageCategory: currentStage.category,
        });

    // 2) Pour les questions ouvertes suffisamment rédigées, affine via l'IA existante si disponible
    if (
      !timedOut &&
      (activeQuestion.format === 'question_ouverte' ||
        activeQuestion.format === 'resolution_probleme') &&
      typedText.trim().length >= 25
    ) {
      try {
        const res = await fetch('/api/ai-correct', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            learnerName: learnerName || 'Apprenant',
            learnerAge: currentStage.order <= 3 ? 5 : currentStage.order <= 6 ? 10 : currentStage.order <= 10 ? 15 : 22,
            stageCategory: currentStage.category,
            stageTitle: currentStage.title,
            stageOrder: currentStage.order,
            difficultyTier: DIFFICULTY_LABELS[activeQuestion.difficulty],
            prompt: activeQuestion.prompt,
            expectedAnswer: activeQuestion.explanation,
            learnerInput: typedText.trim(),
            courseName: 'Jeu d’intelligence AEHS',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.success && data?.feedback) {
            const pct = Number(data.scorePct ?? 0);
            graded = {
              outcome: pct >= 75 ? 'exact' : pct >= 40 ? 'partiel' : 'incorrect',
              scoreCredit: pct >= 75 ? 1 : pct >= 40 ? 0.5 : 0,
              evalMode: 'ai',
              expectedLabel: 'Évaluation argumentée (grille)',
              feedback: String(data.feedback),
              errorReason: pct >= 75 ? '' : activeQuestion.commonMistakeReason,
              tip: activeQuestion.improvementTip,
            };
          }
        }
      } catch {
        // Secours silencieux : on conserve la correction locale déjà calculée
      }
    }

    setFeedback(graded);
    if (graded.outcome === 'exact') {
      const nextStreak = liveStreak + 1;
      setLiveStreak(nextStreak);
      if (nextStreak >= 3) playGateSuccess();
      else playOrbPickup(Math.min(8, nextStreak));
    } else {
      setLiveStreak(0);
      playGateError();
    }
    setSessionResults((prev) => [...prev, { question: activeQuestion, graded }]);
    setGrading(false);
  };

  const handleNextOrFinish = () => {
    if (qIdx + 1 < questions.length) {
      const nextIdx = qIdx + 1;
      setQIdx(nextIdx);
      resetItemInputs(questions[nextIdx], nextIdx + Date.now() % 100);
      return;
    }

    const playedDiff: DifficultyLevel =
      difficultySel === 'adaptatif' ? profile.currentLevel : difficultySel;
    const outcome = recordIntelligenceSession({
      profile,
      attemptId,
      mode,
      playedDifficulty: playedDiff,
      results: sessionResults,
    });
    saveIntelligenceGameProfile(outcome.updatedProfile, learnerName);
    setProfile(outcome.updatedProfile);
    setLastSummary({
      xpEarned: outcome.xpEarned,
      newlyUnlockedBadges: outcome.newlyUnlockedBadges,
      leveledUp: outcome.leveledUp,
    });
    setPhase('summary');
  };

  const globalAccuracy =
    profile.totalAnswered > 0
      ? Math.round(((profile.totalCorrect + profile.totalPartial * 0.5) / profile.totalAnswered) * 100)
      : 0;

  if (phase === 'setup') {
    return (
      <div className="space-y-4">
        {/* Compact Learner Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Niveau actuel</div>
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {profile.currentLevel} · {DIFFICULTY_LABELS[profile.currentLevel]}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">XP pédagogiques</div>
            <div className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] mt-0.5 tabular-nums">
              {profile.xp} XP
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Exactitude</div>
            <div className="font-mono font-bold text-[#047857] dark:text-emerald-400 mt-0.5 tabular-nums">
              {globalAccuracy}%
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Meilleure série</div>
            <div className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 tabular-nums">
              {profile.bestStreak} · {profile.badges.length} badge{profile.badges.length > 1 ? 's' : ''}
            </div>
          </div>
        </div>

        {/* Read-only automatic calibration (no manual selection allowed) */}
        <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-2.5 text-xs">
          <div className="font-display font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Épreuve programmée automatiquement par votre profil adaptatif
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="p-2.5 rounded-lg bg-white/90 dark:bg-[#111927] border border-[#BFD9F2] dark:border-[#264366]">
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Mode assigné</div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                {currentModeMeta.label}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/90 dark:bg-[#111927] border border-[#BFD9F2] dark:border-[#264366]">
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Difficulté mesurée</div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                Adaptative · {DIFFICULTY_LABELS[profile.currentLevel]}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white/90 dark:bg-[#111927] border border-[#BFD9F2] dark:border-[#264366]">
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Domaine ciblé</div>
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 truncate">
                {autoConfig.categoryLabel}
              </div>
            </div>
          </div>
        </div>

        <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
          Le mode, la difficulté et la catégorie sont automatiquement réévalués à chaque cycle sans sélection manuelle.
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={startSession}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>Démarrer la séance ({mode === 'quotidien' ? '3' : '5'} questions)</span>
          </button>
        </div>

        {profile.badges.length > 0 && (
          <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2">
            <div className="text-[11px] font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#B45309] dark:text-amber-400" />
              <span>Badges obtenus ({profile.badges.length})</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.badges.map((b) => (
                <span
                  key={b.id}
                  title={b.description}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200"
                >
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'summary') {
    const scoreTotal = sessionResults.reduce((s, r) => s + r.graded.scoreCredit, 0);
    const pct = sessionResults.length > 0 ? Math.round((scoreTotal / sessionResults.length) * 100) : 0;
    return (
      <div className="space-y-4 text-xs">
        <div className="p-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <Target className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
              <span>Séance terminée : {pct}% de maîtrise</span>
            </div>
            <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
              +{lastSummary?.xpEarned || 0} XP pédagogiques
            </span>
          </div>
          {lastSummary?.leveledUp && (
            <div className="text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>Bravo ! Progression vers le niveau {DIFFICULTY_LABELS[profile.currentLevel]}.</span>
            </div>
          )}
          {lastSummary && lastSummary.newlyUnlockedBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {lastSummary.newlyUnlockedBadges.map((b) => (
                <span
                  key={b.id}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-amber-300 text-amber-800 dark:text-amber-300 font-semibold"
                >
                  Nouveau badge : {b.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-4 py-2.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] font-semibold cursor-pointer"
          >
            Changer de mode
          </button>
          <button
            type="button"
            onClick={startSession}
            className="px-4 py-2.5 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouvelle série variée</span>
          </button>
        </div>
      </div>
    );
  }

  if (!activeQuestion) return null;

  const canValidate =
    activeQuestion.format === 'qcm' || activeQuestion.format === 'etude_de_cas'
      ? selectedOpt !== undefined
      : activeQuestion.format === 'vrai_faux_justifie' || activeQuestion.format === 'detection_erreur'
      ? selectedBool !== undefined
      : activeQuestion.format === 'classement_logique'
      ? orderedList.length > 0
      : typedText.trim().length >= 1;

  return (
    <div className="space-y-4 text-xs">
      <div className="space-y-2 pb-2 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              Question {qIdx + 1} / {questions.length}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8] font-semibold">
              {FORMAT_LABELS[activeQuestion.format]} · {DIFFICULTY_LABELS[activeQuestion.difficulty]}
            </span>
            {liveStreak >= 1 && (
              <span className="px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-[#B45309] dark:text-[#F59E0B] font-mono font-bold inline-flex items-center gap-1 tabular-nums">
                <Flame className="w-3 h-3" /> ×{Math.min(8, liveStreak)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuted(toggleGameSoundMuted())}
              aria-label={muted ? 'Activer le son' : 'Couper le son'}
              className="p-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            {secondsLeft !== null && !feedback && (
              <span
                className={`px-2.5 py-1 rounded-lg font-mono font-bold flex items-center gap-1 tabular-nums transition-colors duration-150 ${
                  secondsLeft <= 5
                    ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    : secondsLeft <= 8
                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                    : 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {secondsLeft}s
              </span>
            )}
          </div>
        </div>
        {secondsLeft !== null && currentModeMeta.timedSeconds && !feedback && (
          <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#182235] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                secondsLeft <= 5
                  ? 'bg-rose-500'
                  : secondsLeft <= 10
                  ? 'bg-[#F59E0B]'
                  : 'bg-[#0284C7] dark:bg-[#38BDF8]'
              }`}
              style={{
                width: `${Math.max(0, Math.min(100, Math.round((secondsLeft / Math.max(1, currentModeMeta.timedSeconds)) * 100)))}%`,
              }}
            />
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
        {activeQuestion.prompt}
      </div>

      {(activeQuestion.format === 'qcm' || activeQuestion.format === 'etude_de_cas') &&
        activeQuestion.options &&
        activeQuestion.options.length > 0 && (
          <QuizInteractive3DStage
            questionKey={`intel_${attemptId}_${qIdx}`}
            options={activeQuestion.options}
            selectedIndex={selectedOpt ?? null}
            domainLabel={FORMAT_LABELS[activeQuestion.format]}
            disabled={Boolean(feedback)}
            onSelectOption={(idx) => {
              if (!feedback) setSelectedOpt(idx);
            }}
          />
        )}

      {(activeQuestion.format === 'vrai_faux_justifie' ||
        activeQuestion.format === 'detection_erreur') && (
        <QuizInteractive3DStage
          questionKey={`intel_tf_${attemptId}_${qIdx}`}
          options={['Vrai / Exact', 'Faux / Erreur']}
          selectedIndex={selectedBool === undefined ? null : selectedBool ? 0 : 1}
          domainLabel={FORMAT_LABELS[activeQuestion.format]}
          disabled={Boolean(feedback)}
          onSelectOption={(idx) => {
            if (!feedback) setSelectedBool(idx === 0);
          }}
        />
      )}

      {/* Format inputs */}
      {(activeQuestion.format === 'qcm' || activeQuestion.format === 'etude_de_cas') &&
        activeQuestion.options && (
          <div className="space-y-2">
            {activeQuestion.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => setSelectedOpt(idx)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 active:scale-[0.99] cursor-pointer ${
                  selectedOpt === idx
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] font-semibold text-[#0F172A] dark:text-[#F1F5F9]'
                    : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

      {(activeQuestion.format === 'vrai_faux_justifie' ||
        activeQuestion.format === 'detection_erreur') && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { val: true, label: 'Vrai / Exact' },
              { val: false, label: 'Faux / Erreur' },
            ].map((choice) => (
              <button
                key={String(choice.val)}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => setSelectedBool(choice.val)}
                className={`min-h-[44px] rounded-xl border font-bold cursor-pointer transition-colors ${
                  selectedBool === choice.val
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                    : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                {choice.label}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {activeQuestion.justificationHint || 'Justifie brièvement ton choix (écrit ou dictée) :'}
              </span>
              {!feedback && (
                <VoiceMicButton
                  compact
                  onTranscript={(txt) =>
                    setTypedText((prev) => (prev ? `${prev} ${txt}` : txt))
                  }
                />
              )}
            </div>
            <textarea
              rows={2}
              disabled={Boolean(feedback)}
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder="Explique pourquoi en une phrase..."
              className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>
        </div>
      )}

      {activeQuestion.format === 'classement_logique' && (
        <div className="space-y-2">
          {orderedList.map((item, idx) => (
            <div
              key={item}
              className="p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] flex items-center justify-between gap-2"
            >
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {idx + 1}. {item}
              </span>
              {!feedback && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveOrderItem(idx, -1)}
                    className="px-2.5 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] disabled:opacity-40 cursor-pointer"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedList.length - 1}
                    onClick={() => moveOrderItem(idx, 1)}
                    className="px-2.5 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] disabled:opacity-40 cursor-pointer"
                  >
                    ↓
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {(activeQuestion.format === 'reponse_courte' ||
        activeQuestion.format === 'question_ouverte' ||
        activeQuestion.format === 'resolution_probleme') && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Réponds par écrit ou utilise le micro :
            </span>
            {!feedback && (
              <VoiceMicButton
                compact
                onTranscript={(txt) =>
                  setTypedText((prev) => (prev ? `${prev} ${txt}` : txt))
                }
              />
            )}
          </div>
          <textarea
            rows={activeQuestion.format === 'reponse_courte' ? 1 : 3}
            disabled={Boolean(feedback)}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder={
              activeQuestion.format === 'reponse_courte'
                ? 'Votre réponse...'
                : 'Présentez clairement votre raisonnement...'
            }
            className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
          />
        </div>
      )}

      {/* Instant pedagogical correction */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border space-y-1.5 ${
            feedback.outcome === 'exact'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800'
              : feedback.outcome === 'partiel'
              ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800'
              : 'bg-red-50 dark:bg-red-950/35 border-red-200 dark:border-red-800'
          }`}
        >
          <div className="font-bold flex items-center gap-1.5 text-[#0F172A] dark:text-[#F1F5F9]">
            {feedback.outcome === 'exact' ? (
              <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
            ) : feedback.outcome === 'partiel' ? (
              <HelpCircle className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600" />
            )}
            <span>
              {feedback.outcome === 'exact'
                ? 'Exact'
                : feedback.outcome === 'partiel'
                ? 'Partiellement exact'
                : 'À revoir'}
              {' · '}Attendu : {feedback.expectedLabel}
            </span>
          </div>
          <p className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{feedback.feedback}</p>
          {feedback.errorReason && (
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              <strong>Pourquoi l’erreur arrive :</strong> {feedback.errorReason}
            </p>
          )}
          <p className="text-[11px] text-[#0F4C81] dark:text-[#38BDF8]">
            <strong>Conseil :</strong> {feedback.tip}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => setPhase('setup')}
          className="px-3.5 py-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] font-semibold cursor-pointer"
        >
          Quitter la série
        </button>
        {!feedback ? (
          <button
            type="button"
            disabled={!canValidate || grading}
            onClick={() => void handleValidateAnswer(false)}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] font-bold cursor-pointer transition-colors"
          >
            {grading ? 'Correction…' : 'Valider ma réponse'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNextOrFinish}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#047857] hover:bg-[#065F46] text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>{qIdx + 1 < questions.length ? 'Suivante' : 'Voir le bilan'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
