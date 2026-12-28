import React, { useState, useEffect, useMemo } from 'react';
import { TUTORIAL_PROJECTS, TutorialProject } from '../data/tutorialProjectsData';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Compass,
  GraduationCap,
  HelpCircle,
  Layers,
  Lightbulb,
  Lock,
  Send,
  Check,
  AlertTriangle,
  Award,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import {
  getTutorialProjectRequirement,
  checkCompetencyCompatibility,
} from '../utils/competencyGating';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { WealthAndPrepTrainingPanel } from './WealthAndPrepTrainingPanel';
import {
  RubricCriterionResult,
  evaluatePracticeDossier,
  isStagePrepCompleted,
} from '../data/wealthMasteryTrack';
import {
  WordDocumentModal,
  WordDocumentTriggerCard,
  getDocumentPageSpec,
} from './WordDocumentModal';
import {
  EvaluationRubricCard,
  EvaluationRubricDisplayData,
} from './EvaluationRubricCard';
import {
  formatSubmissionDate,
  getSubmissionRecord,
  saveSubmissionRecord,
} from '../utils/submissionArchive';
import { PositionBag, hashSeed, placeCorrect } from '../engine/seededRandom';
import { recordLearnerAttempt, syncLearnerSubmission } from '../utils/learnerRecordSync';

interface TutorialProjectHubProps {
  life?: VirtualLifeState;
  learnerName: string;
  learnerAge: number;
  currentStageId: string;
  unlockedStageIds: string[];
  completedTutorialStepIds: string[];
  completedPrepTrainingIds?: string[];
  wealthMilestonesCompleted?: string[];
  founderUnlimited?: boolean;
  onCompleteTutorialStep: (stepId: string, stageTitle: string, stepTitle: string) => void;
  onCompletePrepTraining?: (prepId: string, stageTitle: string, prepTitle: string) => void;
  onCompleteWealthMilestone?: (wealthId: string, stageTitle: string, wealthTitle: string) => void;
}

