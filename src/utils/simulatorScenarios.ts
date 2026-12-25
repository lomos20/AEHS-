import type { ItemV2, OptionV2 } from '../engine/assessmentEngineV2.ts';
import { hashSeed, mulberry32, PositionBag } from '../engine/seededRandom.ts';
import {
  type PersistentLedgerState,
  postJournalEntry,
} from './accountingLedgerEngine.ts';

export interface GuidedSimulatorScenario {
  id: string;
  title: string;
  templateId: string;
  city: string;
  legalForm: 'Entreprise Individuelle' | 'SARL' | 'Coopérative' | 'SA';
  defaultSeed: number;
  initialCashCdf: number;
  initialMarginPct: number;
  initialStockUnits: number;
  initialReputation: number;
  initialCompliance: number;
  missionSummary: string;
  keyCoursesLinked: string[];
}

export interface RealisticRandomEvent {
  id: string;
  title: string;
  description: string;
  cashDeltaCdf: number;
  marginDeltaPct: number;
  stockDeltaPct: number;
  reputationDelta: number;
  complianceDelta: number;
  linkedCourse: string;
  misconceptionId: string;
}

export const SIMULATOR_GUIDED_SCENARIOS: GuidedSimulatorScenario[] = [
  {
    id: 'kinshasa_boutique',
    title: 'Ouvrir une boutique à Kinshasa (Matonge)',
    templateId: 'commerce_distrib',
    city: 'Kinshasa',
    legalForm: 'Entreprise Individuelle',
    defaultSeed: 202601,
    initialCashCdf: 8500000,
    initialMarginPct: 22,
    initialStockUnits: 420,
    initialReputation: 74,
    initialCompliance: 85,
    missionSummary:
      'Gérer le fonds de roulement, la rotation des stocks et la TVA 16 % face aux fluctuations du marché central.',
    keyCoursesLinked: ['Docom', 'Comptabilité SYSCOHADA', 'Bureautique & Excel'],
  },
  {
    id: 'atelier_production',
    title: 'Gérer un atelier de menuiserie / transformation',
    templateId: 'industrie_agro',
    city: 'Lubumbashi',
    legalForm: 'SARL',
    defaultSeed: 202602,
    initialCashCdf: 14000000,
    initialMarginPct: 26,
    initialStockUnits: 680,
    initialReputation: 78,
    initialCompliance: 88,
    missionSummary:
      'Maîtriser les coûts fixes, le seuil de rentabilité, la maintenance et les aléas de délestage électrique.',
    keyCoursesLinked: ['Maths Analyse', 'Maths Algèbre', 'Comptabilité SYSCOHADA'],
  },
  {
    id: 'service_livraison',
    title: 'Lancer un service de livraison urbaine (Kinshasa)',
    templateId: 'tech_telecom',
    city: 'Kinshasa',
    legalForm: 'Entreprise Individuelle',
    defaultSeed: 202603,
    initialCashCdf: 6800000,
    initialMarginPct: 24,
    initialStockUnits: 150,
    initialReputation: 76,
    initialCompliance: 82,
    missionSummary:
      'Optimiser les tournées, prévenir la responsabilité civile du commettant et encaisser via mobile money.',
    keyCoursesLinked: ['Droit Civil & Constitutionnel', 'Microéconomie', 'TCOE'],
  },
  {
    id: 'creation_sarl_ohada',
    title: 'Créer une SARL conforme au Guichet Unique (OHADA)',
    templateId: 'cabinet_audit',
    city: 'Kinshasa',
    legalForm: 'SARL',
    defaultSeed: 202604,
    initialCashCdf: 11500000,
    initialMarginPct: 30,
    initialStockUnits: 90,
    initialReputation: 84,
    initialCompliance: 94,
    missionSummary:
      'Piloter les statuts AUSCGIE, le RCCM, la facturation des honoraires et la gouvernance fiscale DGI.',
    keyCoursesLinked: ['Droit Commercial & OHADA', 'Éducit', 'Management Général'],
  },
  {
    id: 'cooperative_negoce',
    title: 'Piloter une coopérative de négoce Kinshasa–Matadi',
    templateId: 'commerce_distrib',
    city: 'Matadi / Kinshasa',
    legalForm: 'Coopérative',
    defaultSeed: 202605,
    initialCashCdf: 10200000,
    initialMarginPct: 20,
    initialStockUnits: 540,
    initialReputation: 79,
    initialCompliance: 87,
    missionSummary:
      'Arbitrer la logistique corridor, le taux de change CDF/USD et le recouvrement des créances clients.',
    keyCoursesLinked: ['Maths Financières', 'Macroéconomie', 'Statistique Descriptive'],
  },
];

