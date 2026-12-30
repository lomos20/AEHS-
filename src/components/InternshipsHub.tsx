import React, { useState } from 'react';
import {
  ACADEMIC_STAGES,
  BEYOND_CLASS_MISSIONS,
  AcademicStage,
  BeyondMission,
} from '../data/curriculumData';
import {
  CheckCircle2,
  Lock,
  Sparkles,
  Send,
  X,
  Compass,
  Users,
  Globe,
  Mic,
  Layers,
  Award,
  SlidersHorizontal,
} from 'lucide-react';
import { TutorialProjectHub } from './TutorialProjectHub';
import { TUTORIAL_PROJECTS } from '../data/tutorialProjectsData';
import { WealthAndPrepTrainingPanel } from './WealthAndPrepTrainingPanel';
import { AdminPrepAndRecruitmentPanel } from './AdminPrepAndRecruitmentPanel';
import { VirtualLifeState } from '../types/virtualLife';
import {
  STAGE_WORKSHOP_REQUIREMENTS,
  checkCompetencyCompatibility,
} from '../utils/competencyGating';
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
import { syncLearnerSubmission } from '../utils/learnerRecordSync';
import { InternshipCareerEngine } from '../engine/integratedLearningEngine';
import { loadFormationProgress } from '../utils/formationProgression';
import { auth } from '../firebase';

export interface LiveJuryLaunchConfig {
  id: string;
  category: 'maternelle' | 'primaire' | 'secondaire' | 'universite' | 'carriere';
  stageTitle: string;
  juryTitle: string;
  topicPrompt: string;
}

interface InternshipsHubProps {
  life?: VirtualLifeState;
  learnerName: string;
  learnerAge: number;
  currentStageId: string;
  unlockedStageIds: string[];
  completedWorkshopIds: string[];
  completedTutorialStepIds: string[];
  passedJuryStageIds: string[];
  completedPrepTrainingIds?: string[];
  wealthMilestonesCompleted?: string[];
  initialTab?: 'tutorial' | 'aligned' | 'beyond' | 'admin_prep';
  founderUnlimited?: boolean;
  onCompleteWorkshop: (workshopId: string, stageTitle: string) => void;
  onCompleteTutorialStep: (stepId: string, stageTitle: string, stepTitle: string) => void;
  onCompletePrepTraining?: (prepId: string, stageTitle: string, prepTitle: string) => void;
  onCompleteWealthMilestone?: (wealthId: string, stageTitle: string, wealthTitle: string) => void;
  onCompleteAdminPrep?: (prepId: string, title: string, xpReward: number) => Promise<void> | void;
  onRequestIdToken?: (forceRefresh?: boolean) => Promise<string | null>;
  onLaunchLiveJury: (config: LiveJuryLaunchConfig) => void;
  onOpenEloquence?: () => void;
}

