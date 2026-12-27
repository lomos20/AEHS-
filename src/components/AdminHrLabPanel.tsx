import React, { useState } from 'react';
import { Briefcase, CheckCircle2, Loader2, Send, ShieldCheck, Users } from 'lucide-react';
import { HR_LAB_MODULES } from '../data/businessAcademyData';

interface AdminHrLabPanelProps {
  authHeaders: () => Promise<Record<string, string> | null>;
}

interface HrEvalResult {
  scorePct: number;
  verdict: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  recommendedNextStep: string;
  source?: string;
}

export const AdminHrLabPanel: React.FC<AdminHrLabPanelProps> = ({ authHeaders }) => {
  const [selectedId, setSelectedId] = useState(HR_LAB_MODULES[0].id);
  const [candidateCount, setCandidateCount] = useState(6);
  const [baseSalaryUsd, setBaseSalaryUsd] = useState(850);
  const [leaveDaysRequested, setLeaveDaysRequested] = useState(18);
  const [decisionText, setDecisionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<HrEvalResult | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  const activeModule = HR_LAB_MODULES.find((m) => m.id === selectedId) || HR_LAB_MODULES[0];

  const handleEvaluate = async () => {
    setError('');
    setResult(null);
    if (decisionText.trim().length < 30) {
      setError('Rédigez votre décision RH (minimum 30 caractères) avant de soumettre à l’évaluation.');
      return;
    }
    setLoading(true);
    try {
      const headers = (await authHeaders()) || { 'Content-Type': 'application/json' };
      const resp = await fetch('/api/business/evaluate-deliverable', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          context: `Laboratoire RH Administration — ${activeModule.label}`,
          title: activeModule.scenario,
          criteria: [
            'Conformité Code du travail RDC',
            'Équité & non-discrimination',
            'Maîtrise budgétaire / masse salariale',
            'Plan d’action concret et traçable',
          ],
          content: `${decisionText.trim()}\n\n[Paramètres simulation : candidats=${candidateCount}, salaire base=${baseSalaryUsd} USD, congés=${leaveDaysRequested} jours]`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setError(data.error || 'Échec de l’évaluation IA.');
        return;
      }
      setResult(data);
      if (data.scorePct >= 65 && !completedIds.includes(activeModule.id)) {
        setCompletedIds((prev) => [...prev, activeModule.id]);
      }
    } catch {
      setError('Erreur réseau lors de la soumission du cas RH.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="backdrop-blur-2xl bg-slate-900/90 border border-slate-800/80 rounded-3xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>Laboratoire de Ressources Humaines (Session Administration)</span>
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl">
            Simulez les 13 volets RH (recrutement, sélection, entretiens, contrats, intégration, formation, évaluation, rémunération, congés, conflits, motivation, performance et départs) avec supervision humaine obligatoire.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-cyan-300">
          {completedIds.length} / {HR_LAB_MODULES.length} volets validés
        </div>
      </div>

      {/* 13 HR Module Selector */}
      <div className="flex flex-wrap gap-2">
        {HR_LAB_MODULES.map((m) => {
          const isActive = m.id === selectedId;
          const isDone = completedIds.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setSelectedId(m.id);
                setResult(null);
                setError('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isActive
                  ? 'bg-cyan-500 text-slate-950'
                  : isDone
                  ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                  : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scenario + Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Cas pratique actif · {activeModule.label}</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{activeModule.scenario}</p>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800 text-xs">
            <label className="block space-y-1">
              <span className="text-slate-400">Candidats / dossiers concernés</span>
              <input
                type="number"
                min={1}
                max={200}
                value={candidateCount}
                onChange={(e) => setCandidateCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 font-mono tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Salaire de référence mensuel (USD)</span>
              <input
                type="number"
                min={0}
                value={baseSalaryUsd}
                onChange={(e) => setBaseSalaryUsd(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 font-mono tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Jours de congés / délai préavis</span>
              <input
                type="number"
                min={0}
                max={120}
                value={leaveDaysRequested}
                onChange={(e) => setLeaveDaysRequested(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-100 font-mono tabular-nums"
              />
            </label>
          </div>

          <div className="rounded-xl bg-amber-950/30 border border-amber-700/40 p-3 text-[11px] text-amber-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              Charte éthique : l’IA ne décide jamais seule d’une embauche, sanction ou rupture de contrat.
            </span>
          </div>
        </div>

        {/* Decision Editor & Evaluation */}
        <div className="lg:col-span-2 bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-200">
              Votre décision, procédure ou grille RH ({activeModule.label})
            </label>
            <textarea
              rows={7}
              value={decisionText}
              onChange={(e) => setDecisionText(e.target.value)}
              placeholder="Rédigez votre recommandation : critères objectifs, respect du Code du travail RDC, impact budgétaire, communication aux équipes et jalons de suivi..."
              className="w-full px-3.5 py-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              Coût mensuel indicatif simulé (brut) : {(candidateCount * baseSalaryUsd).toLocaleString('fr-FR')} USD
            </span>
            <button
              type="button"
              onClick={() => void handleEvaluate()}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Évaluer la décision RH</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-950/40 border border-rose-800 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <div className="rounded-xl bg-slate-900 border border-slate-700 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white">{result.verdict}</span>
                <span className="font-mono font-bold text-cyan-300 tabular-nums">
                  {result.scorePct} / 100
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">{result.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="font-semibold text-emerald-300">Points forts</div>
                  <ul className="space-y-1 text-slate-300">
                    {result.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-amber-300">Points à renforcer</div>
                  <ul className="space-y-1 text-slate-300">
                    {result.improvements.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
              {result.recommendedNextStep && (
                <div className="pt-2 border-t border-slate-800 text-slate-400">
                  Suite recommandée : <span className="text-slate-200">{result.recommendedNextStep}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
