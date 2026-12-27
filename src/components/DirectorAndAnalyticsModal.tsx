import React, { useState, useEffect } from 'react';
import {
  X,
  Brain,
  Users,
  Headphones,
  Cpu,
  RefreshCw,
  CheckCircle2,
  Search,
  Send,
  Activity,
  ShieldCheck,
  Download,
} from 'lucide-react';
import {
  VirtualLifeState,
  UserPresenceRecord,
  SupportClaimRecord,
  CognitiveProfile,
  LearningTrack,
} from '../types/virtualLife';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { runSyntheticAcademyAudit, SyntheticAuditSummary } from '../utils/syntheticAcademyQA';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { isPresenceOnline } from '../utils/presence';
import {
  fetchAllUserPresence,
  saveSupportClaim,
  fetchUserSupportClaims,
  searchRegisteredUsernames,
} from '../firebase';
import { getOfflineCacheStats, OfflineCacheStats } from '../utils/offlineCache';
import { getAdaptiveMetricsSummary } from '../utils/adaptiveLearningEngine';

interface DirectorAndAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  life: VirtualLifeState;
  uid: string;
  initialTab?: 'director' | 'tutor' | 'presence' | 'support' | 'engines' | 'adaptatif' | 'discipline';
  onApplyDirectorUpdate: (profile: CognitiveProfile, track: LearningTrack) => void;
  onOpenInitialDiagnostic?: () => void;
  onRequestIdToken?: () => Promise<string | null>;
}

interface AiEngineInfo {
  id: string;
  name: string;
  domain: string;
  accuracyGuard: string;
  costTier: string;
}

