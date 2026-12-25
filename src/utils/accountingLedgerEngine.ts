// Moteur comptable déterministe en partie double (entiers exacts, zéro flottant)

export interface JournalLine {
  accountCode: string;
  accountLabel: string;
  debit: number; // entier exact (ex. USD ou CDF)
  credit: number; // entier exact (ex. USD ou CDF)
}

export interface JournalEntryRecord {
  id: string;
  period: number;
  dateLabel: string;
  reference: string;
  description: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
}

export interface AccountBalanceRow {
  accountCode: string;
  accountLabel: string;
  category: 'actif_immo' | 'stock' | 'creance' | 'tresorerie' | 'capitaux' | 'dette' | 'charge' | 'produit';
  totalDebit: number;
  totalCredit: number;
  netBalance: number; // positif = solde débiteur, négatif = solde créditeur
}

export interface DeterministicFinancialStatements {
  period: number;
  currency: 'USD' | 'CDF';
  actifImmobilise: number;
  stocks: number;
  creancesClients: number;
  tresorerieActif: number;
  totalActif: number;
  capitalEtReserves: number;
  resultatNet: number;
  dettesFinancieres: number;
  dettesFournisseurs: number;
  dettesFiscales: number;
  concoursBancaires: number;
  totalPassif: number;
  isBalanced: boolean;
  frng: number;
  bfr: number;
  tresorerieNette: number;
  chiffreAffaires: number;
  chargesTotales: number;
}

export interface BusinessCaseShock {
  id: string;
  period: number;
  seed: number;
  title: string;
  description: string;
  supplierPriceIncreasePct: number;
  clientDelayDays: number;
  demandShiftPct: number;
  sourceNote: string;
}

export interface PersistentLedgerState {
  engineVersion: string;
  seed: number;
  currency: 'USD' | 'CDF';
  period: number;
  companyLabel: string;
  jurisdiction: string;
  isFictional: true;
  dataDateLabel: string;
  entries: JournalEntryRecord[];
  processedActionIds: string[];
  clientSatisfaction: number; // 0..100
  complianceScore: number; // 0..100
  riskScore: number; // 0..100
  closedPeriods: number[];
  failed: boolean;
  failureReason?: string;
}

const ACCOUNT_CATALOG: Record<
  string,
  { label: string; category: AccountBalanceRow['category'] }
> = {
  '101': { label: 'Capital social', category: 'capitaux' },
  '120': { label: 'Report à nouveau / Réserves', category: 'capitaux' },
  '162': { label: 'Emprunts & dettes financières', category: 'dette' },
  '244': { label: 'Matériel & équipements', category: 'actif_immo' },
  '311': { label: 'Stocks de marchandises', category: 'stock' },
  '401': { label: 'Fournisseurs — dettes d’exploitation', category: 'dette' },
  '411': { label: 'Clients — créances d’exploitation', category: 'creance' },
  '444': { label: 'État — dettes fiscales (TVA/IBP)', category: 'dette' },
  '521': { label: 'Banque & trésorerie disponible', category: 'tresorerie' },
  '601': { label: 'Achats de marchandises consommées', category: 'charge' },
  '661': { label: 'Charges de personnel & fonctionnement', category: 'charge' },
  '701': { label: 'Ventes de marchandises', category: 'produit' },
};

function assertExactInteger(val: number, fieldName: string): number {
  if (!Number.isFinite(val) || !Number.isInteger(val) || val < 0) {
    throw new Error(`Montant comptable invalide pour ${fieldName} : doit être un entier positif ou nul.`);
  }
  return val;
}

export function validateBalancedLines(lines: JournalLine[]): {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  error?: string;
} {
  if (!Array.isArray(lines) || lines.length < 2) {
    return {
      valid: false,
      totalDebit: 0,
      totalCredit: 0,
      error: 'Une écriture en partie double nécessite au moins 2 lignes (débit et crédit).',
    };
  }
  let totalDebit = 0;
  let totalCredit = 0;
  for (const line of lines) {
    const d = assertExactInteger(line.debit, `débit(${line.accountCode})`);
    const c = assertExactInteger(line.credit, `crédit(${line.accountCode})`);
    if (d > 0 && c > 0) {
      return {
        valid: false,
        totalDebit: 0,
        totalCredit: 0,
        error: `La ligne du compte ${line.accountCode} ne peut pas porter simultanément un débit et un crédit non nuls.`,
      };
    }
    if (d === 0 && c === 0) {
      return {
        valid: false,
        totalDebit: 0,
        totalCredit: 0,
        error: `La ligne du compte ${line.accountCode} a un montant nul.`,
      };
    }
    totalDebit += d;
    totalCredit += c;
  }
  if (totalDebit !== totalCredit) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      error: `Écriture déséquilibrée : Total Débit (${totalDebit}) ≠ Total Crédit (${totalCredit}).`,
    };
  }
  return { valid: true, totalDebit, totalCredit };
}