export const InternshipsHub: React.FC<InternshipsHubProps> = ({
  life,
  learnerName,
  learnerAge,
  currentStageId,
  unlockedStageIds,
  completedWorkshopIds,
  completedTutorialStepIds,
  passedJuryStageIds,
  completedPrepTrainingIds = [],
  wealthMilestonesCompleted = [],
  initialTab = 'tutorial',
  founderUnlimited = false,
  onCompleteWorkshop,
  onCompleteTutorialStep,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
  onCompleteAdminPrep,
  onRequestIdToken,
  onLaunchLiveJury,
  onOpenEloquence,
}) => {
  const [internshipFilter, setInternshipFilter] = useState<
    'all' | 'observation' | 'pratique' | 'pro' | 'compatible'
  >('all');
  const stageOrderLookup: Record<string, number> = {};
  ACADEMIC_STAGES.forEach((st) => {
    stageOrderLookup[st.id] = st.order;
  });
  const effectiveStageOrder = Math.max(
    stageOrderLookup[currentStageId] || 1,
    ...unlockedStageIds.map((id) => stageOrderLookup[id] || 1)
  );
  const canAccessBeyond = effectiveStageOrder >= 9;
  const canAccessEloquence = effectiveStageOrder >= 5;

  const [hubTab, setHubTab] = useState<'tutorial' | 'aligned' | 'beyond' | 'admin_prep'>(() =>
    initialTab === 'beyond' && !canAccessBeyond ? 'aligned' : initialTab
  );
  const [activeStage, setActiveStage] = useState<AcademicStage | null>(null);
  const [activeMission, setActiveMission] = useState<BeyondMission | null>(null);
  const [responseText, setResponseText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rubricResult, setRubricResult] = useState<EvaluationRubricDisplayData | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showWordEditor, setShowWordEditor] = useState(false);

  const currentStageObj =
    ACADEMIC_STAGES.find((st) => st.id === currentStageId) || ACADEMIC_STAGES[0];
  const effectivePrepIds =
    completedPrepTrainingIds.length > 0
      ? completedPrepTrainingIds
      : life?.completedPrepTrainingIds || [];
  const effectiveWealthIds =
    wealthMilestonesCompleted.length > 0
      ? wealthMilestonesCompleted
      : life?.wealthMilestonesCompleted || [];

  const handleOpenWorkshop = (stage: AcademicStage) => {
    setActiveMission(null);
    setActiveStage(stage);
    setShowWordEditor(false);
    const archived = getSubmissionRecord('stage', stage.id);
    if (archived) {
      setResponseText(archived.submittedText);
      setFeedback(archived.feedback);
      setRubricResult(archived.rubric);
      setSubmittedAt(archived.submittedAt);
      return;
    }
    try {
      const saved = window.localStorage.getItem(`aehs_word_stage_${stage.id}`);
      setResponseText(saved || '');
    } catch {
      setResponseText('');
    }
    setFeedback(null);
    setRubricResult(null);
    setSubmittedAt(null);
  };

  const handleOpenMission = (mission: BeyondMission) => {
    setActiveStage(null);
    setActiveMission(mission);
    setShowWordEditor(false);
    const archived = getSubmissionRecord('mission', mission.id);
    if (archived) {
      setResponseText(archived.submittedText);
      setFeedback(archived.feedback);
      setRubricResult(archived.rubric);
      setSubmittedAt(archived.submittedAt);
      return;
    }
    try {
      const saved = window.localStorage.getItem(`aehs_word_mission_${mission.id}`);
      setResponseText(saved || '');
    } catch {
      setResponseText('');
    }
    setFeedback(null);
    setRubricResult(null);
    setSubmittedAt(null);
  };

  const activeTargetId = activeStage ? activeStage.workshop.id : activeMission?.id || '';
  const isActiveAlreadyValidated = Boolean(
    activeTargetId && completedWorkshopIds.includes(activeTargetId)
  );
  const isBlockedByPrep = Boolean(
    activeStage &&
      !isActiveAlreadyValidated &&
      !isStagePrepCompleted(activeStage.id, effectivePrepIds)
  );

  const activeDocDraftKey = activeStage
    ? `aehs_word_stage_${activeStage.id}`
    : activeMission
    ? `aehs_word_mission_${activeMission.id}`
    : '';
  const activeDocPageSpec = getDocumentPageSpec({
    stageId: activeStage?.id,
    stageOrder: activeStage?.order ?? 16,
    stageCategory: activeStage ? activeStage.category : 'carriere',
    kind: 'stage',
  });

  const submitReportCore = async (closeModalOnDone = false) => {
    if (
      (!activeStage && !activeMission) ||
      isActiveAlreadyValidated ||
      isBlockedByPrep ||
      !responseText.trim() ||
      loading
    ) {
      return;
    }

    setLoading(true);
    const targetId = activeStage ? activeStage.workshop.id : activeMission!.id;
    const targetTitle = activeStage ? activeStage.workshop.title : activeMission!.title;
    const targetStageTitle = activeStage ? activeStage.title : activeMission!.categoryLabel;
    const targetCategory = activeStage ? activeStage.category : 'carriere';
    const targetSituation = activeStage ? activeStage.workshop.situation : activeMission!.situation;
    const targetKeywords = activeStage
      ? activeStage.courses.flatMap((c) => c.keyTopics).slice(0, 6)
      : [];

    try {
      const res = await fetch('/api/workshop-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName,
          learnerAge,
          stageCategory: targetCategory,
          stageTitle: targetStageTitle,
          workshopTitle: targetTitle,
          situation: targetSituation,
          learnerResponse: responseText,
          expectedKeywords: targetKeywords,
        }),
      });
      const data = await res.json();
      if (res.status === 429) {
        setFeedback(
          data.error ||
            'Trop de demandes envoyées rapidement. Patientez quelques instants avant de réessayer.'
        );
        if (closeModalOnDone) {
          setShowWordEditor(false);
        }
        return;
      }
      const localCheck = evaluatePracticeDossier(
        responseText,
        learnerAge,
        targetKeywords,
        targetCategory,
        targetStageTitle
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
      const missingCriteria = Array.isArray(data.missingCriteria)
        ? data.missingCriteria
        : localCheck.missingCriteria;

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
        missingCriteria,
      };
      const finalFeedback = data.success && data.feedback ? data.feedback : localCheck.feedback;
      const nowIso = new Date().toISOString();

      setRubricResult(finalRubric);
      setFeedback(finalFeedback);
      setSubmittedAt(nowIso);
      saveSubmissionRecord({
        id: activeStage ? activeStage.id : activeMission!.id,
        kind: activeStage ? 'stage' : 'mission',
        title: targetTitle,
        stageTitle: targetStageTitle,
        submittedText: responseText,
        submittedAt: nowIso,
        feedback: finalFeedback,
        rubric: finalRubric,
      });
      void syncLearnerSubmission({
        kind: activeStage ? 'internship' : 'mission',
        refId: targetId,
        title: targetTitle,
        excerpt: responseText,
        scorePct,
        wordCount: finalRubric.wordCount || responseText.trim().split(/\s+/).filter(Boolean).length,
        version: 1,
        gradingSource: finalRubric.gradingSource || 'local',
        rubricSummary: finalRubric.calculationSummary,
      });
      if (passed) {
        onCompleteWorkshop(targetId, targetStageTitle);
      }
      if (closeModalOnDone) {
        setShowWordEditor(false);
      }
    } catch {
      const localEval = evaluatePracticeDossier(
        responseText,
        learnerAge,
        targetKeywords,
        targetCategory,
        targetStageTitle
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
      setRubricResult(localRubricData);
      setFeedback(localEval.feedback);
      setSubmittedAt(nowIso);
      saveSubmissionRecord({
        id: activeStage ? activeStage.id : activeMission!.id,
        kind: activeStage ? 'stage' : 'mission',
        title: targetTitle,
        stageTitle: targetStageTitle,
        submittedText: responseText,
        submittedAt: nowIso,
        feedback: localEval.feedback,
        rubric: localRubricData,
      });
      if (localEval.passed) {
        onCompleteWorkshop(targetId, targetStageTitle);
      }
      if (closeModalOnDone) {
        setShowWordEditor(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReportCore(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
              <Compass className="w-4 h-4" />
              <span>Projets Tutoriels, Stages Pratiques & Missions d’État · Atelier AEHS</span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Atelier des Stages, Projets Tutoriels & Soutenances
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Réalisez pas à pas le Projet Tutoriel de chaque palier (16 projets progressifs de la 1re Maternelle à la Vie Professionnelle), validez vos stages de terrain et explorez les Missions d’État.
            </p>
            <div className="mt-2 inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-[#B45309] dark:text-amber-200">
              <span>Stage simulé AEHS — environnement virtuel pédagogique (ne constitue pas une attestation de stage professionnel réel). Avancez à votre rythme.</span>
            </div>
          </div>
          {onOpenEloquence && (
            <button
              type="button"
              disabled={!canAccessEloquence}
              onClick={canAccessEloquence ? onOpenEloquence : undefined}
              title={
                canAccessEloquence
                  ? 'Atelier Éloquence, Politique & Crise'
                  : 'Débloqué au Palier 5 · 3e & 4e Primaire'
              }
              className={`px-4 py-2.5 border text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                canAccessEloquence
                  ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] border-transparent text-white cursor-pointer'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
              }`}
            >
              {canAccessEloquence ? (
                <Mic className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4 shrink-0" />
              )}
              <span>
                {canAccessEloquence
                  ? 'Atelier Éloquence, Politique & Crise'
                  : 'Éloquence & Crise (Palier 5 requis)'}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-3 border-t border-[#D9E1EC] dark:border-[#243146]">
          <button
            type="button"
            onClick={() => setHubTab('tutorial')}
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              hubTab === 'tutorial'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Projet Tutoriel (16 Paliers)</span>
          </button>
          <button
            type="button"
            onClick={() => setHubTab('aligned')}
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              hubTab === 'aligned'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
            }`}
          >
            Stages & Projets du Parcours
          </button>
          <button
            type="button"
            disabled={!canAccessBeyond}
            onClick={canAccessBeyond ? () => setHubTab('beyond') : undefined}
            title={
              canAccessBeyond
                ? 'Missions d’État hors classe'
                : 'Débloqué au Palier 9 · 5e & 6e Humanités'
            }
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              !canAccessBeyond
                ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] cursor-not-allowed opacity-75'
                : hubTab === 'beyond'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] cursor-pointer'
            }`}
          >
            {canAccessBeyond ? (
              <Globe className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              Missions d’État{canAccessBeyond ? ' (Hors programme)' : ' (Palier 9 requis)'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setHubTab('admin_prep')}
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              hubTab === 'admin_prep'
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Prépa &amp; Carrière Admin</span>
          </button>
        </div>
        <div className="mt-3 pt-3 border-t border-[#E6ECF3] dark:border-[#1E2A3D] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
          {(() => {
            const currentOrder =
              ACADEMIC_STAGES.find((s) => s.id === currentStageId)?.order || 1;
            const formProg = loadFormationProgress(auth.currentUser?.uid || 'guest');
            const elig = InternshipCareerEngine.evaluateEligibility(currentOrder, formProg);
            return (
              <>
                <span>
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">Passeport AEHS :</strong>{' '}
                  {elig.eligibleRealExternal
                    ? 'Éligible stage simulé avancé & dossier externe partenaire'
                    : elig.eligibleSimulated
                    ? 'Stages simulés encadrés ouverts (non présentés comme emploi réel)'
                    : 'En préparation — ' + elig.nextStepHint}
                </span>
                <span className="tabular-nums font-medium text-[#0F4C81] dark:text-[#38BDF8]">
                  {elig.completedPillars} pôle{elig.completedPillars > 1 ? 's' : ''} validé{elig.completedPillars > 1 ? 's' : ''} · {elig.verifiedProofs} preuve{elig.verifiedProofs > 1 ? 's' : ''}
                </span>
              </>
            );
          })()}
        </div>
      </div>

      {hubTab === 'admin_prep' ? (
        <AdminPrepAndRecruitmentPanel
          life={
            life ||
            ({
              learnerName,
              age: learnerAge,
              currentStageId,
              unlockedStageIds,
              completedWorkshopIds,
              completedCourseIds: [],
              completedPracticeIds: [],
              completedSessionIds: [],
              passedJuryStageIds,
              completedPrepTrainingIds: effectivePrepIds,
              skills: { langage: 20, logique: 20, economie: 15, social: 15 },
              journal: [],
            } as unknown as VirtualLifeState)
          }
          founderUnlimited={founderUnlimited}
          onCompleteAdminPrep={
            onCompleteAdminPrep ||
            ((prepId, title) => {
              onCompletePrepTraining?.(prepId, 'Préparation Administration', title);
            })
          }
          onRequestIdToken={onRequestIdToken}
        />
      ) : hubTab === 'tutorial' ? (
        <TutorialProjectHub
          life={life}
          learnerName={learnerName}
          learnerAge={learnerAge}
          currentStageId={currentStageId}
          unlockedStageIds={unlockedStageIds}
          completedTutorialStepIds={completedTutorialStepIds}
          completedPrepTrainingIds={effectivePrepIds}
          wealthMilestonesCompleted={effectiveWealthIds}
          onCompleteTutorialStep={onCompleteTutorialStep}
          onCompletePrepTraining={onCompletePrepTraining}
          onCompleteWealthMilestone={onCompleteWealthMilestone}
        />
      ) : hubTab === 'aligned' ? (
        <div className="space-y-4">
          {onCompletePrepTraining && (
            <WealthAndPrepTrainingPanel
              stageId={currentStageObj.id}
              stageTitle={currentStageObj.title}
              completedPrepTrainingIds={effectivePrepIds}
              wealthMilestonesCompleted={effectiveWealthIds}
              onCompletePrepTraining={onCompletePrepTraining}
              onCompleteWealthMilestone={onCompleteWealthMilestone}
            />
          )}

          {/* Sub-Filters */}
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              <SlidersHorizontal className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Filtrer par expérience académique :</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'Tous les stages (16)' },
                { id: 'observation', label: 'Stages d’observation (Maternelle/Primaire)' },
                { id: 'pratique', label: 'Pratiques professionnelles (PME/Ateliers)' },
                { id: 'pro', label: 'Stages professionnels (L1–Doctorat)' },
                { id: 'compatible', label: 'Compétences compatibles' },
              ].map((filterItem) => {
                const active = internshipFilter === filterItem.id;
                return (
                  <button
                    key={filterItem.id}
                    type="button"
                    onClick={() => setInternshipFilter(filterItem.id as any)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {filterItem.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ACADEMIC_STAGES.filter((stage) => {
              const req = STAGE_WORKSHOP_REQUIREMENTS[stage.id];
              const fallbackLife = life || ({
                currentStageId,
                unlockedStageIds,
                skills: { langage: 20, logique: 20, economie: 10, social: 15 },
                completedPracticeIds: [],
                completedWorkshopIds,
              } as unknown as VirtualLifeState);
              const compat = req
                ? checkCompetencyCompatibility(req, fallbackLife, stage)
                : { compatible: true };

              if (internshipFilter === 'observation') return req?.category === 'stage_observation';
              if (internshipFilter === 'pratique') return req?.category === 'pratique_pro';
              if (internshipFilter === 'pro') return req?.category === 'stage_pro';
              if (internshipFilter === 'compatible') return compat.compatible;
              return true;
            }).map((stage) => {
              const req = STAGE_WORKSHOP_REQUIREMENTS[stage.id];
              const fallbackLife = life || ({
                currentStageId,
                unlockedStageIds,
                skills: { langage: 20, logique: 20, economie: 10, social: 15 },
                completedPracticeIds: [],
                completedWorkshopIds,
              } as unknown as VirtualLifeState);
              const compat = req
                ? checkCompetencyCompatibility(req, fallbackLife, stage)
                : {
                    compatible: true,
                    pct: 100,
                    missingRequirements: [],
                    missingSkills: [],
                    humbleProposal: '',
                    domain: 'Général',
                  };

              const isUnlocked = unlockedStageIds.includes(stage.id);
              const isCompetencyReady = compat.compatible;
              const canParticipate = isUnlocked && isCompetencyReady;
              const isDone = completedWorkshopIds.includes(stage.workshop.id);
              const isJuryDone = passedJuryStageIds.includes(stage.id);

              return (
                <div
                  key={stage.id}
                  className={`rounded-xl p-5 border flex flex-col justify-between space-y-4 transition-all ${
                    isDone
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800'
                      : canParticipate
                      ? 'bg-white dark:bg-[#111927] border-[#0F4C81]/35 dark:border-[#38BDF8]/35 shadow-xs'
                      : 'bg-[#EFF3F8]/80 dark:bg-[#0B111B]/60 border-[#D9E1EC] dark:border-[#243146] opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                            req?.category === 'stage_observation'
                              ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] border-[#0F4C81]/25'
                              : req?.category === 'pratique_pro'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              : 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] border-[#0F4C81]/25'
                          }`}
                        >
                          {req?.category === 'stage_observation'
                            ? 'Stage d’Observation'
                            : req?.category === 'pratique_pro'
                            ? 'Pratique Professionnelle'
                            : 'Stage Professionnel'}
                        </span>
                        <span className="text-[#475569] dark:text-[#94A3B8] font-medium">
                          {stage.ageLabel}
                        </span>
                      </div>

                      {isDone ? (
                        <span className="text-[#047857] dark:text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accompli
                        </span>
                      ) : !isUnlocked ? (
                        <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1 shrink-0">
                          <Lock className="w-3.5 h-3.5" /> Classe fermée
                        </span>
                      ) : !isCompetencyReady ? (
                        <span className="text-[#B45309] dark:text-amber-400 font-semibold flex items-center gap-1 shrink-0 text-[11px] tabular-nums">
                          <Lock className="w-3.5 h-3.5" /> Compétences à consolider ({compat.pct}%)
                        </span>
                      ) : (
                        <span className="text-[#047857] dark:text-emerald-400 font-bold flex items-center gap-1 shrink-0 text-[11px]">
                          <Sparkles className="w-3.5 h-3.5" /> Compatible & Disponible
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {stage.workshop.title}
                      </h3>
                      <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] mt-0.5">
                        Domaine : {req?.domain || stage.workshop.location}
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed mt-1">
                        {stage.workshop.description}
                      </p>
                    </div>

                    {!isCompetencyReady ? (
                      <div className="p-3 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg space-y-1.5 text-xs">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#B45309] dark:text-amber-200">
                          <span>Jauge d’adéquation :</span>
                          <span className="font-mono tabular-nums">{compat.pct}%</span>
                        </div>
                        <div className="h-1.5 bg-amber-200 dark:bg-amber-900/60 rounded-md overflow-hidden">
                          <div
                            className="h-full bg-[#B45309] rounded-md transition-all"
                            style={{ width: `${compat.pct}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed">
                          <strong>Accès protégé : </strong>
                          {compat.missingRequirements.length > 0
                            ? `Prérequis à consolider : ${compat.missingRequirements.join(' · ')}.`
                            : `Consolidez vos cours fondamentaux de ${stage.title}.`}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg space-y-1 text-xs text-emerald-900 dark:text-emerald-200">
                        <div className="font-bold flex items-center gap-1.5 text-[11px]">
                          <Award className="w-3.5 h-3.5 text-[#047857]" />
                          <span>Profil compatible validé en toute humilité</span>
                        </div>
                        <p className="text-[11px] leading-relaxed italic">
                          « {compat.humbleProposal} »
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#475569] dark:text-[#94A3B8] truncate max-w-[200px]">
                      {stage.title}
                    </span>
                    <div className="flex items-center gap-2">
                      {isUnlocked && (() => {
                        const stageTut = TUTORIAL_PROJECTS.find((p) => p.stageId === stage.id);
                        const stageTutDone =
                          !stageTut ||
                          stageTut.steps.every((st) => completedTutorialStepIds.includes(st.id));
                        const juryLockedByStep3 = !isDone || !stageTutDone;
                        const canOpenJury = isJuryDone || !juryLockedByStep3;
                        return (
                          <button
                            type="button"
                            disabled={!canOpenJury}
                            onClick={
                              canOpenJury
                                ? () =>
                                    onLaunchLiveJury({
                                      id: stage.id,
                                      category: stage.category,
                                      stageTitle: stage.title,
                                      juryTitle:
                                        stage.juryTitle || `Soutenance Officielle — ${stage.title}`,
                                      topicPrompt:
                                        stage.juryTopicPrompt ||
                                        `Défense orale pratique sur : ${stage.workshop.title}`,
                                    })
                                : undefined
                            }
                            title={
                              isJuryDone
                                ? 'Consulter l’archive en lecture seule de votre soutenance'
                                : juryLockedByStep3
                                ? 'Terminez d’abord le stage ET le projet tutoriel de cette classe'
                                : 'Passer la soutenance officielle devant les 3 membres du Jury IA'
                            }
                            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                              isJuryDone
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[#047857] dark:text-emerald-300 cursor-pointer'
                                : canOpenJury
                                ? 'bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                                : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] cursor-not-allowed opacity-70'
                            }`}
                          >
                            {isJuryDone ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Archive Jury</span>
                              </>
                            ) : canOpenJury ? (
                              <>
                                <Users className="w-3.5 h-3.5" />
                                <span>Jury IA</span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Jury (Finir 3)</span>
                              </>
                            )}
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        onClick={() => handleOpenWorkshop(stage)}
                        disabled={!canParticipate}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          !canParticipate
                            ? 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] cursor-not-allowed'
                            : isDone
                            ? 'bg-[#0F172A] dark:bg-[#182235] hover:opacity-90 text-white'
                            : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white'
                        }`}
                      >
                        {!isCompetencyReady
                          ? `Compétences requises (${compat.pct}%)`
                          : isDone
                          ? 'Voir rapport & note'
                          : 'Participer au stage'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : canAccessBeyond ? (
        <div className="space-y-4">
          <div className="p-4 bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 rounded-xl text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
            <strong>Missions d’État & Haute Immersion :</strong> Ces stages d’immersion de haut rang (Banque Centrale, ZLECAf, M&A, Cyber-souveraineté, Thèse Doctorale) sont débloqués à partir des Humanités (Palier 9).
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BEYOND_CLASS_MISSIONS.map((mission) => {
              const isDone = completedWorkshopIds.includes(mission.id);
              const isJuryDone = passedJuryStageIds.includes(mission.id);

              return (
                <div
                  key={mission.id}
                  className={`rounded-xl p-5 border flex flex-col justify-between space-y-4 ${
                    isDone
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800'
                      : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-[#0F4C81] dark:text-[#38BDF8] font-semibold truncate">
                        {mission.categoryLabel}
                      </span>
                      <span className="font-mono text-[#475569] dark:text-[#94A3B8] shrink-0">{mission.difficulty}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">{mission.title}</h3>
                    <div className="text-xs text-[#475569] dark:text-[#94A3B8] font-medium">{mission.institution}</div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{mission.description}</p>
                  </div>

                  <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] flex flex-wrap items-center justify-between gap-2">
                    {isDone ? (
                      <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mission validée
                      </span>
                    ) : (
                      <span className="text-xs text-[#475569] dark:text-[#94A3B8]">Accès libre</span>
                    )}

                    <div className="flex items-center gap-2">
                      {mission.supportsLiveJury && (
                        <button
                          type="button"
                          onClick={() =>
                            onLaunchLiveJury({
                              id: mission.id,
                              category: 'carriere',
                              stageTitle: mission.categoryLabel,
                              juryTitle: `Jury Suprême — ${mission.title}`,
                              topicPrompt: mission.situation,
                            })
                          }
                          className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                            isJuryDone
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[#047857] dark:text-emerald-300'
                              : 'bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>{isJuryDone ? 'Défense réussie' : 'Défense Orale Direct'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenMission(mission)}
                        className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isDone ? 'Voir rapport & note' : 'Ouvrir mission'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
            <Lock className="w-4 h-4 text-[#B45309]" />
            <span>Missions d’État verrouillées avant le Palier 9</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Progressez dans vos classes actuelles et vos stages alignés pour débloquer les missions de haute gouvernance (Banque Centrale, ZLECAf, M&A, Thèse Doctorale) au Palier 9 · 5e & 6e Humanités.
          </p>
        </div>
      )}

      {/* Modal for Workshop OR Beyond-Class Mission */}
      {(activeStage || activeMission) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B111B]/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between">
              <div>
                <div className="text-xs text-[#0F4C81] dark:text-[#38BDF8] font-medium">
                  {activeStage ? activeStage.workshop.location : activeMission?.institution}
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeStage ? activeStage.workshop.title : activeMission?.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveStage(null);
                  setActiveMission(null);
                }}
                className="p-2 text-[#475569] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4 space-y-2">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Contexte & Enjeu Réel</div>
                <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {activeStage ? activeStage.workshop.situation : activeMission?.situation}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Livrables & Étapes</div>
                <ul className="space-y-2">
                  {(activeStage ? activeStage.workshop.tasks : activeMission?.deliverables || []).map(
                    (task, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-white dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-lg p-3"
                      >
                        <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">{idx + 1}.</span>
                        <span>{task}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              {isBlockedByPrep && activeStage && (
                <div className="space-y-3">
                  <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                    <div>
                      <strong>Séance de pré-entraînement obligatoire requise :</strong> validez d’abord les 3 drills guidés + l’audit d’anomalie de {activeStage.title} ci-dessous avant de soumettre votre dossier de stage.
                    </div>
                  </div>
                  {onCompletePrepTraining && (
                    <WealthAndPrepTrainingPanel
                      stageId={activeStage.id}
                      stageTitle={activeStage.title}
                      completedPrepTrainingIds={effectivePrepIds}
                      wealthMilestonesCompleted={effectiveWealthIds}
                      onCompletePrepTraining={onCompletePrepTraining}
                      compactMode
                    />
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3">
                {isActiveAlreadyValidated && (
                  <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                    <span>
                      Ce dossier a déjà été validé et confirmé dans votre parcours (consultation en lecture seule · nouvelle validation verrouillée).
                    </span>
                  </div>
                )}

                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeStage
                    ? activeStage.workshop.reflectionPrompt
                    : activeMission?.reflectionPrompt}
                </label>
                <WordDocumentTriggerCard
                  title={
                    activeStage
                      ? `Rapport de Stage — ${activeStage.workshop.title}`
                      : `Note Stratégique — ${activeMission?.title || 'Mission'}`
                  }
                  value={responseText}
                  pageSpec={activeDocPageSpec}
                  disabled={isBlockedByPrep}
                  locked={isActiveAlreadyValidated}
                  lockedLabel="Dossier déjà validé et confirmé (lecture seule)."
                  onOpen={() => setShowWordEditor(true)}
                />
                <WordDocumentModal
                  isOpen={showWordEditor}
                  onClose={() => setShowWordEditor(false)}
                  documentTitle={
                    activeStage
                      ? `Rapport de Stage — ${activeStage.workshop.title}`
                      : `Note Stratégique — ${activeMission?.title || 'Mission'}`
                  }
                  subtitle={
                    activeStage
                      ? activeStage.title
                      : activeMission?.institution || activeMission?.categoryLabel
                  }
                  promptText={
                    activeStage
                      ? activeStage.workshop.reflectionPrompt
                      : activeMission?.reflectionPrompt || ''
                  }
                  learnerName={learnerName}
                  stageTitle={
                    activeStage
                      ? activeStage.title
                      : activeMission?.categoryLabel || 'Carrière & Leadership'
                  }
                  pageSpec={activeDocPageSpec}
                  value={responseText}
                  onChange={setResponseText}
                  onSubmit={() => {
                    void submitReportCore(true);
                  }}
                  submitLabel="Soumettre mon dossier"
                  submitting={loading}
                  readOnly={isActiveAlreadyValidated}
                  draftKey={activeDocDraftKey}
                />

                {feedback && rubricResult && (
                  <div className="space-y-1.5">
                    {submittedAt && (
                      <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                        Dossier archivé le {formatSubmissionDate(submittedAt)} · consultable à tout moment via le document Word ci-dessus.
                      </div>
                    )}
                    <EvaluationRubricCard
                      title={`Évaluation Rigoureuse du Jury AEHS (Seuil ≥ ${rubricResult.thresholdPct ?? 75} %)`}
                      feedback={feedback}
                      rubric={rubricResult}
                    />
                  </div>
                )}
                {feedback && !rubricResult && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                    {feedback}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveStage(null);
                      setActiveMission(null);
                    }}
                    className="px-4 py-2 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Fermer
                  </button>
                  <button
                    type="submit"
                    disabled={isActiveAlreadyValidated || isBlockedByPrep || loading || !responseText.trim()}
                    className={`px-5 py-2.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 ${
                      isActiveAlreadyValidated
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border border-emerald-400 cursor-not-allowed'
                        : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white cursor-pointer'
                    }`}
                  >
                    {isActiveAlreadyValidated ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                    <span>
                      {isActiveAlreadyValidated
                        ? 'Dossier déjà validé (verrouillé)'
                        : isBlockedByPrep
                        ? 'Pré-entraînement requis'
                        : loading
                        ? 'Évaluation stricte...'
                        : 'Soumettre mon dossier'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
