import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Brain,
  CalendarCheck,
  CheckCircle2,
  Coins,
  Compass,
  Lock,
  Mic,
  QrCode,
  ShieldCheck,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import { LiveJuryLaunchConfig } from './InternshipsHub';
import { checkServiceAccess, checkStageThresholdAccess } from '../config/navigationConfig';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { ActiveExerciseWorkbench } from './ActiveExerciseWorkbench';
import {
  AEHS_ECONOMY_MODE,
  AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
  AEHS_PEDAGOGICAL_REWARD_RULES,
  AEHS_REFERRAL_POLICY,
  COMPETITION_FREQUENCY_LABELS,
  DEFAULT_ORDINARY_ENTITLEMENTS,
  resolvePolicyCoinBalance,
  type CompetitionFrequency,
  type CompetitionSkillDomain,
  type ServerEntitlements,
} from '../config/aehsEconomy';
import { EconomyMarketPanel } from './EconomyMarketPanel';
import { useI18n } from '../contexts/I18nContext';
import { RDC_MOCK_EXAMS, type RdcMockExamDefinition } from '../data/rdcMockExams';
import { RdcMockExamModal } from './RdcMockExamModal';
import { ReferralPanel } from './ReferralPanel';
import { QuestionsPourUnChampionModal } from './QuestionsPourUnChampionModal';
import { CompetitionArenaModal } from './CompetitionArenaModal';
import type { XpPenaltyReasonCode } from '../engine/xpPenaltyEngine';

interface ChallengesHubProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  nextStage: AcademicStage | null;
  stageHoursDone: number;
  requiredHoursForExam: number;
  hoursMet: boolean;
  practicesUnlocked?: boolean;
  practicesMet: boolean;
  donePracticesCount: number;
  totalPracticesCount: number;
  workshopUnlocked?: boolean;
  workshopMet: boolean;
  juryUnlocked?: boolean;
  juryMet: boolean;
  canTakePassageExam: boolean;
  isWeeklyQuizDue: boolean;
  dueMemoryCount: number;
  onOpenPassageExam: () => void;
  onOpenWeeklyQuiz: () => void;
  onOpenMemory: () => void;
  onOpenEloquence: () => void;
  onLaunchLiveJury: (cfg: LiveJuryLaunchConfig) => void;
  onOpenDiagnostic: () => void;
  onOpenHonorsTab: (tab: 'leaderboard' | 'live' | 'verify' | 'portfolio') => void;
  onOpenWorkshopsAligned: () => void;
  entitlements?: ServerEntitlements;
  onRequestIdToken?: () => Promise<string | null>;
  onApplyCompetitionImpact?: (payload: {
    xp: number;
    skillDeltas: Partial<Record<CompetitionSkillDomain, number>>;
    reason: string;
  }) => void;
  onOpenArcadeLeaderboard?: (tab: 'qpuc') => void;
  onXpPenalty?: (code: XpPenaltyReasonCode, detail: string, overrideAmount?: number) => void;
  userId?: string | null;
  emailVerified?: boolean;
}

