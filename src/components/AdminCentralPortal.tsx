import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowLeft,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Download,
  FileText,
  Gavel,
  History,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ADMIN_INSTITUTIONAL_RESPONSIBILITIES,
  ADMIN_TEAM_ROLE_LABELS,
  type AdminAuditEntry,
  type AdminTeamRole,
  type DisciplineCaseRecord,
  type DisciplineMeasureType,
  type DualApprovalRequest,
  type ReversibleCareerStatus,
  type ServerEntitlements,
} from '../config/aehsEconomy';
import { AiDiagnosticsPanel } from './AiDiagnosticsPanel';
import { AdminHrLabPanel } from './AdminHrLabPanel';
import { AdminGovernanceVotesPanel } from './AdminGovernanceVotesPanel';
import { AdminGovernanceExtendedPanel } from './AdminGovernanceExtendedPanel';
import { ADMIN_ORG_POSITIONS } from '../config/adminGovernancePositions';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { SafeLazyBoundary } from './SafeLazyBoundary';

const LazyAdminStudioPanel = lazyWithRetry(
  () => import('./AdminStudioPanel').then((m) => ({ default: m.AdminStudioPanel }))
);

interface AdminCentralPortalProps {
  isAuthenticated: boolean;
  userEmail: string;
  entitlements: ServerEntitlements;
  inviteTokenFromUrl: string;
  authLoading?: boolean;
  authError?: string | null;
  entitlementsLoading?: boolean;
  entitlementsError?: string | null;
  onSignInGoogle: () => void;
  onRetryEntitlements?: () => void;
  onSignOut?: () => void;
  onRequestIdToken: (forceRefresh?: boolean) => Promise<string | null>;
  onOpenEconomyDashboard: () => void;
  onExitPortal: () => void;
}

type PortalTab =
  | 'responsibilities'
  | 'org_bureau_recruitment'
  | 'votes_novel'
  | 'approvals'
  | 'discipline'
  | 'evolution'
  | 'careers_partners'
  | 'hr_lab'
  | 'audit_ops'
  | 'ai_diagnostics'
  | 'studio_governance';

const REVERSIBLE_STATUSES: ReversibleCareerStatus[] = [
  'Actif',
  'À réévaluer',
  'Probation',
  'Suspendu',
  'Rétrogradé',
  'Révoqué',
];

