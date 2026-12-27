import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Scale,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';

interface FiscalVersion {
  id: 'lf_2024' | 'lf_2025' | 'lf_2026';
  label: string;
  effectiveDate: string;
  tvaPct: number;
  ibpPct: number;
  minIbpTurnoverPct: number;
  cnssEmployeePct: number;
  cnssEmployerPct: number;
  onemEmployerPct: number;
  iprExemptionMonthlyCdf: number;
  latePenaltyPct: number;
  note: string;
}

const FISCAL_VERSIONS: FiscalVersion[] = [
  {
    id: 'lf_2026',
    label: 'Loi de Finances 2026 (Pédagogique)',
    effectiveDate: '01/01/2026',
    tvaPct: 16,
    ibpPct: 30,
    minIbpTurnoverPct: 1,
    cnssEmployeePct: 5,
    cnssEmployerPct: 13,
    onemEmployerPct: 0.2,
    iprExemptionMonthlyCdf: 162000,
    latePenaltyPct: 10,
    note: 'Télédéclaration DGI/CNSS généralisée ; barème pédagogique aligné sur les taux standards en vigueur à confirmer au Journal Officiel.',
  },
  {
    id: 'lf_2025',
    label: 'Loi de Finances 2025',
    effectiveDate: '01/01/2025',
    tvaPct: 16,
    ibpPct: 30,
    minIbpTurnoverPct: 1,
    cnssEmployeePct: 5,
    cnssEmployerPct: 13,
    onemEmployerPct: 0.2,
    iprExemptionMonthlyCdf: 162000,
    latePenaltyPct: 10,
    note: 'Référentiel antérieur conservé pour les exercices clos en 2025 et les contrôles comparatifs.',
  },
  {
    id: 'lf_2024',
    label: 'Loi de Finances 2024',
    effectiveDate: '01/01/2024',
    tvaPct: 16,
    ibpPct: 30,
    minIbpTurnoverPct: 1,
    cnssEmployeePct: 5,
    cnssEmployerPct: 13,
    onemEmployerPct: 0.2,
    iprExemptionMonthlyCdf: 162000,
    latePenaltyPct: 10,
    note: 'Référentiel historique 2024 utile pour la révision comptable et la régularisation d’exercices antérieurs.',
  },
];

const DECLARATION_CALENDAR = [
  { deadline: 'Le 10 de chaque mois', obligation: 'CNSS (cotisations sociales 5 % + 13 %)', authority: 'CNSS' },
  { deadline: 'Le 15 de chaque mois', obligation: 'TVA mensuelle, IPR retenu à la source, ONEM & INPP', authority: 'DGI / ONEM / INPP' },
  { deadline: 'Avant le 30 avril', obligation: 'Déclaration annuelle IBP & dépôt des états financiers SYSCOHADA', authority: 'DGI / Guichet Unique' },
  { deadline: 'Acomptes provisionnels', obligation: 'Versement des acomptes IBP selon le régime fiscal applicable', authority: 'DGI' },
];

// Calcul pédagogique progressif mensuel de l'IPR (CDF)
function computeMonthlyIprCdf(taxableMonthlyCdf: number): number {
  const b1 = 162000;
  const b2 = 1800000;
  const b3 = 3600000;
  let tax = 0;
  if (taxableMonthlyCdf > b1) {
    tax += (Math.min(taxableMonthlyCdf, b2) - b1) * 0.03;
  }
  if (taxableMonthlyCdf > b2) {
    tax += (Math.min(taxableMonthlyCdf, b3) - b2) * 0.15;
  }
  if (taxableMonthlyCdf > b3) {
    tax += (taxableMonthlyCdf - b3) * 0.30;
  }
  // Plafonnement pédagogique à 30% du brut imposable
  return Math.round(Math.min(tax, taxableMonthlyCdf * 0.3));
}