/**
 * Initialise le dossier d'entreprise fictif (exemple canonique AEHS : PME Kinshasa
 * capital 10 000 USD, stock 4 000 USD, créances clients 2 000 USD, dettes fournisseurs 1 500 USD,
 * matériel 2 000 USD, trésorerie initiale 3 500 USD -> Actif 11 500 = Passif 11 500).
 */
export function createKinshasaPmeCaseLedger(seed = 202601): PersistentLedgerState {
  const openingEntry: JournalEntryRecord = {
    id: 'jrnl_open_p1',
    period: 1,
    dateLabel: 'Période 1 · Ouverture',
    reference: 'OD-001',
    description: 'Bilan d’ouverture PME distribution Kinshasa (Dossier pédagogique fictif)',
    lines: [
      { accountCode: '244', accountLabel: ACCOUNT_CATALOG['244'].label, debit: 2000, credit: 0 },
      { accountCode: '311', accountLabel: ACCOUNT_CATALOG['311'].label, debit: 4000, credit: 0 },
      { accountCode: '411', accountLabel: ACCOUNT_CATALOG['411'].label, debit: 2000, credit: 0 },
      { accountCode: '521', accountLabel: ACCOUNT_CATALOG['521'].label, debit: 3500, credit: 0 },
      { accountCode: '101', accountLabel: ACCOUNT_CATALOG['101'].label, debit: 0, credit: 10000 },
      { accountCode: '401', accountLabel: ACCOUNT_CATALOG['401'].label, debit: 0, credit: 1500 },
    ],
    totalDebit: 11500,
    totalCredit: 11500,
  };

  return {
    engineVersion: 'AEHS-LEDGER-1.0',
    seed,
    currency: 'USD',
    period: 1,
    companyLabel: 'PME Distribution Kinshasa (Cas Fictif)',
    jurisdiction: 'RDC / Espace OHADA',
    isFictional: true,
    dataDateLabel: 'Exercice simulé 2026',
    entries: [openingEntry],
    processedActionIds: ['jrnl_open_p1'],
    clientSatisfaction: 80,
    complianceScore: 90,
    riskScore: 22,
    closedPeriods: [],
    failed: false,
  };
}

export function postJournalEntry(
  state: PersistentLedgerState,
  input: {
    actionId?: string;
    reference: string;
    description: string;
    lines: JournalLine[];
  }
): { state: PersistentLedgerState; entry?: JournalEntryRecord; error?: string } {
  if (state.failed) {
    return {
      state,
      error: 'Entreprise en cessation de paiements. Démarrez une nouvelle simulation distincte.',
    };
  }
  const actionKey = input.actionId || `${state.period}_${input.reference}`;
  if (state.processedActionIds.includes(actionKey)) {
    return { state, error: 'Opération déjà comptabilisée (idempotence garantie).' };
  }

  const check = validateBalancedLines(input.lines);
  if (!check.valid) {
    return { state, error: check.error };
  }

  const normalizedLines: JournalLine[] = input.lines.map((l) => ({
    accountCode: l.accountCode.trim(),
    accountLabel: l.accountLabel || ACCOUNT_CATALOG[l.accountCode.trim()]?.label || `Compte ${l.accountCode}`,
    debit: l.debit,
    credit: l.credit,
  }));

  const entry: JournalEntryRecord = {
    id: actionKey,
    period: state.period,
    dateLabel: `Période ${state.period}`,
    reference: input.reference.trim().slice(0, 24) || `OP-${state.entries.length + 1}`,
    description: input.description.trim().slice(0, 160) || 'Opération comptable',
    lines: normalizedLines,
    totalDebit: check.totalDebit,
    totalCredit: check.totalCredit,
  };

  const nextState: PersistentLedgerState = {
    ...state,
    entries: [...state.entries, entry],
    processedActionIds: [...state.processedActionIds, actionKey],
  };

  return { state: nextState, entry };
}