export const AdminCentralPortal: React.FC<AdminCentralPortalProps> = ({
  isAuthenticated,
  userEmail,
  entitlements,
  inviteTokenFromUrl,
  authLoading = false,
  authError = null,
  entitlementsLoading = false,
  entitlementsError = null,
  onSignInGoogle,
  onRetryEntitlements,
  onSignOut,
  onRequestIdToken,
  onOpenEconomyDashboard,
  onExitPortal,
}) => {
  const [tab, setTab] = useState<PortalTab>('responsibilities');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // MFA / Reauth attestation state for critical operations (Ch. 8.5 & 8.7)
  const [mfaConfirmed, setMfaConfirmed] = useState(true);
  const [reauthConfirmed, setReauthConfirmed] = useState(true);

  // Invite acceptance state
  const [inviteTokenInput, setInviteTokenInput] = useState(inviteTokenFromUrl);
  const [acceptMfaCheck, setAcceptMfaCheck] = useState(false);
  const [acceptBusy, setAcceptBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (inviteTokenFromUrl) {
      setInviteTokenInput(inviteTokenFromUrl);
    }
  }, [inviteTokenFromUrl]);

  const extractClientInviteToken = (raw: string): string => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return '';
    const urlMatch = trimmed.match(/[?&]invite=([^&#\s]+)/i);
    if (urlMatch?.[1]) {
      try {
        return decodeURIComponent(urlMatch[1]).trim().replace(/\s+/g, '');
      } catch {
        return urlMatch[1].trim().replace(/\s+/g, '');
      }
    }
    const inlineMatch = trimmed.match(/AEHS-INV-[a-fA-F0-9]+/i);
    if (inlineMatch?.[0]) return inlineMatch[0].trim();
    return trimmed.replace(/\s+/g, '');
  };

  const normalizedClientInvite = extractClientInviteToken(inviteTokenInput);
  const inviteHexLength = normalizedClientInvite.toUpperCase().startsWith('AEHS-INV-')
    ? normalizedClientInvite.slice(9).length
    : 0;
  const isClientInviteIncomplete =
    normalizedClientInvite.length > 0 &&
    !/^AEHS-INV-[a-f0-9]{32}$/i.test(normalizedClientInvite);

  // Data collections
  const [teamMembers, setTeamMembers] = useState<
    Array<{
      email: string;
      displayName: string;
      role: AdminTeamRole;
      active: boolean;
      status?: string;
      seatType?: 'permanent' | 'non_permanent';
      seatOrder?: number;
      voteWeight?: number;
    }>
  >([]);
  const [approvals, setApprovals] = useState<DualApprovalRequest[]>([]);
  const [disciplineCases, setDisciplineCases] = useState<DisciplineCaseRecord[]>([]);
  const [courseVersions, setCourseVersions] = useState<Array<Record<string, any>>>([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState<Array<Record<string, any>>>([]);
  const [careers, setCareers] = useState<Array<Record<string, any>>>([]);
  const [sponsors, setSponsors] = useState<Array<Record<string, any>>>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditOffset, setAuditOffset] = useState(0);
  const [observability, setObservability] = useState<Record<string, any> | null>(null);
  const [migrationStatus, setMigrationStatus] = useState<Record<string, any> | null>(null);

  // Form states
  const [invEmail, setInvEmail] = useState('');
  const [invName, setInvName] = useState('');
  const [invRole, setInvRole] = useState<Exclude<AdminTeamRole, 'super_admin'>>('operations_director');
  const [lastCreatedInvite, setLastCreatedInvite] = useState<{
    token: string;
    email: string;
    persistedToCloud?: boolean;
  } | null>(null);

  const [dapType, setDapType] = useState<DualApprovalRequest['actionType']>('update_emission_rules');
  const [dapTitle, setDapTitle] = useState('');
  const [dapReason, setDapReason] = useState('');

  const [newCaseEmail, setNewCaseEmail] = useState('');
  const [newCaseLabel, setNewCaseLabel] = useState('');
  const [newCaseLevel, setNewCaseLevel] = useState<1 | 2 | 3>(2);
  const [newCaseSummary, setNewCaseSummary] = useState('');
  const [caseRationales, setCaseRationales] = useState<Record<string, string>>({});
  const [caseMeasures, setCaseMeasures] = useState<Record<string, DisciplineMeasureType>>({});
  const [appealNotes, setAppealNotes] = useState<Record<string, string>>({});

  const [careerReasons, setCareerReasons] = useState<Record<string, string>>({});
  const [careerTargets, setCareerTargets] = useState<Record<string, ReversibleCareerStatus>>({});
  const [partnerOrg, setPartnerOrg] = useState('');
  const [partnerDomain, setPartnerDomain] = useState('Bourses & Concours');
  const [partnerBudget, setPartnerBudget] = useState(500);
  const [partnerNonInterference, setPartnerNonInterference] = useState(true);

  const authHeaders = useCallback(async (forceRefresh = false) => {
    const token = await onRequestIdToken(forceRefresh);
    if (!token) return null;
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    if (mfaConfirmed) h['x-aehs-mfa-confirmed'] = 'true';
    if (reauthConfirmed) h['x-aehs-reauth-ts'] = new Date().toISOString();
    return h;
  }, [mfaConfirmed, onRequestIdToken, reauthConfirmed]);

  const loadAllPortalData = useCallback(async (isRetry = false) => {
    if (!entitlements.canAccessAdminDashboard) return;
    setLoading(true);
    try {
      const headers = await authHeaders(isRetry);
      if (!headers) return;

      const [ovRes, appRes, discRes, evoRes, kcRes, carRes, partRes, audRes, obsRes, migRes] =
        await Promise.all([
          fetch('/api/admin/economy/overview', { headers, cache: 'no-store' }),
          fetch('/api/admin/approvals', { headers, cache: 'no-store' }),
          fetch('/api/admin/discipline/cases', { headers, cache: 'no-store' }),
          fetch('/api/evolution/overview', { cache: 'no-store' }),
          fetch('/api/knowledge/overview', { headers, cache: 'no-store' }),
          fetch('/api/careers/overview', { headers, cache: 'no-store' }),
          fetch('/api/partners/overview', { cache: 'no-store' }),
          fetch(`/api/admin/audit?offset=${auditOffset}&limit=50`, { headers, cache: 'no-store' }),
          fetch('/api/observability-summary', { cache: 'no-store' }),
          fetch('/api/admin/migrations/status', { headers, cache: 'no-store' }),
        ]);

      // Single automatic retry with forced ID token refresh if the server rejected a stale token
      if (!isRetry && (ovRes.status === 401 || appRes.status === 401 || audRes.status === 401)) {
        await loadAllPortalData(true);
        return;
      }

      if (ovRes.ok) {
        const d = await ovRes.json();
        setTeamMembers(Array.isArray(d.teamMembers) ? d.teamMembers : []);
      }
      if (appRes.ok) {
        const d = await appRes.json();
        setApprovals(Array.isArray(d.approvals) ? d.approvals : []);
      }
      if (discRes.ok) {
        const d = await discRes.json();
        setDisciplineCases(Array.isArray(d.cases) ? d.cases : []);
      }
      if (evoRes.ok) {
        const d = await evoRes.json();
        setCourseVersions(Array.isArray(d.courseVersions) ? d.courseVersions : []);
      }
      if (kcRes.ok) {
        const d = await kcRes.json();
        setKnowledgeDocs(Array.isArray(d.documents) ? d.documents : []);
      }
      if (carRes.ok) {
        const d = await carRes.json();
        setCareers(Array.isArray(d.assignments) ? d.assignments : []);
      }
      if (partRes.ok) {
        const d = await partRes.json();
        setSponsors(Array.isArray(d.sponsors) ? d.sponsors : []);
      }
      if (audRes.ok) {
        const d = await audRes.json();
        setAuditLogs(Array.isArray(d.logs) ? d.logs : []);
        setAuditTotal(Number(d.totalArchivedCount || 0));
      }
      if (obsRes.ok) {
        const d = await obsRes.json();
        setObservability(d);
      }
      if (migRes.ok) {
        const d = await migRes.json();
        setMigrationStatus(d);
      }
    } catch {
      setFeedback({ kind: 'err', text: 'Erreur lors du chargement des données d’administration.' });
    } finally {
      setLoading(false);
    }
  }, [auditOffset, authHeaders, entitlements.canAccessAdminDashboard]);

  useEffect(() => {
    void loadAllPortalData();
  }, [loadAllPortalData]);

  const copyTextWithToast = async (key: string, text: string) => {
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setFeedback({ kind: 'err', text: 'Copie automatique impossible — sélectionnez et copiez le texte manuellement.' });
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const cleaned = extractClientInviteToken(inviteTokenInput);
    if (!cleaned) {
      setFeedback({ kind: 'err', text: 'Veuillez coller votre code ou lien d’invitation.' });
      return;
    }
    if (!/^AEHS-INV-[a-f0-9]{32}$/i.test(cleaned)) {
      const len = cleaned.toUpperCase().startsWith('AEHS-INV-') ? cleaned.slice(9).length : 0;
      setFeedback({
        kind: 'err',
        text: `Code ou lien d’invitation incomplet${len ? ` (${len}/32 caractères après AEHS-INV-)` : ''}. Demandez au Super Administrateur de renvoyer le lien complet.`,
      });
      return;
    }
    if (!acceptMfaCheck) {
      setFeedback({
        kind: 'err',
        text: 'Veuillez cocher la case de certification MFA / passkey avant de continuer.',
      });
      return;
    }
    setAcceptBusy(true);
    try {
      let headers = await authHeaders(false);
      if (!headers) {
        setFeedback({ kind: 'err', text: 'Connectez-vous d’abord avec votre compte Google vérifié.' });
        return;
      }
      let resp = await fetch('/api/admin/team/accept-invite', {
        method: 'POST',
        headers,
        body: JSON.stringify({ token: cleaned, mfaEnrolled: acceptMfaCheck }),
      });
      if (resp.status === 401) {
        headers = await authHeaders(true);
        if (headers) {
          resp = await fetch('/api/admin/team/accept-invite', {
            method: 'POST',
            headers,
            body: JSON.stringify({ token: cleaned, mfaEnrolled: acceptMfaCheck }),
          });
        }
      }
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setFeedback({ kind: 'err', text: data.error || 'Refus d’acceptation de l’invitation.' });
        return;
      }
      setFeedback({
        kind: 'ok',
        text: data.message || 'Invitation acceptée ! Activation finale requise par le Super Administrateur.',
      });
      onRetryEntitlements?.();
    } catch {
      setFeedback({ kind: 'err', text: 'Erreur réseau pendant l’acceptation. Vérifiez votre connexion et réessayez.' });
    } finally {
      setAcceptBusy(false);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLastCreatedInvite(null);
    const headers = await authHeaders();
    if (!headers) return;
    const invitedEmailSnapshot = invEmail.trim().toLowerCase();
    const resp = await fetch('/api/admin/team/invite', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: invitedEmailSnapshot,
        displayName: invName.trim(),
        role: invRole,
        mfaConfirmed,
        reason: `Invitation portail central (${invRole})`,
      }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setFeedback({ kind: 'err', text: data.error || 'Création de l’invitation refusée.' });
      return;
    }
    if (data.oneTimeInviteToken) {
      setLastCreatedInvite({
        token: data.oneTimeInviteToken,
        email: invitedEmailSnapshot,
        persistedToCloud: data.persistedToCloud === true,
      });
    }
    setInvEmail('');
    setInvName('');
    setFeedback({
      kind: 'ok',
      text: data.persistedToCloud
        ? 'Invitation nominative créée et sauvegardée dans le cloud (valable 72h sur tous les serveurs).'
        : 'Invitation nominative créée. Transmettez le lien complet au destinataire.',
    });
    await loadAllPortalData();
  };

  const postAction = async (url: string, body: Record<string, unknown>, okMsg: string) => {
    setFeedback(null);
    const headers = await authHeaders();
    if (!headers) {
      setFeedback({ kind: 'err', text: 'Jeton Google introuvable.' });
      return false;
    }
    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...body, mfaConfirmed }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.success) {
      setFeedback({ kind: 'err', text: data.error || 'Opération refusée par le serveur.' });
      return false;
    }
    setFeedback({ kind: 'ok', text: okMsg });
    await loadAllPortalData();
    return true;
  };

  const handleDownloadAuditCsv = async () => {
    const headers = await authHeaders();
    if (!headers) return;
    const resp = await fetch('/api/admin/audit?format=csv', { headers });
    if (!resp.ok) {
      setFeedback({ kind: 'err', text: 'Export CSV refusé (permission export_audit requise).' });
      return;
    }
    const csv = await resp.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aehs-audit-archive-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500 selection:text-black">
      {/* Dynamic Ambient Background Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse delay-2000" />
      </div>

      {/* Top Navigation / Command Center Bar */}
      <header className="sticky top-0 z-40 backdrop-blur-2xl bg-slate-900/80 border-b border-slate-800/80 px-4 sm:px-8 py-4 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 p-0.5 shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-cyan-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                  AEHS — Central Command &amp; Governance
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> 21st Century OS
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Espace sécurisé isolée · RBAC 10 responsabilités · Zéro auto-inscription · MFA &amp; Double Validation Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {entitlements.canAccessAdminDashboard && (
              <button
                type="button"
                onClick={onOpenEconomyDashboard}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 hover:from-cyan-500/30 hover:to-indigo-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-2 shadow-lg shadow-cyan-500/10 transition-all cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" /> Gouvernance Économique &amp; Caps
              </button>
            )}
            <button
              type="button"
              onClick={onExitPortal}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Quitter l’administration
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6 relative z-10">
        {feedback && (
          <div
            className={`rounded-2xl px-5 py-4 text-xs font-bold flex items-center gap-3 backdrop-blur-xl border shadow-2xl animate-fade-in ${
              feedback.kind === 'ok'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
            )}
            <span className="flex-1">{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-white text-base font-bold cursor-pointer"
            >
              ×
            </button>
          </div>
        )}

        {/* Gate 1: Signed out */}
        {!isAuthenticated ? (
          <div className="max-w-md mx-auto mt-16 backdrop-blur-2xl bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 mx-auto flex items-center justify-center text-cyan-400 shadow-xl">
              <Lock className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-white">Authentification Sécurisée Requise</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ce portail de commandement exige une accréditation Super Admin ou rôle délégué avec vérification cryptographique côté serveur.
              </p>
            </div>
            {authError && (
              <div className="rounded-xl bg-rose-950/70 border border-rose-500/40 px-4 py-3 text-left text-xs text-rose-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}
            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-60 disabled:cursor-wait text-slate-950 text-xs font-black tracking-wide uppercase shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
            >
              {authLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Connexion Google en cours...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" /> S’authentifier avec Google (MFA)
                </>
              )}
            </button>
          </div>
        ) : entitlementsLoading && !entitlements.canAccessAdminDashboard ? (
          <div className="max-w-md mx-auto mt-16 backdrop-blur-2xl bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 mx-auto flex items-center justify-center text-cyan-400">
              <RefreshCw className="w-7 h-7 animate-spin" />
            </div>
            <h2 className="text-base font-black text-white">Vérification sécurisée en cours...</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Contrôle cryptographique des accréditations pour <span className="text-slate-200 font-semibold">{userEmail}</span>.
            </p>
          </div>
        ) : !entitlements.canAccessAdminDashboard ? (
          <div className="max-w-lg mx-auto mt-16 backdrop-blur-2xl bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-6">
            <div className="flex items-center gap-3 text-rose-400">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-white">
                  {entitlementsError
                    ? `Vérification temporairement interrompue (${userEmail})`
                    : `Accès non activé (${userEmail})`}
                </h2>
                <p className="text-xs text-slate-400">
                  {entitlementsError
                    ? 'Une erreur réseau ou de jeton a empêché la confirmation serveur de vos droits.'
                    : 'Votre compte ne possède pas de rôle administrateur actif.'}
                </p>
              </div>
            </div>

            {entitlementsError && (
              <div className="rounded-xl bg-amber-950/60 border border-amber-500/40 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{entitlementsError}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              {onRetryEntitlements && (
                <button
                  type="button"
                  onClick={onRetryEntitlements}
                  disabled={entitlementsLoading}
                  className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${entitlementsLoading ? 'animate-spin' : ''}`} />
                  Réessayer la vérification
                </button>
              )}
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoading}
                className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-cyan-400" />
                {authLoading ? 'Ouverture...' : 'Changer de compte Google'}
              </button>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Déconnexion
                </button>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-800">
              <p className="text-xs text-slate-300">
                Vous possédez un jeton d’invitation nominatif ? Saisissez-le ci-dessous pour l’activer :
              </p>
              <form onSubmit={handleAcceptInvite} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Collez le code AEHS-INV-... ou le lien complet"
                  value={inviteTokenInput}
                  onChange={(e) => setInviteTokenInput(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl bg-slate-950 border text-xs font-mono text-cyan-300 focus:outline-none ${
                    isClientInviteIncomplete
                      ? 'border-amber-500/70 focus:border-amber-400'
                      : 'border-slate-800 focus:border-cyan-500'
                  }`}
                />
                {isClientInviteIncomplete && (
                  <p className="text-[11px] text-amber-300 bg-amber-950/50 border border-amber-500/30 rounded-xl px-3 py-2">
                    Attention : ce code semble incomplet
                    {inviteHexLength > 0 ? ` (${inviteHexLength}/32 caractères après AEHS-INV-)` : ''}.
                    Demandez au Super Administrateur de copier et renvoyer le lien complet.
                  </p>
                )}
                <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptMfaCheck}
                    onChange={(e) => setAcceptMfaCheck(e.target.checked)}
                    className="mt-1 rounded border-slate-700 bg-slate-950 text-cyan-500"
                  />
                  <span>Je certifie l’activation de ma double authentification (MFA / passkey).</span>
                </label>
                <button
                  type="submit"
                  disabled={acceptBusy}
                  className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 text-xs font-black uppercase tracking-wider shadow-lg shadow-cyan-500/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  {acceptBusy && <RefreshCw className="w-4 h-4 animate-spin" />}
                  {acceptBusy ? 'Vérification en cours...' : 'Activer mon accréditation admin'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <>
            {/* Executive Status Banner */}
            <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl flex flex-wrap items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/20 font-black text-lg">
                  SA
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">{userEmail}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                      {entitlements.teamRole ? ADMIN_TEAM_ROLE_LABELS[entitlements.teamRole] : 'Super Administrateur'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Permissions actives : <span className="font-mono text-slate-300">{(entitlements.adminPermissions || []).join(' · ')}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3 bg-slate-950/80 border border-slate-800/80 px-4 py-2 rounded-2xl">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={mfaConfirmed}
                      onChange={(e) => setMfaConfirmed(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-cyan-500"
                    />
                    <span>MFA Vérifié</span>
                  </label>
                  <div className="w-px h-4 bg-slate-800" />
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reauthConfirmed}
                      onChange={(e) => setReauthConfirmed(e.target.checked)}
                      className="rounded border-slate-700 bg-slate-900 text-cyan-500"
                    />
                    <span>Réauth Récente</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setTab('ai_diagnostics')}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition-all cursor-pointer shadow-lg ${
                    tab === 'ai_diagnostics'
                      ? 'bg-cyan-500 text-slate-950 shadow-cyan-500/25'
                      : 'bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300'
                  }`}
                >
                  <Cpu className="w-4 h-4" /> Diagnostic IA &amp; Tests
                </button>

                <button
                  type="button"
                  onClick={() => void loadAllPortalData()}
                  className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold flex items-center gap-2 text-slate-200 transition-all cursor-pointer shadow-lg"
                >
                  <RefreshCw className={`w-4 h-4 text-cyan-400 ${loading ? 'animate-spin' : ''}`} /> Synchroniser
                </button>
              </div>
            </div>

            {/* Responsive Wrapped Tab Bar — all admin tabs immediately visible on mobile and desktop */}
            <div className="flex flex-wrap items-center gap-2 pb-1">
              {(
                [
                  { id: 'responsibilities', label: '10 Responsabilités & Équipe', Icon: Users },
                  { id: 'org_bureau_recruitment', label: 'Bureau, Postes, Recrutement & Contrôle', Icon: ShieldCheck },
                  { id: 'votes_novel', label: 'Votes & Concours IA', Icon: Sparkles },
                  { id: 'ai_diagnostics', label: 'Diagnostic IA (3 moteurs)', Icon: Cpu },
                  { id: 'studio_governance', label: 'Studio Gouvernance & Perf', Icon: SlidersHorizontal },
                  { id: 'approvals', label: 'Double Validation', Icon: ShieldCheck },
                  { id: 'discipline', label: 'Discipline & Recours', Icon: Gavel },
                  { id: 'evolution', label: 'Évolution Cours & Knowledge', Icon: BookOpen },
                  { id: 'careers_partners', label: 'Carrières & Partenaires', Icon: Briefcase },
                  { id: 'hr_lab', label: 'Labo RH (81)', Icon: Users },
                  { id: 'audit_ops', label: 'Audit, Observabilité & Migrations', Icon: Database },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-4 py-2.5 rounded-2xl text-xs font-black tracking-wide flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer border ${
                    tab === id
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 border-cyan-400 shadow-xl shadow-cyan-500/25'
                      : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-slate-800/80'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${tab === id ? 'text-slate-950' : 'text-cyan-400'}`} /> {label}
                </button>
              ))}
            </div>

            {/* TAB 1: 10 RESPONSIBILITIES & TEAM */}
            {tab === 'responsibilities' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
                {/* 10 Responsibilities */}
                <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      <span>Dix responsabilités institutionnelles (Ch. 8.3)</span>
                    </h2>
                    <span className="text-xs font-mono text-cyan-400">Séparation des pouvoirs</span>
                  </div>
                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2 custom-scrollbar">
                    {ADMIN_INSTITUTIONAL_RESPONSIBILITIES.map((r) => (
                      <div
                        key={r.order}
                        className="rounded-2xl bg-slate-950/80 border border-slate-800/80 p-4 text-xs space-y-1.5 hover:border-slate-700 transition-all"
                      >
                        <div className="font-extrabold text-white flex items-center justify-between">
                          <span>{r.order}. {r.title}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300">Actif</span>
                        </div>
                        <div className="text-slate-300 leading-relaxed">{r.mission}</div>
                        <div className="text-[11px] font-medium text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-xl">
                          Limite : {r.essentialLimits}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team & Invite Management */}
                <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-white flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-cyan-400" />
                      <span>Gestion des accès &amp; invitations (Ch. 8.4)</span>
                    </h2>
                    <span className="text-xs font-mono text-slate-400">{teamMembers.length} collaborateur(s)</span>
                  </div>

                  {entitlements.adminPermissions?.includes('manage_team') || entitlements.isSuperAdmin ? (
                    <form onSubmit={handleInviteSubmit} className="space-y-3 text-xs bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
                      <div className="font-bold text-slate-200">Émettre une invitation nominative sécurisée</div>
                      <input
                        type="email"
                        required
                        placeholder="Courriel Google vérifié du collaborateur"
                        value={invEmail}
                        onChange={(e) => setInvEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Nom complet"
                          value={invName}
                          onChange={(e) => setInvName(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                        <select
                          value={invRole}
                          onChange={(e) => setInvRole(e.target.value as Exclude<AdminTeamRole, 'super_admin'>)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-cyan-500"
                        >
                          <optgroup label="Bureau d’Administration & Cadres Permanents">
                            {Object.values(ADMIN_ORG_POSITIONS)
                              .filter((p) => p.role !== 'super_admin' && p.seatCategory === 'permanent')
                              .map((p) => (
                                <option key={p.role} value={p.role}>
                                  {p.title}{p.isBureauMember ? ' [Bureau]' : ''}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Postes Non Permanents, Assistants & Collaborateurs">
                            {Object.values(ADMIN_ORG_POSITIONS)
                              .filter((p) => p.seatCategory === 'non_permanent')
                              .map((p) => (
                                <option key={p.role} value={p.role}>
                                  {p.title} [Non Permanent]
                                </option>
                              ))}
                          </optgroup>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-cyan-500/20"
                      >
                        Générer un jeton unique (72h)
                      </button>

                      {lastCreatedInvite && (
                        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 p-3.5 space-y-2.5 animate-fade-in">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-emerald-300 text-[11px]">
                              Invitation générée (valable 72h)
                            </span>
                            {lastCreatedInvite.persistedToCloud && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                Synchronisée cloud
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-emerald-100/90">
                            Destinataire exact : <span className="font-mono font-bold">{lastCreatedInvite.email}</span>
                          </p>
                          <div className="space-y-1.5">
                            <div className="text-[10px] text-emerald-300/80 uppercase font-bold">Lien complet à envoyer :</div>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 break-all text-[10px] font-mono text-emerald-200 bg-slate-950 p-2 rounded-lg border border-emerald-900 select-all">
                                {`${window.location.origin}/?portal=admin&invite=${lastCreatedInvite.token}`}
                              </code>
                              <button
                                type="button"
                                onClick={() =>
                                  void copyTextWithToast(
                                    'link',
                                    `${window.location.origin}/?portal=admin&invite=${lastCreatedInvite.token}`
                                  )
                                }
                                className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Copy className="w-3.5 h-3.5" /> {copiedKey === 'link' ? 'Copié' : 'Lien'}
                              </button>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <div className="text-[10px] text-emerald-300/80 uppercase font-bold">Code brut (32 caractères après AEHS-INV-) :</div>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 break-all text-[10px] font-mono text-emerald-200 bg-slate-950 p-2 rounded-lg border border-emerald-900 select-all">
                                {lastCreatedInvite.token}
                              </code>
                              <button
                                type="button"
                                onClick={() => void copyTextWithToast('code', lastCreatedInvite.token)}
                                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-200 border border-emerald-700/60 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Copy className="w-3.5 h-3.5" /> {copiedKey === 'code' ? 'Copié' : 'Code'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </form>
                  ) : (
                    <p className="text-xs text-slate-400">Permission manage_team requise pour émettre des invitations.</p>
                  )}

                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-slate-300">Équipe enregistrée</h3>
                    {teamMembers.length === 0 ? (
                      <div className="text-xs text-slate-500 py-6 text-center bg-slate-950/40 rounded-2xl border border-slate-800">
                        Aucun collaborateur délégué enregistré.
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                        {teamMembers.map((m) => {
                          const statusLabel = m.active
                            ? 'Actif'
                            : m.status === 'pending_super_admin_activation'
                            ? 'À activer (MFA OK)'
                            : m.status === 'pending_invite'
                            ? 'En attente d’acceptation'
                            : m.status || 'En attente';
                          return (
                            <div
                              key={m.email}
                              className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3"
                            >
                              <div className="space-y-0.5 min-w-0 flex-1">
                                <div className="font-bold text-white truncate">{m.displayName || m.email}</div>
                                <div className="text-slate-400 font-mono text-[11px] truncate">{m.email}</div>
                                <div className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase font-bold tracking-wider">
                                  <span className="text-cyan-400">{ADMIN_TEAM_ROLE_LABELS[m.role] || m.role}</span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full border ${
                                      (m.seatType || 'permanent') === 'permanent'
                                        ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                    }`}
                                  >
                                    {(m.seatType || 'permanent') === 'permanent' ? 'Permanent' : 'Non permanent'} · Poids {m.voteWeight ?? 10}
                                  </span>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                                    m.active
                                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                      : m.status === 'pending_super_admin_activation'
                                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                  }`}
                                >
                                  {statusLabel}
                                </span>
                                {entitlements.isSuperAdmin && !m.active && m.status === 'pending_super_admin_activation' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void postAction(
                                        '/api/admin/team/activate',
                                        { email: m.email, reason: 'Activation finale Super Administrateur.' },
                                        `Compte ${m.email} activé avec succès.`
                                      )
                                    }
                                    className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black uppercase cursor-pointer"
                                  >
                                    Activer
                                  </button>
                                )}
                                {entitlements.isSuperAdmin && m.role !== 'super_admin' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void postAction(
                                        '/api/admin/team/revoke',
                                        { email: m.email, reason: 'Révocation depuis le portail central.' },
                                        `Accès révoqués pour ${m.email}.`
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[10px] font-bold cursor-pointer"
                                  >
                                    Révoquer
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1B: WEIGHTED GOVERNANCE VOTES & AI NOVEL COMPETITIONS */}
            {tab === 'votes_novel' && (
              <AdminGovernanceVotesPanel
                isSuperAdmin={Boolean(entitlements.isSuperAdmin)}
                userEmail={userEmail}
                onRequestIdToken={onRequestIdToken}
              />
            )}

            {/* TAB 2: DUAL APPROVALS */}
            {tab === 'approvals' && (
              <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-black text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-cyan-400" />
                      <span>Double Validation &amp; Opérations Critiques (Ch. 8.7)</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Toute modification sensible de règles ou de registre exige une validation par deux personnes distinctes.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200">Initier une demande critique</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const ok = await postAction(
                          '/api/admin/approvals',
                          { actionType: dapType, title: dapTitle.trim(), payload: { reason: dapReason.trim() } },
                          'Demande critique soumise pour double validation.'
                        );
                        if (ok) {
                          setDapTitle('');
                          setDapReason('');
                        }
                      }}
                      className="space-y-3 text-xs"
                    >
                      <select
                        value={dapType}
                        onChange={(e) => setDapType(e.target.value as DualApprovalRequest['actionType'])}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                      >
                        <option value="update_emission_rules">Modification des règles d’émission</option>
                        <option value="open_withdrawals">Ouverture des retraits financiers</option>
                        <option value="revoke_admin">Révocation d’un administrateur</option>
                        <option value="modify_sensitive_registry">Modification d’un registre sensible</option>
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Intitulé de l’opération"
                        value={dapTitle}
                        onChange={(e) => setDapTitle(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                      />
                      <textarea
                        required
                        rows={3}
                        placeholder="Justification institutionnelle détaillée (≥ 8 caractères)"
                        value={dapReason}
                        onChange={(e) => setDapReason(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 resize-none"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-500/20"
                      >
                        Soumettre pour double validation
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-xs font-bold text-slate-300">File d’attente des approbations ({approvals.length})</h3>
                    {approvals.length === 0 ? (
                      <div className="text-xs text-slate-500 py-12 text-center bg-slate-950/40 rounded-2xl border border-slate-800">
                        Aucune demande critique en attente.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {approvals.map((ap) => (
                          <div key={ap.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 text-xs space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="font-bold text-white text-sm">{ap.title}</div>
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/30">
                                {ap.status}
                              </span>
                            </div>
                            <div className="text-slate-400">
                              Demandé par <span className="text-slate-200 font-mono">{ap.requestedByEmail}</span> ({ap.actionType})
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                              <span className="text-[11px] text-slate-400">Statut : {ap.status}</span>
                              {ap.status === 'pending_second_approver' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void postAction(
                                      `/api/admin/approvals/${ap.id}/decide`,
                                      { decision: 'approve', note: 'Approuvé par seconde autorité habilitée.' },
                                      'Opération validée par double approbation.'
                                    )
                                  }
                                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                                >
                                  Approuver cette opération
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DISCIPLINE & APPEALS */}
            {tab === 'discipline' && (
              <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Gavel className="w-5 h-5 text-cyan-400" />
                    <span>Système Disciplinaire &amp; Enquêtes (Ch. 9)</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    L’IA détecte et analyse, mais une personne habilitée prend la décision motivée finale.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200">Ouvrir un dossier contradictoire</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const ok = await postAction(
                          '/api/admin/discipline/cases',
                          {
                            subjectLabel: newCaseLabel.trim(),
                            subjectEmail: newCaseEmail.trim(),
                            level: newCaseLevel,
                            category: 'suspected_fraud',
                            summary: newCaseSummary.trim(),
                            evidenceNote: 'Enregistré via le portail central d’administration.',
                            explanationToLearner: 'Explication transmise à l’apprenant avec possibilité de défense.',
                          },
                          'Dossier disciplinaire unique ouvert.'
                        );
                        if (ok) {
                          setNewCaseEmail('');
                          setNewCaseLabel('');
                          setNewCaseSummary('');
                        }
                      }}
                      className="space-y-3 text-xs"
                    >
                      <input
                        type="email"
                        placeholder="Courriel apprenant concerné"
                        value={newCaseEmail}
                        onChange={(e) => setNewCaseEmail(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Nom ou libellé de l’incident"
                        value={newCaseLabel}
                        onChange={(e) => setNewCaseLabel(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                      />
                      <select
                        value={newCaseLevel}
                        onChange={(e) => setNewCaseLevel(Number(e.target.value) as 1 | 2 | 3)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                      >
                        <option value={1}>Niveau 1 — Pédagogique (remédiation)</option>
                        <option value={2}>Niveau 2 — Sérieux (enquête &amp; revue humaine)</option>
                        <option value={3}>Niveau 3 — Très grave (mesure conservatoire)</option>
                      </select>
                      <textarea
                        required
                        rows={3}
                        placeholder="Résumé des faits et preuves constatées"
                        value={newCaseSummary}
                        onChange={(e) => setNewCaseSummary(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 resize-none"
                      />
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-500/20"
                      >
                        Ouvrir le dossier unique
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-2 space-y-4">
                    <h3 className="text-xs font-bold text-slate-300">Dossiers actifs ({disciplineCases.length})</h3>
                    {disciplineCases.length === 0 ? (
                      <div className="text-xs text-slate-500 py-12 text-center bg-slate-950/40 rounded-2xl border border-slate-800">
                        Aucun dossier disciplinaire actif.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {disciplineCases.map((c) => (
                          <div key={c.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 text-xs space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="font-bold text-white text-sm">
                                {c.id} · {c.subjectLabel}
                              </div>
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                                {c.status}
                              </span>
                            </div>
                            <div className="text-slate-300">{c.summary}</div>
                            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800">
                              <input
                                type="text"
                                placeholder="Motivation humaine obligatoire (≥ 10 car.)"
                                value={caseRationales[c.id] || ''}
                                onChange={(e) => setCaseRationales({ ...caseRationales, [c.id]: e.target.value })}
                                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                              />
                              <select
                                value={caseMeasures[c.id] || 'avertissement'}
                                onChange={(e) =>
                                  setCaseMeasures({ ...caseMeasures, [c.id]: e.target.value as DisciplineMeasureType })
                                }
                                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                              >
                                <option value="avertissement">Avertissement</option>
                                <option value="accompagnement">Accompagnement</option>
                                <option value="restriction_fonction">Restriction temporaire</option>
                                <option value="suspension_compte">Suspension de compte</option>
                              </select>
                              <button
                                type="button"
                                onClick={async () => {
                                  const rationale = caseRationales[c.id] || '';
                                  if (rationale.trim().length < 10) {
                                    setFeedback({ kind: 'err', text: 'Motivation humaine (≥ 10 caractères) requise.' });
                                    return;
                                  }
                                  await postAction(
                                    '/api/admin/discipline/decide',
                                    {
                                      caseId: c.id,
                                      nextStatus: 'watch',
                                      measure: caseMeasures[c.id] || 'avertissement',
                                      rationale: rationale.trim(),
                                    },
                                    'Décision disciplinaire enregistrée.'
                                  );
                                }}
                                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer shrink-0"
                              >
                                Valider la décision
                              </button>
                            </div>

                            {/* Appeals section */}
                            {Array.isArray(c.appeals) && c.appeals.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
                                <div className="text-[11px] font-bold text-amber-400">Recours enregistrés :</div>
                                {c.appeals.map((app) => (
                                  <div key={app.id} className="bg-slate-900/80 p-3 rounded-xl space-y-2">
                                    <div className="text-slate-300">Défense : {app.defenseText}</div>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        placeholder="Note de réexamen (≥ 8 car.)"
                                        value={appealNotes[app.id] || ''}
                                        onChange={(e) => setAppealNotes({ ...appealNotes, [app.id]: e.target.value })}
                                        className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100"
                                      />
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          const note = appealNotes[app.id] || '';
                                          if (note.trim().length < 8) {
                                            setFeedback({ kind: 'err', text: 'Note de réexamen (≥ 8 car.) requise.' });
                                            return;
                                          }
                                          await postAction(
                                            `/api/admin/discipline/appeals/${app.id}/review`,
                                            { verdict: 'annulled_reinstated', note: note.trim() },
                                            'Recours réexaminé et statut réintégré.'
                                          );
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                                      >
                                        Réintégrer (Annuler sanction)
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: EVOLUTION & KNOWLEDGE */}
            {tab === 'evolution' && (
              <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-cyan-400" />
                    <span>Université Permanente, Versionnement des Cours &amp; Knowledge Center (Ch. 11 &amp; 13)</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Validation humaine obligatoire pour les contenus sensibles (juridique, fiscal, financier, scientifique).
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-300">Versions de cours enregistrées ({courseVersions.length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {courseVersions.map((v) => (
                      <div key={v.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-white text-sm">
                            v{v.versionNumber} · {v.title}
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                              v.status === 'publie'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {v.status}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 line-clamp-2">{v.summary}</div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                          <span>Sensible : {v.sensitiveDomain ? 'Oui' : 'Non'}</span>
                          <div className="flex items-center gap-2">
                            {v.status !== 'publie' && (
                              <button
                                type="button"
                                onClick={() =>
                                  void postAction(
                                    `/api/evolution/courses/${v.id}/approve`,
                                    { status: 'publie', sensitiveTopicVerified: true, reason: 'Validation éditoriale humaine.' },
                                    'Version de cours publiée.'
                                  )
                                }
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                              >
                                Publier
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void postAction(
                                  `/api/evolution/courses/${v.courseId}/rollback`,
                                  { targetVersionId: v.id, reason: `Restauration de la version v${v.versionNumber}` },
                                  `Version précédente ${v.id} restaurée.`
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" /> Restaurer
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: CAREERS & PARTNERS */}
            {tab === 'careers_partners' && (
              <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-cyan-400" />
                    <span>Carrières Réversibles &amp; Partenariats Sponsoring (Ch. 15 &amp; 16)</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Les acquis historiques restent inviolables même en cas de suspension ou rétrogradation d’un rôle actif.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Careers management */}
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200">Attributions de rôles actifs ({careers.length})</h3>
                    {careers.length === 0 ? (
                      <div className="text-xs text-slate-500 py-8 text-center">Aucun rôle actif enregistré.</div>
                    ) : (
                      <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                        {careers.map((cr) => (
                          <div key={cr.id} className="bg-slate-900 p-4 rounded-xl space-y-3 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white">{cr.learnerName} ({cr.roleTitle})</span>
                              <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[10px] font-bold">
                                {cr.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                              <select
                                value={careerTargets[cr.id] || cr.status}
                                onChange={(e) =>
                                  setCareerTargets({ ...careerTargets, [cr.id]: e.target.value as ReversibleCareerStatus })
                                }
                                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100"
                              >
                                {REVERSIBLE_STATUSES.map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                              <input
                                type="text"
                                placeholder="Motif obligatoire"
                                value={careerReasons[cr.id] || ''}
                                onChange={(e) => setCareerReasons({ ...careerReasons, [cr.id]: e.target.value })}
                                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void postAction(
                                    `/api/admin/careers/${cr.id}/transition`,
                                    {
                                      nextStatus: careerTargets[cr.id] || cr.status,
                                      reason: careerReasons[cr.id] || 'Transition administrative validée.',
                                    },
                                    'Statut de carrière mis à jour (acquis historiques préservés).'
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold cursor-pointer"
                              >
                                Appliquer
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Partners management */}
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200">Ajout de Partenaire / Sponsor (Ch. 16.2)</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await postAction(
                          '/api/admin/partners',
                          {
                            organizationName: partnerOrg.trim(),
                            domain: partnerDomain.trim(),
                            contributionType: 'bourse_formation',
                            budgetCommittedUsd: Number(partnerBudget) || 0,
                            clearlyLabeled: true,
                            nonInterferenceClauseSigned: partnerNonInterference,
                          },
                          'Partenaire enregistré avec clause stricte de non-ingérence.'
                        );
                        setPartnerOrg('');
                      }}
                      className="space-y-3 text-xs"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Organisation partenaire"
                        value={partnerOrg}
                        onChange={(e) => setPartnerOrg(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Domaine"
                          value={partnerDomain}
                          onChange={(e) => setPartnerDomain(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                        />
                        <input
                          type="number"
                          placeholder="Budget USD"
                          value={partnerBudget}
                          onChange={(e) => setPartnerBudget(Number(e.target.value))}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100"
                        />
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                        <input
                          type="checkbox"
                          checked={partnerNonInterference}
                          onChange={(e) => setPartnerNonInterference(e.target.checked)}
                          className="rounded border-slate-700 bg-slate-900 text-cyan-500"
                        />
                        <span>Clause de non-ingérence (aucun droit sur les notes ou jurys)</span>
                      </label>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-500/20"
                      >
                        Enregistrer le partenaire
                      </button>
                    </form>

                    <div className="space-y-2 pt-3 border-t border-slate-800">
                      <div className="text-xs font-bold text-slate-300">Sponsors actifs ({sponsors.length})</div>
                      {sponsors.map((sp) => (
                        <div key={sp.id} className="bg-slate-900 p-3 rounded-xl flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white">{sp.organizationName}</div>
                            <div className="text-slate-400 text-[11px]">{sp.domain} ({sp.budgetCommittedUsd} USD)</div>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
                            Jury verrouillé
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: AUDIT, OBSERVABILITY & MIGRATIONS */}
            {tab === 'audit_ops' && (
              <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6 animate-fade-in">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-black text-white flex items-center gap-2">
                      <Database className="w-5 h-5 text-cyan-400" />
                      <span>Audit Immuable, Observabilité &amp; Migrations (Ch. 2.4, 8.8 &amp; 17.5)</span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Journal append-only protégé par le serveur et sauvegardes atomiques réversibles.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadAuditCsv()}
                    className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/20 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Exporter l’audit complet (CSV)
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-slate-400 font-bold">Schéma Actif</div>
                    <div className="text-lg font-black text-cyan-400 font-mono">v{migrationStatus?.schemaVersion || 2}</div>
                    <div className="text-[11px] text-slate-500">Dernière migration validée</div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-slate-400 font-bold">Total Entrées d’Audit</div>
                    <div className="text-lg font-black text-white font-mono">{auditTotal || auditLogs.length}</div>
                    <div className="text-[11px] text-slate-500">Append-only infalsifiable</div>
                  </div>
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-1">
                    <div className="text-xs text-slate-400 font-bold">Observabilité Serveur</div>
                    <div className="text-lg font-black text-emerald-400 font-mono">
                      {observability?.realtimeMeasured?.uptimeSec ? `${Math.round(observability.realtimeMeasured.uptimeSec)}s` : 'Actif'}
                    </div>
                    <div className="text-[11px] text-slate-500">Appels API mesurés</div>
                  </div>
                </div>

                {/* Audit logs stream */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-300">Journal d’audit récent</h3>
                  <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                    {auditLogs.map((lg) => (
                      <div key={lg.id} className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 text-xs space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="font-bold text-cyan-400">{lg.action}</span>
                          <span className="text-slate-500">{new Date(lg.createdAtIso).toLocaleString()}</span>
                        </div>
                        <div className="text-slate-300 text-xs">
                          Auteur : <span className="font-mono text-slate-200">{lg.actorEmail}</span> ({lg.actorRole}) → Cible : <span className="font-mono text-slate-200">{lg.target}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800">
                          Motif / Détail : {lg.reason} · Résultat : <span className="font-bold text-emerald-400">{lg.result}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 7: AI PROVIDER DIAGNOSTICS */}
            {tab === 'ai_diagnostics' && (
              <AiDiagnosticsPanel authHeaders={authHeaders} />
            )}

            {/* TAB 7b: STUDIO GOVERNANCE, QUOTAS, BOOKS->SKILLS, ORCHESTRATION, REVIEW & PERF */}
            {tab === 'studio_governance' && (
              <SafeLazyBoundary label="Chargement du Studio Gouvernance & Perf…">
                <LazyAdminStudioPanel authHeaders={authHeaders} userEmail={userEmail} />
              </SafeLazyBoundary>
            )}

            {/* TAB 8: ADMIN HR LABORATORY (81) */}
            {tab === 'hr_lab' && (
              <AdminHrLabPanel authHeaders={authHeaders} />
            )}

            {/* TAB 9: BUREAU, EXPANDED POSITIONS, RECRUITMENT & TOTAL SURVEILLANCE */}
            {tab === 'org_bureau_recruitment' && (
              <AdminGovernanceExtendedPanel
                authHeaders={authHeaders}
                entitlements={entitlements}
                mfaConfirmed={mfaConfirmed}
                onTeamChanged={loadAllPortalData}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};
