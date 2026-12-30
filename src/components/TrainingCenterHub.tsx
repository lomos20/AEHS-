import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GraduationCap,
  Layers,
  Lock,
  Monitor,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { getEffectiveStageOrder, getStageLabelByOrder } from '../config/navigationConfig';
import {
  FormationPillar,
  getTotalMergedTopicsCount,
  getTotalTiersCount,
  MASTER_TRAINING_PILLARS,
  searchTrainingPillarsByTopic,
  SIMULATOR_LABELS,
  SimulatorToolId,
} from '../data/masterTrainingCatalog';
import {
  formatDurationShort,
  FormationProgressState,
  getGlobalFormationStats,
  getPillarCompletionStats,
  getTierAccessStatus,
  loadFormationProgress,
  pullFormationProgressFromServer,
  pushFormationProgressToServer,
  saveFormationProgress,
} from '../utils/formationProgression';
import { buildBalancedOptions } from '../utils/mcqFairness';
import { auth } from '../firebase';
import { VirtualWorkstation } from './simulators/VirtualWorkstation';

interface TrainingCenterHubProps {
  life: VirtualLifeState;
  founderUnlimited?: boolean;
}

export const TrainingCenterHub: React.FC<TrainingCenterHubProps> = ({
  life,
  founderUnlimited = false,
}) => {
  const effectiveStageOrder = useMemo(() => getEffectiveStageOrder(life), [life]);
  const activeUid = auth.currentUser?.uid || 'guest';

  const [progress, setProgress] = useState<FormationProgressState>(() =>
    loadFormationProgress(activeUid)
  );
  const progressRef = useRef<FormationProgressState>(progress);
  progressRef.current = progress;

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    void pullFormationProgressFromServer(
      async () => (auth.currentUser ? auth.currentUser.getIdToken() : null),
      uid
    ).then((merged) => {
      if (merged) {
        setProgress(merged);
        progressRef.current = merged;
      }
    });
  }, [activeUid]);

  const [viewMode, setViewMode] = useState<'parcours' | 'machine'>('parcours');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPillarId, setSelectedPillarId] = useState<string>(MASTER_TRAINING_PILLARS[0].id);
  const [selectedTierIndex, setSelectedTierIndex] = useState<number>(0);
  const [activeTool, setActiveTool] = useState<SimulatorToolId>('word');
  const [showAllTopics, setShowAllTopics] = useState(false);

  // Quiz state for the currently active tier
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);

  // Clock tick for active study time & progressive cooldowns
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [studySecondsTick, setStudySecondsTick] = useState<number>(0);

  const searchHits = useMemo(
    () => searchTrainingPillarsByTopic(searchQuery),
    [searchQuery]
  );

  const selectedPillar: FormationPillar = useMemo(
    () =>
      MASTER_TRAINING_PILLARS.find((p) => p.id === selectedPillarId) ||
      MASTER_TRAINING_PILLARS[0],
    [selectedPillarId]
  );

  const safeTierIndex = Math.min(selectedTierIndex, Math.max(0, selectedPillar.tiers.length - 1));
  const activeTier = selectedPillar.tiers[safeTierIndex];

  const activeTierStatus = useMemo(
    () =>
      getTierAccessStatus(
        selectedPillar,
        safeTierIndex,
        effectiveStageOrder,
        progress,
        nowMs,
        founderUnlimited
      ),
    [selectedPillar, safeTierIndex, effectiveStageOrder, progress, nowMs, founderUnlimited]
  );

  const totalTopicsCount = useMemo(() => getTotalMergedTopicsCount(), []);
  const totalTiersCount = useMemo(() => getTotalTiersCount(), []);
  const globalStats = useMemo(() => getGlobalFormationStats(progress), [progress]);

  // Reset quiz feedback when switching tier/pillar
  useEffect(() => {
    setQuizAnswer(null);
    setQuizFeedback(null);
  }, [activeTier.id]);

  // Real 1-second active timer (local state only, persisted to localStorage every 5s and on unmount)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
      if (
        viewMode === 'parcours' &&
        activeTierStatus.allowed &&
        !activeTierStatus.isCompleted
      ) {
        setProgress((prev) => {
          const currentSec = prev.studySecondsByTier[activeTier.id] || 0;
          const next: FormationProgressState = {
            ...prev,
            studySecondsByTier: {
              ...prev.studySecondsByTier,
              [activeTier.id]: currentSec + 1,
            },
          };
          progressRef.current = next;
          return next;
        });
        setStudySecondsTick((t) => t + 1);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [viewMode, activeTier.id, activeTierStatus.allowed, activeTierStatus.isCompleted]);

  // Periodic UID-scoped localStorage save every 5 active seconds
  useEffect(() => {
    if (studySecondsTick > 0 && studySecondsTick % 5 === 0) {
      saveFormationProgress(progressRef.current, activeUid);
    }
  }, [studySecondsTick, activeUid]);

  // Persist on unmount
  useEffect(() => {
    return () => {
      saveFormationProgress(progressRef.current, activeUid);
    };
  }, [activeUid]);

  const handleSelectPillar = (pillar: FormationPillar) => {
    setSelectedPillarId(pillar.id);
    setShowAllTopics(false);
    // Open the first uncompleted tier (or the last tier if all complete)
    const firstIncompleteIdx = pillar.tiers.findIndex(
      (t) => !progress.completedTierIds.includes(t.id)
    );
    setSelectedTierIndex(firstIncompleteIdx >= 0 ? firstIncompleteIdx : pillar.tiers.length - 1);
  };

  const handleLaunchSimulator = (toolId: SimulatorToolId) => {
    setActiveTool(toolId);
    setViewMode('machine');
  };

  const handleSaveDeliverableNote = (tierId: string, note: string) => {
    setProgress((prev) => {
      const next: FormationProgressState = {
        ...prev,
        deliverableNotes: {
          ...prev.deliverableNotes,
          [tierId]: note,
        },
      };
      progressRef.current = next;
      saveFormationProgress(next, activeUid);
      return next;
    });
  };

  const handleSubmitQuiz = () => {
    if (quizAnswer === null) return;
    if (!activeTierStatus.allowed) {
      setQuizFeedback({ passed: false, message: activeTierStatus.message });
      return;
    }
    if (!activeTierStatus.isCompleted && activeTierStatus.remainingStudySeconds > 0 && !founderUnlimited) {
      setQuizFeedback({
        passed: false,
        message: `Temps de pratique minimal non atteint. Poursuivez encore ${formatDurationShort(activeTierStatus.remainingStudySeconds, 'sec')} avant de valider ce niveau.`,
      });
      return;
    }

    const isCorrect = quizAnswer === activeTier.quiz.correctIndex;
    if (!isCorrect) {
      setQuizFeedback({
        passed: false,
        message: `Réponse inexacte. ${activeTier.quiz.explanation} Relisez le cours puis réessayez.`,
      });
      return;
    }

    // Mark tier completed and start progressive cooldown for the next tier
    const now = Date.now();
    setProgress((prev) => {
      const alreadyDone = prev.completedTierIds.includes(activeTier.id);
      const next: FormationProgressState = {
        ...prev,
        completedTierIds: alreadyDone
          ? prev.completedTierIds
          : [...prev.completedTierIds, activeTier.id],
        tierCompletedAt: alreadyDone
          ? prev.tierCompletedAt
          : { ...prev.tierCompletedAt, [activeTier.id]: now },
      };
      progressRef.current = next;
      saveFormationProgress(next, activeUid);
      if (auth.currentUser) {
        void pushFormationProgressToServer(
          next,
          async () => (auth.currentUser ? auth.currentUser.getIdToken() : null),
          activeUid
        );
      }
      return next;
    });

    const nextTier = selectedPillar.tiers[safeTierIndex + 1];
    const cooldownText =
      nextTier && nextTier.unlockCooldownMinutes > 0 && !founderUnlimited
        ? ` Le niveau suivant (${nextTier.levelCode}) s’ouvre après un court délai de consolidation de ${nextTier.unlockCooldownMinutes} min (sans attente de calendrier annuel).`
        : nextTier
          ? ` Le niveau suivant (${nextTier.levelCode}) est maintenant prêt.`
          : ' Pôle A→Z intégralement validé !';

    setQuizFeedback({
      passed: true,
      message: `Bravo ! ${activeTier.quiz.explanation}${cooldownText}`,
    });
  };

  const handleResetProgress = () => {
    const fresh: FormationProgressState = {
      completedTierIds: [],
      tierCompletedAt: {},
      studySecondsByTier: {},
      deliverableNotes: {},
      lastUpdatedAt: Date.now(),
    };
    setProgress(fresh);
    progressRef.current = fresh;
    saveFormationProgress(fresh, activeUid);
    setSelectedTierIndex(0);
    setQuizAnswer(null);
    setQuizFeedback(null);
  };

  const activeTierDeliverable = progress.deliverableNotes[activeTier.id] || '';
  const activeTierStudySec = progress.studySecondsByTier[activeTier.id] || 0;
  const studyPct =
    activeTier.minStudySeconds > 0
      ? Math.min(100, Math.round((activeTierStudySec / activeTier.minStudySeconds) * 100))
      : 100;

  return (
    <div className="space-y-5">
      {/* Editorial Header */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
              AEHS · Centre de Formation Pratique Intégrée
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
              Parcours A→Z Fusionnés & Machine Virtuelle Complète
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Tous les domaines demandés sont regroupés intelligemment en{' '}
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">12 pôles progressifs</strong>{' '}
              (<span className="tabular-nums">{totalTopicsCount}</span> sujets fusionnés,{' '}
              <span className="tabular-nums">{totalTiersCount}</span> paliers A→Z), avec déblocage
              étape par étape lié à votre classe (actuellement{' '}
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                Palier {effectiveStageOrder}
              </strong>
              ) et 10 simulateurs réels intégrés.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('parcours')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                viewMode === 'parcours'
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Parcours A→Z (12 Pôles)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('machine')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                viewMode === 'machine'
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>Machine Virtuelle (10 Outils)</span>
            </button>
          </div>
        </div>

        {/* Hairline Summary Strip */}
        <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums">
            <span>
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                {globalStats.completedTiers} / {globalStats.totalTiers}
              </strong>{' '}
              niveaux validés
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                {globalStats.completedPillars} / {globalStats.totalPillars}
              </strong>{' '}
              pôles achevés
            </span>
            <span>·</span>
            <span>
              Classe active :{' '}
              <strong className="text-[#0F4C81] dark:text-[#38BDF8]">
                {getStageLabelByOrder(effectiveStageOrder)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3 min-w-[200px]">
            <div className="flex-1 h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
              <div
                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] transition-all"
                style={{ width: `${globalStats.pct}%` }}
              />
            </div>
            <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {globalStats.pct}%
            </span>
            {globalStats.completedTiers > 0 && (
              <button
                type="button"
                onClick={handleResetProgress}
                title="Réinitialiser la progression locale du centre"
                className="p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-red-600 dark:hover:text-red-400 hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {viewMode === 'machine' ? (
        <VirtualWorkstation activeTool={activeTool} onChangeTool={setActiveTool} />
      ) : (
        <div className="space-y-5">
          {/* Universal Topic Search */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 shadow-xs space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher n’importe quel sujet (ex: Word, Sage, DeepSeek, Termux, Trust Wallet, Transformateur, Bible, DGRAD, Kamoa, SOLAS, Entretien...)"
                className="w-full min-h-[42px] pl-10 pr-4 py-2 text-xs sm:text-sm rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
              />
            </div>
            {searchQuery.trim() && (
              <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {searchHits.length > 0
                  ? `${searchHits.length} pôle${searchHits.length > 1 ? 's' : ''} trouvé${searchHits.length > 1 ? 's' : ''} pour « ${searchQuery.trim()} » — cliquez sur un pôle ci-dessous pour ouvrir le parcours exact.`
                  : `Aucun pôle trouvé pour « ${searchQuery.trim()} ». Essayez un mot plus court.`}
              </div>
            )}
          </div>

          {/* 12 Fused Poles Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {searchHits.map(({ pillar, matchedTopics }) => {
              const stats = getPillarCompletionStats(pillar, progress);
              const isSelected = selectedPillar.id === pillar.id;
              const isStageLocked =
                !founderUnlimited && effectiveStageOrder < pillar.requiredStageOrder;

              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => handleSelectPillar(pillar)}
                  className={`text-left rounded-xl border p-4 transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] ring-1 ring-[#0F4C81] dark:ring-[#38BDF8]'
                      : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:bg-[#F8FAFC] dark:hover:bg-[#162033]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        {pillar.code} · {pillar.shortTitle}
                      </span>
                      {isStageLocked ? (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                          <Lock className="w-3 h-3" />
                          P{pillar.requiredStageOrder}
                        </span>
                      ) : stats.completed === stats.total ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <span className="text-[#475569] dark:text-[#94A3B8]">
                          {stats.completed}/{stats.total}
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug line-clamp-2">
                      {pillar.title}
                    </div>

                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-snug">
                      {pillar.domainFamily} · {pillar.mergedTopics.length} sujets
                    </div>

                    {matchedTopics.length > 0 && (
                      <div className="pt-1 text-[11px] text-[#0F4C81] dark:text-[#38BDF8] leading-snug">
                        Inclut : {matchedTopics.slice(0, 3).join(', ')}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-[#D9E1EC]/80 dark:border-[#243146]">
                    <div className="h-1.5 rounded-full bg-[#EFF3F8] dark:bg-[#0B111B] overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          stats.pct === 100
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                        }`}
                        style={{ width: `${stats.pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                      <span>Req. Palier {pillar.requiredStageOrder}</span>
                      <span>Aide Palier {pillar.helpsUnlockStageOrder}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Active Pillar Deep View */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] overflow-hidden shadow-xs">
            {/* Pillar Overview Header */}
            <div className="p-5 sm:p-6 border-b border-[#D9E1EC] dark:border-[#243146] space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 max-w-3xl">
                  <div className="text-xs font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                    {selectedPillar.code} · {selectedPillar.domainFamily} ·{' '}
                    {selectedPillar.mergedTopics.length} disciplines fusionnées
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {selectedPillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {selectedPillar.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLaunchSimulator(selectedPillar.primarySimulator)}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wrench className="w-4 h-4" />
                  <span>Ouvrir {SIMULATOR_LABELS[selectedPillar.primarySimulator].shortLabel}</span>
                </button>
              </div>

              {/* Bidirectional Class <-> Formation Bridge + Why Merged */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#D9E1EC] dark:border-[#243146] text-xs">
                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>Pourquoi cette fusion ?</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {selectedPillar.whyMerged}
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>Pont Classe ↔ Formation</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    Accès dès le <strong>Palier {selectedPillar.requiredStageOrder}</strong> (
                    {getStageLabelByOrder(selectedPillar.requiredStageOrder)}). Renforce le passage
                    vers le <strong>Palier {selectedPillar.helpsUnlockStageOrder}</strong>. Ses
                    questions actives s’intègrent au quiz hebdomadaire de classe.
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                    <span>Métiers & Référentiels</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                    {selectedPillar.targetRoles.join(', ')}.
                    <br />
                    <span className="text-[#0F4C81] dark:text-[#38BDF8]">
                      Normes : {selectedPillar.standardsCovered.join(' · ')}
                    </span>
                  </p>
                </div>
              </div>

              {/* Collapsible Full Merged Topics & Bonus Proposals */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllTopics((v) => !v)}
                  className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {showAllTopics ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {showAllTopics ? 'Masquer' : 'Voir'} les {selectedPillar.mergedTopics.length}{' '}
                    sujets fusionnés et {selectedPillar.bonusProposals.length} propositions bonus
                  </span>
                </button>

                {showAllTopics && (
                  <div className="mt-3 p-4 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-3 text-xs">
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                        Disciplines regroupées dans {selectedPillar.code} :
                      </div>
                      <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {selectedPillar.mergedTopics.join(' · ')}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Propositions complémentaires ajoutées :</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-[#475569] dark:text-[#94A3B8]">
                        {selectedPillar.bonusProposals.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Progressive A→Z Tier Rail */}
            <div className="px-4 sm:px-6 py-3 bg-[#F8FAFC] dark:bg-[#0B111B] border-b border-[#D9E1EC] dark:border-[#243146] flex items-center gap-2 overflow-x-auto no-scrollbar">
              {selectedPillar.tiers.map((tier, idx) => {
                const st = getTierAccessStatus(
                  selectedPillar,
                  idx,
                  effectiveStageOrder,
                  progress,
                  nowMs,
                  founderUnlimited
                );
                const selected = idx === safeTierIndex;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTierIndex(idx)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                      selected
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                        : st.isCompleted
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                          : st.allowed
                            ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                            : 'bg-slate-100 dark:bg-[#141C2B] border-[#D9E1EC] dark:border-[#243146] text-[#64748B] dark:text-[#64748B]'
                    }`}
                  >
                    {st.isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : st.allowed ? (
                      <Play className="w-3.5 h-3.5 shrink-0" />
                    ) : st.status === 'locked_cooldown' ? (
                      <Clock className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="font-mono">{tier.levelCode}</span>
                    <span>{tier.levelLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Tier Content */}
            <div className="p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                    Niveau {activeTier.levelCode} ({activeTier.levelLabel}) · Durée estimée{' '}
                    {activeTier.durationLabel} · Prérequis Palier {activeTier.minStageOrder}
                    {activeTier.unlockCooldownMinutes > 0
                      ? ` · Temporisation ${activeTier.unlockCooldownMinutes} min`
                      : ''}
                  </div>
                  <h4 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {activeTier.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
                    {activeTier.summary}
                  </p>
                </div>
              </div>

              {!activeTierStatus.allowed ? (
                /* Locked Explanation Panel */
                <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-300 dark:border-amber-800 p-6 space-y-3">
                  <div className="flex items-start gap-3">
                    {activeTierStatus.status === 'locked_cooldown' ? (
                      <Clock className="w-6 h-6 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-6 h-6 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1.5">
                      <h5 className="text-sm font-bold text-amber-950 dark:text-amber-100">
                        {activeTierStatus.status === 'locked_stage'
                          ? `Verrouillé — Classe requise : Palier ${activeTierStatus.requiredStageOrder}`
                          : activeTierStatus.status === 'locked_cooldown'
                            ? 'Déblocage progressif temporisé en cours'
                            : 'Verrouillé — Étape précédente non validée'}
                      </h5>
                      <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
                        {activeTierStatus.message}
                      </p>
                      {activeTierStatus.status === 'locked_cooldown' && (
                        <div className="text-lg font-mono font-bold text-amber-950 dark:text-amber-100 tabular-nums pt-1">
                          Ouverture dans :{' '}
                          {formatDurationShort(activeTierStatus.remainingCooldownMs, 'ms')}
                        </div>
                      )}
                      {activeTierStatus.blockingTier &&
                        activeTierStatus.status === 'locked_sequence' && (
                          <button
                            type="button"
                            onClick={() => setSelectedTierIndex(Math.max(0, safeTierIndex - 1))}
                            className="mt-2 min-h-[38px] px-4 py-2 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <span>
                              Aller au niveau {activeTierStatus.blockingTier.levelCode}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Unlocked Study + Practice + Timed Validation */
                <div className="space-y-6">
                  {/* Active Study Progress Strip */}
                  <div className="rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>
                          {activeTierStatus.isCompleted
                            ? 'Niveau validé — temps d’étude libre'
                            : activeTierStatus.remainingStudySeconds === 0
                              ? 'Temps minimal atteint — quiz de validation prêt'
                              : `Temps actif requis avant validation : ${formatDurationShort(activeTierStatus.remainingStudySeconds, 'sec')} restantes`}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                        Étudié : {formatDurationShort(activeTierStudySec, 'sec')} /{' '}
                        {formatDurationShort(activeTier.minStudySeconds, 'sec')} requis (sauvegarde locale automatique)
                      </p>
                    </div>
                    <div className="w-full sm:w-44 h-2 rounded-full bg-white dark:bg-[#0B111B] overflow-hidden shrink-0">
                      <div
                        className={`h-full transition-all ${
                          activeTierStatus.isCompleted || activeTierStatus.remainingStudySeconds === 0
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                        }`}
                        style={{ width: `${activeTierStatus.isCompleted ? 100 : studyPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Deep Dive Sections */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {activeTier.deepDiveSections.map((sec, idx) => (
                      <article
                        key={idx}
                        className="rounded-xl bg-[#F8FAFC] dark:bg-[#162033] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-2.5"
                      >
                        <h5 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {idx + 1}. {sec.heading}
                        </h5>
                        <p className="text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                          {sec.content}
                        </p>
                        <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] text-xs text-[#0F4C81] dark:text-[#38BDF8]">
                          <strong>Conseil terrain :</strong> {sec.keyTip}
                        </div>
                      </article>
                    ))}
                  </div>

                  {/* Practice Mission in Real Virtual Machine */}
                  <div className="rounded-xl bg-white dark:bg-[#0F172A] border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] uppercase">
                          Atelier Pratique · Vie Réelle
                        </div>
                        <h5 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {activeTier.practiceMission.title}
                        </h5>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLaunchSimulator(activeTier.simulatorTool)}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Monitor className="w-4 h-4" />
                        <span>
                          Ouvrir dans la Machine Virtuelle (
                          {SIMULATOR_LABELS[activeTier.simulatorTool].shortLabel})
                        </span>
                      </button>
                    </div>

                    <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
                      {activeTier.practiceMission.instructions.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>

                    <div className="space-y-1.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                      <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Livrable attendu : {activeTier.practiceMission.deliverable}
                      </label>
                      <textarea
                        rows={2}
                        value={activeTierDeliverable}
                        onChange={(e) => handleSaveDeliverableNote(activeTier.id, e.target.value)}
                        placeholder="Notez ici votre résultat, vos formules ou votre synthèse de pratique (sauvegardé localement)..."
                        className="w-full p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
                      />
                    </div>
                  </div>

                  {/* Validation Quiz */}
                  <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#162033] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] uppercase">
                          Validation du niveau {activeTier.levelCode}
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-1">
                          {activeTier.quiz.question}
                        </p>
                      </div>
                      {activeTierStatus.isCompleted && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                          Validé
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {buildBalancedOptions(activeTier.quiz.options, activeTier.id).map((optItem, displayIdx) => {
                        const chosen = quizAnswer === optItem.originalIndex;
                        return (
                          <button
                            key={optItem.originalIndex}
                            type="button"
                            onClick={() => setQuizAnswer(optItem.originalIndex)}
                            className={`text-left p-3 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer ${
                              chosen
                                ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] font-semibold'
                                : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#334155] dark:text-[#CBD5E1] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
                            }`}
                          >
                            <span className="font-mono text-[11px] font-bold mr-2 opacity-70">
                              {String.fromCharCode(65 + displayIdx)}.
                            </span>
                            {optItem.label}
                          </button>
                        );
                      })}
                    </div>

                    {quizFeedback && (
                      <div
                        className={`p-3.5 rounded-lg border text-xs sm:text-sm leading-relaxed ${
                          quizFeedback.passed
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        {quizFeedback.message}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Cette question s’intègre aussi dans les réévaluations hebdomadaires de votre classe pour consolider votre mémoire.
                      </span>
                      <button
                        type="button"
                        disabled={
                          quizAnswer === null ||
                          (!activeTierStatus.isCompleted &&
                            activeTierStatus.remainingStudySeconds > 0 &&
                            !founderUnlimited)
                        }
                        onClick={handleSubmitQuiz}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-45 disabled:cursor-not-allowed text-white dark:text-[#0B111B] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {activeTierStatus.isCompleted
                          ? 'Re-tester mes acquis'
                          : !founderUnlimited && activeTierStatus.remainingStudySeconds > 0
                            ? `Patienter (${formatDurationShort(activeTierStatus.remainingStudySeconds, 'sec')})`
                            : 'Valider ce niveau A→Z'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
