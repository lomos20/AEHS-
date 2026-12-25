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
  evaluateWeeklyStreakWithGrace,
  getCurrentIsoWeekKey,
  getSkillBadgesForLearner,
} from '../utils/spiralEngine';
import {
  computeAcademicLoad,
  evaluateLearningReEntry,
} from '../utils/authorshipAndLoadEngines';
import { getAgeAwarePolicy } from '../utils/ageAwarePolicy';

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
  founderUnlimited?: boolean;
}

import { sanitizePhotoUrl } from '../firebase';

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
  founderUnlimited = false,
}) => {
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
  const streakEval = evaluateWeeklyStreakWithGrace(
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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Central Facebook-style Feed */}
      <div className="xl:col-span-8 space-y-4 min-w-0">
        {/* Facebook Composer-style Continue Learning Card */}
        <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            {safeAvatar ? (
              <img
                src={safeAvatar}
                alt={life.learnerName}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full object-cover border border-[#CED0D4] dark:border-[#3E4042] shrink-0"
              />
            ) : (
              <span className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {firstName.slice(0, 2).toUpperCase()}
              </span>
            )}
            <button
              type="button"
              onClick={onContinueLearning}
              className="flex-1 text-left px-4 py-2.5 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-xs sm:text-sm text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer truncate"
            >
              {uiMode === 'maternelle_primaire'
                ? `Bonjour ${firstName} ! Prêt(e) à découvrir ${recentCourse.name} ?`
                : `Continuer « ${recentCourse.name} » (${currentStage.title})...`}
            </button>
            {uiMode === 'maternelle_primaire' && isSpeechSupported() && (
              <button
                type="button"
                onClick={() =>
                  speakFrench(
                    `Bonjour ${firstName} ! Tu es en ${currentStage.title}. Clique sur Continuer mon apprentissage pour ouvrir ${recentCourse.name}.`
                  )
                }
                className="w-10 h-10 rounded-full bg-[#E7F3FF] dark:bg-[#263951] hover:bg-[#D7E9FD] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Écouter le message d'accueil"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                {recentSession
                  ? `Prochaine étape : ${recentSession.title.replace(/^Séance \d+\s*:\s*/, '')}`
                  : currentStage.subtitle}
              </span>
              <span className="font-mono font-bold tabular-nums text-[#1877F2] dark:text-[#4599FF] shrink-0 ml-2">
                {stageHoursCompleted}h / {currentStage.totalHours}h ({stagePct}%)
              </span>
            </div>
            <div className="h-2 bg-[#E4E6EB] dark:bg-[#3A3B3C] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1877F2] rounded-full transition-all"
                style={{ width: `${Math.max(3, stagePct)}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#E4E6EB] dark:border-[#3E4042] flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onContinueLearning}
              className="flex-1 min-w-[200px] min-h-[42px] px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Continuer mon apprentissage</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {!life.initialDiagnosticDone && (
              <button
                type="button"
                onClick={onOpenDiagnostic}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#42B72A] hover:bg-[#36A420] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Test initial (15 Q.)</span>
              </button>
            )}
          </div>
        </section>

        {/* Compact Expandable Academic Catch-Up Notification */}
        {missingSessions.length > 0 && (
          <section className="rounded-xl bg-white dark:bg-[#242526] border border-amber-300 dark:border-amber-700/70 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                    Mise à niveau académique requise
                  </div>
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                    {missingSessions.length} séance{missingSessions.length > 1 ? 's' : ''} à rattraper · Progression validée 100 % préservée
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCatchupExpanded((v) => !v)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{catchupExpanded ? 'Masquer' : 'Voir les séances'}</span>
                  {catchupExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenAuditModal}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:bg-[#D8DADF] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold cursor-pointer"
                >
                  Audit complet
                </button>
              </div>
            </div>

            {catchupExpanded && (
              <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] grid grid-cols-1 md:grid-cols-2 gap-2">
                {missingSessions.slice(0, 6).map((item) => (
                  <button
                    key={`${item.stageId}_${item.courseId}_${item.sessionIdx}`}
                    type="button"
                    onClick={() => onOpenMissingSession(item)}
                    className="p-2.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] text-left cursor-pointer transition-colors"
                  >
                    <div className="text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF] truncate">
                      {item.stageTitle} · {item.courseName}
                    </div>
                    <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                      {item.sessionTitle}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Accueil en trois blocs : Ma séance du jour, Continuer mon cours, Mon défi */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={!memoryAccess.allowed}
            onClick={memoryAccess.allowed ? onOpenMemory : onContinueLearning}
            className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span className="font-semibold text-[#1877F2] dark:text-[#4599FF]">Ma séance du jour</span>
              <Clock className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              10 min · 3m + 5m + 2m
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
              {dueMemoryCount > 0
                ? `${dueMemoryCount} rappel(s) Leitner + 30% entrelacés`
                : 'Révision espacée + notion active + défi'}
            </div>
          </button>

          <button
            type="button"
            onClick={onContinueLearning}
            className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Continuer mon cours</span>
              <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums truncate">
              {recentCourse.name}
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
              {remainingExercisesCount > 0
                ? `${remainingExercisesCount} séance${remainingExercisesCount > 1 ? 's' : ''} restante${remainingExercisesCount > 1 ? 's' : ''}`
                : 'Classe à jour'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectAction({ kind: 'route', service: 'enterprise' })}
            className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:border-amber-500 text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span className="font-semibold text-amber-700 dark:text-amber-400">Mon défi</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {weeklyQuests.completedCount}/3 quêtes · {totalXp} XP
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
              Série {streakEval.streakDays}j ({streakEval.graceDayRemaining ? '1 jour de grâce dispo' : 'grâce utilisée'})
            </div>
          </button>
        </section>

        {/* Quêtes hebdomadaires & Badges de compétences réelles */}
        <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Quêtes de la semaine & Badges de maîtrise (3 dates distinctes)
            </h2>
            <span className="text-[11px] font-mono text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
              {totalXp} XP · Série {streakEval.streakDays}j
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {weeklyQuests.quests.map((q) => (
              <div
                key={q.id}
                className={`p-2.5 rounded-lg border text-xs ${
                  q.completed
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]'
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
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                  b.unlocked
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2]/30 text-[#1877F2] dark:text-[#4599FF]'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] dark:text-[#B0B3B8]'
                }`}
              >
                {b.label} · {b.tier}
              </span>
            ))}
          </div>
        </section>

        {/* Today's Goals, Reviews & Upcoming Exams */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onContinueLearning}
            className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] text-left transition-colors cursor-pointer space-y-1.5 shadow-xs"
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span>Objectif du jour</span>
              <BookOpen className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {remainingExercisesCount > 0
                ? `${remainingExercisesCount} séance${remainingExercisesCount > 1 ? 's' : ''} restante${remainingExercisesCount > 1 ? 's' : ''}`
                : 'Classe à jour'}
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
              Cours actif : {recentCourse.name}
            </div>
          </button>

          <button
            type="button"
            disabled={!memoryAccess.allowed}
            onClick={memoryAccess.allowed ? onOpenMemory : undefined}
            title={memoryAccess.allowed ? 'Prochaines révisions' : memoryAccess.reason}
            className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 shadow-xs ${
              memoryAccess.allowed
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-emerald-500 cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span>Prochaines révisions</span>
              {memoryAccess.allowed ? (
                <Brain className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Lock className="w-4 h-4 text-[#65676B]" />
              )}
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
              {!memoryAccess.allowed
                ? `Palier ${memoryAccess.requiredStageOrder} requis`
                : dueMemoryCount > 0
                ? `${dueMemoryCount} fiche${dueMemoryCount > 1 ? 's' : ''} à réviser`
                : 'Révision rapide libre'}
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              {memoryAccess.allowed
                ? 'Mémoire durable & rappels espacés'
                : `Débloqué au ${memoryAccess.requiredStageTitle}`}
            </div>
          </button>

          <button
            type="button"
            disabled={!weeklyQuizAccess.allowed}
            onClick={weeklyQuizAccess.allowed ? onOpenWeeklyQuiz : undefined}
            title={weeklyQuizAccess.allowed ? 'Examens à venir' : weeklyQuizAccess.reason}
            className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 shadow-xs ${
              weeklyQuizAccess.allowed
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-amber-500 cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span>Examens à venir</span>
              {weeklyQuizAccess.allowed ? (
                <CalendarCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Lock className="w-4 h-4 text-[#65676B]" />
              )}
            </div>
            <div className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
              {!weeklyQuizAccess.allowed
                ? `Palier ${weeklyQuizAccess.requiredStageOrder} requis`
                : isWeeklyQuizDue
                ? 'Bilan Hebdo disponible'
                : 'Examen QI & Jurys'}
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
              {weeklyQuizAccess.allowed
                ? `${formatFrenchCount(life.weeklyQuizzesCompleted || 0, 'bilan validé', 'bilans validés')} · ${formatFrenchCount(life.passedJuryStageIds.length, 'jury', 'jurys')}`
                : `Débloqué au ${weeklyQuizAccess.requiredStageTitle}`}
            </div>
          </button>
        </section>

        {/* Cockpit Architecture de la Richesse & Pré-entraînement */}
        <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-xs font-semibold text-[#1877F2] dark:text-[#4599FF]">
                Filière Rare · Devenir son propre patron & Architecture de la Richesse
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
                {currentWealthTrack.wealthModule.title}
              </h2>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                {currentWealthTrack.wealthModule.capitalistRealityRule}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectAction({ kind: 'route', service: 'workshops' })}
              className="min-h-[38px] px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              <span>{isCurrentPrepDone ? 'Ouvrir Stages & Richesse' : 'Lancer le Pré-entraînement'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042]">
            <div className="p-2.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Pré-entraînement palier</div>
              <div
                className={`text-xs font-bold mt-0.5 ${
                  isCurrentPrepDone
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {isCurrentPrepDone ? 'Validé & débloqué' : 'Requis avant stage'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Piliers Richesse</div>
              <div className="text-xs font-mono font-bold tabular-nums text-[#050505] dark:text-[#E4E6EB] mt-0.5">
                {wealthDoneIds.length} / {WEALTH_MASTERY_TRACK.length}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Pratiques & Stages</div>
              <div className="text-xs font-mono font-bold tabular-nums text-[#050505] dark:text-[#E4E6EB] mt-0.5">
                {life.completedPracticeIds.length} pr. · {life.completedWorkshopIds.length} st.
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Pré-entraînements</div>
              <div className="text-xs font-mono font-bold tabular-nums text-[#1877F2] dark:text-[#4599FF] mt-0.5">
                {completedPrepIds.length} / {WEALTH_MASTERY_TRACK.length}
              </div>
            </div>
          </div>
        </section>

        {/* Role/Age Adapted Quick Actions */}
        <QuickActions
          uiMode={uiMode}
          life={life}
          currentStage={currentStage}
          onSelectAction={onSelectAction}
          founderUnlimited={founderUnlimited}
        />

        {/* Facebook Feed Post-style Recent Activities */}
        <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#E7F3FF] dark:bg-[#263951] flex items-center justify-center">
                <Calendar className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
              </span>
              <h2 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
                Fil d’activités académiques
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSelectAction({ kind: 'route', service: 'journal' })}
              className="text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] hover:underline cursor-pointer flex items-center gap-1"
            >
              <span>Tout voir</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentJournal.length === 0 ? (
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] py-2">
              Validez votre première séance de cours pour inscrire une publication ici.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentJournal.map((entry) => (
                <article
                  key={entry.id}
                  className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#E4E6EB] dark:border-[#3E4042] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    <span>{entry.stageTitle}</span>
                    <span className="font-mono tabular-nums">Jour {entry.day} · {entry.age} ans</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#050505] dark:text-[#E4E6EB] leading-snug">
                    {entry.text}
                  </p>
                </article>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {formatFrenchCount(life.completedCourseIds.length, 'cours validé', 'cours validés')} ·{' '}
                {formatFrenchCount(life.completedPracticeIds.length, 'cas pratique', 'cas pratiques')}
              </span>
            </span>
            <span className="font-mono tabular-nums">
              {formatFrenchCount(Object.keys(life.enterprisePortfolio || {}).length || 1, 'entreprise')}
            </span>
          </div>
        </section>

        {/* Chantier 5 : AEHS Learning Feed (5 Questions & Actualité Sourcée + Dictionnaire) */}
        <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF] uppercase tracking-wider">
                AEHS Learning Feed · Synthèse & Culture Économique Sourcée
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
                Vos 5 repères quotidiens & dictionnaire contextuel
              </h2>
            </div>
            <span className="text-[11px] font-mono text-[#65676B] dark:text-[#B0B3B8]">
              Palier {currentStage.order}/16
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">1. Où en suis-je ?</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                {currentStage.title} · {stageHoursCompleted}h / {currentStage.totalHours}h validées ({stagePct}%).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">2. À apprendre maintenant</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                {recentCourse.name} — Séance {recentSessionIdx + 1}.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">3. À réviser & consolider</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                {dueMemoryCount > 0 ? `${dueMemoryCount} fiche(s) de répétition espacée due(s)` : 'Révisions espacées à jour (J+1/J+3/J+10/J+30)'}.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">4. Notion & Défi du jour</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                {life.age <= 12
                  ? 'Épargne de sûreté : mettre 1 pièce sur 5 de côté avant de dépenser.'
                  : 'Arbitrage BFR : pourquoi 1 000 USD de stock à crédit augmente l’actif et la dette fournisseur sans toucher à la caisse.'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">5. Actualité économique vérifiée</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                SYSCOHADA révisé (AUDCIF, Journal Officiel OHADA, en vigueur depuis le 01/01/2018) & TVA RDC 16% (DGI).
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C]/60 border border-[#CED0D4] dark:border-[#3E4042] space-y-1">
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">6. Projet pratique recommandé</div>
              <p className="text-[#050505] dark:text-[#E4E6EB]">
                {isCurrentPrepDone
                  ? currentWealthTrack.wealthModule.title
                  : `Compléter le pré-entraînement de ${currentStage.title}.`}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                Recherche rapide dans le Dictionnaire Contextuel Hors-Ligne :
              </span>
              <input
                type="text"
                value={quickDictQuery}
                onChange={(e) => setQuickDictQuery(e.target.value)}
                placeholder="Ex : Capital, Crédit, BFR, TVA, Marge..."
                className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A]"
              />
            </div>
            {quickDictQuery.trim().length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {searchContextualDictionary(quickDictQuery, { maxStageOrder: currentStage.order })
                  .slice(0, 2)
                  .map((entry) => (
                    <div
                      key={entry.term}
                      className="p-2.5 rounded-lg bg-[#E7F3FF]/60 dark:bg-[#263951]/40 border border-[#1877F2]/30"
                    >
                      <strong className="text-[#1877F2] dark:text-[#4599FF]">{entry.term} :</strong>{' '}
                      {life.age <= 12 ? entry.childFriendlyNote : entry.generalMeaning}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Facebook-style Right Rail (Class Cover, Real-time Clock & Snapshot) */}
      <aside className="xl:col-span-4 space-y-4">
        <div className="rounded-xl overflow-hidden bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] shadow-xs">
          <div className="relative h-40 bg-[#E4E6EB] dark:bg-[#3A3B3C]">
            <img
              src={currentStage.image}
              alt={currentStage.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                const fallback = '/images/stage_maternelle_blocks_1796920858752.jpg';
                if (!img.dataset.fbTried && !img.src.endsWith(fallback)) {
                  img.dataset.fbTried = '1';
                  img.src = fallback;
                } else {
                  img.style.visibility = 'hidden';
                }
              }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-end p-4">
              <div className="text-[11px] font-semibold text-[#4599FF]">
                {currentStage.teacherTitle.split('·')[0].trim()}
              </div>
              <div className="text-sm font-bold text-white mt-0.5">{currentStage.title}</div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#65676B] dark:text-[#B0B3B8] font-medium">Cap de la classe</span>
              <span className="font-bold text-[#050505] dark:text-[#E4E6EB]">{currentStage.milestoneTitle}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#65676B] dark:text-[#B0B3B8] font-medium">Heures totales</span>
              <span className="font-mono font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums">{totalHoursCompleted}h</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#65676B] dark:text-[#B0B3B8] font-medium">Année & Énergie</span>
              <span className="font-mono font-semibold text-[#050505] dark:text-[#E4E6EB] tabular-nums">
                An {life.schoolYear} · J{life.virtualDay} · {life.dailyEnergy}%
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
            <Clock className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF] shrink-0" />
            <span>Horloge académique temps réel</span>
          </div>
          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] font-mono tabular-nums leading-relaxed">
            {clock.timeZone} · {clock.formattedDate} · {clock.formattedTime}
          </div>
          <div className="text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF] font-mono tabular-nums">
            Jour suivant auto dans {clock.countdownLabel}
          </div>
        </div>

        {/* Facebook-style Right Rail Online Members & Quick Search */}
        {onOpenMembers && (
          <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                <Users className="w-4 h-4 text-[#31A24C] shrink-0" />
                <span>Membres en ligne</span>
              </div>
              {isAuthenticated && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#31A24C] dark:text-emerald-400 tabular-nums">
                  <span className="w-2 h-2 rounded-full bg-[#31A24C]" />
                  {members.filter((m) => isPresenceOnline(m, presenceNowMs)).length}
                </span>
              )}
            </div>

            {!isAuthenticated ? (
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
                Connectez-vous avec Google pour voir les autres membres en ligne et les rechercher par nom.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3 py-1.5">
                  <Search className="w-3.5 h-3.5 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Rechercher un nom..."
                    className="w-full text-xs bg-transparent text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] focus:outline-none"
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
                        <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] py-1">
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
                          className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C] transition-colors text-left cursor-pointer"
                        >
                          <div className="relative shrink-0">
                            <span className="w-8 h-8 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] text-[11px] font-bold flex items-center justify-center">
                              {getMemberInitials(displayName)}
                            </span>
                            <span
                              className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#242526] ${
                                online ? 'bg-[#31A24C]' : 'bg-[#8D949E]'
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                              {displayName}
                              {isSelf ? ' (Vous)' : ''}
                            </div>
                            <div
                              className={`text-[10px] truncate ${
                                online
                                  ? 'text-[#31A24C] dark:text-emerald-400 font-semibold'
                                  : 'text-[#65676B] dark:text-[#B0B3B8]'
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
              onClick={() => onOpenMembers(memberSearch)}
              className="w-full py-2 px-3 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>Voir tous les membres</span>
              <ArrowRight className="w-3.5 h-3.5" />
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
            <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 shadow-xs space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#050505] dark:text-[#E4E6EB]">
                  Charge adaptée ({policy.maxSessionMinutes} min)
                </span>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF]">
                  {load.loadStatus}
                </span>
              </div>
              <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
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
                  className="w-full py-2 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[11px] font-bold cursor-pointer"
                >
                  Parcours « Premier succès » (&lt; 8 min)
                </button>
              )}
            </div>
          );
        })()}
      </aside>
    </div>
  );
};
