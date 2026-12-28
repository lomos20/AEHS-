import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { ADMIN_TEAM_ROLE_LABELS, type AdminTeamRole, type GovernanceVoteChoice } from '../config/aehsEconomy';

interface AdminGovernanceVotesPanelProps {
  isSuperAdmin: boolean;
  userEmail: string;
  onRequestIdToken: (forceRefresh?: boolean) => Promise<string | null>;
}

export const AdminGovernanceVotesPanel: React.FC<AdminGovernanceVotesPanelProps> = ({
  isSuperAdmin,
  userEmail,
  onRequestIdToken,
}) => {
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [votes, setVotes] = useState<Array<Record<string, any>>>([]);
  const [teamMembers, setTeamMembers] = useState<Array<Record<string, any>>>([]);
  const [eligibleVoters, setEligibleVoters] = useState<Array<Record<string, any>>>([]);
  const [novelEditions, setNovelEditions] = useState<Array<Record<string, any>>>([]);
  const [novelQuota, setNovelQuota] = useState({ todayCount: 0, weekCount: 0, weeklyMax: 10, dailyMin: 1, canProposeMore: true });
  const [govStats, setGovStats] = useState({
    closedDecidedCount: 0,
    alignedWithMajorityCount: 0,
    overriddenMajorityCount: 0,
    alignmentRatePct: 100,
  });

  const [weightDrafts, setWeightDrafts] = useState<Record<string, string>>({});
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [ballotComments, setBallotComments] = useState<Record<string, string>>({});

  // New vote proposal form
  const [propTitle, setPropTitle] = useState('');
  const [propDesc, setPropDesc] = useState('');
  const [propDeadlineMin, setPropDeadlineMin] = useState('1440');
  const [propNoDeadline, setPropNoDeadline] = useState(false);

  const authedFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      let token = await onRequestIdToken(false);
      if (!token) token = await onRequestIdToken(true);
      if (!token) throw new Error('Session Google expirée.');
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers as Record<string, string> | undefined),
      };
      const resp = await fetch(url, { ...init, headers, cache: 'no-store' });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data?.success === false) {
        throw new Error(data?.error || `Erreur serveur (${resp.status}).`);
      }
      return data;
    },
    [onRequestIdToken]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authedFetch('/api/admin/votes');
      setVotes(Array.isArray(data.votes) ? data.votes : []);
      setTeamMembers(Array.isArray(data.teamMembers) ? data.teamMembers : []);
      setEligibleVoters(Array.isArray(data.eligibleVoters) ? data.eligibleVoters : []);
      setNovelEditions(Array.isArray(data.novelEditions) ? data.novelEditions : []);
      if (data.novelQuota) setNovelQuota(data.novelQuota);
      if (data.governanceStats) setGovStats(data.governanceStats);
      const nextDrafts: Record<string, string> = {};
      for (const m of data.teamMembers || []) {
        nextDrafts[m.email] = String(m.voteWeight ?? (m.seatType === 'permanent' ? 10 : 5));
      }
      setWeightDrafts(nextDrafts);
    } catch (err: any) {
      setNotice({ kind: 'err', text: err?.message || 'Impossible de charger les votes.' });
    } finally {
      setLoading(false);
    }
  }, [authedFetch]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const runAction = async (key: string, fn: () => Promise<string>) => {
    setBusyKey(key);
    setNotice(null);
    try {
      const msg = await fn();
      setNotice({ kind: 'ok', text: msg });
      await loadData();
    } catch (err: any) {
      setNotice({ kind: 'err', text: err?.message || 'Action impossible.' });
    } finally {
      setBusyKey(null);
    }
  };

  const castBallot = (voteId: string, choice: GovernanceVoteChoice) =>
    void runAction(`cast_${voteId}_${choice}`, async () => {
      const res = await authedFetch(`/api/admin/votes/${encodeURIComponent(voteId)}/cast`, {
        method: 'POST',
        body: JSON.stringify({
          choice,
          comment: ballotComments[voteId] || '',
        }),
      });
      return res.vote?.status === 'closed'
        ? 'Votre vote a été enregistré. Tous les membres éligibles ont voté : scrutin clôturé automatiquement !'
        : `Vote « ${choice.toUpperCase()} » enregistré avec succès.`;
    });

  return (
    <div className="space-y-6 animate-fade-in">
      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-semibold border flex items-center gap-2 ${
            notice.kind === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
          }`}
        >
          {notice.kind === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Top KPI Transparency Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-5 space-y-1">
          <div className="text-[11px] font-bold uppercase text-cyan-400 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Corps électoral admin
          </div>
          <div className="text-2xl font-black text-white tabular-nums">{eligibleVoters.length}</div>
          <div className="text-[11px] text-slate-400">
            Nombre de votes dynamique = membres actifs (hors Super Admin qui ne vote pas).
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-5 space-y-1">
          <div className="text-[11px] font-bold uppercase text-emerald-400 flex items-center gap-1.5">
            <Scale className="w-4 h-4" /> Transparence Gouvernance
          </div>
          <div className="text-2xl font-black text-white tabular-nums">{govStats.alignmentRatePct}%</div>
          <div className="text-[11px] text-slate-400">
            {govStats.alignedWithMajorityCount} décision(s) alignée(s) · {govStats.overriddenMajorityCount} arbitrage(s) contraire(s) à la majorité.
          </div>
        </div>

        <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-5 space-y-1">
          <div className="text-[11px] font-bold uppercase text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Concours inédits IA
          </div>
          <div className="text-2xl font-black text-white tabular-nums">
            {novelQuota.weekCount} / {novelQuota.weeklyMax}
          </div>
          <div className="text-[11px] text-slate-400">
            Cette semaine (min {novelQuota.dailyMin}/jour · aujourd’hui : {novelQuota.todayCount}). Zéro appel IA en arrière-plan.
          </div>
        </div>
      </div>

      {/* Permanent / Non-permanent Seats & Custom Vote Weights */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Sièges Permanents / Non permanents &amp; Pondération des votes</span>
            </h2>
            <p className="text-xs text-slate-400">
              Le 1er membre invité pour un rôle est automatiquement <strong>Permanent</strong> ; les suivants pour ce même rôle sont <strong>Non permanents</strong>. Tous votent selon le poids attribué par le Super Administrateur.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${loading ? 'animate-spin' : ''}`} /> Actualiser
          </button>
        </div>

        {teamMembers.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center rounded-2xl bg-slate-950/60 border border-slate-800">
            Aucun membre délégué enregistré. Invitez des collaborateurs depuis l’onglet « 10 Responsabilités &amp; Équipe ».
          </div>
        ) : (
          <div className="space-y-2.5">
            {teamMembers.map((m) => {
              const isPerm = (m.seatType || 'permanent') === 'permanent';
              return (
                <div
                  key={m.email}
                  className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{m.displayName || m.email}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          isPerm
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {isPerm ? 'Permanent' : 'Non permanent'} #{m.seatOrder || 1}
                      </span>
                      {!m.active && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400">
                          Inactif
                        </span>
                      )}
                    </div>
                    <div className="text-slate-400 font-mono text-[11px] truncate">{m.email}</div>
                    <div className="text-cyan-400 text-[10px] font-bold uppercase">
                      {ADMIN_TEAM_ROLE_LABELS[m.role as AdminTeamRole] || m.role}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="text-[11px] text-slate-400">Poids :</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      disabled={!isSuperAdmin}
                      value={weightDrafts[m.email] ?? String(m.voteWeight ?? (isPerm ? 10 : 5))}
                      onChange={(e) => setWeightDrafts((p) => ({ ...p, [m.email]: e.target.value }))}
                      className="w-16 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono text-xs text-center disabled:opacity-60"
                    />
                    {isSuperAdmin && (
                      <button
                        type="button"
                        disabled={busyKey === `w_${m.email}`}
                        onClick={() =>
                          void runAction(`w_${m.email}`, async () => {
                            await authedFetch('/api/admin/team/vote-weight', {
                              method: 'POST',
                              body: JSON.stringify({
                                email: m.email,
                                voteWeight: Number(weightDrafts[m.email] || 5),
                              }),
                            });
                            return `Poids de vote mis à jour pour ${m.email}.`;
                          })
                        }
                        className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        Enregistrer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* AI Novel Competitions Generator & Lifecycle */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Générateur de concours inédits (« du jamais vu »)</span>
            </h2>
            <p className="text-xs text-slate-400">
              Minimum 1 proposition/jour assurée par le moteur curé sans appel IA automatique. Plafond strict : 10 propositions par fenêtre de 7 jours. Chaque concours inédit passe en vote <strong>sans délai</strong> avant programmation automatique de son heure de début.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!novelQuota.canProposeMore || busyKey === 'novel_curated'}
              onClick={() =>
                void runAction('novel_curated', async () => {
                  const res = await authedFetch('/api/admin/competitions/propose-novel', {
                    method: 'POST',
                    body: JSON.stringify({ mode: 'curated' }),
                  });
                  return `Concours inédit « ${res.edition?.title} » proposé et soumis au vote sans délai.`;
                })
              }
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer"
            >
              + Proposer un inédit (curé)
            </button>
            <button
              type="button"
              disabled={!novelQuota.canProposeMore || busyKey === 'novel_ai'}
              onClick={() =>
                void runAction('novel_ai', async () => {
                  const res = await authedFetch('/api/admin/competitions/propose-novel', {
                    method: 'POST',
                    body: JSON.stringify({ mode: 'ai_council' }),
                  });
                  return `Conseil IA : concours « ${res.edition?.title} » soumis au vote sans délai.`;
                })
              }
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Convoquer le conseil IA
            </button>
          </div>
        </div>

        {novelEditions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {novelEditions.map((ed) => (
              <div
                key={ed.id}
                className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-white">{ed.title}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[10px] font-bold uppercase shrink-0">
                    {ed.lifecycleStatus || ed.status}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">{ed.novelConceptSummary || ed.rulesSummary}</p>
                <div className="text-[11px] text-amber-300 font-semibold">
                  Prix XP : {ed.xpTotalPool || 0} XP ({ed.winnersCount || 0} gagnants) · Inscrits : {ed.registeredCount || 0} · Terminés : {ed.completedAttemptsCount || 0}
                </div>
                {ed.startsAtIso && (
                  <div className="text-[11px] text-emerald-300">
                    Début programmé : {new Date(ed.startsAtIso).toLocaleString('fr-FR')}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {!ed.prizesDistributedAtIso && ed.lifecycleStatus !== 'proposed' && ed.lifecycleStatus !== 'retired' && (
                    <button
                      type="button"
                      disabled={busyKey === `dist_${ed.id}`}
                      onClick={() =>
                        void runAction(`dist_${ed.id}`, async () => {
                          const r = await authedFetch(`/api/admin/competitions/${encodeURIComponent(ed.id)}/distribute-prizes`, {
                            method: 'POST',
                          });
                          return `Prix XP distribués à ${r.awarded?.length || 0} gagnant(s) (gel 0 AC).`;
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] cursor-pointer"
                    >
                      Distribuer les prix XP
                    </button>
                  )}
                  {ed.prizesDistributedAtIso && !ed.linkedKeepRetireVoteId && (
                    <button
                      type="button"
                      disabled={busyKey === `kr_${ed.id}`}
                      onClick={() =>
                        void runAction(`kr_${ed.id}`, async () => {
                          await authedFetch(`/api/admin/competitions/${encodeURIComponent(ed.id)}/launch-keep-retire-vote`, {
                            method: 'POST',
                            body: JSON.stringify({ deadlineMinutes: 4320 }),
                          });
                          return 'Vote « Garder définitivement ou Retirer » ouvert.';
                        })
                      }
                      className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-[11px] cursor-pointer"
                    >
                      Voter : Garder / Retirer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Propose a Vote Form */}
      <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-6 space-y-4">
        <h2 className="text-sm font-black text-white">
          {isSuperAdmin ? 'Lancer un nouveau vote de gouvernance' : 'Proposer un vote au Super Administrateur'}
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAction('propose_vote', async () => {
              await authedFetch('/api/admin/votes/propose', {
                method: 'POST',
                body: JSON.stringify({
                  title: propTitle.trim(),
                  description: propDesc.trim(),
                  voteType: 'policy_proposal',
                  noDeadline: propNoDeadline,
                  deadlineMinutes: Number(propDeadlineMin) || 1440,
                }),
              });
              setPropTitle('');
              setPropDesc('');
              return isSuperAdmin
                ? 'Vote lancé immédiatement.'
                : 'Proposition transmise au Super Administrateur pour lancement.';
            });
          }}
          className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
        >
          <input
            type="text"
            required
            placeholder="Titre du scrutin (≥ 5 caractères)"
            value={propTitle}
            onChange={(e) => setPropTitle(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={5}
              max={43200}
              disabled={propNoDeadline}
              value={propDeadlineMin}
              onChange={(e) => setPropDeadlineMin(e.target.value)}
              placeholder="Durée (minutes)"
              className="w-32 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-50"
            />
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={propNoDeadline}
                onChange={(e) => setPropNoDeadline(e.target.checked)}
              />
              Sans délai
            </label>
          </div>
          <textarea
            required
            rows={2}
            placeholder="Contexte et question soumise au vote (≥ 10 caractères)"
            value={propDesc}
            onChange={(e) => setPropDesc(e.target.value)}
            className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white"
          />
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={busyKey === 'propose_vote'}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black cursor-pointer"
            >
              {isSuperAdmin ? 'Lancer le scrutin' : 'Soumettre la proposition'}
            </button>
          </div>
        </form>
      </div>

      {/* Active & Historical Governance Votes */}
      <div className="space-y-4">
        <h2 className="text-sm font-black text-white px-1">
          Scrutins en cours &amp; décisions ({votes.length})
        </h2>
        {votes.length === 0 ? (
          <div className="rounded-3xl bg-slate-900/90 border border-slate-800 p-8 text-center text-xs text-slate-500">
            Aucun vote enregistré pour le moment.
          </div>
        ) : (
          votes.map((v) => {
            const tally = v.tally || {
              eligibleCount: 0,
              ballotsCastCount: 0,
              pourPct: 0,
              contrePct: 0,
              neutrePct: 100,
              majorityOutcome: 'neutre',
            };
            const myBallot = (v.ballots || []).find(
              (b: any) => String(b.voterEmail || '').toLowerCase() === userEmail.toLowerCase()
            );
            const isKeepRetire = v.voteType === 'novel_competition_keep_retire';

            return (
              <div
                key={v.id}
                className="rounded-3xl bg-slate-900/90 border border-slate-800 p-5 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-cyan-300 text-[10px] font-bold uppercase">
                        {v.voteType === 'novel_competition_launch'
                          ? 'Concours inédit IA'
                          : isKeepRetire
                          ? 'Garder / Retirer'
                          : 'Gouvernance'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          v.status === 'open'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                            : v.status === 'pending_super_admin_launch'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {v.status === 'open'
                          ? 'Ouvert'
                          : v.status === 'pending_super_admin_launch'
                          ? 'En attente de lancement'
                          : v.status === 'rejected_launch'
                          ? 'Lancement refusé'
                          : 'Clôturé'}
                      </span>
                      {v.superAdminOverrodeMajority && (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-black uppercase">
                          Arbitrage contraire à la majorité
                        </span>
                      )}
                      {v.superAdminDecision && !v.superAdminOverrodeMajority && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase">
                          Majorité suivie
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-white">{v.title}</h3>
                    <p className="text-slate-400">{v.description}</p>
                  </div>

                  <div className="text-right text-[11px] text-slate-400 space-y-0.5 shrink-0">
                    <div className="flex items-center justify-end gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {v.deadlineIso === null
                          ? 'Sans délai (concours inédit IA)'
                          : `Échéance : ${new Date(v.deadlineIso).toLocaleString('fr-FR')}`}
                      </span>
                    </div>
                    <div className="font-mono text-slate-300">
                      Participation : {tally.ballotsCastCount} / {tally.eligibleCount} éligibles
                    </div>
                  </div>
                </div>

                {/* Weighted percentage bar (strictly over cast votes!) */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-2 text-[11px] font-bold tabular-nums">
                    <span className="text-emerald-400">Pour : {tally.pourPct}%</span>
                    <span className="text-rose-400">Contre : {tally.contrePct}%</span>
                    <span className="text-slate-300">Neutre : {tally.neutrePct}%</span>
                    <span className="text-cyan-300 uppercase">
                      Tendance pondérée : {tally.majorityOutcome}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: `${tally.pourPct}%` }} />
                    <div className="bg-rose-500 h-full" style={{ width: `${tally.contrePct}%` }} />
                    <div className="bg-slate-600 h-full" style={{ width: `${tally.neutrePct}%` }} />
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Les pourcentages sont calculés uniquement sur le poids total des votes exprimés. Si 0 vote est exprimé à l’échéance, le résultat est automatiquement « Neutre ».
                  </div>
                </div>

                {/* Member voting controls (BLOCKED for Super Admin!) */}
                {v.status === 'open' && !isSuperAdmin && (
                  <div className="pt-2 border-t border-slate-800 space-y-2">
                    <input
                      type="text"
                      placeholder="Commentaire facultatif justifiant votre vote"
                      value={ballotComments[v.id] || ''}
                      onChange={(e) => setBallotComments((p) => ({ ...p, [v.id]: e.target.value }))}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => castBallot(v.id, 'pour')}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                      >
                        Voter POUR
                      </button>
                      <button
                        type="button"
                        onClick={() => castBallot(v.id, 'contre')}
                        className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
                      >
                        Voter CONTRE
                      </button>
                      <button
                        type="button"
                        onClick={() => castBallot(v.id, 'neutre')}
                        className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold cursor-pointer"
                      >
                        Voter NEUTRE
                      </button>
                      {myBallot && (
                        <span className="text-[11px] text-cyan-300 font-semibold">
                          Votre vote actuel : {String(myBallot.choice).toUpperCase()} (poids {myBallot.weightSnapshot})
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {v.status === 'open' && isSuperAdmin && (
                  <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300">
                    Le Super Administrateur <strong>ne vote pas</strong> — il dispose du droit de décision souveraine finale ci-dessous (y compris avant la fin du délai ou contre la majorité).
                  </div>
                )}

                {/* Super Admin launch approval for member-proposed votes */}
                {v.status === 'pending_super_admin_launch' && isSuperAdmin && (
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(`launch_${v.id}`, async () => {
                          await authedFetch(`/api/admin/votes/${encodeURIComponent(v.id)}/launch`, {
                            method: 'POST',
                            body: JSON.stringify({ approve: true, deadlineMinutes: 1440 }),
                          });
                          return 'Vote officiellement ouvert aux membres éligibles.';
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                    >
                      Lancer ce vote
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void runAction(`rej_launch_${v.id}`, async () => {
                          await authedFetch(`/api/admin/votes/${encodeURIComponent(v.id)}/launch`, {
                            method: 'POST',
                            body: JSON.stringify({ approve: false }),
                          });
                          return 'Demande de lancement refusée.';
                        })
                      }
                      className="px-4 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold cursor-pointer"
                    >
                      Refuser le lancement
                    </button>
                  </div>
                )}

                {/* Super Admin sovereign final decision (available before deadline too!) */}
                {isSuperAdmin && !v.superAdminDecision && v.status !== 'pending_super_admin_launch' && v.status !== 'rejected_launch' && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold text-amber-300 uppercase">
                      Décision souveraine finale du Super Administrateur
                    </div>
                    <input
                      type="text"
                      placeholder="Motif public de votre décision finale (traçable pour les membres)"
                      value={decisionNotes[v.id] || ''}
                      onChange={(e) => setDecisionNotes((p) => ({ ...p, [v.id]: e.target.value }))}
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(`dec_yes_${v.id}`, async () => {
                            const res = await authedFetch(`/api/admin/votes/${encodeURIComponent(v.id)}/decide`, {
                              method: 'POST',
                              body: JSON.stringify({
                                decision: isKeepRetire ? 'keep' : 'adopt',
                                note: decisionNotes[v.id] || '',
                              }),
                            });
                            return res.updatedEdition?.startsAtIso
                              ? `Adopté ! Concours programmé pour débuter le ${new Date(res.updatedEdition.startsAtIso).toLocaleString('fr-FR')}.`
                              : 'Décision finale positive enregistrée.';
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                      >
                        {isKeepRetire ? 'Décision : GARDER définitivement' : 'Décision : ADOPTER'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void runAction(`dec_no_${v.id}`, async () => {
                            await authedFetch(`/api/admin/votes/${encodeURIComponent(v.id)}/decide`, {
                              method: 'POST',
                              body: JSON.stringify({
                                decision: isKeepRetire ? 'retire' : 'reject',
                                note: decisionNotes[v.id] || '',
                              }),
                            });
                            return 'Décision finale négative enregistrée (traçabilité majorité préservée).';
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer"
                      >
                        {isKeepRetire ? 'Décision : RETIRER' : 'Décision : REJETER (Veto)'}
                      </button>
                    </div>
                  </div>
                )}

                {v.superAdminDecision && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-0.5">
                    <div className="font-bold text-white">
                      Décision finale : {String(v.superAdminDecision).toUpperCase()} · par {v.superAdminDecidedByEmail}
                    </div>
                    {v.superAdminDecisionNote && <div>Motif : {v.superAdminDecisionNote}</div>}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
