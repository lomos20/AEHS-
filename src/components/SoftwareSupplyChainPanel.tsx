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
    <div className="rounded-xl bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042] p-4 sm:p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
        <div className="flex items-center gap-2 font-bold text-sm text-[#050505] dark:text-[#E4E6EB]">
          <PackageCheck className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" />
          <span>Laboratoire pédagogique : Chaîne logicielle (SBOM & Dépendances)</span>
        </div>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-200">
          Simulation locale fictive · aucun scan réseau
        </span>
      </div>

      <p className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
        Examinez chaque dépendance logicielle fictive (licence, maintenance, alerte de sécurité) et décidez : approuver, mettre à jour ou bloquer.
      </p>

      <div className="space-y-2.5">
        {FICTIONAL_SBOM.map((pkg) => {
          const picked = decisions[pkg.id];
          const isCorrect = submitted && picked === pkg.expectedDecision;
          return (
            <div
              key={pkg.id}
              className="p-3 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold font-mono text-[#050505] dark:text-[#E4E6EB]">{pkg.name}</span>{' '}
                  <span className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">v{pkg.version}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]">
                    Licence : {pkg.license}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]">
                    Statut : {pkg.maintainerStatus}
                  </span>
                </div>
              </div>

              {pkg.knownIssue && (
                <div className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300">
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
                    className={`px-3 py-1 rounded-lg font-semibold cursor-pointer border ${
                      picked === choice
                        ? 'bg-[#1877F2] text-white border-[#1877F2]'
                        : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042]'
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
          className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer disabled:opacity-50"
        >
          Valider mon audit SBOM
        </button>
        {submitted && (
          <div className="font-bold text-[#050505] dark:text-[#E4E6EB]">
            Score d’audit : {score.ok}/{score.total} ({score.pct} %)
          </div>
        )}
      </div>
    </div>
  );
};