export const ChallengesHub: React.FC<ChallengesHubProps> = ({
  life,
  currentStage,
  nextStage,
  stageHoursDone,
  requiredHoursForExam,
  hoursMet,
  practicesUnlocked = true,
  practicesMet,
  donePracticesCount,
  totalPracticesCount,
  workshopUnlocked = true,
  workshopMet,
  juryUnlocked = true,
  juryMet,
  canTakePassageExam,
  isWeeklyQuizDue,
  dueMemoryCount,
  onOpenPassageExam,
  onOpenWeeklyQuiz,
  onOpenMemory,
  onOpenEloquence,
  onLaunchLiveJury,
  onOpenDiagnostic,
  onOpenHonorsTab,
  onOpenWorkshopsAligned,
  entitlements = DEFAULT_ORDINARY_ENTITLEMENTS,
  onRequestIdToken,
  onApplyCompetitionImpact,
  onOpenArcadeLeaderboard,
  onXpPenalty,
  userId = null,
  emailVerified = false,
}) => {
  const { t } = useI18n();
  const [showBlitz, setShowBlitz] = useState(false);
  const [activeMockExam, setActiveMockExam] = useState<RdcMockExamDefinition | null>(null);
  const [qpucOpen, setQpucOpen] = useState(false);
  const [activeQpucEdition, setActiveQpucEdition] = useState<{
    id: string;
    title: string;
    questionDurationSec?: number;
    clueDurationSec?: number;
  } | null>(null);
  const [activeArenaEdition, setActiveArenaEdition] = useState<{
    id: string;
    title: string;
    frequencyLabel: string;
  } | null>(null);
  const [compEditions, setCompEditions] = useState<Array<Record<string, any>>>([]);
  const [myCompRegs, setMyCompRegs] = useState<Array<Record<string, any>>>([]);
  const [compNotice, setCompNotice] = useState<string | null>(null);
  const [appealDrafts, setAppealDrafts] = useState<Record<string, string>>({});
  const [freqFilter, setFreqFilter] = useState<'all' | 'journalier' | 'j3' | 'hebdomadaire' | 'mensuel' | 'long' | 'exceptionnel'>('all');
  const [openLeaderboardId, setOpenLeaderboardId] = useState<string | null>(null);
  const [leaderboardsMap, setLeaderboardsMap] = useState<Record<string, Array<Record<string, any>>>>({});
  const recentQuizzes = (life.weeklyQuizHistory || []).slice(0, 4);
  // Tous les comptes suivent exactement les mêmes verrous et règles de palier.
  const founderUnlimited = false;

  const computeLearnerActiveDays7d = (): number => {
    const keys = Array.isArray(life.activeDateKeys) ? life.activeDateKeys : [];
    const cutoff = Date.now() - 7 * 86400 * 1000;
    const recent = new Set<string>();
    for (const k of keys) {
      const ms = Date.parse(k);
      if (Number.isFinite(ms) && ms >= cutoff) recent.add(k.slice(0, 10));
    }
    return Math.min(7, recent.size);
  };

  const computeRealDomainScores = (): Record<CompetitionSkillDomain, number> => ({
    langage: Math.max(0, Math.min(100, Math.round(life.skills?.langage ?? 0))),
    logique: Math.max(0, Math.min(100, Math.round(life.skills?.logique ?? 0))),
    economie: Math.max(0, Math.min(100, Math.round(life.skills?.economie ?? 0))),
    social: Math.max(0, Math.min(100, Math.round(life.skills?.social ?? 0))),
  });

  const computeRealMasteryPct = (): number => {
    const d = computeRealDomainScores();
    return Math.round((d.langage + d.logique + d.economie + d.social) / 4);
  };

  const loadLeaderboard = async (editionId: string) => {
    try {
      const r = await fetch(`/api/competitions/${encodeURIComponent(editionId)}/leaderboard`, { cache: 'no-store' });
      const d = await r.json();
      if (d?.success && Array.isArray(d.leaderboard)) {
        setLeaderboardsMap((p) => ({ ...p, [editionId]: d.leaderboard }));
      }
    } catch {}
  };

  const loadCompetitions = async () => {
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const r = await fetch('/api/competitions/overview', { headers, cache: 'no-store' });
      const d = await r.json();
      if (d?.success) {
        setCompEditions(Array.isArray(d.editions) ? d.editions : []);
        setMyCompRegs(Array.isArray(d.myRegistrations) ? d.myRegistrations : []);
      }
    } catch {}
  };

  useEffect(() => {
    void loadCompetitions();
  }, []);

  const honorsAccess = checkServiceAccess({ kind: 'modal', modal: 'honors' }, life, currentStage, { founderUnlimited });
  const weeklyQuizAccess = checkServiceAccess(
    { kind: 'modal', modal: 'weekly_quiz' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const memoryAccess = checkServiceAccess({ kind: 'modal', modal: 'memory' }, life, currentStage, { founderUnlimited });
  const eloquenceAccess = checkServiceAccess(
    { kind: 'modal', modal: 'eloquence' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const juryAccess = checkServiceAccess({ kind: 'modal', modal: 'live_jury' }, life, currentStage, { founderUnlimited });
  const verifyCertAccess = checkServiceAccess(
    { kind: 'modal', modal: 'verify_cert' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const portfolioAccess = checkServiceAccess(
    { kind: 'modal', modal: 'portfolio' },
    life,
    currentStage,
    { founderUnlimited }
  );
  const blitzAccess = checkStageThresholdAccess(
    3,
    'AEHS Blitz & Fiabilité des Jurys',
    life,
    currentStage,
    founderUnlimited
  );
  const qpucPracticeAccess = checkStageThresholdAccess(
    4,
    'Questions pour un Champion AEHS (Entraînement libre)',
    life,
    currentStage,
    founderUnlimited
  );
  const canLaunchStageJury = Boolean(juryUnlocked || juryMet);
  const stagePenalties = (life.progressionRecords?.stagePenalties || []).filter(
    (p) => p.stageId === currentStage.id
  );

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
            {t.challengesHeaderSub}
          </div>
          <h1 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.challengesTitle}
          </h1>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
            {formatFrenchCount(life.passedJuryStageIds.length, 'jury validé', 'jurys validés')} ·{' '}
            {formatFrenchCount(life.weeklyQuizzesCompleted || 0, 'bilan hebdo', 'bilans hebdo')} ·{' '}
            {life.xpPoints ?? 0} XP ·{' '}
            {resolvePolicyCoinBalance(life.aehsCoins, { isFounderIllustrative: founderUnlimited })} AEHS Coins
            {founderUnlimited ? ' (illustratifs)' : ''}
            {stagePenalties.length > 0 ? ` · ${stagePenalties.length} pénalité${stagePenalties.length > 1 ? 's' : ''} sur cette classe` : ''}
          </p>
        </div>

        <button
          type="button"
          disabled={!honorsAccess.allowed}
          onClick={honorsAccess.allowed ? () => onOpenHonorsTab('leaderboard') : undefined}
          title={honorsAccess.allowed ? 'Tableau d’honneur' : honorsAccess.reason}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap ${
            honorsAccess.allowed
              ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
              : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-80'
          }`}
        >
          {honorsAccess.allowed ? <Trophy className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>
            {honorsAccess.allowed
              ? t.honorRollBtn
              : life.isMinorProtected
              ? 'Tableau protégé (13+)'
              : `Tableau (Palier ${honorsAccess.requiredStageOrder})`}
          </span>
        </button>
      </section>

      {/* SECTION: EXAMENS BLANCS CHRONOMÉTRÉS (RDC: ENAFEP / TENAFEP / EXETAT) */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wide text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Timer className="w-4 h-4" aria-hidden="true" />
              <span>RDC · ENAFEP · TENAFEP · EXETAT</span>
            </div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              {t.rdcMockExamSectionTitle}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {t.rdcMockExamSectionDesc}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>IA désactivée en épreuve</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {RDC_MOCK_EXAMS.map((exam) => {
            const examAccess = checkStageThresholdAccess(
              exam.minStageOrder,
              exam.code,
              life,
              currentStage,
              false
            );
            return (
              <div
                key={exam.code}
                className={`rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] p-4 flex flex-col justify-between gap-3 ${
                  !examAccess.allowed ? 'opacity-80' : ''
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-[#0F4C81] dark:text-[#38BDF8]">
                      {exam.code}
                    </span>
                    <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                      {exam.durationMinutes} min · {exam.questions.length} Q.
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {exam.levelLabel}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {examAccess.allowed ? exam.subtitle : `Verrouillé · Débloqué au ${examAccess.requiredStageTitle}`}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!examAccess.allowed}
                  onClick={() => {
                    if (!examAccess.allowed) return;
                    setActiveMockExam(exam);
                  }}
                  title={examAccess.allowed ? `${t.rdcMockExamLaunchLabel} ${exam.code}` : examAccess.reason}
                  aria-label={`${t.rdcMockExamLaunchLabel} ${exam.code}`}
                  className={`w-full min-h-[38px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                    examAccess.allowed
                      ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                      : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  {examAccess.allowed ? (
                    <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {examAccess.allowed
                      ? `${t.rdcMockExamLaunchLabel} ${exam.code}`
                      : `Palier ${exam.minStageOrder} requis`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 1: EXAMENS & ÉPREUVES */}
      <section className="space-y-3">
        <h2 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          Examens & Parcours de Promotion
        </h2>

        {nextStage && (
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Examen Adaptatif QI de Passage de Classe</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Prochain palier : {nextStage.title} ({nextStage.ageLabel})
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Score requis ≥ 80 % après validation des 4 prérequis de {currentStage.title}.
                </p>
              </div>
              <button
                type="button"
                disabled={!canTakePassageExam}
                onClick={onOpenPassageExam}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#047857] hover:bg-emerald-800 disabled:bg-[#EFF3F8] dark:disabled:bg-[#182235] disabled:text-[#475569] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span>Passer l’examen QI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div
                className={`p-3 rounded-lg border ${
                  hoursMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                <div className="font-semibold">1. Heures ≥ 80 %</div>
                <div className="font-mono mt-0.5 tabular-nums">
                  {stageHoursDone}h / {requiredHoursForExam}h
                </div>
              </div>

              <div
                className={`p-3 rounded-lg border ${
                  !practicesUnlocked
                    ? 'opacity-60 bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569]'
                    : practicesMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                }`}
              >
                <div className="font-semibold flex items-center gap-1">
                  {!practicesUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                  <span>2. Cas en entreprise</span>
                </div>
                <div className="font-mono mt-0.5 tabular-nums">
                  {practicesUnlocked ? `${donePracticesCount} / ${totalPracticesCount}` : 'Verrouillé (Finir 1)'}
                </div>
              </div>

              <button
                type="button"
                disabled={!workshopUnlocked}
                onClick={() => {
                  if (workshopUnlocked && !workshopMet) onOpenWorkshopsAligned();
                }}
                className={`p-3 rounded-lg border text-left ${
                  !workshopUnlocked
                    ? 'opacity-60 bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed'
                    : workshopMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81] cursor-pointer'
                }`}
              >
                <div className="font-semibold flex items-center gap-1">
                  {!workshopUnlocked && <Lock className="w-3 h-3 shrink-0" />}
                  <span>3. Stage & Projet tutoriel</span>
                </div>
                <div className="mt-0.5">
                  {!workshopUnlocked ? 'Verrouillé (Finir 2)' : workshopMet ? 'Validé' : 'Ouvrir stage & tutoriel →'}
                </div>
              </button>

              <button
                type="button"
                disabled={!canLaunchStageJury}
                onClick={
                  canLaunchStageJury
                    ? () =>
                        onLaunchLiveJury({
                          id: currentStage.id,
                          category: currentStage.category,
                          stageTitle: currentStage.title,
                          juryTitle:
                            currentStage.juryTitle || `Soutenance Officielle — ${currentStage.title}`,
                          topicPrompt: currentStage.juryTopicPrompt || currentStage.description,
                        })
                    : undefined
                }
                className={`p-3 rounded-lg border text-left ${
                  !juryUnlocked && !juryMet
                    ? 'opacity-60 bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed'
                    : juryMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500 cursor-pointer'
                    : canLaunchStageJury
                    ? 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81] cursor-pointer'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
                }`}
              >
                <div className="font-semibold flex items-center gap-1">
                  {!juryUnlocked && !juryMet && <Lock className="w-3 h-3 shrink-0" />}
                  <span>4. Jury IA (obligatoire)</span>
                </div>
                <div className="mt-0.5">
                  {!juryUnlocked && !juryMet
                    ? 'Verrouillé (Finir 3)'
                    : juryMet
                    ? 'Validé · Voir archive →'
                    : 'Coaching & Soutenance →'}
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Active Evaluation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={!weeklyQuizAccess.allowed}
            onClick={weeklyQuizAccess.allowed ? onOpenWeeklyQuiz : undefined}
            title={weeklyQuizAccess.allowed ? 'Contrôle Continu & Bilan Hebdo' : weeklyQuizAccess.reason}
            className={`p-4 rounded-xl border text-left space-y-2 transition-colors shadow-xs ${
              weeklyQuizAccess.allowed
                ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center">
                {weeklyQuizAccess.allowed ? (
                  <CalendarCheck className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#475569]" />
                )}
              </span>
              <span
                className={`text-xs font-bold ${
                  !weeklyQuizAccess.allowed
                    ? 'text-[#475569]'
                    : isWeeklyQuizDue
                    ? 'text-[#B45309] dark:text-amber-400'
                    : 'text-[#047857] dark:text-emerald-400'
                }`}
              >
                {!weeklyQuizAccess.allowed
                  ? `Palier ${weeklyQuizAccess.requiredStageOrder} requis`
                  : isWeeklyQuizDue
                  ? 'À passer maintenant'
                  : 'À jour'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Contrôle Continu & Bilan Hebdo
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {weeklyQuizAccess.allowed
                ? 'Quiz cumulatif anti-oubli sur toutes vos classes validées.'
                : `Débloqué au ${weeklyQuizAccess.requiredStageTitle}.`}
            </p>
          </button>

          <button
            type="button"
            disabled={!memoryAccess.allowed}
            onClick={memoryAccess.allowed ? onOpenMemory : undefined}
            title={memoryAccess.allowed ? 'Défis Mémoire' : memoryAccess.reason}
            className={`p-4 rounded-xl border text-left space-y-2 transition-colors shadow-xs ${
              memoryAccess.allowed
                ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#047857] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400 flex items-center justify-center">
                {memoryAccess.allowed ? (
                  <Brain className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#475569]" />
                )}
              </span>
              <span className="text-xs font-mono font-bold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {memoryAccess.allowed
                  ? formatFrenchCount(dueMemoryCount, 'due', 'dues')
                  : `Palier ${memoryAccess.requiredStageOrder} requis`}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Défis Mémoire & Répétition Espacée
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {memoryAccess.allowed
                ? 'Rappels actifs inter-classes pour consolider vos acquis à vie.'
                : `Débloqué au ${memoryAccess.requiredStageTitle}.`}
            </p>
          </button>

          <button
            type="button"
            disabled={!eloquenceAccess.allowed}
            onClick={eloquenceAccess.allowed ? onOpenEloquence : undefined}
            title={eloquenceAccess.allowed ? 'Arène d’Éloquence' : eloquenceAccess.reason}
            className={`p-4 rounded-xl border text-left space-y-2 transition-colors shadow-xs ${
              eloquenceAccess.allowed
                ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center">
                {eloquenceAccess.allowed ? (
                  <Mic className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#475569]" />
                )}
              </span>
              <span className="text-xs font-mono font-semibold text-[#475569] tabular-nums">
                {eloquenceAccess.allowed
                  ? `${life.eloquencePassedModes?.length || 0}/3 tribunes`
                  : `Palier ${eloquenceAccess.requiredStageOrder} requis`}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Arène d’Éloquence, Débats & Olympiades
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {eloquenceAccess.allowed
                ? 'Concours oratoire, débat parlementaire et gestion de crise en direct.'
                : `Débloqué au ${eloquenceAccess.requiredStageTitle}.`}
            </p>
          </button>

          <button
            type="button"
            disabled={!juryAccess.allowed}
            onClick={
              juryAccess.allowed
                ? () =>
                    onLaunchLiveJury({
                      id: currentStage.id,
                      category: currentStage.category,
                      stageTitle: currentStage.title,
                      juryTitle:
                        currentStage.juryTitle || `Jury Oral en Direct — ${currentStage.title}`,
                      topicPrompt: currentStage.juryTopicPrompt || currentStage.description,
                    })
                : undefined
            }
            title={juryAccess.allowed ? 'Jurys Oraux & Soutenances' : juryAccess.reason}
            className={`p-4 rounded-xl border text-left space-y-2 transition-colors shadow-xs ${
              juryAccess.allowed
                ? 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-400 flex items-center justify-center">
                {juryAccess.allowed ? (
                  <Users className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#475569]" />
                )}
              </span>
              <span className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                {!juryAccess.allowed
                  ? `Palier ${juryAccess.requiredStageOrder} requis`
                  : juryMet
                  ? 'Admis'
                  : 'En direct'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Jurys Oraux & Soutenances
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {juryAccess.allowed
                ? 'Défendez vos compétences devant le jury calibré de votre niveau.'
                : `Débloqué au ${juryAccess.requiredStageTitle}.`}
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="p-4 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81] text-left cursor-pointer space-y-2 transition-colors shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] flex items-center justify-center">
                <Compass className="w-4.5 h-4.5" />
              </span>
              <span className="text-xs font-mono font-semibold text-[#475569] dark:text-[#94A3B8] tabular-nums">
                {life.initialDiagnosticDone
                  ? `${life.initialDiagnosticScore ?? 0}%`
                  : 'À faire'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Test de Positionnement Adaptatif
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Évalue votre profil sur 7 axes cognitifs et adapte votre parcours.
            </p>
          </button>
        </div>
      </section>

      {/* SECTION 2: RÉSULTATS, COHORTE & CERTIFICATIONS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Résultats récents disponibles
            </h2>
            <span className="text-xs text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {formatFrenchCount(recentQuizzes.length, 'dernier bilan', 'derniers bilans')}
            </span>
          </div>

          {recentQuizzes.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-3">
              Passez votre premier Bilan Hebdomadaire ou Test Initial pour consulter vos résultats détaillés ici.
            </p>
          ) : (
            <div className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
              {recentQuizzes.map((q) => (
                <div key={q.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {q.stageTitle}
                    </div>
                    <div className="text-[#475569] dark:text-[#94A3B8]">
                      {q.questionsCount} questions ·{' '}
                      {new Date(q.completedAt).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums shrink-0">
                    {q.scorePct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-3 shadow-xs">
          <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Tableau d’honneur & Certifications
          </h2>
          <div className="space-y-2">
            <button
              type="button"
              disabled={!honorsAccess.allowed}
              onClick={honorsAccess.allowed ? () => onOpenHonorsTab('leaderboard') : undefined}
              title={honorsAccess.allowed ? 'Classement Cohorte' : honorsAccess.reason}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between ${
                honorsAccess.allowed
                  ? 'bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#0F4C81] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {honorsAccess.allowed ? (
                  <Trophy className="w-4 h-4 text-[#B45309]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#475569]" />
                )}
                <span>
                  {honorsAccess.allowed
                    ? 'Classement Cohorte & Flux en direct'
                    : life.isMinorProtected
                    ? 'Classement protégé (13+ ans)'
                    : `Classement Cohorte · Palier ${honorsAccess.requiredStageOrder}`}
                </span>
              </span>
              {honorsAccess.allowed && <ArrowRight className="w-4 h-4 text-[#475569]" />}
            </button>

            <button
              type="button"
              disabled={!verifyCertAccess.allowed}
              onClick={verifyCertAccess.allowed ? () => onOpenHonorsTab('verify') : undefined}
              title={verifyCertAccess.allowed ? 'Vérifier une attestation QR' : verifyCertAccess.reason}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between ${
                verifyCertAccess.allowed
                  ? 'bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#0F4C81] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {verifyCertAccess.allowed ? (
                  <QrCode className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#475569]" />
                )}
                <span>
                  {verifyCertAccess.allowed
                    ? 'Vérifier une attestation officielle (QR)'
                    : `Vérification QR · Palier ${verifyCertAccess.requiredStageOrder}`}
                </span>
              </span>
              {verifyCertAccess.allowed && <ArrowRight className="w-4 h-4 text-[#475569]" />}
            </button>

            <button
              type="button"
              disabled={!portfolioAccess.allowed}
              onClick={portfolioAccess.allowed ? () => onOpenHonorsTab('portfolio') : undefined}
              title={portfolioAccess.allowed ? 'Mon Portfolio Recruteur Public' : portfolioAccess.reason}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between ${
                portfolioAccess.allowed
                  ? 'bg-[#EFF3F8] dark:bg-[#182235] hover:border-[#0F4C81] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#475569] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {portfolioAccess.allowed ? (
                  <ShieldCheck className="w-4 h-4 text-[#047857]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#475569]" />
                )}
                <span>
                  {life.isMinorProtected
                    ? 'Portfolio protégé (13+ ans)'
                    : portfolioAccess.allowed
                    ? 'Mon Portfolio Recruteur Public'
                    : `Portfolio Recruteur · Palier ${portfolioAccess.requiredStageOrder}`}
                </span>
              </span>
              {portfolioAccess.allowed && <CheckCircle2 className="w-4 h-4 text-[#047857]" />}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: AEHS BLITZ */}
      <section className="space-y-4">
        <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-bold uppercase text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Timer className="w-4 h-4" />
              <span>AEHS Blitz & Fiabilité des Jurys (Ch. 12)</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Entraînement chronométré de 5 minutes (100 % facultatif et sans pénalité). Double évaluation IA sur grille publique avec droit de contestation pour les jurys critiques.
            </p>
          </div>
          <button
            type="button"
            disabled={!blitzAccess.allowed}
            title={blitzAccess.allowed ? 'AEHS Blitz 5 min' : blitzAccess.reason}
            onClick={() => {
              if (!blitzAccess.allowed) return;
              setShowBlitz((v) => !v);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1.5 ${
              blitzAccess.allowed
                ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#64748B] cursor-not-allowed opacity-75'
            }`}
          >
            {!blitzAccess.allowed && <Lock className="w-3.5 h-3.5" />}
            <span>
              {!blitzAccess.allowed
                ? `Verrouillé · Palier ${blitzAccess.requiredStageOrder} requis`
                : showBlitz
                ? 'Masquer AEHS Blitz'
                : 'Lancer AEHS Blitz (5 min)'}
            </span>
          </button>
        </div>

        {blitzAccess.allowed && showBlitz && <ActiveExerciseWorkbench defaultMode="blitz" />}
      </section>

      {/* SECTION 4: ÉCONOMIE DE MÉRITE AEHS */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-bold uppercase text-[#B45309] dark:text-amber-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>Progression &amp; Mérite AEHS</span>
            </div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {life.xpPoints ?? 0} XP · {AEHS_ECONOMY_MODE === 'pre_monetization_frozen' ? '0 AC' : `${resolvePolicyCoinBalance(life.aehsCoins, { isFounderIllustrative: false })} AC`}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              {AEHS_ECONOMY_MODE === 'pre_monetization_frozen'
                ? 'Tous les cours, exercices, simulateurs et examens sont 100 % gratuits. Les AEHS Coins sont actuellement gelés à 0 AC (aucune valeur monétaire) : vos efforts vous font gagner des XP et débloquent vos paliers.'
                : 'Les AEHS Coins récompensent uniquement des jalons rares vérifiés côté serveur.'}
            </p>
          </div>
          {(entitlements.isSuperAdmin || entitlements.canAccessAdminDashboard) && (
            <span className="px-2.5 py-1 rounded-md bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              Interne · Plafond futur : {AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS} AC / mois
            </span>
          )}
        </div>

        {(entitlements.isSuperAdmin || entitlements.canAccessAdminDashboard) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Interne · Jalons pédagogiques éligibles (à l’activation)
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {AEHS_PEDAGOGICAL_REWARD_RULES.slice(0, 6).map((rule) => (
                  <div key={rule.id} className="flex items-start justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{rule.label}</div>
                      <div className="text-[#475569] dark:text-[#94A3B8]">{rule.proofRequired}</div>
                    </div>
                    <span className="font-mono font-bold text-[#B45309] dark:text-amber-400 shrink-0 tabular-nums">
                      +{rule.amountAc} AC
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Interne · Parrainage ({AEHS_REFERRAL_POLICY.levels} niveaux fixes, à l’activation)
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                <strong>0 AC à l’inscription.</strong> Primes fixes pédagogiques uniquement (gelées{' '}
                {AEHS_REFERRAL_POLICY.freezeDays} jours) :{' '}
                <strong>{AEHS_REFERRAL_POLICY.coinsPerQualifiedInvite} AC au niveau 1</strong> et{' '}
                <strong>{AEHS_REFERRAL_POLICY.level2CoinsPerQualifiedInvite} AC au niveau 2</strong>,
                après preuve réelle ({AEHS_REFERRAL_POLICY.requiredSessions} séances sur{' '}
                {AEHS_REFERRAL_POLICY.requiredDistinctDays} jours distincts, examen inédit ≥{' '}
                {AEHS_REFERRAL_POLICY.requiredUnseenExamScorePct} % et révision différée).
              </p>
              <div className="text-[11px] font-mono text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                Plafonds : {AEHS_REFERRAL_POLICY.maxQualifiedPerMonth}/mois ·{' '}
                {AEHS_REFERRAL_POLICY.maxCoinsPerMonth} AC/mois ·{' '}
                {AEHS_REFERRAL_POLICY.maxCoinsPerYear} AC/an
              </div>
            </div>
          </div>
        )}

        <ReferralPanel
          learnerName={life.learnerName || 'Apprenant'}
          isMinorProtected={Boolean(life.isMinorProtected)}
          onRequestIdToken={onRequestIdToken}
        />

        <EconomyMarketPanel
          entitlements={entitlements}
          isMinorProtected={Boolean(life.isMinorProtected)}
          onRequestIdToken={onRequestIdToken}
        />
      </section>

      {/* SECTION 5: AEHS OLYMPIADS & CHAMPIONSHIPS */}
      <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs text-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>Compétitions, Olympiades &amp; Championnats AEHS</span>
            </div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
              Éditions Journalières, J3, Hebdo, Mensuelles, Trimestrielles, Semestrielles, Annuelles &amp; Inédites IA
            </h2>
            <p className="text-[#475569] dark:text-[#94A3B8]">
              Admission stricte vérifiée côté serveur (palier, maîtrise réelle des 4 compétences et activité récente). Places dynamiques réservées prioritairement aux membres actifs. Un seul essai officiel par édition · Prix en XP (gel 0 AC).
            </p>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            Votre profil : Palier {currentStage.order} · Maîtrise {computeRealMasteryPct()}% · Activité {computeLearnerActiveDays7d()}/7 j
          </div>
        </div>

        {compNotice && (
          <div className="p-3 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/30 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {compNotice}
          </div>
        )}

        {/* Frequency Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'Toutes' },
              { id: 'journalier', label: 'Journalier' },
              { id: 'j3', label: 'J3 (3 jours)' },
              { id: 'hebdomadaire', label: 'Hebdo' },
              { id: 'mensuel', label: 'Mensuel' },
              { id: 'long', label: 'Trim. / Sem. / Ann.' },
              { id: 'exceptionnel', label: 'Inédits IA' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFreqFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                freqFilter === f.id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-transparent'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Standalone practice Questions pour un Champion card */}
        <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-700/50 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 max-w-2xl">
            <div className="text-xs font-bold uppercase text-[#B45309] dark:text-[#F59E0B] flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>Entraînement libre · Temps réfléchi (35s / 25s / 20s par indice)</span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Questions pour un Champion AEHS (9 Points Gagnants · 4 à la Suite · Face à Face)
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Entraînez-vous sur les 4 compétences (Langage, Logique, Économie/OHADA, Social/RDC). Pour entrer dans le classement officiel et gagner les prix XP, inscrivez-vous à une édition QPUC ci-dessous (essai unique).
            </p>
          </div>
          <button
            type="button"
            disabled={!qpucPracticeAccess.allowed}
            title={qpucPracticeAccess.allowed ? 'S’entraîner librement' : qpucPracticeAccess.reason}
            onClick={() => {
              if (!qpucPracticeAccess.allowed) return;
              setActiveQpucEdition(null);
              setQpucOpen(true);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              qpucPracticeAccess.allowed
                ? 'bg-[#B45309] hover:bg-[#92400E] text-white cursor-pointer'
                : 'bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#64748B] cursor-not-allowed opacity-75'
            }`}
          >
            {!qpucPracticeAccess.allowed && <Lock className="w-3.5 h-3.5" />}
            <span>
              {qpucPracticeAccess.allowed
                ? 'S’entraîner librement'
                : `Verrouillé · Palier ${qpucPracticeAccess.requiredStageOrder} requis`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {compEditions
            .filter((ed) => {
              if (freqFilter === 'all') return true;
              if (freqFilter === 'long') {
                return ed.frequency === 'trimestriel' || ed.frequency === 'semestriel' || ed.frequency === 'annuel';
              }
              return ed.frequency === freqFilter;
            })
            .map((ed) => {
              const reg = myCompRegs.find((r) => r.editionId === ed.id);
              const freqLabel =
                ed.frequencyLabel ||
                COMPETITION_FREQUENCY_LABELS[ed.frequency as CompetitionFrequency] ||
                ed.frequency ||
                'Édition';
              const regCount = Number(ed.registeredCount || 0);
              const maxCap = Math.max(1, Number(ed.maxCapacity || 1));
              const fillPct = Math.min(100, Math.round((regCount / maxCap) * 100));
              const appealLabel =
                reg?.appealStatus === 'pending_review'
                  ? 'En examen'
                  : reg?.appealStatus === 'resolved'
                  ? 'Résolu'
                  : 'Aucun';
              const hasAttempted = Boolean(reg?.attemptCompletedAtIso);
              const topRows: Array<Record<string, any>> =
                leaderboardsMap[ed.id] || ed.topLeaderboard || [];
              const startsAtDate = ed.startsAtIso ? new Date(ed.startsAtIso) : null;
              const isFutureStart =
                startsAtDate && Number.isFinite(startsAtDate.getTime()) && startsAtDate.getTime() > Date.now();

              return (
                <div
                  key={ed.id}
                  className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                        {ed.title}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-bold text-[10px] whitespace-nowrap shrink-0">
                        {ed.category} · {freqLabel}
                      </span>
                    </div>

                    {ed.isNovelAi && (
                      <div className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
                        Concours inédit IA {ed.lifecycleStatus === 'kept_permanent' ? '· Conservé définitivement' : ''}
                        {startsAtDate && Number.isFinite(startsAtDate.getTime())
                          ? ` · ${isFutureStart ? 'Début prévu' : 'Ouvert depuis'} le ${startsAtDate.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
                          : ''}
                      </div>
                    )}

                    <div className="text-[#475569] dark:text-[#94A3B8]">
                      Compétences : {ed.specialty} · <strong>Palier ≥ {ed.minStageOrder}</strong> · <strong>Maîtrise ≥ {ed.minMasteryPct}%</strong>
                      {ed.requireActiveDays7d ? ` · Activité ≥ ${ed.requireActiveDays7d}j/7` : ''}
                    </div>

                    <div className="text-[11px] text-[#0F172A] dark:text-[#F1F5F9] space-y-1">
                      <div>{ed.rulesSummary}</div>
                      <div className="font-semibold text-[#B45309] dark:text-[#F59E0B]">
                        Prix à gagner : {ed.xpTotalPool || 0} XP répartis sur les {ed.winnersCount || 0} premiers (0 AC gelés) · Temps : {ed.questionDurationSec || 40}s/question
                      </div>
                    </div>

                    {/* Dynamic capacity bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          Places dynamiques : {regCount} / {maxCap}
                        </span>
                        <span className={regCount >= maxCap ? 'font-bold text-rose-600 dark:text-rose-400' : 'text-[#475569] dark:text-[#94A3B8]'}>
                          {regCount >= maxCap ? 'Places non accessibles' : `${Math.max(0, maxCap - regCount)} restantes`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white dark:bg-[#0E1624] overflow-hidden border border-[#D9E1EC] dark:border-[#243146]">
                        <div
                          className={`h-full transition-all ${regCount >= maxCap ? 'bg-rose-500' : 'bg-[#0F4C81] dark:bg-[#38BDF8]'}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    {!reg ? (() => {
                      const requiredOrder = Math.max(1, Number(ed.minStageOrder || 1));
                      const edStageAccess = checkStageThresholdAccess(
                        requiredOrder,
                        ed.title || 'Compétition AEHS',
                        life,
                        currentStage,
                        founderUnlimited
                      );
                      return (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!edStageAccess.allowed}
                          title={edStageAccess.allowed ? 'Vérifier éligibilité & S’inscrire' : edStageAccess.reason}
                          onClick={async () => {
                            if (!edStageAccess.allowed) return;
                            const token = onRequestIdToken ? await onRequestIdToken() : null;
                            if (!token) {
                              setCompNotice('Connectez-vous à votre compte AEHS (E-mail / Identifiant ou Google) pour vous inscrire à un concours.');
                              return;
                            }
                            const domainScores = computeRealDomainScores();
                            const resp = await fetch('/api/competitions/register', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                              body: JSON.stringify({
                                editionId: ed.id,
                                learnerName: life.learnerName,
                                stageOrder: currentStage.order,
                                masteryPct: computeRealMasteryPct(),
                                activeDays7d: computeLearnerActiveDays7d(),
                                domainScores,
                                isMinor: Boolean(life.isMinorProtected),
                                parentalConsentConfirmed: !life.isMinorProtected || true,
                              }),
                            });
                            const d = await resp.json();
                            setCompNotice(
                              d.success
                                ? `Inscription confirmée à « ${ed.title} » (${d.registration?.id}).`
                                : `Inscription refusée (critères serveur) : ${d.error}`
                            );
                            await loadCompetitions();
                          }}
                          className={`px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 ${
                            edStageAccess.allowed
                              ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                              : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#64748B] cursor-not-allowed opacity-75'
                          }`}
                        >
                          {!edStageAccess.allowed && <Lock className="w-3.5 h-3.5" />}
                          <span>
                            {edStageAccess.allowed
                              ? 'Vérifier éligibilité & S’inscrire'
                              : `Palier ${requiredOrder} requis`}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const nextId = openLeaderboardId === ed.id ? null : ed.id;
                            setOpenLeaderboardId(nextId);
                            if (nextId) await loadLeaderboard(ed.id);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-bold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                        >
                          Classement ({ed.completedAttemptsCount || 0})
                        </button>
                      </div>
                      );
                    })() : (
                      <div className="space-y-2 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#047857] dark:text-emerald-300">
                            Inscrit ({reg.id}) · Recours : {appealLabel}
                          </span>
                          {hasAttempted && (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                              Score : {reg.scorePct}% · Rang #{reg.rankingPosition || '-'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!hasAttempted ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (ed.isQpuc) {
                                  setActiveQpucEdition({
                                    id: ed.id,
                                    title: ed.title,
                                    questionDurationSec: ed.questionDurationSec,
                                    clueDurationSec: ed.clueDurationSec,
                                  });
                                  setQpucOpen(true);
                                } else {
                                  setActiveArenaEdition({
                                    id: ed.id,
                                    title: ed.title,
                                    frequencyLabel: freqLabel,
                                  });
                                }
                              }}
                              className="px-3.5 py-1.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white font-bold cursor-pointer"
                            >
                              {ed.isQpuc ? 'Lancer QPUC (essai unique)' : 'Passer l’épreuve (1 essai unique)'}
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                              Essai unique terminé · +{reg.xpAwarded || 0} XP attribués
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={async () => {
                              const nextId = openLeaderboardId === ed.id ? null : ed.id;
                              setOpenLeaderboardId(nextId);
                              if (nextId) await loadLeaderboard(ed.id);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-bold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                          >
                            Classement en direct
                          </button>
                        </div>

                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            placeholder="Déposer un recours formel (motif ≥ 10 car.)"
                            value={appealDrafts[reg.id] || ''}
                            onChange={(e) => setAppealDrafts((p) => ({ ...p, [reg.id]: e.target.value }))}
                            className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const token = onRequestIdToken ? await onRequestIdToken() : null;
                              if (!token) return;
                              const r = await fetch('/api/competitions/appeal', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                body: JSON.stringify({
                                  registrationId: reg.id,
                                  appealText: appealDrafts[reg.id] || '',
                                }),
                              });
                              const d = await r.json();
                              setCompNotice(d.success ? `Recours ${reg.id} enregistré.` : d.error);
                              await loadCompetitions();
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0F172A] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold cursor-pointer"
                          >
                            Contester
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Expandable Live Leaderboard */}
                    {openLeaderboardId === ed.id && (
                      <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5">
                        <div className="font-bold text-[11px] uppercase text-[#0F4C81] dark:text-[#38BDF8]">
                          Classement en direct · Top {ed.winnersCount || 0} primés en XP
                        </div>
                        {topRows.length === 0 ? (
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            Aucun participant n’a encore soumis son essai unique.
                          </div>
                        ) : (
                          topRows.slice(0, 10).map((row) => (
                            <div
                              key={`${row.rank}-${row.uid || row.learnerName}`}
                              className="flex items-center justify-between text-[11px] tabular-nums"
                            >
                              <span className="font-semibold truncate">
                                #{row.rank} · {row.learnerName}
                              </span>
                              <span className="flex items-center gap-2 shrink-0">
                                <span className="font-bold">{row.scorePct}%</span>
                                <span className="text-[#475569] dark:text-[#94A3B8]">{row.attemptDurationSec}s</span>
                                {row.winsPrize && row.prizeXp > 0 && (
                                  <span className="text-[#B45309] dark:text-[#F59E0B] font-bold">+{row.prizeXp} XP</span>
                                )}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </section>

      {activeMockExam &&
        checkStageThresholdAccess(
          activeMockExam.minStageOrder,
          activeMockExam.code,
          life,
          currentStage,
          false
        ).allowed && (
        <RdcMockExamModal
          exam={activeMockExam}
          learnerName={life.learnerName || 'Candidat'}
          onCompleted={(evaluation) => {
            if (evaluation.passed && onApplyCompetitionImpact) {
              const pct = evaluation.percentage ?? 0;
              const xpReward = pct >= 80 ? 60 : 35;
              onApplyCompetitionImpact({
                xp: xpReward,
                skillDeltas: { logique: 2, langage: 1 },
                reason: `Examen blanc ${activeMockExam.code} validé (${pct}%)`,
              });
            }
          }}
          onPenalty={(code, detail) => onXpPenalty?.(code, detail)}
          onClose={() => setActiveMockExam(null)}
        />
      )}

      <QuestionsPourUnChampionModal
        isOpen={qpucOpen}
        learnerName={life.learnerName || 'Champion'}
        officialEditionId={activeQpucEdition?.id}
        officialEditionTitle={activeQpucEdition?.title}
        questionDurationSec={activeQpucEdition?.questionDurationSec}
        clueDurationSec={activeQpucEdition?.clueDurationSec}
        onRequestIdToken={onRequestIdToken}
        onApplySkillImpact={onApplyCompetitionImpact}
        onPenalty={(code, detail) => onXpPenalty?.(code, detail)}
        onOfficialCompleted={() => {
          void loadCompetitions();
        }}
        onClose={() => {
          setQpucOpen(false);
          setActiveQpucEdition(null);
        }}
        isMinorProtected={Boolean(life.isMinorProtected)}
        userId={userId}
        emailVerified={emailVerified}
        onOpenLeaderboard={
          onOpenArcadeLeaderboard ? () => onOpenArcadeLeaderboard('qpuc') : undefined
        }
      />

      {activeArenaEdition && (
        <CompetitionArenaModal
          isOpen={true}
          editionId={activeArenaEdition.id}
          editionTitle={activeArenaEdition.title}
          frequencyLabel={activeArenaEdition.frequencyLabel}
          learnerName={life.learnerName || 'Candidat'}
          onRequestIdToken={onRequestIdToken}
          onApplySkillImpact={onApplyCompetitionImpact}
          onPenalty={(code, detail) => onXpPenalty?.(code, detail)}
          onCompleted={() => {
            void loadCompetitions();
          }}
          onClose={() => setActiveArenaEdition(null)}
        />
      )}
    </div>
  );
};
