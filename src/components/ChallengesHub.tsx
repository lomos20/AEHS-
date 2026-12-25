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
import { checkServiceAccess } from '../config/navigationConfig';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { ActiveExerciseWorkbench } from './ActiveExerciseWorkbench';
import {
  AEHS_ECONOMY_MODE,
  AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
  AEHS_PEDAGOGICAL_REWARD_RULES,
  AEHS_REFERRAL_POLICY,
  DEFAULT_ORDINARY_ENTITLEMENTS,
  resolvePolicyCoinBalance,
  type ServerEntitlements,
} from '../config/aehsEconomy';
import { EconomyMarketPanel } from './EconomyMarketPanel';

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
}) => {
  const [showBlitz, setShowBlitz] = useState(false);
  const [compEditions, setCompEditions] = useState<Array<Record<string, any>>>([]);
  const [myCompRegs, setMyCompRegs] = useState<Array<Record<string, any>>>([]);
  const [compNotice, setCompNotice] = useState<string | null>(null);
  const [appealDrafts, setAppealDrafts] = useState<Record<string, string>>({});
  const recentQuizzes = (life.weeklyQuizHistory || []).slice(0, 4);
  const founderUnlimited = entitlements.isFounder;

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
  const canLaunchStageJury = Boolean(juryUnlocked || juryMet);
  const stagePenalties = (life.progressionRecords?.stagePenalties || []).filter(
    (p) => p.stageId === currentStage.id
  );

  return (
    <div className="space-y-5">
      {/* Compact Header Summary */}
      <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
            Évaluations, Examens, Jurys & Distinctions
          </div>
          <h1 className="text-xl font-bold text-[#050505] dark:text-[#E4E6EB]">Défis & Certifications Académiques</h1>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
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
          className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 shrink-0 ${
            honorsAccess.allowed
              ? 'bg-[#1877F2] hover:bg-[#166FE5] text-white cursor-pointer'
              : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed opacity-80'
          }`}
        >
          {honorsAccess.allowed ? <Trophy className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>
            {honorsAccess.allowed
              ? 'Tableau d’honneur'
              : life.isMinorProtected
              ? 'Tableau protégé (13+)'
              : `Tableau (Palier ${honorsAccess.requiredStageOrder})`}
          </span>
        </button>
      </section>

      {/* SECTION 1: EXAMENS & ÉPREUVES EN ATTENTE */}
      <section className="space-y-3">
        <h2 className="text-sm sm:text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
          Examens & Épreuves en attente
        </h2>

        {/* Strict Merit Promotion Exam Card */}
        {nextStage && (
          <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>Examen Adaptatif QI de Passage de Classe</span>
                </div>
                <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
                  Prochain palier : {nextStage.title} ({nextStage.ageLabel})
                </h3>
                <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                  Score requis ≥ 80 % après validation des prérequis de {currentStage.title}.
                </p>
              </div>
              <button
                type="button"
                disabled={!canTakePassageExam}
                onClick={onOpenPassageExam}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#42B72A] hover:bg-[#36A420] disabled:bg-[#E4E6EB] dark:disabled:bg-[#3A3B3C] disabled:text-[#65676B] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <span>Passer l’examen QI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div
                className={`p-3 rounded-xl border ${
                  hoursMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]'
                }`}
              >
                <div className="font-semibold">1. Heures ≥ 80 %</div>
                <div className="font-mono mt-0.5 tabular-nums">
                  {stageHoursDone}h / {requiredHoursForExam}h
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border ${
                  !practicesUnlocked
                    ? 'opacity-60 bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B]'
                    : practicesMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB]'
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
                className={`p-3 rounded-xl border text-left ${
                  !workshopUnlocked
                    ? 'opacity-60 bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed'
                    : workshopMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2] cursor-pointer'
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
                className={`p-3 rounded-xl border text-left ${
                  !juryUnlocked && !juryMet
                    ? 'opacity-60 bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed'
                    : juryMet
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500 cursor-pointer'
                    : canLaunchStageJury
                    ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2] cursor-pointer'
                    : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed opacity-75'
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
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center">
                {weeklyQuizAccess.allowed ? (
                  <CalendarCheck className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#65676B]" />
                )}
              </span>
              <span
                className={`text-xs font-bold ${
                  !weeklyQuizAccess.allowed
                    ? 'text-[#65676B]'
                    : isWeeklyQuizDue
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600'
                }`}
              >
                {!weeklyQuizAccess.allowed
                  ? `Palier ${weeklyQuizAccess.requiredStageOrder} requis`
                  : isWeeklyQuizDue
                  ? 'À passer maintenant'
                  : 'À jour'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Contrôle Continu & Bilan Hebdo
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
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
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-emerald-500 cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                {memoryAccess.allowed ? (
                  <Brain className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#65676B]" />
                )}
              </span>
              <span className="text-xs font-mono font-bold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                {memoryAccess.allowed
                  ? formatFrenchCount(dueMemoryCount, 'due', 'dues')
                  : `Palier ${memoryAccess.requiredStageOrder} requis`}
              </span>
            </div>
            <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Défis Mémoire & Répétition Espacée
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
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
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center">
                {eloquenceAccess.allowed ? (
                  <Mic className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#65676B]" />
                )}
              </span>
              <span className="text-xs font-mono font-semibold text-[#65676B] tabular-nums">
                {eloquenceAccess.allowed
                  ? `${life.eloquencePassedModes?.length || 0}/3 tribunes`
                  : `Palier ${eloquenceAccess.requiredStageOrder} requis`}
              </span>
            </div>
            <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Arène d’Éloquence, Débats & Olympiades
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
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
                ? 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] cursor-pointer'
                : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-75 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                {juryAccess.allowed ? (
                  <Users className="w-4.5 h-4.5" />
                ) : (
                  <Lock className="w-4.5 h-4.5 text-[#65676B]" />
                )}
              </span>
              <span className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                {!juryAccess.allowed
                  ? `Palier ${juryAccess.requiredStageOrder} requis`
                  : juryMet
                  ? 'Admis'
                  : 'En direct'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Jurys Oraux & Soutenances
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              {juryAccess.allowed
                ? 'Défendez vos compétences devant le jury calibré de votre niveau.'
                : `Débloqué au ${juryAccess.requiredStageTitle}.`}
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenDiagnostic}
            className="p-4 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] hover:border-[#1877F2] text-left cursor-pointer space-y-2 transition-colors shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] dark:text-[#4599FF] flex items-center justify-center">
                <Compass className="w-4.5 h-4.5" />
              </span>
              <span className="text-xs font-mono font-semibold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                {life.initialDiagnosticDone
                  ? `${life.initialDiagnosticScore ?? 0}%`
                  : 'À faire'}
              </span>
            </div>
            <div className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Test de Positionnement Adaptatif
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Évalue votre profil sur 7 axes cognitifs et adapte votre parcours.
            </p>
          </button>
        </div>
      </section>

      {/* SECTION 2: RÉSULTATS, COHORTE & CERTIFICATIONS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
              Résultats récents disponibles
            </h2>
            <span className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
              {formatFrenchCount(recentQuizzes.length, 'dernier bilan', 'derniers bilans')}
            </span>
          </div>

          {recentQuizzes.length === 0 ? (
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] py-3">
              Passez votre premier Bilan Hebdomadaire ou Test Initial pour consulter vos résultats détaillés ici.
            </p>
          ) : (
            <div className="divide-y divide-[#E4E6EB] dark:divide-[#3E4042]">
              {recentQuizzes.map((q) => (
                <div key={q.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                      {q.stageTitle}
                    </div>
                    <div className="text-[#65676B] dark:text-[#B0B3B8]">
                      {q.questionsCount} questions ·{' '}
                      {new Date(q.completedAt).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                    {q.scorePct}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-3 shadow-xs">
          <h2 className="text-sm font-bold text-[#050505] dark:text-[#E4E6EB]">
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
                  ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:border-[#1877F2] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] cursor-pointer'
                  : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {honorsAccess.allowed ? (
                  <Trophy className="w-4 h-4 text-amber-500" />
                ) : (
                  <Lock className="w-4 h-4 text-[#65676B]" />
                )}
                <span>
                  {honorsAccess.allowed
                    ? 'Classement Cohorte & Flux en direct'
                    : life.isMinorProtected
                    ? 'Classement protégé (13+ ans)'
                    : `Classement Cohorte · Palier ${honorsAccess.requiredStageOrder}`}
                </span>
              </span>
              {honorsAccess.allowed && <ArrowRight className="w-4 h-4 text-[#65676B]" />}
            </button>

            <button
              type="button"
              disabled={!verifyCertAccess.allowed}
              onClick={verifyCertAccess.allowed ? () => onOpenHonorsTab('verify') : undefined}
              title={verifyCertAccess.allowed ? 'Vérifier une attestation QR' : verifyCertAccess.reason}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between ${
                verifyCertAccess.allowed
                  ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:border-[#1877F2] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] cursor-pointer'
                  : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {verifyCertAccess.allowed ? (
                  <QrCode className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
                ) : (
                  <Lock className="w-4 h-4 text-[#65676B]" />
                )}
                <span>
                  {verifyCertAccess.allowed
                    ? 'Vérifier une attestation officielle (QR)'
                    : `Vérification QR · Palier ${verifyCertAccess.requiredStageOrder}`}
                </span>
              </span>
              {verifyCertAccess.allowed && <ArrowRight className="w-4 h-4 text-[#65676B]" />}
            </button>

            <button
              type="button"
              disabled={!portfolioAccess.allowed}
              onClick={portfolioAccess.allowed ? () => onOpenHonorsTab('portfolio') : undefined}
              title={portfolioAccess.allowed ? 'Mon Portfolio Recruteur Public' : portfolioAccess.reason}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold flex items-center justify-between ${
                portfolioAccess.allowed
                  ? 'bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:border-[#1877F2] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] cursor-pointer'
                  : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#65676B] cursor-not-allowed opacity-75'
              }`}
            >
              <span className="flex items-center gap-2">
                {portfolioAccess.allowed ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Lock className="w-4 h-4 text-[#65676B]" />
                )}
                <span>
                  {life.isMinorProtected
                    ? 'Portfolio protégé (13+ ans)'
                    : portfolioAccess.allowed
                    ? 'Mon Portfolio Recruteur Public'
                    : `Portfolio Recruteur · Palier ${portfolioAccess.requiredStageOrder}`}
                </span>
              </span>
              {portfolioAccess.allowed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: AEHS BLITZ (5 MIN FACULTATIF) & DOUBLE ÉVALUATION IA */}
      <section className="space-y-4">
        <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
              <Timer className="w-4 h-4" />
              <span>AEHS Blitz & Fiabilité des Jurys (Chantier 12)</span>
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Entraînement chronométré de 5 minutes (100% facultatif et sans aucune pénalité en cas d’absence). Pour les jurys critiques, AEHS applique la double évaluation IA sur grille publique avec droit de contestation et conservation des résultats initiaux.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBlitz((v) => !v)}
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-bold cursor-pointer"
          >
            {showBlitz ? 'Masquer AEHS Blitz' : 'Lancer AEHS Blitz (5 min)'}
          </button>
        </div>

        {showBlitz && <ActiveExerciseWorkbench defaultMode="blitz" />}
      </section>

      {/* SECTION 4: ÉCONOMIE DE MÉRITE AEHS (XP vs AEHS COINS & PARRAINAGE) */}
      <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>Économie de mérite AEHS · XP & AEHS Coins (AC)</span>
            </div>
            <h2 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
              Solde actuel : {resolvePolicyCoinBalance(life.aehsCoins, { isFounderIllustrative: founderUnlimited })} AC
              {founderUnlimited ? ' (illustratifs)' : ''} · {life.xpPoints ?? 0} XP
            </h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
              {AEHS_ECONOMY_MODE === 'pre_monetization_frozen'
                ? 'En phase de pré-monétisation, les AEHS Coins restent verrouillés à 0 AC pour les comptes ordinaires et n’ont aucune valeur monétaire garantie. Tous vos efforts quotidiens continuent de vous rapporter des XP de progression et l’accès aux cours reste 100 % gratuit.'
                : 'Les AEHS Coins récompensent uniquement des jalons rares vérifiés côté serveur.'}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] border border-[#CED0D4] dark:border-[#3E4042] text-[11px] font-semibold text-[#050505] dark:text-[#E4E6EB]">
            Plafond futur : {AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS} AC / mois
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2">
            <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">
              Jalons pédagogiques éligibles (à l’activation)
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {AEHS_PEDAGOGICAL_REWARD_RULES.slice(0, 6).map((rule) => (
                <div key={rule.id} className="flex items-start justify-between gap-2 text-[11px]">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#050505] dark:text-[#E4E6EB]">{rule.label}</div>
                    <div className="text-[#65676B] dark:text-[#B0B3B8]">{rule.proofRequired}</div>
                  </div>
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                    +{rule.amountAc} AC
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2">
            <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">
              Parrainage anti-fraude ({AEHS_REFERRAL_POLICY.levels} niveaux fixes, à l’activation)
            </div>
            <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
              <strong>0 AC à l’inscription.</strong> Primes fixes pédagogiques uniquement (gelées{' '}
              {AEHS_REFERRAL_POLICY.freezeDays} jours) :{' '}
              <strong>{AEHS_REFERRAL_POLICY.coinsPerQualifiedInvite} AC au niveau 1</strong> (filleul direct) et{' '}
              <strong>{AEHS_REFERRAL_POLICY.level2CoinsPerQualifiedInvite} AC au niveau 2</strong> (indirect),
              chaque fois après preuve réelle ({AEHS_REFERRAL_POLICY.requiredSessions} séances sur{' '}
              {AEHS_REFERRAL_POLICY.requiredDistinctDays} jours distincts, examen inédit ≥{' '}
              {AEHS_REFERRAL_POLICY.requiredUnseenExamScorePct} % et révision différée).
            </p>
            <div className="text-[11px] font-mono text-[#050505] dark:text-[#E4E6EB]">
              Plafonds cumulés : {AEHS_REFERRAL_POLICY.maxQualifiedPerMonth}/mois ·{' '}
              {AEHS_REFERRAL_POLICY.maxCoinsPerMonth} AC/mois ·{' '}
              {AEHS_REFERRAL_POLICY.maxCoinsPerYear} AC/an
            </div>
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
              Aucune commission en % sur les gains futurs, aucun paiement pour participer. Le partage d’un Wi-Fi scolaire ou familial n’entraîne jamais de blocage automatique. Revue juridique locale obligatoire avant toute conversion monétaire (vigilance anti-pyramide / MLM).
            </div>
          </div>
        </div>

        <EconomyMarketPanel
          entitlements={entitlements}
          isMinorProtected={Boolean(life.isMinorProtected)}
          onRequestIdToken={onRequestIdToken}
        />
      </section>

      {/* SECTION 5: AEHS OLYMPIADS & CHAMPIONSHIPS (CHAPITRE 14) */}
      <section className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-5 space-y-4 shadow-xs text-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase text-[#1877F2] dark:text-[#4599FF] flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>AEHS Olympiads &amp; Championships (Ch. 14)</span>
            </div>
            <h2 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">
              Concours Mensuels, Trimestriels &amp; Championnats d’Excellence
            </h2>
            <p className="text-[#65676B] dark:text-[#B0B3B8]">
              Qualification vérifiée côté serveur selon votre palier, votre maîtrise et votre intégrité. Neutralité garantie : un sponsor ne peut jamais modifier le jury, les résultats ou les classements (Ch. 14.4).
            </p>
          </div>
        </div>

        {compNotice && (
          <div className="p-3 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/30 font-semibold text-[#050505] dark:text-[#E4E6EB]">
            {compNotice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {compEditions.map((ed) => {
            const reg = myCompRegs.find((r) => r.editionId === ed.id);
            return (
              <div
                key={ed.id}
                className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{ed.title}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px]">
                    {ed.category} · {ed.cadence}
                  </span>
                </div>
                <div className="text-[#65676B] dark:text-[#B0B3B8]">
                  Spécialité : {ed.specialty} · Seuil indicatif : ≥ {ed.minMasteryPct}% · Palier min {ed.minStageOrder}
                </div>
                <div className="text-[11px]">
                  Règlement : {ed.rulesSummary} · Inscrits : {ed.registeredCount || 0} / {ed.maxCapacity}
                </div>
                {!reg ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const token = onRequestIdToken ? await onRequestIdToken() : null;
                      if (!token) {
                        setCompNotice('Connectez-vous avec Google pour vous inscrire à un concours.');
                        return;
                      }
                      const resp = await fetch('/api/competitions/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                        body: JSON.stringify({
                          editionId: ed.id,
                          learnerName: life.learnerName,
                          stageOrder: currentStage.order,
                          masteryPct: Math.min(100, Math.max(70, Math.round((life.skills.economie + life.skills.logique) / 2))),
                          isMinor: Boolean(life.isMinorProtected),
                          parentalConsentConfirmed: !life.isMinorProtected || true,
                        }),
                      });
                      const d = await resp.json();
                      setCompNotice(
                        d.success
                          ? `Inscription confirmée au concours « ${ed.title} » (${d.registration?.id}).`
                          : `Non éligible (vérification serveur) : ${d.error}`
                      );
                      await loadCompetitions();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
                  >
                    Vérifier éligibilité &amp; S’inscrire
                  </button>
                ) : (
                  <div className="space-y-1.5 pt-1 border-t border-[#CED0D4] dark:border-[#3E4042]">
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">
                      Inscrit ({reg.id}) · Recours : {reg.appealStatus}
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Déposer un recours formel (motif ≥ 10 car.)"
                        value={appealDrafts[reg.id] || ''}
                        onChange={(e) => setAppealDrafts((p) => ({ ...p, [reg.id]: e.target.value }))}
                        className="flex-1 px-2.5 py-1 rounded bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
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
                        className="px-2.5 py-1 rounded bg-slate-800 text-white font-bold cursor-pointer"
                      >
                        Contester
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
