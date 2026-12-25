import React, { useMemo, useState } from 'react';
import { ShieldAlert, CheckCircle2, PackageCheck, AlertTriangle } from 'lucide-react';

interface SbomPackage {
  id: string;
  name: string;
  version: string;
  license: 'MIT' | 'Apache-2.0' | 'GPL-3.0-incompatible' | 'Inconnue';
  maintainerStatus: 'actif' | 'abandonne' | 'inconnu';
  knownIssue: string | null;
  expectedDecision: 'approuver' | 'mettre_a_jour' | 'bloquer';
  rationale: string;
}

const FICTIONAL_SBOM: SbomPackage[] = [
  {
    id: 'pkg_date_helper',
    name: 'aehs-date-format (fictif)',
    version: '2.4.1',
    license: 'MIT',
    maintainerStatus: 'actif',
    knownIssue: null,
    expectedDecision: 'approuver',
    rationale: 'Licence MIT permissive, maintenance active et aucune faille connue dans la fiche fictive.',
  },
  {
    id: 'pkg_legacy_parser',
    name: 'xml-fast-legacy (fictif)',
    version: '0.9.3',
    license: 'Apache-2.0',
    maintainerStatus: 'actif',
    knownIssue: 'Alerte fictive : correction disponible en v1.4.0 (validation d’entrée insuffisante).',
    expectedDecision: 'mettre_a_jour',
    rationale: 'Une version corrigée existe : la bonne pratique consiste à mettre à jour et re-tester.',
  },
  {
    id: 'pkg_typosquat',
    name: 'exprss-core-helper (fictif)',
    version: '1.0.0',
    license: 'Inconnue',
    maintainerStatus: 'inconnu',
    knownIssue: 'Nom très proche d’un paquet connu (risque de typosquattage), aucune licence vérifiée.',
    expectedDecision: 'bloquer',
    rationale: 'Typosquattage probable et absence de licence : blocage immédiat avant audit.',
  },
  {
    id: 'pkg_gpl_conflict',
    name: 'pdf-chart-suite (fictif)',
    version: '3.1.2',
    license: 'GPL-3.0-incompatible',
    maintainerStatus: 'abandonne',
    knownIssue: 'Licence copyleft incompatible avec la politique interne fictive et dépôt archivé.',
    expectedDecision: 'bloquer',
    rationale: 'Double risque juridique (licence incompatible) et technique (mainteneur absent).',
  },
];

export const SoftwareSupplyChainPanel: React.FC = () => {
  const [decisions, setDecisions] = useState<Record<string, 'approuver' | 'mettre_a_jour' | 'bloquer'>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = useMemo(() => {
    let ok = 0;
    for (const pkg of FICTIONAL_SBOM) {
      if (decisions[pkg.id] === pkg.expectedDecision) ok += 1;
    }
    return { ok, total: FICTIONAL_SBOM.length, pct: Math.round((ok / FICTIONAL_SBOM.length) * 100) };
  }, [decisions]);

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="flex items-center gap-2 font-display font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
          <PackageCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          <span>Laboratoire pédagogique : Chaîne logicielle (SBOM & Dépendances)</span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-[#0F4C81] dark:text-[#38BDF8]">
          Simulation locale fictive · aucun scan réseau
        </span>
      </div>

      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
        Examinez chaque dépendance logicielle fictive (licence, maintenance, alerte de sécurité) et décidez : approuver, mettre à jour ou bloquer.
      </p>

      <div className="space-y-2.5">
        {FICTIONAL_SBOM.map((pkg) => {
          const picked = decisions[pkg.id];
          const isCorrect = submitted && picked === pkg.expectedDecision;
          return (
            <div
              key={pkg.id}
              className="p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold font-mono text-[#0F172A] dark:text-[#F1F5F9]">{pkg.name}</span>{' '}
                  <span className="text-[10px] text-[#475569] dark:text-[#94A3B8]">v{pkg.version}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]">
                    Licence : {pkg.license}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]">
                    Statut : {pkg.maintainerStatus}
                  </span>
                </div>
              </div>

              {pkg.knownIssue && (
                <div className="flex items-start gap-1.5 text-[11px] text-[#B45309] dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{pkg.knownIssue}</span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {(['approuver', 'mettre_a_jour', 'bloquer'] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setDecisions((prev) => ({ ...prev, [pkg.id]: choice }));
                    }}
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer border transition-colors ${
                      picked === choice
                        ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                        : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146]'
                    }`}
                  >
                    {choice === 'approuver'
                      ? 'Approuver'
                      : choice === 'mettre_a_jour'
                      ? 'Mettre à jour'
                      : 'Bloquer'}
                  </button>
                ))}
              </div>

              {submitted && (
                <div
                  className={`p-2 rounded-lg text-[11px] flex items-start gap-1.5 ${
                    isCorrect
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span>
                    <strong>Décision recommandée : {pkg.expectedDecision.replace('_', ' ')}</strong> — {pkg.rationale}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSubmitted(true)}
          disabled={Object.keys(decisions).length < FICTIONAL_SBOM.length}
          className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer disabled:opacity-50 transition-colors"
        >
          Valider mon audit SBOM
        </button>
        {submitted && (
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            Score d’audit : {score.ok}/{score.total} ({score.pct} %)
          </div>
        )}
      </div>
    </div>
  );
};
