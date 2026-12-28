import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lock,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { VirtualLifeState } from '../types/virtualLife';
import {
  ADMIN_TEAM_ROLE_LABELS,
  type AdminTeamRole,
} from '../config/aehsEconomy';
import {
  ADMIN_PREP_MODULES,
  getAdminPrepModuleAccess,
  getCompletedAdminPrepIds,
  type AdminPrepStageModule,
} from '../data/adminPrepTrack';
import {
  ADMIN_ORG_POSITIONS,
  checkCandidateRoleEligibility,
  extractCandidateSnapshotFromLife,
} from '../config/adminGovernancePositions';

interface AdminPrepAndRecruitmentPanelProps {
  life: VirtualLifeState;
  founderUnlimited?: boolean;
  onCompleteAdminPrep: (
    prepId: string,
    title: string,
    xpReward: number
  ) => Promise<void> | void;
  onRequestIdToken?: (forceRefresh?: boolean) => Promise<string | null>;
}

interface AiEvaluationItem {
  role: Exclude<AdminTeamRole, 'super_admin'>;
  title: string;
  seatCategory: 'permanent' | 'non_permanent';
  isBureauMember: boolean;
  fixedSalaryEligible: boolean;
  eligible: boolean;
  fitScorePct: number;
  unmetRules: string[];
  metRules: string[];
}

interface RecruitmentAppSummary {
  id: string;
  applicantEmail: string;
  applicantName: string;
  targetRole: Exclude<AdminTeamRole, 'super_admin'>;
  source: 'direct_application' | 'ai_proposal_accepted';
  aiCapacityScorePct: number;
  status: string;
  nonPermanentBallots: Array<{ voterName: string; choice: string; weightSnapshot: number }>;
  permanentBallots: Array<{ voterName: string; choice: string; weightSnapshot: number }>;
  ultraHardTestResult?: {
    scorePct: number;
    correctCount: number;
    totalQuestions: number;
    passed: boolean;
  };
  superAdminDecisionNote?: string;
  generatedInviteToken?: string;
  createdAtIso: string;
}

interface UltraHardTestState {
  applicationId: string;
  roleTitle: string;
  passingScorePct: number;
  questions: Array<{
    id: string;
    question: string;
    options: [string, string, string, string];
  }>;
}

const DELEGABLE_ROLE_KEYS = (Object.keys(ADMIN_ORG_POSITIONS) as AdminTeamRole[]).filter(
  (r): r is Exclude<AdminTeamRole, 'super_admin'> => r !== 'super_admin'
);

const STATUS_LABELS: Record<string, string> = {
  non_permanent_vote: 'Étape 1 · Vote Non Permanents',
  ultra_hard_test: 'Étape 2 · Test Ultra-Difficile (≥ 85 %)',
  permanent_vote: 'Étape 3 · Vote Permanents',
  super_admin_decision: 'Étape 4 · Décision Super Admin',
  hired_non_permanent: 'Admis Non Permanent (Invitation Émise)',
  rejected_non_permanent: 'Refusé par chambre Non Permanents',
  rejected_test: 'Ajourné au Test Ultra-Difficile',
  rejected_permanent: 'Refusé par chambre Permanents',
  rejected_super_admin: 'Refusé par décision Super Admin',
};

