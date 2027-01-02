import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Cloud,
  Globe2,
  Lock,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AcademicStage } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';
import { getEffectiveStageOrder } from '../config/navigationConfig';
import {
  AEHS_ACADEMIC_CALENDAR_CYCLES,
  AEHS_ACCREDITATION_TIERS,
  AEHS_ANTI_GAMBLING_RULES,
  AEHS_AUDIT_REPORT_SNAPSHOT,
  AEHS_CONSTITUTION_ARTICLES,
  AEHS_INITIAL_AI_AGENTS,
  AEHS_INTERNATIONAL_FRAMEWORKS,
  AEHS_QUALITY_MANDATES,
} from '../data/aehsInstitution';
import {
  IntegratedLearningEngine,
  MASTERY_STATE_META,
  PROGRESSION_MECHANISMS,
} from '../engine/integratedLearningEngine';
import {
  FormationProgressState,
  loadFormationProgress,
  pullFormationProgressFromServer,
  pushFormationProgressToServer,
} from '../utils/formationProgression';
import { auth } from '../firebase';
import { AccountProtectionPanel } from './AccountProtectionPanel';
import { SasuDataRoomAndCertsPanel } from './SasuDataRoomAndCertsPanel';
import { InterfaceContinuityPanel } from './InterfaceContinuityPanel';
import { SessionContinuityBadge } from './SessionContinuityBadge';

interface IntegratedLearningPassportHubProps {
  life: VirtualLifeState;
  currentStage: AcademicStage;
  uid?: string;
  founderUnlimited?: boolean;
  canAccessAdminDashboard?: boolean;
  onUpdateInterfaceProfile?: (profile: NonNullable<VirtualLifeState['interfaceProfile']>) => void;
}

type HubTab =
  | 'passport'
  | 'quality_constitution'
  | 'calendar_intl'
  | 'agents_accreditation'
  | 'sasu_certs'
  | 'continuity_quality';

interface ServerOverview {
  syncedLearnersCount: number;
  dailyQuota: {
    dateUtc: string;
    proposedToday: number;
    maxPerDay: number;
    remainingToday: number;
  };
  agentCandidates: Array<{
    id: string;
    agentCode: string;
    name: string;
    courseCode: string;
    singleResponsibility: string;
    pedagogicalMethod: string;
    primaryProvider: 'openai' | 'gemini' | 'openrouter';
    roleClass: 'tuteur' | 'jury';
    gapTargeted: string;
    status: 'en_evaluation' | 'approuve' | 'en_attente' | 'rejete';
    proposedAtIso: string;
    reviewReason?: string;
  }>;
  constitutionAmendments: Array<{
    id: string;
    articleNumber: number;
    title: string;
    beforeSummary: string;
    proposedSummary: string;
    rationale: string;
    status: 'en_examen' | 'approuve_collegial' | 'rejete';
    proposedAtIso: string;
  }>;
}