export const TutorialProjectHub: React.FC<TutorialProjectHubProps> = ({
  life,
  learnerName,
  learnerAge,
  currentStageId,
  unlockedStageIds,
  completedTutorialStepIds,
  completedPrepTrainingIds = [],
  wealthMilestonesCompleted = [],
  founderUnlimited = false,
  onCompleteTutorialStep,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<string>(currentStageId || 'stage_m1');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [submittedSteps, setSubmittedSteps] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState<boolean>(false);

  const [deliverableText, setDeliverableText] = useState<string>('');
  const [deliverableFeedback, setDeliverableFeedback] = useState<string | null>(null);
  const [deliverableRubric, setDeliverableRubric] = useState<EvaluationRubricDisplayData | null>(null);
  const [deliverableSubmittedAt, setDeliverableSubmittedAt] = useState<string | null>(null);
  const [validatedDeliverables, setValidatedDeliverables] = useState<Record<string, boolean>>({});
  const [submittingDeliverable, setSubmittingDeliverable] = useState<boolean>(false);
  const [showWordEditor, setShowWordEditor] = useState<boolean>(false);

  useEffect(() => {
    setActiveStepIdx(0);
    setShowHint(false);
    setShowWordEditor(false);
    const archived = getSubmissionRecord('tutoriel', selectedStageId);
    if (archived) {
      setDeliverableText(archived.submittedText);
      setDeliverableFeedback(archived.feedback);
      setDeliverableRubric(archived.rubric);
      setDeliverableSubmittedAt(archived.submittedAt);
      if (archived.rubric.passed) {
        setValidatedDeliverables((prev) => ({ ...prev, [selectedStageId]: true }));
      }
      return;
    }
    try {
      const saved = window.localStorage.getItem(`aehs_word_tut_${selectedStageId}`);
      setDeliverableText(saved || '');
    } catch {
      setDeliverableText('');
    }
    setDeliverableFeedback(null);
    setDeliverableRubric(null);
    setDeliverableSubmittedAt(null);
  }, [selectedStageId]);

  const project: TutorialProject =
    TUTORIAL_PROJECTS.find((p) => p.stageId === selectedStageId) || TUTORIAL_PROJECTS[0];

  const docDraftKey = `aehs_word_tut_${project.stageId}`;
  const docPageSpec = getDocumentPageSpec({
    stageId: project.stageId,
    stageOrder: project.stageOrder,
    kind: 'tutoriel',
  });

  const fallbackLife: VirtualLifeState = life || ({
    currentStageId,
    unlockedStageIds,
    skills: { langage: 20, logique: 20, economie: 10, social: 15 },
    completedPracticeIds: [],
    completedWorkshopIds: [],
    completedTutorialStepIds,
  } as unknown as VirtualLifeState);

  const effectivePrepIds =
    completedPrepTrainingIds.length > 0
      ? completedPrepTrainingIds
      : life?.completedPrepTrainingIds || [];
  const effectiveWealthIds =
    wealthMilestonesCompleted.length > 0
      ? wealthMilestonesCompleted
      : life?.wealthMilestonesCompleted || [];

  const req = getTutorialProjectRequirement(project.stageId, project.stageOrder);
  const compat = checkCompetencyCompatibility(req, fallbackLife);
  const isStageUnlocked = founderUnlimited || unlockedStageIds.includes(project.stageId);
  const isCompatible = founderUnlimited || compat.compatible;
  const isProjectUnlocked = isStageUnlocked && isCompatible;
  const isPrepCleared = isStagePrepCompleted(project.stageId, effectivePrepIds);
  const canInteractWithSteps = isProjectUnlocked && (!onCompletePrepTraining || isPrepCleared);

  const totalStepsCount = TUTORIAL_PROJECTS.reduce((acc, p) => acc + p.steps.length, 0);
  const completedTotalCount = TUTORIAL_PROJECTS.reduce(
    (acc, p) =>
      acc + p.steps.filter((s) => completedTutorialStepIds.includes(s.id)).length,
    0
  );
  const globalPct = Math.round((completedTotalCount / Math.max(1, totalStepsCount)) * 100);

  const shuffledSteps = useMemo(() => {
    const bag = new PositionBag();
    return project.steps.map((step) => {
      const safeIdx = Math.max(0, Math.min(step.correctIndex, step.checkOptions.length - 1));
      const correct = step.checkOptions[safeIdx];
      const distractors = step.checkOptions.filter((_, idx) => idx !== safeIdx);
      const seed = hashSeed(`${project.stageId}_${step.id}`);
      const pos = bag.next(step.checkOptions.length, seed);
      const placed = placeCorrect(correct, distractors, pos, seed + 29);
      return {
        ...step,
        checkOptions: placed.options,
        correctIndex: placed.correctIndex,
      };
    });
  }, [project]);

  const stageCompletedSteps = shuffledSteps.filter((s) =>
    completedTutorialStepIds.includes(s.id)
  ).length;
  const firstUnfinishedStepIdx = shuffledSteps.findIndex(
    (s) => !completedTutorialStepIds.includes(s.id)
  );
  const maxUnlockedStepIdx =
    founderUnlimited || firstUnfinishedStepIdx === -1
      ? Math.max(0, shuffledSteps.length - 1)
      : firstUnfinishedStepIdx;
  const safeActiveStepIdx = Math.min(activeStepIdx, maxUnlockedStepIdx);
  const activeStep = shuffledSteps[safeActiveStepIdx] || shuffledSteps[0];
  const chosenIdx = selectedChoices[activeStep.id];
  const isStepSubmitted = Boolean(submittedSteps[activeStep.id]);
  const isStepAlreadyDone = completedTutorialStepIds.includes(activeStep.id);
  const isStepCorrect =
    (isStepSubmitted && chosenIdx === activeStep.correctIndex) || isStepAlreadyDone;
  const isDeliverableLocked = Boolean(validatedDeliverables[project.stageId]);

  const handleValidateStep = () => {
    if (!isCompatible || isStepAlreadyDone || chosenIdx === undefined) return;
    if (!canInteractWithSteps) return;
    setSubmittedSteps((prev) => ({ ...prev, [activeStep.id]: true }));
    const ok = chosenIdx === activeStep.correctIndex;
    void recordLearnerAttempt({
      kind: 'exercise',
      refId: activeStep.id,
      stageId: project.stageId,
      competencyId: `tutorial_${project.stageId}_step_${activeStep.stepNumber}`,
      scorePct: ok ? 100 : 25,
      assisted: false,
      rubricVersion: 'tutorial_step_v2',
    });
    if (ok && !isStepAlreadyDone) {
      onCompleteTutorialStep(activeStep.id, project.stageTitle, activeStep.title);
    }
  };

  const submitDeliverableCore = async (closeModalOnDone = false) => {
    if (
      !isCompatible ||
      !canInteractWithSteps ||
      isDeliverableLocked ||
      !deliverableText.trim() ||
      submittingDeliverable
    ) {
      return;
    }
    setSubmittingDeliverable(true);
    try {
      const res = await fetch('/api/workshop-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName,
          learnerAge,
          stageCategory:
            project.stageOrder <= 3
              ? 'maternelle'
              : project.stageOrder <= 6
              ? 'primaire'
              : project.stageOrder <= 9
              ? 'secondaire'
              : project.stageOrder <= 15
              ? 'universite'
              : 'carriere',
          stageTitle: project.stageTitle,
          workshopTitle: `Projet Tutoriel : ${project.projectTitle}`,
          situation: project.finalDeliverablePrompt,
          learnerResponse: deliverableText,
        }),
      });
      const data = await res.json();
      const stageCategory =
        project.stageOrder <= 3
          ? 'maternelle'
          : project.stageOrder <= 6
          ? 'primaire'
          : project.stageOrder <= 9
          ? 'secondaire'
          : project.stageOrder <= 15
          ? 'universite'
          : 'carriere';
      const localCheck = evaluatePracticeDossier(
        deliverableText,
        learnerAge,
        [],
        stageCategory,
        project.stageTitle
      );
      const rubricBreakdown: RubricCriterionResult[] = Array.isArray(data.rubricBreakdown)
        ? data.rubricBreakdown
        : localCheck.rubricBreakdown;
      const computedTotal = rubricBreakdown.reduce((sum, c) => sum + c.score, 0);
      const computedMax = rubricBreakdown.reduce((sum, c) => sum + c.maxScore, 0) || 100;
      const totalScore = typeof data.totalScore === 'number' ? data.totalScore : computedTotal;
      const totalMax = typeof data.totalMax === 'number' ? data.totalMax : computedMax;
      const scorePct = Math.round((totalScore / Math.max(1, totalMax)) * 100);
      const thresholdPct = typeof data.thresholdPct === 'number' ? data.thresholdPct : 75;
      const passed = scorePct >= thresholdPct;

      const finalRubric: EvaluationRubricDisplayData = {
        passed,
        scorePct,
        totalScore,
        totalMax,
        thresholdPct,
        levelLabel: typeof data.levelLabel === 'string' ? data.levelLabel : localCheck.levelLabel,
        gradingSource: data.gradingSource === 'ai' ? 'ai' : 'local',
        calculationSummary:
          typeof data.calculationSummary === 'string'
            ? data.calculationSummary
            : localCheck.calculationSummary,
        wordCount: typeof data.wordCount === 'number' ? data.wordCount : localCheck.wordCount,
        rubricBreakdown,
        missingCriteria: Array.isArray(data.missingCriteria)
          ? data.missingCriteria
          : localCheck.missingCriteria,
      };
      const finalFeedback = data.success && data.feedback ? data.feedback : localCheck.feedback;
      const nowIso = new Date().toISOString();

      setDeliverableRubric(finalRubric);
      setDeliverableFeedback(finalFeedback);
      setDeliverableSubmittedAt(nowIso);
      saveSubmissionRecord({
        id: project.stageId,
        kind: 'tutoriel',
        title: `Projet Tutoriel — ${project.projectTitle}`,
        stageTitle: project.stageTitle,
        submittedText: deliverableText,
        submittedAt: nowIso,
        feedback: finalFeedback,
        rubric: finalRubric,
      });
      void syncLearnerSubmission({
        kind: 'tutorial_project',
        refId: project.stageId,
        title: `Projet Tutoriel — ${project.projectTitle}`,
        excerpt: deliverableText,
        scorePct: finalRubric.scorePct,
        wordCount: finalRubric.wordCount ?? deliverableText.trim().split(/\s+/).filter(Boolean).length,
        version: 1,
        gradingSource: finalRubric.gradingSource || 'hybrid',
        rubricSummary: finalFeedback,
      });
      void recordLearnerAttempt({
        kind: 'capstone',
        refId: `tut_deliverable_${project.stageId}`,
        stageId: project.stageId,
        scorePct: finalRubric.scorePct,
        assisted: false,
        rubricVersion: 'tutorial_deliverable_v2',
      });
      if (passed) {
        setValidatedDeliverables((prev) => ({ ...prev, [project.stageId]: true }));
      }
      if (closeModalOnDone) {
        setShowWordEditor(false);
      }
    } catch {
      const stageCategory =
        project.stageOrder <= 3
          ? 'maternelle'
          : project.stageOrder <= 6
          ? 'primaire'
          : project.stageOrder <= 9
          ? 'secondaire'
          : project.stageOrder <= 15
          ? 'universite'
          : 'carriere';
      const localEval = evaluatePracticeDossier(
        deliverableText,
        learnerAge,
        [],
        stageCategory,
        project.stageTitle
      );
      const localRubricData: EvaluationRubricDisplayData = {
        passed: localEval.passed,
        scorePct: localEval.scorePct,
        totalScore: localEval.totalScore,
        totalMax: localEval.totalMax,
        thresholdPct: localEval.thresholdPct,
        levelLabel: localEval.levelLabel,
        gradingSource: localEval.gradingSource,
        calculationSummary: localEval.calculationSummary,
        wordCount: localEval.wordCount,
        rubricBreakdown: localEval.rubricBreakdown,
        missingCriteria: localEval.missingCriteria,
      };
      const nowIso = new Date().toISOString();
      setDeliverableRubric(localRubricData);
      setDeliverableFeedback(localEval.feedback);
      setDeliverableSubmittedAt(nowIso);
      saveSubmissionRecord({
        id: project.stageId,
        kind: 'tutoriel',
        title: `Projet Tutoriel — ${project.projectTitle}`,
        stageTitle: project.stageTitle,
        submittedText: deliverableText,
        submittedAt: nowIso,
        feedback: localEval.feedback,
        rubric: localRubricData,
      });
      void syncLearnerSubmission({
        kind: 'tutorial_project',
        refId: project.stageId,
        title: `Projet Tutoriel — ${project.projectTitle}`,
        excerpt: deliverableText,
        scorePct: localRubricData.scorePct,
        wordCount: localRubricData.wordCount ?? deliverableText.trim().split(/\s+/).filter(Boolean).length,
        version: 1,
        gradingSource: localRubricData.gradingSource || 'local',
        rubricSummary: localEval.feedback,
      });
      void recordLearnerAttempt({
        kind: 'capstone',
        refId: `tut_deliverable_${project.stageId}`,
        stageId: project.stageId,
        scorePct: localRubricData.scorePct,
        assisted: false,
        rubricVersion: 'tutorial_deliverable_v2',
      });
      if (localEval.passed) {
        setValidatedDeliverables((prev) => ({ ...prev, [project.stageId]: true }));
      }
      if (closeModalOnDone) {
        setShowWordEditor(false);
      }
    } finally {
      setSubmittingDeliverable(false);
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitDeliverableCore(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Global Progression */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>Fil Pédagogique Continu · 1re Maternelle → Doctorat & Carrière (16 Paliers)</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Projet Tutoriel Guidé Atelier (16 Paliers)
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Chaque palier comporte un exemple modèle résolu pas à pas, 4 étapes interactives avec explications détaillées et un livrable personnel complet.
            </p>
          </div>

          <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl px-4 py-3 min-w-[215px]">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Avancement Projets Tutoriels
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <span className="text-lg font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                {completedTotalCount} / {totalStepsCount} étapes
              </span>
              <span className="text-xs font-mono font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {globalPct}%
              </span>
            </div>
            <div className="h-1.5 bg-[#D9E1EC] dark:bg-[#111927] rounded-md overflow-hidden mt-2">
              <div
                className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-md transition-all"
                style={{ width: `${globalPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 16-Stage Timeline Selector */}
        <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            Sélectionner un palier du Projet Tutoriel (1 à 16) :
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {TUTORIAL_PROJECTS.map((proj) => {
              const isSelected = proj.stageId === project.stageId;
              const isCurrent = proj.stageId === currentStageId;
              const projReq = getTutorialProjectRequirement(proj.stageId, proj.stageOrder);
              const projCompat = checkCompetencyCompatibility(projReq, fallbackLife);
              const isProjCompatible = projCompat.compatible;
              const doneInProj = proj.steps.filter((s) =>
                completedTutorialStepIds.includes(s.id)
              ).length;
              const allProjDone = doneInProj === proj.steps.length;

              return (
                <button
                  key={proj.stageId}
                  type="button"
                  onClick={() => setSelectedStageId(proj.stageId)}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] border-[#0F4C81] dark:border-[#38BDF8] text-white dark:text-[#0B111B] shadow-xs'
                      : allProjDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                      : isCurrent
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81]/35 text-[#0F172A] dark:text-[#F1F5F9]'
                      : !isProjCompatible || !unlockedStageIds.includes(proj.stageId)
                      ? 'bg-[#EFF3F8]/80 dark:bg-[#182235]/50 border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] opacity-75'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                    <span>Palier {proj.stageOrder}</span>
                    {allProjDone ? (
                      <CheckCircle2 className="w-3 h-3 text-[#047857] dark:text-emerald-400 shrink-0" />
                    ) : !isProjCompatible ? (
                      <Lock className="w-3 h-3 text-[#B45309] shrink-0" />
                    ) : null}
                  </div>
                  <div className="text-[11px] font-bold truncate">
                    {proj.stageTitle.split('—')[0].split('(')[0].trim()}
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums ${
                      isSelected
                        ? 'text-sky-100 dark:text-[#0B111B]/80'
                        : !isProjCompatible
                        ? 'text-[#B45309] dark:text-amber-400 font-semibold'
                        : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {!isProjCompatible
                      ? `${projCompat.pct}% requis`
                      : `${doneInProj}/${formatFrenchCount(proj.steps.length, 'étape')}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Stage Tutorial Project Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Worked Example Model + Stage Summary (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                {project.phaseBadge}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${
                  !isCompatible
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-[#B45309] dark:text-amber-300 border-amber-300 dark:border-amber-800'
                    : project.stageId === currentStageId
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] border-[#0F4C81]/30'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {!isCompatible
                  ? `Verrouillé · ${compat.pct}% compatible`
                  : project.stageId === currentStageId
                  ? 'Votre classe actuelle'
                  : 'Compétences validées ✓'}
              </span>
            </div>

            <div>
              <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {project.projectTitle}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1.5 leading-relaxed">
                <strong>Objectif réel :</strong> {project.realWorldObjective}
              </p>
            </div>

            {!isStageUnlocked ? (
              <div className="p-3.5 bg-amber-50/90 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#B45309] dark:text-amber-200 text-xs">
                  <Lock className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>Palier {project.stageOrder} non encore débloqué</span>
                </div>
                <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed text-[11px]">
                  Ce projet tutoriel et ses corrigés restent verrouillés jusqu’à l’ouverture du Palier {project.stageOrder} ({project.stageTitle}).
                </p>
              </div>
            ) : !isCompatible ? (
              <div className="p-3.5 bg-amber-50/90 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[#B45309] dark:text-amber-200 text-xs">
                  <Lock className="w-4 h-4 text-[#B45309] shrink-0" />
                  <span>Projet Tutoriel non compatible pour l'instant ({compat.pct}%)</span>
                </div>
                <div className="h-1.5 bg-amber-200 dark:bg-amber-900/60 rounded-md overflow-hidden">
                  <div
                    className="h-full bg-[#B45309] rounded-md transition-all"
                    style={{ width: `${compat.pct}%` }}
                  />
                </div>
                <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed text-[11px]">
                  Ce projet tutoriel ne s’ouvre pas sans consolidation préalable : pour garantir votre réussite, validez d’abord : {compat.missingRequirements.join(' · ')}.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg space-y-1 text-xs text-emerald-900 dark:text-emerald-200">
                <div className="font-bold flex items-center gap-1.5 text-[11px]">
                  <Award className="w-3.5 h-3.5 text-[#047857]" />
                  <span>Compatible & Débloqué en toute humilité</span>
                </div>
                <p className="text-[11px] leading-relaxed italic">
                  « {compat.humbleProposal} »
                </p>
              </div>
            )}

            {/* Worked Example Model — visible only when project stage & competencies are unlocked */}
            {isProjectUnlocked ? (
              <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  <BookOpen className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                  <span>{project.workedExampleModel.title}</span>
                </div>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {project.workedExampleModel.scenario}
                </p>
                <ol className="space-y-2 text-xs">
                  {project.workedExampleModel.walkthroughSteps.map((stepText, idx) => (
                    <li
                      key={idx}
                      className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg p-2.5 text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed"
                    >
                      {stepText}
                    </li>
                  ))}
                </ol>
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-950 dark:text-amber-100 font-medium">
                  <strong>À retenir du modèle :</strong> {project.workedExampleModel.finalTakeaway}
                </div>
              </div>
            ) : (
              <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4 text-xs text-[#475569] dark:text-[#94A3B8] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#B45309] shrink-0" />
                <span>Modèle résolu masqué tant que ce palier et ses prérequis ne sont pas débloqués.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Mandatory Pre-Training + Interactive 4 Guided Steps & Deliverable (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {!isProjectUnlocked ? (
            <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                <Lock className="w-5 h-5 text-[#B45309]" />
                <span>Atelier du Projet Tutoriel verrouillé — Palier {project.stageOrder}</span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {!isStageUnlocked
                  ? `Atteignez d’abord le Palier ${project.stageOrder} (${project.stageTitle}) pour accéder aux 4 étapes guidées et au livrable de ce projet.`
                  : `Consolidez d’abord les prérequis requis (${compat.missingRequirements.join(' · ')}) pour débloquer ce projet tutoriel.`}
              </p>
            </div>
          ) : (
            <>
          {isCompatible && onCompletePrepTraining && !isPrepCleared && (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                <div>
                  <strong>Pré-entraînement obligatoire avant le Projet Tutoriel :</strong> entraînez-vous d’abord ci-dessous (3 drills progressifs + 1 inspection d’anomalie) pour débloquer la validation des étapes et du livrable.
                </div>
              </div>
              <WealthAndPrepTrainingPanel
                stageId={project.stageId}
                stageTitle={project.stageTitle}
                completedPrepTrainingIds={effectivePrepIds}
                wealthMilestonesCompleted={effectiveWealthIds}
                onCompletePrepTraining={onCompletePrepTraining}
                onCompleteWealthMilestone={onCompleteWealthMilestone}
              />
            </div>
          )}

          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-5 shadow-xs">
            {/* Step Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D9E1EC] dark:border-[#243146]">
              <div>
                <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  Étapes guidées du projet ({stageCompletedSteps}/{project.steps.length} validées)
                </div>
                <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  Étape {activeStep.stepNumber} : {activeStep.title}
                </h4>
              </div>

              <div className="flex items-center gap-1.5">
                {project.steps.map((st, idx) => {
                  const done = completedTutorialStepIds.includes(st.id);
                  const stepLocked = !founderUnlimited && idx > maxUnlockedStepIdx && !done;
                  const active = idx === safeActiveStepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={stepLocked}
                      title={stepLocked ? `Validez d'abord l'étape ${idx}` : `Étape ${st.stepNumber}`}
                      onClick={() => {
                        if (stepLocked) return;
                        setActiveStepIdx(idx);
                        setShowHint(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                        stepLocked
                          ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#64748B] opacity-60 cursor-not-allowed'
                          : active
                          ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                          : done
                          ? 'bg-emerald-100 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300 border border-emerald-400 cursor-pointer'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                      }`}
                    >
                      {stepLocked && <Lock className="w-3 h-3" />}
                      <span>É{st.stepNumber}</span>
                      {done && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step Instruction & Example Snippet */}
            <div className="space-y-3">
              <div className="bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 dark:border-[#38BDF8]/25 rounded-xl p-4 space-y-2 text-xs">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>Consigne de l’étape</span>
                </div>
                <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {activeStep.instruction}
                </p>
              </div>

              <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-3.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Modèle rapide : </strong>
                <span className="font-mono">{activeStep.exampleSnippet}</span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-semibold text-[#B45309] dark:text-amber-300 hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Masquer l’indice pédagogique' : 'Besoin d’un indice avant de répondre ?'}</span>
                </button>
                {showHint && (
                  <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-900 dark:text-amber-100">
                    {activeStep.hint}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Step Check */}
            <div className="space-y-3 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                <span>Validation pratique : {activeStep.checkQuestion}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeStep.checkOptions.map((opt, oIdx) => {
                  const isChosen = chosenIdx === oIdx;
                  const isRight = (isStepSubmitted || isStepAlreadyDone) && oIdx === activeStep.correctIndex;
                  const isWrongChosen = isStepSubmitted && isChosen && oIdx !== activeStep.correctIndex;

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={isStepAlreadyDone || !canInteractWithSteps}
                      onClick={() => {
                        if (isStepAlreadyDone || !canInteractWithSteps) return;
                        setSelectedChoices((prev) => ({ ...prev, [activeStep.id]: oIdx }));
                        setSubmittedSteps((prev) => ({ ...prev, [activeStep.id]: false }));
                      }}
                      className={`p-3.5 rounded-lg border text-left text-xs font-medium transition-all ${
                        isStepAlreadyDone || !canInteractWithSteps ? 'cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        isRight
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-[#0F172A] dark:text-[#F1F5F9] ring-1 ring-emerald-500'
                          : isWrongChosen
                          ? 'bg-red-50 dark:bg-red-950/50 border-red-500 text-[#0F172A] dark:text-[#F1F5F9]'
                          : isChosen
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] ring-1 ring-[#0F4C81]'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/50'
                      }`}
                    >
                      <span className="font-mono font-bold mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {(isStepSubmitted || isStepAlreadyDone) && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2 ${
                    isStepCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-950 dark:text-emerald-100'
                      : 'bg-red-50 dark:bg-red-950/40 border-red-400 text-red-950 dark:text-red-100'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {isStepCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                        <span>Étape validée ! Voici l’explication complète :</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                        <span>Pas encore exact — lisez le mécanisme puis corrigez votre choix :</span>
                      </>
                    )}
                  </div>
                  <p className="leading-relaxed">{activeStep.detailedExplanation}</p>
                  <div className="bg-white/90 dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg p-2.5 text-[11px] font-semibold">
                    Ancrage mémoire : {activeStep.memoryAnchor}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleValidateStep}
                  disabled={isStepAlreadyDone || !canInteractWithSteps || chosenIdx === undefined}
                  className={`px-5 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 ${
                    isStepAlreadyDone
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border border-emerald-400 dark:border-emerald-700 cursor-not-allowed opacity-90'
                      : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer'
                  }`}
                >
                  {isStepAlreadyDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>
                    {isStepAlreadyDone
                      ? 'Étape déjà validée et confirmée (verrouillée)'
                      : !canInteractWithSteps && isCompatible
                      ? 'Pré-entraînement requis'
                      : 'Valider cette étape du projet'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  {safeActiveStepIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(safeActiveStepIdx - 1);
                        setShowHint(false);
                      }}
                      className="px-3 py-2 bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Étape préc.</span>
                    </button>
                  )}
                  {safeActiveStepIdx < project.steps.length - 1 && (() => {
                    const nextIdx = safeActiveStepIdx + 1;
                    const nextLocked =
                      !founderUnlimited &&
                      nextIdx > maxUnlockedStepIdx &&
                      !completedTutorialStepIds.includes(shuffledSteps[nextIdx]?.id || '');
                    return (
                      <button
                        type="button"
                        disabled={nextLocked}
                        title={nextLocked ? 'Validez d’abord cette étape pour débloquer la suivante' : 'Étape suivante'}
                        onClick={() => {
                          if (nextLocked) return;
                          setActiveStepIdx(nextIdx);
                          setShowHint(false);
                        }}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg flex items-center gap-1 ${
                          nextLocked
                            ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#64748B] opacity-60 cursor-not-allowed'
                            : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                        }`}
                      >
                        {nextLocked && <Lock className="w-3 h-3" />}
                        <span>{nextLocked ? 'Étape suiv. verrouillée' : 'Étape suiv.'}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* Final Synthesis Deliverable for this Stage's Tutorial Project */}
          <form
            onSubmit={handleSubmitDeliverable}
            className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>Livrable Personnel du Projet Tutoriel ({project.stageTitle.split('—')[0].trim()})</span>
              </div>
              {isDeliverableLocked && (
                <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Validé & verrouillé
                </span>
              )}
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {project.finalDeliverablePrompt}
            </p>
            <WordDocumentTriggerCard
              title={`Projet Tutoriel — ${project.projectTitle}`}
              value={deliverableText}
              pageSpec={docPageSpec}
              disabled={!canInteractWithSteps}
              locked={isDeliverableLocked}
              lockedLabel="Livrable déjà validé et verrouillé (lecture seule)."
              onOpen={() => setShowWordEditor(true)}
            />
            <WordDocumentModal
              isOpen={showWordEditor}
              onClose={() => setShowWordEditor(false)}
              documentTitle={`Projet Tutoriel — ${project.projectTitle}`}
              subtitle={project.phaseBadge}
              promptText={project.finalDeliverablePrompt}
              learnerName={learnerName}
              stageTitle={project.stageTitle}
              pageSpec={docPageSpec}
              value={deliverableText}
              onChange={setDeliverableText}
              onSubmit={() => {
                void submitDeliverableCore(true);
              }}
              submitLabel="Soumettre mon livrable au Mentor"
              submitting={submittingDeliverable}
              readOnly={isDeliverableLocked}
              draftKey={docDraftKey}
            />
            {deliverableFeedback && deliverableRubric && (
              <div className="space-y-1.5">
                {deliverableSubmittedAt && (
                  <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                    Rapport conservé et archivé le {formatSubmissionDate(deliverableSubmittedAt)} · consultable à tout moment via le bouton Word ci-dessus.
                  </div>
                )}
                <EvaluationRubricCard
                  title={`Évaluation du Projet Tutoriel (Seuil ≥ ${deliverableRubric.thresholdPct ?? 75} %)`}
                  feedback={deliverableFeedback}
                  rubric={deliverableRubric}
                />
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={
                  !canInteractWithSteps ||
                  isDeliverableLocked ||
                  submittingDeliverable ||
                  !deliverableText.trim()
                }
                className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-1.5 ${
                  isDeliverableLocked
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border border-emerald-400 cursor-not-allowed'
                    : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white cursor-pointer'
                }`}
              >
                {isDeliverableLocked ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {isDeliverableLocked
                    ? 'Livrable déjà validé (verrouillé)'
                    : submittingDeliverable
                    ? 'Évaluation stricte...'
                    : 'Soumettre mon livrable au Mentor'}
                </span>
              </button>
            </div>
          </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
