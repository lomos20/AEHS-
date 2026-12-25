import React, { useState, useEffect } from 'react';
import {
  Landmark,
  Users,
  Search,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Vote,
} from 'lucide-react';
import { VirtualLifeState, RepublicRoleRecord } from '../types/virtualLife';
import { fetchRepublicRoles, saveRepublicRole, searchRegisteredUsernames } from '../firebase';
import { CivicAndFieldLabPanel } from './CivicAndFieldLabPanel';
import { getStageOrderFromId } from '../utils/competencyGating';

interface VirtualRepublicHubProps {
  life: VirtualLifeState;
  uid: string;
  onRewardCoins: (amount: number, reason: string) => void;
}

const REPUBLIC_POSTS = [
  { roleId: 'president', roleTitle: 'Président(e) de la République AEHS', defaultAi: 'Président IA — Conseil Exécutif' },
  { roleId: 'min_finances', roleTitle: 'Ministre des Finances & Budget', defaultAi: 'Ministre IA Finances (SYSCOHADA)' },
  { roleId: 'gov_bcc', roleTitle: 'Gouverneur(e) de la Banque Centrale', defaultAi: 'Gouverneur IA Politique Monétaire' },
  { roleId: 'min_economie', roleTitle: 'Ministre de l’Économie & Mines', defaultAi: 'Ministre IA Chaînes de Valeur' },
  { roleId: 'depute_eco', roleTitle: 'Président Commission Économique (Assemblée)', defaultAi: 'Député IA Contrôle Parlementaire' },
  { roleId: 'maire_kinshasa', roleTitle: 'Maire / Bourgmestre Urbain', defaultAi: 'Maire IA Services Publics' },
  { roleId: 'cour_comptes', roleTitle: 'Premier Président Cour des Comptes', defaultAi: 'Auditeur IA Anti-Corruption' },
];

