/**
 * Moteur déterministe de simulation financière, PME WorkLab, Stress-Test macroéconomique
 * et Diagnostic PME. Aucun calcul chiffré ne doit être inventé par Gemini : l'IA explique
 * et questionne ensuite les résultats exacts produits par ce module.
 */

export const DIGITAL_FINANCE_SIM_NOTICE =
  'Simulation pédagogique — argent fictif. Aucune transaction réelle ni connexion à un compte Mobile Money n’est possible.';

export interface SimulatedTransaction {
  id: string;
  timestampIso: string;
  type: 'depot' | 'retrait' | 'transfert' | 'paiement_marchand';
  counterparty: string;
  amountCdf: number;
  feeCdf: number;
  totalDebitCdf: number;
  referenceCode: string;
  flaggedAnomaly?: string;
}

export interface DigitalFinanceOperationResult {
  transaction: SimulatedTransaction;
  newBalanceCdf: number;
  accountingEntry: {
    debitAccount: string;
    creditAccount: string;
    label: string;
    amountCdf: number;
  };
  warnings: string[];
}

export function computeDigitalFinanceFee(
  type: SimulatedTransaction['type'],
  amountCdf: number
): number {
  const safe = Math.max(0, Math.round(amountCdf));
  if (type === 'depot') return 0;
  if (type === 'paiement_marchand') return Math.round(safe * 0.01); // 1% pédagogique
  if (type === 'transfert') return Math.max(250, Math.round(safe * 0.015));
  return Math.max(500, Math.round(safe * 0.02)); // retrait
}

