import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AcademicStage, Course } from '../data/curriculumData';
import { LessonExercise } from '../data/curriculumTypes';
import { speakFrench, stopSpeech, isSpeechSupported } from '../utils/speech';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';
import { ScratchpadCalculator } from './ScratchpadCalculator';
import { CourseVisualCard } from './CourseVisualCard';
import { VoiceMicButton } from './VoiceMicButton';
import { getDetailedLectureNotes } from '../utils/lectureNotesProvider';
import { generateVariableExercises } from '../utils/variableExercises';
import { formatFocusDuration, formatFrenchCount } from '../utils/frenchGrammar';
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
} from 'lucide-react';

import {
  ConfidenceLevel,
  CurriculumEnrichment,
  LearningTrack,
  MasteryStatus,
} from '../types/virtualLife';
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
  onBack,
}) => {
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

  // Persistent interactive scratchpad & calculator modal state
  const [isScratchpadOpen, setIsScratchpadOpen] = useState(false);

  // Tabs: 'plan' (Plan complet du cours), 'cours' (Manuel & Notes), 'exercices' (Série 6+ exercices), 'simulateur' (Pratique)
  const [studyTab, setStudyTab] = useState<'plan' | 'cours' | 'exercices' | 'simulateur'>(() => {
    if (initialStudyTab) return initialStudyTab;
    return initialSessionIdx !== undefined ? 'cours' : 'plan';
  });
  const [readingFontSize, setReadingFontSize] = useState<'normal' | 'large' | 'xlarge'>('normal');

  // Mode Focus & Niveau programmé par l'IA & Correction 7 étapes
  const [focusMode, setFocusMode] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);
  const [distractionCount, setDistractionCount] = useState(0);
  const [focusBonusActive, setFocusBonusActive] = useState(true);
  const [focusNotice, setFocusNotice] = useState<{ kind: 'reward' | 'penalty' | 'info'; text: string } | null>(null);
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

  const [messages, setMessages] = useState<
    { sender: 'user' | 'teacher'; text: string; reasoningSummary?: string; isError?: boolean }[]
  >([{ sender: 'teacher', text: getInitialGreeting() }]);
  const [expandedReasonIdx, setExpandedReasonIdx] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);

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

  // Full course outline across all sessions so learner always sees everything they will learn
  const courseOutlineSessions = useMemo(
    () =>
      course.sessions.map((ses) => ({
        session: ses,
        sections: getDetailedLectureNotes(course, ses, stage, 0).notes.sections,
      })),
    [course, stage]
  );

  // Retrieve comprehensive lecture notes and 6+ detailed drill exercises (blended with dynamic parameterized exercises)
  const { notes: lectureNotes, exercises: baseExercises } = useMemo(
    () => getDetailedLectureNotes(course, activeSession, stage, practiceRoundSeed),
    [course, activeSession, stage, practiceRoundSeed]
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
  }, [baseExercises, course, activeSession, stage, practiceRoundSeed, difficultyTier]);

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
        timeSec: Math.max(5, Math.min(600, focusSeconds || 25)),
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

  const handleOpenSpiralStep = (unit: SpiralMicroStep) => {
    if (unit.targetTab === 'simulateur') {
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
        if (onCompletePractice && !isPracticeDone) {
          onCompletePractice(course.id);
        }
      } else {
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
        if (onCompletePractice && !isPracticeDone) {
          onCompletePractice(course.id);
        }
      } else {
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
      {/* Course Header Bar */}
      <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              stopSpeech();
              onBack();
            }}
            className="px-3.5 py-2 bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tous les cours</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span>{stage.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{course.code}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#1877F2] dark:text-[#4599FF] font-semibold">
                Enseignement Approfondi & Blocus
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">{course.name}</h2>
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
            className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer font-mono tabular-nums ${
              focusMode
                ? 'bg-[#1877F2] border-[#1877F2] text-white'
                : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]'
            }`}
          >
            {focusMode ? `Mode Focus (${formatFocusDuration(focusSeconds)})` : 'Activer Mode Focus'}
          </button>
          {focusMode && (
            <button
              type="button"
              onClick={() => setFocusPaused((p) => !p)}
              className="px-3 py-1.5 rounded-xl font-semibold bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 cursor-pointer"
            >
              {focusPaused ? 'Reprendre' : 'Pause'}
            </button>
          )}
          <div className="text-right">
            <div className="text-slate-500 dark:text-slate-400">Maîtrise</div>
            <div className="font-semibold text-[#1877F2] dark:text-[#4599FF]">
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
            <div className="text-slate-500 dark:text-slate-400">Heures validées</div>
            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {completedHoursInCourse}h / {course.totalHours}h
            </div>
          </div>
          <div className="text-right">
            <div className="text-slate-500 dark:text-slate-400">Énergie du jour</div>
            <div
              className={`font-mono font-semibold tabular-nums ${
                dailyEnergy >= 25 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {dailyEnergy}%
            </div>
          </div>
        </div>
      </div>

      {/* Mandatory Revision Banner (after failing a J+1/J+3/J+7/J+30 challenge) */}
      {isMandatoryRevision && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-950 dark:text-red-100 max-w-2xl">
            <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                Révision obligatoire avant nouvelle tentative (Échec #{mandatoryFailureCount})
              </div>
              <p className="mt-0.5 leading-relaxed">
                Relisez attentivement les notes, images et exemples audio ci-dessous, puis cliquez sur le bouton pour repasser le défi obligatoire avec une nouvelle composition de questions.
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

      {/* Mode Focus Active Perks & Distraction Status Banner */}
      {(focusMode || focusNotice) && (
        <div
          className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
            focusNotice?.kind === 'penalty' || (focusMode && !focusBonusActive)
              ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-800 text-red-950 dark:text-red-100'
              : focusNotice?.kind === 'reward'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : 'bg-[#E7F3FF] dark:bg-[#263951]/60 border-[#1877F2]/40 text-[#050505] dark:text-[#E4E6EB]'
          }`}
        >
          <div className="flex items-start gap-2">
            <Target className="w-4 h-4 shrink-0 mt-0.5 text-[#1877F2] dark:text-[#4599FF]" />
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

      {/* Méthode AEHS 4-Step Progress Bar + Applied Document Enrichments */}
      {!focusMode && (
        <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-3 shadow-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { step: '1. Apprendre', tab: 'cours' as const, active: studyTab === 'plan' || studyTab === 'cours', locked: false },
              { step: '2. Comprendre', tab: 'exercices' as const, active: studyTab === 'exercices', locked: !isReadingConfirmed },
              { step: '3. Appliquer', tab: 'simulateur' as const, active: studyTab === 'simulateur', locked: !canOpenSimulator },
              { step: '4. Transmettre à l’IA', tab: 'cours' as const, active: false, locked: studyTab === 'exercices' },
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
                      askTeacher(`Je souhaite pratiquer l'étape 4 (Transmettre à l'IA) : voici ce que j'ai retenu de "${course.name}" : `, false);
                    }
                  } else if (st.tab === 'exercices') {
                    handleOpenExercisesTab();
                  } else if (st.tab === 'simulateur') {
                    handleOpenSimulatorTab();
                  } else {
                    setStudyTab(st.tab);
                  }
                }}
                className={`py-2 px-3 rounded-lg font-semibold text-left border transition-colors flex items-center justify-between gap-2 ${
                  st.locked
                    ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border-[#CED0D4] dark:border-[#3E4042] text-[#8A8D91] cursor-not-allowed'
                    : st.active
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] text-[#1877F2] dark:text-[#4599FF] cursor-pointer'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] cursor-pointer'
                }`}
              >
                <span className="truncate">{st.step}</span>
                {st.locked && <Lock className="w-3.5 h-3.5 shrink-0" />}
              </button>
            ))}
          </div>

          {readingGateNotice && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 font-medium">
              {readingGateNotice}
            </div>
          )}

          {appliedEnrichments.length > 0 && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-100 space-y-1">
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
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-amber-900 dark:text-amber-200">
              <Moon className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
              <div>
                <div className="font-bold">Journée d’étude intensive ({dailyEnergy}% d’énergie restante)</div>
                <div>
                  Le passage au jour suivant et la recharge automatique à 100% s’effectuent automatiquement à minuit (00:00 · {rt.timeZone}, dans {rt.countdownLabel}). Vous pouvez continuer vos séances dès maintenant.
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Main Layout: Exclut la fenêtre IA pendant les exercices */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`${studyTab === 'exercices' ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-6`}>
          {/* Session Selector Strip (Progression séquentielle : pas de séance N avant d'avoir terminé N-1) */}
          <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-2 flex flex-wrap gap-2 shadow-xs">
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
                      ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C]/40 text-[#8A8D91] opacity-70 cursor-not-allowed'
                      : isActive
                      ? 'bg-[#1877F2] text-white shadow-sm cursor-pointer'
                      : done
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] cursor-pointer'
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
                      isActive ? 'text-white/85' : 'text-[#65676B] dark:text-[#B0B3B8]'
                    }`}
                  >
                    {session.title.replace(/^Séance \d+\s*:\s*/, '')}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Academic Lecture & Drill Workbench */}
          <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
            {/* Session Title & Audio Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Objectif pédagogique : {activeSession.objective}</span>
                </div>
                <h3 className="text-xl font-extrabold text-[#050505] dark:text-[#E4E6EB]">{activeSession.title}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 min-w-0 w-full sm:w-auto">
                {/* Font size adjustments */}
                <div className="hidden sm:flex items-center bg-[#F0F2F5] dark:bg-[#3A3B3C] p-1 rounded-lg text-xs font-bold text-[#65676B] dark:text-[#B0B3B8]">
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('normal')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'normal' ? 'bg-white dark:bg-[#242526] text-[#1877F2] shadow-xs' : ''
                    }`}
                    title="Texte standard"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('large')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'large' ? 'bg-white dark:bg-[#242526] text-[#1877F2] dark:text-[#4599FF] shadow-xs' : ''
                    }`}
                    title="Texte confort"
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadingFontSize('xlarge')}
                    className={`px-2 py-1 rounded-md cursor-pointer ${
                      readingFontSize === 'xlarge' ? 'bg-white dark:bg-[#242526] text-[#1877F2] dark:text-[#4599FF] shadow-xs' : ''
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
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer max-w-full ${
                      isSpeaking
                        ? 'bg-amber-600 text-white'
                        : 'bg-[#E7F3FF] dark:bg-[#263951] hover:bg-[#D8EAFF] dark:hover:bg-[#2E4562] text-[#1877F2] dark:text-[#4599FF] border border-[#1877F2]/30'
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
                        <span>Écouter la séance magistrale</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setDictOpen((v) => !v)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border max-w-full ${
                    dictOpen
                      ? 'bg-[#1877F2] text-white border-[#1877F2]'
                      : 'bg-[#F0F2F5] hover:bg-[#E4E6EB] dark:bg-[#3A3B3C] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] border-[#CED0D4] dark:border-[#3E4042]'
                  }`}
                  title="Dictionnaire contextuel multi-disciplines hors-ligne"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Dictionnaire</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsScratchpadOpen(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer max-w-full bg-[#F0F2F5] hover:bg-[#E4E6EB] dark:bg-[#3A3B3C] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] border border-[#CED0D4] dark:border-[#3E4042]"
                  title="Ouvrir le brouillon personnel, calculatrice et formules économiques"
                >
                  <Calculator className="w-3.5 h-3.5 shrink-0 text-[#1877F2] dark:text-[#4599FF]" />
                  <span>Brouillon & Calcul</span>
                </button>

                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl">
                  <Clock className="w-4 h-4 shrink-0 text-slate-400" />
                  <span>{activeSession.durationHours}h au programme</span>
                </div>
              </div>
            </div>

            {dictOpen && (
              <div className="bg-[#F0F2F5] dark:bg-[#1C1E21] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                      Dictionnaire contextuel ({stage.title})
                    </div>
                    <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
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
                    className="w-full sm:w-72 px-3 py-2 text-xs bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                  {dictionaryHits.slice(0, 6).map((entry) => (
                    <div
                      key={entry.term}
                      className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#1877F2] dark:text-[#4599FF]">{entry.term}</span>
                        {entry.pronunciation && (
                          <span className="text-[11px] font-mono text-[#65676B] dark:text-[#B0B3B8]">
                            {entry.pronunciation}
                          </span>
                        )}
                      </div>
                      <p className="text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                        {stage.order <= 6 || learnerAge <= 12
                          ? entry.childFriendlyNote || entry.generalMeaning
                          : entry.generalMeaning}
                      </p>
                      {stage.order >= 7 && (
                        <div className="space-y-1 pt-1 border-t border-[#E4E6EB] dark:border-[#3E4042]">
                          {entry.senses.slice(0, 2).map((s) => (
                            <div key={s.discipline} className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                              <strong className="text-[#050505] dark:text-[#E4E6EB]">{s.disciplineLabel} :</strong>{' '}
                              {s.definition}
                            </div>
                          ))}
                        </div>
                      )}
                      {stage.order >= 5 && entry.synonyms.length > 0 && (
                        <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">
                          Synonymes : {entry.synonyms.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                  {dictionaryHits.length === 0 && (
                    <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] col-span-2 py-2">
                      Aucun résultat pour « {dictQuery} » à ce niveau. Consultez le lexique de la séance ci-dessous pour les mots clés du cours.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Navigation Switch: [0. Plan du Cours] -> [1. Manuel] -> [2. Exercices] -> [3. Simulateur] */}
            <div ref={studyTabsTopRef} className="scroll-mt-24 flex flex-wrap items-center gap-2 border-b border-[#E4E6EB] dark:border-[#3E4042] pb-3">
              <button
                type="button"
                onClick={() => setStudyTab('plan')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  studyTab === 'plan'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Plan du Cours ({formatFrenchCount(course.sessions.length, 'séance')})</span>
              </button>

              <button
                type="button"
                onClick={() => setStudyTab('cours')}
                className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  studyTab === 'cours'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50]'
                }`}
              >
                <BookMarked className="w-4 h-4" />
                <span>Manuel & Notes Magistrales</span>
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
                    ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 text-[#8A8D91] border border-[#CED0D4] dark:border-[#3E4042] cursor-not-allowed'
                    : studyTab === 'exercices'
                    ? 'bg-[#1877F2] text-white shadow-xs cursor-pointer'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] cursor-pointer'
                }`}
              >
                {isReadingConfirmed ? <ListChecks className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                <span>
                  Exercices ({drillExercises.length}) · {correctDrillsCount}/{drillExercises.length}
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
                      ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 text-[#8A8D91] border border-[#CED0D4] dark:border-[#3E4042] cursor-not-allowed'
                      : studyTab === 'simulateur'
                      ? 'bg-[#1877F2] text-white shadow-xs cursor-pointer'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] cursor-pointer'
                  }`}
                >
                  {canOpenSimulator ? <Calculator className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span>Simulateur & Pratique</span>
                </button>
              )}
            </div>

            {/* TAB 0: PLAN COMPLET DU COURS (SYLLABUS) */}
            {studyTab === 'plan' && (
              <div className="space-y-6">
                <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
                        Programme officiel du cours · {course.code} · {course.totalHours}h
                      </div>
                      <h4 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                        Tout ce que vous apprendrez dans « {course.name} »
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStudyTab('cours')}
                      className="px-4 py-2 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Commencer la Séance {activeSessionIdx + 1}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {course.description}
                  </p>

                  {course.keyTopics.length > 0 && (
                    <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 space-y-2">
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Compétences et notions clés au programme :
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {course.keyTopics.map((topic, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-start gap-2 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2"
                          >
                            <span className="font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                              {String(tIdx + 1).padStart(2, '0')}.
                            </span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Detailed Session-by-Session Outline with Chapters */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Plan détaillé des {formatFrenchCount(courseOutlineSessions.length, 'séance')} & chapitres
                    </h4>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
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
                          className={`rounded-2xl border p-5 space-y-3 transition-colors ${
                            done
                              ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                              : isCurrent
                              ? 'bg-[#E7F3FF]/60 dark:bg-[#263951]/40 border-[#1877F2]/50 dark:border-[#4599FF]/50'
                              : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042]'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 max-w-2xl">
                              <div className="text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] flex items-center gap-2">
                                <span className="font-mono font-bold text-[#1877F2] dark:text-[#4599FF]">
                                  Séance {sIdx + 1}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{session.durationHours}h</span>
                                <span aria-hidden="true">·</span>
                                <span className={done ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : ''}>
                                  {done
                                    ? 'Accomplie'
                                    : isLocked
                                    ? 'Verrouillée (validez la précédente)'
                                    : isCurrent
                                    ? 'Prochaine séance'
                                    : 'Au programme'}
                                </span>
                              </div>
                              <h5 className="text-base font-bold text-slate-900 dark:text-slate-100">
                                {session.title.replace(/^Séance \d+\s*:\s*/, '')}
                              </h5>
                              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                                <strong>Objectif :</strong> {session.objective}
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
                                  ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#8A8D91] cursor-not-allowed'
                                  : 'bg-[#1877F2] hover:bg-[#166FE5] text-white cursor-pointer'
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

                          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                              Chapitres abordés dans cette séance :
                            </div>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                              {sections.map((sec, chapIdx) => (
                                <li key={chapIdx} className="flex items-start gap-1.5">
                                  <span className="font-mono font-semibold text-[#1877F2] dark:text-[#4599FF] shrink-0">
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
                  <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-1.5">
                    <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Cas pratique réel en fin de cours</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {course.practiceScenario
                        ? `${course.practiceScenario.roleTitle} — ${course.practiceScenario.taskPrompt}`
                        : 'Mise en application guidée dans les exercices de synthèse du cours.'}
                    </p>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <ListChecks className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>Évaluation & Mémorisation</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Exercices essentiels adaptés au niveau de la séance, correction immédiate, reprise ciblée en cas d’erreur et entraînement supplémentaire optionnel.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: MANUEL MAGISTRAL & NOTES COMPLÈTES */}
            {studyTab === 'cours' && (
              <div className="space-y-6">
                {/* Applied Course Enrichments / Updates if any */}
                {appliedEnrichments.length > 0 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                      <Sparkles className="w-5 h-5 text-emerald-600" />
                      <span>Modifications & Mises à Jour Appliquées au Cours ({appliedEnrichments.length})</span>
                    </div>
                    <div className="space-y-2 text-xs text-emerald-950 dark:text-emerald-100">
                      {appliedEnrichments.map((enr) => (
                        <div key={enr.id} className="p-3 rounded-xl bg-white dark:bg-[#242526] border border-emerald-200 dark:border-emerald-800 space-y-1">
                          <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">{enr.title}</div>
                          <p className="leading-relaxed">{enr.summary}</p>
                          {enr.beforeAfterReason && (
                            <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] italic">Justification : {enr.beforeAfterReason}</p>
                          )}
                          {enr.keyAdditions && enr.keyAdditions.length > 0 && (
                            <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                              Points clés ajoutés : {enr.keyAdditions.join(' · ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Introduction concise de la séance */}
                <div className="bg-[#E7F3FF]/70 dark:bg-[#263951]/50 border border-[#1877F2]/30 rounded-xl p-4 sm:p-5 space-y-1.5">
                  <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF] uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                    <span>{stage.category === 'maternelle' ? 'Aperçu de la leçon' : 'Présentation de la séance'}</span>
                  </div>
                  <p className={`${fontSizeClass} text-[#050505] dark:text-[#E4E6EB] font-medium`}>
                    {lectureNotes.introduction}
                  </p>
                </div>

                {/* Sections progressives sans répétition */}
                <div className="space-y-5">
                  {lectureNotes.sections.map((sec, sIdx) => (
                    <div
                      key={sIdx}
                      ref={sIdx === 0 ? lectureSection0Ref : undefined}
                      className="scroll-mt-24 bg-[#F0F2F5]/70 dark:bg-[#3A3B3C]/40 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 sm:p-6 space-y-4 shadow-xs"
                    >
                      <div className="border-b border-[#E4E6EB] dark:border-[#3E4042] pb-2.5">
                        <h4 className="text-base font-extrabold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#1877F2] text-white text-xs flex items-center justify-center shrink-0">
                            {sIdx + 1}
                          </span>
                          <span>{sec.title}</span>
                        </h4>
                        {sec.subtitle && (
                          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] font-medium mt-1 pl-8">
                            {sec.subtitle}
                          </div>
                        )}
                      </div>

                      {/* Core explanation */}
                      <div className={`${fontSizeClass} text-[#050505] dark:text-[#E4E6EB] space-y-3 whitespace-pre-line leading-relaxed`}>
                        {sec.content}
                      </div>

                      {/* Single clean visual illustration card per session (zero duplication!) */}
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

                      {/* Key Rule / Solution Box */}
                      {sec.formulaOrRule && (
                        <div className="bg-[#18191A] text-[#E4E6EB] p-4 rounded-xl text-xs border border-[#3E4042] space-y-1 shadow-inner">
                          <div className="text-[10px] text-amber-300 uppercase font-bold tracking-wider">
                            {stage.category === 'maternelle' ? 'Ce qu’il faut retenir' : 'Règle clé & justification'}
                          </div>
                          <div className="text-white font-semibold leading-relaxed">{sec.formulaOrRule}</div>
                        </div>
                      )}

                      {/* Concrete Example Box (stage-appropriate label) */}
                      {sec.exampleBox && (
                        <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 text-xs space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5" />
                              <span>
                                {stage.category === 'maternelle' || stage.category === 'primaire'
                                  ? 'Exemple du quotidien'
                                  : stage.category === 'secondaire'
                                  ? 'Application concrète'
                                  : 'Application professionnelle'}
                              </span>
                            </div>
                            {speechAvailable && (
                              <button
                                type="button"
                                onClick={() => handleToggleSpeech(sec.exampleBox || '')}
                                className="px-2.5 py-1 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#D8EAFF]"
                              >
                                <Volume2 className="w-3 h-3" />
                                <span>Écouter</span>
                              </button>
                            )}
                          </div>
                          <div className="text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                            {sec.exampleBox}
                          </div>
                        </div>
                      )}

                      {/* Key Points Checklist */}
                      {sec.keyPoints && sec.keyPoints.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="text-[11px] font-bold text-[#65676B] dark:text-[#B0B3B8] uppercase tracking-wider">
                            Points clés de maîtrise :
                          </div>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            {sec.keyPoints.map((kp, kpIdx) => (
                              <li
                                key={kpIdx}
                                className="flex items-start gap-2 bg-white dark:bg-[#242526] p-2.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]"
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                                <span>{kp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Lexique & Définitions Clés */}
                {lectureNotes.lexique && lectureNotes.lexique.length > 0 && (
                  <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB] pb-2 border-b border-[#E4E6EB] dark:border-[#3E4042]">
                      <Layers className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Lexique & Définitions Clés de la Séance</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      {lectureNotes.lexique.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1"
                        >
                          <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">{item.term}</div>
                          <div className="text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                            {item.definition}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pièges Classiques d'Examen (Callout box) */}
                {lectureNotes.pitfallsToAvoid && lectureNotes.pitfallsToAvoid.length > 0 && (
                  <div
                    ref={lecturePitfallsRef}
                    className="scroll-mt-24 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-amber-900 dark:text-amber-200">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <span>Pièges d'Examen & Erreurs Fréquentes à Bannir</span>
                    </div>
                    <ul className="space-y-2 text-xs text-amber-950 dark:text-amber-100">
                      {lectureNotes.pitfallsToAvoid.map((pit, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <span className="font-bold text-amber-700 dark:text-amber-400">⚠️</span>
                          <span>{pit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Questions de vérification rapide (lecture active) */}
                {lectureNotes.blocusReviewQuestions && lectureNotes.blocusReviewQuestions.length > 0 && (
                  <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
                      <Flame className="w-4 h-4 text-amber-400" />
                      <span>
                        {stage.category === 'maternelle' || stage.category === 'primaire'
                          ? 'Questions pour vérifier si tu as compris'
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

                {/* Parcours de révision espacée (replié par défaut pour alléger la lecture mobile) */}
                <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowSpiralDetails((v) => !v)}
                    className="w-full flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Méthode de révision ({spiralPlan.spacedScheduleLabels.join(' · ')})</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF]">
                      {showSpiralDetails ? 'Masquer le détail' : 'Voir les 6 étapes →'}
                    </span>
                  </button>
                  {showSpiralDetails && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#CED0D4] dark:border-[#3E4042]">
                      {spiralPlan.steps.map((unit) => (
                        <div
                          key={unit.id}
                          className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-3.5 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
                                {unit.title}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40 whitespace-nowrap">
                                {unit.difficultyLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                              {unit.summary}
                            </p>
                            <div className="p-2 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4]/80 dark:border-[#3E4042] text-[11px] text-[#050505] dark:text-[#E4E6EB]">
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
                                ? 'bg-[#1877F2] text-white'
                                : 'bg-[#E7F3FF] dark:bg-[#263951] hover:bg-[#1877F2] hover:text-white dark:hover:text-white text-[#1877F2] dark:text-[#4599FF]'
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
                <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-xs text-slate-600 dark:text-slate-300 max-w-xl">
                    {isReadingConfirmed
                      ? `Lecture confirmée. Accédez librement aux ${formatFrenchCount(drillExercises.length, 'exercice')}.`
                      : `Prêt(e) ? Confirmez avoir parcouru cette leçon pour ouvrir les ${formatFrenchCount(drillExercises.length, 'exercice')}.`}
                  </div>
                  {isReadingConfirmed ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled
                        className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-400 dark:border-emerald-700 text-xs font-bold rounded-lg flex items-center gap-2 cursor-not-allowed opacity-90"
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
                        className="px-5 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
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
                      className="px-6 py-3 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg flex items-center gap-2 shadow-sm cursor-pointer transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {`Confirmer que le cours a été lu et accéder aux ${formatFrenchCount(drillExercises.length, 'exercice')}`}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: ATELIER D'ENTRAÎNEMENT (Sans chat IA, sans retour à zéro, niveau programmé par l'IA) */}
            {studyTab === 'exercices' && (
              <div className="space-y-6">
                {/* Stepper bar */}
                <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-5 h-5 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                        <span>
                          Série #{practiceRoundSeed + 1} · Niveau : {difficultyTier}
                        </span>
                        {remediationCompetencies.length > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                            Reprise ciblée ({remediationCompetencies.length})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {correctDrillsCount}/{drillExercises.length} {correctDrillsCount <= 1 ? 'réussi' : 'réussis'} ·{' '}
                        {submittedDrillsCount}/{drillExercises.length} {submittedDrillsCount <= 1 ? 'traité' : 'traités'} ({requiredDrillsCount} requis pour valider
                        {isSessionDone && submittedDrillsCount < drillExercises.length
                          ? ' · exercices restants facultatifs ouverts'
                          : hasMetStrictThreshold && !isSessionDone
                          ? ' · seuil atteint, entraînement supplémentaire facultatif'
                          : ''})
                      </div>
                      <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8] mt-0.5">
                        {adaptivePlan.rationale}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!showExtraPractice && fullDedupedPool.length > drillExercises.length && (
                      <button
                        type="button"
                        onClick={() => setShowExtraPractice(true)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] border border-[#1877F2]/30 text-[11px] font-bold cursor-pointer hover:brightness-95 transition-all"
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
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                              isExLocked
                                ? 'bg-[#F0F2F5] dark:bg-[#18191A] text-[#8A8D91] border border-[#CED0D4] dark:border-[#3E4042] opacity-60 cursor-not-allowed'
                                : isChosen
                                ? 'bg-[#1877F2] text-white shadow-xs cursor-pointer'
                                : isPassed
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-500 cursor-pointer'
                                : isFailed
                                ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-500 cursor-pointer'
                                : 'bg-white dark:bg-[#242526] text-[#65676B] dark:text-[#B0B3B8] border border-[#CED0D4] dark:border-[#3E4042] cursor-pointer'
                            }`}
                          >
                            {isExLocked && <Lock className="w-3 h-3" />}
                            <span>Ex. {idx + 1}</span>
                            {isPassed && <Check className="w-3 h-3 text-emerald-600" />}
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
                      <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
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

                  // Quick touch chips for Maternelle manual answer construction
                  const maternelleWordChips = Array.from(
                    new Set(
                      currentEx.options
                        .flatMap((o) => o.split(/[\s,.;:!?()]+/))
                        .filter((w) => w.length >= 3 && w.length <= 14)
                    )
                  ).slice(0, 6);

                  return (
                    <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/50 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-6 space-y-5 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#CED0D4] dark:border-[#3E4042]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-1 rounded-md bg-[#1877F2] text-white text-xs font-extrabold">
                            {currentEx.typeLabel}
                          </span>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-400/40">
                            Niveau : {currentEx.difficulty}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 text-[11px] font-bold border ${
                              exMode === 'manual'
                                ? 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 border-indigo-400/40'
                                : 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] border-[#1877F2]/30'
                            }`}
                          >
                            {exMode === 'manual' ? (
                              <>
                                <Keyboard className="w-3.5 h-3.5" />
                                <span>Format imposé : Réponse manuelle</span>
                              </>
                            ) : (
                              <>
                                <ListChecks className="w-3.5 h-3.5" />
                                <span>Format imposé : QCM</span>
                              </>
                            )}
                          </span>
                          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                            Ex. {activeDrillIdx + 1}/{drillExercises.length}
                          </div>
                        </div>
                      </div>

                      {/* Context Prompt */}
                      {currentEx.contextPrompt && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 italic bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                          {currentEx.contextPrompt}
                        </div>
                      )}

                      {/* Protected question text + Audio Listen */}
                      <div className="space-y-2">
                        <ProtectedTextCanvas
                          text={currentEx.question}
                          fontSize={15}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3"
                        />
                        {speechAvailable && (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeech(currentEx.question)}
                            className="px-3 py-1 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Écouter la question</span>
                          </button>
                        )}
                      </div>

                      {/* Manual Fill-In Response Mode OR Multiple-Choice Mode */}
                      {exMode === 'manual' ? (
                        <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-3">
                          <label className="block text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                            Écris ta réponse manuellement (corrigée en temps réel par l’IA) :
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
                                className="flex-1 min-w-0 px-4 py-3 text-sm font-semibold rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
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
                                placeholder="Rédige ton résultat, ton raisonnement ou ta réponse avec tes propres mots..."
                                className="flex-1 min-w-0 px-4 py-2.5 text-xs rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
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
                            <div className="text-[11px] text-amber-700 dark:text-amber-300">
                              {drillVoiceError}
                            </div>
                          )}

                          {/* Clavier tactile simplifié (chiffres 0-10 & mots-clés) dès la 1re Maternelle */}
                          {stage.category === 'maternelle' && !isExerciseLocked && (
                            <div className="space-y-2 pt-1">
                              <div className="text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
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
                                    className="w-9 h-9 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E7F3FF] dark:hover:bg-[#263951] text-sm font-bold text-[#050505] dark:text-[#E4E6EB] cursor-pointer"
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
                                    className="px-3 h-9 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#E7F3FF]/70 dark:bg-[#263951]/70 text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] cursor-pointer"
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
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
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
                        /* Options QCM (verrouillées définitivement après validation de cet exercice ou de la séance) */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {currentEx.options.map((opt, optIdx) => {
                            const chosen = drillAnswers[activeDrillIdx] === optIdx;
                            const isRightChoice = isSubmitted && optIdx === currentEx.correctIndex;
                            const isWrongChosen = isSubmitted && chosen && !isRightChoice;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={isExerciseLocked}
                                onClick={() => {
                                  if (isExerciseLocked) return;
                                  setDrillAnswers((prev) => ({ ...prev, [activeDrillIdx]: optIdx }));
                                }}
                                className={`p-4 rounded-xl border text-left text-xs font-medium transition-all ${
                                  isExerciseLocked ? 'cursor-not-allowed' : 'cursor-pointer'
                                } ${
                                  isRightChoice
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 text-slate-900 dark:text-slate-100 ring-2 ring-emerald-500'
                                    : isWrongChosen
                                    ? 'bg-red-50 dark:bg-red-950/60 border-red-500 text-slate-900 dark:text-slate-100'
                                    : chosen
                                    ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] text-[#050505] dark:text-[#E4E6EB] ring-2 ring-[#1877F2] shadow-sm'
                                    : isExerciseLocked
                                    ? 'bg-white/70 dark:bg-[#242526]/60 border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] opacity-75'
                                    : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2]/60'
                                }`}
                              >
                                <div className="flex items-start gap-2">
                                  <span className="w-5 h-5 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center text-[10px] font-bold shrink-0">
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span>{opt}</span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Auto-évaluation avant réponse (obligatoire avant validation) */}
                      <div className="p-3.5 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] space-y-2">
                        <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                          Auto-évaluation avant réponse : choisis ton niveau de certitude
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
                                    ? 'bg-[#1877F2] text-white border-[#1877F2]'
                                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Validation Verdict & Ultra-Detailed 4-Block Explanation */}
                      {isSubmitted && (
                        <div
                          className={`p-5 rounded-2xl border text-xs space-y-3 ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100'
                              : 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-950 dark:text-red-100'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-2 text-sm">
                            {isCorrect ? (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span>Exact ! Voici l’ancrage complet pour que ça reste gravé.</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                                <span>Réponse enregistrée (tentative verrouillée). Lisez la décomposition ci-dessous et poursuivez vers les autres exercices.</span>
                              </>
                            )}
                          </div>

                          <p className="leading-relaxed font-medium">{currentEx.explanation}</p>
                          {chosenConfidence && (
                            <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-white/80 dark:bg-[#242526]/80 border border-current/15 font-medium">
                              <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>
                                {getStrategyEncouragement(isCorrect, chosenConfidence, 'quiz')}
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            {currentEx.corePrinciple && (
                              <div className="bg-white/90 dark:bg-[#242526]/90 p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#1877F2] dark:text-[#4599FF]">
                                  1. Principe qui doit entrer au cerveau
                                </div>
                                <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                                  {currentEx.corePrinciple}
                                </p>
                              </div>
                            )}

                            {currentEx.memoryAnchor && (
                              <div className="bg-amber-50/90 dark:bg-amber-950/40 p-3.5 rounded-xl border border-amber-300 dark:border-amber-800 space-y-1">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                  2. Astuce de mémorisation rapide
                                </div>
                                <p className="text-amber-950 dark:text-amber-100 font-semibold leading-relaxed">
                                  {currentEx.memoryAnchor}
                                </p>
                              </div>
                            )}
                          </div>

                          {currentEx.detailedResolution && (
                            <div className="bg-white/90 dark:bg-slate-900/90 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                3. Démonstration complète & Étapes de calcul / raisonnement
                              </div>
                              <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                                {currentEx.detailedResolution}
                              </p>
                            </div>
                          )}

                          {currentEx.trapBreakdown && (
                            <div className="bg-white/90 dark:bg-slate-900/90 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                                4. Pourquoi les autres propositions sont des pièges
                              </div>
                              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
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
                                        className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                                      >
                                        {drillDiagLoading
                                          ? 'Analyse en cours...'
                                          : 'Diagnostiquer cette erreur (Tuteur IA)'}
                                      </button>
                                    </div>
                                    {diag && (
                                      <div className="p-3 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-slate-800 dark:text-slate-200 space-y-1.5">
                                        <div className="text-[11px] font-bold text-[#1877F2] dark:text-[#4599FF]">
                                          Diagnostic en 3 temps {diag.offlineStaticFallback ? '(Banque vérifiée hors-ligne)' : '(Tuteur IA)'}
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

                      {/* Niveau programmé automatiquement par l'IA (lecture seule) & Correction 7 étapes post-soumission */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          <span>Calibration automatique par l’IA : </span>
                          <strong className="text-[#1877F2] dark:text-[#4599FF]">{difficultyTier}</strong>
                          <span className="text-[#65676B] dark:text-[#B0B3B8]"> · Progression séquentielle : traitez les exercices dans l’ordre.</span>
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
                            className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {step7Loading ? 'Analyse 7 étapes...' : 'Voir la grille de correction (7 étapes)'}
                          </button>
                        )}
                      </div>

                      {step7Report && (
                        <div className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#1877F2]/30 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between font-bold text-[#1877F2] dark:text-[#4599FF]">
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
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              {step7Report.enterpriseTransferTip}
                            </span>
                            {onOpenEnterpriseSimulator && (
                              <button
                                type="button"
                                disabled={!canOpenEnterprise}
                                onClick={canOpenEnterprise ? onOpenEnterpriseSimulator : undefined}
                                title={canOpenEnterprise ? 'Ouvrir mon entreprise simulée' : enterpriseLockLabel}
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
                                  canOpenEnterprise
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                {canOpenEnterprise
                                  ? 'Appliquer dans mon entreprise simulée'
                                  : enterpriseLockLabel || 'Simulateur Entreprise (Palier 9 requis)'}
                              </button>
                            )}
                          </div>

                          {/* AI Accountability: Contester une décision IA */}
                          <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] space-y-2">
                            {contestTicketId ? (
                              <div className="p-2.5 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/40 text-[#050505] dark:text-[#E4E6EB]">
                                <strong>Contestation enregistrée (#{contestTicketId}) :</strong> le score initial ({step7Report.scoreOn20}/20) est conservé en archive et la révision indépendante est en file d’examen.
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={contestReason}
                                  onChange={(e) => setContestReason(e.target.value)}
                                  placeholder="Motif précis si vous contestez cette correction IA..."
                                  className="flex-1 min-w-[200px] px-3 py-1.5 text-xs bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg text-[#050505] dark:text-[#E4E6EB]"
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
                                  className="px-3 py-1.5 rounded-lg bg-[#F0F2F5] hover:bg-[#E4E6EB] dark:bg-[#3A3B3C] dark:hover:bg-[#4E4F50] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] text-[11px] font-semibold disabled:opacity-50 cursor-pointer"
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

                      {/* Actions for current exercise */}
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
                          className={`px-5 py-2.5 text-white text-xs font-bold rounded-lg transition-all shadow-sm ${
                            isExerciseLocked
                              ? isCorrect
                                ? 'bg-[#42B72A] opacity-90 cursor-not-allowed'
                                : 'bg-[#65676B] opacity-85 cursor-not-allowed'
                              : !hasAnswered || !chosenConfidence || manualLoading
                              ? 'bg-[#1877F2] opacity-50 cursor-not-allowed'
                              : 'bg-[#1877F2] hover:bg-[#166FE5] cursor-pointer'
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
                              className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Précédent</span>
                            </button>
                          )}
                          {activeDrillIdx < drillExercises.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setStep7Report(null);
                                setActiveDrillIdx(activeDrillIdx + 1);
                              }}
                              className="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <span>{isSubmitted ? 'Exercice suivant' : 'Passer sans traiter →'}</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Global Session Final Validation Banner */}
                <div className="bg-slate-100 dark:bg-slate-800/80 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Validation Officielle de la Séance ({activeSession.durationHours}h)</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {isAllDrillsPassed
                        ? `${drillExercises.length}/${drillExercises.length} exercices résolus avec succès !`
                        : hasMetStrictThreshold && !isSessionDone
                        ? `Seuil ${requiredDrillsCount}/${drillExercises.length} atteint ! Vous pouvez valider la séance maintenant ou continuer librement les exercices restants (facultatif).`
                        : isSessionDone && submittedDrillsCount < drillExercises.length
                        ? `Séance validée (${correctDrillsCount}/${drillExercises.length} réussis). Les exercices non traités restent ouverts de façon facultative.`
                        : allCurrentDrillsSubmitted
                        ? `Série terminée (${correctDrillsCount}/${drillExercises.length} réussis, ${requiredDrillsCount} requis). Passez à la série suivante programmée par l’IA avec de nouveaux exercices.`
                        : `Règle d'excellence AEHS : minimum ${formatFrenchCount(requiredDrillsCount, 'exercice')} sur ${drillExercises.length} requis pour valider la séance (sans blocage automatique).`}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {isSessionDone ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-4 py-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-emerald-500">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Séance validée</span>
                        </span>
                        <div className="flex items-center gap-1 text-[10px]">
                          {satisfactionSent ? (
                            <span className="text-[#65676B] dark:text-[#B0B3B8] px-2">
                              Merci pour votre retour !
                            </span>
                          ) : (
                            <>
                              <span className="text-[#65676B] dark:text-[#B0B3B8] mr-0.5">Durée :</span>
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
                                  className="px-2 py-1 rounded-md bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2] font-medium cursor-pointer"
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
                        className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer transition-all"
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
                        className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>Reprise ciblée (nouvelles variantes sur mes erreurs)</span>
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
                        className="px-4 py-2.5 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
                      >
                        Séance suivante →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SIMULATEURS PRATIQUES & CAS D'ENTREPRISE */}
            {studyTab === 'simulateur' && (
              <div className="space-y-6">
                {course.simType === 'counting' && (
                  <div className="bg-[#E7F3FF]/60 dark:bg-[#263951]/40 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                          Atelier Manipulable : Compter avec des Cubes
                        </h4>
                        <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                          Ajoute ou retire des cubes pour observer la quantité (jusqu’à {maxBlockLimit}).
                        </p>
                      </div>
                      <div className="text-2xl font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">
                        {blockCount}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 min-h-[44px] items-center">
                      {Array.from({ length: blockCount }).map((_, i) => (
                        <div
                          key={i}
                          className="w-9 h-9 rounded-lg bg-[#1877F2] text-white font-mono text-xs font-bold flex items-center justify-center shadow-xs"
                        >
                          {i + 1}
                        </div>
                      ))}
                      {blockCount === 0 && (
                        <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Aucun cube sur la table (0)</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setBlockCount((c) => Math.max(0, c - 1))}
                        className="px-3.5 py-2 bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" /> Retirer 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlockCount((c) => Math.min(maxBlockLimit, c + 1))}
                        className="px-3.5 py-2 bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Ajouter 1
                      </button>
                      <button
                        type="button"
                        onClick={() => setBlockCount(1)}
                        className="px-3 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Remettre à 1
                      </button>
                      </div>
                  </div>
                )}

                {course.simType === 'sensory' && (
                  <div className="space-y-4">
                    <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">Jeu des Couleurs</h4>
                          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                            Touche une couleur pour l’entendre et voir son exemple.
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">{selectedColor}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { name: 'Rouge', bg: 'bg-red-500', ex: 'Comme une tomate mûre' },
                          { name: 'Jaune', bg: 'bg-amber-400', ex: 'Comme une banane' },
                          { name: 'Bleu', bg: 'bg-[#1877F2]', ex: 'Comme le ciel clair' },
                          { name: 'Vert', bg: 'bg-emerald-500', ex: 'Comme les feuilles' },
                        ].map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => {
                              const label = `${c.name} — ${c.ex}`;
                              setSelectedColor(label);
                              if (speechAvailable) speakFrench(label, { rate: 0.9 });
                            }}
                            className={`p-4 rounded-xl ${c.bg} text-white font-bold text-sm shadow-xs hover:opacity-90 transition-opacity cursor-pointer text-left`}
                          >
                            <div>{c.name}</div>
                            <div className="text-[11px] font-normal opacity-90 mt-1">{c.ex}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">Rond ou Carré ?</h4>
                          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                            Touche la forme demandée : <span className="font-bold uppercase text-[#1877F2] dark:text-[#4599FF]">{shapeTarget}</span>
                          </p>
                        </div>
                        {shapeFeedback && (
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{shapeFeedback}</span>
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
                          className="w-20 h-20 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold text-xs flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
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
                          className="w-20 h-20 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
                        >
                          Carré
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShapeTarget((t) => (t === 'rond' ? 'carre' : 'rond'));
                            setShapeFeedback('');
                          }}
                          className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                        >
                          Changer la consigne
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'pocket_money' && (
                  <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                      <Calculator className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Simulateur d’Achat & Rendu de Monnaie</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-1">
                          Billet donné au commerçant (CDF)
                        </label>
                        <input
                          type="number"
                          step="100"
                          value={moneyGiven}
                          onChange={(e) => setMoneyGiven(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-1">
                          Prix de l’article acheté (CDF)
                        </label>
                        <input
                          type="number"
                          step="100"
                          value={itemPrice}
                          onChange={(e) => setItemPrice(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-4 flex items-center justify-between">
                      <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Monnaie à te rendre :</div>
                      <div className="text-lg font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {moneyGiven >= itemPrice ? `${(moneyGiven - itemPrice).toLocaleString()} CDF` : 'Argent insuffisant'}
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'finance' && (
                  <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                      <Calculator className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Simulateur Financier : Capital Social & Dividende par Action</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-1">Nombre d’actions</label>
                        <input
                          type="number"
                          value={nbShares}
                          onChange={(e) => setNbShares(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-1">Valeur nominale (CDF)</label>
                        <input
                          type="number"
                          value={nominalValue}
                          onChange={(e) => setNominalValue(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-1">Bénéfice distribuable (CDF)</label>
                        <input
                          type="number"
                          value={netProfit}
                          onChange={(e) => setNetProfit(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-3">
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Capital Social Total</div>
                        <div className="text-sm font-mono font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
                          {(nbShares * nominalValue).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-lg p-3">
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Dividende par Action</div>
                        <div className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {Math.round(netProfit / nbShares).toLocaleString()} CDF / action
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {course.simType === 'accounting' && (
                  <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                      <Calculator className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                      <span>Simulateur Bilan & Équilibre Financier (FRNG, BFR, Trésorerie)</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Capitaux Propres (CDF)</label>
                        <input
                          type="number"
                          value={capitauxPropres}
                          onChange={(e) => setCapitauxPropres(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Actif Immobilisé (CDF)</label>
                        <input
                          type="number"
                          value={actifImmo}
                          onChange={(e) => setActifImmo(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Actif Circulant (CDF)</label>
                        <input
                          type="number"
                          value={actifCirc}
                          onChange={(e) => setActifCirc(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Passif Circulant (CDF)</label>
                        <input
                          type="number"
                          value={passifCirc}
                          onChange={(e) => setPassifCirc(Math.max(0, Number(e.target.value)))}
                          className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">FRNG (Ressources - Immo)</div>
                        <div className="text-sm font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {(capitauxPropres - actifImmo).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">BFR (Actif C. - Passif C.)</div>
                        <div className="text-sm font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {(actifCirc - passifCirc).toLocaleString()} CDF
                        </div>
                      </div>
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">Trésorerie Nette (FR - BFR)</div>
                        <div
                          className={`text-sm font-mono font-bold tabular-nums ${
                            capitauxPropres - actifImmo - (actifCirc - passifCirc) >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {(capitauxPropres - actifImmo - (actifCirc - passifCirc)).toLocaleString()} CDF
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Real Enterprise Practice Workbench */}
                {course.practiceScenario && (
                  <div className="bg-[#E7F3FF]/60 dark:bg-[#263951]/40 border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                        <Briefcase className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                        <span>Pratique Réelle en Entreprise · {course.practiceScenario.roleTitle}</span>
                      </div>
                      {isPracticeDone && (
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Cas pratique validé
                        </span>
                      )}
                    </div>

                    {isPracticeBlockedByPrep && onCompletePrepTraining && (
                      <div className="space-y-2.5">
                        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                          <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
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

                    <div className="bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-4 space-y-2 text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                      <p>{course.practiceScenario.companyContext}</p>
                      <p className="font-semibold text-[#050505] dark:text-[#E4E6EB]">{course.practiceScenario.taskPrompt}</p>
                    </div>

                    {course.practiceScenario.inputType === 'number' && (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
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
                          className="px-3.5 py-2 text-sm font-mono bg-white dark:bg-[#242526] disabled:opacity-70 disabled:cursor-not-allowed border border-[#CED0D4] dark:border-[#3E4042] rounded-xl text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
                        />
                        {course.practiceScenario.unit && (
                          <span className="text-xs font-mono text-[#65676B] dark:text-[#B0B3B8]">{course.practiceScenario.unit}</span>
                        )}
                      </div>
                    )}

                    {course.practiceScenario.inputType === 'choice' && course.practiceScenario.options && (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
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
                                  ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] text-[#050505] dark:text-[#E4E6EB] ring-1 ring-[#1877F2]'
                                  : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2]/60'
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
                        <label className="block text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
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
                          <div className="text-[11px] font-medium text-[#65676B] dark:text-[#B0B3B8]">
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
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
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
                        className={`px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors shadow-xs flex items-center gap-1.5 ${
                          isPracticeDone
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-400 dark:border-emerald-700 cursor-not-allowed opacity-90'
                            : isPracticeBlockedByPrep
                            ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#65676B] cursor-not-allowed'
                            : 'bg-[#1877F2] hover:bg-[#166FE5] text-white cursor-pointer'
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
                        className="px-4 py-2.5 bg-white dark:bg-[#242526] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] border border-[#1877F2]/40 text-[#1877F2] dark:text-[#4599FF] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <HelpCircle className="w-4 h-4" />
                        <span>Je suis bloqué(e) — L’IA m’explique ce cas</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Age-Calibrated Teacher Assistant (4 cols) — exclu pendant les exercices */}
        {studyTab !== 'exercices' && (
          <div className="lg:col-span-4 bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-xl p-5 space-y-4 shadow-xs">
          <div className="pb-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                <span>{stage.teacherTitle.split('·')[0].trim()}</span>
              </div>
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] mt-0.5">
                Tuteur d'Appui & Déblocage Pédagogique
              </div>
            </div>
          </div>

          <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 p-2.5 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] leading-relaxed">
            ℹ️ <strong>Rôle du tuteur :</strong> La matière complète se trouve dans vos notes de cours magistraux à gauche. Le tuteur intervient uniquement en complément pour vous aider à débloquer un calcul ou éclairer un point mal compris.
          </div>

          <div className="h-80 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#1877F2] text-white shadow-xs'
                      : m.isError
                      ? 'bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]'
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
                      className="text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF] cursor-pointer hover:underline"
                    >
                      {expandedReasonIdx === idx
                        ? 'Masquer le raisonnement IA'
                        : 'Voir le raisonnement IA'}
                    </button>
                    {expandedReasonIdx === idx && (
                      <div className="mt-1 p-2 rounded-lg bg-[#E7F3FF]/60 dark:bg-[#263951]/50 border border-[#1877F2]/25 text-[11px] text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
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
                      className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] hover:text-[#1877F2] dark:hover:text-[#4599FF] flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Écouter</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loadingAI && (
              <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] italic">Raisonnement en temps réel avec l’IA...</div>
            )}
          </div>


          <div className="flex flex-wrap gap-1.5">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => askTeacher(qp)}
                disabled={loadingAI}
                className="px-2.5 py-1.5 bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-[11px] font-medium rounded-full transition-colors cursor-pointer"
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
              className="flex-1 px-3.5 py-2.5 text-xs bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] rounded-full text-[#050505] dark:text-[#E4E6EB] focus:outline-none focus:ring-2 focus:ring-[#1877F2]"
            />
            <button
              type="submit"
              disabled={!query.trim() || loadingAI}
              className="p-2.5 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-40 text-white rounded-full cursor-pointer transition-colors shadow-xs"
              title="Envoyer au tuteur"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
        )}
      </div>

      {/* Interactive Spiral Step Detail Modal (portaled to document.body to bypass stacking/clipping contexts) */}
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
              className="w-full max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] rounded-2xl shadow-xl p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-start justify-between gap-3 border-b border-[#E4E6EB] dark:border-[#3E4042] pb-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]">
                    Phase : {selectedSpiralStep.phaseLabel}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40">
                    {selectedSpiralStep.difficultyLabel}
                  </span>
                </div>
                <h3
                  id="spiral-step-modal-title"
                  className="text-base font-extrabold text-[#050505] dark:text-[#E4E6EB]"
                >
                  {selectedSpiralStep.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSpiralStep(null)}
                aria-label="Fermer l’étape"
                className="p-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                {selectedSpiralStep.summary}
              </p>

              {selectedSpiralStep.id === 'micro_cours_1' && (
                <div className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1877F2] dark:text-[#4599FF]">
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
                        className="px-2.5 py-1 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:bg-[#D8EAFF]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{isSpeaking ? 'Arrêter' : 'Écouter'}</span>
                      </button>
                    )}
                  </div>
                  <p className="text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                    {activeSession.concreteExample}
                  </p>
                  {lectureNotes.sections[0]?.keyPoints && lectureNotes.sections[0].keyPoints.length > 0 && (
                    <ul className="space-y-1 pt-1 border-t border-[#CED0D4]/70 dark:border-[#3E4042]">
                      {lectureNotes.sections[0].keyPoints.slice(0, 3).map((kp, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-[11px] text-[#050505] dark:text-[#E4E6EB]">
                          <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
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
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2">
                    <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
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

              <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4]/80 dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]">
                <span className="font-bold text-rose-700 dark:text-rose-300">Défi exigé : </span>
                {selectedSpiralStep.challengePrompt}
              </div>

              <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                Seuil : {selectedSpiralStep.masteryGate}
              </div>

              <div className="text-[11px] font-mono text-[#65676B] dark:text-[#B0B3B8]">
                Révisions espacées : {selectedSpiralStep.spacedIntervalsDays.map((d) => `J+${d}`).join(' · ')}
              </div>

              {selectedSpiralStep.targetTab === 'exercices' && !isReadingConfirmed && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    Les exercices sont encore verrouillés. Confirmez que vous avez lu le cours pour débloquer et ouvrir directement cette étape.
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E4E6EB] dark:border-[#3E4042]">
              {selectedSpiralStep.id === 'micro_cours_2' ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpiralStep(null);
                    setStudyTab('cours');
                    scrollToElement(lecturePitfallsRef.current || lectureSection0Ref.current);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-xs font-bold cursor-pointer"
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
                  className="px-3.5 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-xs font-bold cursor-pointer"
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
                className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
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
    </div>
  );
};