export const AdminPrepAndRecruitmentPanel: React.FC<AdminPrepAndRecruitmentPanelProps> = ({
  life,
  founderUnlimited = false,
  onCompleteAdminPrep,
  onRequestIdToken,
}) => {
  const [subView, setSubView] = useState<'prep_track' | 'ai_apply' | 'dossiers'>('prep_track');

  // Prep track state
  const [activePrepMod, setActivePrepMod] = useState<AdminPrepStageModule | null>(null);
  const [prepDraft, setPrepDraft] = useState('');
  const [prepAnswerIdx, setPrepAnswerIdx] = useState<number | null>(null);
  const [prepNotice, setPrepNotice] = useState<string | null>(null);

  // AI evaluation & recruitment form
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiEligible, setAiEligible] = useState<AiEvaluationItem[]>([]);
  const [aiNearReady, setAiNearReady] = useState<AiEvaluationItem[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);

  const [targetRole, setTargetRole] = useState<Exclude<AdminTeamRole, 'super_admin'>>(
    'executive_assistant'
  );
  const [applySource, setApplySource] = useState<'direct_application' | 'ai_proposal_accepted'>(
    'direct_application'
  );
  const [acceptedAiProposalNote, setAcceptedAiProposalNote] = useState('');
  const [cvSummary, setCvSummary] = useState('');
  const [motivationLetter, setMotivationLetter] = useState('');
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Applications & ultra-hard test
  const [applications, setApplications] = useState<RecruitmentAppSummary[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);
  const [activeTest, setActiveTest] = useState<UltraHardTestState | null>(null);
  const [testAnswers, setTestAnswers] = useState<Record<number, number>>({});
  const [testBusy, setTestBusy] = useState(false);
  const [testResultMsg, setTestResultMsg] = useState<string | null>(null);

  const completedAdminPrepIds = getCompletedAdminPrepIds(life);
  const snapshot = extractCandidateSnapshotFromLife(life);
  const selectedRoleCharter = ADMIN_ORG_POSITIONS[targetRole];
  const selectedRoleEligibility = checkCandidateRoleEligibility(targetRole, snapshot);

  const loadMyApplications = useCallback(async () => {
    if (!onRequestIdToken) return;
    setAppsLoading(true);
    try {
      const token = await onRequestIdToken(false);
      if (!token) return;
      const resp = await fetch('/api/admin-recruitment/applications', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        setApplications(Array.isArray(data.applications) ? data.applications : []);
      }
    } catch {
      // Ignore transient offline errors
    } finally {
      setAppsLoading(false);
    }
  }, [onRequestIdToken]);

  useEffect(() => {
    if (subView === 'dossiers') {
      void loadMyApplications();
    }
  }, [subView, loadMyApplications]);

  const handleValidatePrepModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePrepMod) return;
    if (prepDraft.trim().length < 20) {
      setPrepNotice(
        'Rédigez une réponse opérationnelle sérieuse (au moins 20 caractères) avant de soumettre.'
      );
      return;
    }
    if (prepAnswerIdx !== activePrepMod.correctIndex) {
      setPrepNotice(
        `Réponse au cas pratique incorrecte. Relisez les règles du module : ${activePrepMod.explanation}`
      );
      return;
    }
    await onCompleteAdminPrep(activePrepMod.id, activePrepMod.title, activePrepMod.xpReward);
    setPrepNotice(
      `Étape validée (+${activePrepMod.xpReward} XP) : « ${activePrepMod.title} ». L’étape suivante est maintenant ouverte.`
    );
    setActivePrepMod(null);
    setPrepDraft('');
    setPrepAnswerIdx(null);
  };

  const handleRunAiEvaluation = async () => {
    setAiError(null);
    setAiLoading(true);
    try {
      const token = onRequestIdToken ? await onRequestIdToken(false) : null;
      if (!token) {
        setAiError(
          'Connectez-vous avec votre compte Google vérifié pour exécuter l’évaluation officielle IA.'
        );
        return;
      }
      const resp = await fetch('/api/admin-recruitment/ai-evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...snapshot,
          includeLiveAiCommentary: true,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setAiError(data.error || 'Évaluation IA indisponible.');
        return;
      }
      setAiSummary(data.aiSummary || '');
      setAiEligible(Array.isArray(data.eligibleProposals) ? data.eligibleProposals : []);
      setAiNearReady(Array.isArray(data.nearReadyRoles) ? data.nearReadyRoles : []);
    } catch {
      setAiError('Erreur réseau pendant l’analyse de vos capacités.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitRecruitment = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyFeedback(null);
    if (!onRequestIdToken) {
      setApplyFeedback({
        kind: 'err',
        text: 'Authentification Google requise pour déposer un dossier officiel.',
      });
      return;
    }
    if (cvSummary.trim().length < 80 || motivationLetter.trim().length < 80) {
      setApplyFeedback({
        kind: 'err',
        text: 'Le CV synthétique et la lettre de motivation doivent contenir au moins 80 caractères chacun.',
      });
      return;
    }
    setApplyBusy(true);
    try {
      const token = await onRequestIdToken(false);
      if (!token) {
        setApplyFeedback({
          kind: 'err',
          text: 'Connectez-vous avec Google avant d’envoyer votre dossier.',
        });
        return;
      }
      const resp = await fetch('/api/admin-recruitment/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...snapshot,
          stageId: life.currentStageId,
          applicantName: life.learnerName,
          targetRole,
          source: applySource,
          aiProposalSummary: acceptedAiProposalNote || undefined,
          cvSummary: cvSummary.trim(),
          motivationLetter: motivationLetter.trim(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        const rulesMsg = Array.isArray(data.unmetRules)
          ? ` — ${data.unmetRules.join(' · ')}`
          : '';
        setApplyFeedback({
          kind: 'err',
          text: (data.error || 'Dossier refusé.') + rulesMsg,
        });
        return;
      }
      setApplyFeedback({
        kind: 'ok',
        text: `Candidature enregistrée (${data.application.id}) ! Transmise en Étape 1 au vote des membres Non Permanents.`,
      });
      setCvSummary('');
      setMotivationLetter('');
      setAcceptedAiProposalNote('');
      setApplySource('direct_application');
      await loadMyApplications();
      setSubView('dossiers');
    } catch {
      setApplyFeedback({ kind: 'err', text: 'Erreur réseau lors du dépôt de candidature.' });
    } finally {
      setApplyBusy(false);
    }
  };

  const handleOpenUltraHardTest = async (appId: string) => {
    if (!onRequestIdToken) return;
    setTestResultMsg(null);
    try {
      const token = await onRequestIdToken(false);
      if (!token) return;
      const resp = await fetch(`/api/admin-recruitment/${appId}/test`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setTestResultMsg(data.error || 'Impossible de charger le test.');
        return;
      }
      setActiveTest({
        applicationId: data.applicationId,
        roleTitle: data.roleTitle,
        passingScorePct: data.passingScorePct,
        questions: data.questions || [],
      });
      setTestAnswers({});
    } catch {
      setTestResultMsg('Erreur réseau lors de l’ouverture du test ultra-difficile.');
    }
  };

  const handleSubmitUltraHardTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest || !onRequestIdToken) return;
    setTestBusy(true);
    try {
      const token = await onRequestIdToken(false);
      if (!token) return;
      const answersArray = activeTest.questions.map((_, idx) =>
        typeof testAnswers[idx] === 'number' ? testAnswers[idx] : -1
      );
      const resp = await fetch(`/api/admin-recruitment/${activeTest.applicationId}/submit-test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers: answersArray }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setTestResultMsg(data.error || 'Soumission impossible.');
        return;
      }
      const res = data.result;
      setTestResultMsg(
        res.passed
          ? `Test réussi (${res.scorePct} %, ${res.correctCount}/${res.totalQuestions}) ! Votre dossier est transmis en Étape 3 aux membres Permanents.`
          : `Test ajourné (${res.scorePct} % < ${res.passingScorePct} % requis). Renforcez vos compétences avant de recandidater.`
      );
      setActiveTest(null);
      await loadMyApplications();
    } catch {
      setTestResultMsg('Erreur réseau lors de la soumission du test.');
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
              <Award className="w-4 h-4" />
              <span>Préparation Progressive &amp; Recrutement Administration AEHS</span>
            </div>
            <h3 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Stages Préparatoires Séquentiels, Évaluation IA &amp; Candidature Officielle
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Validez les 8 stages et projets préparatoires dans l’ordre strict, laissez l’IA évaluer vos capacités ou déposez votre CV et lettre de motivation. Chaque dossier suit : Vote Non Permanents → Test Ultra-Difficile (≥ 85 %) → Vote Permanents → Décision Finale Super Admin.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#EFF3F8] dark:bg-[#182235] p-1 rounded-xl border border-[#D9E1EC] dark:border-[#243146] shrink-0">
            <button
              type="button"
              onClick={() => setSubView('prep_track')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                subView === 'prep_track'
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              1. Stages Préparatoires ({completedAdminPrepIds.length}/{ADMIN_PREP_MODULES.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('ai_apply')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                subView === 'ai_apply'
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              2. Évaluation IA &amp; Postuler
            </button>
            <button
              type="button"
              onClick={() => setSubView('dossiers')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                subView === 'dossiers'
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'text-[#475569] dark:text-[#94A3B8]'
              }`}
            >
              3. Suivi &amp; Test Ultra-Difficile
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: SEQUENTIAL ADMIN PREP MODULES */}
      {subView === 'prep_track' && (
        <div className="space-y-4">
          {prepNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span>{prepNotice}</span>
              <button
                type="button"
                onClick={() => setPrepNotice(null)}
                className="text-xs underline cursor-pointer"
              >
                Fermer
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ADMIN_PREP_MODULES.map((mod) => {
              const access = getAdminPrepModuleAccess(mod, life, { founderUnlimited });
              return (
                <div
                  key={mod.id}
                  className={`rounded-xl p-5 border flex flex-col justify-between space-y-3 ${
                    access.completed
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800'
                      : access.unlocked
                      ? 'bg-white dark:bg-[#111927] border-[#0F4C81]/40 dark:border-[#38BDF8]/40'
                      : 'bg-[#EFF3F8]/70 dark:bg-[#0B111B]/60 border-[#D9E1EC] dark:border-[#243146] opacity-80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                        Étape {mod.order}/{ADMIN_PREP_MODULES.length} · Palier {mod.minStageOrder} requis
                      </span>
                      {access.completed ? (
                        <span className="text-[#047857] dark:text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Validé
                        </span>
                      ) : !access.unlocked ? (
                        <span className="text-[#475569] dark:text-[#94A3B8] flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" /> Verrouillé
                        </span>
                      ) : (
                        <span className="text-[#0F4C81] dark:text-[#38BDF8] font-bold">Disponible</span>
                      )}
                    </div>
                    <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {mod.title}
                    </h4>
                    <div className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                      Domaine : {mod.domain}
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                      {mod.summary}
                    </p>
                    <div className="text-[11px] text-[#0F172A] dark:text-[#F1F5F9] bg-[#EFF3F8] dark:bg-[#182235] rounded-lg px-3 py-2">
                      <strong>Prépare aux postes :</strong>{' '}
                      {mod.targetRolesUnlocked
                        .map((r) => ADMIN_TEAM_ROLE_LABELS[r as AdminTeamRole] || r)
                        .join(', ')}
                    </div>
                    {!access.unlocked && access.reason && (
                      <div className="text-[11px] text-[#B45309] dark:text-amber-300 font-medium">
                        {access.reason}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
                      +{mod.xpReward} XP
                    </span>
                    <button
                      type="button"
                      disabled={!access.unlocked || access.completed}
                      onClick={() => {
                        setActivePrepMod(mod);
                        setPrepDraft('');
                        setPrepAnswerIdx(null);
                        setPrepNotice(null);
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                        access.completed
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 cursor-default'
                          : access.unlocked
                          ? 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer'
                          : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] cursor-not-allowed'
                      }`}
                    >
                      {access.completed
                        ? 'Acquis'
                        : access.unlocked
                        ? 'Valider ce module'
                        : 'Ordre strict requis'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: AI EVALUATION & RECRUITMENT FORM */}
      {subView === 'ai_apply' && (
        <div className="space-y-6">
          {/* AI Capacity Assessment */}
          <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                  <span>IA d’Évaluation des Capacités &amp; Proposition de Poste</span>
                </h4>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Votre profil mesuré : Palier {snapshot.stageOrder}/16 · Maîtrise {snapshot.masteryPct}% · {snapshot.completedCoursesCount} cours · {snapshot.passedJuriesCount} jurys · {snapshot.inefficiencyPoints} pt(s) d’inefficacité · {snapshot.completedAdminPrepIds.length}/8 pré-stages admin.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRunAiEvaluation}
                className="px-4 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {aiLoading ? 'Analyse des capacités...' : 'Analyser mes capacités par l’IA'}
              </button>
            </div>

            {aiError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200">
                {aiError}
              </div>
            )}

            {aiSummary && (
              <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/25 text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                {aiSummary}
              </div>
            )}

            {aiEligible.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#047857] dark:text-emerald-400">
                  Postes proposés par l’IA (Critères ultra-stricts 100 % remplis) :
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiEligible.map((item) => (
                    <div
                      key={item.role}
                      className="p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/25 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {item.title}
                        </span>
                        <span className="font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums">
                          Score {item.fitScorePct}%
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Catégorie : {item.seatCategory === 'permanent' ? 'Cadre Permanent (Salaire fixe déblocable)' : 'Membre Non Permanent (Sans salaire fixe)'}
                        {item.isBureauMember ? ' · Siège Bureau d’Administration' : ''}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetRole(item.role);
                          setApplySource('ai_proposal_accepted');
                          setAcceptedAiProposalNote(
                            `Proposition IA acceptée pour ${item.title} (Compatibilité ${item.fitScorePct}%).`
                          );
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#047857] hover:opacity-90 text-white text-xs font-semibold cursor-pointer"
                      >
                        Accepter la proposition IA pour ce poste
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aiNearReady.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[#B45309] dark:text-amber-300">
                  Postes les plus proches (Règles manquantes) :
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiNearReady.map((item) => (
                    <div
                      key={item.role}
                      className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        <span>{item.title}</span>
                        <span className="font-mono tabular-nums">{item.fitScorePct}%</span>
                      </div>
                      <ul className="list-disc pl-4 text-[11px] text-[#475569] dark:text-[#94A3B8] space-y-0.5">
                        {item.unmetRules.slice(0, 3).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Direct Application Form */}
          <form
            onSubmit={handleSubmitRecruitment}
            className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4"
          >
            <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Déposer CV &amp; Lettre de Motivation pour l’Administration</span>
            </h4>

            {applySource === 'ai_proposal_accepted' && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                <span>{acceptedAiProposalNote}</span>
                <button
                  type="button"
                  onClick={() => {
                    setApplySource('direct_application');
                    setAcceptedAiProposalNote('');
                  }}
                  className="underline cursor-pointer"
                >
                  Revenir en candidature directe
                </button>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Poste administratif visé
              </label>
              <select
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value as Exclude<AdminTeamRole, 'super_admin'>);
                  setApplySource('direct_application');
                  setAcceptedAiProposalNote('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
              >
                {DELEGABLE_ROLE_KEYS.map((rk) => {
                  const ch = ADMIN_ORG_POSITIONS[rk];
                  return (
                    <option key={rk} value={rk}>
                      {ch.title} — {ch.seatCategory === 'permanent' ? 'Permanent' : 'Non Permanent'}
                      {ch.isBureauMember ? ' (Bureau)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2 text-xs">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Cahier des charges &amp; Règle salariale du poste sélectionné :
              </div>
              <p className="text-[#475569] dark:text-[#94A3B8]">{selectedRoleCharter.mission}</p>
              <p className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                {selectedRoleCharter.compensationPolicy.ruleSummary}
              </p>
              {!selectedRoleEligibility.eligible ? (
                <div className="pt-1 text-[#B45309] dark:text-amber-300 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Prérequis ultra-stricts manquants ({selectedRoleEligibility.fitScorePct}%) :
                  </div>
                  <ul className="list-disc pl-5">
                    {selectedRoleEligibility.unmetRules.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="text-[#047857] dark:text-emerald-400 font-bold flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" /> Toutes les conditions préalables sont remplies !
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  CV Synthétique &amp; Preuves Réelles (≥ 80 car.)
                </label>
                <textarea
                  rows={5}
                  value={cvSummary}
                  onChange={(e) => setCvSummary(e.target.value)}
                  placeholder="Parcours AEHS, jurys obtenus, stages préparatoires validés, expériences de gestion ou conformité..."
                  className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  Lettre de Motivation &amp; Engagements ROI (≥ 80 car.)
                </label>
                <textarea
                  rows={5}
                  value={motivationLetter}
                  onChange={(e) => setMotivationLetter(e.target.value)}
                  placeholder="Expliquez vos objectifs, votre respect du règlement d'ordre intérieur et comment vous contribuerez à l'équilibre du poste..."
                  className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>
            </div>

            {applyFeedback && (
              <div
                className={`p-3 rounded-lg text-xs font-semibold border ${
                  applyFeedback.kind === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                {applyFeedback.text}
              </div>
            )}

            <button
              type="submit"
              disabled={applyBusy || !selectedRoleEligibility.eligible}
              className="px-5 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {applyBusy ? 'Transmission en cours...' : 'Soumettre mon dossier aux Non Permanents'}
            </button>
          </form>
        </div>
      )}

      {/* VIEW 3: MY APPLICATIONS & ULTRA-HARD TEST */}
      {subView === 'dossiers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Mes Candidatures à l’Administration AEHS
            </h4>
            <button
              type="button"
              onClick={() => void loadMyApplications()}
              className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${appsLoading ? 'animate-spin' : ''}`} /> Actualiser
            </button>
          </div>

          {testResultMsg && (
            <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/30 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {testResultMsg}
            </div>
          )}

          {applications.length === 0 ? (
            <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 text-xs text-[#475569] dark:text-[#94A3B8]">
              Aucune candidature soumise pour l’instant. Passez par « Évaluation IA &amp; Postuler » dès que vous êtes éligible.
            </div>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-5 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                        {ADMIN_TEAM_ROLE_LABELS[app.targetRole] || app.targetRole}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono">
                        Dossier {app.id} · Compatibilité {app.aiCapacityScorePct}%
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                      {STATUS_LABELS[app.status] || app.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                      <strong>1. Non Permanents :</strong> {app.nonPermanentBallots.length} vote(s)
                    </div>
                    <div className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                      <strong>2. Test Ultra-Dur :</strong>{' '}
                      {app.ultraHardTestResult ? `${app.ultraHardTestResult.scorePct}%` : 'En attente'}
                    </div>
                    <div className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                      <strong>3. Permanents :</strong> {app.permanentBallots.length} vote(s)
                    </div>
                    <div className="p-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235]">
                      <strong>4. Super Admin :</strong>{' '}
                      {app.status === 'hired_non_permanent' ? 'Approuvé' : 'En attente'}
                    </div>
                  </div>

                  {app.status === 'ultra_hard_test' && (
                    <button
                      type="button"
                      onClick={() => void handleOpenUltraHardTest(app.id)}
                      className="px-4 py-2 rounded-lg bg-[#B45309] hover:opacity-90 text-white font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <ClipboardCheck className="w-4 h-4" /> Passer le Test Ultra-Difficile maintenant
                    </button>
                  )}

                  {app.status === 'hired_non_permanent' && app.generatedInviteToken && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 space-y-1">
                      <div className="font-bold">Félicitations ! Vous êtes engagé(e) en qualité de membre Non Permanent.</div>
                      <div>
                        Code d’activation Portail Admin :{' '}
                        <code className="font-mono font-bold select-all">{app.generatedInviteToken}</code>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADMIN PREP MODULE */}
      {activePrepMod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B111B]/75 backdrop-blur-xs p-4">
          <form
            onSubmit={handleValidatePrepModule}
            className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  Étape Préparatoire {activePrepMod.order}/{ADMIN_PREP_MODULES.length}
                </div>
                <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activePrepMod.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActivePrepMod(null)}
                className="p-1.5 rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-[#0F172A] dark:text-[#F1F5F9] block">
                Livrable pratique exigé : {activePrepMod.deliverablePrompt}
              </label>
              <textarea
                rows={4}
                required
                value={prepDraft}
                onChange={(e) => setPrepDraft(e.target.value)}
                placeholder="Saisissez votre production structurée (≥ 20 caractères)..."
                className="w-full p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Cas critique de vérification : {activePrepMod.drillQuestion}
              </div>
              {activePrepMod.drillOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrepAnswerIdx(idx)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    prepAnswerIdx === idx
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] font-semibold'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            {prepNotice && (
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
                {prepNotice}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActivePrepMod(null)}
                className="px-4 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={prepAnswerIdx === null || prepDraft.trim().length < 20}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Valider cette étape préparatoire
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ULTRA-HARD RECRUITMENT EXAM */}
      {activeTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B111B]/80 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSubmitUltraHardTest}
            className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#D9E1EC] dark:border-[#243146] pb-3">
              <div>
                <div className="text-xs font-bold text-[#B45309] dark:text-amber-300">
                  Test Ultra-Difficile · Seuil requis ≥ {activeTest.passingScorePct}%
                </div>
                <h4 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Épreuve Officielle — {activeTest.roleTitle}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                className="p-1.5 rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5">
              {activeTest.questions.map((q, qIdx) => (
                <div key={q.id} className="space-y-2 text-xs">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Question {qIdx + 1}/{activeTest.questions.length} — {q.question}
                  </div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, optIdx) => (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setTestAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                          testAnswers[qIdx] === optIdx
                            ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] font-semibold'
                            : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#D9E1EC] dark:border-[#243146]">
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                className="px-4 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-xs font-semibold cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="submit"
                disabled={testBusy || Object.keys(testAnswers).length < activeTest.questions.length}
                className="px-5 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {testBusy ? 'Correction serveur...' : 'Soumettre mes réponses'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
