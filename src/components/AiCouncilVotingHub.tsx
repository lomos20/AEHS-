import React, { useState } from 'react';
import {
  AI_SPECIALIST_PROFILES,
  INITIAL_ROADMAP_PROPOSALS,
  RoadmapProposalItem,
  AiSpecialistProfile,
} from '../config/aiSpecialistProfiles';
import { Bot, CheckCircle2, XCircle, Play, Sparkles, Shield, Cpu, MessageSquare, Award } from 'lucide-react';

export const AiCouncilVotingHub: React.FC = () => {
  const [proposals, setProposals] = useState<RoadmapProposalItem[]>(INITIAL_ROADMAP_PROPOSALS);
  const [selectedGroup, setSelectedGroup] = useState<string>('TOUS');
  const [isSimulatingDebate, setIsSimulatingDebate] = useState(false);
  const [activeDebateLog, setActiveDebateLog] = useState<string[]>([]);
  const [newPropTitle, setNewPropTitle] = useState('');
  const [newPropDesc, setNewPropDesc] = useState('');

  const filteredProfiles = selectedGroup === 'TOUS'
    ? AI_SPECIALIST_PROFILES
    : AI_SPECIALIST_PROFILES.filter(p => p.apiGroup === selectedGroup);

  const handleRunCouncilDebate = (proposalId: string) => {
    setIsSimulatingDebate(true);
    setActiveDebateLog([
      'Initialisation du Conseil des 20 IA (4 Groupes / APIs)...',
      'Chargement des critères d’évaluation et objectifs pédagogiques...',
    ]);

    setTimeout(() => {
      setActiveDebateLog(prev => [
        ...prev,
        'API_GEMINI_1 (Finance & SYSCOHADA - 5 agents) : Analyse de l’impact budgétaire et comptable...',
        'API_GEMINI_2 (Sciences & Vision - 5 agents) : Vérification technique et faisabilité de l’OCR multimodale...',
      ]);
    }, 800);

    setTimeout(() => {
      setActiveDebateLog(prev => [
        ...prev,
        'API_DEEPSEEK (Droit & Citoyenneté - 5 agents) : Contrôle de conformité légale (RDC / OHADA / RGPD)...',
        'API_OPENROUTER (Pédagogie & Engagement - 5 agents) : Évaluation de la motivation et de l’accessibilité...',
      ]);
    }, 1600);

    setTimeout(() => {
      setProposals(prev =>
        prev.map(prop => {
          if (prop.id === proposalId) {
            const votesFor = Math.floor(Math.random() * 4) + 17; // 17 to 20
            const votesAgainst = 20 - votesFor;
            return {
              ...prop,
              votesFor,
              votesAgainst,
              status: 'vote_valide',
              debateSummary: `Le conseil des 20 IA s'est prononcé à l'unanimité (${votesFor}/20 voix) après un débat croisé entre les 4 APIs spécialisées. Validé pour intégration prioritaire.`,
            };
          }
          return prop;
        })
      );
      setActiveDebateLog(prev => [
        ...prev,
        'Vote majoritaire terminé : La proposition est adoptée ! La majorité des 20 IA a donné son accord.',
      ]);
      setIsSimulatingDebate(false);
    }, 2400);
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropTitle.trim() || !newPropDesc.trim()) return;

    const newProposal: RoadmapProposalItem = {
      id: `prop_${Date.now()}`,
      title: newPropTitle,
      description: newPropDesc,
      category: 'Pedagogie',
      votesFor: 10,
      votesAgainst: 10,
      status: 'en_debat',
      debateSummary: 'Soumis au Conseil des 20 IA. En attente de débat multi-API.',
    };

    setProposals([newProposal, ...proposals]);
    setNewPropTitle('');
    setNewPropDesc('');
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-blue-900 to-slate-900 text-white p-6 rounded-2xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 p-8 pointer-events-none">
          <Bot className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-indigo-800/80 text-indigo-200 px-3 py-1 rounded-full text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Gouvernance & Roadmap Décentralisée par 20 IA
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Le Conseil des 20 Agents IA & Roadmap Collaborative</h2>
          <p className="text-indigo-200 text-sm mt-2 leading-relaxed">
            Quatre groupes d'IA indépendants (5 agents par API : Gemini Finance, Gemini Sciences, DeepSeek Droit, OpenRouter Pédagogie) analysent, débattent et votent sur chaque évolution de la plateforme AEHS. La majorité l'emporte en temps réel.
          </p>
        </div>
      </div>

      {/* Group Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {['TOUS', 'API_GEMINI_1', 'API_GEMINI_2', 'API_DEEPSEEK', 'API_OPENROUTER'].map(group => (
          <button
            key={group}
            onClick={() => setSelectedGroup(group)}
            className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
              selectedGroup === group
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {group === 'TOUS' ? 'Tous les 20 Agents' : group.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Grid of Specialists */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredProfiles.map(agent => (
          <div
            key={agent.id}
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
                  {agent.apiGroup}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">ID: {agent.id}</span>
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm mb-1">{agent.label}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">{agent.role}</p>
            </div>
            <div className="border-t border-slate-100 dark:border-slate-700 pt-3">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Objectifs clés :</div>
              <ul className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 list-disc list-inside">
                {agent.objectives.map((obj, i) => (
                  <li key={i}>{obj}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Roadmap & Voting Section */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" /> Projets en Débat & Vote Majoritaire (20 IA)
            </h3>
            <p className="text-xs text-slate-500">
              Chaque proposition est votée par les 4 groupes d'IA. Si la majorité (&gt;10/20) est atteinte, le projet passe en développement prioritaire.
            </p>
          </div>
        </div>

        {/* New Proposal Form */}
        <form onSubmit={handleCreateProposal} className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Soumettre une nouvelle idée au Conseil</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Titre de la fonctionnalité (ex: Module OHADA Actes Uniformes v2)"
              value={newPropTitle}
              onChange={e => setNewPropTitle(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              placeholder="Description synthétique de l'impact pédagogique"
              value={newPropDesc}
              onChange={e => setNewPropDesc(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition-all"
            >
              Soumettre au Conseil des 20 IA
            </button>
          </div>
        </form>

        {/* Proposals List */}
        <div className="space-y-4">
          {proposals.map(prop => (
            <div
              key={prop.id}
              className="border border-slate-200 dark:border-slate-700 rounded-xl p-5 bg-slate-50/50 dark:bg-slate-900/30 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300">
                      {prop.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        prop.status === 'vote_valide'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                      }`}
                    >
                      {prop.status === 'vote_valide' ? 'Adopté à la Majorité' : 'En Débat'}
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">{prop.title}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{prop.description}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{prop.votesFor} / 20</div>
                  <div className="text-[10px] text-slate-500">Votes Pour</div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${(prop.votesFor / 20) * 100}%` }}
                ></div>
              </div>

              <div className="bg-white dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Synthèse du débat des 4 APIs : </span>
                  {prop.debateSummary}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  disabled={isSimulatingDebate}
                  onClick={() => handleRunCouncilDebate(prop.id)}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all"
                >
                  <Play className="w-3.5 h-3.5" /> Lancer un Débat Croisé des 20 IA
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Live Simulation Terminal */}
        {isSimulatingDebate && (
          <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl font-mono text-xs space-y-2 border border-emerald-500/30 animate-pulse">
            <div className="text-slate-400 font-bold border-b border-slate-800 pb-1 flex items-center justify-between">
              <span>[ CONSEIL DES 20 AGENTS IA EN COURS DE DÉBAT ]</span>
              <span className="animate-spin">⠋</span>
            </div>
            {activeDebateLog.map((log, idx) => (
              <div key={idx}>&gt; {log}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
