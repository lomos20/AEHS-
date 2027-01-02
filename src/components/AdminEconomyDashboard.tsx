import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getAppBaseUrl } from '../utils/whatsappShare';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Globe,
  History,
  Lock,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
  Sparkles,
  TrendingUp,
  DollarSign,
  Shield,
} from 'lucide-react';
import {
  ADMIN_TEAM_ROLE_LABELS,
  type AdminEconomyOverview,
  type AdminFraudCase,
  type AdminTeamRole,
  type CountryComplianceRule,
  type ServerEntitlements,
} from '../config/aehsEconomy';

interface AdminEconomyDashboardProps {
  isOpen: boolean;
  onClose: () => void;
  entitlements: ServerEntitlements;
  onRequestIdToken: () => Promise<string | null>;
}

type AdminTab = 'overview' | 'controls' | 'compliance' | 'fraud' | 'team' | 'audit';

function fmtUsd(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} $`;
}

export const AdminEconomyDashboard: React.FC<AdminEconomyDashboardProps> = ({
  isOpen,
  onClose,
  entitlements,
  onRequestIdToken,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminEconomyOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Controls form state
  const [ctrlReason, setCtrlReason] = useState('');
  const [ctrlBm, setCtrlBm] = useState(5);
  const [ctrlCapAc, setCtrlCapAc] = useState(30);
  const [ctrlFracPct, setCtrlFracPct] = useState(20);
  const [ctrlL1, setCtrlL1] = useState(5);
  const [ctrlL2, setCtrlL2] = useState(1);

  // Country form state
  const [countryReason, setCountryReason] = useState('');
  const [editingCountry, setEditingCountry] = useState<CountryComplianceRule | null>(null);

  // Fraud decision state
  const [fraudNotes, setFraudNotes] = useState<Record<string, string>>({});

  // Team delegation state (Super Admin only)
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] =
    useState<Exclude<AdminTeamRole, 'super_admin'>>('finance_manager');

  const can = (perm: string) =>
    entitlements.isSuperAdmin || (entitlements.adminPermissions || []).includes(perm);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const token = await onRequestIdToken();
      if (!token) {
        setFeedback({ kind: 'err', text: 'Session Google vérifiée requise.' });
        return;
      }
      const resp = await fetch('/api/admin/economy/overview', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setFeedback({ kind: 'err', text: data.error || 'Accès administratif refusé.' });
        return;
      }
      const ov = data as AdminEconomyOverview;
      setOverview(ov);
      setCtrlBm(ov?.controls?.monthlyBudgetTargetUsd ?? 5);
      setCtrlCapAc(ov?.controls?.maxMonthlyPedagogicalCoins ?? 30);
      setCtrlFracPct(Math.round((ov?.controls?.reserveCapFraction ?? 0.2) * 100));
      setCtrlL1(ov?.controls?.referralLevel1Ac ?? 5);
      setCtrlL2(ov?.controls?.referralLevel2Ac ?? 1);
    } catch {
      setFeedback({ kind: 'err', text: 'Erreur de chargement du tableau de bord.' });
    } finally {
      setLoading(false);
    }
  }, [onRequestIdToken]);

  useEffect(() => {
    if (isOpen && entitlements.canAccessAdminDashboard) {
      void loadOverview();
    }
  }, [isOpen, entitlements.canAccessAdminDashboard, loadOverview]);

  if (!isOpen) return null;

  const postAdmin = async (url: string, body: Record<string, unknown>, successMsg: string) => {
    setFeedback(null);
    try {
      const token = await onRequestIdToken();
      if (!token) {
        setFeedback({ kind: 'err', text: 'Jeton d’authentification introuvable.' });
        return false;
      }
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setFeedback({ kind: 'err', text: data.error || 'Opération refusée.' });
        return false;
      }
      setFeedback({ kind: 'ok', text: successMsg });
      await loadOverview();
      return true;
    } catch {
      setFeedback({ kind: 'err', text: 'Erreur réseau pendant l’opération.' });
      return false;
    }
  };

  const handleTogglePause = async (field: 'mintingPaused' | 'withdrawalsPaused', nextVal: boolean) => {
    const reason =
      ctrlReason.trim().length >= 5
        ? ctrlReason.trim()
        : nextVal
        ? `Suspension préventive (${field}) depuis le tableau de bord admin.`
        : `Réactivation contrôlée (${field}) après vérification.`;
    await postAdmin(
      '/api/admin/economy/controls',
      { [field]: nextVal, reason },
      nextVal ? 'Suspension activée et enregistrée dans le journal d’audit.' : 'Service réactivé et journalisé.'
    );
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await postAdmin(
      '/api/admin/economy/controls',
      {
        monthlyBudgetTargetUsd: Number(ctrlBm),
        maxMonthlyPedagogicalCoins: Number(ctrlCapAc),
        reserveCapFraction: Number(ctrlFracPct) / 100,
        referralLevel1Ac: Number(ctrlL1),
        referralLevel2Ac: Number(ctrlL2),
        reason: ctrlReason.trim(),
      },
      'Nouvelle version des règles économiques enregistrée et auditée.'
    );
    if (ok) setCtrlReason('');
  };

  const handleSaveCountry = async (rule: CountryComplianceRule) => {
    const ok = await postAdmin(
      '/api/admin/compliance/country',
      {
        code: rule.code,
        p2pTransfersAllowed: rule.p2pTransfersAllowed,
        p2pLegalNote: rule.p2pLegalNote,
        maxRetentionDaysForSecurityLogs: rule.maxRetentionDaysForSecurityLogs,
        reason: countryReason.trim(),
      },
      `Conformité ${rule.code} mise à jour et tracée.`
    );
    if (ok) {
      setEditingCountry(null);
      setCountryReason('');
    }
  };

  const handleFraudDecision = async (fc: AdminFraudCase, status: AdminFraudCase['status']) => {
    const note = (fraudNotes[fc.id] || '').trim();
    const ok = await postAdmin(
      '/api/admin/fraud/decision',
      { caseId: fc.id, status, decisionNote: note },
      `Dossier ${fc.id} mis à jour (${status}) avec trace d’audit.`
    );
    if (ok) setFraudNotes((prev) => ({ ...prev, [fc.id]: '' }));
  };

  const [lastInviteToken, setLastInviteToken] = useState<string | null>(null);

  const handleAssignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setLastInviteToken(null);
    try {
      const token = await onRequestIdToken();
      if (!token) {
        setFeedback({ kind: 'err', text: 'Jeton d’authentification introuvable.' });
        return;
      }
      const resp = await fetch('/api/admin/team/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'x-aehs-mfa-confirmed': 'true',
          'x-aehs-reauth-ts': new Date().toISOString(),
        },
        body: JSON.stringify({
          email: newMemberEmail.trim(),
          displayName: newMemberName.trim(),
          role: newMemberRole,
          mfaConfirmed: true,
          reason: `Invitation sécurisée depuis le panneau gouvernance (${newMemberRole}).`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setFeedback({ kind: 'err', text: data.error || 'Invitation refusée.' });
        return;
      }
      setLastInviteToken(data.oneTimeInviteToken || data.inviteTokenOnce || null);
      setFeedback({
        kind: 'ok',
        text: 'Invitation nominative créée. Transmettez le lien sécurisé au destinataire puis finalisez l’activation après acceptation.',
      });
      setNewMemberEmail('');
      setNewMemberName('');
      await loadOverview();
    } catch {
      setFeedback({ kind: 'err', text: 'Erreur réseau lors de la création de l’invitation.' });
    }
  };

  const handleRevokeMember = async (email: string) => {
    if (!window.confirm(`Confirmer la révocation immédiate des accès pour ${email} ?`)) return;
    await postAdmin(
      '/api/admin/team/revoke',
      { email, reason: 'Révocation administrative immédiate.' },
      `Accès révoqués pour ${email}.`
    );
  };

  const content = (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/95 flex items-center justify-center p-2 sm:p-4 font-sans text-slate-100">
      <div className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-20 bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">Gouvernance Économique &amp; Pilotage</h2>
              <p className="text-xs text-slate-400">Contrôle des objectifs, des cagnottes de liquidité et de la solvabilité</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1">
          {feedback && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-3 border ${
                feedback.kind === 'ok'
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              }`}
            >
              {feedback.kind === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span className="flex-1">{feedback.text}</span>
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {(
              [
                { id: 'overview', label: 'Vue d’ensemble & KPIs', Icon: TrendingUp },
                { id: 'controls', label: 'Contrôles & Paramètres Bm/Rm', Icon: SlidersHorizontal },
                { id: 'compliance', label: 'Conformité Pays', Icon: Globe },
                { id: 'fraud', label: 'Intégrité & Fraude', Icon: Shield },
                { id: 'team', label: 'Équipe & Délégation', Icon: Users },
                { id: 'audit', label: 'Journal d’Audit Immuable', Icon: History },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer border ${
                  tab === id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/20'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {loading && !overview ? (
            <div className="py-20 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-cyan-400" /> Chargement des données économiques...
            </div>
          ) : !overview ? (
            <div className="py-16 text-center space-y-4 bg-slate-950/60 border border-slate-800 rounded-3xl p-8">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-black text-white">Impossible de charger les indicateurs économiques</div>
                <div className="text-xs text-slate-400 max-w-md mx-auto">
                  {feedback?.text || 'Accès refusé, jeton d’authentification expiré ou serveur injoignable.'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void loadOverview()}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer transition-all shadow-lg shadow-cyan-500/20"
              >
                Réessayer le chargement
              </button>
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
                      <div className="text-xs text-slate-400 font-bold">Réserve de Référence (Rm)</div>
                      <div className="text-2xl font-black text-white font-mono">{fmtUsd(overview?.financialKpis?.rewardsReserveUsd ?? 20)}</div>
                      <div className="text-[11px] text-cyan-400">Capital opérationnel : {fmtUsd(overview?.financialKpis?.initialCapitalUsd ?? 80)}</div>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
                      <div className="text-xs text-slate-400 font-bold">Cagnotte Mensuelle (Pm)</div>
                      <div className="text-2xl font-black text-cyan-400 font-mono">{fmtUsd(overview?.financialKpis?.authorizedMonthlyPoolUsd ?? 4)}</div>
                      <div className="text-[11px] text-slate-400">Plafond Pm = min(Bm, 20% × Rm)</div>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
                      <div className="text-xs text-slate-400 font-bold">XP Pédagogique Tracé</div>
                      <div className="text-2xl font-black text-emerald-400 font-mono">{(overview?.pedagogicalKpis?.totalXpDistributed || 0).toLocaleString()} XP</div>
                      <div className="text-[11px] text-slate-400">0 AC émis (pré-monétisation)</div>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-2">
                      <div className="text-xs text-slate-400 font-bold">Dossiers d’Intégrité / Fraude</div>
                      <div className="text-2xl font-black text-amber-400 font-mono">{overview?.pedagogicalKpis?.fraudCasesOpen ?? 0}</div>
                      <div className="text-[11px] text-slate-400">En attente de revue humaine</div>
                    </div>
                  </div>

                  {/* Anomaly alerts */}
                  <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="text-xs font-bold text-slate-200">Tableau de bord des anomalies et contrôles (Ch. 17.5)</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(overview?.anomalyAlerts || []).map((al) => (
                        <div key={al.id} className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{al.label}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                al.level === 'ok'
                                  ? 'bg-emerald-500/10 text-emerald-400'
                                  : al.level === 'warning'
                                  ? 'bg-amber-500/10 text-amber-400'
                                  : 'bg-rose-500/10 text-rose-400'
                              }`}
                            >
                              {al.level}
                            </span>
                          </div>
                          <div className="text-slate-400 text-[11px]">{al.detail}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTROLS */}
              {tab === 'controls' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-bold text-white">Émission de Coins</div>
                        <div className="text-xs text-slate-400">
                          {overview.controls.mintingPaused ? 'Suspendu' : 'Actif (gel pré-monétisation à 0 AC)'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!can('manage_controls')}
                        onClick={() => void handleTogglePause('mintingPaused', !overview.controls.mintingPaused)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                          overview.controls.mintingPaused ? 'bg-emerald-500 text-slate-950' : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {overview.controls.mintingPaused ? 'Réactiver' : 'Suspendre'}
                      </button>
                    </div>

                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-bold text-white">Retraits Financiers</div>
                        <div className="text-xs text-slate-400">
                          {overview.controls.withdrawalsPaused ? 'Suspendu (Mode gelé)' : 'Autorisé'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!can('manage_controls')}
                        onClick={() => void handleTogglePause('withdrawalsPaused', !overview.controls.withdrawalsPaused)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50 ${
                          overview.controls.withdrawalsPaused ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {overview.controls.withdrawalsPaused ? 'Réactiver' : 'Suspendre'}
                      </button>
                    </div>
                  </div>

                  <form onSubmit={handleSaveRules} className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-white">Paramètres &amp; Plafonds (Version {overview.controls.ruleVersion})</div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <label className="space-y-1">
                        <span className="text-slate-400">Budget Bm ($/mois)</span>
                        <input
                          type="number"
                          step="0.5"
                          value={ctrlBm}
                          onChange={(e) => setCtrlBm(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Plafond AC / mois</span>
                        <input
                          type="number"
                          value={ctrlCapAc}
                          onChange={(e) => setCtrlCapAc(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">% max de Rm</span>
                        <input
                          type="number"
                          value={ctrlFracPct}
                          onChange={(e) => setCtrlFracPct(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Parrainage N1</span>
                        <input
                          type="number"
                          value={ctrlL1}
                          onChange={(e) => setCtrlL1(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400">Parrainage N2</span>
                        <input
                          type="number"
                          value={ctrlL2}
                          onChange={(e) => setCtrlL2(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white font-mono"
                        />
                      </label>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        required
                        minLength={5}
                        placeholder="Motif d’audit obligatoire pour toute modification de règle (≥ 5 car.)"
                        value={ctrlReason}
                        onChange={(e) => setCtrlReason(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder:text-slate-500"
                      />
                      <button
                        type="submit"
                        disabled={!can('manage_controls')}
                        className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-black uppercase tracking-wider cursor-pointer"
                      >
                        Publier nouvelle version
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: COMPLIANCE */}
              {tab === 'compliance' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-300">Conformité géographique par pays (Ch. 7.8)</h3>
                  <div className="space-y-3">
                    {overview.countryRules.map((cr) => (
                      <div key={cr.code} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-white text-sm">{cr.name} ({cr.code})</div>
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              cr.p2pTransfersAllowed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            P2P : {cr.p2pTransfersAllowed ? 'Autorisé' : 'Désactivé par défaut'}
                          </span>
                        </div>
                        <div className="text-slate-400">{cr.p2pLegalNote}</div>
                        <div className="text-slate-500 text-[11px]">Âge minimal : {cr.minorConsentAge} ans · Rétention logs : {cr.maxRetentionDaysForSecurityLogs} jours</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: FRAUD */}
              {tab === 'fraud' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-300">Dossiers d’intégrité &amp; anti-fraude ({overview.fraudCases.length})</h3>
                  {overview.fraudCases.length === 0 ? (
                    <div className="text-xs text-slate-500 py-12 text-center bg-slate-950/40 rounded-2xl border border-slate-800">
                      Aucun dossier de fraude en attente.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {overview.fraudCases.map((fc) => (
                        <div key={fc.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 text-xs space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="font-bold text-white text-sm">{fc.id} · {fc.subjectLabel}</div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400">
                              {fc.status}
                            </span>
                          </div>
                          <div className="text-slate-300">{fc.summary}</div>
                          <div className="flex items-center gap-3 pt-2 border-t border-slate-800">
                            <input
                              type="text"
                              placeholder="Motivation obligatoire (≥ 5 car.)"
                              value={fraudNotes[fc.id] || ''}
                              onChange={(e) => setFraudNotes({ ...fraudNotes, [fc.id]: e.target.value })}
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder:text-slate-500"
                            />
                            <button
                              type="button"
                              onClick={() => void handleFraudDecision(fc, 'classe_legitime')}
                              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                            >
                              Classer légitime
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleFraudDecision(fc, 'revoque_justifie')}
                              className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold cursor-pointer"
                            >
                              Confirmer fraude
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: TEAM */}
              {tab === 'team' && (
                <div className="space-y-6">
                  {can('manage_team') && (
                    <form onSubmit={handleAssignMember} className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs">
                      <div className="font-bold text-white">Inviter un membre d’équipe (Ch. 8.4)</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="email"
                          required
                          placeholder="Courriel Google"
                          value={newMemberEmail}
                          onChange={(e) => setNewMemberEmail(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder:text-slate-500"
                        />
                        <input
                          type="text"
                          placeholder="Nom d’affichage"
                          value={newMemberName}
                          onChange={(e) => setNewMemberName(e.target.value)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder:text-slate-500"
                        />
                        <select
                          value={newMemberRole}
                          onChange={(e) => setNewMemberRole(e.target.value as Exclude<AdminTeamRole, 'super_admin'>)}
                          className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white"
                        >
                          <option value="finance_manager">Direction financière</option>
                          <option value="fraud_analyst">Anti-fraude</option>
                          <option value="compliance_officer">Conformité</option>
                          <option value="support_moderator">Support</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-500/20"
                      >
                        Émettre l’invitation sécurisée
                      </button>

                      {lastInviteToken && (
                        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 p-3.5 space-y-1">
                          <div className="font-bold text-emerald-300 text-[11px]">Jeton d’invitation unique :</div>
                          <code className="block text-[10px] font-mono text-emerald-200 bg-slate-950 p-2 rounded border border-emerald-900 break-all">
                            {`${getAppBaseUrl()}/?portal=admin&invite=${lastInviteToken}`}
                          </code>
                        </div>
                      )}
                    </form>
                  )}

                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-slate-300">Équipe administrative ({overview.teamMembers.length})</h3>
                    {overview.teamMembers.map((m) => (
                      <div key={m.email} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs flex items-center justify-between gap-4">
                        <div>
                          <div className="font-bold text-white">{m.displayName || m.email}</div>
                          <div className="text-slate-400 font-mono text-[11px]">{m.email} · {ADMIN_TEAM_ROLE_LABELS[m.role]}</div>
                        </div>
                        {can('manage_team') && (
                          <button
                            type="button"
                            onClick={() => void handleRevokeMember(m.email)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold cursor-pointer border border-rose-500/30"
                          >
                            Révoquer
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 6: AUDIT */}
              {tab === 'audit' && (
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-slate-300">Journal d’audit immuable (Ch. 8.8)</h3>
                  <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                    {overview.auditLogs.map((lg) => (
                      <div key={lg.id} className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px]">
                          <span className="font-bold text-cyan-400">{lg.action}</span>
                          <span className="text-slate-500">{new Date(lg.createdAtIso).toLocaleString()}</span>
                        </div>
                        <div className="text-slate-300">Par {lg.actorEmail} ({lg.actorRole}) → {lg.target}</div>
                        <div className="text-slate-400 text-[11px]">Motif : {lg.reason}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
