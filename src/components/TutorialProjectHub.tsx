import React, { useState, useEffect } from 'react';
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
  Sparkles,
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

interface TutorialProjectHubProps {
  life?: VirtualLifeState;
  learnerName: string;
  learnerAge: number;
  currentStageId: string;
  unlockedStageIds: string[];
  completedTutorialStepIds: string[];
  completedPrepTrainingIds?: string[];
  wealthMilestonesCompleted?: string[];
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
  onCompleteTutorialStep,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<string>(currentStageId || 'stage_m1');
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [selectedChoices, setSelectedChoices] = useState<Record<string, number>>({});
  const [submittedSteps, setSubmittedSteps] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState<boolean>(false);

  // Deliverable submission state (with single-validation lockout per stage once passed)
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
  const isCompatible = compat.compatible;
  const isPrepCleared = isStagePrepCompleted(project.stageId, effectivePrepIds);
  const canInteractWithSteps = isCompatible && (!onCompletePrepTraining || isPrepCleared);

  const totalStepsCount = TUTORIAL_PROJECTS.reduce((acc, p) => acc + p.steps.length, 0);
  const completedTotalCount = TUTORIAL_PROJECTS.reduce(
    (acc, p) =>
      acc + p.steps.filter((s) => completedTutorialStepIds.includes(s.id)).length,
    0
  );
  const globalPct = Math.round((completedTotalCount / Math.max(1, totalStepsCount)) * 100);

