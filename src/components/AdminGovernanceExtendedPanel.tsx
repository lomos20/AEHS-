import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Building2,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  Vote,
  Wallet,
} from 'lucide-react';
import {
  ADMIN_TEAM_ROLE_LABELS,
  type AdminTeamRole,
  type ServerEntitlements,
} from '../config/aehsEconomy';
import {
  ADMIN_ORG_POSITIONS,
  BUREAU_ADMINISTRATION_ROLES,
  type AdminPositionCharter,
  type PayrollEquilibriumSummary,
} from '../config/adminGovernancePositions';
import { ACADEMIC_STAGES } from '../data/curriculumData';

interface AdminGovernanceExtendedPanelProps {
  authHeaders: (forceRefresh?: boolean) => Promise<Record<string, string> | null>;
  entitlements: ServerEntitlements;
  mfaConfirmed: boolean;
  onTeamChanged?: () => Promise<void> | void;
}

export const AdminGovernanceExtendedPanel: React.FC<AdminGovernanceExtendedPanelProps> = ({
  authHeaders,
  entitlements,
  mfaConfirmed,
  onTeamChanged,
}) => {
  const [subTab, setSubTab] = useState<'bureau_payroll' | 'recruitment' | 'surveillance'>(
    'bureau_payroll'
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Bureau & Payroll state
  const [selectedRole, setSelectedRole] = useState<AdminTeamRole>('secretary_general');
  const [payroll, setPayroll] = useState<PayrollEquilibriumSummary | null>(null);
  const [simulateTreasuryUsd, setSimulateTreasuryUsd] = useState<string>('');
  const [teamMembers, setTeamMembers] = useState<
    Array<{
      email: string;
      displayName: string;
      role: Exclude<AdminTeamRole, 'super_admin'>;
      seatType?: 'permanent' | 'non_permanent';
      active: boolean;
      status?: string;
    }>
  >([]);

  // Effort record form
  const [effEmail, setEffEmail] = useState('');
  const [effReviews, setEffReviews] = useState(20);
  const [effSlaPct, setEffSlaPct] = useState(92);
  const [effErrorPct, setEffErrorPct] = useState(2);
  const [effDays, setEffDays] = useState(20);

  // Promote to permanent form
  const [promoEmail, setPromoEmail] = useState('');
  const [promoRole, setPromoRole] =
    useState<Exclude<AdminTeamRole, 'super_admin'>>('operations_director');

  // Recruitment state
  const [applications, setApplications] = useState<Array<Record<string, any>>>([]);
  const [voteCommentByApp, setVoteCommentByApp] = useState<Record<string, string>>({});
  const [decisionNoteByApp, setDecisionNoteByApp] = useState<Record<string, string>>({});

  // Total activity surveillance & demotion state
  const [activities, setActivities] = useState<Array<Record<string, any>>>([]);
  const [actStats, setActStats] = useState({ totalTracked: 0, criticalCount: 0, demotionsCount: 0 });
  const [actCategory, setActCategory] = useState('all');
  const [actRisk, setActRisk] = useState('all');
  const [actSearch, setActSearch] = useState('');

  const [demUid, setDemUid] = useState('');
  const [demEmail, setDemEmail] = useState('');
  const [demName, setDemName] = useState('');
  const [demFromStage, setDemFromStage] = useState('stage_m2');
  const [demToStage, setDemToStage] = useState('stage_m1');
  const [demReason, setDemReason] = useState('');

  const loadAll = useCallback(async () => {
    setBusy(true);
    try {
      const headers = await authHeaders(false);
      if (!headers) return;

      const treasuryQuery = simulateTreasuryUsd.trim()
        ? `?simulateTreasuryUsd=${encodeURIComponent(simulateTreasuryUsd.trim())}`
        : '';

      const [posRes, payRes, recRes, actRes] = await Promise.all([
        fetch('/api/admin/positions', { headers, cache: 'no-store' }),
        fetch(`/api/admin/payroll/equilibrium${treasuryQuery}`, { headers, cache: 'no-store' }),
        fetch('/api/admin-recruitment/applications', { headers, cache: 'no-store' }),
        fetch(
          `/api/admin/users/activity?category=${encodeURIComponent(actCategory)}&risk=${encodeURIComponent(
            actRisk
          )}&q=${encodeURIComponent(actSearch)}`,
          { headers, cache: 'no-store' }
        ),
      ]);

      if (posRes.ok) {
        const d = await posRes.json();
        setTeamMembers(Array.isArray(d.teamMembers) ? d.teamMembers : []);
      }
      if (payRes.ok) {
        const d = await payRes.json();
        setPayroll(d.payroll || null);
      }
      if (recRes.ok) {
        const d = await recRes.json();
        setApplications(Array.isArray(d.applications) ? d.applications : []);
      }
      if (actRes.ok) {
        const d = await actRes.json();
        setActivities(Array.isArray(d.activities) ? d.activities : []);
        setActStats({
          totalTracked: Number(d.totalTracked || 0),
          criticalCount: Number(d.criticalCount || 0),
          demotionsCount: Number(d.demotionsCount || 0),
        });
      }
    } catch {
      setNotice({ kind: 'err', text: 'Erreur lors du chargement de la gouvernance étendue.' });
    } finally {
      setBusy(false);
    }
  }, [authHeaders, simulateTreasuryUsd, actCategory, actRisk, actSearch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const charter: AdminPositionCharter = ADMIN_ORG_POSITIONS[selectedRole];
  const permanentRolesList = Object.values(ADMIN_ORG_POSITIONS).filter(
    (c) => c.role !== 'super_admin' && c.seatCategory === 'permanent'
  );
  const nonPermanentRolesList = Object.values(ADMIN_ORG_POSITIONS).filter(
    (c) => c.seatCategory === 'non_permanent'
  );

  const handleRecordEffort = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const headers = await authHeaders();
    if (!headers) return;
    const resp = await fetch('/api/admin/effort/record', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: effEmail.trim(),
        reviewsOrActionsCount: effReviews,
        slaPct: effSlaPct,
        errorRatePct: effErrorPct,
        activeDaysThisMonth: effDays,
        integrityClean: true,
      }),
    });
    const d = await resp.json();
    if (!resp.ok || !d.success) {
      setNotice({ kind: 'err', text: d.error || 'Enregistrement effort refusé.' });
      return;
    }
    setNotice({
      kind: 'ok',
      text: `Effort enregistré pour ${d.metric.email} (${d.metric.effortPct}% · Statut : ${d.metric.retentionStatus}).`,
    });
    await loadAll();
  };

  const handlePromotePermanent = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const headers = await authHeaders();
    if (!headers) return;
    const resp = await fetch('/api/admin/team/promote-permanent', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: promoEmail.trim(),
        targetRole: promoRole,
        mfaConfirmed,
      }),
    });
    const d = await resp.json();
    if (!resp.ok || !d.success) {
      setNotice({ kind: 'err', text: d.error || 'Promotion refusée.' });
      return;
    }
    setNotice({
      kind: 'ok',
      text: `${d.member.email} promu(e) au rang Permanent (${ADMIN_TEAM_ROLE_LABELS[d.member.role as AdminTeamRole] || d.member.role}).`,
    });
    setPromoEmail('');
    await loadAll();
    if (onTeamChanged) await onTeamChanged();
  };

  const handleCastRecruitmentVote = async (
    appId: string,
    choice: 'pour' | 'contre' | 'neutre',
    closeChamber: boolean
  ) => {
    setNotice(null);
    const headers = await authHeaders();
    if (!headers) return;
    const resp = await fetch(`/api/admin-recruitment/${appId}/vote`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        choice,
        comment: voteCommentByApp[appId] || '',
        closeChamber,
      }),
    });
    const d = await resp.json();
    if (!resp.ok || !d.success) {
      setNotice({ kind: 'err', text: d.error || 'Vote refusé.' });
      return;
    }
    setNotice({
      kind: 'ok',
      text: `Vote enregistré (${choice}) · Statut dossier : ${d.application.status}`,
    });
    await loadAll();
  };

  const handleSuperAdminDecide = async (appId: string, decision: 'approve' | 'reject') => {
    setNotice(null);
    const headers = await authHeaders();
    if (!headers) return;
    const resp = await fetch(`/api/admin-recruitment/${appId}/super-admin-decide`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        decision,
        note: decisionNoteByApp[appId] || 'Décision souveraine du Super Administrateur.',
        mfaConfirmed,
      }),
    });
    const d = await resp.json();
    if (!resp.ok || !d.success) {
      setNotice({ kind: 'err', text: d.error || 'Décision finale refusée.' });
      return;
    }
    setNotice({
      kind: 'ok',
      text:
        decision === 'approve'
          ? `Candidat engagé en Non Permanent ! Jeton émis : ${d.oneTimeInviteToken}`
          : 'Candidature rejetée par décision souveraine.',
    });
    await loadAll();
    if (onTeamChanged) await onTeamChanged();
  };

  const handleAdminDemoteLearner = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const headers = await authHeaders();
    if (!headers) return;
    const targetStageObj = ACADEMIC_STAGES.find((s) => s.id === demToStage);
    const resp = await fetch('/api/admin/learners/demote', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        uid: demUid.trim() || 'manual',
        email: demEmail.trim(),
        learnerName: demName.trim() || demEmail.trim() || 'Apprenant',
        fromStageId: demFromStage,
        toStageId: demToStage,
        toStageOrder: targetStageObj?.order || 1,
        reason: demReason.trim(),
      }),
    });
    const d = await resp.json();
    if (!resp.ok || !d.success) {
      setNotice({ kind: 'err', text: d.error || 'Rétrogradation refusée.' });
      return;
    }
    setNotice({
      kind: 'ok',
      text: `Rétrogradation enregistrée (${demFromStage} → ${demToStage}) dans le contrôle total et le journal d’audit.`,
    });
    setDemReason('');
    await loadAll();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Sub-Tabs */}
      <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-cyan-400" />
              <span>Bureau d’Administration, Postes, Recrutement &amp; Contrôle Total</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Organigramme Permanents / Non Permanents, salaires fixes conditionnés aux efforts &amp; trésorerie, pipeline de recrutement 4 étapes et surveillance intégrale.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${busy ? 'animate-spin' : ''}`} />
            Rafraîchir
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('bureau_payroll')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              subTab === 'bureau_payroll'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Wallet className="w-4 h-4" /> Bureau, Postes, Rétention &amp; Paie
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recruitment')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              subTab === 'recruitment'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Vote className="w-4 h-4" /> Recrutement 4 Étapes ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('surveillance')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
              subTab === 'surveillance'
                ? 'bg-cyan-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Activity className="w-4 h-4" /> Contrôle Total &amp; Rétrogradations ({actStats.totalTracked})
          </button>
        </div>

        {notice && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
              notice.kind === 'ok'
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            <span>{notice.text}</span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
              ×
            </button>
          </div>
        )}
      </div>

      {/* SUBTAB 1: BUREAU, CHARTERS, RETENTION & PAYROLL EQUILIBRIUM */}
      {subTab === 'bureau_payroll' && (
        <div className="space-y-6">
          {/* Org Structure Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-cyan-500/30 rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-black text-cyan-400 uppercase tracking-wider">
                Bureau d’Administration ({BUREAU_ADMINISTRATION_ROLES.length} Sièges)
              </div>
              <div className="space-y-1.5 text-xs">
                {BUREAU_ADMINISTRATION_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedRole(r)}
                    className={`w-full text-left px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                      selectedRole === r
                        ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {ADMIN_ORG_POSITIONS[r].title}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                Postes Permanents ({permanentRolesList.length} · Salaire fixe par effort)
              </div>
              <div className="space-y-1.5 text-xs max-h-[320px] overflow-y-auto pr-1">
                {permanentRolesList.map((ch) => (
                  <button
                    key={ch.role}
                    type="button"
                    onClick={() => setSelectedRole(ch.role)}
                    className={`w-full text-left px-3 py-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                      selectedRole === ch.role
                        ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{ch.title}</span>
                    <span className="text-[10px] font-mono text-emerald-400 shrink-0 tabular-nums">
                      ${ch.compensationPolicy.monthlyFixedSalaryTargetUsd}/mois
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-2.5">
              <div className="text-xs font-black text-amber-400 uppercase tracking-wider">
                Non Permanents, Assistants &amp; Collaborateurs ({nonPermanentRolesList.length} · Sans salaire fixe)
              </div>
              <div className="space-y-1.5 text-xs max-h-[320px] overflow-y-auto pr-1">
                {nonPermanentRolesList.map((ch) => (
                  <button
                    key={ch.role}
                    type="button"
                    onClick={() => setSelectedRole(ch.role)}
                    className={`w-full text-left px-3 py-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                      selectedRole === ch.role
                        ? 'bg-cyan-500/20 border-cyan-400 text-white font-bold'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{ch.title}</span>
                    <span className="text-[10px] font-mono text-amber-300 shrink-0">0 $ fixe</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Charter Detail Inspector */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-bold text-cyan-400 uppercase">
                  Charte Complète du Poste ·{' '}
                  {charter.seatCategory === 'permanent' ? 'Permanent' : 'Non Permanent'}
                  {charter.isBureauMember ? ` · ${charter.bureauSeatLabel || 'Bureau'}` : ''}
                </div>
                <h3 className="text-base font-black text-white">{charter.title}</h3>
              </div>
              <div className="text-right font-mono text-[11px] tabular-nums">
                <div
                  className={
                    charter.compensationPolicy.fixedSalaryEligible
                      ? 'text-emerald-400 font-bold'
                      : 'text-amber-300 font-bold'
                  }
                >
                  {charter.compensationPolicy.fixedSalaryEligible
                    ? `Salaire fixe cible : ${charter.compensationPolicy.monthlyFixedSalaryTargetUsd} USD/mois (effort ≥ ${charter.compensationPolicy.minEffortPctToUnlockSalary}%)`
                    : 'Exclu du salaire fixe permanent (0 USD fixe)'}
                </div>
                <div className="text-slate-400">
                  Rétention : ≥ {charter.retentionCriteria.minMonthlyReviewsOrActions} actions/mois · SLA ≥{' '}
                  {charter.retentionCriteria.minSlaPct}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <div className="font-bold text-cyan-300">Objectifs &amp; Cahier de charges</div>
                <ul className="list-disc pl-4 text-slate-300 space-y-1">
                  {charter.objectives.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                  {charter.cahierDeCharge.map((c, i) => (
                    <li key={`cd_${i}`}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <div className="font-bold text-emerald-300">Plan d’action &amp; Règlement Intérieur (ROI)</div>
                <ul className="list-disc pl-4 text-slate-300 space-y-1">
                  {charter.actionPlan.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                  {charter.internalRules.slice(0, 3).map((r, i) => (
                    <li key={`roi_${i}`}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                <div className="font-bold text-amber-300">Critères de Rétention &amp; Limites Strictes</div>
                <ul className="list-disc pl-4 text-slate-300 space-y-1">
                  {charter.retentionCriteria.evaluationRules.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                  {charter.strictLimits.map((l, i) => (
                    <li key={`lim_${i}`} className="text-amber-200">
                      Limite : {l}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Treasury Equilibrium & Effort / Promotion Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-white">
                    Équilibre Trésorerie &amp; Paie Mensuelle (Plafond 35 % sur surplus)
                  </h3>
                  <p className="text-slate-400">
                    Plancher de sécurité vital : $50. Seuls les Permanents ayant atteint leur seuil d’effort touchent un fixe.
                  </p>
                </div>
                <input
                  type="number"
                  min={0}
                  placeholder="Simuler trésorerie USD"
                  value={simulateTreasuryUsd}
                  onChange={(e) => setSimulateTreasuryUsd(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-cyan-300 w-44"
                />
              </div>

              {payroll && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Trésorerie</div>
                      <div className="text-sm font-black text-white font-mono">
                        ${payroll.totalTreasuryUsd.toFixed(2)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Excédent &gt; $50</div>
                      <div className="text-sm font-black text-cyan-400 font-mono">
                        ${payroll.distributableSurplusUsd.toFixed(2)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Plafond Paie (35%)</div>
                      <div className="text-sm font-black text-amber-300 font-mono">
                        ${payroll.maxAuthorizedPayrollPoolUsd.toFixed(2)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <div className="text-[10px] text-slate-400">Alloué Réel</div>
                      <div className="text-sm font-black text-emerald-400 font-mono">
                        ${payroll.totalAllocatedPayrollUsd.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800">
                    {payroll.note}
                  </p>
                  <div className="space-y-2 max-h-[240px] overflow-y-auto">
                    {payroll.lines.map((line) => (
                      <div
                        key={line.email}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-white truncate">
                            {line.displayName || line.email} · {line.roleTitle}
                          </div>
                          <div className="text-[11px] text-slate-400">{line.reason}</div>
                        </div>
                        <div className="text-right font-mono shrink-0 tabular-nums">
                          <div className="font-black text-emerald-400">
                            ${line.authorizedMonthlySalaryUsd.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Effort {line.effortPct}% · {line.seatType === 'permanent' ? 'Permanent' : 'Non Permanent'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="space-y-4">
              {/* Record monthly effort */}
              <form
                onSubmit={handleRecordEffort}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs"
              >
                <h3 className="text-sm font-black text-white">
                  Validation Effort Mensuel &amp; Rétention d’un Cadre
                </h3>
                <select
                  value={effEmail}
                  onChange={(e) => setEffEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100"
                >
                  <option value="">Sélectionner un membre actif...</option>
                  {teamMembers
                    .filter((m) => m.active && m.status !== 'revoked')
                    .map((m) => (
                      <option key={m.email} value={m.email}>
                        {m.displayName || m.email} ({ADMIN_TEAM_ROLE_LABELS[m.role] || m.role})
                      </option>
                    ))}
                </select>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Actions/mois</span>
                    <input
                      type="number"
                      value={effReviews}
                      onChange={(e) => setEffReviews(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">SLA %</span>
                    <input
                      type="number"
                      value={effSlaPct}
                      onChange={(e) => setEffSlaPct(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Erreurs %</span>
                    <input
                      type="number"
                      value={effErrorPct}
                      onChange={(e) => setEffErrorPct(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">Jours actifs</span>
                    <input
                      type="number"
                      value={effDays}
                      onChange={(e) => setEffDays(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black cursor-pointer"
                >
                  Enregistrer KPI d’effort &amp; évaluer rétention
                </button>
              </form>

              {/* Super Admin Promotion Non-Permanent -> Permanent */}
              {entitlements.isSuperAdmin && (
                <form
                  onSubmit={handlePromotePermanent}
                  className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 text-xs"
                >
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <ArrowUpCircle className="w-4 h-4 text-emerald-400" />
                    <span>Promouvoir Non Permanent → Membre Permanent (Super Admin)</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={promoEmail}
                      onChange={(e) => setPromoEmail(e.target.value)}
                      required
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100"
                    >
                      <option value="">Membre Non Permanent actif...</option>
                      {teamMembers
                        .filter((m) => m.active && m.seatType !== 'permanent')
                        .map((m) => (
                          <option key={m.email} value={m.email}>
                            {m.displayName || m.email} ({ADMIN_TEAM_ROLE_LABELS[m.role] || m.role})
                          </option>
                        ))}
                    </select>
                    <select
                      value={promoRole}
                      onChange={(e) =>
                        setPromoRole(e.target.value as Exclude<AdminTeamRole, 'super_admin'>)
                      }
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100"
                    >
                      {permanentRolesList.map((ch) => (
                        <option key={ch.role} value={ch.role}>
                          {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                  >
                    Titulariser en Membre Permanent
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: 4-STAGE RECRUITMENT PIPELINE */}
      {subTab === 'recruitment' && (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              Aucune candidature en file de recrutement actuellement.
            </div>
          ) : (
            applications.map((app) => (
              <div
                key={app.id}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-black text-white">
                      {app.applicantName} ({app.applicantEmail}) →{' '}
                      <span className="text-cyan-400">
                        {ADMIN_TEAM_ROLE_LABELS[app.targetRole as AdminTeamRole] || app.targetRole}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {app.id} · Source :{' '}
                      {app.source === 'ai_proposal_accepted'
                        ? 'Proposition IA acceptée'
                        : 'Candidature directe'}{' '}
                      · Score compatibilité : {app.aiCapacityScorePct}%
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 font-bold text-cyan-300">
                    {app.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="font-bold text-slate-300">CV Synthétique</div>
                    <p className="text-slate-400 whitespace-pre-wrap">{app.cvSummary}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                    <div className="font-bold text-slate-300">Lettre de Motivation</div>
                    <p className="text-slate-400 whitespace-pre-wrap">{app.motivationLetter}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="font-bold text-amber-300">
                      1. Votes Non Permanents ({(app.nonPermanentBallots || []).length})
                    </div>
                    {(app.nonPermanentBallots || []).map((b: any, i: number) => (
                      <div key={i} className="text-slate-400">
                        • {b.voterName}: <strong>{b.choice}</strong> ({b.weightSnapshot} pts)
                      </div>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="font-bold text-cyan-300">2. Test Ultra-Difficile</div>
                    {app.ultraHardTestResult ? (
                      <div className="text-slate-200">
                        Score : <strong>{app.ultraHardTestResult.scorePct}%</strong> (
                        {app.ultraHardTestResult.passed ? 'Réussi' : 'Ajourné'})
                      </div>
                    ) : (
                      <div className="text-slate-500">En attente d’épreuve par le candidat</div>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="font-bold text-emerald-300">
                      3. Votes Permanents ({(app.permanentBallots || []).length})
                    </div>
                    {(app.permanentBallots || []).map((b: any, i: number) => (
                      <div key={i} className="text-slate-400">
                        • {b.voterName}: <strong>{b.choice}</strong> ({b.weightSnapshot} pts)
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chamber Vote Action */}
                {(app.status === 'non_permanent_vote' || app.status === 'permanent_vote') &&
                  !entitlements.isSuperAdmin && (
                    <div className="p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder="Commentaire / motif du vote..."
                        value={voteCommentByApp[app.id] || ''}
                        onChange={(e) =>
                          setVoteCommentByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCastRecruitmentVote(app.id, 'pour', true)}
                        className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                      >
                        Voter POUR (Clôturer si quorum)
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCastRecruitmentVote(app.id, 'contre', true)}
                        className="px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
                      >
                        Voter CONTRE
                      </button>
                    </div>
                  )}

                {/* Super Admin Final Decision */}
                {entitlements.isSuperAdmin && app.status === 'super_admin_decision' && (
                  <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Motif décision finale Super Admin..."
                      value={decisionNoteByApp[app.id] || ''}
                      onChange={(e) =>
                        setDecisionNoteByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSuperAdminDecide(app.id, 'approve')}
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                    >
                      Approuver &amp; Engager (Non Permanent)
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSuperAdminDecide(app.id, 'reject')}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer"
                    >
                      Rejeter Définitivement
                    </button>
                  </div>
                )}

                {app.generatedInviteToken && (
                  <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 font-mono">
                    Jeton généré : <strong className="select-all">{app.generatedInviteToken}</strong>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* SUBTAB 3: TOTAL USER SURVEILLANCE & ADMIN DEMOTIONS */}
      {subTab === 'surveillance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>Contrôle Total des Actions Utilisateurs</span>
                </h3>
                <p className="text-slate-400">
                  {actStats.totalTracked} événements capturés · {actStats.criticalCount} alertes critiques · {actStats.demotionsCount} rétrogradations
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={actCategory}
                  onChange={(e) => setActCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                >
                  <option value="all">Toutes catégories</option>
                  <option value="session">Séances</option>
                  <option value="exam">Examens</option>
                  <option value="jury">Jurys</option>
                  <option value="demotion">Rétrogradations</option>
                  <option value="prep_admin">Prépa Admin</option>
                  <option value="recruitment">Recrutement</option>
                  <option value="job_search">Offres Emploi</option>
                  <option value="cv_gap">Analyse CV</option>
                </select>
                <select
                  value={actRisk}
                  onChange={(e) => setActRisk(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                >
                  <option value="all">Tous risques</option>
                  <option value="normal">Normal</option>
                  <option value="warning">Avertissement</option>
                  <option value="critical">Critique</option>
                </select>
                <input
                  type="text"
                  placeholder="Filtrer nom/email..."
                  value={actSearch}
                  onChange={(e) => setActSearch(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
                />
              </div>
            </div>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {activities.length === 0 ? (
                <div className="p-6 text-center text-slate-500 bg-slate-950/60 rounded-xl border border-slate-800">
                  Aucune activité correspondant à ce filtre.
                </div>
              ) : (
                activities.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 font-bold text-white">
                        <span>{a.learnerName}</span>
                        <span className="text-slate-500 font-mono text-[10px]">{a.email || a.uid}</span>
                        <span className="text-cyan-400 font-mono text-[10px]">
                          Palier {a.stageOrder} · {a.category}
                        </span>
                      </div>
                      <div className="text-slate-200 font-semibold">{a.action}</div>
                      <div className="text-slate-400">{a.detail}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                          a.riskFlag === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : a.riskFlag === 'warning'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {a.riskFlag}
                      </span>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {new Date(a.createdAtIso).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <form
            onSubmit={handleAdminDemoteLearner}
            className="bg-slate-900/90 border border-rose-500/30 rounded-2xl p-5 space-y-3 h-fit"
          >
            <h3 className="text-sm font-black text-rose-300 flex items-center gap-2">
              <ArrowDownCircle className="w-4 h-4" />
              <span>Rétrograder un Apprenant (Toutes Classes)</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Journalise une rétrogradation disciplinaire/académique (ex. 2e Maternelle → 1re Maternelle ou Primaire → Maternelle) pour inefficacité avérée.
            </p>
            <input
              type="text"
              placeholder="Nom complet apprenant"
              value={demName}
              onChange={(e) => setDemName(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
            <input
              type="text"
              placeholder="Courriel ou UID utilisateur"
              value={demEmail}
              onChange={(e) => {
                setDemEmail(e.target.value);
                setDemUid(e.target.value);
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Classe actuelle</span>
                <select
                  value={demFromStage}
                  onChange={(e) => setDemFromStage(e.target.value)}
                  className="w-full px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                >
                  {ACADEMIC_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-slate-400">Reclassé vers</span>
                <select
                  value={demToStage}
                  onChange={(e) => setDemToStage(e.target.value)}
                  className="w-full px-2 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white"
                >
                  {ACADEMIC_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <textarea
              rows={3}
              required
              minLength={8}
              placeholder="Motif précis d'inefficacité (≥ 8 car.)..."
              value={demReason}
              onChange={(e) => setDemReason(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer"
            >
              Enregistrer la Rétrogradation
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