export const REALISTIC_RANDOM_EVENTS: RealisticRandomEvent[] = [
  {
    id: 'delestage_electricite',
    title: 'Délestage électrique prolongé (groupe électrogène)',
    description:
      'Coupures réseau de 8 heures : surcoût carburant et nécessité de préserver la chaîne d’activité.',
    cashDeltaCdf: -420000,
    marginDeltaPct: -2,
    stockDeltaPct: -3,
    reputationDelta: -1,
    complianceDelta: 0,
    linkedCourse: 'Maths Analyse',
    misconceptionId: 'ANA_EXTREMUM_VALEUR',
  },
  {
    id: 'variation_taux_change',
    title: 'Variation du taux de change CDF / USD (+4,5 %)',
    description:
      'Les fournisseurs facturent partiellement en devises ; écart de conversion à comptabiliser.',
    cashDeltaCdf: -550000,
    marginDeltaPct: -3,
    stockDeltaPct: 0,
    reputationDelta: 0,
    complianceDelta: 0,
    linkedCourse: 'Macroéconomie',
    misconceptionId: 'FIN_ACTUALISATION_INVERS',
  },
  {
    id: 'controle_fiscal_dgi',
    title: 'Contrôle fiscal ciblé DGI (TVA 16 % & factures normalisées)',
    description:
      'Vérification de la séparation HT/TVA sur comptes 443/445 et des quittances de versement.',
    cashDeltaCdf: -250000,
    marginDeltaPct: 0,
    stockDeltaPct: 0,
    reputationDelta: 2,
    complianceDelta: 5,
    linkedCourse: 'Comptabilité SYSCOHADA',
    misconceptionId: 'SYSCOHADA_TVA_OUBLIEE',
  },
  {
    id: 'greve_transporteurs',
    title: 'Perturbation & grève partielle des transporteurs',
    description:
      'Retard d’acheminement sur les axes urbains : hausse des délais de livraison et tension sur les stocks.',
    cashDeltaCdf: -380000,
    marginDeltaPct: -1,
    stockDeltaPct: -10,
    reputationDelta: -2,
    complianceDelta: 0,
    linkedCourse: 'Management Général',
    misconceptionId: 'PRIM_STOCK_RESTANT_OUBLIE',
  },
  {
    id: 'client_mauvais_payeur',
    title: 'Incident de paiement client à 60 jours (Compte 411/416)',
    description:
      'Un gros client corporate diffère son règlement : il faut reclasser la créance douteuse et relancer.',
    cashDeltaCdf: -650000,
    marginDeltaPct: -2,
    stockDeltaPct: 0,
    reputationDelta: 0,
    complianceDelta: 1,
    linkedCourse: 'Comptabilité SYSCOHADA',
    misconceptionId: 'SYSCOHADA_CLASSE',
  },
  {
    id: 'appel_offres_opportunite',
    title: 'Opportunité d’appel d’offres B2B transparent',
    description:
      'Un client institutionnel lance un appel d’offres exigeant conformité fiscale et offre chiffrée sans commission occulte.',
    cashDeltaCdf: 950000,
    marginDeltaPct: 4,
    stockDeltaPct: -6,
    reputationDelta: 6,
    complianceDelta: 4,
    linkedCourse: 'Éducit',
    misconceptionId: 'DROIT_HIERARCHIE_NORMES',
  },
  {
    id: 'fournisseur_en_retard',
    title: 'Retard fournisseur critique & négociation d’avoir',
    description:
      'Le fournisseur principal livre 30 % en retard : choix entre fournisseur de secours plus cher ou pénalité contractuelle.',
    cashDeltaCdf: -300000,
    marginDeltaPct: -1,
    stockDeltaPct: -8,
    reputationDelta: -1,
    complianceDelta: 1,
    linkedCourse: 'Docom',
    misconceptionId: 'SYSCOHADA_DEBIT_CREDIT',
  },
  {
    id: 'tension_credit_bancaire',
    title: 'Révision du taux d’escompte & tension de crédit bancaire',
    description:
      'La banque révise ses conditions d’escompte en base 360 sur effets de commerce présentés avant échéance.',
    cashDeltaCdf: 420000,
    marginDeltaPct: 1,
    stockDeltaPct: 0,
    reputationDelta: 2,
    complianceDelta: 2,
    linkedCourse: 'Maths Financières',
    misconceptionId: 'FIN_BASE_360',
  },
];

