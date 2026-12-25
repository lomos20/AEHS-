import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  Scale,
  ShieldAlert,
  TrendingDown,
  Users,
} from 'lucide-react';
import {
  DIGITAL_FINANCE_SIM_NOTICE,
  executeSimulatedDigitalFinanceOp,
  runMacroEconomicStressTest,
  runPmeDiagnostic,
  SimulatedTransaction,
} from '../utils/deterministicFinanceEngine';

interface AehsWorkLabPanelsProps {
  stageTitle: string;
}

type LabTab = 'fintech' | 'macro' | 'diagnostic' | 'deliberation';

export const AehsWorkLabPanels: React.FC<AehsWorkLabPanelsProps> = ({ stageTitle }) => {
  const [activeTab, setActiveTab] = useState<LabTab>('fintech');

  // --- Digital Finance Simulator state ---
  const [balanceCdf, setBalanceCdf] = useState(5_000_000);
  const [history, setHistory] = useState<SimulatedTransaction[]>([]);
  const [opType, setOpType] = useState<SimulatedTransaction['type']>('paiement_marchand');
  const [counterparty, setCounterparty] = useState('Fournisseur Katanga Supply (fictif)');
  const [amountInput, setAmountInput] = useState('250000');
  const [opError, setOpError] = useState('');
  const [lastWarnings, setLastWarnings] = useState<string[]>([]);
  const [lastEntry, setLastEntry] = useState<{
    debitAccount: string;
    creditAccount: string;
    label: string;
    amountCdf: number;
  } | null>(null);

  // --- MacroEconomic Stress-Test Lab ---
  const [cdfDepr, setCdfDepr] = useState(12);
  const [inflation, setInflation] = useState(8);
  const [fuelShock, setFuelShock] = useState(15);
  const [copperShift, setCopperShift] = useState(-5);
  const [taxShift, setTaxShift] = useState(0);

  const macroResult = useMemo(
    () =>
      runMacroEconomicStressTest({
        monthlyRevenueCdf: 18_000_000,
        monthlyImportCostCdf: 8_000_000,
        monthlyLocalCostCdf: 6_500_000,
        cashReserveCdf: 12_000_000,
        cdfDepreciationPct: cdfDepr,
        inflationPct: inflation,
        fuelShockPct: fuelShock,
        copperCobaltChangePct: copperShift,
        taxShiftPts: taxShift,
      }),
    [cdfDepr, inflation, fuelShock, copperShift, taxShift]
  );

  // --- PME Diagnostic ---
  const [diagRev, setDiagRev] = useState('15000000');
  const [diagExp, setDiagExp] = useState('12500000');
  const [diagAr, setDiagAr] = useState('4500000');
  const [diagAp, setDiagAp] = useState('2000000');
  const [diagStock, setDiagStock] = useState('3500000');
  const [diagCash, setDiagCash] = useState('5000000');

  const diagReport = useMemo(
    () =>
      runPmeDiagnostic({
        monthlyRevenueCdf: Number(diagRev) || 0,
        monthlyExpensesCdf: Number(diagExp) || 0,
        clientReceivablesCdf: Number(diagAr) || 0,
        supplierPayablesCdf: Number(diagAp) || 0,
        inventoryValueCdf: Number(diagStock) || 0,
        cashOnHandCdf: Number(diagCash) || 0,
      }),
    [diagRev, diagExp, diagAr, diagAp, diagStock, diagCash]
  );

  // --- AI Deliberation Engine (multi-stakeholder constraints) ---
  const [delibQuestion, setDelibQuestion] = useState(
    'Un client clé demande 30 jours de délai de paiement, mon fournisseur exige un règlement comptant et le banquier réclame une garantie pour couvrir la trésorerie. Quelle stratégie adopter ?'
  );
  const [delibLoading, setDelibLoading] = useState(false);
  const [delibError, setDelibError] = useState('');
  const [delibResult, setDelibResult] = useState<{
    experts: Array<{ role: string; stance: string; arguments: string }>;
    synthesis: string;
    keyRisks: string[];
  } | null>(null);

  const handleExecuteSimOp = () => {
    setOpError('');
    setLastWarnings([]);
    const amount = Number(amountInput.replace(/\s+/g, ''));
    const exec = executeSimulatedDigitalFinanceOp({
      balanceCdf,
      history,
      type: opType,
      counterparty,
      amountCdf: amount,
    });
    if (!exec.ok || !exec.result) {
      setOpError(exec.error || 'Opération invalide.');
      return;
    }
    setBalanceCdf(exec.result.newBalanceCdf);
    setHistory((prev) => [exec.result!.transaction, ...prev].slice(0, 12));
    setLastEntry(exec.result.accountingEntry);
    setLastWarnings(exec.result.warnings);
  };

  const handleRunDeliberation = async () => {
    const trimmed = delibQuestion.trim();
    if (trimmed.length < 15) {
      setDelibError('Décrivez votre dilemme d’entreprise (au moins 15 caractères) avant de lancer la délibération.');
      return;
    }
    setDelibError('');
    setDelibLoading(true);
    try {
      const numericContext = `Diagnostic déterministe PME : Résultat mensuel = ${diagReport.monthlyResultCdf.toLocaleString('fr-FR')} CDF, Marge nette = ${diagReport.netMarginPct} %, BFR = ${diagReport.bfrCdf.toLocaleString('fr-FR')} CDF, Trésorerie nette = ${diagReport.treasuryBalanceCdf.toLocaleString('fr-FR')} CDF, Autonomie = ${diagReport.coverageDays} jours. Stress-test macro : Résultat sous choc = ${macroResult.stressedNetResultCdf.toLocaleString('fr-FR')} CDF.`;
      const res = await fetch('/api/ai-deliberate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          stageTitle,
          numericContext,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.success) {
        setDelibError(data?.error || 'Délibération multi-experts indisponible. Réessayez dans un instant.');
        return;
      }
      const experts = Array.isArray(data.experts)
        ? data.experts.filter(
            (ex: { role?: string; stance?: string; arguments?: string }) =>
              ex && (ex.role || ex.stance || ex.arguments)
          )
        : [];
      const synthesis = typeof data.synthesis === 'string' ? data.synthesis.trim() : '';
      if (experts.length === 0 || !synthesis) {
        setDelibError('La délibération IA n’a pas retourné d’avis complets. Veuillez réessayer.');
        return;
      }
      setDelibResult({
        experts,
        synthesis,
        keyRisks: Array.isArray(data.keyRisks) ? data.keyRisks.filter(Boolean) : [],
      });
    } catch {
      setDelibError('Connexion interrompue lors de la délibération multi-experts. Réessayez.');
    } finally {
      setDelibLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div>
          <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>WorkLab Déterministe & Laboratoires PME</span>
          </h3>
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Calculs exécutés par un moteur déterministe TypeScript — l’IA n’invente aucun chiffre et intervient uniquement pour expliquer ou arbitrer.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'fintech', label: 'Finance Numérique' },
            { id: 'macro', label: 'Stress-Test Macro' },
            { id: 'diagnostic', label: 'Diagnostic PME' },
            { id: 'deliberation', label: 'Délibération IA' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as LabTab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'fintech' && (
        <div className="space-y-3 text-xs">
          <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{DIGITAL_FINANCE_SIM_NOTICE}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]">
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Solde fictif disponible</div>
              <div className="text-lg font-extrabold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                {balanceCdf.toLocaleString('fr-FR')} CDF
              </div>
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8] mt-1">
                {history.length} opération(s) dans le journal
              </div>
            </div>

            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={opType}
                onChange={(e) => setOpType(e.target.value as SimulatedTransaction['type'])}
                className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              >
                <option value="depot">Dépôt fictif (0 %)</option>
                <option value="paiement_marchand">Paiement marchand (1 %)</option>
                <option value="transfert">Transfert fictif (1,5 %)</option>
                <option value="retrait">Retrait fictif (2 %)</option>
              </select>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder="Bénéficiaire fictif"
                className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <input
                type="number"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Montant CDF"
                className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <button
                type="button"
                onClick={handleExecuteSimOp}
                className="sm:col-span-3 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Banknote className="w-4 h-4" />
                <span>Exécuter l’opération fictive & comptabiliser</span>
              </button>
            </div>
          </div>

          {opError && (
            <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-300 text-red-800 dark:text-red-200">
              {opError}
            </div>
          )}
          {lastWarnings.map((w, i) => (
            <div key={i} className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-400 text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
          {lastEntry && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100">
              <div className="font-bold">Écriture SYSCOHADA générée (déterministe) :</div>
              <div>Débit : {lastEntry.debitAccount} · Crédit : {lastEntry.creditAccount} · {lastEntry.amountCdf.toLocaleString('fr-FR')} CDF</div>
            </div>
          )}
          {history.length > 0 && (
            <div className="max-h-40 overflow-y-auto border border-[#D9E1EC] dark:border-[#243146] rounded-lg divide-y divide-[#D9E1EC] dark:divide-[#243146]">
              {history.map((tx) => (
                <div key={tx.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[#0F4C81] dark:text-[#38BDF8]">{tx.referenceCode}</span>
                  <span className="text-[#0F172A] dark:text-[#F1F5F9]">{tx.type} · {tx.counterparty}</span>
                  <span className="font-semibold tabular-nums">{tx.amountCdf.toLocaleString('fr-FR')} CDF (frais {tx.feeCdf.toLocaleString('fr-FR')})</span>
                  {tx.flaggedAnomaly && <span className="text-[#B45309] dark:text-amber-300 font-semibold">⚠ Doublon/alerte</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'macro' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { label: 'Dépréciation CDF (%)', val: cdfDepr, set: setCdfDepr, min: -10, max: 40 },
              { label: 'Inflation locale (%)', val: inflation, set: setInflation, min: 0, max: 35 },
              { label: 'Choc carburant (%)', val: fuelShock, set: setFuelShock, min: -10, max: 50 },
              { label: 'Cours cuivre/cobalt (%)', val: copperShift, set: setCopperShift, min: -35, max: 35 },
              { label: 'Variation fiscale (+pts)', val: taxShift, set: setTaxShift, min: 0, max: 10 },
            ].map((s) => (
              <label key={s.label} className="p-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] space-y-1 block">
                <div className="flex justify-between font-semibold">
                  <span>{s.label}</span>
                  <span className="font-mono text-[#0F4C81] dark:text-[#38BDF8]">{s.val > 0 ? `+${s.val}` : s.val}</span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#0F4C81] dark:accent-[#38BDF8]"
                />
              </label>
            ))}
          </div>

          <div className="p-3.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Résultat de base</div>
              <div className="font-bold tabular-nums">{macroResult.baselineNetResultCdf.toLocaleString('fr-FR')} CDF</div>
            </div>
            <div>
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Résultat sous choc</div>
              <div className={`font-bold tabular-nums flex items-center gap-1 ${macroResult.stressedNetResultCdf < 0 ? 'text-red-600' : 'text-[#047857] dark:text-emerald-400'}`}>
                <TrendingDown className="w-3.5 h-3.5" />
                {macroResult.stressedNetResultCdf.toLocaleString('fr-FR')} CDF
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Autonomie trésorerie</div>
              <div className="font-bold tabular-nums">
                {macroResult.monthsOfCashRunway === null ? 'Stable (> 12 mois)' : `${macroResult.monthsOfCashRunway} mois`}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[#475569] dark:text-[#94A3B8]">Niveau de risque</div>
              <div className="font-bold uppercase">{macroResult.riskLevel}</div>
            </div>
          </div>
          <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">{macroResult.methodologyNote}</p>
        </div>
      )}

      {activeTab === 'diagnostic' && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[
              { label: 'CA mensuel (CDF)', val: diagRev, set: setDiagRev },
              { label: 'Charges mensuelles (CDF)', val: diagExp, set: setDiagExp },
              { label: 'Créances clients (CDF)', val: diagAr, set: setDiagAr },
              { label: 'Dettes fournisseurs (CDF)', val: diagAp, set: setDiagAp },
              { label: 'Stocks (CDF)', val: diagStock, set: setDiagStock },
              { label: 'Trésorerie disponible (CDF)', val: diagCash, set: setDiagCash },
            ].map((f) => (
              <label key={f.label} className="space-y-1 block">
                <span className="text-[10px] font-semibold text-[#475569] dark:text-[#94A3B8]">{f.label}</span>
                <input
                  type="number"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] tabular-nums"
                />
              </label>
            ))}
          </div>

          <div className="p-3.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-bold tabular-nums">
              <div>Résultat : {diagReport.monthlyResultCdf.toLocaleString('fr-FR')} CDF</div>
              <div>Marge nette : {diagReport.netMarginPct} %</div>
              <div>BFR : {diagReport.bfrCdf.toLocaleString('fr-FR')} CDF</div>
              <div>Autonomie : {diagReport.coverageDays} jours</div>
            </div>
            <div className="text-[11px] font-semibold uppercase text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Santé : {diagReport.healthStatus}
            </div>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {diagReport.priorities.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
            <div className="text-[11px] text-[#047857] dark:text-emerald-300">
              {diagReport.pedagogicalRecommendations.join(' · ')}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'deliberation' && (
        <div className="space-y-3 text-xs">
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Laboratoire de décisions sous contraintes : confrontez simultanément Directeur Financier, Juriste OHADA, Directeur Commercial et Conseiller Stratégique autour de vos chiffres déterministes.
          </p>
          <textarea
            rows={4}
            value={delibQuestion}
            onChange={(e) => setDelibQuestion(e.target.value)}
            className="w-full min-h-[96px] p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
          />
          <button
            type="button"
            disabled={delibLoading}
            onClick={handleRunDeliberation}
            className="px-4 py-2.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" />
            <span>
              {delibLoading
                ? 'Délibération des 4 experts en cours...'
                : delibError
                  ? 'Relancer la délibération multi-experts (IA)'
                  : 'Lancer la délibération multi-experts (IA)'}
            </span>
          </button>
          {delibError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-200">
              {delibError}
            </div>
          )}
          {delibResult && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {delibResult.experts.map((ex, i) => (
                  <div key={i} className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
                    <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5" /> {ex.role}
                    </div>
                    <div className="text-[11px] font-semibold">{ex.stance}</div>
                    <p className="text-[11px] opacity-90">{ex.arguments}</p>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1">
                <div className="font-bold">Synthèse arbitrée :</div>
                <p>{delibResult.synthesis}</p>
                {delibResult.keyRisks.length > 0 && (
                  <ul className="list-disc list-inside text-[11px] opacity-90">
                    {delibResult.keyRisks.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