  const stageCompletedSteps = project.steps.filter((s) =>
    completedTutorialStepIds.includes(s.id)
  ).length;
  const activeStep = project.steps[activeStepIdx] || project.steps[0];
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
    if (chosenIdx === activeStep.correctIndex && !isStepAlreadyDone) {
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
      <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
              <Compass className="w-4 h-4" />
              <span>Fil Pédagogique Continu · 1re Maternelle → Doctorat & Carrière (16 Paliers)</span>
            </div>
            <h2 className="text-xl font-bold text-[#050505] dark:text-[#E4E6EB]">
              Projet Tutoriel Guidé de la Maternelle à la Fin des Études
            </h2>
            <p className="text-xs sm:text-sm text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
              Chaque palier comporte un exemple modèle résolu pas à pas, 4 étapes interactives avec explications détaillées et un livrable concret. Vous pouvez suivre votre palier actuel et explorer l’ensemble du chemin jusqu’à la vie professionnelle.
            </p>
          </div>

          <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl px-4 py-3 min-w-[210px]">
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
              Avancement global des Projets Tutoriels
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <span className="text-lg font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                {completedTotalCount} / {totalStepsCount} étapes
              </span>
              <span className="text-xs font-mono font-semibold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                {globalPct}%
              </span>
            </div>
            <div className="h-1.5 bg-[#E4E6EB] dark:bg-[#242526] rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#1877F2] rounded-full transition-all"
                style={{ width: `${globalPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* 16-Stage Timeline Selector */}
        <div className="pt-3 border-t border-[#E4E6EB] dark:border-[#3E4042] space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#65676B] dark:text-[#B0B3B8]">
            Sélectionner un palier du Projet Tutoriel (1 à 16) :
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {TUTORIAL_PROJECTS.map((proj) => {
              const isSelected = proj.stageId === project.stageId;
              const isCurrent = proj.stageId === currentStageId;
              const projReq = getTutorialProjectRequirement(proj.stageId, proj.stageOrder);
              const projCompat = checkCompetencyCompatibility(projReq, fallbackLife);
              const isProjCompatible = projCompat.compatible;
              const unlocked = unlockedStageIds.includes(proj.stageId) && isProjCompatible;
              const doneInProj = proj.steps.filter((s) =>
                completedTutorialStepIds.includes(s.id)
              ).length;
              const allProjDone = doneInProj === proj.steps.length;

              return (
                <button
                  key={proj.stageId}
                  type="button"
                  onClick={() => setSelectedStageId(proj.stageId)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-[#1877F2] border-[#1877F2] text-white shadow-sm'
                      : allProjDone
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                      : isCurrent
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2]/40 text-[#050505] dark:text-[#E4E6EB]'
                      : !isProjCompatible || !unlockedStageIds.includes(proj.stageId)
                      ? 'bg-[#F0F2F5]/80 dark:bg-[#3A3B3C]/50 border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] dark:text-[#B0B3B8] opacity-75'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2]/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                    <span>Palier {proj.stageOrder}</span>
                    {allProjDone ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                    ) : !isProjCompatible ? (
                      <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                    ) : null}
                  </div>
                  <div className="text-[11px] font-bold truncate">
                    {proj.stageTitle.split('—')[0].split('(')[0].trim()}
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums ${
                      isSelected
                        ? 'text-blue-100'
                        : !isProjCompatible
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-[#65676B] dark:text-[#B0B3B8]'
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
          <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
                {project.phaseBadge}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border ${
                  !isCompatible
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                    : project.stageId === currentStageId
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] border-[#1877F2]/30'
                    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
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
              <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                {project.projectTitle}
              </h3>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1.5 leading-relaxed">
                <strong>Objectif réel :</strong> {project.realWorldObjective}
              </p>
            </div>

            {/* Competency Protection Notice */}
            {!isCompatible ? (
              <div className="p-3.5 bg-amber-50/90 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200 text-xs">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Projet Tutoriel non compatible pour l'instant ({compat.pct}%)</span>
                </div>
                <div className="h-1.5 bg-amber-200 dark:bg-amber-900/60 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full transition-all"
                    style={{ width: `${compat.pct}%` }}
                  />
                </div>
                <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed text-[11px]">
                  Ce projet tutoriel ne s’ouvre pas à n’importe qui sans consolidation préalable : pour avancer avec humilité et garantir votre réussite, validez d’abord : {compat.missingRequirements.join(' · ')}.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-1 text-xs text-emerald-900 dark:text-emerald-200">
                <div className="font-bold flex items-center gap-1.5 text-[11px]">
                  <Award className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Compatible & Débloqué en toute humilité</span>
                </div>
                <p className="text-[11px] leading-relaxed italic">
                  « {compat.humbleProposal} »
                </p>
              </div>
            )}

            {/* Worked Example Model */}
            <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                <BookOpen className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
                <span>{project.workedExampleModel.title}</span>
              </div>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                {project.workedExampleModel.scenario}
              </p>
              <ol className="space-y-2 text-xs">
                {project.workedExampleModel.walkthroughSteps.map((stepText, idx) => (
                  <li
                    key={idx}
                    className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-2.5 text-[#050505] dark:text-[#E4E6EB] leading-relaxed"
                  >
                    {stepText}
                  </li>
                ))}
              </ol>
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-950 dark:text-amber-100 font-medium">
                <strong>À retenir du modèle :</strong> {project.workedExampleModel.finalTakeaway}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Mandatory Pre-Training + Interactive 4 Guided Steps & Deliverable (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {isCompatible && onCompletePrepTraining && !isPrepCleared && (
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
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

          <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 space-y-5 shadow-xs">
            {/* Step Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <div>
                <div className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                  Étapes guidées du projet ({stageCompletedSteps}/{project.steps.length} validées)
                </div>
                <h4 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">
                  Étape {activeStep.stepNumber} : {activeStep.title}
                </h4>
              </div>

              <div className="flex items-center gap-1.5">
                {project.steps.map((st, idx) => {
                  const done = completedTutorialStepIds.includes(st.id);
                  const active = idx === activeStepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(idx);
                        setShowHint(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#1877F2] text-white'
                          : done
                          ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-400'
                          : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                      }`}
                    >
                      <span>É{st.stepNumber}</span>
                      {done && <Check className="w-3 h-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step Instruction & Example Snippet */}
            <div className="space-y-3">
              <div className="bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/30 rounded-xl p-4 space-y-2 text-xs">
                <div className="font-bold text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
                  <Layers className="w-4 h-4" />
                  <span>Consigne de l’étape</span>
                </div>
                <p className="text-sm text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                  {activeStep.instruction}
                </p>
              </div>

              <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-3.5 text-xs text-[#65676B] dark:text-[#B0B3B8]">
                <strong className="text-[#050505] dark:text-[#E4E6EB]">Modèle rapide : </strong>
                <span className="font-mono">{activeStep.exampleSnippet}</span>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Masquer l’indice pédagogique' : 'Besoin d’un indice avant de répondre ?'}</span>
                </button>
                {showHint && (
                  <div className="mt-2 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-100">
                    {activeStep.hint}
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Step Check */}
            <div className="space-y-3 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042]">
              <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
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
                      className={`p-3.5 rounded-xl border text-left text-xs font-medium transition-all ${
                        isStepAlreadyDone || !canInteractWithSteps ? 'cursor-not-allowed' : 'cursor-pointer'
                      } ${
                        isRight
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-[#050505] dark:text-[#E4E6EB] ring-1 ring-emerald-500'
                          : isWrongChosen
                          ? 'bg-red-50 dark:bg-red-950/50 border-red-500 text-[#050505] dark:text-[#E4E6EB]'
                          : isChosen
                          ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] text-[#050505] dark:text-[#E4E6EB] ring-1 ring-[#1877F2]'
                          : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2]/50'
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
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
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
                  <div className="bg-white/90 dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-2.5 text-[11px] font-semibold">
                    Ancrage mémoire : {activeStep.memoryAnchor}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleValidateStep}
                  disabled={isStepAlreadyDone || !canInteractWithSteps || chosenIdx === undefined}
                  className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 ${
                    isStepAlreadyDone
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-400 dark:border-emerald-700 cursor-not-allowed opacity-90'
                      : 'bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 disabled:cursor-not-allowed text-white cursor-pointer'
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
                  {activeStepIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(activeStepIdx - 1);
                        setShowHint(false);
                      }}
                      className="px-3 py-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Étape préc.</span>
                    </button>
                  )}
                  {activeStepIdx < project.steps.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(activeStepIdx + 1);
                        setShowHint(false);
                      }}
                      className="px-3 py-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <span>Étape suiv.</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Final Synthesis Deliverable for this Stage's Tutorial Project */}
          <form
            onSubmit={handleSubmitDeliverable}
            className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                <span>Livrable Personnel du Projet Tutoriel ({project.stageTitle.split('—')[0].trim()})</span>
              </div>
              {isDeliverableLocked && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Validé & verrouillé
                </span>
              )}
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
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
                  <div className="text-[11px] font-medium text-[#65676B] dark:text-[#B0B3B8]">
                    Rapport conservé et archivé le {formatSubmissionDate(deliverableSubmittedAt)} · vous pouvez le relire à tout moment via le bouton Word ci-dessus.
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
                className={`px-4 py-2 text-xs font-semibold rounded-xl flex items-center gap-1.5 ${
                  isDeliverableLocked
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-400 cursor-not-allowed'
                    : 'bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white cursor-pointer'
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
        </div>
      </div>
    </div>
  );
};