export function pickSeededSimulatorEvent(
  seed: number,
  stepIndex: number
): RealisticRandomEvent {
  const combinedSeed = hashSeed(`sim_event::${seed}::${stepIndex}`);
  const rnd = mulberry32(combinedSeed);
  const idx = Math.floor(rnd() * REALISTIC_RANDOM_EVENTS.length);
  return REALISTIC_RANDOM_EVENTS[idx % REALISTIC_RANDOM_EVENTS.length];
}

export function buildSimulatorDecisionExercise(
  decisionCategory: string,
  companyName: string,
  amountBaseCdf: number,
  seedKey: string
): ItemV2 {
  const seed = hashSeed(`${decisionCategory}::${companyName}::${seedKey}`);
  const bag = new PositionBag();
  const catLower = decisionCategory.toLowerCase();

  // Case 1: TVA / Facturation / Audit DGI
  if (catLower.includes('tva') || catLower.includes('fiscal') || catLower.includes('conform')) {
    const ht = Math.max(500000, Math.round(amountBaseCdf / 100000) * 100000);
    const tva = Math.round(ht * 0.16);
    const ttc = ht + tva;
    const fmt = (n: number) => `${n.toLocaleString('fr-FR')} CDF`;
    const opts: OptionV2[] = [
      { id: 'sim_tva_c', text: fmt(tva), correct: true },
      {
        id: 'sim_tva_d1',
        text: fmt(Math.round(ht * 0.1)),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_OUBLIEE',
        feedback: 'Le taux légal standard de TVA en RDC est de 16 %, pas 10 %.',
      },
      {
        id: 'sim_tva_d2',
        text: fmt(ttc),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_DOUBLE',
        feedback: `${fmt(ttc)} représente le montant TTC (HT + TVA), pas uniquement la TVA.`,
      },
      {
        id: 'sim_tva_d3',
        text: fmt(0),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_OUBLIEE',
        feedback: 'Les opérations imposables exigent de comptabiliser séparément la TVA 16 %.',
      },
    ];
    const pos = bag.next(opts.length, seed);
    const correct = opts.shift()!;
    opts.splice(pos, 0, correct);
    return {
      id: `sim_ex_tva_${seed}`,
      levelId: 'stage_u1',
      subjectId: 'u1_syscohada',
      skillId: 'sim_tva_decision',
      type: 'single',
      difficulty: 3,
      bloom: 'apply',
      stem: `Pour valider cette décision de "${companyName}" sur une vente de ${fmt(ht)} HT (TVA RDC 16 %), quel montant de TVA (compte 443) devez-vous isoler ?`,
      options: opts,
      numeric: { answer: tva, tolerance: 0.01, toleranceMode: 'relative', unit: 'CDF' },
      explanation: `TVA = ${fmt(ht)} × 16 % = ${fmt(tva)} (Net TTC = ${fmt(ttc)}).`,
      source: 'RDC Ord.-loi 10/001 & SYSCOHADA révisé',
      status: 'published',
      tags: ['simulateur', 'tva', 'rdc'],
      version: 1,
    };
  }

  // Case 2: Stock / Excel Formula
  if (catLower.includes('stock') || catLower.includes('achat') || catLower.includes('logistique')) {
    const opts: OptionV2[] = [
      { id: 'sim_xl_c', text: '=SI(B2<=C2;"Réapprovisionner";"OK")', correct: true },
      {
        id: 'sim_xl_d1',
        text: '=SOMME(B2;C2)',
        correct: false,
        misconceptionId: 'EXCEL_REF_RELATIVE',
        feedback: 'SOMME additionne les valeurs au lieu de comparer le stock actuel au seuil.',
      },
      {
        id: 'sim_xl_d2',
        text: '=SI(B2>C2;"Réapprovisionner";"OK")',
        correct: false,
        misconceptionId: 'CONCEPT_CONFUSION_VOISINE',
        feedback: 'Le sens de comparaison est inversé : il faut réapprovisionner quand le stock B2 <= seuil C2.',
      },
      {
        id: 'sim_xl_d3',
        text: '=NB.SI(B2:C2;"OK")',
        correct: false,
        misconceptionId: 'EXCEL_REF_RELATIVE',
        feedback: 'NB.SI compte des cellules selon un critère, elle ne déclenche pas une alerte conditionnelle.',
      },
    ];
    const pos = bag.next(opts.length, seed);
    const correct = opts.shift()!;
    opts.splice(pos, 0, correct);
    return {
      id: `sim_ex_xl_${seed}`,
      levelId: 'stage_u1',
      subjectId: 'u1_excel',
      skillId: 'sim_excel_stock',
      type: 'single',
      difficulty: 3,
      bloom: 'apply',
      stem: `Dans le suivi de stock Excel de "${companyName}", la cellule B2 contient le stock disponible et C2 le seuil d’alerte. Quelle formule déclenche "Réapprovisionner" au bon moment ?`,
      options: opts,
      explanation: `Lorsque le stock B2 est inférieur ou égal au seuil critique C2 (B2<=C2), la fonction SI retourne "Réapprovisionner".`,
      status: 'published',
      tags: ['simulateur', 'excel', 'stock'],
      version: 1,
    };
  }

  // Case 3: Default SYSCOHADA journal entry on revenue decision
  const saleVal = Math.max(250000, Math.round(amountBaseCdf / 50000) * 50000);
  const fmt = (n: number) => `${n.toLocaleString('fr-FR')} CDF`;
  const opts: OptionV2[] = [
    { id: 'sim_sys_c', text: `Débit 521/411 (${fmt(saleVal)}) · Crédit 701 (${fmt(saleVal)})`, correct: true },
    {
      id: 'sim_sys_d1',
      text: `Débit 701 (${fmt(saleVal)}) · Crédit 521/411 (${fmt(saleVal)})`,
      correct: false,
      misconceptionId: 'SYSCOHADA_DEBIT_CREDIT',
      feedback: 'Sens inversé : les produits (classe 7) s’enregistrent au Crédit et la trésorerie/clients au Débit.',
    },
    {
      id: 'sim_sys_d2',
      text: `Débit 601 (${fmt(saleVal)}) · Crédit 401 (${fmt(saleVal)})`,
      correct: false,
      misconceptionId: 'SYSCOHADA_CLASSE',
      feedback: '601/401 correspond à un achat de marchandises à crédit, pas à une vente.',
    },
    {
      id: 'sim_sys_d3',
      text: `Débit 521 (${fmt(saleVal)}) · Crédit 521 (${fmt(saleVal)})`,
      correct: false,
      misconceptionId: 'SYSCOHADA_DESEQUILIBRE',
      feedback: 'On ne débite et crédite pas le même compte pour enregistrer un produit de vente.',
    },
  ];
  const pos = bag.next(opts.length, seed);
  const correct = opts.shift()!;
  opts.splice(pos, 0, correct);
  return {
    id: `sim_ex_sys_${seed}`,
    levelId: 'stage_u1',
    subjectId: 'u1_syscohada',
    skillId: 'sim_syscohada_vente',
    type: 'single',
    difficulty: 3,
    bloom: 'apply',
    stem: `Votre décision dans "${companyName}" génère une opération de vente de ${fmt(saleVal)}. Quelle écriture SYSCOHADA est correctement équilibrée ?`,
    options: opts,
    explanation: `L’encaissement ou créance augmente au Débit (521 Banque / 411 Clients) et le compte de produits 701 Ventes augmente au Crédit.`,
    status: 'published',
    tags: ['simulateur', 'syscohada', 'ecriture'],
    version: 1,
  };
}