function formatDisconnectionDuration(record: UserPresenceRecord): string {
  if (isPresenceOnline(record)) return 'Connecté en direct';
  const refMs = record.disconnectedAtMs || record.lastSeenAtMs;
  if (!refMs) return 'Hors ligne';
  const diffSec = Math.max(1, Math.floor((Date.now() - refMs) / 1000));
  if (diffSec < 60) return `Déconnecté depuis ${diffSec} s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Déconnecté depuis ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `Déconnecté depuis ${diffH} h ${diffMin % 60} min`;
  const diffDays = Math.floor(diffH / 24);
  return `Déconnecté depuis ${formatFrenchCount(diffDays, 'jour')}`;
}

export const DirectorAndAnalyticsModal: React.FC<DirectorAndAnalyticsModalProps> = ({
  isOpen,
  onClose,
  life,
  uid,
  initialTab = 'director',
  onApplyDirectorUpdate,
  onOpenInitialDiagnostic,
  onRequestIdToken,
}) => {
  const [tab, setTab] = useState<'director' | 'tutor' | 'presence' | 'support' | 'engines' | 'adaptatif' | 'discipline'>(initialTab);
  const [myCases, setMyCases] = useState<Array<Record<string, any>>>([]);
  const [discDefenseDrafts, setDiscDefenseDrafts] = useState<Record<string, string>>({});
  const [discAppealDrafts, setDiscAppealDrafts] = useState<Record<string, string>>({});
  const [discNotice, setDiscNotice] = useState<string | null>(null);

  const loadMyDisciplineCases = async () => {
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      if (!token) return;
      const r = await fetch('/api/discipline/my-cases', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const d = await r.json();
      if (d?.success) {
        setMyCases(Array.isArray(d.cases) ? d.cases : []);
      }
    } catch {}
  };

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && tab === 'discipline') {
      void loadMyDisciplineCases();
    }
  }, [isOpen, tab]);

  // Director AI state
  const [directorLoading, setDirectorLoading] = useState(false);
  const [directorReport, setDirectorReport] = useState('');
  const [talents, setTalents] = useState<string[]>([]);
  const [risks, setRisks] = useState<string[]>([]);
  const [diagnosticScoreInput, setDiagnosticScoreInput] = useState<string>('');

  // Presence & Users Telemetry state
  const [presenceList, setPresenceList] = useState<UserPresenceRecord[]>([]);
  const [presenceLoading, setPresenceLoading] = useState(false);
  const [usernameSearch, setUsernameSearch] = useState('');
  const [usernameHits, setUsernameHits] = useState<
    Array<{ username: string; uid: string; displayName: string; stageTitle: string }>
  >([]);

  // Support claims state
  const [claimCategory, setClaimCategory] = useState<SupportClaimRecord['category']>('note_jury');
  const [claimSubject, setClaimSubject] = useState('');
  const [claimDesc, setClaimDesc] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claims, setClaims] = useState<SupportClaimRecord[]>([]);

  // AI Engines & Ambassador & Health state
  const [engines, setEngines] = useState<AiEngineInfo[]>([]);
  const [freeTools, setFreeTools] = useState<Array<{ name: string; role: string; access: string }>>([]);
  const [healthStatus, setHealthStatus] = useState<{
    ok: boolean;
    aiConfigured: boolean;
    enginesCount: number;
    uptimeSec: number;
  } | null>(null);
  const [observability, setObservability] = useState<{
    totalRequests: number;
    totalErrors: number;
    avgLatencyMs: number;
    aiCalls: number;
    externalProviderBilling: { status: string; note: string };
    costScenariosUsdPerMonth: {
      users1000: number;
      users10000: number;
      users50000: number;
      users100000: number;
    };
    recentContests: Array<{
      id: string;
      courseName: string;
      initialScore: string;
      status: string;
      createdAtIso: string;
    }>;
  } | null>(null);
  const [cacheStats, setCacheStats] = useState<OfflineCacheStats | null>(null);
  const [contestCourseInput, setContestCourseInput] = useState('');
  const [contestScoreInput, setContestScoreInput] = useState('');
  const [contestReasonInput, setContestReasonInput] = useState('');
  const [contestNotice, setContestNotice] = useState<string | null>(null);

  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const cog = life.cognitiveProfile || {
    memoire: 50,
    logique: 50,
    communication: 50,
    leadership: 45,
    creativite: 50,
    capaciteFinanciere: 40,
    capaciteEntrepreneuriale: 45,
    lastSummary: '',
  };

  useEffect(() => {
    if (!isOpen) return;
    if (tab === 'presence') {
      loadPresence();
    } else if (tab === 'support') {
      fetchUserSupportClaims(uid).then(setClaims).catch(() => {});
    } else if (tab === 'engines') {
      fetch('/api/ai-engines')
        .then((r) => r.json())
        .then((d) => {
          if (d.success) {
            setEngines(d.engines || []);
            setFreeTools(d.ambassadorSummary?.freeToolsDirectory || []);
          }
        })
        .catch(() => {});
      fetch('/api/health')
        .then((r) => r.json())
        .then((h) => setHealthStatus(h))
        .catch(() => setHealthStatus(null));
      fetch('/api/observability-summary')
        .then((r) => r.json())
        .then((obs) => {
          if (obs?.success) setObservability(obs.observability || null);
        })
        .catch(() => {});
      getOfflineCacheStats().then(setCacheStats).catch(() => {});
    }
  }, [isOpen, tab, uid]);

  if (!isOpen) return null;

  const loadPresence = async () => {
    setPresenceLoading(true);
    try {
      const rows = await fetchAllUserPresence();
      setPresenceList(rows);
    } finally {
      setPresenceLoading(false);
    }
  };

  const handleRunDirector = async () => {
    setDirectorLoading(true);
    try {
      const parsedDiag = diagnosticScoreInput.trim() ? Number(diagnosticScoreInput) : null;
      const resp = await fetch('/api/director-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: life.learnerName,
          age: life.age,
          stageTitle: currentStage.title,
          completedCoursesCount: life.completedCourseIds.length,
          completedPracticesCount: life.completedPracticeIds.length,
          passedJuriesCount: life.passedJuryStageIds.length,
          diagnosticScorePct: Number.isFinite(parsedDiag) ? parsedDiag : null,
          skills: life.skills,
        }),
      });
      const data = await resp.json();
      if (data.success && data.cognitiveProfile) {
        onApplyDirectorUpdate(data.cognitiveProfile, data.recommendedTrack || 'standard');
        setDirectorReport(data.directorReport || '');
        setTalents(data.talentsDetected || []);
        setRisks(data.risksDetected || []);
      }
    } finally {
      setDirectorLoading(false);
    }
  };

  const handleSearchDirectory = async () => {
    const res = await searchRegisteredUsernames(usernameSearch);
    setUsernameHits(res);
  };

  const handleSubmitClaim = async () => {
    if (!claimSubject.trim() || !claimDesc.trim()) return;
    setClaimSubmitting(true);
    try {
      const resp = await fetch('/api/support-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: life.learnerName,
          category: claimCategory,
          subject: claimSubject,
          description: claimDesc,
          stageTitle: currentStage.title,
        }),
      });
      const data = await resp.json();
      const newClaim: Omit<SupportClaimRecord, 'createdAtMs'> = {
        id: `claim_${Date.now()}`,
        uid,
        authorName: life.isMinorProtected ? 'Apprenant Mode Enfant' : life.learnerName,
        category: claimCategory,
        subject: claimSubject.trim(),
        description: claimDesc.trim(),
        aiResolution:
          data.aiResolution || 'Votre dossier a été pris en charge par l’arbitre IA AEHS.',
        status: 'Resolu par IA',
      };
      await saveSupportClaim(newClaim).catch(() => {});
      setClaims((prev) => [{ ...newClaim, createdAtMs: Date.now() }, ...prev]);
      setClaimSubject('');
      setClaimDesc('');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const nowMs = Date.now();
  const totalRegistered = presenceList.length;
  const connectedNow = presenceList.filter((p) => isPresenceOnline(p, nowMs)).length;
  const active24h = presenceList.filter(
    (p) => p.isOnline || nowMs - p.lastSeenAtMs < 1000 * 60 * 60 * 24
  ).length;

  const cognitiveAxes = [
    { label: 'Mémoire Durable', val: cog.memoire },
    { label: 'Logique & Analyse', val: cog.logique },
    { label: 'Communication', val: cog.communication },
    { label: 'Leadership', val: cog.leadership },
    { label: 'Créativité', val: cog.creativite },
    { label: 'Capacité Financière', val: cog.capaciteFinanciere },
    { label: 'Capacité Entrepreneuriale', val: cog.capaciteEntrepreneuriale },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Direction Académique IA, Présence Live & Support
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Académie AEHS · 100% Gratuit · Suivi Cognitif & Télémétrie Utilisateurs
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 px-6 py-3 bg-[#EFF3F8] dark:bg-[#0B111B] border-b border-[#D9E1EC] dark:border-[#243146]">
          {[
            { id: 'director', label: 'Directeur IA (7 Axes)', icon: <Brain className="w-3.5 h-3.5" /> },
            { id: 'tutor', label: 'Parent / Tuteur (< 16 ans)', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
            { id: 'presence', label: 'Utilisateurs & Déconnexion', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'support', label: 'Service Client & Réclamations', icon: <Headphones className="w-3.5 h-3.5" /> },
            { id: 'engines', label: 'Moteurs IA & Ambassadeur', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'adaptatif', label: 'Suivi adaptatif', icon: <Activity className="w-3.5 h-3.5" /> },
            { id: 'discipline', label: 'Intégrité & Recours', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] shadow-sm'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'director' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                <div>
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Parcours différencié actif ({currentStage.title})
                  </div>
                  <div className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                    Rythme :{' '}
                    {life.learningTrack === 'accelere'
                      ? 'Accéléré (Excellence)'
                      : life.learningTrack === 'renforce'
                      ? 'Renforcé (Accompagnement pas à pas)'
                      : 'Standard'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={diagnosticScoreInput}
                    onChange={(e) => setDiagnosticScoreInput(e.target.value)}
                    placeholder="Score test % (optionnel)"
                    className="w-40 px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    disabled={directorLoading}
                    onClick={handleRunDirector}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${directorLoading ? 'animate-spin' : ''}`} />
                    {directorLoading ? 'Audit...' : 'Actualiser le Profil IA'}
                  </button>
                  {onOpenInitialDiagnostic && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenInitialDiagnostic();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Test 15 Q.
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cognitiveAxes.map((ax) => (
                  <div
                    key={ax.label}
                    className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-1.5"
                  >
                    <div className="flex justify-between text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      <span>{ax.label}</span>
                      <span className="tabular-nums font-mono">{ax.val}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
                      <div className="h-full bg-[#0F4C81] dark:bg-[#38BDF8]" style={{ width: `${ax.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {(directorReport || cog.lastSummary) && (
                <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2">
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Synthèse du Directeur Pédagogique IA
                  </div>
                  <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                    {directorReport || cog.lastSummary}
                  </p>
                  {talents.length > 0 && (
                    <p className="text-xs text-[#047857] dark:text-emerald-400">
                      Talents détectés : {talents.join(' · ')}
                    </p>
                  )}
                  {risks.length > 0 && (
                    <p className="text-xs text-[#B45309] dark:text-amber-400">
                      Points de vigilance : {risks.join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'presence' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Suivi des Utilisateurs Inscrits, Actifs, Connectés & Durée de Déconnexion
                </h3>
                <button
                  type="button"
                  onClick={loadPresence}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${presenceLoading ? 'animate-spin' : ''}`} />
                  Actualiser
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">Utilisateurs Inscrits</div>
                  <div className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-1">
                    {totalRegistered}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44]">
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">Actifs (24 heures)</div>
                  <div className="text-2xl font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-1">
                    {active24h}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                  <div className="text-xs text-[#475569] dark:text-[#94A3B8]">Connectés en Direct</div>
                  <div className="text-2xl font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-1">
                    {connectedNow}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#EFF3F8] dark:bg-[#0B111B] text-[#475569] dark:text-[#94A3B8]">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Apprenant</th>
                      <th className="py-2.5 px-3 font-semibold">Niveau</th>
                      <th className="py-2.5 px-3 font-semibold">Statut / Durée de déconnexion</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                    {presenceList.map((rec) => (
                      <tr key={rec.uid}>
                        <td className="py-2.5 px-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {rec.isMinor ? 'Apprenant Mode Enfant' : rec.displayLabel}
                          {!rec.isMinor && rec.username ? (
                            <span className="text-[#475569] dark:text-[#94A3B8] ml-1">(@{rec.username})</span>
                          ) : null}
                        </td>
                        <td className="py-2.5 px-3 text-[#475569] dark:text-[#94A3B8]">{rec.stageTitle}</td>
                        <td
                          className={`py-2.5 px-3 font-semibold tabular-nums ${
                            isPresenceOnline(rec)
                              ? 'text-[#047857] dark:text-emerald-400'
                              : 'text-[#B45309] dark:text-amber-400'
                          }`}
                        >
                          {formatDisconnectionDuration(rec)}
                        </td>
                      </tr>
                    ))}
                    {presenceList.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-6 text-center text-[#475569] dark:text-[#94A3B8]">
                          Aucune donnée de présence enregistrée pour le moment.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-3">
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Annuaire Public @username (Comptes 13+ uniquement)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={usernameSearch}
                    onChange={(e) => setUsernameSearch(e.target.value)}
                    placeholder="Rechercher un @username ou nom..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={handleSearchDirectory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" /> Rechercher
                  </button>
                </div>
                {usernameHits.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {usernameHits.map((u) => (
                      <div
                        key={u.username}
                        className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-xs"
                      >
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">@{u.username}</strong> —{' '}
                        {u.displayName} ({u.stageTitle})
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'support' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-3">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Déposer une Réclamation, Contestation de Note ou Suggestion
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={claimCategory}
                    onChange={(e) => setClaimCategory(e.target.value as SupportClaimRecord['category'])}
                    className="px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    <option value="note_jury">Contestation de note / Jury IA</option>
                    <option value="contenu_cours">Signalement de cours insuffisant</option>
                    <option value="bug_technique">Incident technique / Caméra</option>
                    <option value="suggestion">Suggestion d’amélioration</option>
                  </select>
                  <input
                    type="text"
                    value={claimSubject}
                    onChange={(e) => setClaimSubject(e.target.value)}
                    placeholder="Objet précis de votre dossier"
                    className="px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <textarea
                  rows={3}
                  value={claimDesc}
                  onChange={(e) => setClaimDesc(e.target.value)}
                  placeholder="Expliquez clairement la situation afin que le Service Client IA examine et arbitre votre requête..."
                  className="w-full p-3 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B] text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <button
                  type="button"
                  disabled={claimSubmitting || !claimSubject.trim() || !claimDesc.trim()}
                  onClick={handleSubmitClaim}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {claimSubmitting ? 'Arbitrage IA en cours...' : 'Soumettre au Service Client IA'}
                </button>
              </div>

              {/* Contestation d'une décision IA (AI Accountability Lab) */}
              <div className="p-4 rounded-xl border border-[#BFD9F2] dark:border-[#264366] bg-[#EBF3FA] dark:bg-[#162B44] space-y-3">
                <h4 className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  AEHS AI Accountability · Contester une décision ou note IA (Conservation du score initial)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={contestCourseInput}
                    onChange={(e) => setContestCourseInput(e.target.value)}
                    placeholder="Cours ou épreuve concernée"
                    className="px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                  <input
                    type="text"
                    value={contestScoreInput}
                    onChange={(e) => setContestScoreInput(e.target.value)}
                    placeholder="Score initial attribué (ex: 11/20)"
                    className="px-3 py-2 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={contestReasonInput}
                  onChange={(e) => setContestReasonInput(e.target.value)}
                  placeholder="Expliquez l'erreur technique ou de correction constatée..."
                  className="w-full p-2.5 text-xs rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <button
                  type="button"
                  disabled={!contestCourseInput.trim() || contestReasonInput.trim().length < 8}
                  onClick={async () => {
                    try {
                      const r = await fetch('/api/ai-contest', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          learnerName: life.learnerName,
                          courseName: contestCourseInput.trim(),
                          initialScore: contestScoreInput.trim() || 'Non précisé',
                          reason: contestReasonInput.trim(),
                        }),
                      });
                      const data = await r.json();
                      if (data.success && data.contest) {
                        setContestNotice(
                          `Contestation enregistrée (${data.contest.id}). L’IA ne statue jamais seule sur sa propre erreur.`
                        );
                        setContestCourseInput('');
                        setContestScoreInput('');
                        setContestReasonInput('');
                      }
                    } catch {
                      setContestNotice('Erreur réseau lors de l’envoi de la contestation.');
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
                >
                  Contester une décision IA
                </button>
                {contestNotice && (
                  <div className="text-xs font-semibold text-[#047857] dark:text-emerald-300">
                    {contestNotice}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-[#475569] dark:text-[#94A3B8]">
                  Historique de vos Dossiers ({claims.length})
                </h4>
                {claims.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{c.subject}</strong>
                      <span className="text-[#047857] dark:text-emerald-400 inline-flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {c.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{c.description}</p>
                    <div className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                      <strong>Décision Service Client IA :</strong> {c.aiResolution}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'engines' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {engines.map((eng) => (
                  <div
                    key={eng.id}
                    className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-1"
                  >
                    <div className="text-xs font-semibold text-[#047857] dark:text-emerald-400">
                      {eng.costTier}
                    </div>
                    <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{eng.name}</h4>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{eng.domain}</p>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Contrôle : {eng.accuracyGuard}</p>
                  </div>
                ))}
              </div>

              {freeTools.length > 0 && (
                <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Ambassadeur IA — Écosystème Libre & Gratuit Intégré
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {freeTools.map((ft, idx) => (
                      <div key={idx} className="text-xs text-[#475569] dark:text-[#94A3B8]">
                        <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{ft.name}</strong> — {ft.role} ({ft.access})
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30 space-y-2 text-xs">
                <div className="font-bold text-[#047857] dark:text-emerald-200 flex items-center justify-between gap-2">
                  <span>Santé Système & Stockage Hors-Ligne</span>
                  <span className="font-mono">
                    {healthStatus?.ok ? 'API Opérationnelle' : 'Vérification API...'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  <div>Moteurs IA enregistrés : <strong>{healthStatus?.enginesCount ?? engines.length}</strong></div>
                  <div>Passerelle Gemini : <strong>{healthStatus?.aiConfigured ? 'Active' : 'Mode Secours Déterministe'}</strong></div>
                  <div>Cache IndexedDB : <strong>{cacheStats ? `${formatFrenchCount(cacheStats.cachedStagesCount, 'palier')}, ${formatFrenchCount(cacheStats.cachedNotesCount, 'fiche')}` : 'Prêt'}</strong></div>
                </div>
              </div>

              {/* Chantier 8 : AEHS FinOps Intelligence & Observabilité Technique */}
              {observability && (
                <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                      AEHS FinOps & Observabilité Serveur (Gratuité 100% Maintenue)
                    </div>
                    <span className="font-mono text-[#475569] dark:text-[#94A3B8]">
                      Latence moy. : {observability.avgLatencyMs} ms
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-sans text-[#475569] dark:text-[#94A3B8]">Requêtes mesurées</div>
                      <div className="font-bold">{observability.totalRequests}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-sans text-[#475569] dark:text-[#94A3B8]">Erreurs HTTP</div>
                      <div className="font-bold">{observability.totalErrors}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-sans text-[#475569] dark:text-[#94A3B8]">Appels IA mesurés</div>
                      <div className="font-bold">{observability.aiCalls}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-sans text-[#475569] dark:text-[#94A3B8]">Factures Cloud API</div>
                      <div className="font-bold text-[#B45309] dark:text-amber-400">
                        {observability.externalProviderBilling.status}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    <strong>Estimations de soutenabilité (gratuité préservée) :</strong> 1k apprenants ~${observability.costScenariosUsdPerMonth.users1000}/m · 10k ~${observability.costScenariosUsdPerMonth.users10000}/m · 50k ~${observability.costScenariosUsdPerMonth.users50000}/m · 100k ~${observability.costScenariosUsdPerMonth.users100000}/m. {observability.externalProviderBilling.note}
                  </div>
                </div>
              )}

              <SyntheticAcademyQuickCard />
            </div>
          )}

          {tab === 'adaptatif' && (() => {
            const m = getAdaptiveMetricsSummary();
            const fmtDuration = (sec: number) => {
              if (sec <= 0) return '—';
              const min = Math.floor(sec / 60);
              const rem = sec % 60;
              return min > 0 ? `${min} min ${rem} s` : `${rem} s`;
            };
            const totalSat = m.satisfaction.trop_long + m.satisfaction.juste_bien + m.satisfaction.trop_rapide;
            return (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] p-4 space-y-1">
                  <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Validation de l’apprentissage adaptatif (indicateurs pilote)
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    Permet de comparer avant et après modification : une séance plus courte n’est validée que si la maîtrise durable reste élevée.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Temps moyen / séance</div>
                    <div className="text-lg font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                      {fmtDuration(m.avgSessionDurationSec)}
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      {m.sessionsCompleted} séance(s) validée(s)
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Taux de répétition</div>
                    <div className="text-lg font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-0.5">
                      {m.repetitionRatePct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      Mémoire au niveau du cours
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Taux de réussite (1er essai)</div>
                    <div className="text-lg font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-0.5">
                      {m.successRatePct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      {m.totalEvaluations} évaluation(s)
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Taux d’abandon</div>
                    <div className="text-lg font-mono font-bold text-[#B45309] dark:text-amber-400 tabular-nums mt-0.5">
                      {m.abandonmentRatePct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      {m.sessionsStarted} lancée(s)
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Maîtrise durable</div>
                    <div className="text-lg font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-0.5">
                      {m.durableMasteryPct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      Notions reprises avec succès
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Correction rapide vs IA</div>
                    <div className="text-lg font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                      {m.deterministicSharePct}% / {m.aiSharePct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      Économie IA estimée : ~{m.estimatedAiSavingsUsd.toFixed(3)} $
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Progression après remédiation</div>
                    <div className="text-lg font-mono font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-0.5">
                      {m.remediationImprovementPct}%
                    </div>
                    <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                      Utilisation tuteur IA : {m.tutorCalls}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#0B111B]">
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      Satisfaction sur la durée ({totalSat} retour{totalSat > 1 ? 's' : ''})
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 font-mono text-[11px] tabular-nums">
                      <span className="text-[#B45309] dark:text-amber-400">
                        Long : {m.satisfaction.trop_long}
                      </span>
                      <span className="text-[#047857] dark:text-emerald-400">
                        Bien : {m.satisfaction.juste_bien}
                      </span>
                      <span className="text-[#0F4C81] dark:text-[#38BDF8]">
                        Rapide : {m.satisfaction.trop_rapide}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'discipline' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-1">
                <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  Chapitre 9 · Procédure Contradictoire, Protection de l’Apprenant &amp; Droit au Recours
                </div>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  Un signal algorithmique seul ne suffit jamais à établir une faute : l’IA détecte et classe, mais toute décision sérieuse ou très grave est prise par un humain habilité après droit à la défense et voie d’appel distincte.
                </p>
              </div>
              {discNotice && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-200">
                  {discNotice}
                </div>
              )}
              {myCases.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]">
                  Aucun dossier d’enquête ou incident enregistré sur votre compte.
                </div>
              ) : (
                myCases.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{c.id} · Niveau {c.level}</span>
                      <span className="px-2 py-0.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-bold">{c.status}</span>
                    </div>
                    <div>{c.explanationToLearner || c.summary}</div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Présenter ma défense (≥ 15 caractères)"
                        value={discDefenseDrafts[c.id] || ''}
                        onChange={(e) => setDiscDefenseDrafts((p) => ({ ...p, [c.id]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 rounded bg-white dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const token = onRequestIdToken ? await onRequestIdToken() : null;
                          if (!token) return;
                          const r = await fetch('/api/discipline/defense', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({ caseId: c.id, defense: discDefenseDrafts[c.id] || '' }),
                          });
                          const d = await r.json();
                          setDiscNotice(d.success ? `Défense enregistrée sur ${c.id}.` : d.error);
                          await loadMyDisciplineCases();
                        }}
                        className="px-3 py-1.5 rounded bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer"
                      >
                        Envoyer défense
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Déposer un appel formel (≥ 15 caractères)"
                        value={discAppealDrafts[c.id] || ''}
                        onChange={(e) => setDiscAppealDrafts((p) => ({ ...p, [c.id]: e.target.value }))}
                        className="flex-1 px-3 py-1.5 rounded bg-white dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const token = onRequestIdToken ? await onRequestIdToken() : null;
                          if (!token) return;
                          const r = await fetch('/api/discipline/appeal', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({ caseId: c.id, defenseText: discAppealDrafts[c.id] || '' }),
                          });
                          const d = await r.json();
                          setDiscNotice(d.success ? `Appel ${d.appeal?.id} enregistré pour réexamen.` : d.error);
                          await loadMyDisciplineCases();
                        }}
                        className="px-3 py-1.5 rounded bg-[#0F172A] dark:bg-[#243146] text-white font-bold cursor-pointer"
                      >
                        Faire appel
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'tutor' && (() => {
            const activeDays = life.activeDateKeys?.length || 1;
            const totalFocusMin = Math.round((life.focusStats?.totalFocusSeconds || 0) / 60);
            const estimatedStudyHours = Math.max(
              Math.round((life.completedSessionIds.length * 0.5 + totalFocusMin / 60) * 10) / 10,
              0.5
            );
            const reviews = life.memoryReviews || [];
            const avgRetention =
              reviews.length > 0
                ? Math.round(
                    reviews.reduce((sum, r) => sum + (r.retentionScore ?? Math.min(100, (r.masteryLevel || 1) * 18)), 0) /
                      reviews.length
                  )
                : 75;
            const skillEntries = [
              { key: 'Langage & Expression', val: life.skills.langage },
              { key: 'Logique & Calcul', val: life.skills.logique },
              { key: 'Économie & Gestion', val: life.skills.economie },
              { key: 'Social & Citoyenneté', val: life.skills.social },
            ].sort((a, b) => a.val - b.val);
            const weakestSkills = skillEntries.slice(0, 2);

            const downloadTutorSummary = () => {
              const report = {
                generatedAtIso: new Date().toISOString(),
                learnerName: life.learnerName,
                realAgeYears: life.realAgeYears ?? life.age,
                minorProtected: Boolean(life.isMinorProtected),
                currentStage: currentStage.title,
                completedSessions: life.completedSessionIds.length,
                completedCourses: life.completedCourseIds.length,
                estimatedStudyHours,
                activeDaysCount: activeDays,
                averageSm2RetentionPct: avgRetention,
                xpPoints: life.xpPoints ?? 0,
                skills: life.skills,
                priorityFocusAreas: weakestSkills.map((s) => `${s.key} (${s.val}/100)`),
              };
              const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `rapport-tuteur-${(life.learnerName || 'eleve').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
              a.click();
              URL.revokeObjectURL(url);
            };

            return (
              <div className="space-y-5 text-xs">
                <div className="p-4 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Tableau de Bord Parent / Enseignant · {life.learnerName}</span>
                    </div>
                    <p className="text-[#475569] dark:text-[#94A3B8] mt-1">
                      {life.isMinorProtected
                        ? 'Protection Mineur Active : classements publics, pseudos et contacts sociaux externes bloqués.'
                        : `Suivi pédagogique transparent · Palier actif : ${currentStage.title}.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={downloadTutorSummary}
                    className="px-3.5 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exporter Bilan Tuteur</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                    <div className="text-[#475569] dark:text-[#94A3B8]">Temps d’étude estimé</div>
                    <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                      {estimatedStudyHours} h
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                    <div className="text-[#475569] dark:text-[#94A3B8]">Jours actifs</div>
                    <div className="font-mono text-lg font-bold text-[#047857] dark:text-emerald-400 tabular-nums mt-0.5">
                      {activeDays} j
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                    <div className="text-[#475569] dark:text-[#94A3B8]">Rétention SM-2</div>
                    <div className="font-mono text-lg font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums mt-0.5">
                      {avgRetention}%
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]">
                    <div className="text-[#475569] dark:text-[#94A3B8]">Séances / Cours</div>
                    <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
                      {life.completedSessionIds.length} / {life.completedCourseIds.length}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-2.5">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Progression par domaine de compétence
                    </div>
                    {skillEntries.map((sk) => (
                      <div key={sk.key} className="space-y-1">
                        <div className="flex justify-between font-mono text-[11px]">
                          <span>{sk.key}</span>
                          <span className="font-bold tabular-nums">{sk.val}/100</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#EFF3F8] dark:bg-[#182235] overflow-hidden">
                          <div
                            className="h-full bg-[#0F4C81] dark:bg-[#38BDF8]"
                            style={{ width: `${Math.max(4, sk.val)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-2.5">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Points d’attention &amp; Recommandations Tuteur
                    </div>
                    <ul className="space-y-1.5 text-[#475569] dark:text-[#94A3B8]">
                      {weakestSkills.map((w) => (
                        <li key={w.key}>
                          • Priorité de consolidation : <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{w.key}</strong> ({w.val}/100).
                        </li>
                      ))}
                      <li>
                        • Rythme recommandé : {life.studyCadence?.sessionsPerWeek || 4} séances de {life.studyCadence?.minutesPerSession || 30} min/semaine.
                      </li>
                      <li>
                        • Statut économie : 0 AEHS Coin (pré-monétisation sûre sans exposition financière).
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

const SyntheticAcademyQuickCard: React.FC = () => {
  const [audit, setAudit] = useState<SyntheticAuditSummary | null>(null);
  return (
    <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] p-4 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          Synthetic Academy · Audit qualité des questions (déterministe)
        </div>
        <button
          type="button"
          onClick={() => setAudit(runSyntheticAcademyAudit(16))}
          className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-semibold cursor-pointer"
        >
          Lancer l’audit synthétique
        </button>
      </div>
      {audit && (
        <div className="space-y-1.5 text-[11px]">
          <div className="font-mono">
            {audit.stagesScanned} niveaux · {audit.coursesScanned} cours · {audit.questionsScanned} questions · {audit.issuesFound.length} alerte(s)
          </div>
          <div className="text-[#475569] dark:text-[#94A3B8]">
            Distribution des bonnes réponses : A={audit.correctIndexDistribution[0] || 0} · B={audit.correctIndexDistribution[1] || 0} · C={audit.correctIndexDistribution[2] || 0} · D={audit.correctIndexDistribution[3] || 0}
          </div>
          {audit.issuesFound.slice(0, 5).map((iss, idx) => (
            <div key={idx} className="p-2 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
              <strong>[{iss.severity}] {iss.courseName} :</strong> {iss.detail} ({iss.questionSnippet})
            </div>
          ))}
          <div className="text-[10px] opacity-80">{audit.note}</div>
        </div>
      )}
    </div>
  );
};
