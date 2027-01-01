import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Calendar,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Lock,
  Search,
  Users,
  Volume2,
  Share2,
  Flame,
  ShieldCheck,
} from 'lucide-react';
import { AcademicStage, Course } from '../data/curriculumData';
import { UserPresenceRecord, VirtualLifeState } from '../types/virtualLife';
import {
  filterAndSortPresence,
  formatPresenceStatus,
  getMemberInitials,
  isPresenceOnline,
} from '../utils/presence';
import {
  checkServiceAccess,
  getLearnerUIMode,
  ServiceActionId,
} from '../config/navigationConfig';
import { QuickActions } from './QuickActions';
import { isSpeechSupported, speakFrench } from '../utils/speech';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { getRealTimeClockSummary } from '../utils/realTimeCalendar';
import {
  getStageWealthAndPrep,
  isStagePrepCompleted,
  WEALTH_MASTERY_TRACK,
} from '../data/wealthMasteryTrack';
import { searchContextualDictionary } from '../data/contextualDictionary';
import {
  evaluateWeeklyQuests,
  countActiveDaysInIsoWeek,
  getCurrentIsoWeekKey,
  getSkillBadgesForLearner,
  evaluateWeeklyStreakWithGrace,
  computeStreakXpMultiplier,
} from '../utils/spiralEngine';
import { useI18n } from '../contexts/I18nContext';
import { StreakCard } from './StreakCard';
import { LearnerProgressDashboard } from './LearnerProgressDashboard';
import {
  shareCourseProgressOnWhatsApp,
  shareStreakOnWhatsApp,
} from '../utils/whatsappShare';
import {
  computeAcademicLoad,
  evaluateLearningReEntry,
} from '../utils/authorshipAndLoadEngines';
import { getAgeAwarePolicy } from '../utils/ageAwarePolicy';
import { sanitizePhotoUrl } from '../firebase';
import earlyAtelierImg from '../assets/images/stage_atelier_early_1798222998605.webp';
import commerceAtelierImg from '../assets/images/stage_atelier_commerce_1798223000104.webp';
import executiveAtelierImg from '../assets/images/stage_atelier_executive_1798223001911.webp';

interface MissingSessionEntry {
  stageId: string;
  stageTitle: string;
  courseId: string;
  courseName: string;
  sessionIdx: number;
  sessionTitle: string;
}