/**
 * Automatically records a balanced SYSCOHADA journal entry whenever a simulator decision runs.
 */
export function recordSimulatorDecisionInJournal(
  ledger: PersistentLedgerState,
  decisionId: string,
  decisionTitle: string,
  revenueDeltaCdf: number,
  costNowCdf: number
): { state: PersistentLedgerState; recorded: boolean } {
  if (ledger.failed) {
    return { state: ledger, recorded: false };
  }
  const amountUsdEquiv = Math.max(
    100,
    Math.round(Math.max(Math.abs(revenueDeltaCdf), Math.abs(costNowCdf)) / 2500)
  );
  const isCashInflow = revenueDeltaCdf >= costNowCdf;
  const actionId = `sim_dec_${ledger.period}_${decisionId}_${ledger.entries.length + 1}`;
  const res = postJournalEntry(ledger, {
    actionId,
    reference: `SIM-${String(ledger.entries.length + 1).padStart(3, '0')}`,
    description: `Décision simulateur : ${decisionTitle.slice(0, 90)}`,
    lines: isCashInflow
      ? [
          {
            accountCode: '521',
            accountLabel: 'Banque & trésorerie disponible',
            debit: amountUsdEquiv,
            credit: 0,
          },
          {
            accountCode: '701',
            accountLabel: 'Ventes de marchandises',
            debit: 0,
            credit: amountUsdEquiv,
          },
        ]
      : [
          {
            accountCode: '661',
            accountLabel: 'Charges de personnel & fonctionnement',
            debit: amountUsdEquiv,
            credit: 0,
          },
          {
            accountCode: '521',
            accountLabel: 'Banque & trésorerie disponible',
            debit: 0,
            credit: amountUsdEquiv,
          },
        ],
  });
  return { state: res.state, recorded: !res.error };
}

