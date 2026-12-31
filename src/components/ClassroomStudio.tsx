import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AcademicStage, Course } from '../data/curriculumData';
import { LessonExercise } from '../data/curriculumTypes';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';
import { ScratchpadCalculator } from './ScratchpadCalculator';
import { CourseNotebookPanel } from './CourseNotebookPanel';
import { CourseVisualCard } from './CourseVisualCard';
import { VoiceMicButton } from './VoiceMicButton';
import { useI18n } from '../contexts/I18nContext';
import { getDetailedLectureNotes } from '../utils/lectureNotesProvider';
import { generateVariableExercises } from '../utils/variableExercises';
import { formatFocusDuration, formatFrenchCount } from '../utils/frenchGrammar';
import { buildBalancedOptions } from '../utils/mcqFairness';
import {
  deduplicateExercises,
  normalizeExerciseQuestionKey,
} from '../utils/exerciseBankGenerator';
import {
  computeAdaptiveEssentialCount,
  getCourseMasteryRate,
  inferCompetencyTag,
  loadCourseQuestionMemory,
  rankPoolAntiRepetition,
  recordQuestionAttempt,
  trackQuestionEvalMetric,
  trackRemediationOutcomeMetric,
  trackSatisfactionPulse,
  trackSessionCompleteMetric,
  trackSessionStartMetric,
  trackTutorCallMetric,
  tryDeterministicEvaluation,
  type CourseQuestionMemory,
  type SatisfactionPulse,
} from '../utils/adaptiveLearningEngine';
import {
  detectTutorSituation,
  inferCognitiveDimension,
} from '../utils/cognitiveDimensions';
import { WealthAndPrepTrainingPanel } from './WealthAndPrepTrainingPanel';
import {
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
import { shuffleLessonExerciseWithBag } from '../engine/assessmentEngineV2';
import { inferMisconceptionId, getMisconceptionMeta } from '../engine/errorTaxonomy';
import { recordErrorAttemptLocal } from '../utils/tutorDiagnostics';
import { evaluateMasteryStatus } from '../utils/competencyMasteryEngine';
import {
  recordLearnerAttempt,
  syncCompetencyProgress,
  syncLearnerSubmission,
} from '../utils/learnerRecordSync';
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  BookOpen,
  Send,
  Calculator,
  Sparkles,
  Moon,
  Plus,
  Minus,
  RotateCcw,
  Volume2,
  Square,
  Briefcase,
  HelpCircle,
  Lock,
  AlertTriangle,
  Check,
  ChevronRight,
  ChevronLeft,
  ListChecks,
  GraduationCap,
  Flame,
  Layers,
  BookMarked,
  Keyboard,
  ShieldAlert,
  Target,
  X,
  Share2,
  NotebookPen,
  ShieldCheck,
} from 'lucide-react';
import { shareCourseProgressOnWhatsApp } from '../utils/whatsappShare';
import { QuizInteractive3DStage } from './spatial/QuizInteractive3DStage';

import {
  ConfidenceLevel,
  CurriculumEnrichment,
  LearningTrack,
  MasteryStatus,
  NotebookNote,
  StageIntuitionRecord,
} from '../types/virtualLife';
import {
  buildChatStorageKey,
  clearChatThread,
  loadSavedChatThread,
  saveChatThread,
} from '../utils/chatAutoSave';
import { getRealTimeClockSummary } from '../utils/realTimeCalendar';
import { buildSpiralSessionPlan, getStrategyEncouragement, SpiralMicroStep } from '../utils/spiralEngine';
import { searchContextualDictionary } from '../data/contextualDictionary';

type ProgrammedDifficultyTier =
  | 'Découverte'
  | 'Entraînement'
  | 'Application'
  | 'Maîtrise'
  | 'Expertise';

interface ManualEvalResult {
  passed: boolean;
  scorePct: number;
  feedback: string;
  levelCriterion?: string;
  passThreshold?: number;
  reasoningSteps?: string | string[];
  error?: string;
}

interface PersistedSessionDrillState {
  courseReadConfirmed: boolean;
  practiceRoundSeed: number;
  drillAnswers: Record<number, number>;
  drillSubmitted: Record<number, boolean>;
  drillConfidence: Record<number, ConfidenceLevel>;
  drillInputMode: Record<number, 'manual' | 'qcm'>;
  drillManualText: Record<number, string>;
  drillManualPassed: Record<number, boolean>;
  activeDrillIdx: number;
  seenQuestionKeys: string[];
}

function getSessionDrillStorageKey(courseId: string, sessionId: string): string {
  return `aehs_session_drill_v1_${courseId}_${sessionId}`;
}