/**
 * Opération canonique : achat de stock à crédit pour un montant entier exact.
 * Débit 311 Stocks (+amount) / Crédit 401 Fournisseurs (+amount).
 */
export function recordStockPurchaseOnCredit(
  state: PersistentLedgerState,
  amount: number,
  actionId?: string
): { state: PersistentLedgerState; entry?: JournalEntryRecord; error?: string } {
  const cleanAmount = assertExactInteger(amount, 'achat de stock à crédit');
  if (cleanAmount <= 0) {
    return { state, error: 'Le montant d’achat doit être strictement positif.' };
  }
  return postJournalEntry(state, {
    actionId: actionId || `stock_credit_${state.entries.length + 1}`,
    reference: `ACH-${String(state.entries.length + 1).padStart(3, '0')}`,
    description: `Achat de stock à crédit (${cleanAmount} ${state.currency})`,
    lines: [
      { accountCode: '311', accountLabel: ACCOUNT_CATALOG['311'].label, debit: cleanAmount, credit: 0 },
      { accountCode: '401', accountLabel: ACCOUNT_CATALOG['401'].label, debit: 0, credit: cleanAmount },
    ],
  });
}

export function computeTrialBalance(state: PersistentLedgerState): AccountBalanceRow[] {
  const map = new Map<string, AccountBalanceRow>();
  for (const entry of state.entries) {
    for (const line of entry.lines) {
      const code = line.accountCode;
      const meta = ACCOUNT_CATALOG[code];
      const existing = map.get(code) || {
        accountCode: code,
        accountLabel: line.accountLabel || meta?.label || `Compte ${code}`,
        category:
          meta?.category ||
          (code.startsWith('1')
            ? 'capitaux'
            : code.startsWith('2')
            ? 'actif_immo'
            : code.startsWith('3')
            ? 'stock'
            : code.startsWith('41')
            ? 'creance'
            : code.startsWith('4')
            ? 'dette'
            : code.startsWith('5')
            ? 'tresorerie'
            : code.startsWith('6')
            ? 'charge'
            : 'produit'),
        totalDebit: 0,
        totalCredit: 0,
        netBalance: 0,
      };
      existing.totalDebit += line.debit;
      existing.totalCredit += line.credit;
      existing.netBalance = existing.totalDebit - existing.totalCredit;
      map.set(code, existing);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.accountCode.localeCompare(b.accountCode));
}

export function computeDeterministicStatements(
  state: PersistentLedgerState
): DeterministicFinancialStatements {
  const balance = computeTrialBalance(state);
  let actifImmobilise = 0;
  let stocks = 0;
  let creancesClients = 0;
  let cashNet = 0;
  let capitalEtReserves = 0;
  let dettesFinancieres = 0;
  let dettesFournisseurs = 0;
  let dettesFiscales = 0;
  let chiffreAffaires = 0;
  let chargesTotales = 0;

  for (const row of balance) {
    if (row.accountCode.startsWith('2')) actifImmobilise += row.netBalance;
    else if (row.accountCode.startsWith('3')) stocks += row.netBalance;
    else if (row.accountCode.startsWith('41')) creancesClients += row.netBalance;
    else if (row.accountCode.startsWith('5')) cashNet += row.netBalance;
    else if (row.accountCode === '101' || row.accountCode === '120') capitalEtReserves += -row.netBalance;
    else if (row.accountCode.startsWith('16')) dettesFinancieres += -row.netBalance;
    else if (row.accountCode.startsWith('40')) dettesFournisseurs += -row.netBalance;
    else if (row.accountCode.startsWith('44')) dettesFiscales += -row.netBalance;
    else if (row.accountCode.startsWith('6')) chargesTotales += row.netBalance;
    else if (row.accountCode.startsWith('7')) chiffreAffaires += -row.netBalance;
  }

  const resultatNet = chiffreAffaires - chargesTotales;
  const tresorerieActif = Math.max(0, cashNet);
  const concoursBancaires = cashNet < 0 ? Math.abs(cashNet) : 0;

  const totalActif = actifImmobilise + stocks + creancesClients + tresorerieActif;
  const totalPassif =
    capitalEtReserves +
    resultatNet +
    dettesFinancieres +
    dettesFournisseurs +
    dettesFiscales +
    concoursBancaires;

  const ressourcesStables = capitalEtReserves + resultatNet + dettesFinancieres;
  const frng = ressourcesStables - actifImmobilise;
  const bfr = stocks + creancesClients - (dettesFournisseurs + dettesFiscales);
  const tresorerieNette = frng - bfr;

  return {
    period: state.period,
    currency: state.currency,
    actifImmobilise,
    stocks,
    creancesClients,
    tresorerieActif,
    totalActif,
    capitalEtReserves,
    resultatNet,
    dettesFinancieres,
    dettesFournisseurs,
    dettesFiscales,
    concoursBancaires,
    totalPassif,
    isBalanced: totalActif === totalPassif,
    frng,
    bfr,
    tresorerieNette,
    chiffreAffaires,
    chargesTotales,
  };
}

export function getSeededShockForPeriod(seed: number, period: number): BusinessCaseShock {
  const hash = Math.abs((seed * 31 + period * 97) % 4);
  if (period === 1 || hash === 0) {
    return {
      id: `shock_p${period}_kin_supply`,
      period,
      seed,
      title: 'Choc fournisseur (+12 %) & retard client (30 jours)',
      description:
        'Un fournisseur principal augmente ses tarifs de 12 % et votre client clé retarde son règlement de 30 jours. Arbitrez marge, stock et trésorerie sans détruire la relation commerciale.',
      supplierPriceIncreasePct: 12,
      clientDelayDays: 30,
      demandShiftPct: -4,
      sourceNote: 'Scénario fictif AEHS reproductible par seed · Juridiction RDC/OHADA',
    };
  }
  if (hash === 1) {
    return {
      id: `shock_p${period}_transport`,
      period,
      seed,
      title: 'Tension logistique & hausse des frais d’acheminement (+8 %)',
      description:
        'Les délais de livraison s’allongent et les charges opérationnelles augmentent de 8 %. Protégez le BFR avant la rupture de stock.',
      supplierPriceIncreasePct: 8,
      clientDelayDays: 15,
      demandShiftPct: 0,
      sourceNote: 'Scénario fictif AEHS reproductible par seed · Juridiction RDC/OHADA',
    };
  }
  if (hash === 2) {
    return {
      id: `shock_p${period}_concurrence`,
      period,
      seed,
      title: 'Pression concurrentielle & demande sélective (+10 % volume si prix tenu)',
      description:
        'Un concurrent baisse ses tarifs. Maintenir la confiance client tout en préservant une marge positive demande un rééquilibrage précis.',
      supplierPriceIncreasePct: 3,
      clientDelayDays: 15,
      demandShiftPct: 10,
      sourceNote: 'Scénario fictif AEHS reproductible par seed · Juridiction RDC/OHADA',
    };
  }
  return {
    id: `shock_p${period}_audit_dgi`,
    period,
    seed,
    title: 'Contrôle fiscal et social préventif (DGI / CNSS)',
    description:
      'Vérification de la cohérence des factures et du règlement des charges déclarées. La rigueur comptable évite toute pénalité.',
    supplierPriceIncreasePct: 4,
    clientDelayDays: 0,
    demandShiftPct: 2,
    sourceNote: 'Scénario fictif AEHS reproductible par seed · Juridiction RDC/OHADA',
  };
}

export type CaseDecisionChoice =
  | 'negocier_fournisseur_recouvrement'
  | 'brader_prix_credit_long'
  | 'acheter_stock_credit_cible';

export function closePeriodWithCaseDecision(
  state: PersistentLedgerState,
  decision: CaseDecisionChoice
): { state: PersistentLedgerState; summary: string } {
  if (state.failed) {
    return { state, summary: 'Simulation arrêtée : redémarrez une nouvelle entreprise distincte.' };
  }
  const shock = getSeededShockForPeriod(state.seed, state.period);
  let next = { ...state };
  const currentSt = computeDeterministicStatements(next);

  // Ventes & coûts de période en entiers exacts
  const baseSales = 3000;
  const baseCost = Math.round((1800 * (100 + shock.supplierPriceIncreasePct)) / 100);
  let salesAmt = baseSales;
  let cashCollected = 2400;
  let creditSales = 600;
  let stockConsumed = Math.min(currentSt.stocks, baseCost);
  let fixedCharges = 550;
  let taxDue = 180;
  let satDelta = 0;
  let compDelta = 1;
  let riskDelta = 0;
  let decisionLabel = '';

  if (decision === 'negocier_fournisseur_recouvrement') {
    decisionLabel = 'Négociation remise fournisseur (-6 %) + échelonnement amiable client';
    stockConsumed = Math.min(currentSt.stocks, Math.round(baseCost * 0.94));
    cashCollected = 2600;
    creditSales = salesAmt - cashCollected;
    satDelta = 3;
    compDelta = 2;
    riskDelta = -4;
  } else if (decision === 'brader_prix_credit_long') {
    decisionLabel = 'Rabais massif (-15 %) + crédit client non garanti';
    salesAmt = 2550;
    cashCollected = 900;
    creditSales = 1650;
    satDelta = -3;
    compDelta = -2;
    riskDelta = 15;
  } else {
    decisionLabel = 'Réapprovisionnement ciblé à crédit (1 000) & maintien prix qualité';
    const purchase = recordStockPurchaseOnCredit(next, 1000, `p${state.period}_restock_1000`);
    next = purchase.state;
    cashCollected = 2300;
    creditSales = salesAmt - cashCollected;
    satDelta = 2;
    compDelta = 2;
    riskDelta = 3;
  }

  // Écriture de vente de la période
  const saleRes = postJournalEntry(next, {
    actionId: `p${state.period}_sales`,
    reference: `VTE-${state.period}`,
    description: `Ventes Période ${state.period} (${decisionLabel})`,
    lines: [
      { accountCode: '521', accountLabel: ACCOUNT_CATALOG['521'].label, debit: cashCollected, credit: 0 },
      { accountCode: '411', accountLabel: ACCOUNT_CATALOG['411'].label, debit: creditSales, credit: 0 },
      { accountCode: '701', accountLabel: ACCOUNT_CATALOG['701'].label, debit: 0, credit: salesAmt },
    ],
  });
  next = saleRes.state;

  // Consommation de stock + charges + fiscalité
  if (stockConsumed > 0) {
    const costRes = postJournalEntry(next, {
      actionId: `p${state.period}_cogs`,
      reference: `CMV-${state.period}`,
      description: `Sortie de stocks vendus Période ${state.period}`,
      lines: [
        { accountCode: '601', accountLabel: ACCOUNT_CATALOG['601'].label, debit: stockConsumed, credit: 0 },
        { accountCode: '311', accountLabel: ACCOUNT_CATALOG['311'].label, debit: 0, credit: stockConsumed },
      ],
    });
    next = costRes.state;
  }

  const opRes = postJournalEntry(next, {
    actionId: `p${state.period}_opex`,
    reference: `CHG-${state.period}`,
    description: `Charges de fonctionnement & fiscalité constatée Période ${state.period}`,
    lines: [
      { accountCode: '661', accountLabel: ACCOUNT_CATALOG['661'].label, debit: fixedCharges + taxDue, credit: 0 },
      { accountCode: '521', accountLabel: ACCOUNT_CATALOG['521'].label, debit: 0, credit: fixedCharges },
      { accountCode: '444', accountLabel: ACCOUNT_CATALOG['444'].label, debit: 0, credit: taxDue },
    ],
  });
  next = opRes.state;

  const afterSt = computeDeterministicStatements(next);
  const failed = afterSt.tresorerieActif - afterSt.concoursBancaires < -1000 || afterSt.capitalEtReserves + afterSt.resultatNet <= 0;

  const finalized: PersistentLedgerState = {
    ...next,
    period: state.period + 1,
    closedPeriods: [...state.closedPeriods, state.period],
    clientSatisfaction: Math.max(0, Math.min(100, state.clientSatisfaction + satDelta)),
    complianceScore: Math.max(0, Math.min(100, state.complianceScore + compDelta)),
    riskScore: Math.max(0, Math.min(100, state.riskScore + riskDelta)),
    failed,
    failureReason: failed
      ? 'Trésorerie nette ou capitaux propres négatifs au-delà du seuil de viabilité.'
      : undefined,
  };

  return {
    state: finalized,
    summary: `Période ${state.period} clôturée (${decisionLabel}) : Résultat cumulé ${afterSt.resultatNet} ${state.currency}, Trésorerie ${afterSt.tresorerieNette} ${state.currency}, BFR ${afterSt.bfr} ${state.currency}.`,
  };
}