export function buildDeterministicSimulatorDebrief(params: {
  companyName: string;
  month: number;
  cashCdf: number;
  operatingMarginCdf: number;
  taxComplianceScore: number;
  reputationScore: number;
  seed: number;
}): {
  verdictTitle: string;
  summary: string;
  strengths: string[];
  risks: string[];
  nextActions: string[];
} {
  const strengths: string[] = [];
  const risks: string[] = [];

  if (params.cashCdf >= 5000000) {
    strengths.push(
      `Trésorerie saine (${params.cashCdf.toLocaleString('fr-FR')} CDF) permettant d'absorber un choc fournisseur.`
    );
  } else {
    risks.push(
      `Trésorerie tendue (${params.cashCdf.toLocaleString('fr-FR')} CDF) : priorisez le recouvrement clients (411).`
    );
  }

  if (params.operatingMarginCdf > 0) {
    strengths.push(
      `Marge d'exploitation mensuelle positive (+${params.operatingMarginCdf.toLocaleString('fr-FR')} CDF).`
    );
  } else {
    risks.push('Marge d’exploitation négative : ajustez le coût de revient ou la tarification.');
  }

  if (params.taxComplianceScore >= 80) {
    strengths.push(`Bonne conformité DGI/OHADA (${params.taxComplianceScore}/100).`);
  } else {
    risks.push(
      `Risque de redressement fiscal (${params.taxComplianceScore}/100) : régularisez la TVA 16 % et les pièces.`
    );
  }

  return {
    verdictTitle: `Débriefing de gestion · ${params.companyName} (Mois ${params.month}, graine #${params.seed})`,
    summary:
      risks.length === 0
        ? 'Pilotage équilibré entre trésorerie, rentabilité et conformité SYSCOHADA.'
        : 'Entreprise active mais nécessitant une action ciblée sur la trésorerie ou la conformité.',
    strengths: strengths.length > 0 ? strengths : ['Continuité opérationnelle maintenue sur la période.'],
    risks: risks.length > 0 ? risks : ['Aucun risque critique immédiat détecté.'],
    nextActions: [
      'Comparez vos résultats en relançant la même graine avec un arbitrage DSO/DPO différent.',
      'Vérifiez l’équilibre Actif = Passif et les comptes 401/411 dans le journal SYSCOHADA ci-dessous.',
    ],
  };
}