export const IntegratedLearningPassportHub: React.FC<IntegratedLearningPassportHubProps> = ({
  life,
  currentStage,
  uid,
  founderUnlimited = false,
  canAccessAdminDashboard = false,
  onUpdateInterfaceProfile,
}) => {
  const effectiveStageOrder = useMemo(
    () => Math.max(getEffectiveStageOrder(life), currentStage?.order || 1),
    [life, currentStage]
  );

  const [tab, setTab] = useState<HubTab>('passport');
  const [formationProgress, setFormationProgress] = useState<FormationProgressState>(() =>
    loadFormationProgress(uid)
  );
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [overview, setOverview] = useState<ServerOverview | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<string>('Tous');

  // Formulaire de proposition d'amendement constitutionnel (humain uniquement)
  const [amdArticle, setAmdArticle] = useState<number>(6);
  const [amdTitle, setAmdTitle] = useState('');
  const [amdProposal, setAmdProposal] = useState('');
  const [amdRationale, setAmdRationale] = useState('');
  const [submittingAmd, setSubmittingAmd] = useState(false);

  const getIdToken = useCallback(async (): Promise<string | null> => {
    try {
      if (!auth.currentUser) return null;
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const refreshOverview = useCallback(async () => {
    try {
      const resp = await fetch('/api/integrated-learning/overview');
      if (!resp.ok) return;
      const data = (await resp.json()) as ServerOverview & { ok?: boolean };
      if (data && data.dailyQuota) {
        setOverview({
          syncedLearnersCount: data.syncedLearnersCount || 0,
          dailyQuota: data.dailyQuota,
          agentCandidates: Array.isArray(data.agentCandidates) ? data.agentCandidates : [],
          constitutionAmendments: Array.isArray(data.constitutionAmendments)
            ? data.constitutionAmendments
            : [],
        });
      }
    } catch {
      // Hors ligne : les référentiels statiques restent lisibles
    }
  }, []);

  useEffect(() => {
    setFormationProgress(loadFormationProgress(uid));
    void refreshOverview();
    if (uid && uid !== 'guest') {
      void pullFormationProgressFromServer(getIdToken, uid).then((merged) => {
        if (merged) setFormationProgress(merged);
      });
    }
  }, [uid, getIdToken, refreshOverview]);

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const latestLocal = loadFormationProgress(uid);
      const updated = await pushFormationProgressToServer(latestLocal, getIdToken, uid);
      setFormationProgress(updated);
      setSyncMessage(
        updated.syncStatus === 'synced'
          ? 'Dossier de formations synchronisé avec le serveur.'
          : updated.syncStatus === 'local_only'
          ? 'Mode invité actif : connectez-vous pour synchroniser entre vos appareils.'
          : 'Sauvegardé hors ligne — la synchronisation reprendra dès le retour du réseau.'
      );
      await refreshOverview();
    } finally {
      setSyncing(false);
    }
  };

  const handleProposeCandidate = async () => {
    setActionMsg(null);
    const token = await getIdToken();
    if (!token) {
      setActionMsg('Connexion requise avec un compte gouvernance autorisé.');
      return;
    }
    const resp = await fetch('/api/integrated-learning/ai-candidates/propose', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await resp.json()) as { error?: string; candidate?: { name: string }; remainingToday?: number };
    if (!resp.ok) {
      setActionMsg(data.error || 'Impossible de créer une proposition.');
      return;
    }
    setActionMsg(
      `Candidat « ${data.candidate?.name || 'Agent'} » placé en évaluation (${data.remainingToday ?? 0} restante aujourd’hui).`
    );
    await refreshOverview();
  };

  const handleReviewCandidate = async (id: string, decision: 'approuve' | 'en_attente' | 'rejete') => {
    setActionMsg(null);
    const token = await getIdToken();
    if (!token) {
      setActionMsg('Connexion gouvernance requise.');
      return;
    }
    const resp = await fetch(`/api/integrated-learning/ai-candidates/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        decision,
        reason:
          decision === 'approuve'
            ? 'Validation collégiale humaine après contrôle de périmètre unique.'
            : decision === 'en_attente'
            ? 'Maintenu en observation pédagogique complémentaire.'
            : 'Écarté lors de la revue humaine qualité.',
      }),
    });
    const data = (await resp.json()) as { error?: string };
    if (!resp.ok) {
      setActionMsg(data.error || 'Action refusée.');
      return;
    }
    setActionMsg(`Décision enregistrée (${decision}) dans le journal d’audit.`);
    await refreshOverview();
  };

  const handleSubmitAmendment = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    const token = await getIdToken();
    if (!token) {
      setActionMsg('Connectez-vous pour soumettre une proposition d’amendement.');
      return;
    }
    setSubmittingAmd(true);
    try {
      const targetArt = AEHS_CONSTITUTION_ARTICLES.find((a) => a.number === amdArticle);
      const resp = await fetch('/api/integrated-learning/constitution/propose-amendment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          articleNumber: amdArticle,
          title: amdTitle.trim(),
          beforeSummary: targetArt?.summary || '',
          proposedSummary: amdProposal.trim(),
          rationale: amdRationale.trim(),
        }),
      });
      const data = (await resp.json()) as { error?: string };
      if (!resp.ok) {
        setActionMsg(data.error || 'Impossible d’enregistrer la proposition.');
        return;
      }
      setAmdTitle('');
      setAmdProposal('');
      setAmdRationale('');
      setActionMsg('Proposition d’amendement enregistrée en examen humain (aucune application automatique).');
      await refreshOverview();
    } finally {
      setSubmittingAmd(false);
    }
  };

  const passport = useMemo(
    () => IntegratedLearningEngine.buildPassport(life, effectiveStageOrder, formationProgress),
    [life, effectiveStageOrder, formationProgress]
  );

  const chapters = useMemo(
    () => ['Tous', ...Array.from(new Set(AEHS_CONSTITUTION_ARTICLES.map((a) => a.chapter)))],
    []
  );

  const filteredArticles = useMemo(
    () =>
      selectedChapter === 'Tous'
        ? AEHS_CONSTITUTION_ARTICLES
        : AEHS_CONSTITUTION_ARTICLES.filter((a) => a.chapter === selectedChapter),
    [selectedChapter]
  );

  const syncLabel =
    formationProgress.syncStatus === 'synced'
      ? 'Synchronisé serveur'
      : formationProgress.syncStatus === 'offline_pending'
      ? 'En attente réseau'
      : 'Cache local';

  const birthDateLabel = life.birthDate ? life.birthDate : 'Non renseignée';
  const minorLabel =
    typeof life.isMinorProtected === 'boolean'
      ? life.isMinorProtected
        ? 'Protection mineur active'
        : 'Compte majeur'
      : 'Calculé via date de naissance déclarée';

  return (
    <div className="space-y-6 pb-8">
      {/* En-tête éditorial épuré */}
      <header className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium tracking-wide uppercase text-[#0B57D0] dark:text-[#78A6FA]">
              AEHS Integrated Learning &amp; Career Engine
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              Passeport numérique &amp; Gouvernance institutionnelle
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] max-w-2xl">
              Sept dimensions réunies en un seul dossier vérifiable · {syncLabel} · Solde monétaire
              maintenu à <span className="tabular-nums font-medium">0 AC</span> avant ouverture légale.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <SessionContinuityBadge
              compact
              syncState={
                formationProgress.syncStatus === 'synced'
                  ? 'server_confirmed'
                  : formationProgress.syncStatus === 'offline_pending'
                  ? 'pending'
                  : 'local_only'
              }
            />
            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0B57D0] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>Synchroniser</span>
            </button>
          </div>
        </div>

        {syncMessage && (
          <p className="mt-3 text-xs text-[#0B57D0] dark:text-[#78A6FA] flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span>{syncMessage}</span>
          </p>
        )}

        {/* Barre d'indicateurs clés (ligne hairline sans boîtes criardes) */}
        <div className="mt-5 pt-4 border-t border-[#E6ECF3] dark:border-[#1E2A3D] grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Indice global</p>
            <p className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              {passport.overallReadinessPct} %
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Palier académique</p>
            <p className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              {effectiveStageOrder} / 16
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">XP · AEHS Coins</p>
            <p className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              {passport.xpTotal} XP · 0 AC
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Dossiers serveur</p>
            <p className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
              {overview ? overview.syncedLearnersCount : '—'}
            </p>
          </div>
        </div>
      </header>

      {/* Navigation par onglets soulignés */}
      <nav
        aria-label="Sections du passeport AEHS"
        className="flex flex-wrap gap-1 border-b border-[#D9E1EC] dark:border-[#243146]"
      >
        {(
          [
            { id: 'passport', label: 'Passeport & 7 dimensions', Icon: Award },
            { id: 'quality_constitution', label: 'Constitution & Audit qualité', Icon: Scale },
            { id: 'calendar_intl', label: 'Périodes & International', Icon: Calendar },
            { id: 'agents_accreditation', label: 'Agents IA & Accréditations', Icon: ShieldCheck },
            { id: 'continuity_quality', label: 'Continuité & Fiabilité', Icon: Cloud },
            { id: 'sasu_certs', label: 'SASU, Sponsors & Certificats', Icon: BookOpen },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-[#0B57D0] dark:border-[#78A6FA] text-[#0B57D0] dark:text-[#78A6FA]'
                  : 'border-transparent text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {actionMsg && (
        <div className="rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
          {actionMsg}
        </div>
      )}

      {/* ONGLET 1 : PASSEPORT & 7 DIMENSIONS */}
      {tab === 'passport' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              Les 7 dimensions du parcours unifié
            </h2>
            <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
              {passport.dimensions.map((dim) => (
                <div
                  key={dim.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[#64748B] dark:text-[#94A3B8] w-5">
                        {dim.order}.
                      </span>
                      <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {dim.title}
                      </p>
                    </div>
                    <p className="pl-7 text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                      {dim.detail}
                    </p>
                  </div>
                  <div className="pl-7 sm:pl-0 flex items-center gap-4 shrink-0">
                    <div className="w-28 h-1.5 rounded-full bg-[#E6ECF3] dark:bg-[#1E2A3D] overflow-hidden">
                      <div
                        className="h-full bg-[#0B57D0] dark:bg-[#78A6FA]"
                        style={{ width: `${Math.max(0, Math.min(100, dim.progressPct))}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium tabular-nums text-[#0F172A] dark:text-[#F1F5F9] w-28 text-right">
                      {dim.metricLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Carte des compétences (6 états de maîtrise)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {passport.masteryCounts.maitrisee + passport.masteryCounts.maitrise_durable} maîtrisées ·{' '}
                {passport.masteryCounts.maitrise_provisoire} provisoires ·{' '}
                {passport.masteryCounts.en_apprentissage} en apprentissage ·{' '}
                {passport.masteryCounts.a_reactiver} à réactiver
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-3 font-medium">Pôle</th>
                    <th className="py-2 px-3 font-medium">Simulateur relié</th>
                    <th className="py-2 px-3 font-medium">État</th>
                    <th className="py-2 pl-3 font-medium text-right">Progression</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                  {passport.competencies.map((node) => (
                    <tr key={node.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {node.pillarCode} · {node.title}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {node.simulatorTool}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {MASTERY_STATE_META[node.state].label}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-xs tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {node.completedTiers}/{node.totalTiers} · {node.activeStudyMinutes} min
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Les 3 mécanismes distincts + Protection mineur & Stages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Trois mécanismes distincts de progression
              </h2>
              <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                {PROGRESSION_MECHANISMS.map((rule) => (
                  <div key={rule.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {rule.title}
                    </p>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                      {rule.trigger} {rule.effect}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Stages, intégrité &amp; protection
              </h2>
              <div className="space-y-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                      Distinction stage simulé / réel :
                    </strong>{' '}
                    {passport.internship.natureNotice} {passport.internship.nextStepHint}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <BookOpen className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                      Registre de contribution ({passport.contributionLedger.totalDeliverablesWithProof} preuve(s)) :
                    </strong>{' '}
                    {passport.contributionLedger.aiAssistanceDeclaredRule}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Lock className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA] shrink-0 mt-0.5" />
                  <p>
                    <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                      Protection par date de naissance :
                    </strong>{' '}
                    Date déclarée : {birthDateLabel} · {minorLabel}. Modification réservée à
                    l’administration sur justificatif. Suppression de compte assortie d’un délai de
                    réflexion de 15 à 30 jours.
                  </p>
                </div>
              </div>
            </section>
          </div>

          <AccountProtectionPanel
            currentBirthDate={life.birthDate}
            isAdmin={canAccessAdminDashboard || founderUnlimited}
          />
        </div>
      )}

      {/* ONGLET 2 : CONSTITUTION & AUDIT QUALITÉ */}
      {tab === 'quality_constitution' && (
        <div className="space-y-6">
          {/* 3 Mandats qualité */}
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              Les 3 mandats qualité obligatoires
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {AEHS_QUALITY_MANDATES.map((qm) => (
                <div
                  key={qm.id}
                  className="pt-3 border-t-2 border-[#0B57D0] dark:border-[#78A6FA] space-y-1.5"
                >
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {qm.title}
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{qm.rule}</p>
                  <p className="text-[11px] font-medium text-[#0B57D0] dark:text-[#78A6FA]">
                    {qm.checkLabel}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Audit réel du biais de longueur (audit-report.json) */}
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Audit anti-biais des QCM (données audit-report.json)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Seuil cible : option la plus longue correcte ≤ 35 %
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-3 font-medium">Banque</th>
                    <th className="py-2 px-3 font-medium text-right">Questions</th>
                    <th className="py-2 px-3 font-medium text-right">Plus longue correcte</th>
                    <th className="py-2 px-3 font-medium">Statut</th>
                    <th className="py-2 pl-3 font-medium">Correction appliquée</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                  {AEHS_AUDIT_REPORT_SNAPSHOT.map((row) => (
                    <tr key={row.bankId}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-xs text-[#475569] dark:text-[#94A3B8]">
                        {row.totalQuestions}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {row.longestCorrectPct.toFixed(1)} %
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                        {row.status === 'critique'
                          ? 'À équilibrer'
                          : row.status === 'acceptable'
                          ? 'Surveillance'
                          : 'Conforme'}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {row.remediation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Constitution AEHS (20 articles) */}
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Constitution institutionnelle AEHS (20 articles)
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {chapters.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelectedChapter(ch)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      selectedChapter === ch
                        ? 'bg-[#0B57D0] text-white'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E2A3D]'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
              {filteredArticles.map((art) => (
                <article key={art.number} className="py-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xs font-semibold tabular-nums text-[#0B57D0] dark:text-[#78A6FA]">
                      Art. {art.number}
                    </span>
                    <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {art.title}
                    </h3>
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      · {art.chapter}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">{art.summary}</p>
                  <p className="text-xs text-[#0F172A] dark:text-[#CBD5E1] mt-1">
                    Règle contraignante : {art.bindingRule}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* Proposition humaine d'amendement */}
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Proposer une révision (revue humaine obligatoire)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                Aucune IA ne peut modifier la Constitution. Toute proposition passe par un examen
                humain avant/après avant éventuelle adoption.
              </p>
            </div>
            <form onSubmit={(e) => void handleSubmitAmendment(e)} className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
                <span>Article visé</span>
                <select
                  value={amdArticle}
                  onChange={(e) => setAmdArticle(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {AEHS_CONSTITUTION_ARTICLES.map((a) => (
                    <option key={a.number} value={a.number}>
                      Art. {a.number} · {a.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
                <span>Titre de l’amendement</span>
                <input
                  type="text"
                  required
                  value={amdTitle}
                  onChange={(e) => setAmdTitle(e.target.value)}
                  placeholder="Ex. Précision sur les délais de recours"
                  className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
                <span>Nouvelle formulation proposée</span>
                <textarea
                  required
                  rows={2}
                  value={amdProposal}
                  onChange={(e) => setAmdProposal(e.target.value)}
                  placeholder="Rédaction souhaitée..."
                  className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
                <span>Justification pédagogique ou juridique</span>
                <textarea
                  required
                  rows={2}
                  value={amdRationale}
                  onChange={(e) => setAmdRationale(e.target.value)}
                  placeholder="Pourquoi ce changement améliore AEHS..."
                  className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submittingAmd}
                  className="px-4 py-2 rounded-lg bg-[#0B57D0] hover:bg-[#0842A0] text-white text-sm font-medium cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {submittingAmd ? 'Enregistrement...' : 'Soumettre en examen humain'}
                </button>
              </div>
            </form>

            {overview && overview.constitutionAmendments.length > 0 && (
              <div className="pt-4 border-t border-[#E6ECF3] dark:border-[#1E2A3D] space-y-2">
                <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                  Propositions récentes ({overview.constitutionAmendments.length})
                </p>
                {overview.constitutionAmendments.slice(0, 5).map((a) => (
                  <div key={a.id} className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      Art. {a.articleNumber} · {a.title}
                    </span>{' '}
                    — {a.status === 'en_examen' ? 'En examen humain' : a.status}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ONGLET 3 : CALENDRIER & INTERNATIONAL */}
      {tab === 'calendar_intl' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Repères de périodes &amp; progression au mérite (sans attente de date)
                </h2>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-3xl">
                Ces découpages (4 périodes, 3 trimestres, 2 semestres) ne servent <strong className="text-[#0F172A] dark:text-[#F1F5F9]">jamais</strong> à bloquer un apprenant jusqu’à septembre, octobre ou la fin d’un mois : si vous êtes très actif et démontrez votre maîtrise, vous pouvez débloquer les périodes et classes supérieures à votre rythme.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {AEHS_ACADEMIC_CALENDAR_CYCLES.map((cycle) => (
                <div
                  key={cycle.id}
                  className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] space-y-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {cycle.label}
                    </h3>
                    <p className="text-xs text-[#0B57D0] dark:text-[#78A6FA] mt-0.5">
                      {cycle.structureLabel} · {cycle.progressionMode}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {cycle.periods.map((p) => (
                      <div key={p.code} className="text-xs">
                        <p className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {p.label}
                        </p>
                        <p className="text-[#64748B] dark:text-[#94A3B8]">
                          {p.focus} · {p.windowHint}
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#0F172A] dark:text-[#CBD5E1] pt-2 border-t border-[#E6ECF3] dark:border-[#1E2A3D]">
                    <span className="font-semibold">Voie rapide :</span> {cycle.fastTrackRule}
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {cycle.bridgeNote}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Expansion internationale &amp; Observatoire universitaire
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-3 font-medium">Pays / Référentiel</th>
                    <th className="py-2 px-3 font-medium">Système éducatif</th>
                    <th className="py-2 pl-3 font-medium">Transparence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                  {AEHS_INTERNATIONAL_FRAMEWORKS.map((fw) => (
                    <tr key={fw.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {fw.name}
                        <span className="block text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                          {fw.region}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                        {fw.systemSummary}
                      </td>
                      <td className="py-2.5 pl-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {fw.affiliationNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ONGLET 4 : AGENTS IA & ACCRÉDITATIONS */}
      {tab === 'agents_accreditation' && (
        <div className="space-y-6">
          {/* Séparation stricte Tuteur / Jury */}
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Registre contrôlé des agents IA (1 agent = 1 cours)
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                  Indépendance active : Tuteur (OpenAI) distinct du Jury écrit &amp; oral (OpenRouter) ·
                  Orchestration documentaire (Gemini).
                </p>
              </div>
              {(canAccessAdminDashboard || founderUnlimited) && (
                <button
                  type="button"
                  onClick={() => void handleProposeCandidate()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0B57D0] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Proposer un candidat ({overview ? `${overview.dailyQuota.remainingToday}/2 rest.` : 'max 2/jour'})
                  </span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-3 font-medium">ID · Agent</th>
                    <th className="py-2 px-3 font-medium">Responsabilité unique</th>
                    <th className="py-2 px-3 font-medium">Rôle / Moteur</th>
                    <th className="py-2 pl-3 font-medium">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                  {AEHS_INITIAL_AI_AGENTS.map((ag) => (
                    <tr key={ag.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {ag.name}
                        <span className="block text-[11px] font-normal tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                          {ag.id} · {ag.courseCode}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                        {ag.singleResponsibility}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                        {ag.roleClass} · {ag.primaryProvider}
                      </td>
                      <td className="py-2.5 pl-3 text-xs font-medium text-[#0B57D0] dark:text-[#78A6FA]">
                        Actif
                      </td>
                    </tr>
                  ))}
                  {overview?.agentCandidates.map((cand) => (
                    <tr key={cand.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {cand.name}
                        <span className="block text-[11px] font-normal tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                          {cand.agentCode} · {cand.gapTargeted}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                        {cand.singleResponsibility}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                        {cand.roleClass} · {cand.primaryProvider}
                      </td>
                      <td className="py-2.5 pl-3 text-xs space-x-2">
                        <span className="font-medium text-[#475569] dark:text-[#94A3B8]">
                          {cand.status === 'en_evaluation'
                            ? 'En évaluation'
                            : cand.status === 'approuve'
                            ? 'Approuvé'
                            : cand.status === 'en_attente'
                            ? 'En attente'
                            : 'Rejeté'}
                        </span>
                        {(canAccessAdminDashboard || founderUnlimited) && cand.status === 'en_evaluation' && (
                          <span className="inline-flex gap-1.5 ml-2">
                            <button
                              type="button"
                              onClick={() => void handleReviewCandidate(cand.id, 'approuve')}
                              className="text-[#0B57D0] dark:text-[#78A6FA] underline cursor-pointer"
                            >
                              Approuver
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReviewCandidate(cand.id, 'rejete')}
                              className="text-[#B42318] dark:text-[#F97066] underline cursor-pointer"
                            >
                              Rejeter
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5 Niveaux d'accréditations + Règles anti-jeu d'argent */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Registre des titres &amp; accréditations
              </h2>
              <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
                {AEHS_ACCREDITATION_TIERS.map((tier) => (
                  <div key={tier.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {tier.levelLabel} · {tier.title}
                    </p>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                      {tier.meaning} {tier.legalBoundary}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Politique anti-jeu d’argent &amp; équité des concours
              </h2>
              <ul className="space-y-2.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                {AEHS_ANTI_GAMBLING_RULES.map((rule, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA] shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* ONGLET 5 : CONTINUITÉ, INTERFACE RÉVERSIBLE & MODÈLES IA */}
      {tab === 'continuity_quality' && (
        <InterfaceContinuityPanel
          uid={uid}
          remoteProfile={life.interfaceProfile}
          onProfileChange={onUpdateInterfaceProfile}
          syncState={
            formationProgress.syncStatus === 'synced'
              ? 'server_confirmed'
              : formationProgress.syncStatus === 'offline_pending'
              ? 'pending'
              : 'local_only'
          }
        />
      )}

      {/* ONGLET 6 : SASU, SPONSORS & CERTIFICATS VÉRIFIABLES */}
      {tab === 'sasu_certs' && (
        <SasuDataRoomAndCertsPanel
          holderName={life.learnerName || 'Apprenant AEHS'}
          currentStageOrder={effectiveStageOrder}
          validatedCompetencies={passport.competencies
            .filter((c) => c.completedTiers > 0)
            .map((c) => `${c.pillarCode} · ${c.title}`)}
        />
      )}
    </div>
  );
};