interface HomeDashboardProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  totalHoursCompleted: number;
  stageHoursCompleted: number;
  recentCourse: Course;
  recentSessionIdx: number;
  dueMemoryCount: number;
  isWeeklyQuizDue: boolean;
  missingSessions: MissingSessionEntry[];
  onContinueLearning: () => void;
  onOpenMissingSession: (entry: MissingSessionEntry) => void;
  onOpenAuditModal: () => void;
  onOpenMemory: () => void;
  onOpenWeeklyQuiz: () => void;
  onOpenDiagnostic: () => void;
  onSelectAction: (action: ServiceActionId) => void;
  members?: UserPresenceRecord[];
  isAuthenticated?: boolean;
  currentUid?: string;
  onOpenMembers?: (initialSearch?: string) => void;
  onOpenGuidedTour?: () => void;
  onOpenTutorView?: () => void;
  founderUnlimited?: boolean;
  activeSubTab?: 'overview' | 'progress';
  onChangeSubTab?: (tab: 'overview' | 'progress') => void;
  onOpenSocialMedia?: () => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  life,
  currentStage,
  totalHoursCompleted,
  stageHoursCompleted,
  recentCourse,
  recentSessionIdx,
  dueMemoryCount,
  isWeeklyQuizDue,
  missingSessions,
  onContinueLearning,
  onOpenMissingSession,
  onOpenAuditModal,
  onOpenMemory,
  onOpenWeeklyQuiz,
  onOpenDiagnostic,
  onSelectAction,
  members = [],
  isAuthenticated = false,
  currentUid,
  onOpenMembers,
  onOpenGuidedTour,
  onOpenTutorView,
  founderUnlimited = false,
  activeSubTab,
  onChangeSubTab,
  onOpenSocialMedia,
}) => {
  const { t } = useI18n();
  const [internalSubTab, setInternalSubTab] = useState<'overview' | 'progress'>('overview');
  const currentSubTab = activeSubTab ?? internalSubTab;
  const setSubTab = (tab: 'overview' | 'progress') => {
    setInternalSubTab(tab);
    onChangeSubTab?.(tab);
  };
  const [catchupExpanded, setCatchupExpanded] = useState(false);
  const [quickDictQuery, setQuickDictQuery] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [clock, setClock] = useState(() => getRealTimeClockSummary(life.timeZone));
  const [presenceNowMs, setPresenceNowMs] = useState(() => Date.now());

  useEffect(() => {
    setClock(getRealTimeClockSummary(life.timeZone));
    const timer = window.setInterval(() => {
      setClock(getRealTimeClockSummary(life.timeZone));
      setPresenceNowMs(Date.now());
    }, 30000);
    return () => window.clearInterval(timer);
  }, [life.timeZone]);

  const memoryAccess = checkServiceAccess({ kind: 'modal', modal: 'memory' }, life, currentStage, { founderUnlimited });
  const weeklyQuizAccess = checkServiceAccess(
    { kind: 'modal', modal: 'weekly_quiz' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const directorAccess = checkServiceAccess(
    { kind: 'modal', modal: 'director' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const journalAccess = checkServiceAccess(
    { kind: 'route', service: 'journal' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const membersAccess = checkServiceAccess(
    { kind: 'modal', modal: 'members' },
    life,
    currentStage,
    { founderUnlimited }
  );

  const uiMode = getLearnerUIMode(life, currentStage);
  const firstName = life.learnerName.trim().split(' ')[0] || life.learnerName;
  const safeAvatar = sanitizePhotoUrl(life.photoUrl);
  const stagePct = Math.min(
    100,
    Math.round((stageHoursCompleted / Math.max(1, currentStage.totalHours)) * 100)
  );
  const remainingExercisesCount = currentStage.courses.reduce(
    (sum, c) =>
      sum + c.sessions.filter((s) => !life.completedSessionIds.includes(s.id)).length,
    0
  );
  const recentSession = recentCourse.sessions[recentSessionIdx] || recentCourse.sessions[0];
  const recentJournal = life.journal.slice(0, 4);
  const completedPrepIds = life.completedPrepTrainingIds || [];
  const wealthDoneIds = life.wealthMilestonesCompleted || [];
  const currentWealthTrack = getStageWealthAndPrep(currentStage.id);
  const isCurrentPrepDone = isStagePrepCompleted(currentStage.id, completedPrepIds);
  const referenceDateKey =
    life.lastRealDateKey || new Date().toISOString().slice(0, 10);
  const weekKey = getCurrentIsoWeekKey(referenceDateKey);
  const activeDaysThisWeek = countActiveDaysInIsoWeek(
    life.activeDateKeys || [referenceDateKey],
    referenceDateKey
  );
  const weeklyQuests = evaluateWeeklyQuests(life.weeklyQuestStats, weekKey);
  const skillBadges = getSkillBadgesForLearner({
    stageCategory: (currentStage.category === 'carriere' ? 'universite' : currentStage.category) as 'maternelle' | 'primaire' | 'secondaire' | 'universite',
    skillSuccessDates: life.skillSuccessDates || {},
    completedPracticesCount: life.completedPracticeIds.length,
    passedJuriesCount: life.passedJuryStageIds.length,
  });
  const totalXp = life.xpPoints ?? life.completedSessionIds.length * 15;
  const streakData = evaluateWeeklyStreakWithGrace(
    life.activeDateKeys || [referenceDateKey],
    referenceDateKey
  );
  const streakMultiplier = computeStreakXpMultiplier(streakData.streakDays);

  const fallbackCoverByCategory =
    currentStage.category === 'maternelle' || currentStage.category === 'primaire'
      ? earlyAtelierImg
      : currentStage.category === 'secondaire'
      ? commerceAtelierImg
      : executiveAtelierImg;

  return (
    <div className="space-y-5">
      {/* Sub-navigation: Overview / Ma progression */}
      <div
        role="tablist"
        aria-label={t.spacesLabel}
        className="inline-flex items-center gap-1 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-1 shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={currentSubTab === 'overview'}
          onClick={() => setSubTab('overview')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            currentSubTab === 'overview'
              ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
              : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          {t.overviewTabLabel}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentSubTab === 'progress'}
          onClick={() => setSubTab('progress')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            currentSubTab === 'progress'
              ? 'bg-[#0F4C81] text-white dark:bg-[#38BDF8] dark:text-[#0B111B]'
              : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
          }`}
        >
          {t.myProgressTabLabel}
        </button>
      </div>

      {currentSubTab === 'progress' ? (
        <LearnerProgressDashboard
          life={life}
          todayDateKey={referenceDateKey}
          onContinueLearning={onContinueLearning}
          onOpenSpacedRepetition={onOpenMemory}
        />
      ) : (
        <>
      {/* POSTE DE PILOTAGE ATELIER — Hero + KPI Strip */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center gap-3">
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  alt={life.learnerName}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl object-cover border border-[#D9E1EC] dark:border-[#243146] shrink-0"
                />
              ) : (
                <span className="w-11 h-11 rounded-xl bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-bold text-sm flex items-center justify-center shrink-0">
                  {firstName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
                  {t.heroSubtitle} · Palier {currentStage.order}/16
                </div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {uiMode === 'maternelle_primaire'
                    ? `${t.greetingPrefix} ${firstName} · ${currentStage.title}`
                    : `${firstName} — ${currentStage.title}`}
                </h1>
              </div>
              {uiMode === 'maternelle_primaire' && isSpeechSupported() && (
                <button
                  type="button"
                  onClick={() =>
                    speakFrench(
                      `Bonjour ${firstName} ! Tu es en ${currentStage.title}. Clique sur Continuer mon atelier pour ouvrir ${recentCourse.name}.`
                    )
                  }
                  className="w-10 h-10 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Écouter le message d'accueil"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="p-3.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                  {recentCourse.name} · {recentSession
                    ? recentSession.title.replace(/^Séance \d+\s*:\s*/, '')
                    : currentStage.subtitle}
                </span>
                <span className="font-mono font-bold tabular-nums text-[#0F4C81] dark:text-[#38BDF8] shrink-0">
                  {stageHoursCompleted}h / {currentStage.totalHours}h ({stagePct}%)
                </span>
              </div>
              <div className="h-2 bg-[#D9E1EC] dark:bg-[#243146] rounded-md overflow-hidden">
                <div
                  className="h-full bg-[#0F4C81] dark:bg-[#38BDF8] rounded-md transition-all"
                  style={{ width: `${Math.max(3, stagePct)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onContinueLearning}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-sky-300 text-white dark:text-[#0B111B] text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t.continueMaieutic}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  shareCourseProgressOnWhatsApp({
                    learnerName: life.learnerName || 'Élève',
                    courseName: recentCourse.name,
                    stageTitle: currentStage.title,
                    stageOrder: currentStage.order,
                  })
                }
                className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                title={t.whatsAppShareLabel}
                aria-label={t.whatsAppShareLabel}
              >
                <Share2 className="w-4 h-4" />
                <span>{t.whatsAppShareLabel}</span>
              </button>

              {!life.initialDiagnosticDone && (
                <button
                  type="button"
                  onClick={onOpenDiagnostic}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#047857] hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.initialTestLabel}</span>
                </button>
              )}

              {onOpenTutorView && (
                <button
                  type="button"
                  disabled={!directorAccess.allowed}
                  title={directorAccess.allowed ? t.tutorDashboardLabel : directorAccess.reason}
                  onClick={directorAccess.allowed ? onOpenTutorView : undefined}
                  className={`min-h-[42px] px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    directorAccess.allowed
                      ? 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50 text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#64748B] opacity-70 cursor-not-allowed'
                  }`}
                >
                  {directorAccess.allowed ? (
                    <ShieldCheck className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {directorAccess.allowed
                      ? t.tutorDashboardLabel
                      : `${t.tutorDashboardLabel} (P.${directorAccess.requiredStageOrder})`}
                  </span>
                </button>
              )}

              {onOpenGuidedTour && (
                <button
                  type="button"
                  onClick={onOpenGuidedTour}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50 text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>{t.guidedTourLabel}</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
            <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-500" /> {t.streakDaysLabel} · {streakMultiplier.badgeLabel}
              </span>
              <span className="font-mono text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                {streakData.streakDays} j ({streakMultiplier.label}) ·{' '}
                {streakData.graceDayRemaining ? '1 Joker dispo' : 'Joker utilisé'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">{t.hoursCompletedLabel}</span>
              <span className="font-mono text-sm font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">{totalHoursCompleted}h</span>
            </div>
            <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">{t.xpWeekLabel}</span>
              <span className="font-mono text-sm font-bold text-[#047857] dark:text-emerald-400 tabular-nums">{totalXp} XP · {activeDaysThisWeek}/7 j</span>
            </div>
            <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1">
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">{t.coursesPracticesLabel}</span>
              <span className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                {life.completedCourseIds.length} c. · {life.completedPracticeIds.length} pr.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated StreakCard with 14-day calendar, animated flame & XP-only multiplier */}
      <StreakCard
        activeDateKeys={life.activeDateKeys || [referenceDateKey]}
        todayDateKey={referenceDateKey}
        learnerName={life.learnerName || 'Apprenant'}
        stageTitle={currentStage.title}
        isMinorProtected={Boolean(life.isMinorProtected)}
        lowDataMode={Boolean(life.accessibilityPrefs?.lowDataMode)}
      />

      {/* Expandable Academic Catch-Up Alert */}
      {missingSessions.length > 0 && (
        <section className="rounded-xl bg-white dark:bg-[#111927] border border-amber-300 dark:border-amber-700/70 p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-[#B45309] dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Mise à niveau académique requise
                </div>
                <div className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  {missingSessions.length} séance{missingSessions.length > 1 ? 's' : ''} à rattraper · Progression validée 100 % préservée
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCatchupExpanded((v) => !v)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#B45309] hover:bg-amber-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{catchupExpanded ? 'Masquer' : 'Voir les séances'}</span>
                {catchupExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onOpenAuditModal}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold cursor-pointer"
              >
                Audit complet
              </button>
            </div>
          </div>

          {catchupExpanded && (
            <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {missingSessions.slice(0, 6).map((item) => (
                <button
                  key={`${item.stageId}_${item.courseId}_${item.sessionIdx}`}
                  type="button"
                  onClick={() => onOpenMissingSession(item)}
                  className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] text-left cursor-pointer transition-colors"
                >
                  <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] truncate">
                    {item.stageTitle} · {item.courseName}
                  </div>
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {item.sessionTitle}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3-PILLAR DAILY RHYTHM + TESTS */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={memoryAccess.allowed ? onOpenMemory : onContinueLearning}
          className="p-4 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] dark:hover:border-[#38BDF8] text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
        >
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
            <span className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">Ma prochaine petite victoire</span>
            <Clock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          </div>
          <div className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {memoryAccess.allowed ? '7 min · rappel + défi + bilan' : 'Séance courte du jour'}
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
            {memoryAccess.allowed
              ? dueMemoryCount > 0
                ? `${dueMemoryCount} notion(s) utile(s) à consolider`
                : 'Une progression courte, sans retard'
              : `Continuer ${recentCourse.name} (Rappels espacés au Palier ${memoryAccess.requiredStageOrder})`}
          </div>
        </button>

        <button
          type="button"
          onClick={onContinueLearning}
          className="p-4 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#047857] text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
        >
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
            <span className="font-semibold text-[#047857] dark:text-emerald-400">Atelier actif</span>
            <BookOpen className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
          </div>
          <div className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums truncate">
            {recentCourse.name}
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
            {remainingExercisesCount > 0
              ? `${remainingExercisesCount} séance${remainingExercisesCount > 1 ? 's' : ''} restante${remainingExercisesCount > 1 ? 's' : ''}`
              : 'Classe à jour'}
          </div>
        </button>

        <button
          type="button"
          disabled={!memoryAccess.allowed}
          onClick={memoryAccess.allowed ? onOpenMemory : undefined}
          title={memoryAccess.allowed ? 'Prochaines révisions' : memoryAccess.reason}
          className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 shadow-xs ${
            memoryAccess.allowed
              ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#047857] cursor-pointer'
              : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
            <span>Mémoire Leitner</span>
            {memoryAccess.allowed ? (
              <Brain className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
            ) : (
              <Lock className="w-4 h-4 text-[#475569]" />
            )}
          </div>
          <div className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {!memoryAccess.allowed
              ? `Palier ${memoryAccess.requiredStageOrder} requis`
              : dueMemoryCount > 0
              ? `${dueMemoryCount} fiche${dueMemoryCount > 1 ? 's' : ''} à réviser`
              : 'Révision libre'}
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] truncate">
            {memoryAccess.allowed ? 'Rappels espacés durables' : `Débloqué au ${memoryAccess.requiredStageTitle}`}
          </div>
        </button>

        <button
          type="button"
          disabled={!weeklyQuizAccess.allowed}
          onClick={weeklyQuizAccess.allowed ? onOpenWeeklyQuiz : undefined}
          title={weeklyQuizAccess.allowed ? 'Examens à venir' : weeklyQuizAccess.reason}
          className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 shadow-xs ${
            weeklyQuizAccess.allowed
              ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#B45309] cursor-pointer'
              : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
            <span>Jurys & Bilans</span>
            {weeklyQuizAccess.allowed ? (
              <CalendarCheck className="w-4 h-4 text-[#B45309] dark:text-amber-400" />
            ) : (
              <Lock className="w-4 h-4 text-[#475569]" />
            )}
          </div>
          <div className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {!weeklyQuizAccess.allowed
              ? `Palier ${weeklyQuizAccess.requiredStageOrder} requis`
              : isWeeklyQuizDue
              ? 'Bilan Hebdo dû'
              : 'Examen QI & Jurys'}
          </div>
          <div className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums truncate">
            {weeklyQuizAccess.allowed
              ? `${formatFrenchCount(life.weeklyQuizzesCompleted || 0, 'bilan', 'bilans')} · ${formatFrenchCount(life.passedJuryStageIds.length, 'jury', 'jurys')}`
              : `Débloqué au ${weeklyQuizAccess.requiredStageTitle}`}
          </div>
        </button>
      </section>

      <QuickActions
        uiMode={uiMode}
        life={life}
        currentStage={currentStage}
        onSelectAction={onSelectAction}
        founderUnlimited={founderUnlimited}
      />

      {/* ATELIER 2-COLUMN WORKBENCH */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Main Workbench (8 cols) */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Filière Architecture de la Richesse & Pré-entraînement */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                  Filière Souveraine · Devenir son propre patron & Architecture de la Richesse
                </div>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {currentWealthTrack.wealthModule.title}
                </h2>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {currentWealthTrack.wealthModule.capitalistRealityRule}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectAction({ kind: 'route', service: 'workshops' })}
                className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>{isCurrentPrepDone ? 'Ouvrir Stages & Richesse' : 'Lancer le Pré-entraînement'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
              <div className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Pré-entraînement</div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    isCurrentPrepDone ? 'text-[#047857] dark:text-emerald-400' : 'text-[#B45309] dark:text-amber-400'
                  }`}
                >
                  {isCurrentPrepDone ? 'Validé' : 'Requis avant stage'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Piliers Richesse</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  {wealthDoneIds.length} / {WEALTH_MASTERY_TRACK.length}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Pratiques & Stages</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  {life.completedPracticeIds.length} pr. · {life.completedWorkshopIds.length} st.
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Total Pré-ent.</div>
                <div className="text-xs font-mono font-bold tabular-nums text-[#0F4C81] dark:text-[#38BDF8] mt-0.5">
                  {completedPrepIds.length} / {WEALTH_MASTERY_TRACK.length}
                </div>
              </div>
            </div>
          </section>

          {/* Quêtes & Badges de compétences réelles */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Quêtes hebdomadaires ({weeklyQuests.completedCount}/3) & Maîtrise vérifiée
              </h2>
              <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {activeDaysThisWeek}/7 jours actifs cette semaine
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {weeklyQuests.quests.map((q) => (
                <div
                  key={q.id}
                  className={`p-2.5 rounded-lg border text-xs ${
                    q.completed
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  <div className="font-semibold leading-snug">{q.label}</div>
                  <div className="text-[11px] font-mono mt-1 tabular-nums">
                    {q.current} / {q.target} {q.completed ? '· Validée' : ''}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {skillBadges.map((b) => (
                <span
                  key={b.id}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                    b.unlocked
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81]/30 dark:border-[#38BDF8]/30 text-[#0F4C81] dark:text-[#38BDF8]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {b.label} · {b.tier}
                </span>
              ))}
            </div>
          </section>

          {/* 5 Repères & Dictionnaire Contextuel */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold text-[#0F4C81] dark:text-[#38BDF8] uppercase tracking-wider">
                  Synthèse & Culture Économique Sourcée
                </div>
                <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Vos repères quotidiens & Dictionnaire Atelier
                </h2>
              </div>
              <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                Palier {currentStage.order}/16
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">1. Où en suis-je ?</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {currentStage.title} · {stageHoursCompleted}h / {currentStage.totalHours}h ({stagePct}%).
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">2. À apprendre maintenant</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {recentCourse.name} — Séance {recentSessionIdx + 1}.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">3. À consolider</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {dueMemoryCount > 0 ? `${dueMemoryCount} fiche(s) Leitner due(s)` : 'Répétitions espacées à jour (J+1/J+3/J+10/J+30)'}.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">4. Défi maïeutique</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {life.age <= 12
                    ? 'Épargne de sûreté : réserver 1 pièce sur 5 avant de dépenser.'
                    : 'Arbitrage BFR : pourquoi 1 000 USD de stock à crédit augmente actif et dette fournisseur sans toucher à la caisse.'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">5. Référentiel OHADA & DGI</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  SYSCOHADA révisé (AUDCIF en vigueur) & TVA RDC 16 %.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">6. Projet recommandé</div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {isCurrentPrepDone ? currentWealthTrack.wealthModule.title : `Compléter le pré-entraînement de ${currentStage.title}.`}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Dictionnaire Contextuel Hors-Ligne :
                </span>
                <input
                  type="text"
                  value={quickDictQuery}
                  onChange={(e) => setQuickDictQuery(e.target.value)}
                  placeholder="Ex : Capital, Crédit, BFR, TVA, Marge..."
                  className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>
              {quickDictQuery.trim().length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {searchContextualDictionary(quickDictQuery, { maxStageOrder: currentStage.order })
                    .slice(0, 2)
                    .map((entry) => (
                      <div
                        key={entry.term}
                        className="p-2.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 dark:border-[#38BDF8]/25"
                      >
                        <strong className="text-[#0F4C81] dark:text-[#38BDF8]">{entry.term} :</strong>{' '}
                        {life.age <= 12 ? entry.childFriendlyNote : entry.generalMeaning}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </section>

          {/* Journal de Vie */}
          <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                </span>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Journal de progression académique
                </h2>
              </div>
              <button
                type="button"
                disabled={!journalAccess.allowed}
                title={journalAccess.allowed ? 'Tout voir' : journalAccess.reason}
                onClick={() => {
                  if (!journalAccess.allowed) return;
                  onSelectAction({ kind: 'route', service: 'journal' });
                }}
                className={`text-xs font-semibold flex items-center gap-1 ${
                  journalAccess.allowed
                    ? 'text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer'
                    : 'text-[#64748B] opacity-70 cursor-not-allowed'
                }`}
              >
                {!journalAccess.allowed && <Lock className="w-3 h-3" />}
                <span>
                  {journalAccess.allowed
                    ? 'Tout voir'
                    : `Palier ${journalAccess.requiredStageOrder} requis`}
                </span>
                {journalAccess.allowed && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>

            {recentJournal.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-2">
                Validez votre première séance maïeutique pour enregistrer une étape ici.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {recentJournal.map((entry) => (
                  <article
                    key={entry.id}
                    className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                      <span className="truncate">{entry.stageTitle}</span>
                      <span className="font-mono tabular-nums shrink-0">Jour {entry.day} · {entry.age} ans</span>
                    </div>
                    <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                      {entry.text}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Atelier Context Rail (4 cols) */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="rounded-xl overflow-hidden bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] shadow-xs">
            <div className="relative h-44 bg-[#EFF3F8] dark:bg-[#182235]">
              <img
                src={currentStage.image || fallbackCoverByCategory}
                alt={currentStage.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fbTried && img.src !== fallbackCoverByCategory) {
                    img.dataset.fbTried = '1';
                    img.src = fallbackCoverByCategory;
                  } else {
                    img.style.visibility = 'hidden';
                  }
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B111B]/85 via-[#0B111B]/30 to-transparent flex flex-col justify-end p-4">
                <div className="text-[11px] font-semibold text-[#38BDF8]">
                  {currentStage.teacherTitle.split('·')[0].trim()}
                </div>
                <div className="font-display text-base font-bold text-white mt-0.5">{currentStage.title}</div>
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-[#94A3B8] font-medium">Cap de la classe</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{currentStage.milestoneTitle}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-[#94A3B8] font-medium">Portefeuille simulation</span>
                <span className="font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                  {formatFrenchCount(Object.keys(life.enterprisePortfolio || {}).length || 1, 'entreprise')}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-[#94A3B8] font-medium">Année & Énergie</span>
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  An {life.schoolYear} · J{life.virtualDay} · {life.dailyEnergy}%
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 shadow-xs space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Clock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
              <span>Horloge académique temps réel</span>
            </div>
            <div className="text-xs text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums leading-relaxed">
              {clock.timeZone} · {clock.formattedDate} · {clock.formattedTime}
            </div>
            <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] font-mono tabular-nums">
              Jour suivant auto dans {clock.countdownLabel}
            </div>
          </div>

          {onOpenMembers && (
            <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {membersAccess.allowed ? (
                    <Users className="w-4 h-4 text-[#047857] dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#64748B] shrink-0" />
                  )}
                  <span>Membres en ligne</span>
                </div>
                {membersAccess.allowed && isAuthenticated && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
                    <span className="w-2 h-2 rounded-full bg-[#047857] dark:bg-emerald-400" />
                    {members.filter((m) => isPresenceOnline(m, presenceNowMs)).length}
                  </span>
                )}
              </div>

              {!membersAccess.allowed ? (
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {membersAccess.reason}
                </p>
              ) : !isAuthenticated ? (
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  Connectez-vous avec Google pour voir les autres membres en ligne et les rechercher par nom.
                </p>
              ) : (
                <>
                  <div className="flex items-center gap-2 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-lg px-3 py-1.5">
                    <Search className="w-3.5 h-3.5 text-[#475569] dark:text-[#94A3B8] shrink-0" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Rechercher un nom..."
                      className="w-full text-xs bg-transparent text-[#0F172A] dark:text-[#F1F5F9] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    {(() => {
                      const preview = filterAndSortPresence(
                        members,
                        memberSearch,
                        'all',
                        presenceNowMs
                      ).slice(0, 5);
                      if (preview.length === 0) {
                        return (
                          <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-1">
                            {memberSearch
                              ? `Aucun membre trouvé pour « ${memberSearch} ».`
                              : 'Aucun autre membre visible pour le moment.'}
                          </p>
                        );
                      }
                      return preview.map((rec) => {
                        const online = isPresenceOnline(rec, presenceNowMs);
                        const isSelf = Boolean(currentUid && rec.uid === currentUid);
                        const displayName = rec.isMinor ? 'Apprenant Mode Enfant' : rec.displayLabel;
                        return (
                          <button
                            key={rec.uid}
                            type="button"
                            onClick={() => onOpenMembers(rec.isMinor ? '' : rec.displayLabel)}
                            className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] transition-colors text-left cursor-pointer"
                          >
                            <div className="relative shrink-0">
                              <span className="w-8 h-8 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] text-[11px] font-bold flex items-center justify-center">
                                {getMemberInitials(displayName)}
                              </span>
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#111927] ${
                                  online ? 'bg-[#047857]' : 'bg-[#94A3B8]'
                                }`}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                {displayName}
                                {isSelf ? ' (Vous)' : ''}
                              </div>
                              <div
                                className={`text-[10px] truncate ${
                                  online
                                    ? 'text-[#047857] dark:text-emerald-400 font-semibold'
                                    : 'text-[#475569] dark:text-[#94A3B8]'
                                }`}
                              >
                                {formatPresenceStatus(rec, presenceNowMs)}
                              </div>
                            </div>
                          </button>
                        );
                      });
                    })()}
                  </div>
                </>
              )}

              <button
                type="button"
                disabled={!membersAccess.allowed}
                onClick={membersAccess.allowed ? () => onOpenMembers(memberSearch) : undefined}
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  membersAccess.allowed
                    ? 'bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#64748B] opacity-70 cursor-not-allowed'
                }`}
              >
                {!membersAccess.allowed && <Lock className="w-3.5 h-3.5" />}
                <span>
                  {membersAccess.allowed
                    ? 'Voir tous les membres'
                    : `Verrouillé · Palier ${membersAccess.requiredStageOrder} requis`}
                </span>
                {membersAccess.allowed && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}

          {(() => {
            const policy = getAgeAwarePolicy(currentStage.order, life.realAgeYears ?? life.age);
            const load = computeAcademicLoad({
              life,
              stageOrder: currentStage.order,
              availableMinutesPerDay: policy.maxSessionMinutes,
              remainingSessionsInCourse: Math.max(
                0,
                recentCourse.sessions.filter((s) => !life.completedSessionIds.includes(s.id)).length
              ),
            });
            const reEntry = evaluateLearningReEntry(life);
            return (
              <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 shadow-xs space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Charge adaptée ({policy.maxSessionMinutes} min)
                  </span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-md bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]">
                    {load.loadStatus}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {load.guidanceMessage}
                </p>
                {reEntry.isReturningAfterGap && (
                  <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-[10px] text-amber-900 dark:text-amber-200">
                    <strong>Reprise douce :</strong> tous vos acquis ({reEntry.preservedSessionsCount} séances) sont conservés.
                  </div>
                )}
                {(life.completedSessionIds?.length || 0) === 0 && (
                  <button
                    type="button"
                    onClick={onContinueLearning}
                    className="w-full py-2 px-3 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white text-[11px] font-bold cursor-pointer"
                  >
                    Parcours « Premier succès » (&lt; 8 min)
                  </button>
                )}
              </div>
            );
          })()}
        </aside>
      </div>
        </>
      )}
    </div>
  );
};