export function executeSimulatedDigitalFinanceOp(params: {
  balanceCdf: number;
  history: SimulatedTransaction[];
  type: SimulatedTransaction['type'];
  counterparty: string;
  amountCdf: number;
}): { ok: boolean; error?: string; result?: DigitalFinanceOperationResult } {
  const amount = Math.round(params.amountCdf);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Le montant simulé doit être strictement positif.' };
  }
  const counterparty = params.counterparty.trim() || 'Partenaire fictif';
  const feeCdf = computeDigitalFinanceFee(params.type, amount);
  const warnings: string[] = [];

  // Détection déterministe de double paiement (même type + même bénéficiaire + même montant dans les 10 dernières minutes)
  const tenMinAgo = Date.now() - 10 * 60 * 1000;
  const duplicate = params.history.find(
    (tx) =>
      tx.type === params.type &&
      tx.counterparty.toLowerCase() === counterparty.toLowerCase() &&
      tx.amountCdf === amount &&
      new Date(tx.timestampIso).getTime() >= tenMinAgo
  );
  if (duplicate) {
    warnings.push(
      `Alerte double paiement potentiel : opération identique détectée (${duplicate.referenceCode}). Vérifiez avant validation comptable.`
    );
  }
  if (amount >= 5_000_000) {
    warnings.push(
      'Alerte contrôle interne : montant élevé (≥ 5 000 000 CDF fictifs). Une double signature pédagogique est recommandée.'
    );
  }

  let newBalanceCdf = params.balanceCdf;
  let totalDebitCdf = 0;

  if (params.type === 'depot') {
    newBalanceCdf = params.balanceCdf + amount;
  } else {
    totalDebitCdf = amount + feeCdf;
    if (totalDebitCdf > params.balanceCdf) {
      return {
        ok: false,
        error: `Solde fictif insuffisant (${params.balanceCdf.toLocaleString('fr-FR')} CDF disponibles, ${totalDebitCdf.toLocaleString('fr-FR')} CDF requis avec frais).`,
      };
    }
    newBalanceCdf = params.balanceCdf - totalDebitCdf;
  }

  const ref = `SIM-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const transaction: SimulatedTransaction = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: new Date().toISOString(),
    type: params.type,
    counterparty,
    amountCdf: amount,
    feeCdf,
    totalDebitCdf,
    referenceCode: ref,
    flaggedAnomaly: warnings[0],
  };

  const accountingEntry =
    params.type === 'depot'
      ? {
          debitAccount: '521 / 552 — Monnaie électronique (fictif)',
          creditAccount: '571 — Caisse principale',
          label: `Dépôt fictif ${ref} (${counterparty})`,
          amountCdf: amount,
        }
      : {
          debitAccount:
            params.type === 'paiement_marchand'
              ? '401 — Fournisseurs / Achats'
              : params.type === 'transfert'
              ? '471 — Compte de transfert tiers'
              : '571 — Caisse',
          creditAccount: '552 — Portefeuille électronique (fictif)',
          label: `${params.type} fictif ${ref} (frais ${feeCdf.toLocaleString('fr-FR')} CDF)`,
          amountCdf: totalDebitCdf,
        };

  return {
    ok: true,
    result: {
      transaction,
      newBalanceCdf,
      accountingEntry,
      warnings,
    },
  };
}

// ---------------------------------------------------------------------------
// MacroEconomic Stress-Test Lab (RDC) — 100% déterministe
// ---------------------------------------------------------------------------
export interface MacroStressInput {
  monthlyRevenueCdf: number;
  monthlyImportCostCdf: number;
  monthlyLocalCostCdf: number;
  cashReserveCdf: number;
  cdfDepreciationPct: number; // ex: +15% => importations en CDF augmentent de 15%
  inflationPct: number; // ex: +10% => coûts locaux augmentent de 10%
  fuelShockPct: number; // ex: +20% => logistique augmente
  copperCobaltChangePct: number; // ex: -10% => demande macro affectée
  taxShiftPts: number; // ex: +2 pts sur marge imposable
}

export interface MacroStressResult {
  baselineNetResultCdf: number;
  stressedRevenueCdf: number;
  stressedImportCostCdf: number;
  stressedLocalCostCdf: number;
  stressedFuelImpactCdf: number;
  stressedNetResultCdf: number;
  resultDeltaCdf: number;
  monthsOfCashRunway: number | null;
  riskLevel: 'faible' | 'modere' | 'eleve' | 'critique';
  methodologyNote: string;
}

export function runMacroEconomicStressTest(input: MacroStressInput): MacroStressResult {
  const rev = Math.max(0, input.monthlyRevenueCdf);
  const imp = Math.max(0, input.monthlyImportCostCdf);
  const loc = Math.max(0, input.monthlyLocalCostCdf);
  const cash = Math.max(0, input.cashReserveCdf);

  const baselineNetResultCdf = Math.round(rev - imp - loc);

  // Effet modéré des cours cuivre/cobalt sur la demande agrégée (hypothèse pédagogique documentée)
  const demandFactor = 1 + (input.copperCobaltChangePct * 0.25) / 100;
  const stressedRevenueCdf = Math.round(rev * Math.max(0.5, demandFactor));
  const stressedImportCostCdf = Math.round(imp * (1 + input.cdfDepreciationPct / 100));
  const stressedLocalCostCdf = Math.round(loc * (1 + input.inflationPct / 100));
  const stressedFuelImpactCdf = Math.round((imp * 0.12 + loc * 0.08) * (input.fuelShockPct / 100));
  const preTax =
    stressedRevenueCdf - stressedImportCostCdf - stressedLocalCostCdf - stressedFuelImpactCdf;
  const extraTax = preTax > 0 ? Math.round(preTax * (Math.max(0, input.taxShiftPts) / 100)) : 0;
  const stressedNetResultCdf = preTax - extraTax;
  const resultDeltaCdf = stressedNetResultCdf - baselineNetResultCdf;

  const monthlyBurn = stressedNetResultCdf < 0 ? Math.abs(stressedNetResultCdf) : 0;
  const monthsOfCashRunway =
    monthlyBurn > 0 ? Math.round((cash / monthlyBurn) * 10) / 10 : null;

  const riskLevel: MacroStressResult['riskLevel'] =
    stressedNetResultCdf < 0 && monthsOfCashRunway !== null && monthsOfCashRunway < 2
      ? 'critique'
      : stressedNetResultCdf < 0
      ? 'eleve'
      : resultDeltaCdf < -baselineNetResultCdf * 0.25
      ? 'modere'
      : 'faible';

  return {
    baselineNetResultCdf,
    stressedRevenueCdf,
    stressedImportCostCdf,
    stressedLocalCostCdf,
    stressedFuelImpactCdf,
    stressedNetResultCdf,
    resultDeltaCdf,
    monthsOfCashRunway,
    riskLevel,
    methodologyNote:
      'Hypothèses pédagogiques vérifiables (non prédictives) : élasticité demande cuivre/cobalt = 0,25 ; sensibilité carburant = 12 % achats importés + 8 % coûts locaux.',
  };
}

// ---------------------------------------------------------------------------
// AEHS PME Diagnostic (entrepreneur / apprenant) — 100% déterministe
// ---------------------------------------------------------------------------
export interface PmeDiagnosticInput {
  monthlyRevenueCdf: number;
  monthlyExpensesCdf: number;
  clientReceivablesCdf: number;
  supplierPayablesCdf: number;
  inventoryValueCdf: number;
  cashOnHandCdf: number;
}

export interface PmeDiagnosticReport {
  monthlyResultCdf: number;
  netMarginPct: number;
  bfrCdf: number;
  treasuryBalanceCdf: number;
  coverageDays: number;
  healthStatus: 'saine' | 'vigilance' | 'tendue';
  priorities: string[];
  pedagogicalRecommendations: string[];
}

export function runPmeDiagnostic(input: PmeDiagnosticInput): PmeDiagnosticReport {
  const rev = Math.max(0, input.monthlyRevenueCdf);
  const exp = Math.max(0, input.monthlyExpensesCdf);
  const ar = Math.max(0, input.clientReceivablesCdf);
  const ap = Math.max(0, input.supplierPayablesCdf);
  const stock = Math.max(0, input.inventoryValueCdf);
  const cash = Math.max(0, input.cashOnHandCdf);

  const monthlyResultCdf = Math.round(rev - exp);
  const netMarginPct = rev > 0 ? Math.round((monthlyResultCdf / rev) * 1000) / 10 : 0;
  const bfrCdf = Math.round(stock + ar - ap);
  const treasuryBalanceCdf = Math.round(cash - bfrCdf);
  const dailyExpense = Math.max(1, exp / 30);
  const coverageDays = Math.round(cash / dailyExpense);

  const priorities: string[] = [];
  const pedagogicalRecommendations: string[] = [];

  if (monthlyResultCdf < 0) {
    priorities.push('Déficit mensuel d’exploitation : revoir prix de vente et charges fixes.');
    pedagogicalRecommendations.push('Revoir la compétence COM-GES-001 (Calcul de marge & seuil de rentabilité).');
  }
  if (bfrCdf > cash) {
    priorities.push('Tension BFR : les stocks et créances clients absorbent plus que la trésorerie.');
    pedagogicalRecommendations.push('Construire un plan de trésorerie mensuel (COM-FIN-001) et raccourcir les délais clients.');
  }
  if (coverageDays < 30) {
    priorities.push(`Autonomie de trésorerie courte (${coverageDays} jours de charges).`);
    pedagogicalRecommendations.push('Constituer un matelas de sécurité minimal de 45 à 60 jours.');
  }
  if (priorities.length === 0) {
    priorities.push('Équilibre d’exploitation positif : préparer la croissance maîtrisée.');
    pedagogicalRecommendations.push('Tester un scénario de choc macroéconomique pour vérifier la résilience.');
  }

  const healthStatus: PmeDiagnosticReport['healthStatus'] =
    monthlyResultCdf < 0 || coverageDays < 15
      ? 'tendue'
      : bfrCdf > cash || netMarginPct < 10
      ? 'vigilance'
      : 'saine';

  return {
    monthlyResultCdf,
    netMarginPct,
    bfrCdf,
    treasuryBalanceCdf,
    coverageDays,
    healthStatus,
    priorities,
    pedagogicalRecommendations,
  };
}