function loadSessionDrillState(
  courseId: string,
  sessionId: string
): PersistedSessionDrillState {
  try {
    const raw = window.localStorage.getItem(getSessionDrillStorageKey(courseId, sessionId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedSessionDrillState>;
      return {
        courseReadConfirmed: Boolean(parsed.courseReadConfirmed),
        practiceRoundSeed:
          typeof parsed.practiceRoundSeed === 'number' && parsed.practiceRoundSeed >= 0
            ? Math.floor(parsed.practiceRoundSeed)
            : 0,
        drillAnswers:
          parsed.drillAnswers && typeof parsed.drillAnswers === 'object'
            ? parsed.drillAnswers
            : {},
        drillSubmitted:
          parsed.drillSubmitted && typeof parsed.drillSubmitted === 'object'
            ? parsed.drillSubmitted
            : {},
        drillConfidence:
          parsed.drillConfidence && typeof parsed.drillConfidence === 'object'
            ? parsed.drillConfidence
            : {},
        drillInputMode:
          parsed.drillInputMode && typeof parsed.drillInputMode === 'object'
            ? parsed.drillInputMode
            : {},
        drillManualText:
          parsed.drillManualText && typeof parsed.drillManualText === 'object'
            ? parsed.drillManualText
            : {},
        drillManualPassed:
          parsed.drillManualPassed && typeof parsed.drillManualPassed === 'object'
            ? parsed.drillManualPassed
            : {},
        activeDrillIdx:
          typeof parsed.activeDrillIdx === 'number' && parsed.activeDrillIdx >= 0
            ? Math.floor(parsed.activeDrillIdx)
            : 0,
        seenQuestionKeys: Array.isArray(parsed.seenQuestionKeys)
          ? parsed.seenQuestionKeys.filter((k): k is string => typeof k === 'string')
          : [],
      };
    }
  } catch {
    // Ignore localStorage parse/access issues
  }
  return {
    courseReadConfirmed: false,
    practiceRoundSeed: 0,
    drillAnswers: {},
    drillSubmitted: {},
    drillConfidence: {},
    drillInputMode: {},
    drillManualText: {},
    drillManualPassed: {},
    activeDrillIdx: 0,
    seenQuestionKeys: [],
  };
}

function computeProgrammedDifficultyTier(params: {
  learningTrack?: LearningTrack;
  masteryStatus?: MasteryStatus;
  initialDiagnosticScore?: number;
  roundSeed: number;
  sessionIdx: number;
}): ProgrammedDifficultyTier {
  const tiers: ProgrammedDifficultyTier[] = [
    'Découverte',
    'Entraînement',
    'Application',
    'Maîtrise',
    'Expertise',
  ];
  let level = 2; // 'Application' par défaut
  if (params.learningTrack === 'renforce') level = 0;
  else if (params.learningTrack === 'accelere') level = 3;
  else if (typeof params.initialDiagnosticScore === 'number') {
    if (params.initialDiagnosticScore < 45) level = 0;
    else if (params.initialDiagnosticScore < 65) level = 1;
    else if (params.initialDiagnosticScore >= 85) level = 3;
  }

  if (params.masteryStatus === 'maitrise') level = Math.max(level, 3);
  if (params.masteryStatus === 'memorie_durable') level = 4;

  // Escalade progressive d'un cran à mesure des séries et des séances
  const progressionBonus = Math.min(2, params.roundSeed + (params.sessionIdx >= 2 ? 1 : 0));
  const finalIdx = Math.min(tiers.length - 1, Math.max(0, level + (params.roundSeed > 0 ? progressionBonus : 0)));
  return tiers[finalIdx];
}

interface ClassroomStudioProps {
  stage: AcademicStage;
  course: Course;
  learnerName: string;
  learnerAge: number;
  dailyEnergy: number;
  timeZone?: string;
  completedSessionIds: string[];
  initialSessionIdx?: number;
  initialStudyTab?: 'plan' | 'cours';
  autoOpenCamera?: boolean;
  isPracticeDone?: boolean;
  isCourseDone?: boolean;
  learningTrack?: LearningTrack;
  initialDiagnosticScore?: number;
  masteryStatus?: MasteryStatus;
  appliedEnrichments?: CurriculumEnrichment[];
  canOpenEnterprise?: boolean;
  enterpriseLockLabel?: string;
  completedPrepTrainingIds?: string[];
  wealthMilestonesCompleted?: string[];
  isMandatoryRevision?: boolean;
  mandatoryFailureCount?: number;
  isPreviousStageReview?: boolean;
  onConfirmMandatoryRevision?: () => void;
  onCompleteSession: (
    course: Course,
    sessionId: string,
    durationHours: number,
    meta?: {
      focusActive?: boolean;
      confidenceSummary?: { highConfidenceMistakes: number; unsureCount: number };
    }
  ) => void;
  onFocusReward?: (xpDelta: number, reason: string) => void;
  onFocusPenalty?: (coinsDelta: number, energyDelta: number, reason: string) => void;
  onCompletePractice?: (courseId: string) => void;
  onCompletePrepTraining?: (prepId: string, stageTitle: string, prepTitle: string) => void;
  onCompleteWealthMilestone?: (wealthId: string, stageTitle: string, wealthTitle: string) => void;
  onOpenEnterpriseSimulator?: () => void;
  notebookNotes?: NotebookNote[];
  onSaveNotes?: (nextNotes: NotebookNote[]) => void;
  stageIntuitionRecord?: StageIntuitionRecord;
  onBack: () => void;
}

export const ClassroomStudio: React.FC<ClassroomStudioProps> = ({
  stage,
  course,
  learnerName,
  learnerAge,
  dailyEnergy,
  timeZone,
  completedSessionIds,
  initialSessionIdx,
  initialStudyTab,
  isPracticeDone = false,
  isCourseDone = false,
  learningTrack,
  initialDiagnosticScore,
  masteryStatus = 'en_cours',
  appliedEnrichments = [],
  canOpenEnterprise = true,
  enterpriseLockLabel,
  completedPrepTrainingIds = [],
  wealthMilestonesCompleted = [],
  isMandatoryRevision = false,
  mandatoryFailureCount = 0,
  isPreviousStageReview = false,
  onConfirmMandatoryRevision,
  onCompleteSession,
  onFocusReward,
  onFocusPenalty,
  onCompletePractice,
  onCompletePrepTraining,
  onCompleteWealthMilestone,
  onOpenEnterpriseSimulator,
  notebookNotes = [],
  onSaveNotes,
  stageIntuitionRecord,
  onBack,
}) => {
  const { t } = useI18n();
  const firstUnfinishedIdx = course.sessions.findIndex(
    (s) => !completedSessionIds.includes(s.id)
  );
  const maxUnlockedSessionIdx =
    isPreviousStageReview || firstUnfinishedIdx === -1
      ? Math.max(0, course.sessions.length - 1)
      : firstUnfinishedIdx;

  const [activeSessionIdx, setActiveSessionIdx] = useState<number>(() => {
    if (
      initialSessionIdx !== undefined &&
      initialSessionIdx >= 0 &&
      initialSessionIdx < course.sessions.length
    ) {
      return Math.min(initialSessionIdx, maxUnlockedSessionIdx);
    }
    return firstUnfinishedIdx >= 0 ? firstUnfinishedIdx : 0;
  });

  useEffect(() => {
    if (
      initialSessionIdx !== undefined &&
      initialSessionIdx >= 0 &&
      initialSessionIdx < course.sessions.length
    ) {
      setActiveSessionIdx(Math.min(initialSessionIdx, maxUnlockedSessionIdx));
    }
  }, [initialSessionIdx, course.id, maxUnlockedSessionIdx]);

  // Persistent interactive scratchpad & calculator + course notebook panel state
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);
  const [isNotebookOpen, setIsNotebookOpen] = useState(false);

  // Tabs: 'plan' (Plan complet du cours), 'cours' (Manuel & Notes), 'exercices' (Série 6+ exercices), 'simulateur' (Pratique)
  const [studyTab, setStudyTab] = useState<'plan' | 'cours' | 'exercices' | 'simulateur'>(() => {
    if (initialStudyTab) return initialStudyTab;
    return initialSessionIdx !== undefined ? 'cours' : 'plan';
  });
  const [readingFontSize, setReadingFontSize] = useState<'normal' | 'large' | 'xlarge'>('normal');

  // Mode Focus démarre automatiquement dès l'entrée dans le cours
  const [focusMode, setFocusMode] = useState(true);
  const [focusPaused, setFocusPaused] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);
  const [distractionCount, setDistractionCount] = useState(0);
  const [focusBonusActive, setFocusBonusActive] = useState(true);
  const [focusNotice, setFocusNotice] = useState<{ kind: 'reward' | 'penalty' | 'info'; text: string } | null>({
    kind: 'info',
    text: 'Mode Focus démarré automatiquement dès votre entrée dans le cours.',
  });
  const lastBonusTickRef = useRef(0);
  const distractionRef = useRef(0);
  const focusSecondsRef = useRef(0);
  const studyTabsTopRef = useRef<HTMLDivElement | null>(null);
  const lectureSection0Ref = useRef<HTMLDivElement | null>(null);
  const lecturePitfallsRef = useRef<HTMLDivElement | null>(null);
  const [selectedSpiralStep, setSelectedSpiralStep] = useState<SpiralMicroStep | null>(null);
  const [showSpiralDetails, setShowSpiralDetails] = useState(false);
  const [readingGateNotice, setReadingGateNotice] = useState<string | null>(null);
  const [step7Loading, setStep7Loading] = useState(false);
  const [step7Report, setStep7Report] = useState<{
    passed: boolean;
    scoreOn20: number;
    steps: {
      verdict: string;
      competenceAndBloom: string;
      ruleAndSource: string;
      detailedDemonstration: string;
      errorDiagnosis: string;
      alternativeMethod: string;
      consolidationExercise: string;
    };
    enterpriseTransferTip: string;
  } | null>(null);
  const [dictOpen, setDictOpen] = useState(false);
  const [dictQuery, setDictQuery] = useState('');
  const [contestSubmitting, setContestSubmitting] = useState(false);
  const [contestReason, setContestReason] = useState('');
  const [contestTicketId, setContestTicketId] = useState<string | null>(null);
  const [contestError, setContestError] = useState<string | null>(null);
  const [drillDiagLoading, setDrillDiagLoading] = useState(false);
  const [drillDiagnosisMap, setDrillDiagnosisMap] = useState<
    Record<
      number,
      {
        misconceptionId: string;
        understoodWell: string;
        detectedMisconception: string;
        correctRuleAndExample: string;
        offlineStaticFallback?: boolean;
      }
    >
  >({});
  const [feynmanDraft, setFeynmanDraft] = useState<string>('');

  useEffect(() => {
    focusSecondsRef.current = focusSeconds;
  }, [focusSeconds]);

  useEffect(() => {
    if (!focusMode || focusPaused) return;
    const id = window.setInterval(() => {
      setFocusSeconds((s) => {
        const next = s + 1;
        // Bonus réel toutes les 120 secondes continues sans distraction
        if (focusBonusActive && next > 0 && next % 120 === 0 && lastBonusTickRef.current !== next) {
          lastBonusTickRef.current = next;
          setFocusNotice({
            kind: 'reward',
            text: `Mode Focus récompensé : +5 XP pour ${Math.floor(next / 60)} min de concentration continue !`,
          });
          onFocusReward?.(5, `Mode Focus continu (${Math.floor(next / 60)} min) sur ${course.name}`);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusMode, focusPaused, focusBonusActive, onFocusReward, course.name]);

  // Détection de changement d'onglet / distraction pendant le Mode Focus
  useEffect(() => {
    if (!focusMode || focusPaused) return;
    const handleVisibility = () => {
      if (document.hidden) {
        distractionRef.current += 1;
        const count = distractionRef.current;
        setDistractionCount(count);
        if (count === 1) {
          setFocusNotice({
            kind: 'penalty',
            text: 'Attention (1/2 distraction) : quitter cet onglet en Mode Focus met votre bonus (+25% XP) en danger.',
          });
        } else if (count >= 2 && focusBonusActive) {
          setFocusBonusActive(false);
          setFocusNotice({
            kind: 'penalty',
            text: 'Bonus Mode Focus annulé (2 distractions) : pénalité appliquée (-5% énergie).',
          });
          onFocusPenalty?.(
            0,
            5,
            `Distractions répétées en Mode Focus (${count} sorties d’onglet) dans ${course.name}`
          );
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [focusMode, focusPaused, focusBonusActive, onFocusPenalty, course.name]);

  const activeSession = course.sessions[activeSessionIdx] || course.sessions[0];
  const isCourseCompletelyDone =
    isCourseDone ||
    (course.sessions.length > 0 &&
      course.sessions.every((s) => completedSessionIds.includes(s.id)));
  const isSessionDone =
    isCourseCompletelyDone || completedSessionIds.includes(activeSession.id);

  // État persisté par séance (empêche de recommencer les exercices à 0 et conserve la confirmation de lecture)
  const initialSessionDrill = loadSessionDrillState(course.id, activeSession.id);
  const [courseReadConfirmed, setCourseReadConfirmed] = useState<boolean>(
    isSessionDone ? true : initialSessionDrill.courseReadConfirmed
  );
  const isReadingConfirmed = courseReadConfirmed || isSessionDone;
  const [practiceRoundSeed, setPracticeRoundSeed] = useState<number>(
    initialSessionDrill.practiceRoundSeed
  );
  const [drillAnswers, setDrillAnswers] = useState<Record<number, number>>(
    initialSessionDrill.drillAnswers
  );
  const [drillSubmitted, setDrillSubmitted] = useState<Record<number, boolean>>(
    initialSessionDrill.drillSubmitted
  );
  const [drillConfidence, setDrillConfidence] = useState<Record<number, ConfidenceLevel>>(
    initialSessionDrill.drillConfidence
  );
  const [drillInputMode, setDrillInputMode] = useState<Record<number, 'manual' | 'qcm'>>(
    initialSessionDrill.drillInputMode
  );
  const [drillManualText, setDrillManualText] = useState<Record<number, string>>(
    initialSessionDrill.drillManualText
  );
  const [drillManualPassed, setDrillManualPassed] = useState<Record<number, boolean>>(
    initialSessionDrill.drillManualPassed
  );
  const [drillManualEval, setDrillManualEval] = useState<Record<number, ManualEvalResult>>({});
  const [drillManualLoading, setDrillManualLoading] = useState<Record<number, boolean>>({});
  const [drillVoiceError, setDrillVoiceError] = useState<string>('');
  const [activeDrillIdx, setActiveDrillIdx] = useState<number>(
    initialSessionDrill.activeDrillIdx
  );
  const [seenQuestionKeys, setSeenQuestionKeys] = useState<string[]>(
    initialSessionDrill.seenQuestionKeys
  );
  const [courseMemory, setCourseMemory] = useState<CourseQuestionMemory>(() =>
    loadCourseQuestionMemory(course.id, learnerName)
  );
  const [remediationCompetencies, setRemediationCompetencies] = useState<string[]>([]);
  const [showExtraPractice, setShowExtraPractice] = useState<boolean>(false);
  const [satisfactionSent, setSatisfactionSent] = useState<SatisfactionPulse | null>(null);
  const sessionOpenedAtRef = useRef<number>(Date.now());
  const startedSessionTrackedRef = useRef<string>('');

  // Niveau programmé automatiquement par la logique IA (non modifiable manuellement)
  const difficultyTier = useMemo<ProgrammedDifficultyTier>(
    () =>
      computeProgrammedDifficultyTier({
        learningTrack,
        masteryStatus,
        initialDiagnosticScore,
        roundSeed: practiceRoundSeed,
        sessionIdx: activeSessionIdx,
      }),
    [learningTrack, masteryStatus, initialDiagnosticScore, practiceRoundSeed, activeSessionIdx]
  );

  const [isSpeaking, setIsSpeaking] = useState(false);

  const spiralPlan = useMemo(
    () => buildSpiralSessionPlan(course, activeSession, stage.order),
    [course, activeSession, stage.order]
  );

  const dictionaryHits = useMemo(
    () => searchContextualDictionary(dictQuery, { maxStageOrder: stage.order }),
    [dictQuery, stage.order]
  );

  // Real Enterprise Practice Scenario State
  const [practiceNumberInput, setPracticeNumberInput] = useState<string>('');
  const [practiceChoiceIdx, setPracticeChoiceIdx] = useState<number | null>(null);
  const [practiceTextInput, setPracticeTextInput] = useState<string>('');
  const [practiceResult, setPracticeResult] = useState<{
    ok: boolean;
    msg: string;
    rubric?: EvaluationRubricDisplayData;
    submittedAt?: string;
  } | null>(null);
  const [showPracticeWordModal, setShowPracticeWordModal] = useState<boolean>(false);

  const practiceDocDraftKey = `aehs_word_prac_${course.id}`;
  const practiceDocPageSpec = useMemo(
    () =>
      getDocumentPageSpec({
        stageId: stage.id,
        stageOrder: stage.order,
        stageCategory: stage.category,
        kind: 'pratique',
      }),
    [stage.id, stage.order, stage.category]
  );

  useEffect(() => {
    setShowPracticeWordModal(false);
    const archived = getSubmissionRecord('pratique', course.id);
    if (archived) {
      setPracticeTextInput(archived.submittedText);
      setPracticeResult({
        ok: archived.rubric.passed,
        msg: archived.feedback,
        rubric: archived.rubric,
        submittedAt: archived.submittedAt,
      });
      return;
    }
    try {
      const saved = window.localStorage.getItem(practiceDocDraftKey);
      setPracticeTextInput(saved || '');
    } catch {
      setPracticeTextInput('');
    }
    setPracticeResult(null);
  }, [practiceDocDraftKey, course.id]);

  // Interactive Sandbox States (age-specific)
  const [blockCount, setBlockCount] = useState<number>(stage.order === 1 ? 2 : 4);
  const [selectedColor, setSelectedColor] = useState<string>('Rouge — Comme une tomate mûre');
  const [shapeTarget, setShapeTarget] = useState<'rond' | 'carre'>('rond');
  const [shapeFeedback, setShapeFeedback] = useState<string>('');
  const [moneyGiven, setMoneyGiven] = useState<number>(1000);
  const [itemPrice, setItemPrice] = useState<number>(600);

  // Secondary/University/Career simulators
  const [nbShares, setNbShares] = useState<number>(500);
  const [nominalValue, setNominalValue] = useState<number>(20000);
  const [netProfit, setNetProfit] = useState<number>(3000000);
  const [capitauxPropres, setCapitauxPropres] = useState<number>(15000000);
  const [actifImmo, setActifImmo] = useState<number>(11000000);
  const [actifCirc, setActifCirc] = useState<number>(7000000);
  const [passifCirc, setPassifCirc] = useState<number>(4500000);
  const [caAnnuel, setCaAnnuel] = useState<number>(80000000);
  const [chargesDed, setChargesDed] = useState<number>(62000000);
  const [finPrincipal, setFinPrincipal] = useState<number>(10000000);
  const [finRatePct, setFinRatePct] = useState<number>(12);
  const [finYears, setFinYears] = useState<number>(3);
  const [hrBaseSalary, setHrBaseSalary] = useState<number>(1200000);
  const [hrOvertimePct, setHrOvertimePct] = useState<number>(10);
  const [roFixedCost, setRoFixedCost] = useState<number>(4000000);
  const [roUnitPrice, setRoUnitPrice] = useState<number>(25000);
  const [roVarCost, setRoVarCost] = useState<number>(15000);
  const [mktLeads, setMktLeads] = useState<number>(2000);
  const [mktConvPct, setMktConvPct] = useState<number>(4);
  const [mktMarginUnit, setMktMarginUnit] = useState<number>(18000);

  const getInitialGreeting = () => {
    if (stage.category === 'maternelle') {
      return `Bonjour ${learnerName} ! Aujourd’hui nous découvrons « ${course.name} » (${activeSession.title}). Pose-moi une question si quelque chose n’est pas clair.`;
    }
    if (stage.category === 'primaire') {
      return `Bonjour ${learnerName} ! Lis la leçon « ${activeSession.title} » puis pose-moi tes questions si un mot ou une étape te bloque.`;
    }
    return `Bonjour ${learnerName}. Cette séance de « ${course.name} » (${course.totalHours}h) regroupe les notions clés, un exemple guidé et des exercices adaptatifs. Sollicitez-moi pour approfondir un point précis.`;
  };

  const mentorThreadKey = buildChatStorageKey(
    learnerName || 'guest',
    `classroom_${course.id}_${activeSession.id}`
  );
  const [messages, setMessages] = useState<
    { sender: 'user' | 'teacher'; text: string; reasoningSummary?: string; isError?: boolean }[]
  >(() => {
    const saved = loadSavedChatThread<{
      sender: 'user' | 'teacher';
      text: string;
      reasoningSummary?: string;
      isError?: boolean;
    }>(mentorThreadKey);
    return saved && saved.messages.length > 0
      ? saved.messages
      : [{ sender: 'teacher', text: getInitialGreeting() }];
  });
  const [chatLastSavedAt, setChatLastSavedAt] = useState<number | null>(null);
  const [expandedReasonIdx, setExpandedReasonIdx] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

  // Restore saved course mentor chat whenever switching course/session
  useEffect(() => {
    const saved = loadSavedChatThread<{
      sender: 'user' | 'teacher';
      text: string;
      reasoningSummary?: string;
      isError?: boolean;
    }>(mentorThreadKey);
    if (saved && saved.messages.length > 0) {
      setMessages(saved.messages);
      setChatLastSavedAt(saved.savedAtMs);
      return;
    }
    setMessages([{ sender: 'teacher', text: getInitialGreeting() }]);
    setChatLastSavedAt(null);
  }, [mentorThreadKey]);

  // Auto-save course mentor discussion on every turn
  useEffect(() => {
    if (!messages || messages.length === 0) return;
    const savedAt = saveChatThread(mentorThreadKey, messages, 60);
    if (savedAt) setChatLastSavedAt(savedAt);
  }, [mentorThreadKey, messages]);

  useEffect(() => {
    const saved = loadSessionDrillState(course.id, activeSession.id);
    setCourseReadConfirmed(isSessionDone ? true : saved.courseReadConfirmed);
    setPracticeRoundSeed(saved.practiceRoundSeed);
    setDrillAnswers(saved.drillAnswers);
    setDrillSubmitted(saved.drillSubmitted);
    setDrillConfidence(saved.drillConfidence);
    setDrillInputMode(saved.drillInputMode);
    setDrillManualText(saved.drillManualText);
    setDrillManualPassed(saved.drillManualPassed);
    setDrillManualEval({});
    setDrillManualLoading({});
    setDrillVoiceError('');
    setActiveDrillIdx(saved.activeDrillIdx);
    setSeenQuestionKeys(saved.seenQuestionKeys);
    setCourseMemory(loadCourseQuestionMemory(course.id, learnerName));
    setRemediationCompetencies([]);
    setShowExtraPractice(false);
    setSatisfactionSent(null);
    sessionOpenedAtRef.current = Date.now();
    if (!isSessionDone && startedSessionTrackedRef.current !== `${course.id}:${activeSession.id}`) {
      startedSessionTrackedRef.current = `${course.id}:${activeSession.id}`;
      trackSessionStartMetric();
    }
    setReadingGateNotice(null);
    setStep7Report(null);
    setContestTicketId(null);
    setContestReason('');
    setContestError(null);
    setFeynmanDraft('');
    // Auto-start and reset Mode Focus cleanly on every course/session access
    setFocusMode(true);
    setFocusPaused(false);
    setFocusSeconds(0);
    setDistractionCount(0);
    distractionRef.current = 0;
    lastBonusTickRef.current = 0;
    setFocusBonusActive(true);
    setFocusNotice({
      kind: 'info',
      text: 'Mode Focus démarré automatiquement dès l’entrée dans la séance.',
    });
    stopSpeech();
    setIsSpeaking(false);
  }, [activeSession.id, course.id, isSessionDone, learnerName]);

  useEffect(() => {
    setSelectedSpiralStep(null);
  }, [activeSession.id, course.id]);

  useEffect(() => {
    if (!selectedSpiralStep) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSpiralStep(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSpiralStep]);

  useEffect(() => {
    try {
      const payload: PersistedSessionDrillState = {
        courseReadConfirmed,
        practiceRoundSeed,
        drillAnswers,
        drillSubmitted,
        drillConfidence,
        drillInputMode,
        drillManualText,
        drillManualPassed,
        activeDrillIdx,
        seenQuestionKeys,
      };
      window.localStorage.setItem(
        getSessionDrillStorageKey(course.id, activeSession.id),
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    course.id,
    activeSession.id,
    courseReadConfirmed,
    practiceRoundSeed,
    drillAnswers,
    drillSubmitted,
    drillConfidence,
    drillInputMode,
    drillManualText,
    drillManualPassed,
    activeDrillIdx,
    seenQuestionKeys,
  ]);

  useEffect(() => {
    setPracticeNumberInput('');
    setPracticeChoiceIdx(null);
    setPracticeTextInput('');
    setPracticeResult(null);
    setStudyTab(initialStudyTab || (initialSessionIdx !== undefined ? 'cours' : 'plan'));
  }, [course.id]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const completedSessionIdsKey = useMemo(
    () => [...completedSessionIds].sort().join('|'),
    [completedSessionIds]
  );

  // Full course outline across all sessions so learner always sees everything they will learn
  const courseOutlineSessions = useMemo(
    () =>
      course.sessions.map((ses) => ({
        session: ses,
        sections: getDetailedLectureNotes(course, ses, stage, 0, completedSessionIds).notes.sections,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [course.id, stage.id, completedSessionIdsKey]
  );

  // Retrieve comprehensive lecture notes and 6+ detailed drill exercises (blended with dynamic parameterized exercises)
  const { notes: lectureNotes, exercises: baseExercises } = useMemo(
    () => getDetailedLectureNotes(course, activeSession, stage, practiceRoundSeed, completedSessionIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [course.id, activeSession.id, stage.id, practiceRoundSeed, completedSessionIdsKey]
  );

  const courseMasteryStats = useMemo(
    () => getCourseMasteryRate(courseMemory),
    [courseMemory]
  );

  const adaptivePlan = useMemo(
    () =>
      computeAdaptiveEssentialCount({
        stageCategory: stage.category,
        difficultyTier,
        sessionDurationHours: activeSession.durationHours,
        priorMasteryRate: courseMasteryStats.rate,
        hasPriorMisses: courseMasteryStats.hasRecentMisses,
        remediationCount:
          remediationCompetencies.length > 0 ? remediationCompetencies.length : undefined,
      }),
    [
      stage.category,
      difficultyTier,
      activeSession.durationHours,
      courseMasteryStats.rate,
      courseMasteryStats.hasRecentMisses,
      remediationCompetencies.length,
    ]
  );

  const fullDedupedPool = useMemo(() => {
    const variableBatch = generateVariableExercises({
      course,
      session: activeSession,
      stage,
      seed: practiceRoundSeed,
      difficultyTier,
      count: 6,
    });
    return deduplicateExercises([...baseExercises, ...variableBatch]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseExercises, course.id, activeSession.id, stage.id, practiceRoundSeed, difficultyTier]);

  const drillExercises = useMemo(() => {
    const roundOrderSeed = hashSeed(
      `${learnerName || 'aehs'}:${course.id}:${activeSession.id}:order_r${practiceRoundSeed}`
    );

    const ordered = (() => {
      // Combine session-level seen keys into a transient view merged with course-wide memory
      const mergedMemory: CourseQuestionMemory =
        seenQuestionKeys.length > 0
          ? {
              ...courseMemory,
              seenVariantKeys: Array.from(
                new Set([...courseMemory.seenVariantKeys, ...seenQuestionKeys])
              ),
            }
          : courseMemory;

      const ranked = rankPoolAntiRepetition({
        pool: fullDedupedPool,
        memory: mergedMemory,
        targetCompetencies:
          remediationCompetencies.length > 0 ? remediationCompetencies : undefined,
        sessionTitle: activeSession.title,
      });

      const targetCount = showExtraPractice
        ? Math.min(ranked.length, Math.max(adaptivePlan.essentialCount + 2, 7))
        : Math.min(ranked.length, adaptivePlan.essentialCount);

      const picked = ranked.slice(0, targetCount).map((entry) => entry.exercise);
      for (let i = picked.length - 1; i > 0; i--) {
        const j = hashSeed(`${roundOrderSeed}:ord_${i}`) % (i + 1);
        [picked[i], picked[j]] = [picked[j], picked[i]];
      }
      return picked;
    })();

    const modeSeed = hashSeed(
      `${learnerName || 'aehs'}:${course.id}:${activeSession.id}:mode_r${practiceRoundSeed}`
    );
    const total = ordered.length;
    const computedModes: ('manual' | 'qcm')[] = (() => {
      if (total === 0) return [];
      if (total === 1) return [modeSeed % 2 === 1 ? 'manual' : 'qcm'];
      // Calibrage fluide : 1 à 2 saisies manuelles sur 4-5 exercices (2 à 3 sur 6+)
      const desiredManual = total >= 6
        ? 2 + (modeSeed % 2)
        : 1 + (modeSeed % 2);
      const safeManualCount = Math.max(1, Math.min(total - 1, desiredManual));
      const indices = ordered.map((_, idx) => idx);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = hashSeed(`${modeSeed}:mswap_${i}`) % (i + 1);
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      const manualSet = new Set(indices.slice(0, safeManualCount));
      return ordered.map((_, idx) => (manualSet.has(idx) ? 'manual' : 'qcm'));
    })();

    const bag = new PositionBag();
    const attemptKey = `${course.id}_${activeSession.id}_r${practiceRoundSeed}`;
    const isMat = stage.category === 'maternelle';
    const noneLabel = isMat ? 'Aucune de ces réponses' : 'Aucune bonne réponse';
    const allLabel = isMat ? 'Toutes ces réponses sont vraies' : 'Toutes les réponses sont bonnes';

    const shuffled = ordered.map((ex) =>
      shuffleLessonExerciseWithBag(ex, learnerName || 'aehs_learner', attemptKey, bag)
    );

    // Choix probabiliste et équitable des options spéciales (« Aucune bonne réponse » / « Toutes les réponses sont bonnes »)
    // Uniquement sur des questions en mode QCM, jamais forcées à un numéro fixe et jamais systématiquement correctes.
    const trapSeed = hashSeed(
      `${learnerName || 'aehs'}:${course.id}:${activeSession.id}:trap_r${practiceRoundSeed}`
    );
    const eligibleQcmIndices = shuffled
      .map((ex, idx) => ({ ex, idx }))
      .filter(({ ex, idx }) => computedModes[idx] === 'qcm' && ex.options.length >= 4)
      .map(({ idx }) => idx);
    for (let i = eligibleQcmIndices.length - 1; i > 0; i--) {
      const j = hashSeed(`${trapSeed}:qcm_${i}`) % (i + 1);
      [eligibleQcmIndices[i], eligibleQcmIndices[j]] = [eligibleQcmIndices[j], eligibleQcmIndices[i]];
    }

    const injectNone = eligibleQcmIndices.length > 0 && (trapSeed % 100) < 42;
    const noneSlotIdx = injectNone ? eligibleQcmIndices[0] : -1;
    const noneIsCorrect = (hashSeed(`${trapSeed}:none_truth`) % 2) === 0;

    const remainingQcm = eligibleQcmIndices.filter((i) => i !== noneSlotIdx);
    const injectAll = remainingQcm.length > 0 && (hashSeed(`${trapSeed}:all_on`) % 100) < 42;
    const allSlotIdx = injectAll ? remainingQcm[0] : -1;
    const allIsCorrect = (hashSeed(`${trapSeed}:all_truth`) % 2) === 0;

    const finalizeWithTerminalLast = (
      correctOption: string,
      regularDistractors: string[],
      terminalOption: string,
      localSeed: number
    ) => {
      const pos = bag.next(Math.max(1, regularDistractors.length + 1), localSeed);
      return placeCorrect(correctOption, [...regularDistractors, terminalOption], pos, localSeed + 13);
    };

    return shuffled.map((ex, idx) => {
      const escalatedDifficulty: LessonExercise['difficulty'] =
        idx >= 4
          ? 'Excellence & Blocus'
          : idx >= 2
          ? 'Approfondi'
          : ex.difficulty;

      // Option « Aucune bonne réponse » (50 % vraie, 50 % leurre)
      if (idx === noneSlotIdx && ex.options.length >= 4) {
        const origCorrect = ex.options[ex.correctIndex] || '';
        const wrongDistractors = ex.options.filter((_, optIdx) => optIdx !== ex.correctIndex);

        if (noneIsCorrect) {
          const placed = placeCorrect(noneLabel, wrongDistractors, wrongDistractors.length, trapSeed + 101);
          return {
            ...ex,
            difficulty: escalatedDifficulty,
            options: placed.options,
            correctIndex: placed.correctIndex,
            origCorrectAnswer: origCorrect,
            explanation: `La vraie réponse était : « ${origCorrect} ». Comme elle ne figurait pas parmi les propositions, il fallait sélectionner « ${noneLabel} ». ${ex.explanation}`,
          } as LessonExercise & { origCorrectAnswer?: string };
        }

        // Leurre : la vraie réponse est bien présente, « Aucune bonne réponse » remplace un distracteur
        const keptWrongs = wrongDistractors.slice(0, Math.max(2, wrongDistractors.length - 1));
        const placed = finalizeWithTerminalLast(origCorrect, keptWrongs, noneLabel, trapSeed + 211);
        return {
          ...ex,
          difficulty: escalatedDifficulty,
          options: placed.options,
          correctIndex: placed.correctIndex,
          explanation: `La bonne réponse (« ${origCorrect} ») figure bien parmi les choix : « ${noneLabel} » est donc faux. ${ex.explanation}`,
        } as LessonExercise & { origCorrectAnswer?: string };
      }

      // Option « Toutes les réponses sont bonnes » (50 % vraie, 50 % leurre)
      if (idx === allSlotIdx && ex.options.length >= 4) {
        if (allIsCorrect) {
          const rawFacts: string[] = [];
          for (const topic of course.keyTopics || []) {
            const clean = topic.trim();
            if (clean.length >= 5 && !rawFacts.some((f) => f.includes(clean))) {
              rawFacts.push(
                isMat ? `Dans cette leçon, on découvre : ${clean}` : `Notion exacte du cours : ${clean}`
              );
            }
            if (rawFacts.length >= 3) break;
          }
          if (rawFacts.length < 3 && activeSession.objective?.trim()) {
            rawFacts.push(`Objectif de la séance : ${activeSession.objective.trim()}`);
          }
          for (const sec of lectureNotes.sections || []) {
            if (rawFacts.length >= 3) break;
            const t = sec.title?.trim();
            if (t && !rawFacts.some((f) => f.includes(t))) {
              rawFacts.push(`Point clé étudié : ${t}`);
            }
          }
          if (rawFacts.length >= 3) {
            const trueThree = rawFacts.slice(0, 3);
            const placed = placeCorrect(allLabel, trueThree, 3, trapSeed + 307);
            return {
              ...ex,
              type: 'analyse',
              difficulty: 'Excellence & Blocus',
              typeLabel: 'Synthèse · Vérification globale',
              question: isMat
                ? `Pour réussir « ${activeSession.title} », quelles phrases sont exactes ?`
                : `Dans « ${activeSession.title} » (${course.name}), laquelle de ces propositions est exacte ?`,
              contextPrompt: 'Analysez chaque affirmation séparément avant de répondre.',
              options: placed.options,
              correctIndex: placed.correctIndex,
              origCorrectAnswer: trueThree.join(' ; '),
              explanation: `Les trois affirmations sont exactes et issues du cours « ${course.name} » : la bonne réponse est donc « ${allLabel} ».`,
              corePrinciple: `Vérifiez toujours chaque affirmation une par une avant de choisir « ${allLabel} ».`,
            } as LessonExercise & { origCorrectAnswer?: string };
          }
        }

        // Leurre : une seule réponse réelle est exacte, « Toutes les réponses sont bonnes » remplace un distracteur
        const origCorrect = ex.options[ex.correctIndex] || '';
        const wrongDistractors = ex.options.filter((_, optIdx) => optIdx !== ex.correctIndex);
        const keptWrongs = wrongDistractors.slice(0, Math.max(2, wrongDistractors.length - 1));
        const placed = finalizeWithTerminalLast(origCorrect, keptWrongs, allLabel, trapSeed + 409);
        return {
          ...ex,
          difficulty: escalatedDifficulty,
          options: placed.options,
          correctIndex: placed.correctIndex,
          explanation: `Seule la proposition « ${origCorrect} » est exacte : il ne fallait donc pas cocher « ${allLabel} ». ${ex.explanation}`,
        } as LessonExercise & { origCorrectAnswer?: string };
      }

      return {
        ...ex,
        difficulty: escalatedDifficulty,
      } as LessonExercise & { origCorrectAnswer?: string };
    });
  }, [
    fullDedupedPool,
    course,
    activeSession,
    stage,
    practiceRoundSeed,
    seenQuestionKeys,
    courseMemory,
    remediationCompetencies,
    showExtraPractice,
    adaptivePlan.essentialCount,
    learnerName,
    lectureNotes.sections,
  ]);

  const shuffledPracticeOptions = useMemo(() => {
    const scenario = course.practiceScenario;
    if (!scenario || !scenario.options || scenario.options.length < 2) {
      return (scenario?.options || []).map((text, origIdx) => ({ text, origIdx }));
    }
    const items = scenario.options.map((text, origIdx) => ({ text, origIdx }));
    const expectedOrig = Math.max(0, Math.min(items.length - 1, scenario.expectedOptionIndex ?? 0));
    const correctItem = items[expectedOrig];
    const distractors = items.filter((item) => item.origIdx !== expectedOrig);
    const seed = hashSeed(`${learnerName || 'aehs'}:${course.id}:practice:${practiceRoundSeed}`);
    const pos = seed % items.length;
    return placeCorrect(correctItem, distractors, pos, seed + 31, (x) => x.text).options;
  }, [course.id, course.practiceScenario, learnerName, practiceRoundSeed]);

  const completedHoursInCourse = course.sessions
    .filter((s) => completedSessionIds.includes(s.id))
    .reduce((acc, s) => acc + s.durationHours, 0);

  const handleToggleSpeech = (textToRead: string) => {
    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakFrench(textToRead, {
      rate: stage.category === 'maternelle' ? 0.88 : 0.95,
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleReadFullLecture = () => {
    const fullText = `${activeSession.title}. Objectif : ${activeSession.objective}. ${lectureNotes.introduction}. ${lectureNotes.sections
      .map((s) => `${s.title}. ${s.subtitle || ''}. ${s.content}`)
      .join('. ')}`;
    handleToggleSpeech(fullText);
  };

  const requiredDrillsCount = Math.min(
    drillExercises.length,
    adaptivePlan.minRequiredToPass
  );

  // Mode de réponse programmé automatiquement par l'application (non modifiable par l'apprenant)
  const programmedDrillModes = useMemo<('manual' | 'qcm')[]>(() => {
    const total = drillExercises.length;
    if (total === 0) return [];
    const modeSeed = hashSeed(
      `${learnerName || 'aehs'}:${course.id}:${activeSession.id}:mode_r${practiceRoundSeed}`
    );
    if (total === 1) return [modeSeed % 2 === 1 ? 'manual' : 'qcm'];
    const desiredManual = total >= 6
      ? 2 + (modeSeed % 2)
      : 1 + (modeSeed % 2);
    const safeManualCount = Math.max(1, Math.min(total - 1, desiredManual));
    const indices = drillExercises.map((_, idx) => idx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = hashSeed(`${modeSeed}:mswap_${i}`) % (i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const manualSet = new Set(indices.slice(0, safeManualCount));
    return drillExercises.map((_, idx) => (manualSet.has(idx) ? 'manual' : 'qcm'));
  }, [drillExercises, learnerName, course.id, activeSession.id, practiceRoundSeed]);

  const getDrillMode = (idx: number): 'manual' | 'qcm' => {
    // Pour un exercice déjà soumis, conserve le mode enregistré afin de préserver la cohérence de la correction.
    if (drillSubmitted[idx] && drillInputMode[idx]) return drillInputMode[idx];
    return programmedDrillModes[idx] ?? 'qcm';
  };

  const isDrillCorrect = (idx: number): boolean => {
    const ex = drillExercises[idx];
    if (!ex || !drillSubmitted[idx]) return false;
    if (getDrillMode(idx) === 'manual') {
      return Boolean(drillManualPassed[idx]);
    }
    return drillAnswers[idx] === ex.correctIndex;
  };

  const computeConfidenceSummary = (
    nextSubmitted: Record<number, boolean>,
    nextAnswers: Record<number, number>,
    nextManualPassed: Record<number, boolean>
  ) => {
    let highConfidenceMistakes = 0;
    let unsureCount = 0;
    drillExercises.forEach((item, idx) => {
      if (!nextSubmitted[idx]) return;
      const conf = drillConfidence[idx];
      const passed =
        getDrillMode(idx) === 'manual'
          ? Boolean(nextManualPassed[idx])
          : nextAnswers[idx] === item.correctIndex;
      if (!passed && conf === 'maitrise') highConfidenceMistakes += 1;
      if (conf === 'hesite' || conf === 'ne_sais_pas') unsureCount += 1;
    });
    return { highConfidenceMistakes, unsureCount };
  };

  // Check an individual drill exercise (QCM mode) — ne verrouille jamais les exercices restants et ne valide plus automatiquement
  const handleCheckDrillAnswer = (drillIdx: number) => {
    if (
      drillAnswers[drillIdx] === undefined ||
      !drillConfidence[drillIdx] ||
      drillSubmitted[drillIdx]
    ) {
      return;
    }
    setDrillSubmitted((prev) => ({ ...prev, [drillIdx]: true }));

    const ex = drillExercises[drillIdx];
    const isCorrect = drillAnswers[drillIdx] === ex.correctIndex;
    const comp = inferCompetencyTag(ex, activeSession.title);
    const dim = inferCognitiveDimension(ex);
    const { updatedMemory, wasRepeatedInCourse, wasDurableCheck } = recordQuestionAttempt({
      memory: courseMemory,
      learnerName,
      sessionId: activeSession.id,
      question: ex.question,
      competency: comp,
      dimension: dim,
      correct: isCorrect,
      evalMode: 'deterministic',
      roundSeed: practiceRoundSeed,
    });
    setCourseMemory(updatedMemory);
    trackQuestionEvalMetric({
      correct: isCorrect,
      evalMode: 'deterministic',
      wasRepeatedInCourse,
      wasDurableCheck,
      isFirstAttempt: practiceRoundSeed === 0,
    });
    if (remediationCompetencies.includes(comp)) {
      trackRemediationOutcomeMetric(isCorrect);
    }

    const elapsedSec = Math.max(5, Math.min(600, focusSeconds || 25));
    const conf = drillConfidence[drillIdx] || 'hesite';
    const nextCompRecord = evaluateMasteryStatus({
      observation: {
        competencyId: `${course.id}_${comp}`,
        correct: isCorrect,
        resolutionSeconds: elapsedSec,
        explained: false,
        applied: false,
        novelProblem: practiceRoundSeed > 0,
        confidence: conf,
        observedAtIso: new Date().toISOString(),
      },
    });
    void recordLearnerAttempt({
      kind: 'exercise',
      refId: ex.id,
      stageId: stage.id,
      competencyId: nextCompRecord.competencyId,
      scorePct: isCorrect ? 100 : 25,
      assisted: false,
      rubricVersion: 'classroom_qcm_v2',
    });
    void syncCompetencyProgress({
      competencyId: nextCompRecord.competencyId,
      attempts: nextCompRecord.attempts,
      successfulAttempts: isCorrect ? 1 : 0,
      masteryLevel: nextCompRecord.successRate,
      retentionScore: nextCompRecord.forgetResistanceScore,
      status:
        nextCompRecord.status === 'maitrise' || nextCompRecord.status === 'memorie_durable'
          ? 'mastered'
          : nextCompRecord.status === 'comprehension'
          ? 'provisional'
          : 'learning',
    });

    if (!isCorrect) {
      const chosenOptionText = ex.options[drillAnswers[drillIdx]] || '';
      const inferredMiscId = inferMisconceptionId(course.id, chosenOptionText);
      recordErrorAttemptLocal({
        id: `err_${course.id}_${activeSession.id}_${drillIdx}_${Date.now()}`,
        itemId: ex.id,
        levelId: stage.id,
        subjectId: course.id,
        skillId: `${course.id}_${activeSession.id}`,
        stem: ex.question,
        givenAnswer: chosenOptionText,
        timeSec: elapsedSec,
        misconceptionId: inferredMiscId,
        createdAtIso: new Date().toISOString(),
      });
    }
  };

  // Correction intelligente : déterministe instantanée pour calculs/réponses exactes, IA pour les raisonnements ouverts
  const handleCheckManualAnswer = async (drillIdx: number) => {
    const ex = drillExercises[drillIdx] as (LessonExercise & { origCorrectAnswer?: string }) | undefined;
    const rawInput = (drillManualText[drillIdx] || '').trim();
    if (
      !ex ||
      drillSubmitted[drillIdx] ||
      !rawInput ||
      !drillConfidence[drillIdx] ||
      drillManualLoading[drillIdx]
    ) {
      return;
    }

    const expectedStr = ex.origCorrectAnswer || ex.options[ex.correctIndex] || '';
    const detResult = tryDeterministicEvaluation({
      expectedAnswer: expectedStr,
      learnerInput: rawInput,
      explanation: ex.explanation,
      stageCategory: stage.category,
    });
    if (detResult.handled) {
      const passed = Boolean(detResult.passed);
      setDrillManualEval((prev) => ({
        ...prev,
        [drillIdx]: {
          passed,
          scorePct: detResult.scorePct ?? (passed ? 100 : 10),
          feedback: detResult.feedback || 'Évaluation rapide terminée.',
          levelCriterion: detResult.levelCriterion,
          passThreshold: detResult.passThreshold,
          reasoningSteps: detResult.reasoningSteps,
        },
      }));
      setDrillManualPassed((prev) => ({ ...prev, [drillIdx]: passed }));
      setDrillSubmitted((prev) => ({ ...prev, [drillIdx]: true }));
      const comp = inferCompetencyTag(ex, activeSession.title);
      const dim = inferCognitiveDimension(ex);
      const { updatedMemory, wasRepeatedInCourse, wasDurableCheck } = recordQuestionAttempt({
        memory: courseMemory,
        learnerName,
        sessionId: activeSession.id,
        question: ex.question,
        competency: comp,
        dimension: dim,
        correct: passed,
        evalMode: 'deterministic',
        roundSeed: practiceRoundSeed,
      });
      setCourseMemory(updatedMemory);
      trackQuestionEvalMetric({
        correct: passed,
        evalMode: 'deterministic',
        wasRepeatedInCourse,
        wasDurableCheck,
        isFirstAttempt: practiceRoundSeed === 0,
      });
      if (remediationCompetencies.includes(comp)) {
        trackRemediationOutcomeMetric(passed);
      }
      void recordLearnerAttempt({
        kind: 'exercise',
        refId: ex.id,
        stageId: stage.id,
        competencyId: `${course.id}_${comp}`,
        scorePct: detResult.scorePct ?? (passed ? 100 : 15),
        assisted: false,
        rubricVersion: 'classroom_manual_det_v2',
      });
      if (!passed) {
        recordErrorAttemptLocal({
          id: `err_${course.id}_${activeSession.id}_${drillIdx}_${Date.now()}`,
          itemId: ex.id,
          levelId: stage.id,
          subjectId: course.id,
          skillId: `${course.id}_${activeSession.id}`,
          stem: ex.question,
          givenAnswer: rawInput,
          timeSec: Math.max(5, Math.min(600, focusSeconds || 25)),
          misconceptionId: inferMisconceptionId(course.id, rawInput),
          createdAtIso: new Date().toISOString(),
        });
      }
      return;
    }

    setDrillManualLoading((prev) => ({ ...prev, [drillIdx]: true }));
    setDrillManualEval((prev) => {
      const copy = { ...prev };
      delete copy[drillIdx];
      return copy;
    });

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 22_000);
    try {
      let clientKey = '';
      try {
        clientKey = localStorage.getItem('aehs_client_id') || '';
        if (!clientKey) {
          clientKey = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem('aehs_client_id', clientKey);
        }
      } catch {}
      const res = await fetch('/api/ai-correct', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(clientKey ? { 'X-AEHS-Client': clientKey } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({
          learnerName,
          learnerAge,
          stageOrder: stage.order,
          stageCategory: stage.category,
          stageTitle: stage.title,
          difficultyTier,
          courseName: course.name,
          prompt: ex.question,
          expectedAnswer: ex.origCorrectAnswer || ex.options[ex.correctIndex] || '',
          learnerInput: rawInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setDrillManualEval((prev) => ({
          ...prev,
          [drillIdx]: {
            passed: false,
            scorePct: 0,
            feedback: '',
            error:
              data.error ||
              `Correction IA en temps réel indisponible (${res.status}). Votre réponse n’est pas encore verrouillée — réessayez.`,
          },
        }));
        return;
      }

      const passed = Boolean(data.passed);
      setDrillManualEval((prev) => ({
        ...prev,
        [drillIdx]: {
          passed,
          scorePct: typeof data.scorePct === 'number' ? data.scorePct : passed ? 85 : 30,
          feedback: data.feedback || 'Évaluation IA terminée.',
          levelCriterion: typeof data.levelCriterion === 'string' ? data.levelCriterion : undefined,
          passThreshold: typeof data.passThreshold === 'number' ? data.passThreshold : undefined,
          reasoningSteps:
            Array.isArray(data.reasoningSteps) || typeof data.reasoningSteps === 'string'
              ? data.reasoningSteps
              : undefined,
        },
      }));
      setDrillManualPassed((prev) => ({ ...prev, [drillIdx]: passed }));
      setDrillSubmitted((prev) => ({ ...prev, [drillIdx]: true }));

      const comp = inferCompetencyTag(ex, activeSession.title);
      const dim = inferCognitiveDimension(ex);
      const { updatedMemory, wasRepeatedInCourse, wasDurableCheck } = recordQuestionAttempt({
        memory: courseMemory,
        learnerName,
        sessionId: activeSession.id,
        question: ex.question,
        competency: comp,
        dimension: dim,
        correct: passed,
        evalMode: 'ai',
        roundSeed: practiceRoundSeed,
      });
      setCourseMemory(updatedMemory);
      trackQuestionEvalMetric({
        correct: passed,
        evalMode: 'ai',
        wasRepeatedInCourse,
        wasDurableCheck,
        isFirstAttempt: practiceRoundSeed === 0,
      });
      if (remediationCompetencies.includes(comp)) {
        trackRemediationOutcomeMetric(passed);
      }

      void recordLearnerAttempt({
        kind: 'exercise',
        refId: ex.id,
        stageId: stage.id,
        competencyId: `${course.id}_${comp}`,
        scorePct: typeof data.scorePct === 'number' ? data.scorePct : passed ? 85 : 30,
        assisted: true,
        rubricVersion: 'classroom_manual_ai_v2',
      });

      if (!passed) {
        recordErrorAttemptLocal({
          id: `err_${course.id}_${activeSession.id}_${drillIdx}_${Date.now()}`,
          itemId: ex.id,
          levelId: stage.id,
          subjectId: course.id,
          skillId: `${course.id}_${activeSession.id}`,
          stem: ex.question,
          givenAnswer: rawInput,
          timeSec: Math.max(5, Math.min(600, focusSeconds || 25)),
          misconceptionId: inferMisconceptionId(course.id, rawInput),
          createdAtIso: new Date().toISOString(),
        });
      }
    } catch (err) {
      const timedOut = err instanceof DOMException && err.name === 'AbortError';
      setDrillManualEval((prev) => ({
        ...prev,
        [drillIdx]: {
          passed: false,
          scorePct: 0,
          feedback: '',
          error: timedOut
            ? 'Le serveur met trop de temps à répondre. Votre réponse n’est pas verrouillée — cliquez à nouveau pour réessayer.'
            : 'Connexion réseau interrompue avec le correcteur en temps réel. Votre réponse n’est pas verrouillée — réessayez.',
        },
      }));
    } finally {
      window.clearTimeout(timeoutId);
      setDrillManualLoading((prev) => ({ ...prev, [drillIdx]: false }));
    }
  };

  const handleDiagnoseDrillError = async (drillIdx: number) => {
    const ex = drillExercises[drillIdx];
    if (!ex || drillDiagLoading) return;
    const chosenText =
      getDrillMode(drillIdx) === 'manual'
        ? drillManualText[drillIdx] || 'Non précisée'
        : ex.options[drillAnswers[drillIdx]] || 'Non précisée';
    const miscId = inferMisconceptionId(course.id, chosenText);
    const meta = getMisconceptionMeta(miscId);
    setDrillDiagLoading(true);
    try {
      const res = await fetch('/api/tutor/remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          levelId: stage.id,
          learnerAge,
          misconceptionId: miscId,
          stem: ex.question,
          givenAnswer: chosenText,
          skillId: `${course.id}_${activeSession.id}`,
          count: 5,
        }),
      });
      const data = await res.json();
      if (data.success && data.explanation3Steps) {
        setDrillDiagnosisMap((prev) => ({
          ...prev,
          [drillIdx]: {
            misconceptionId: miscId,
            understoodWell: data.explanation3Steps.understoodWell,
            detectedMisconception: data.explanation3Steps.detectedMisconception,
            correctRuleAndExample: data.explanation3Steps.correctRuleAndExample,
            offlineStaticFallback: Boolean(data.offlineStaticFallback),
          },
        }));
      }
    } catch {
      setDrillDiagnosisMap((prev) => ({
        ...prev,
        [drillIdx]: {
          misconceptionId: miscId,
          understoodWell: 'Vous avez abordé le cas pratique avec attention.',
          detectedMisconception: `${meta.id} — ${meta.label}`,
          correctRuleAndExample: meta.remediationRule,
          offlineStaticFallback: true,
        },
      }));
    } finally {
      setDrillDiagLoading(false);
    }
  };

  const correctDrillsCount = drillExercises.filter((_, idx) => isDrillCorrect(idx)).length;
  const submittedDrillsCount = drillExercises.filter((_, idx) => Boolean(drillSubmitted[idx])).length;
  const allCurrentDrillsSubmitted =
    drillExercises.length > 0 && submittedDrillsCount === drillExercises.length;
  const isAllDrillsPassed = drillExercises.length > 0 && correctDrillsCount === drillExercises.length;
  const hasMetStrictThreshold = drillExercises.length > 0 && correctDrillsCount >= requiredDrillsCount;

  const scrollToElement = (el: HTMLElement | null) => {
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const getSpiralTargetExerciseIndex = (stepId: SpiralMicroStep['id']): number => {
    if (drillExercises.length === 0) return 0;
    if (stepId === 'rappel_actif') return 0;
    if (stepId === 'reactivation_anterieure') return Math.min(2, drillExercises.length - 1);
    if (stepId === 'remediation_synthese') {
      const firstUnanswered = drillExercises.findIndex((_, idx) => !drillSubmitted[idx]);
      return firstUnanswered >= 0 ? firstUnanswered : drillExercises.length - 1;
    }
    return drillExercises.length - 1;
  };

  const jumpToExercisesForSpiralStep = (stepId: SpiralMicroStep['id'], confirmReading: boolean) => {
    if (confirmReading && !isReadingConfirmed) {
      setCourseReadConfirmed(true);
    }
    setReadingGateNotice(null);
    setSelectedSpiralStep(null);
    setStep7Report(null);
    setActiveDrillIdx(getSpiralTargetExerciseIndex(stepId));
    setStudyTab('exercices');
    scrollToElement(studyTabsTopRef.current);
  };

  const canOpenSimulator =
    isPreviousStageReview ||
    isCourseDone ||
    isSessionDone ||
    (isReadingConfirmed && hasMetStrictThreshold);

  const handleOpenExercisesTab = () => {
    if (!isReadingConfirmed) {
      setReadingGateNotice(
        'Veuillez d’abord lire le cours et cliquer sur le bouton de validation « Confirmer que le cours a été lu » en bas de la leçon.'
      );
      setStudyTab('cours');
      return;
    }
    setReadingGateNotice(null);
    setStudyTab('exercices');
  };

  const handleOpenSpiralStep = (unit: SpiralMicroStep) => {
    if (unit.targetTab === 'simulateur') {
      if (!canOpenSimulator) {
        setReadingGateNotice(
          `Simulateur verrouillé : lisez le cours et atteignez ${requiredDrillsCount}/${drillExercises.length} exercices réussis pour débloquer la pratique appliquée.`
        );
        return;
      }
      setReadingGateNotice(null);
      setSelectedSpiralStep(null);
      setStudyTab('simulateur');
      scrollToElement(studyTabsTopRef.current);
      return;
    }

    if (unit.targetTab === 'exercices' && isReadingConfirmed) {
      jumpToExercisesForSpiralStep(unit.id, false);
      return;
    }

    setSelectedSpiralStep(unit);
  };

  const handleOpenSimulatorTab = () => {
    if (!canOpenSimulator) {
      setReadingGateNotice(
        !isReadingConfirmed
          ? 'Lisez d’abord le cours et confirmez la lecture avant d’ouvrir le simulateur pratique.'
          : 'Atteignez d’abord le seuil requis aux exercices de cette séance avant de passer à la pratique.'
      );
      setStudyTab(isReadingConfirmed ? 'exercices' : 'cours');
      return;
    }
    setReadingGateNotice(null);
    setStudyTab('simulateur');
  };

  const getCurrentAttemptSummary = () => {
    const scenario = course.practiceScenario;
    if (!scenario) return '';
    if (scenario.inputType === 'number') {
      return practiceNumberInput ? `${practiceNumberInput} ${scenario.unit || ''}`.trim() : 'Aucune valeur saisie';
    }
    if (scenario.inputType === 'choice') {
      return practiceChoiceIdx !== null && scenario.options
        ? scenario.options[practiceChoiceIdx]
        : 'Aucun choix sélectionné';
    }
    if (scenario.inputType === 'text') {
      return practiceTextInput ? practiceTextInput.trim() : 'Aucune réponse rédigée';
    }
    return '';
  };

  const askTeacher = async (customText?: string, includePracticeContext = false) => {
    const questionToSend = (customText ?? query).trim();
    if (!questionToSend || loadingAI) return;
    if (!customText) setQuery('');

    setMessages((prev) => [...prev, { sender: 'user', text: questionToSend }]);
    setLoadingAI(true);

    const scenario = course.practiceScenario;
    const practiceContextStr =
      includePracticeContext && scenario
        ? `Poste: ${scenario.roleTitle}. Contexte: ${scenario.companyContext}. Consigne: ${scenario.taskPrompt}`
        : undefined;

    const currentExercise = drillExercises[activeDrillIdx];
    const exerciseContextStr = currentExercise
      ? `Exercice en cours (${currentExercise.typeLabel} - ${currentExercise.difficulty}): "${currentExercise.question}". Choix de l'élève: ${
          drillAnswers[activeDrillIdx] !== undefined ? currentExercise.options[drillAnswers[activeDrillIdx]] : 'En cours de réflexion'
        }`
      : undefined;

    const lessonExcerpt = [
      lectureNotes.introduction,
      ...lectureNotes.sections.slice(0, 3).map((s) => `${s.title} : ${s.content.slice(0, 220)}`),
    ]
      .join(' | ')
      .slice(0, 1200);

    const history = messages
      .filter((m) => !m.isError)
      .slice(-6)
      .map((m) => ({
        sender: m.sender === 'user' ? 'user' : 'teacher',
        role: m.sender === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    const currentComp = currentExercise ? inferCompetencyTag(currentExercise, activeSession.title) : '';
    const compStat = currentComp ? courseMemory.competencies[currentComp] : undefined;
    const isCurrentWrong = Boolean(currentExercise && drillSubmitted[activeDrillIdx] && !isDrillCorrect(activeDrillIdx));
    const hasRecurringErr = Boolean(compStat && compStat.misses >= 2 && compStat.consecutiveHits < 2);
    const isMastered = Boolean(compStat && compStat.hits >= 3 && compStat.consecutiveHits >= 2);
    const manualScore = drillManualEval[activeDrillIdx]?.scorePct;
    const isPartial = Boolean(isCurrentWrong && typeof manualScore === 'number' && manualScore >= 40 && manualScore < 80);

    const tutorSituation = detectTutorSituation({
      question: questionToSend,
      hasRecurringErrorOnConcept: hasRecurringErr,
      isCurrentExerciseWrong: isCurrentWrong,
      isCurrentExercisePartial: isPartial,
      isConceptMastered: isMastered,
    });
    const learnerDiagnosis = currentComp
      ? `Compétence active : ${currentComp} (${compStat ? `${compStat.hits} réussites, ${compStat.misses} erreurs` : 'première exploration'}).${
          remediationCompetencies.length > 0
            ? ` Notions à consolider : ${remediationCompetencies.slice(0, 3).join(', ')}.`
            : ''
        }`
      : '';

    trackTutorCallMetric();

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName,
          learnerAge,
          stageCategory: stage.category,
          stageTitle: stage.title,
          courseName: course.name,
          sessionTitle: activeSession.title,
          topic: course.keyTopics.join(', '),
          lessonExcerpt,
          tutorSituation,
          learnerDiagnosis,
          history,
          practiceContext: practiceContextStr || exerciseContextStr,
          userAttempt: includePracticeContext ? getCurrentAttemptSummary() : undefined,
          question: questionToSend,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.answer) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'teacher',
            text: data.answer,
            reasoningSummary: data.reasoningSummary || undefined,
          },
        ]);
      } else {
        const fallbackMsg =
          res.status === 404
            ? 'Le serveur IA (/api/tutor) est inaccessible sur cette adresse (code 404). Rechargez l’application ou republiez-la pour reconnecter le tuteur en direct.'
            : `Le tuteur IA en temps réel n’a pas pu répondre (code ${res.status}). Réessayez dans un instant.`;
        setMessages((prev) => [
          ...prev,
          {
            sender: 'teacher',
            isError: true,
            text: data.error || fallbackMsg,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'teacher',
          isError: true,
          text: 'Connexion réseau interrompue avec le serveur IA. Vérifiez votre connexion et réessayez.',
        },
      ]);
    } finally {
      setLoadingAI(false);
    }
  };

  const isPrepCleared = isStagePrepCompleted(stage.id, completedPrepTrainingIds);
  const isPracticeBlockedByPrep = Boolean(
    !isPracticeDone && onCompletePrepTraining && !isPrepCleared
  );

  const handleValidatePractice = () => {
    const scenario = course.practiceScenario;
    if (!scenario || isPracticeDone) return;
    if (isPracticeBlockedByPrep) {
      setPracticeResult({
        ok: false,
        msg: 'Validez d’abord la séance de pré-entraînement obligatoire ci-dessus avant de valider ce cas pratique.',
      });
      return;
    }

    if (scenario.inputType === 'number') {
      const val = parseFloat(practiceNumberInput.replace(/\s+/g, '').replace(',', '.'));
      if (isNaN(val)) {
        setPracticeResult({ ok: false, msg: 'Veuillez saisir un nombre valide avant de vérifier.' });
        return;
      }
      const exp = scenario.expectedNumber ?? 0;
      const tol = scenario.tolerance ?? 0.01;
      const diff = Math.abs(val - exp);
      if (diff <= tol || (exp !== 0 && diff / Math.abs(exp) <= tol)) {
        setPracticeResult({
          ok: true,
          msg: `Calcul exact validé ! (${val.toLocaleString()} ${scenario.unit || ''}). Démarche parfaitement maîtrisée.`,
        });
        void recordLearnerAttempt({
          kind: 'practice',
          refId: course.id,
          stageId: stage.id,
          competencyId: `practice_${course.id}`,
          scorePct: 100,
          assisted: false,
          rubricVersion: 'practice_num_v2',
        });
        if (onCompletePractice && !isPracticeDone) {
          onCompletePractice(course.id);
        }
      } else {
        void recordLearnerAttempt({
          kind: 'practice',
          refId: course.id,
          stageId: stage.id,
          competencyId: `practice_${course.id}`,
          scorePct: 30,
          assisted: false,
          rubricVersion: 'practice_num_v2',
        });
        setPracticeResult({
          ok: false,
          msg: `Résultat inexact (${val.toLocaleString()}). Votre calcul s'écarte de la valeur attendue. Recommencez méthodiquement.`,
        });
      }
    } else if (scenario.inputType === 'choice') {
      if (practiceChoiceIdx === null) {
        setPracticeResult({ ok: false, msg: 'Veuillez sélectionner une option avant de valider.' });
        return;
      }
      if (practiceChoiceIdx === scenario.expectedOptionIndex) {
        setPracticeResult({
          ok: true,
          msg: 'Décision managériale exacte ! Votre choix est conforme aux meilleures pratiques et aux normes.',
        });
        void recordLearnerAttempt({
          kind: 'practice',
          refId: course.id,
          stageId: stage.id,
          competencyId: `practice_${course.id}`,
          scorePct: 100,
          assisted: false,
          rubricVersion: 'practice_choice_v2',
        });
        if (onCompletePractice && !isPracticeDone) {
          onCompletePractice(course.id);
        }
      } else {
        void recordLearnerAttempt({
          kind: 'practice',
          refId: course.id,
          stageId: stage.id,
          competencyId: `practice_${course.id}`,
          scorePct: 25,
          assisted: false,
          rubricVersion: 'practice_choice_v2',
        });
        setPracticeResult({
          ok: false,
          msg: 'Ce choix n’est pas optimal ou comporte un risque juridique/financier. Analysez la situation à nouveau.',
        });
      }
    } else if (scenario.inputType === 'text') {
      const evalRes = evaluatePracticeDossier(
        practiceTextInput,
        learnerAge,
        scenario.keywords || [],
        stage.category,
        stage.title
      );
      const rubricData: EvaluationRubricDisplayData = {
        passed: evalRes.passed,
        scorePct: evalRes.scorePct,
        totalScore: evalRes.totalScore,
        totalMax: evalRes.totalMax,
        thresholdPct: evalRes.thresholdPct,
        levelLabel: evalRes.levelLabel,
        gradingSource: evalRes.gradingSource,
        calculationSummary: evalRes.calculationSummary,
        wordCount: evalRes.wordCount,
        rubricBreakdown: evalRes.rubricBreakdown,
        missingCriteria: evalRes.missingCriteria,
      };
      const nowIso = new Date().toISOString();
      saveSubmissionRecord({
        id: course.id,
        kind: 'pratique',
        title: `Travail Pratique — ${course.name}`,
        stageTitle: stage.title,
        submittedText: practiceTextInput,
        submittedAt: nowIso,
        feedback: evalRes.feedback,
        rubric: rubricData,
      });
      void syncLearnerSubmission({
        kind: 'practice_text',
        refId: course.id,
        title: `Travail Pratique — ${course.name}`,
        excerpt: practiceTextInput,
        scorePct: evalRes.scorePct,
        wordCount: evalRes.wordCount,
        version: 1,
        gradingSource: evalRes.gradingSource,
        rubricSummary: evalRes.feedback,
      });
      void recordLearnerAttempt({
        kind: 'practice',
        refId: course.id,
        stageId: stage.id,
        competencyId: `practice_${course.id}`,
        scorePct: evalRes.scorePct,
        assisted: false,
        rubricVersion: 'practice_text_v2',
      });
      if (evalRes.passed) {
        setPracticeResult({
          ok: true,
          msg: evalRes.feedback,
          rubric: rubricData,
          submittedAt: nowIso,
        });
        if (onCompletePractice && !isPracticeDone) {
          onCompletePractice(course.id);
        }
      } else {
        setPracticeResult({
          ok: false,
          msg: evalRes.feedback,
          rubric: rubricData,
          submittedAt: nowIso,
        });
      }
    }
  };

  const maxBlockLimit = stage.order === 1 ? 5 : stage.order === 2 ? 10 : 20;

  const quickPrompts =
    stage.category === 'maternelle'
      ? [
          'Explique-moi cette notion simplement.',
          'Donne-moi un autre exemple.',
          'Pose-moi une question pour vérifier ma compréhension.',
          'Aide-moi à comprendre mon erreur.',
        ]
      : [
          'Explique-moi cette notion simplement.',
          'Donne-moi un autre exemple.',
          'Aide-moi à comprendre mon erreur.',
          'Pose-moi une question pour vérifier ma compréhension.',
          'Approfondissons cette notion.',
        ];

  const speechAvailable = isSpeechSupported();

  const fontSizeClass =
    readingFontSize === 'xlarge'
      ? 'text-lg leading-relaxed'
      : readingFontSize === 'large'
      ? 'text-base leading-relaxed'
      : 'text-[15px] leading-relaxed';

  return (
    <div className="space-y-6">
      {/* Studio Command Header */}
      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={() => {
              stopSpeech();
              onBack();
            }}
            className="px-3.5 py-2 bg-[#F7F8FA] dark:bg-[#182235] hover:bg-[#EDF1F7] dark:hover:bg-[#1E2B42] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToCatalogue}</span>
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475467] dark:text-[#94A3B8]">
              <span>{stage.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{course.code}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F4C81] dark:text-[#38BDF8] font-semibold">
                {t.maieuticTag}
              </span>
              <span
                className="inline-flex items-center rounded-md border border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44] px-2 py-0.5 text-[10px] font-bold text-[#0F4C81] dark:text-[#38BDF8]"
                aria-label={t.courseLanguageBadge}
              >
                {t.courseLanguageBadge}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#101828] dark:text-[#F1F5F9] mt-0.5 truncate">
              {course.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => {
              if (!focusMode) {
                setFocusMode(true);
                setFocusPaused(false);
                setFocusSeconds(0);
                distractionRef.current = 0;
                setDistractionCount(0);
                setFocusBonusActive(true);
                lastBonusTickRef.current = 0;
                setFocusNotice({
                  kind: 'info',
                  text: 'Mode Focus activé : +25% XP, -20% énergie consommée et +5 XP toutes les 2 min continues. Quitter l’onglet ou abandonner tôt entraîne une pénalité d’énergie.',
                });
              } else {
                const elapsed = focusSecondsRef.current;
                if (studyTab === 'exercices' && !isSessionDone && elapsed < 60 && focusBonusActive) {
                  setFocusNotice({
                    kind: 'penalty',
                    text: 'Arrêt prématuré du Mode Focus pendant un exercice (< 60s) : pénalité appliquée (-4% énergie).',
                  });
                  onFocusPenalty?.(
                    0,
                    4,
                    `Abandon prématuré du Mode Focus (${elapsed}s) dans ${course.name}`
                  );
                }
                setFocusMode(false);
                setFocusPaused(false);
              }
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer font-mono tabular-nums whitespace-nowrap shrink-0 ${
              focusMode
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] border-[#0F4C81] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]'
            }`}
          >
            {focusMode ? `Focus (${formatFocusDuration(focusSeconds)})` : 'Mode Focus'}
          </button>
          {focusMode && (
            <button
              type="button"
              onClick={() => setFocusPaused((p) => !p)}
              className="px-3 py-1.5 rounded-lg font-semibold bg-amber-50 dark:bg-amber-950/50 border border-[#B45309]/40 text-[#B45309] dark:text-[#F59E0B] cursor-pointer whitespace-nowrap shrink-0"
            >
              {focusPaused ? 'Reprendre' : 'Pause'}
            </button>
          )}
          <div className="text-right">
            <div className="text-[#475467] dark:text-[#94A3B8]">Maîtrise</div>
            <div className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
              {masteryStatus === 'memorie_durable'
                ? 'Mémoire durable'
                : masteryStatus === 'maitrise'
                ? 'Maîtrisé'
                : masteryStatus === 'comprehension'
                ? 'Compris'
                : isSessionDone
                ? 'Validé'
                : 'En cours'}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[#475467] dark:text-[#94A3B8]">Heures</div>
            <div className="font-mono font-semibold text-[#101828] dark:text-[#F1F5F9] tabular-nums">
              {completedHoursInCourse}h / {course.totalHours}h
            </div>
          </div>
          <div className="text-right">
            <div className="text-[#475467] dark:text-[#94A3B8]">Énergie</div>
            <div
              className={`font-mono font-semibold tabular-nums ${
                dailyEnergy >= 25 ? 'text-[#047857] dark:text-[#10B981]' : 'text-[#B45309] dark:text-[#F59E0B]'
              }`}
            >
              {dailyEnergy}%
            </div>
          </div>
        </div>
      </div>

      {/* Mandatory Revision Banner */}
      {isMandatoryRevision && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-950 dark:text-red-100 max-w-2xl">
            <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                Révision obligatoire avant nouvelle tentative (Échec #{mandatoryFailureCount})
              </div>
              <p className="mt-0.5 leading-relaxed">
                Parcourez le déclencheur socratique, les micro-labos et exemples audio ci-dessous, puis relancez le défi avec une nouvelle composition de questions.
              </p>
            </div>
          </div>
          {onConfirmMandatoryRevision && (
            <button
              type="button"
              onClick={onConfirmMandatoryRevision}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              J’ai révisé — Retenter le défi
            </button>
          )}
        </div>
      )}

      {/* Mode Focus Banner */}
      {(focusMode || focusNotice) && (
        <div
          className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
            focusNotice?.kind === 'penalty' || (focusMode && !focusBonusActive)
              ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-950 dark:text-red-100'
              : focusNotice?.kind === 'reward'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#0F4C81]/30 dark:border-[#38BDF8]/30 text-[#101828] dark:text-[#F1F5F9]'
          }`}
        >
          <div className="flex items-start gap-2">
            <Target className="w-4 h-4 shrink-0 mt-0.5 text-[#0F4C81] dark:text-[#38BDF8]" />
            <div>
              {focusMode ? (
                <div className="font-bold">
                  {focusBonusActive
                    ? 'Mode Focus actif : +25% XP · -20% énergie consommée · +5 XP / 2 min'
                    : 'Mode Focus : bonus suspendu suite aux distractions'}
                </div>
              ) : (
                <div className="font-bold">Bilan Mode Focus</div>
              )}
              {focusNotice && <div className="mt-0.5 opacity-90">{focusNotice.text}</div>}
            </div>
          </div>
          {focusMode && (
            <div className="font-mono font-semibold tabular-nums shrink-0">
              Distractions : {distractionCount}/2
            </div>
          )}
        </div>
      )}

      {/* Parcours Maïeutique AEHS en 4 Temps */}
      {!focusMode && (
        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { step: '1. Hypothèse & Cours', tab: 'cours' as const, active: studyTab === 'plan' || studyTab === 'cours', locked: false },
              { step: '2. Vérification Active', tab: 'exercices' as const, active: studyTab === 'exercices', locked: !isReadingConfirmed },
              { step: '3. Pratique Atelier', tab: 'simulateur' as const, active: studyTab === 'simulateur', locked: !canOpenSimulator },
              { step: '4. Synthèse Feynman IA', tab: 'cours' as const, active: false, locked: studyTab === 'exercices' },
            ].map((st) => (
              <button
                key={st.step}
                type="button"
                disabled={st.step.startsWith('4.') && studyTab === 'exercices'}
                title={
                  st.step.startsWith('4.') && studyTab === 'exercices'
                    ? 'L’échange avec l’IA est exclu pendant les exercices.'
                    : st.locked && st.tab === 'exercices'
                    ? 'Confirmez d’abord la lecture du cours.'
                    : st.locked && st.tab === 'simulateur'
                    ? 'Validez d’abord la lecture et le seuil d’exercices de la séance.'
                    : undefined
                }
                onClick={() => {
                  if (st.step.startsWith('4.')) {
                    if (studyTab !== 'exercices') {
                      const summaryToTest =
                        feynmanDraft.trim() ||
                        `Je souhaite pratiquer l'étape 4 (Synthèse Feynman) : voici ce que j'ai compris de « ${course.name} » : `;
                      askTeacher(summaryToTest, false);
                    }
                  } else if (st.tab === 'exercices') {
                    handleOpenExercisesTab();
                  } else if (st.tab === 'simulateur') {
                    handleOpenSimulatorTab();
                  } else {
                    setStudyTab(st.tab);
                  }
                }}
                className={`py-2.5 px-3 rounded-lg font-semibold text-left border transition-colors flex items-center justify-between gap-2 ${
                  st.locked
                    ? 'bg-[#F7F8FA] dark:bg-[#0B111B] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#98A2B3] dark:text-[#64748B] cursor-not-allowed'
                    : st.active
                    ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer'
                    : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81]/50 cursor-pointer'
                }`}
              >
                <span className="truncate">{st.step}</span>
                {st.locked && <Lock className="w-3.5 h-3.5 shrink-0" />}
              </button>
            ))}
          </div>

          {readingGateNotice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-[#B45309]/40 text-xs text-amber-950 dark:text-amber-200 font-medium">
              {readingGateNotice}
            </div>
          )}

          {appliedEnrichments.length > 0 && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-[#047857]/30 text-xs text-emerald-950 dark:text-emerald-100 space-y-1">
              <div className="font-bold">
                Actualisation Documentaire Active ({formatFrenchCount(appliedEnrichments.length, 'fiche ajoutée', 'fiches ajoutées')})
              </div>
              {appliedEnrichments.slice(0, 2).map((enr) => (
                <p key={enr.id}>
                  <strong>{enr.title} :</strong> {enr.summary}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Automatic Midnight Recharge Info Banner */}
      {dailyEnergy < 25 && !isSessionDone && (() => {
        const rt = getRealTimeClockSummary(timeZone);
        return (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-[#B45309]/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-amber-950 dark:text-amber-200">
              <Moon className="w-5 h-5 text-[#B45309] dark:text-[#F59E0B] shrink-0" />
              <div>
                <div className="font-bold">Journée d’étude intensive ({dailyEnergy}% d’énergie restante)</div>
                <div>
                  Recharge automatique à 100% à minuit (00:00 · {rt.timeZone}, dans {rt.countdownLabel}). Vous pouvez poursuivre vos séances librement.
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`${studyTab === 'exercices' ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-6`}>
          {/* Session Selector Strip */}
          <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-2 flex flex-wrap gap-2">
            {course.sessions.map((session, idx) => {
              const done = completedSessionIds.includes(session.id);
              const isLocked = idx > maxUnlockedSessionIdx && !done;
              const isActive = idx === activeSessionIdx;
              return (
                <button
                  key={session.id}
                  type="button"
                  disabled={isLocked}
                  title={
                    isLocked
                      ? `Validez d'abord la Séance ${idx} avant de passer à la Séance ${idx + 1}.`
                      : session.title
                  }
                  onClick={() => {
                    if (isLocked) return;
                    setActiveSessionIdx(idx);
                    setStudyTab('cours');
                  }}
                  className={`flex-1 min-w-[160px] px-4 py-2.5 rounded-lg text-left transition-colors ${
                    isLocked
                      ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] dark:text-[#64748B] opacity-75 cursor-not-allowed'
                      : isActive
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                      : done
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-[#047857] dark:text-[#10B981] hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer'
                      : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81]/40 border border-transparent cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="truncate">Séance {idx + 1}</span>
                    <span className="font-mono tabular-nums ml-2 flex items-center gap-1 shrink-0">
                      {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {isLocked && <Lock className="w-3.5 h-3.5" />}
                      {session.durationHours}h
                    </span>
                  </div>
                  <div
                    className={`text-[11px] truncate mt-0.5 ${
                      isActive ? 'opacity-85' : 'text-[#475467] dark:text-[#94A3B8]'
                    }`}
                  >
                    {session.title.replace(/^Séance \d+\s*:\s*/, '')}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Academic Lecture & Drill Workbench */}
          <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-6 sm:p-8 space-y-6">
            {/* Session Title & Audio Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6EC] dark:border-[#1F2A3C]">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Cap de la séance : {activeSession.objective}</span>
                </div>
                <h3 className="text-xl font-bold text-[#101828] dark:text-[#F1F5F9]">{activeSession.title}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 min-w-0 w-full sm:w-auto">
                <div className="hidden sm:flex items-center bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] p-1 rounded-lg text-xs font-bold text-[#475467] dark:text-[#94A3B8]">
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('normal')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'normal' ? 'bg-white dark:bg-[#111927] text-[#0F4C81] dark:text-[#38BDF8]' : ''
                    }`}
                    title="Texte standard"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('large')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'large' ? 'bg-white dark:bg-[#111927] text-[#0F4C81] dark:text-[#38BDF8]' : ''
                    }`}
                    title="Texte confort"
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('xlarge')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'xlarge' ? 'bg-white dark:bg-[#111927] text-[#0F4C81] dark:text-[#38BDF8]' : ''
                    }`}
                    title="Grand texte"
                  >
                    A++
                  </button>
                </div>

                {speechAvailable && (
                  <button
                    type="button"
                    onClick={handleReadFullLecture}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSpeaking
                        ? 'bg-[#B45309] text-white'
                        : 'bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81] text-[#0F4C81] dark:text-[#38BDF8] border border-[#E2E6EC] dark:border-[#1F2A3C]'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="w-3.5 h-3.5 shrink-0" />
                        <span>Arrêter l’audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Écouter la séance</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDictOpen((v) => !v)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
                    dictOpen
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                      : 'bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81]/50 text-[#101828] dark:text-[#F1F5F9] border-[#E2E6EC] dark:border-[#1F2A3C]'
                  }`}
                  title="Dictionnaire contextuel multi-disciplines hors-ligne"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Lexique</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsScratchpadOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81]/50 text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C]"
                  title="Ouvrir le brouillon personnel et la calculatrice"
                >
                  <Calculator className="w-3.5 h-3.5 shrink-0 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>Brouillon</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsNotebookOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 bg-[#EBF3FA] dark:bg-[#162B44] hover:border-[#0F4C81] text-[#0F4C81] dark:text-[#38BDF8] border border-[#0F4C81]/30 dark:border-[#38BDF8]/35"
                  title="Ouvrir mon bloc-notes personnel pour enregistrer mes explications"
                >
                  <NotebookPen className="w-3.5 h-3.5 shrink-0" />
                  <span>Bloc-notes</span>
                </button>

                <div className="flex items-center gap-1.5 text-xs font-mono text-[#475467] dark:text-[#94A3B8] tabular-nums whitespace-nowrap bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] px-3 py-2 rounded-lg">
                  <Clock className="w-4 h-4 shrink-0" />
                  <span>{activeSession.durationHours}h</span>
                </div>
              </div>
            </div>

            {dictOpen && (
              <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9]">
                      Dictionnaire contextuel ({stage.title})
                    </div>
                    <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">
                      Définitions adaptées à votre niveau pour « {course.name} ».
                    </div>
                  </div>
                  <input
                    type="text"
                    value={dictQuery}
                    onChange={(e) => setDictQuery(e.target.value)}
                    placeholder={
                      stage.order <= 3
                        ? 'Chercher un mot simple...'
                        : 'Chercher un terme du programme...'
                    }
                    className="w-full sm:w-72 px-3 py-2 text-xs bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                  {dictionaryHits.slice(0, 6).map((entry) => (
                    <div
                      key={entry.term}
                      className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{entry.term}</span>
                        {entry.pronunciation && (
                          <span className="text-[11px] font-mono text-[#475467] dark:text-[#94A3B8]">
                            {entry.pronunciation}
                          </span>
                        )}
                      </div>
                      <p className="text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                        {stage.order <= 6 || learnerAge <= 12
                          ? entry.childFriendlyNote || entry.generalMeaning
                          : entry.generalMeaning}
                      </p>
                      {stage.order >= 7 && (
                        <div className="space-y-1 pt-1 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                          {entry.senses.slice(0, 2).map((s) => (
                            <div key={s.discipline} className="text-[11px] text-[#475467] dark:text-[#94A3B8]">
                              <strong className="text-[#101828] dark:text-[#F1F5F9]">{s.disciplineLabel} :</strong>{' '}
                              {s.definition}
                            </div>
                          ))}
                        </div>
                      )}
                      {stage.order >= 5 && entry.synonyms.length > 0 && (
                        <div className="text-[10px] text-[#475467] dark:text-[#94A3B8]">
                          Synonymes : {entry.synonyms.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                  {dictionaryHits.length === 0 && (
                    <div className="text-xs text-[#475467] dark:text-[#94A3B8] col-span-2 py-2">
                      Aucun résultat pour « {dictQuery} » à ce niveau. Consultez le lexique de la séance ci-dessous pour les mots clés du cours.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Switch */}
            <div ref={studyTabsTopRef} className="scroll-mt-24 flex flex-wrap items-center gap-2 border-b border-[#E2E6EC] dark:border-[#1F2A3C] pb-3">
              <button
                type="button"
                onClick={() => setStudyTab('plan')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  studyTab === 'plan'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Plan ({formatFrenchCount(course.sessions.length, 'séance')})</span>
              </button>

              <button
                type="button"
                onClick={() => setStudyTab('cours')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  studyTab === 'cours'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                    : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C]'
                }`}
              >
                <BookMarked className="w-4 h-4" />
                <span>Cours Maïeutique</span>
              </button>

              <button
                type="button"
                onClick={handleOpenExercisesTab}
                title={
                  isReadingConfirmed
                    ? 'Accéder aux exercices de la séance'
                    : 'Confirmez d’abord que le cours a été lu au bas de la leçon'
                }
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
                  !isReadingConfirmed
                    ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] dark:text-[#64748B] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-not-allowed'
                    : studyTab === 'exercices'
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                    : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-pointer'
                }`}
              >
                {isReadingConfirmed ? <ListChecks className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>
                  Exercices ({correctDrillsCount}/{drillExercises.length})
                </span>
              </button>

              {course.simType !== 'general' && (
                <button
                  type="button"
                  onClick={handleOpenSimulatorTab}
                  title={
                    canOpenSimulator
                      ? 'Accéder au simulateur et au cas pratique'
                      : 'Validez d’abord la lecture et le seuil d’exercices de cette séance'
                  }
                  className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 ${
                    !canOpenSimulator
                      ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] dark:text-[#64748B] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-not-allowed'
                      : studyTab === 'simulateur'
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                      : 'bg-[#F7F8FA] dark:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-pointer'
                  }`}
                >
                  {canOpenSimulator ? <Calculator className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span>Atelier & Pratique</span>
                </button>
              )}
            </div>

            {/* TAB 0: PLAN COMPLET DU COURS (SYLLABUS) */}
            {studyTab === 'plan' && (
              <div className="space-y-6">
                <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        Programme officiel Atelier · {course.code} · {course.totalHours}h
                      </div>
                      <h4 className="text-lg font-bold text-[#101828] dark:text-[#F1F5F9]">
                        Tout ce que vous apprendrez dans « {course.name} »
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStudyTab('cours')}
                      className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Commencer la Séance {activeSessionIdx + 1}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                    {course.description}
                  </p>

                  {course.keyTopics.length > 0 && (
                    <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2">
                      <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9]">
                        Compétences et notions clés au programme :
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {course.keyTopics.map((topic, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-start gap-2 text-[#101828] dark:text-[#F1F5F9] bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl px-3 py-2"
                          >
                            <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                              {String(tIdx + 1).padStart(2, '0')}.
                            </span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Detailed Session-by-Session Outline */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      Plan détaillé des {formatFrenchCount(courseOutlineSessions.length, 'séance')} & chapitres
                    </h4>
                    <span className="text-xs text-[#475467] dark:text-[#94A3B8] font-mono tabular-nums">
                      {(() => {
                        const doneCount = course.sessions.filter((s) =>
                          completedSessionIds.includes(s.id)
                        ).length;
                        return `${doneCount}/${course.sessions.length} ${
                          doneCount <= 1 ? 'séance validée' : 'séances validées'
                        }`;
                      })()}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {courseOutlineSessions.map(({ session, sections }, sIdx) => {
                      const done = completedSessionIds.includes(session.id);
                      const isLocked = sIdx > maxUnlockedSessionIdx && !done;
                      const isCurrent = sIdx === activeSessionIdx;
                      return (
                        <div
                          key={session.id}
                          className={`rounded-xl border p-5 space-y-3 transition-colors ${
                            done
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-[#047857]/30'
                              : isCurrent
                              ? 'bg-[#F7F8FA] dark:bg-[#182235]/60 border-[#0F4C81]/50 dark:border-[#38BDF8]/50'
                              : 'bg-white dark:bg-[#111927] border-[#E2E6EC] dark:border-[#1F2A3C]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 max-w-2xl">
                              <div className="text-xs font-medium text-[#475467] dark:text-[#94A3B8] flex items-center gap-2">
                                <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                                  Séance {sIdx + 1}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{session.durationHours}h</span>
                                <span aria-hidden="true">·</span>
                                <span className={done ? 'text-[#047857] dark:text-[#10B981] font-semibold' : ''}>
                                  {done
                                    ? 'Accomplie'
                                    : isLocked
                                    ? 'Verrouillée (validez la précédente)'
                                    : isCurrent
                                    ? 'Prochaine séance'
                                    : 'Au programme'}
                                </span>
                              </div>
                              <h5 className="text-base font-bold text-[#101828] dark:text-[#F1F5F9]">
                                {session.title.replace(/^Séance \d+\s*:\s*/, '')}
                              </h5>
                              <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                                <strong className="text-[#101828] dark:text-[#F1F5F9]">Objectif :</strong> {session.objective}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => {
                                if (isLocked) return;
                                setActiveSessionIdx(sIdx);
                                setStudyTab('cours');
                              }}
                              className={`px-3.5 py-2 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                                isLocked
                                  ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-not-allowed'
                                  : 'bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                              }`}
                            >
                              {isLocked && <Lock className="w-3.5 h-3.5" />}
                              <span>
                                {done
                                  ? 'Revoir cette séance'
                                  : isLocked
                                  ? 'Séance précédente requise'
                                  : 'Étudier cette séance'}
                              </span>
                            </button>
                          </div>

                          <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                            <div className="text-[11px] font-semibold text-[#475467] dark:text-[#94A3B8] mb-1.5">
                              Séquence maïeutique de la séance :
                            </div>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#101828] dark:text-[#F1F5F9]">
                              {sections.map((sec, chapIdx) => (
                                <li key={chapIdx} className="flex items-start gap-1.5">
                                  <span className="font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                                    {chapIdx + 1}.
                                  </span>
                                  <span>{sec.title}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Practice & Evaluation Summary */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-1.5">
                    <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Cas pratique réel en fin de cours</span>
                    </div>
                    <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                      {course.practiceScenario
                        ? `${course.practiceScenario.roleTitle} — ${course.practiceScenario.taskPrompt}`
                        : 'Mise en application guidée dans les exercices de synthèse du cours.'}
                    </p>
                  </div>

                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-1.5">
                    <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-[#047857] dark:text-[#10B981]" />
                      <span>Évaluation Maïeutique & Mémorisation</span>
                    </div>
                    <p className="text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                      Hypothèse initiale, démonstration guidée par micro-labos, exercices graduels et reformulation Feynman obligatoire.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: COURS MAÏEUTIQUE & DÉCOUVERTE ACTIVE */}
            {studyTab === 'cours' && (
              <div className="space-y-6">
                {appliedEnrichments.length > 0 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-[#047857]/30 rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#047857] dark:text-[#10B981]">
                      <Sparkles className="w-5 h-5" />
                      <span>Actualisations Appliquées au Cours ({appliedEnrichments.length})</span>
                    </div>
                    <div className="space-y-2 text-xs text-emerald-950 dark:text-emerald-100">
                      {appliedEnrichments.map((enr) => (
                        <div key={enr.id} className="p-3 rounded-xl bg-white dark:bg-[#111927] border border-[#047857]/30 space-y-1">
                          <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{enr.title}</div>
                          <p className="leading-relaxed">{enr.summary}</p>
                          {enr.beforeAfterReason && (
                            <p className="text-[11px] text-[#475467] dark:text-[#94A3B8] italic">Justification : {enr.beforeAfterReason}</p>
                          )}
                          {enr.keyAdditions && enr.keyAdditions.length > 0 && (
                            <div className="text-[11px] text-[#047857] dark:text-[#10B981]">
                              Points clés ajoutés : {enr.keyAdditions.join(' · ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rappel du Déclencheur Socratique validé au début du palier */}
                <div className="rounded-xl bg-[#0F4C81]/5 dark:bg-[#38BDF8]/10 border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 p-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5 max-w-2xl">
                    <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] uppercase tracking-wider flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4" />
                      <span>Cap d’ouverture du palier · {stage.title}</span>
                    </div>
                    <p className="text-xs text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                      {activeSession.socraticHook ||
                        `Question fil rouge : comment l’enjeu « ${activeSession.objective} » transforme-t-il votre compréhension de « ${course.name} » ?`}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-[#0F4C81]/25 dark:border-[#38BDF8]/30 text-[#047857] dark:text-[#10B981] shrink-0">
                    {stageIntuitionRecord?.unlocked
                      ? `Intuition du palier : ${stageIntuitionRecord.scorePct} %`
                      : 'Déclencheur socratique posé au début du palier uniquement'}
                  </span>
                </div>

                {/* Introduction concise de la séance */}
                <div className="bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 sm:p-5 space-y-1.5">
                  <div className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" />
                    <span>{stage.category === 'maternelle' ? 'Fil directeur de la leçon' : 'Problématique & Cap de la séance'}</span>
                  </div>
                  <p className={`${fontSizeClass} text-[#101828] dark:text-[#F1F5F9] font-medium`}>
                    {lectureNotes.introduction}
                  </p>
                </div>

                {/* Sections Maïeutiques Progressives */}
                <div className="space-y-5">
                  {lectureNotes.sections.map((sec, sIdx) => (
                    <div
                      key={sIdx}
                      ref={sIdx === 0 ? lectureSection0Ref : undefined}
                      className="scroll-mt-24 bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 sm:p-6 space-y-4"
                    >
                      <div className="border-b border-[#E2E6EC] dark:border-[#1F2A3C] pb-2.5">
                        <h4 className="text-base font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-md bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {sIdx + 1}
                          </span>
                          <span>{sec.title}</span>
                        </h4>
                        {sec.subtitle && (
                          <div className="text-xs text-[#475467] dark:text-[#94A3B8] font-medium mt-1 pl-8">
                            {sec.subtitle}
                          </div>
                        )}
                      </div>

                      <div className={`${fontSizeClass} text-[#101828] dark:text-[#F1F5F9] space-y-3 whitespace-pre-line leading-relaxed`}>
                        {sec.content}
                      </div>

                      {sIdx === 0 && (
                        <CourseVisualCard
                          stage={stage}
                          course={course}
                          sectionTitle={sec.title}
                          sectionContent={sec.content}
                          sectionIdx={sIdx}
                          objectiveSummary={activeSession.objective}
                          audioScript={`${activeSession.title}. ${activeSession.objective}. ${activeSession.concreteExample}`}
                        />
                      )}

                      {sec.formulaOrRule && (
                        <div className="bg-[#0F4C81] dark:bg-[#182235] text-white p-4 rounded-xl text-xs border border-[#0F4C81] dark:border-[#38BDF8]/30 space-y-1">
                          <div className="text-[11px] font-mono text-amber-300 uppercase font-bold tracking-wider">
                            {stage.category === 'maternelle' ? 'Ce qu’il faut retenir' : 'Règle clé & justification'}
                          </div>
                          <div className="text-white font-semibold leading-relaxed">{sec.formulaOrRule}</div>
                        </div>
                      )}

                      {sec.exampleBox && (
                        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5" />
                              <span>
                                {stage.category === 'maternelle' || stage.category === 'primaire'
                                  ? 'Exemple du quotidien'
                                  : stage.category === 'secondaire'
                                  ? 'Application concrète'
                                  : 'Cas terrain & application'}
                              </span>
                            </div>
                            {speechAvailable && (
                              <button
                                type="button"
                                onClick={() => handleToggleSpeech(sec.exampleBox || '')}
                                className="px-2.5 py-1 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#0F4C81] dark:text-[#38BDF8] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>Écouter</span>
                              </button>
                            )}
                          </div>
                          <div className="text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                            {sec.exampleBox}
                          </div>
                        </div>
                      )}

                      {sec.keyPoints && sec.keyPoints.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-bold text-[#475467] dark:text-[#94A3B8] uppercase tracking-wider">
                            Points clés de maîtrise :
                          </div>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {sec.keyPoints.map((kp, kpIdx) => (
                              <li
                                key={kpIdx}
                                className="flex items-start gap-2 bg-white dark:bg-[#111927] p-2.5 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]"
                              >
                                <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981] mt-0.5 shrink-0" />
                                <span>{kp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Lexique */}
                {lectureNotes.lexique && lectureNotes.lexique.length > 0 && (
                  <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E6EC] dark:border-[#1F2A3C]">
                      <Layers className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Lexique & Définitions Clés de la Séance</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {lectureNotes.lexique.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1"
                        >
                          <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{item.term}</div>
                          <div className="text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                            {item.definition}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pièges Classiques d'Examen */}
                {lectureNotes.pitfallsToAvoid && lectureNotes.pitfallsToAvoid.length > 0 && (
                  <div
                    ref={lecturePitfallsRef}
                    className="scroll-mt-24 bg-amber-50 dark:bg-amber-950/35 border border-[#B45309]/35 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-[#B45309] dark:text-[#F59E0B]">
                      <AlertTriangle className="w-5 h-5" />
                      <span>Pièges d'Examen & Erreurs Fréquentes à Bannir</span>
                    </div>
                    <ul className="space-y-2 text-xs text-amber-950 dark:text-amber-100">
                      {lectureNotes.pitfallsToAvoid.map((pit, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="font-mono font-bold text-[#B45309] dark:text-[#F59E0B] shrink-0">!</span>
                          <span>{pit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Questions de révision active */}
                {lectureNotes.blocusReviewQuestions && lectureNotes.blocusReviewQuestions.length > 0 && (
                  <div className="bg-[#0B111B] dark:bg-[#0B111B] border border-[#1F2A3C] text-white rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-300 uppercase tracking-wider">
                      <Flame className="w-4 h-4 text-[#F59E0B]" />
                      <span>
                        {stage.category === 'maternelle' || stage.category === 'primaire'
                          ? 'Auto-vérification orale rapide'
                          : 'Questions de révision active'}
                      </span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300">
                      {lectureNotes.blocusReviewQuestions.map((q, qIdx) => (
                        <li key={qIdx} className="leading-relaxed">
                          {q}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Temps 4 — Synthèse Feynman */}
                <div className="rounded-xl bg-[#047857]/5 dark:bg-[#10B981]/10 border border-[#047857]/25 dark:border-[#10B981]/30 p-5 space-y-3">
                  <div className="text-xs font-mono font-bold text-[#047857] dark:text-[#10B981] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>Temps 4 · Test Feynman (Expliquer avec ses propres mots)</span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                    {activeSession.feynmanPrompt ||
                      `Expliquez simplement à un camarade ce que change « ${activeSession.title.replace(/^Séance \d+\s*:\s*/, '')} » dans la pratique.`}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={feynmanDraft}
                      onChange={(e) => setFeynmanDraft(e.target.value)}
                      placeholder="Ma synthèse en une phrase claire..."
                      className="flex-1 px-3.5 py-2 text-xs bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#047857]"
                    />
                    <button
                      type="button"
                      disabled={!feynmanDraft.trim() || loadingAI}
                      onClick={() =>
                        askTeacher(
                          `Voici ma synthèse Feynman sur « ${activeSession.title} » : « ${feynmanDraft.trim()} ». Est-elle exacte et que me manque-t-il ?`,
                          false
                        )
                      }
                      className="px-3.5 py-2 rounded-lg bg-[#047857] hover:bg-[#065F46] disabled:opacity-40 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Faire vérifier par le mentor IA
                    </button>
                  </div>
                </div>

                {/* Parcours de révision espacée */}
                <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowSpiralDetails((v) => !v)}
                    className="w-full flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Méthode de révision espacée ({spiralPlan.spacedScheduleLabels.join(' · ')})</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                      {showSpiralDetails ? 'Masquer le détail' : 'Voir les 6 étapes →'}
                    </span>
                  </button>
                  {showSpiralDetails && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                      {spiralPlan.steps.map((unit) => (
                        <div
                          key={unit.id}
                          className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                                {unit.title}
                              </span>
                              <span className="text-[10px] font-mono text-[#B45309] dark:text-[#F59E0B] whitespace-nowrap">
                                {unit.difficultyLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                              {unit.summary}
                            </p>
                            <div className="p-2 rounded-lg bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[11px] text-[#475467] dark:text-[#94A3B8]">
                              {unit.challengePrompt}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleOpenSpiralStep(unit);
                            }}
                            className={`w-full py-2 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer touch-manipulation select-none flex items-center justify-center gap-1 ${
                              selectedSpiralStep?.id === unit.id
                                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                                : 'bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81] text-[#0F4C81] dark:text-[#38BDF8]'
                            }`}
                          >
                            <span>{selectedSpiralStep?.id === unit.id ? 'Étape ouverte' : 'Ouvrir'}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Confirmation Gate to unlock Drill Exercises */}
                <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                  <div className="text-xs text-[#475467] dark:text-[#94A3B8] max-w-xl">
                    {isReadingConfirmed
                      ? `Lecture confirmée. Accédez librement aux ${formatFrenchCount(drillExercises.length, 'exercice')}.`
                      : `Prêt(e) ? Confirmez avoir parcouru cette leçon maïeutique pour ouvrir les ${formatFrenchCount(drillExercises.length, 'exercice')}.`}
                  </div>
                  {isReadingConfirmed ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled
                        className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-[#10B981] border border-[#047857]/40 text-xs font-bold rounded-lg flex items-center gap-2 cursor-not-allowed opacity-90 whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Lecture déjà confirmée (verrouillée)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReadingGateNotice(null);
                          setStudyTab('exercices');
                        }}
                        className="px-5 py-2.5 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap shrink-0"
                      >
                        <span>Voir les {formatFrenchCount(drillExercises.length, 'exercice')}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (isReadingConfirmed) return;
                        setCourseReadConfirmed(true);
                        setReadingGateNotice(null);
                        setStudyTab('exercices');
                      }}
                      className="px-6 py-3 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-lg flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {`Confirmer la lecture et ouvrir les ${formatFrenchCount(drillExercises.length, 'exercice')}`}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: ATELIER D'ENTRAÎNEMENT MAÏEUTIQUE */}
            {studyTab === 'exercices' && (
              <div className="space-y-6">
                <div className="bg-[#F7F8FA] dark:bg-[#0B111B] p-4 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-5 h-5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex flex-wrap items-center gap-2">
                        <span>
                          Série #{practiceRoundSeed + 1} · Niveau : {difficultyTier}
                        </span>
                        {remediationCompetencies.length > 0 && (
                          <span className="text-[11px] font-mono text-[#B45309] dark:text-[#F59E0B]">
                            · Reprise ciblée ({remediationCompetencies.length})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#475467] dark:text-[#94A3B8] tabular-nums">
                        {correctDrillsCount}/{drillExercises.length} {correctDrillsCount <= 1 ? 'réussi' : 'réussis'} ·{' '}
                        {submittedDrillsCount}/{drillExercises.length} {submittedDrillsCount <= 1 ? 'traité' : 'traités'} ({requiredDrillsCount} requis pour valider
                        {isSessionDone && submittedDrillsCount < drillExercises.length
                          ? ' · exercices restants facultatifs ouverts'
                          : hasMetStrictThreshold && !isSessionDone
                          ? ' · seuil atteint, entraînement supplémentaire facultatif'
                          : ''})
                      </div>
                      <div className="text-[10px] text-[#475467] dark:text-[#94A3B8] mt-0.5">
                        {adaptivePlan.rationale}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!showExtraPractice && fullDedupedPool.length > drillExercises.length && (
                      <button
                        type="button"
                        onClick={() => setShowExtraPractice(true)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] text-[#0F4C81] dark:text-[#38BDF8] border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                        title="Ajouter des exercices d’approfondissement facultatifs"
                      >
                        S’entraîner davantage
                      </button>
                    )}
                    {(() => {
                      const firstUnsubmittedIdx = drillExercises.findIndex((_, i) => !drillSubmitted[i]);
                      const maxUnlockedDrillIdx =
                        isSessionDone || isPreviousStageReview || isCourseDone || firstUnsubmittedIdx === -1
                          ? Math.max(0, drillExercises.length - 1)
                          : firstUnsubmittedIdx;

                      return drillExercises.map((ex, idx) => {
                        const isChosen = idx === activeDrillIdx;
                        const isPassed = isDrillCorrect(idx);
                        const isFailed = Boolean(drillSubmitted[idx]) && !isPassed;
                        const isExLocked = idx > maxUnlockedDrillIdx && !drillSubmitted[idx];
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            disabled={isExLocked}
                            title={
                              isExLocked
                                ? `Traitez d’abord l’exercice ${idx} avant de passer à l’exercice ${idx + 1}.`
                                : `Exercice ${idx + 1}`
                            }
                            onClick={() => {
                              if (isExLocked) return;
                              setStep7Report(null);
                              setActiveDrillIdx(idx);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 whitespace-nowrap shrink-0 ${
                              isExLocked
                                ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] dark:text-[#64748B] border border-[#E2E6EC] dark:border-[#1F2A3C] opacity-65 cursor-not-allowed'
                                : isChosen
                                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer'
                                : isPassed
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-[#10B981] border border-[#047857] cursor-pointer'
                                : isFailed
                                ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-500 cursor-pointer'
                                : 'bg-white dark:bg-[#111927] text-[#475467] dark:text-[#94A3B8] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-pointer'
                            }`}
                          >
                            {isExLocked && <Lock className="w-3 h-3" />}
                            <span>Ex. {idx + 1}</span>
                            {isPassed && <Check className="w-3 h-3 text-[#047857] dark:text-[#10B981]" />}
                          </button>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Active Exercise Card */}
                {(() => {
                  const currentEx = drillExercises[activeDrillIdx] || drillExercises[0];
                  if (!currentEx) {
                    return (
                      <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-6 text-center text-sm text-[#475467] dark:text-[#94A3B8]">
                        Aucun exercice disponible pour cette séance. Passez à la séance suivante ou relancez l’entraînement.
                      </div>
                    );
                  }
                  const exMode = getDrillMode(activeDrillIdx);
                  const manualVal = drillManualText[activeDrillIdx] || '';
                  const manualEval = drillManualEval[activeDrillIdx];
                  const manualLoading = Boolean(drillManualLoading[activeDrillIdx]);
                  const chosenConfidence = drillConfidence[activeDrillIdx];
                  const hasAnswered =
                    exMode === 'manual'
                      ? manualVal.trim().length > 0
                      : drillAnswers[activeDrillIdx] !== undefined;
                  const isSubmitted = Boolean(drillSubmitted[activeDrillIdx]);
                  const isExerciseLocked = isSubmitted;
                  const isCorrect = isDrillCorrect(activeDrillIdx);

                  const maternelleWordChips = Array.from(
                    new Set(
                      currentEx.options
                        .flatMap((o) => o.split(/[\s,.;:!?()]+/))
                        .filter((w) => w.length >= 3 && w.length <= 14)
                    )
                  ).slice(0, 6);

                  const balancedDrillOptions =
                    exMode === 'manual'
                      ? []
                      : buildBalancedOptions(currentEx.options, `${course.id}_${currentEx.question}`);
                  const selectedDisplayIdx = balancedDrillOptions.findIndex(
                    (o) => o.originalIndex === drillAnswers[activeDrillIdx]
                  );
                  const correctDisplayIdx = balancedDrillOptions.findIndex(
                    (o) => o.originalIndex === currentEx.correctIndex
                  );

                  return (
                    <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 sm:p-6 space-y-5">
                      {/* Segmented Duolingo-inspired Mastery Progress */}
                      <div className="flex items-center gap-1.5" aria-label="Progression de la série d’exercices">
                        {drillExercises.map((_, pIdx) => {
                          const pDone = Boolean(drillSubmitted[pIdx]);
                          const pOk = isDrillCorrect(pIdx);
                          const pActive = pIdx === activeDrillIdx;
                          return (
                            <div
                              key={pIdx}
                              className={`h-2 flex-1 rounded-full transition-all duration-200 ${
                                pDone
                                  ? pOk
                                    ? 'bg-[#047857] dark:bg-[#10B981]'
                                    : 'bg-rose-500 dark:bg-rose-500'
                                  : pActive
                                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8]'
                                  : 'bg-[#E2E6EC] dark:bg-[#1F2A3C]'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E6EC] dark:border-[#1F2A3C]">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] uppercase tracking-wider">
                            {currentEx.typeLabel}
                          </span>
                          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
                          <span className="font-semibold text-[#B45309] dark:text-[#F59E0B]">
                            Niveau : {currentEx.difficulty}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                            {exMode === 'manual' ? (
                              <>
                                <Keyboard className="w-3.5 h-3.5" />
                                <span>Réponse rédigée</span>
                              </>
                            ) : (
                              <>
                                <ListChecks className="w-3.5 h-3.5" />
                                <span>QCM structuré</span>
                              </>
                            )}
                          </span>
                          <div className="font-mono text-[#475467] dark:text-[#94A3B8] tabular-nums">
                            Ex. {activeDrillIdx + 1}/{drillExercises.length}
                          </div>
                        </div>
                      </div>

                      {currentEx.contextPrompt && (
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8] italic bg-white dark:bg-[#111927] p-3 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C]">
                          {currentEx.contextPrompt}
                        </div>
                      )}

                      <div className="space-y-2">
                        <ProtectedTextCanvas
                          text={currentEx.question}
                          fontSize={15}
                          className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-3"
                        />
                        {speechAvailable && (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeech(currentEx.question)}
                            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Écouter la question</span>
                          </button>
                        )}
                      </div>

                      <QuizInteractive3DStage
                        questionKey={`drill_${course.id}_${activeSession.id}_${activeDrillIdx}_${practiceRoundSeed}`}
                        options={balancedDrillOptions.map((o) => o.label)}
                        selectedIndex={selectedDisplayIdx >= 0 ? selectedDisplayIdx : null}
                        correctIndex={isSubmitted && correctDisplayIdx >= 0 ? correctDisplayIdx : null}
                        evaluationState={isSubmitted ? (isCorrect ? 'correct' : 'incorrect') : 'idle'}
                        inputMode={exMode === 'manual' ? 'manual' : 'qcm'}
                        disabled={isExerciseLocked}
                        domainLabel={currentEx.typeLabel}
                        onSelectOption={(dispIdx) => {
                          if (isExerciseLocked) return;
                          const picked = balancedDrillOptions[dispIdx];
                          if (!picked) return;
                          setDrillAnswers((prev) => ({
                            ...prev,
                            [activeDrillIdx]: picked.originalIndex,
                          }));
                        }}
                      />

                      {exMode === 'manual' ? (
                        <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-3">
                          <label className="block text-xs font-bold text-[#101828] dark:text-[#F1F5F9]">
                            Rédigez votre réponse manuellement (corrigée en temps réel par l’IA) :
                          </label>
                          <div className="flex items-start gap-2">
                            {stage.category === 'maternelle' ? (
                              <input
                                type="text"
                                disabled={isExerciseLocked || manualLoading}
                                value={manualVal}
                                onChange={(e) =>
                                  setDrillManualText((prev) => ({
                                    ...prev,
                                    [activeDrillIdx]: e.target.value,
                                  }))
                                }
                                placeholder="Ex : 3, rouge, rond, bonjour..."
                                className="flex-1 min-w-0 px-4 py-3 text-sm font-semibold rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] bg-[#F7F8FA] dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                              />
                            ) : (
                              <textarea
                                rows={3}
                                disabled={isExerciseLocked || manualLoading}
                                value={manualVal}
                                onChange={(e) =>
                                  setDrillManualText((prev) => ({
                                    ...prev,
                                    [activeDrillIdx]: e.target.value,
                                  }))
                                }
                                placeholder="Rédigez votre résultat, raisonnement ou calcul avec vos propres mots..."
                                className="flex-1 min-w-0 px-4 py-2.5 text-xs rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] bg-[#F7F8FA] dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                              />
                            )}
                            <VoiceMicButton
                              lang="fr"
                              onTranscript={(txt) =>
                                setDrillManualText((prev) => ({
                                  ...prev,
                                  [activeDrillIdx]: `${prev[activeDrillIdx] ? prev[activeDrillIdx] + ' ' : ''}${txt}`,
                                }))
                              }
                              onError={(msg) => setDrillVoiceError(msg)}
                              label="Dicter"
                            />
                          </div>

                          {drillVoiceError && (
                            <div className="text-[11px] text-[#B45309] dark:text-[#F59E0B]">
                              {drillVoiceError}
                            </div>
                          )}

                          {stage.category === 'maternelle' && !isExerciseLocked && (
                            <div className="space-y-2 pt-1">
                              <div className="text-[11px] font-semibold text-[#475467] dark:text-[#94A3B8]">
                                Touches rapides pour remplir facilement :
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    onClick={() =>
                                      setDrillManualText((prev) => ({
                                        ...prev,
                                        [activeDrillIdx]: `${prev[activeDrillIdx] ? prev[activeDrillIdx] + ' ' : ''}${num}`,
                                      }))
                                    }
                                    className="w-9 h-9 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-[#F7F8FA] dark:bg-[#182235] hover:border-[#0F4C81] text-sm font-mono font-bold text-[#101828] dark:text-[#F1F5F9] cursor-pointer"
                                  >
                                    {num}
                                  </button>
                                ))}
                                {maternelleWordChips.map((chip) => (
                                  <button
                                    key={chip}
                                    type="button"
                                    onClick={() =>
                                      setDrillManualText((prev) => ({
                                        ...prev,
                                        [activeDrillIdx]: `${prev[activeDrillIdx] ? prev[activeDrillIdx] + ' ' : ''}${chip}`,
                                      }))
                                    }
                                    className="px-3 h-9 rounded-lg border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 bg-[#0F4C81]/5 dark:bg-[#38BDF8]/10 text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer"
                                  >
                                    {chip}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {manualEval?.error && (
                            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs text-red-900 dark:text-red-200">
                              {manualEval.error}
                            </div>
                          )}

                          {manualEval && !manualEval.error && (
                            <div
                              className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                                manualEval.passed
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-[#047857]/40 text-emerald-950 dark:text-emerald-100'
                                  : 'bg-amber-50 dark:bg-amber-950/40 border-[#B45309]/40 text-amber-950 dark:text-amber-100'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1 font-bold">
                                <span>
                                  Correction IA en temps réel : {manualEval.scorePct}%{' '}
                                  {manualEval.passed ? '— Validé !' : '— À consolider'}
                                </span>
                                {typeof manualEval.passThreshold === 'number' && (
                                  <span className="text-[10px] font-mono opacity-80">
                                    Seuil exigé ({stage.title}) : {manualEval.passThreshold}%
                                  </span>
                                )}
                              </div>
                              {manualEval.levelCriterion && (
                                <div className="text-[11px] font-medium opacity-85">
                                  Exigence du niveau : {manualEval.levelCriterion}
                                </div>
                              )}
                              <p>{manualEval.feedback}</p>
                              {Array.isArray(manualEval.reasoningSteps) && manualEval.reasoningSteps.length > 0 && (
                                <ul className="list-disc list-inside space-y-0.5 text-[11px] opacity-90">
                                  {manualEval.reasoningSteps.map((st, idx) => (
                                    <li key={idx}>{st}</li>
                                  ))}
                                </ul>
                              )}
                              {typeof manualEval.reasoningSteps === 'string' && manualEval.reasoningSteps.trim() && (
                                <div className="pt-1 border-t border-current/15 text-[11px] opacity-95">
                                  <span className="font-semibold">Raisonnement détaillé : </span>
                                  {manualEval.reasoningSteps}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {buildBalancedOptions(
                            currentEx.options,
                            `${course.id}_${currentEx.question}`
                          ).map((optItem, displayIdx) => {
                            const chosen = drillAnswers[activeDrillIdx] === optItem.originalIndex;
                            const isRightChoice =
                              isSubmitted && optItem.originalIndex === currentEx.correctIndex;
                            const isWrongChosen = isSubmitted && chosen && !isRightChoice;
                            return (
                              <button
                                key={optItem.originalIndex}
                                type="button"
                                disabled={isExerciseLocked}
                                onClick={() => {
                                  if (isExerciseLocked) return;
                                  setDrillAnswers((prev) => ({
                                    ...prev,
                                    [activeDrillIdx]: optItem.originalIndex,
                                  }));
                                }}
                                className={`p-4 rounded-xl border text-left text-xs font-medium transition-all ${
                                  isExerciseLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                                } ${
                                  isRightChoice
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-[#047857] text-[#101828] dark:text-[#F1F5F9] ring-2 ring-[#047857]'
                                    : isWrongChosen
                                    ? 'bg-red-50 dark:bg-red-950/60 border-red-500 text-[#101828] dark:text-[#F1F5F9]'
                                    : chosen
                                    ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 border-[#0F4C81] dark:border-[#38BDF8] text-[#101828] dark:text-[#F1F5F9] ring-2 ring-[#0F4C81] dark:ring-[#38BDF8]'
                                    : isExerciseLocked
                                    ? 'bg-white/70 dark:bg-[#111927]/60 border-[#E2E6EC] dark:border-[#1F2A3C] text-[#475467] opacity-75'
                                    : 'bg-white dark:bg-[#111927] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81] dark:hover:border-[#38BDF8]'
                                }`}
                              >
                                <div className="flex items-start gap-2.5">
                                  <span className="w-5 h-5 rounded-md bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] flex items-center justify-center text-[10px] font-mono font-bold shrink-0">
                                    {String.fromCharCode(65 + displayIdx)}
                                  </span>
                                  <span>{optItem.label}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Auto-évaluation avant réponse */}
                      <div className="p-3.5 rounded-xl bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2">
                        <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9]">
                          Auto-évaluation avant réponse : choisis ton degré de certitude
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'maitrise', label: 'Je maîtrise' },
                              { id: 'hesite', label: 'J’hésite' },
                              { id: 'ne_sais_pas', label: 'Je ne sais pas' },
                            ] as Array<{ id: ConfidenceLevel; label: string }>
                          ).map((opt) => {
                            const selected = chosenConfidence === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={isExerciseLocked}
                                onClick={() =>
                                  setDrillConfidence((prev) => ({
                                    ...prev,
                                    [activeDrillIdx]: opt.id,
                                  }))
                                }
                                className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed ${
                                  selected
                                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                                    : 'bg-[#F7F8FA] dark:bg-[#182235] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Validation Verdict & 4-Block Explanation */}
                      {isSubmitted && (
                        <div
                          className={`p-5 rounded-xl border text-xs space-y-3 ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-[#047857] text-emerald-950 dark:text-emerald-100'
                              : 'bg-red-50 dark:bg-red-950/35 border-red-500 text-red-950 dark:text-red-100'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-2 text-sm">
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#10B981] shrink-0" />
                                <span>Exact ! Voici la décomposition complète pour ancrer la notion.</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                                <span>Réponse enregistrée (tentative verrouillée). Lisez l’analyse ci-dessous puis poursuivez.</span>
                              </>
                            )}
                          </div>

                          <p className="leading-relaxed font-medium">{currentEx.explanation}</p>
                          {chosenConfidence && (
                            <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-white/80 dark:bg-[#111927]/80 border border-current/15 font-medium">
                              <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>
                                {getStrategyEncouragement(isCorrect, chosenConfidence, 'quiz')}
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            {currentEx.corePrinciple && (
                              <div className="bg-white/95 dark:bg-[#111927] p-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1">
                                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                                  1. Principe fondamental
                                </div>
                                <p className="text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                                  {currentEx.corePrinciple}
                                </p>
                              </div>
                            )}

                            {currentEx.memoryAnchor && (
                              <div className="bg-amber-50/90 dark:bg-amber-950/35 p-3.5 rounded-xl border border-[#B45309]/35 space-y-1">
                                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
                                  2. Ancrage mémoriel
                                </div>
                                <p className="text-amber-950 dark:text-amber-100 font-semibold leading-relaxed">
                                  {currentEx.memoryAnchor}
                                </p>
                              </div>
                            )}
                          </div>

                          {currentEx.detailedResolution && (
                            <div className="bg-white/95 dark:bg-[#111927] p-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1.5">
                              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#047857] dark:text-[#10B981]">
                                3. Démonstration pas à pas
                              </div>
                              <p className="text-[#101828] dark:text-[#F1F5F9] whitespace-pre-line leading-relaxed">
                                {currentEx.detailedResolution}
                              </p>
                            </div>
                          )}

                          {currentEx.trapBreakdown && (
                            <div className="bg-white/95 dark:bg-[#111927] p-3.5 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-1">
                              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                4. Analyse des pièges
                              </div>
                              <p className="text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                                {currentEx.trapBreakdown}
                              </p>
                            </div>
                          )}

                          {!isCorrect && (
                            <div className="pt-2 border-t border-red-200 dark:border-red-800/60 space-y-2">
                              {(() => {
                                const chosenOpt = currentEx.options[drillAnswers[activeDrillIdx]] || '';
                                const miscId = inferMisconceptionId(course.id, chosenOpt);
                                const miscMeta = getMisconceptionMeta(miscId);
                                const diag = drillDiagnosisMap[activeDrillIdx];
                                return (
                                  <>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="text-[11px] font-semibold text-red-800 dark:text-red-200">
                                        Idée fausse ciblée : <span className="font-mono">{miscMeta.id}</span> — {miscMeta.label}
                                      </div>
                                      <button
                                        type="button"
                                        disabled={drillDiagLoading}
                                        onClick={() => handleDiagnoseDrillError(activeDrillIdx)}
                                        className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                                      >
                                        {drillDiagLoading
                                          ? 'Analyse en cours...'
                                          : 'Diagnostiquer cette erreur (Mentor IA)'}
                                      </button>
                                    </div>
                                    {diag && (
                                      <div className="p-3 rounded-xl bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] space-y-1.5">
                                        <div className="text-[11px] font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                                          Diagnostic en 3 temps {diag.offlineStaticFallback ? '(Banque vérifiée hors-ligne)' : '(Mentor IA)'}
                                        </div>
                                        <p><strong>Ce qui est juste :</strong> {diag.understoodWell}</p>
                                        <p><strong>Erreur détectée :</strong> {diag.detectedMisconception}</p>
                                        <p><strong>Règle & exemple :</strong> {diag.correctRuleAndExample}</p>
                                      </div>
                                    )}
                                  </>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Calibration & Correction 7 étapes */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                        <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">
                          <span>Calibration automatique : </span>
                          <strong className="text-[#0F4C81] dark:text-[#38BDF8]">{difficultyTier}</strong>
                          <span> · Progression séquentielle dans l’ordre.</span>
                        </div>

                        {isSubmitted && (
                          <button
                            type="button"
                            disabled={step7Loading}
                            onClick={async () => {
                              setStep7Loading(true);
                              try {
                                const chosenIdx = drillAnswers[activeDrillIdx];
                                const resp = await fetch('/api/evaluate-exercise-7', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    learnerName,
                                    age: learnerAge,
                                    stageTitle: stage.title,
                                    courseName: course.name,
                                    question: currentEx.question,
                                    expectedAnswer:
                                      (currentEx as LessonExercise & { origCorrectAnswer?: string }).origCorrectAnswer ||
                                      currentEx.options[currentEx.correctIndex],
                                    userAnswer:
                                      exMode === 'manual'
                                        ? manualVal
                                        : chosenIdx !== undefined
                                        ? currentEx.options[chosenIdx]
                                        : '',
                                    difficulty: difficultyTier,
                                  }),
                                });
                                const data = await resp.json();
                                if (data.success) setStep7Report(data);
                              } finally {
                                setStep7Loading(false);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {step7Loading ? 'Analyse 7 étapes...' : 'Grille de correction (7 étapes)'}
                          </button>
                        )}
                      </div>

                      {step7Report && (
                        <div className="p-4 rounded-xl bg-white dark:bg-[#111927] border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 space-y-2.5 text-xs text-[#101828] dark:text-[#F1F5F9]">
                          <div className="flex items-center justify-between font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                            <span>Correction Pédagogique Structurée (7 Étapes)</span>
                            <span className="font-mono tabular-nums">{step7Report.scoreOn20}/20</span>
                          </div>
                          <p><strong>1. Verdict :</strong> {step7Report.steps.verdict}</p>
                          <p><strong>2. Compétence & Bloom :</strong> {step7Report.steps.competenceAndBloom}</p>
                          <p><strong>3. Règle & Source :</strong> {step7Report.steps.ruleAndSource}</p>
                          <p><strong>4. Démonstration :</strong> {step7Report.steps.detailedDemonstration}</p>
                          <p><strong>5. Diagnostic :</strong> {step7Report.steps.errorDiagnosis}</p>
                          <p><strong>6. Méthode alternative :</strong> {step7Report.steps.alternativeMethod}</p>
                          <p><strong>7. Consolidation :</strong> {step7Report.steps.consolidationExercise}</p>
                          <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[#047857] dark:text-[#10B981] font-medium">
                              {step7Report.enterpriseTransferTip}
                            </span>
                            {onOpenEnterpriseSimulator && (
                              <button
                                type="button"
                                disabled={!canOpenEnterprise}
                                onClick={canOpenEnterprise ? onOpenEnterpriseSimulator : undefined}
                                title={canOpenEnterprise ? 'Ouvrir mon entreprise simulée' : enterpriseLockLabel}
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                  canOpenEnterprise
                                    ? 'bg-[#047857] hover:bg-[#065F46] text-white cursor-pointer'
                                    : 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] cursor-not-allowed'
                                }`}
                              >
                                {canOpenEnterprise
                                  ? 'Appliquer dans mon entreprise simulée'
                                  : enterpriseLockLabel || 'Simulateur Entreprise (Palier 9 requis)'}
                              </button>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2">
                            {contestTicketId ? (
                              <div className="p-2.5 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#0F4C81]/30">
                                <strong>Contestation enregistrée (#{contestTicketId}) :</strong> le score initial ({step7Report.scoreOn20}/20) est conservé et la révision indépendante est en file d’examen.
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={contestReason}
                                  onChange={(e) => setContestReason(e.target.value)}
                                  placeholder="Motif précis si vous contestez cette correction IA..."
                                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg text-[#101828] dark:text-[#F1F5F9]"
                                />
                                <button
                                  type="button"
                                  disabled={contestSubmitting || contestReason.trim().length < 8}
                                  onClick={async () => {
                                    setContestSubmitting(true);
                                    setContestError(null);
                                    try {
                                      const r = await fetch('/api/ai-contest', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                          learnerName,
                                          courseName: course.name,
                                          context: currentEx.question.slice(0, 180),
                                          initialScore: `${step7Report.scoreOn20}/20`,
                                          reason: contestReason.trim(),
                                        }),
                                      });
                                      const data = await r.json();
                                      if (data.success && data.contest?.id) {
                                        setContestTicketId(data.contest.id);
                                      } else {
                                        setContestError(data.error || 'Contestation impossible.');
                                      }
                                    } catch {
                                      setContestError('Connexion indisponible pour déposer la contestation.');
                                    } finally {
                                      setContestSubmitting(false);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-[11px] font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  {contestSubmitting ? 'Envoi...' : 'Contester une décision IA'}
                                </button>
                              </div>
                            )}
                            {contestError && (
                              <div className="text-[11px] text-red-600 dark:text-red-400">{contestError}</div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            exMode === 'manual'
                              ? handleCheckManualAnswer(activeDrillIdx)
                              : handleCheckDrillAnswer(activeDrillIdx)
                          }
                          disabled={
                            !hasAnswered ||
                            !chosenConfidence ||
                            isExerciseLocked ||
                            manualLoading
                          }
                          className={`px-5 py-2.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 ${
                            isExerciseLocked
                              ? isCorrect
                                ? 'bg-[#047857] text-white opacity-90 cursor-not-allowed'
                                : 'bg-[#475467] text-white opacity-85 cursor-not-allowed'
                              : !hasAnswered || !chosenConfidence || manualLoading
                              ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] opacity-45 cursor-not-allowed'
                              : 'bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                          }`}
                        >
                          {manualLoading
                            ? 'Analyse de votre réponse...'
                            : isSubmitted
                            ? isCorrect
                              ? 'Réponse déjà validée (verrouillée)'
                              : 'Réponse déjà enregistrée (verrouillée)'
                            : !chosenConfidence
                            ? 'Choisis ton auto-évaluation ci-dessus'
                            : exMode === 'manual'
                            ? 'Corriger ma réponse'
                            : isSessionDone
                            ? 'Valider cet exercice facultatif'
                            : 'Valider définitivement ma réponse'}
                        </button>

                        <div className="flex items-center gap-2">
                          {activeDrillIdx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setStep7Report(null);
                                setActiveDrillIdx(activeDrillIdx - 1);
                              }}
                              className="px-3 py-2 bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Précédent</span>
                            </button>
                          )}
                          {activeDrillIdx < drillExercises.length - 1 && (() => {
                            const canAdvanceToNextDrill =
                              isSubmitted ||
                              isSessionDone ||
                              isPreviousStageReview ||
                              isCourseDone ||
                              Boolean(drillSubmitted[activeDrillIdx + 1]);
                            return (
                              <button
                                type="button"
                                disabled={!canAdvanceToNextDrill}
                                onClick={() => {
                                  if (!canAdvanceToNextDrill) return;
                                  setStep7Report(null);
                                  setActiveDrillIdx(activeDrillIdx + 1);
                                }}
                                title={
                                  canAdvanceToNextDrill
                                    ? 'Passer à l’exercice suivant'
                                    : 'Validez d’abord cet exercice pour débloquer le suivant.'
                                }
                                className={`px-3 py-2 border rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 ${
                                  canAdvanceToNextDrill
                                    ? 'bg-white dark:bg-[#111927] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] cursor-pointer'
                                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#64748B] cursor-not-allowed opacity-70'
                                }`}
                              >
                                {!canAdvanceToNextDrill && <Lock className="w-3 h-3 shrink-0" />}
                                <span>{canAdvanceToNextDrill ? 'Exercice suivant' : 'Suivant verrouillé'}</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Official Session Validation Banner */}
                <div className="bg-[#F7F8FA] dark:bg-[#0B111B] p-5 rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Validation Officielle de la Séance ({activeSession.durationHours}h)</span>
                    </div>
                    <div className="text-[11px] text-[#475467] dark:text-[#94A3B8] mt-0.5">
                      {isAllDrillsPassed
                        ? `${drillExercises.length}/${drillExercises.length} exercices résolus avec succès !`
                        : hasMetStrictThreshold && !isSessionDone
                        ? `Seuil ${requiredDrillsCount}/${drillExercises.length} atteint ! Vous pouvez valider la séance maintenant ou continuer librement les exercices restants (facultatif).`
                        : isSessionDone && submittedDrillsCount < drillExercises.length
                        ? `Séance validée (${correctDrillsCount}/${drillExercises.length} réussis). Les exercices non traités restent ouverts de façon facultative.`
                        : allCurrentDrillsSubmitted
                        ? `Série terminée (${correctDrillsCount}/${drillExercises.length} réussis, ${requiredDrillsCount} requis). Passez à la série suivante avec de nouvelles variantes.`
                        : `Règle d'excellence AEHS : minimum ${formatFrenchCount(requiredDrillsCount, 'exercice')} sur ${drillExercises.length} requis pour valider la séance.`}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {isSessionDone ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-[#10B981] font-bold text-xs rounded-lg flex items-center gap-1.5 border border-[#047857]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Séance validée</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            shareCourseProgressOnWhatsApp({
                              learnerName: learnerName || 'Élève',
                              courseName: course.name,
                              stageTitle: stage.title,
                              stageOrder: stage.order,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                          title="Partager cette validation sur WhatsApp"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Partager</span>
                        </button>
                        <div className="flex items-center gap-1 text-[10px]">
                          {satisfactionSent ? (
                            <span className="text-[#475467] dark:text-[#94A3B8] px-2">
                              Merci pour votre retour !
                            </span>
                          ) : (
                            <>
                              <span className="text-[#475467] dark:text-[#94A3B8] mr-0.5">Durée :</span>
                              {(
                                [
                                  ['trop_long', 'Trop long'],
                                  ['juste_bien', 'Juste bien'],
                                  ['trop_rapide', 'Trop rapide'],
                                ] as Array<[SatisfactionPulse, string]>
                              ).map(([val, label]) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => {
                                    trackSatisfactionPulse(val);
                                    setSatisfactionSent(val);
                                  }}
                                  className="px-2 py-1 rounded-md bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81] font-medium cursor-pointer"
                                >
                                  {label}
                                </button>
                              ))}
                            </>
                          )}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isSessionDone && hasMetStrictThreshold) {
                            const elapsedSec = Math.max(
                              15,
                              Math.round((Date.now() - sessionOpenedAtRef.current) / 1000)
                            );
                            trackSessionCompleteMetric(elapsedSec);
                            onCompleteSession(course, activeSession.id, activeSession.durationHours, {
                              focusActive: focusMode && focusBonusActive,
                              confidenceSummary: computeConfidenceSummary(
                                drillSubmitted,
                                drillAnswers,
                                drillManualPassed
                              ),
                            });
                          }
                        }}
                        disabled={!hasMetStrictThreshold || isSessionDone}
                        className="px-5 py-2.5 bg-[#047857] hover:bg-[#065F46] disabled:opacity-45 text-white font-bold text-xs rounded-lg cursor-pointer transition-all whitespace-nowrap shrink-0"
                      >
                        Valider Officiellement la Séance (+{activeSession.durationHours}h)
                      </button>
                    )}

                    {allCurrentDrillsSubmitted && !isSessionDone && !hasMetStrictThreshold && (
                      <button
                        type="button"
                        onClick={() => {
                          const keysToRemember = drillExercises.map((item) =>
                            normalizeExerciseQuestionKey(item.question)
                          );
                          const missedSkills = Array.from(
                            new Set(
                              drillExercises
                                .filter((_, idx) => !isDrillCorrect(idx))
                                .map((item) => inferCompetencyTag(item, activeSession.title))
                            )
                          );
                          setSeenQuestionKeys((prev) =>
                            Array.from(new Set([...prev, ...keysToRemember]))
                          );
                          setRemediationCompetencies(missedSkills);
                          setShowExtraPractice(false);
                          setPracticeRoundSeed((s) => s + 1);
                          setDrillAnswers({});
                          setDrillSubmitted({});
                          setDrillInputMode({});
                          setDrillManualText({});
                          setDrillManualPassed({});
                          setDrillManualEval({});
                          setDrillConfidence({});
                          setActiveDrillIdx(0);
                          setStep7Report(null);
                        }}
                        className="px-4 py-2.5 bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Reprise ciblée (nouvelles variantes)</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {activeSessionIdx < course.sessions.length - 1 && isSessionDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSessionIdx(activeSessionIdx + 1);
                          setStudyTab('cours');
                        }}
                        className="px-4 py-2.5 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        Séance suivante →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: ATELIERS PRATIQUES & CAS D'ENTREPRISE */}
            {studyTab === 'simulateur' && (
              <div className="space-y-6">
                {course.simType === 'counting' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                          Atelier Manipulable : Compter avec des Jetons
                        </h4>
                        <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
                          Ajoutez ou retirez des jetons pour observer la quantité (jusqu’à {maxBlockLimit}).
                        </p>
                      </div>
                      <div className="text-2xl font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        {blockCount}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 min-h-[44px] items-center">
                      {Array.from({ length: blockCount }).map((_, i) => (
                        <div
                          key={i}
                          className="w-9 h-9 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-mono text-xs font-bold flex items-center justify-center tabular-nums"
                        >
                          {i + 1}
                        </div>
                      ))}
                      {blockCount === 0 && (
                        <span className="text-xs text-[#475467] dark:text-[#94A3B8]">Aucun jeton sur la table (0)</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setBlockCount((c) => Math.max(0, c - 1))}
                        className="px-3.5 py-2 bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81] text-[#101828] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Minus className="w-3.5 h-3.5" /> Retirer 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlockCount((c) => Math.min(maxBlockLimit, c + 1))}
                        className="px-3.5 py-2 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlockCount(1)}
                        className="px-3 py-2 text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9] text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Remettre à 1
                      </button>
                    </div>
                  </div>
                )}

                {course.simType === 'sensory' && (
                  <div className="space-y-4">
                    <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">Atelier des Couleurs</h4>
                          <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
                            Touchez une couleur pour l’écouter et découvrir son repère concret.
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">{selectedColor}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { name: 'Rouge', bg: 'bg-red-600', ex: 'Comme une tomate mûre' },
                          { name: 'Jaune', bg: 'bg-[#B45309]', ex: 'Comme un épi doré' },
                          { name: 'Bleu', bg: 'bg-[#0F4C81]', ex: 'Comme le fleuve calme' },
                          { name: 'Vert', bg: 'bg-[#047857]', ex: 'Comme les feuilles vives' },
                        ].map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => {
                              const label = `${c.name} — ${c.ex}`;
                              setSelectedColor(label);
                              if (speechAvailable) speakFrench(label, { rate: 0.9 });
                            }}
                            className={`p-4 rounded-xl ${c.bg} text-white font-bold text-sm hover:opacity-90 transition-opacity cursor-pointer text-left`}
                          >
                            <div>{c.name}</div>
                            <div className="text-[11px] font-normal opacity-90 mt-1">{c.ex}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">Rond ou Carré ?</h4>
                          <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
                            Touchez la forme demandée : <span className="font-bold uppercase text-[#0F4C81] dark:text-[#38BDF8]">{shapeTarget}</span>
                          </p>
                        </div>
                        {shapeFeedback && (
                          <span className="text-xs font-bold text-[#047857] dark:text-[#10B981]">{shapeFeedback}</span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-6">
                        <button
                          type="button"
                          onClick={() => {
                            if (shapeTarget === 'rond') {
                              setShapeFeedback('Bravo ! Le rond roule sans coin.');
                              if (speechAvailable) speakFrench('Bravo ! C’est le rond qui roule.');
                            } else {
                              setShapeFeedback('C’est un rond. On cherche le carré !');
                            }
                          }}
                          className="w-20 h-20 rounded-full bg-[#0F4C81] hover:bg-[#0D3F6B] text-white font-bold text-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                        >
                          Rond
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (shapeTarget === 'carre') {
                              setShapeFeedback('Bravo ! Le carré a 4 côtés droits.');
                              if (speechAvailable) speakFrench('Bravo ! C’est le carré avec ses coins.');
                            } else {
                              setShapeFeedback('C’est un carré. On cherche le rond !');
                            }
                          }}
                          className="w-20 h-20 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-bold text-xs flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                        >
                          Carré
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShapeTarget((t) => (t === 'rond' ? 'carre' : 'rond'));
                            setShapeFeedback('');
                          }}
                          className="px-3 py-2 text-xs font-medium text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9] cursor-pointer"
                        >
                          Changer la consigne
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'pocket_money' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur d’Achat & Rendu de Monnaie</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">
                          Billet donné au commerçant (CDF)
                        </label>
                        <input
                          type="number"
                          step="100"
                          value={moneyGiven}
                          onChange={(e) => setMoneyGiven(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">
                          Prix de l’article acheté (CDF)
                        </label>
                        <input
                          type="number"
                          step="100"
                          value={itemPrice}
                          onChange={(e) => setItemPrice(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-4 flex items-center justify-between">
                      <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Monnaie à rendre :</div>
                      <div className="text-lg font-mono font-bold text-[#047857] dark:text-[#10B981] tabular-nums">
                        {moneyGiven >= itemPrice ? `${(moneyGiven - itemPrice).toLocaleString()} CDF` : 'Argent insuffisant'}
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'finance' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Financier : Capital Social & Dividende par Action</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Nombre d’actions</label>
                        <input
                          type="number"
                          value={nbShares}
                          onChange={(e) => setNbShares(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Valeur nominale (CDF)</label>
                        <input
                          type="number"
                          value={nominalValue}
                          onChange={(e) => setNominalValue(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Bénéfice distribuable (CDF)</label>
                        <input
                          type="number"
                          value={netProfit}
                          onChange={(e) => setNetProfit(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Capital Social Total</div>
                        <div className="text-sm font-mono font-bold text-[#101828] dark:text-[#F1F5F9] tabular-nums">
                          {(nbShares * nominalValue).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Dividende par Action</div>
                        <div className="text-sm font-mono font-bold text-[#047857] dark:text-[#10B981] tabular-nums">
                          {Math.round(netProfit / nbShares).toLocaleString()} CDF / action
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'accounting' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Bilan & Équilibre Financier (FRNG, BFR, Trésorerie)</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Capitaux Propres (CDF)</label>
                        <input
                          type="number"
                          value={capitauxPropres}
                          onChange={(e) => setCapitauxPropres(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Actif Immobilisé (CDF)</label>
                        <input
                          type="number"
                          value={actifImmo}
                          onChange={(e) => setActifImmo(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Actif Circulant (CDF)</label>
                        <input
                          type="number"
                          value={actifCirc}
                          onChange={(e) => setActifCirc(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Passif Circulant (CDF)</label>
                        <input
                          type="number"
                          value={passifCirc}
                          onChange={(e) => setPassifCirc(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">FRNG</div>
                        <div className="text-sm font-mono font-bold text-[#101828] dark:text-[#F1F5F9] tabular-nums">
                          {(capitauxPropres - actifImmo).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">BFR</div>
                        <div className="text-sm font-mono font-bold text-[#101828] dark:text-[#F1F5F9] tabular-nums">
                          {(actifCirc - passifCirc).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Trésorerie Nette</div>
                        <div
                          className={`text-sm font-mono font-bold tabular-nums ${
                            capitauxPropres - actifImmo - (actifCirc - passifCirc) >= 0
                              ? 'text-[#047857] dark:text-[#10B981]'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {(capitauxPropres - actifImmo - (actifCirc - passifCirc)).toLocaleString()} CDF
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'tax' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Fiscal : IBP (30%) & Minimum 1% CA</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Chiffre d’affaires annuel HT (CDF)</label>
                        <input
                          type="number"
                          value={caAnnuel}
                          onChange={(e) => setCaAnnuel(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Charges déductibles justifiées (CDF)</label>
                        <input
                          type="number"
                          value={chargesDed}
                          onChange={(e) => setChargesDed(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Résultat fiscal</div>
                        <div className="text-sm font-mono font-bold text-[#101828] dark:text-[#F1F5F9] tabular-nums">
                          {Math.max(0, caAnnuel - chargesDed).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Minimum 1% CA</div>
                        <div className="text-sm font-mono font-bold text-[#B45309] dark:text-[#F59E0B] tabular-nums">
                          {Math.round(caAnnuel * 0.01).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3">
                        <div className="text-xs text-[#475467] dark:text-[#94A3B8]">Impôt dû (IBP)</div>
                        <div className="text-sm font-mono font-bold text-[#047857] dark:text-[#10B981] tabular-nums">
                          {Math.max(
                            Math.round(Math.max(0, caAnnuel - chargesDed) * 0.3),
                            Math.round(caAnnuel * 0.01)
                          ).toLocaleString()} CDF
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'math_fin' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Capitalisation & Valeur Future</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Capital initial (CDF)</label>
                        <input
                          type="number"
                          value={finPrincipal}
                          onChange={(e) => setFinPrincipal(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Taux annuel (%)</label>
                        <input
                          type="number"
                          value={finRatePct}
                          onChange={(e) => setFinRatePct(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Durée (ans)</label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={finYears}
                          onChange={(e) => setFinYears(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3 flex items-center justify-between">
                      <span className="text-xs text-[#475467] dark:text-[#94A3B8]">Valeur acquise composée :</span>
                      <span className="text-sm font-mono font-bold text-[#047857] dark:text-[#10B981] tabular-nums">
                        {Math.round(finPrincipal * Math.pow(1 + finRatePct / 100, finYears)).toLocaleString()} CDF
                      </span>
                    </div>
                  </div>
                )}

                {course.simType === 'production_ro' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Seuil de Rentabilité & Production</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Charges fixes (CDF)</label>
                        <input
                          type="number"
                          value={roFixedCost}
                          onChange={(e) => setRoFixedCost(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Prix de vente unitaire (CDF)</label>
                        <input
                          type="number"
                          value={roUnitPrice}
                          onChange={(e) => setRoUnitPrice(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Coût variable unitaire (CDF)</label>
                        <input
                          type="number"
                          value={roVarCost}
                          onChange={(e) => setRoVarCost(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3 flex items-center justify-between">
                      <span className="text-xs text-[#475467] dark:text-[#94A3B8]">Point mort (unités à produire) :</span>
                      <span className="text-sm font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        {roUnitPrice > roVarCost
                          ? `${Math.ceil(roFixedCost / (roUnitPrice - roVarCost)).toLocaleString()} unités`
                          : 'Marge unitaire négative'}
                      </span>
                    </div>
                  </div>
                )}

                {course.simType === 'marketing' && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Tunnel Commercial & Marge</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Prospects contactés</label>
                        <input
                          type="number"
                          value={mktLeads}
                          onChange={(e) => setMktLeads(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Conversion (%)</label>
                        <input
                          type="number"
                          value={mktConvPct}
                          onChange={(e) => setMktConvPct(Math.max(0, Math.min(100, Number(e.target.value))))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Marge unitaire (CDF)</label>
                        <input
                          type="number"
                          value={mktMarginUnit}
                          onChange={(e) => setMktMarginUnit(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3 flex items-center justify-between">
                      <span className="text-xs text-[#475467] dark:text-[#94A3B8]">Marge commerciale générée :</span>
                      <span className="text-sm font-mono font-bold text-[#047857] dark:text-[#10B981] tabular-nums">
                        {Math.round(mktLeads * (mktConvPct / 100) * mktMarginUnit).toLocaleString()} CDF
                      </span>
                    </div>
                  </div>
                )}

                {(course.simType === 'entrepreneurship' || course.simType === 'law_case' || course.simType === 'hr_payroll' || course.simType === 'project_gantt') && (
                  <div className="bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                      <Calculator className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                      <span>Simulateur Masse Salariale & Dotation Projet</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Enveloppe de base mensuelle (CDF)</label>
                        <input
                          type="number"
                          value={hrBaseSalary}
                          onChange={(e) => setHrBaseSalary(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#475467] dark:text-[#94A3B8] mb-1">Majoration / Aléas (%)</label>
                        <input
                          type="number"
                          value={hrOvertimePct}
                          onChange={(e) => setHrOvertimePct(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg p-3 flex items-center justify-between">
                      <span className="text-xs text-[#475467] dark:text-[#94A3B8]">Coût total budgété :</span>
                      <span className="text-sm font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        {Math.round(hrBaseSalary * (1 + hrOvertimePct / 100)).toLocaleString()} CDF
                      </span>
                    </div>
                  </div>
                )}

                {/* Real Enterprise Practice Workbench */}
                {course.practiceScenario && (
                  <div className="bg-[#F7F8FA] dark:bg-[#182235]/70 border border-[#0F4C81]/25 dark:border-[#38BDF8]/25 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#101828] dark:text-[#F1F5F9]">
                        <Briefcase className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                        <span>Pratique Réelle en Entreprise · {course.practiceScenario.roleTitle}</span>
                      </div>
                      {isPracticeDone && (
                        <span className="text-xs font-semibold text-[#047857] dark:text-[#10B981] flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Cas pratique validé
                        </span>
                      )}
                    </div>

                    {isPracticeBlockedByPrep && onCompletePrepTraining && (
                      <div className="space-y-2.5">
                        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-[#B45309]/40 rounded-xl text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                          <Lock className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B] shrink-0 mt-0.5" />
                          <span>
                            <strong>Pré-entraînement préalable requis :</strong> validez d’abord les 3 drills + l’audit d’anomalie de {stage.title} ci-dessous avant de soumettre ce cas pratique en entreprise.
                          </span>
                        </div>
                        <WealthAndPrepTrainingPanel
                          stageId={stage.id}
                          stageTitle={stage.title}
                          completedPrepTrainingIds={completedPrepTrainingIds}
                          wealthMilestonesCompleted={wealthMilestonesCompleted}
                          onCompletePrepTraining={onCompletePrepTraining}
                          onCompleteWealthMilestone={onCompleteWealthMilestone}
                          compactMode
                        />
                      </div>
                    )}

                    <div className="bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-4 space-y-2 text-xs text-[#475467] dark:text-[#94A3B8] leading-relaxed">
                      <p>{course.practiceScenario.companyContext}</p>
                      <p className="font-semibold text-[#101828] dark:text-[#F1F5F9]">{course.practiceScenario.taskPrompt}</p>
                    </div>

                    {course.practiceScenario.inputType === 'number' && (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                          {course.practiceScenario.inputLabel} :
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={isPracticeDone || isPracticeBlockedByPrep}
                          value={practiceNumberInput}
                          onChange={(e) => {
                            if (isPracticeDone || isPracticeBlockedByPrep) return;
                            setPracticeNumberInput(e.target.value);
                            setPracticeResult(null);
                          }}
                          placeholder={
                            isPracticeDone
                              ? 'Cas pratique déjà validé'
                              : isPracticeBlockedByPrep
                              ? 'Pré-entraînement requis ci-dessus...'
                              : 'Saisissez votre calcul exact...'
                          }
                          className="px-3.5 py-2 text-sm font-mono bg-white dark:bg-[#111927] disabled:opacity-70 disabled:cursor-not-allowed border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
                        />
                        {course.practiceScenario.unit && (
                          <span className="text-xs font-mono text-[#475467] dark:text-[#94A3B8]">{course.practiceScenario.unit}</span>
                        )}
                      </div>
                    )}

                    {course.practiceScenario.inputType === 'choice' && course.practiceScenario.options && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                          {course.practiceScenario.inputLabel} :
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {shuffledPracticeOptions.map((item) => (
                            <button
                              key={item.origIdx}
                              type="button"
                              disabled={isPracticeDone || isPracticeBlockedByPrep}
                              onClick={() => {
                                if (isPracticeDone || isPracticeBlockedByPrep) return;
                                setPracticeChoiceIdx(item.origIdx);
                                setPracticeResult(null);
                              }}
                              className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors ${
                                isPracticeDone || isPracticeBlockedByPrep ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                              } ${
                                practiceChoiceIdx === item.origIdx
                                  ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 border-[#0F4C81] dark:border-[#38BDF8] text-[#101828] dark:text-[#F1F5F9] ring-1 ring-[#0F4C81]'
                                  : 'bg-white dark:bg-[#111927] border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] hover:border-[#0F4C81]'
                              }`}
                            >
                              {item.text}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {course.practiceScenario.inputType === 'text' && (
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-[#101828] dark:text-[#F1F5F9]">
                          {course.practiceScenario.inputLabel} :
                        </label>
                        <WordDocumentTriggerCard
                          title={`Travail Pratique — ${course.name}`}
                          value={practiceTextInput}
                          pageSpec={practiceDocPageSpec}
                          disabled={isPracticeBlockedByPrep}
                          locked={isPracticeDone}
                          lockedLabel="Cas pratique déjà validé et confirmé (lecture seule)."
                          onOpen={() => setShowPracticeWordModal(true)}
                        />
                        <WordDocumentModal
                          isOpen={showPracticeWordModal}
                          onClose={() => setShowPracticeWordModal(false)}
                          documentTitle={`Travail Pratique — ${course.name}`}
                          subtitle={course.practiceScenario.inputLabel}
                          promptText={course.practiceScenario.taskPrompt}
                          learnerName={learnerName}
                          stageTitle={stage.title}
                          pageSpec={practiceDocPageSpec}
                          value={practiceTextInput}
                          onChange={(nextText) => {
                            if (isPracticeDone || isPracticeBlockedByPrep) return;
                            setPracticeTextInput(nextText);
                            setPracticeResult(null);
                          }}
                          onSubmit={() => {
                            setShowPracticeWordModal(false);
                            handleValidatePractice();
                          }}
                          submitLabel="Valider mon travail pratique"
                          readOnly={isPracticeDone}
                          draftKey={practiceDocDraftKey}
                        />
                      </div>
                    )}

                    {practiceResult && practiceResult.rubric ? (
                      <div className="space-y-1.5">
                        {practiceResult.submittedAt && (
                          <div className="text-[11px] font-medium text-[#475467] dark:text-[#94A3B8]">
                            Rapport pratique archivé le {formatSubmissionDate(practiceResult.submittedAt)} · consultable à tout moment via le bouton Word ci-dessus.
                          </div>
                        )}
                        <EvaluationRubricCard
                          title={`Évaluation du Travail Pratique (Seuil ≥ ${practiceResult.rubric.thresholdPct ?? 75} %)`}
                          feedback={practiceResult.msg}
                          rubric={practiceResult.rubric}
                        />
                      </div>
                    ) : practiceResult ? (
                      <div
                        className={`p-3.5 rounded-xl border text-xs ${
                          practiceResult.ok
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-[#047857]/40 text-emerald-950 dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-[#B45309]/40 text-amber-950 dark:text-amber-200'
                        }`}
                      >
                        {practiceResult.msg}
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={isPracticeDone || isPracticeBlockedByPrep}
                        onClick={handleValidatePractice}
                        className={`px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          isPracticeDone
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-[#10B981] border border-[#047857]/40 cursor-not-allowed opacity-90'
                            : isPracticeBlockedByPrep
                            ? 'bg-[#F7F8FA] dark:bg-[#0B111B] text-[#98A2B3] border border-[#E2E6EC] dark:border-[#1F2A3C] cursor-not-allowed'
                            : 'bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                        }`}
                      >
                        {isPracticeDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>
                          {isPracticeDone
                            ? 'Cas pratique déjà validé et confirmé (verrouillé)'
                            : isPracticeBlockedByPrep
                            ? 'Pré-entraînement requis'
                            : 'Valider ce cas d’entreprise (+Pratique)'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askTeacher(
                            `Je suis bloqué sur ce cas d'entreprise (${course.practiceScenario?.roleTitle}). Contexte: "${course.practiceScenario?.companyContext}". Que dois-je analyser précisément ?`,
                            true
                          )
                        }
                        className="px-4 py-2.5 bg-white dark:bg-[#111927] hover:border-[#0F4C81] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <HelpCircle className="w-4 h-4" />
                        <span>Débloquer ce cas avec le mentor IA</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Maieutic Mentor Rail — exclu pendant les exercices */}
        {studyTab !== 'exercices' && (
          <div className="lg:col-span-4 bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl p-5 space-y-4">
            <div className="pb-3 border-b border-[#E2E6EC] dark:border-[#1F2A3C] flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#101828] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>{stage.teacherTitle.split('·')[0].trim()}</span>
                </div>
                <div className="text-[11px] text-[#047857] dark:text-emerald-300 mt-0.5 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    Sauvegarde auto
                    {chatLastSavedAt
                      ? ` · ${new Date(chatLastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : ''}
                  </span>
                </div>
              </div>
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    clearChatThread(mentorThreadKey);
                    setMessages([{ sender: 'teacher', text: getInitialGreeting() }]);
                    setChatLastSavedAt(null);
                  }}
                  className="text-[10px] font-semibold text-[#64748B] hover:text-rose-600 cursor-pointer shrink-0"
                >
                  Effacer
                </button>
              )}
            </div>

            <div className="text-[11px] text-[#475467] dark:text-[#94A3B8] bg-[#F7F8FA] dark:bg-[#0B111B] p-2.5 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] leading-relaxed">
              <strong>Guidage socratique :</strong> Posez une question sur le cours, testez votre hypothèse ou soumettez votre phrase Feynman. Le mentor ne dévoile jamais les réponses des exercices.
            </div>

            <div className="h-80 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                        : m.isError
                        ? 'bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                        : 'bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.sender === 'teacher' && m.reasoningSummary && (
                    <div className="max-w-[90%] mt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReasonIdx((cur) => (cur === idx ? null : idx))
                        }
                        className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] cursor-pointer hover:underline"
                      >
                        {expandedReasonIdx === idx
                          ? 'Masquer le raisonnement IA'
                          : 'Voir le raisonnement IA'}
                      </button>
                      {expandedReasonIdx === idx && (
                        <div className="mt-1 p-2 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#0F4C81]/25 text-[11px] text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                          {m.reasoningSummary}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex items-center gap-3 mt-1">
                    {m.sender === 'teacher' && !m.isError && speechAvailable && (
                      <button
                        type="button"
                        onClick={() => handleToggleSpeech(m.text)}
                        className="text-[11px] text-[#475467] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Écouter</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {loadingAI && (
                <div className="text-xs text-[#475467] dark:text-[#94A3B8] italic">Raisonnement socratique en cours...</div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => askTeacher(qp)}
                  disabled={loadingAI}
                  className="px-2.5 py-1.5 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] hover:border-[#0F4C81] text-[#101828] dark:text-[#F1F5F9] text-[11px] font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askTeacher();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                maxLength={400}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  stage.category === 'maternelle'
                    ? 'Pose une question simple...'
                    : 'Pose ta question sur ce cours ou un calcul...'
                }
                className="flex-1 px-3.5 py-2.5 text-xs bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-lg text-[#101828] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]"
              />
              <button
                type="submit"
                disabled={!query.trim() || loadingAI}
                className="p-2.5 bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-40 text-white rounded-lg cursor-pointer transition-colors"
                title="Envoyer au mentor"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Interactive Spiral Step Detail Modal */}
      {selectedSpiralStep &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            onClick={() => setSelectedSpiralStep(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="spiral-step-modal-title"
          >
            <div
              className="w-full max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] rounded-xl shadow-xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[#E2E6EC] dark:border-[#1F2A3C] pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                      Phase : {selectedSpiralStep.phaseLabel}
                    </span>
                    <span aria-hidden="true" className="text-[#98A2B3]">·</span>
                    <span className="text-[#B45309] dark:text-[#F59E0B]">
                      {selectedSpiralStep.difficultyLabel}
                    </span>
                  </div>
                  <h3
                    id="spiral-step-modal-title"
                    className="text-base font-bold text-[#101828] dark:text-[#F1F5F9]"
                  >
                    {selectedSpiralStep.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSpiralStep(null)}
                  aria-label="Fermer l’étape"
                  className="p-1.5 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                  {selectedSpiralStep.summary}
                </p>

                {selectedSpiralStep.id === 'micro_cours_1' && (
                  <div className="p-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        Exemple concret à retenir
                      </span>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleSpeech(
                              `${activeSession.objective}. Exemple concret : ${activeSession.concreteExample}`
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#0F4C81] dark:text-[#38BDF8] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{isSpeaking ? 'Arrêter' : 'Écouter'}</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[#101828] dark:text-[#F1F5F9] leading-relaxed">
                      {activeSession.concreteExample}
                    </p>
                    {lectureNotes.sections[0]?.keyPoints && lectureNotes.sections[0].keyPoints.length > 0 && (
                      <ul className="space-y-1 pt-1 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                        {lectureNotes.sections[0].keyPoints.slice(0, 3).map((kp, idx) => (
                          <li key={idx} className="flex items-start gap-1.5 text-[11px] text-[#101828] dark:text-[#F1F5F9]">
                            <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#10B981] mt-0.5 shrink-0" />
                            <span>{kp}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {selectedSpiralStep.id === 'micro_cours_2' &&
                  lectureNotes.pitfallsToAvoid &&
                  lectureNotes.pitfallsToAvoid.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-[#B45309]/35 space-y-2">
                      <div className="font-bold text-[#B45309] dark:text-[#F59E0B] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" />
                        <span>Pièges fréquents à démasquer</span>
                      </div>
                      <ul className="space-y-1.5 text-[11px] text-amber-950 dark:text-amber-100">
                        {lectureNotes.pitfallsToAvoid.slice(0, 4).map((pit, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="shrink-0">•</span>
                            <span>{pit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]">
                  <span className="font-bold text-rose-700 dark:text-rose-400">Défi exigé : </span>
                  {selectedSpiralStep.challengePrompt}
                </div>

                <div className="text-[11px] font-medium text-[#047857] dark:text-[#10B981]">
                  Seuil : {selectedSpiralStep.masteryGate}
                </div>

                <div className="text-[11px] font-mono text-[#475467] dark:text-[#94A3B8]">
                  Révisions espacées : {selectedSpiralStep.spacedIntervalsDays.map((d) => `J+${d}`).join(' · ')}
                </div>

                {selectedSpiralStep.targetTab === 'exercices' && !isReadingConfirmed && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-[#B45309]/35 text-[11px] text-amber-950 dark:text-amber-200 flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309] dark:text-[#F59E0B]" />
                    <span>
                      Les exercices sont encore verrouillés. Confirmez que vous avez lu le cours pour débloquer et ouvrir directement cette étape.
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E2E6EC] dark:border-[#1F2A3C]">
                {selectedSpiralStep.id === 'micro_cours_2' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpiralStep(null);
                      setStudyTab('cours');
                      scrollToElement(lecturePitfallsRef.current || lectureSection0Ref.current);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Voir les pièges dans le cours
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpiralStep(null);
                      setStudyTab('cours');
                      scrollToElement(lectureSection0Ref.current || studyTabsTopRef.current);
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Lire le cours
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    jumpToExercisesForSpiralStep(
                      selectedSpiralStep.targetTab === 'exercices' ? selectedSpiralStep.id : 'rappel_actif',
                      !isReadingConfirmed
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isReadingConfirmed
                      ? 'Ouvrir les exercices'
                      : 'Confirmer la lecture & ouvrir les exercices'}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Persistent Scratchpad & Financial Calculator Modal */}
      <ScratchpadCalculator
        isOpen={isScratchpadOpen}
        onClose={() => setIsScratchpadOpen(false)}
        courseTitle={course.name}
        sessionTitle={activeSession.title}
      />

      {/* Visible Course Bloc-Notes synced with global notebookNotes */}
      <CourseNotebookPanel
        isOpen={isNotebookOpen}
        onClose={() => setIsNotebookOpen(false)}
        courseId={course.id}
        courseName={course.name}
        sessionTitle={activeSession.title}
        notes={notebookNotes}
        onSaveNotes={onSaveNotes}
      />
    </div>
  );
};