export const VirtualRepublicHub: React.FC<VirtualRepublicHubProps> = ({
  life,
  uid,
  onRewardCoins,
}) => {
  const [roles, setRoles] = useState<RepublicRoleRecord[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<string>('min_finances');

  // Macro indicators
  const [nationalBudgetUsdM, setNationalBudgetUsdM] = useState(14500);
  const [growthPct, setGrowthPct] = useState(5.4);
  const [inflationPct, setInflationPct] = useState(8.2);
  const [transparencyScore, setTransparencyScore] = useState(74);

  // Policy submission
  const [policyTitle, setPolicyTitle] = useState('Digitalisation TVA & Fonds d’Industrialisation PME');
  const [policySummary, setPolicySummary] = useState('');
  const [budgetDeltaPct, setBudgetDeltaPct] = useState(4);
  const [taxDeltaPct, setTaxDeltaPct] = useState(-1);
  const [antiCorruptionStrictness, setAntiCorruptionStrictness] = useState(82);
  const [submittingPolicy, setSubmittingPolicy] = useState(false);
  const [simFeedback, setSimFeedback] = useState<{
    passedVote: boolean;
    parliamentVoteRatio: string;
    ministersFeedback: string[];
    consequenceSummary: string;
  } | null>(null);

  // Recommend real @username for a cabinet role
  const [searchQuery, setSearchQuery] = useState('');
  const [userResults, setUserResults] = useState<
    Array<{ username: string; uid: string; displayName: string; stageTitle: string }>
  >([]);
  const [nominationStatus, setNominationStatus] = useState('');

  useEffect(() => {
    fetchRepublicRoles()
      .then((rows) => {
        if (rows.length > 0) {
          setRoles(rows);
        } else {
          setRoles(
            REPUBLIC_POSTS.map((p) => ({
              roleId: p.roleId,
              roleTitle: p.roleTitle,
              holderType: 'ai',
              holderUid: 'ai_minister',
              holderUsername: '',
              holderName: p.defaultAi,
              recommendedByUsername: '',
              competenceScore: 86,
              lastPolicySummary: 'Gestion macroéconomique en veille.',
              updatedAtMs: Date.now(),
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const activePost =
    REPUBLIC_POSTS.find((p) => p.roleId === selectedPostId) || REPUBLIC_POSTS[1];

  const handleSearchUsers = async () => {
    const rows = await searchRegisteredUsernames(searchQuery);
    setUserResults(rows);
  };

  const handleAssumePost = async () => {
    if (life.isMinorProtected) {
      setNominationStatus('Mode Enfant actif (2–12 ans) : vous pouvez simuler vos décisions localement sans publication publique.');
      return;
    }
    const updatedRole: RepublicRoleRecord = {
      roleId: activePost.roleId,
      roleTitle: activePost.roleTitle,
      holderType: 'user',
      holderUid: uid,
      holderUsername: life.username || 'membre_aehs',
      holderName: life.learnerName,
      recommendedByUsername: life.username || '',
      competenceScore: Math.min(100, Math.round((life.skills.economie + life.skills.logique + life.skills.social) / 3) + 25),
      lastPolicySummary: `Prise de fonction officielle de ${life.learnerName}.`,
      updatedAtMs: Date.now(),
    };
    setRoles((prev) => {
      const exists = prev.some((r) => r.roleId === updatedRole.roleId);
      return exists ? prev.map((r) => (r.roleId === updatedRole.roleId ? updatedRole : r)) : [...prev, updatedRole];
    });
    try {
      await saveRepublicRole(updatedRole);
      setNominationStatus(`Vous exercez désormais le poste : ${activePost.roleTitle}.`);
    } catch {
      setNominationStatus('Poste mis à jour pour votre session.');
    }
  };

  const handleRecommendCandidate = async (candidate: {
    username: string;
    uid: string;
    displayName: string;
    stageTitle: string;
  }) => {
    if (life.isMinorProtected) {
      setNominationStatus('Les nominations publiques sont réservées aux membres 13+.');
      return;
    }
    const updatedRole: RepublicRoleRecord = {
      roleId: activePost.roleId,
      roleTitle: activePost.roleTitle,
      holderType: 'user',
      holderUid: candidate.uid,
      holderUsername: candidate.username,
      holderName: candidate.displayName,
      recommendedByUsername: life.username || life.learnerName,
      competenceScore: 84,
      lastPolicySummary: `Recommandé(e) par @${life.username || life.learnerName} — candidat(e) invité(e) à prouver sa compétence.`,
      updatedAtMs: Date.now(),
    };
    setRoles((prev) => {
      const exists = prev.some((r) => r.roleId === updatedRole.roleId);
      return exists ? prev.map((r) => (r.roleId === updatedRole.roleId ? updatedRole : r)) : [...prev, updatedRole];
    });
    try {
      await saveRepublicRole(updatedRole);
      setNominationStatus(`@${candidate.username} recommandé(e) au poste de ${activePost.roleTitle} !`);
    } catch {
      setNominationStatus(`Recommandation enregistrée localement pour @${candidate.username}.`);
    }
  };

  const handleSubmitPolicy = async () => {
    if (!policySummary.trim()) return;
    setSubmittingPolicy(true);
    try {
      const resp = await fetch('/api/republic-sim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: life.learnerName,
          roleTitle: activePost.roleTitle,
          policyTitle,
          policySummary,
          budgetDeltaPct,
          taxDeltaPct,
          antiCorruptionStrictness,
        }),
      });
      const data = await resp.json();
      if (data.success) {
        setSimFeedback({
          passedVote: data.passedVote,
          parliamentVoteRatio: data.parliamentVoteRatio,
          ministersFeedback: data.ministersFeedback || [],
          consequenceSummary: data.consequenceSummary,
        });
        setGrowthPct((prev) => Number((prev + (data.growthDeltaPct || 0) * 0.3).toFixed(1)));
        setInflationPct((prev) => Math.max(1.2, Number((prev + (data.inflationDeltaPct || 0) * 0.3).toFixed(1))));
        setNationalBudgetUsdM((prev) => Math.round(prev * (1 + budgetDeltaPct / 100)));
        setTransparencyScore(Math.round((transparencyScore + antiCorruptionStrictness) / 2));
        if (data.passedVote) {
          onRewardCoins(25, `Loi adoptée en République Virtuelle AEHS (${activePost.roleTitle})`);
        }
      }
    } finally {
      setSubmittingPolicy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1877F2] dark:text-[#4599FF]">
              Pays Virtuel AEHS · Gouvernance Publique · Recommandations @username
            </p>
            <h2 className="text-2xl font-bold text-[#050505] dark:text-[#E4E6EB] mt-1">
              République Virtuelle AEHS
            </h2>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] mt-1">
              Occupez un poste gouvernemental ou parlementaire, débattez avec les ministres IA, votez le budget national ou recommandez un membre réel (@username) pour diriger un ministère.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className="p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A]">
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Budget National</div>
            <div className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB] tabular-nums mt-0.5">
              {nationalBudgetUsdM.toLocaleString('fr-FR')} M$
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A]">
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Croissance PIB</div>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
              +{growthPct}%
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A]">
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Inflation</div>
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
              {inflationPct}%
            </div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A]">
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Transparence Cour des Comptes</div>
            <div className="text-lg font-bold text-[#1877F2] dark:text-[#4599FF] tabular-nums mt-0.5">
              {transparencyScore}/100
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5 text-[#1877F2] dark:text-[#4599FF]" />
            <h3 className="text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
              Conseil des Ministres & Postes
            </h3>
          </div>
          <div className="space-y-2">
            {REPUBLIC_POSTS.map((post) => {
              const current = roles.find((r) => r.roleId === post.roleId);
              const isSelected = selectedPostId === post.roleId;
              return (
                <button
                  key={post.roleId}
                  type="button"
                  onClick={() => setSelectedPostId(post.roleId)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-[#1877F2] bg-[#E7F3FF] dark:bg-[#263951]'
                      : 'border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] hover:border-[#1877F2]/50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{post.roleTitle}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Titulaire : {current ? current.holderName : post.defaultAi}
                    {current?.holderUsername ? ` (@${current.holderUsername})` : ''}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAssumePost}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
          >
            Prendre ce poste pour ma simulation
          </button>

          {!life.isMinorProtected && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Recommander un membre réel (@username) pour ce poste
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="@nom_utilisateur"
                  className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleSearchUsers}
                  className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Search className="w-3.5 h-3.5" /> Chercher
                </button>
              </div>
              {userResults.length > 0 && (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {userResults.map((u) => (
                    <div
                      key={u.username}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] text-xs"
                    >
                      <span className="truncate text-[#050505] dark:text-[#E4E6EB]">
                        @{u.username} · {u.displayName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRecommendCandidate(u)}
                        className="text-[#1877F2] dark:text-[#4599FF] font-semibold shrink-0"
                      >
                        Nommer
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {nominationStatus && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{nominationStatus}</p>
          )}
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-xs font-medium text-[#1877F2] dark:text-[#4599FF]">
                Poste actif : {activePost.roleTitle}
              </span>
              <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
                Projet de Loi / Décision Gouvernementale
              </h3>
            </div>
            <Vote className="w-5 h-5 text-[#1877F2] dark:text-[#4599FF]" />
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Titre de la réforme ou du décret
              </label>
              <input
                type="text"
                value={policyTitle}
                onChange={(e) => setPolicyTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Exposé des motifs et financement chiffré
              </label>
              <textarea
                rows={4}
                value={policySummary}
                onChange={(e) => setPolicySummary(e.target.value)}
                placeholder="Expliquez comment vous financez cette politique publique, son impact sur l'emploi, les entreprises et l'équilibre budgétaire..."
                className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Dépenses publiques</span>
                  <span className="tabular-nums">{budgetDeltaPct > 0 ? `+${budgetDeltaPct}%` : `${budgetDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min={-15}
                  max={20}
                  value={budgetDeltaPct}
                  onChange={(e) => setBudgetDeltaPct(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Pression fiscale</span>
                  <span className="tabular-nums">{taxDeltaPct > 0 ? `+${taxDeltaPct}%` : `${taxDeltaPct}%`}</span>
                </div>
                <input
                  type="range"
                  min={-8}
                  max={8}
                  value={taxDeltaPct}
                  onChange={(e) => setTaxDeltaPct(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <span>Contrôle Anti-Corruption</span>
                  <span className="tabular-nums">{antiCorruptionStrictness}/100</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={antiCorruptionStrictness}
                  onChange={(e) => setAntiCorruptionStrictness(Number(e.target.value))}
                  className="w-full mt-2"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={submittingPolicy || !policySummary.trim()}
              onClick={handleSubmitPolicy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Users className="w-4 h-4" />
              {submittingPolicy ? 'Délibération du Conseil & Parlement IA...' : 'Soumettre au Conseil & Voter la Loi'}
            </button>
          </div>

          {simFeedback && (
            <div className="p-5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                    simFeedback.passedVote
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {simFeedback.passedVote ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  {simFeedback.passedVote ? 'Projet Adopté' : 'Projet Rejeté / À Réviser'}
                </span>
                <span className="text-xs font-mono font-semibold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                  {simFeedback.parliamentVoteRatio}
                </span>
              </div>
              <p className="text-sm text-[#050505] dark:text-[#E4E6EB]">{simFeedback.consequenceSummary}</p>
              <div className="space-y-1.5 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042]">
                {simFeedback.ministersFeedback.map((m, i) => (
                  <p key={i} className="text-xs text-[#65676B] dark:text-[#B0B3B8] flex items-start gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF] shrink-0 mt-0.5" />
                    <span>{m}</span>
                  </p>
                ))}
              </div>
              <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Les indicateurs nationaux ci-dessus ont été mis à jour en temps réel.</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <CivicAndFieldLabPanel stageOrder={getStageOrderFromId(life.currentStageId)} />
    </div>
  );
};