export const RdcTaxAndZlecafSimulator: React.FC = () => {
  const [versionId, setVersionId] = useState<FiscalVersion['id']>('lf_2026');
  const [annualTurnoverCdf, setAnnualTurnoverCdf] = useState<number>(80_000_000);
  const [deductiblePurchasesCdf, setDeductiblePurchasesCdf] = useState<number>(42_000_000);
  const [operatingExpensesCdf, setOperatingExpensesCdf] = useState<number>(18_000_000);
  const [headcount, setHeadcount] = useState<number>(8);
  const [avgMonthlyGrossCdf, setAvgMonthlyGrossCdf] = useState<number>(650_000);
  const [includeExpatIere, setIncludeExpatIere] = useState<boolean>(false);
  const [monthsLate, setMonthsLate] = useState<number>(0);

  const version = useMemo(
    () => FISCAL_VERSIONS.find((v) => v.id === versionId) || FISCAL_VERSIONS[0],
    [versionId]
  );

  // INPP taux pédagogique selon taille de l'effectif (3% <= 50, 2% 51-300, 1% > 300)
  const inppPct = headcount > 300 ? 1 : headcount > 50 ? 2 : 3;

  const calc = useMemo(() => {
    const tvaCollected = annualTurnoverCdf * (version.tvaPct / 100);
    const tvaDeductible = deductiblePurchasesCdf * (version.tvaPct / 100);
    const tvaNetPayable = Math.max(0, tvaCollected - tvaDeductible);
    const tvaCredit = Math.max(0, tvaDeductible - tvaCollected);

    const monthlyPayrollGross = headcount * avgMonthlyGrossCdf;
    const annualPayrollGross = monthlyPayrollGross * 12;

    const cnssEmployeeAnnual = annualPayrollGross * (version.cnssEmployeePct / 100);
    const cnssEmployerAnnual = annualPayrollGross * (version.cnssEmployerPct / 100);
    const onemAnnual = annualPayrollGross * (version.onemEmployerPct / 100);
    const inppAnnual = annualPayrollGross * (inppPct / 100);

    const monthlyTaxablePerWorker = Math.max(
      0,
      avgMonthlyGrossCdf * (1 - version.cnssEmployeePct / 100)
    );
    const iprPerWorkerMonthly = computeMonthlyIprCdf(monthlyTaxablePerWorker);
    const iprAnnualTotal = iprPerWorkerMonthly * headcount * 12;
    const iereAnnual = includeExpatIere ? annualPayrollGross * 0.0625 : 0; // estimation pédagogique 25% sur part expat (25% masse)

    const accountingProfit = Math.max(
      0,
      annualTurnoverCdf -
        deductiblePurchasesCdf -
        operatingExpensesCdf -
        annualPayrollGross -
        cnssEmployerAnnual -
        onemAnnual -
        inppAnnual
    );
    const ibpTheoretical = accountingProfit * (version.ibpPct / 100);
    const ibpMinimum = annualTurnoverCdf * (version.minIbpTurnoverPct / 100);
    const ibpDue = Math.max(ibpTheoretical, ibpMinimum);

    const baseFiscalSocial =
      tvaNetPayable +
      ibpDue +
      cnssEmployerAnnual +
      onemAnnual +
      inppAnnual +
      iereAnnual;
    const latePenalty =
      monthsLate > 0 ? baseFiscalSocial * ((version.latePenaltyPct / 100) + 0.01 * monthsLate) : 0;

    return {
      tvaCollected,
      tvaDeductible,
      tvaNetPayable,
      tvaCredit,
      annualPayrollGross,
      cnssEmployeeAnnual,
      cnssEmployerAnnual,
      onemAnnual,
      inppAnnual,
      iprPerWorkerMonthly,
      iprAnnualTotal,
      iereAnnual,
      accountingProfit,
      ibpTheoretical,
      ibpMinimum,
      ibpDue,
      latePenalty,
      totalEmployerCharge: baseFiscalSocial + latePenalty,
      netWorkerMonthly: Math.max(
        0,
        avgMonthlyGrossCdf - avgMonthlyGrossCdf * (version.cnssEmployeePct / 100) - iprPerWorkerMonthly
      ),
    };
  }, [
    annualTurnoverCdf,
    deductiblePurchasesCdf,
    operatingExpensesCdf,
    headcount,
    avgMonthlyGrossCdf,
    includeExpatIere,
    monthsLate,
    version,
    inppPct,
  ]);

  const fmt = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} CDF`;

  return (
    <div className="space-y-5">
      {/* Header + Version Selector */}
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
              Module 80 · Simulateur fiscal et social versionné (RDC)
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              TVA, IBP, IPR, CNSS, ONEM, INPP, Échéances & Régularisations
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Modélisation complète selon la version réglementaire choisie · {version.effectiveDate} · {version.note}
            </p>
          </div>
          <select
            value={versionId}
            onChange={(e) => setVersionId(e.target.value as FiscalVersion['id'])}
            className="min-h-[42px] px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            {FISCAL_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        {/* Mandatory distinction: pedagogical simulation vs real tax filing */}
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
          <div>
            <strong>Distinction obligatoire : calcul pédagogique ≠ déclaration fiscale réelle.</strong>{' '}
            Cet outil permet de s’entraîner et de comprendre les mécanismes fiscaux et sociaux congolais. Avant tout dépôt officiel auprès de la DGI, de la CNSS, de l’ONEM ou de l’INPP, faites valider les taux, exonérations sectorielles et formulaires actualisés par un expert-comptable agréé.
          </div>
        </div>
      </div>

      {/* Interactive Inputs & Live Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Controls */}
        <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Hypothèses d’exploitation</span>
          </h3>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Chiffre d’affaires HT annuel (CDF)</span>
            <input
              type="number"
              min={0}
              value={annualTurnoverCdf}
              onChange={(e) => setAnnualTurnoverCdf(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Achats HT avec TVA déductible (CDF)</span>
            <input
              type="number"
              min={0}
              value={deductiblePurchasesCdf}
              onChange={(e) => setDeductiblePurchasesCdf(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Autres charges d’exploitation (CDF)</span>
            <input
              type="number"
              min={0}
              value={operatingExpensesCdf}
              onChange={(e) => setOperatingExpensesCdf(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Effectif</span>
              <input
                type="number"
                min={0}
                max={2000}
                value={headcount}
                onChange={(e) => setHeadcount(Math.max(0, Math.min(2000, Number(e.target.value) || 0)))}
                className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Salaire brut/mois</span>
              <input
                type="number"
                min={0}
                value={avgMonthlyGrossCdf}
                onChange={(e) => setAvgMonthlyGrossCdf(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Simulation de régularisation (mois de retard : {monthsLate})
            </span>
            <input
              type="range"
              min={0}
              max={12}
              value={monthsLate}
              onChange={(e) => setMonthsLate(Number(e.target.value))}
              className="w-full"
            />
          </label>

          <label className="flex items-center gap-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
            <input
              type="checkbox"
              checked={includeExpatIere}
              onChange={(e) => setIncludeExpatIere(e.target.checked)}
            />
            <span>Inclure simulation IERE (part personnel expatrié)</span>
          </label>
        </div>

        {/* Results */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Synthèse fiscale & sociale annuelle ({version.id.toUpperCase()})</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: `TVA nette à reverser (${version.tvaPct} %)`, value: fmt(calc.tvaNetPayable), sub: calc.tvaCredit > 0 ? `Crédit TVA : ${fmt(calc.tvaCredit)}` : `Collectée ${fmt(calc.tvaCollected)}` },
                { label: `IBP estimé (${version.ibpPct} % / min ${version.minIbpTurnoverPct} % CA)`, value: fmt(calc.ibpDue), sub: `Résultat av. impôt : ${fmt(calc.accountingProfit)}` },
                { label: `CNSS employeur (${version.cnssEmployerPct} %)`, value: fmt(calc.cnssEmployerAnnual), sub: `Salariés (${version.cnssEmployeePct} %) : ${fmt(calc.cnssEmployeeAnnual)}` },
                { label: `INPP (${inppPct} %) & ONEM (${version.onemEmployerPct} %)`, value: fmt(calc.inppAnnual + calc.onemAnnual), sub: `INPP ${inppPct} % selon effectif (${headcount})` },
                { label: 'IPR retenu à la source (salariés)', value: fmt(calc.iprAnnualTotal), sub: `${fmt(calc.iprPerWorkerMonthly)} / salarié / mois` },
                { label: 'Salaire net moyen mensuel', value: fmt(calc.netWorkerMonthly), sub: `Sur brut : ${fmt(avgMonthlyGrossCdf)}` },
              ].map((row) => (
                <div key={row.label} className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3.5 space-y-1">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">{row.label}</div>
                  <div className="text-sm font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">{row.value}</div>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{row.sub}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/20 dark:border-[#38BDF8]/30 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                  Décaissement total employeur estimé (incl. TVA nette & pénalités éventuelles)
                </div>
                <div className="text-xl font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {fmt(calc.totalEmployerCharge)}
                </div>
                {calc.latePenalty > 0 && (
                  <div className="text-xs text-rose-700 dark:text-rose-300 font-semibold">
                    Dont régularisation / pénalités estimées ({monthsLate} mois) : {fmt(calc.latePenalty)}
                  </div>
                )}
              </div>
              <CheckCircle2 className="w-7 h-7 text-[#0F4C81] dark:text-[#38BDF8] shrink-0" />
            </div>
          </div>

          {/* Calendar & Deadlines */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-3 shadow-xs">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Calendrier indicatif des déclarations & échéances (RDC)</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2 pr-3 font-semibold">Échéance</th>
                    <th className="py-2 pr-3 font-semibold">Obligation</th>
                    <th className="py-2 font-semibold">Organisme</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                  {DECLARATION_CALENDAR.map((d) => (
                    <tr key={d.obligation}>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] whitespace-nowrap">{d.deadline}</td>
                      <td className="py-2.5 pr-3 text-[#0F172A] dark:text-[#F1F5F9]">{d.obligation}</td>
                      <td className="py-2.5 text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">{d.authority}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                Vérifiez les éventuelles prorogations d’échéances ou régimes synthétiques (ex. impôt sur le revenu des micro-entreprises) publiés par la DGI.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
