import React, { useEffect, useMemo, useState } from 'react';
import {
  Scale,
  Wrench,
  MessageSquare,
  FileWarning,
  GitBranch,
  Timer,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Award,
} from 'lucide-react';
import {
  JournalLine,
  validateBalancedLines,
  createKinshasaPmeCaseLedger,
  recordStockPurchaseOnCredit,
  computeDeterministicStatements,
} from '../utils/accountingLedgerEngine';
import { PositionBag } from '../engine/seededRandom';
import { ItemV2, shuffleQuizQuestionWithBag } from '../engine/assessmentEngineV2';
import { generateParametricItemsForLevel } from '../engine/parametricTemplates';
import { InteractiveItemV2Card } from './InteractiveItemV2Card';

interface UiJournalLine {
  accountCode: string;
  accountLabel: string;
  side: 'debit' | 'credit';
  amount: number;
}

export type ActiveFormatMode = 'journal' | 'bilan_repair' | 'negociation' | 'clauses' | 'arbre' | 'blitz' | 'v2_mixte';

export interface BalanceRepairEvaluation {
  balanced: boolean;
  actifTotal: number;
  passifTotal: number;
  explanationValid: boolean;
  passed: boolean;
  feedback: string;
}

export function evaluateBalanceRepair(params: {
  adjustedDettesFournisseurs: number;
  adjustedStock: number;
  justification: string;
}): BalanceRepairEvaluation {
  const actifTotal = 6000 + Math.round(params.adjustedStock) + 2000 + 2000;
  const passifTotal = 10000 + Math.round(params.adjustedDettesFournisseurs);
  const balanced = actifTotal === passifTotal && actifTotal === 14500;
  const explanationValid = params.justification.trim().length >= 25;
  const passed = balanced && explanationValid;
  return {
    balanced,
    actifTotal,
    passifTotal,
    explanationValid,
    passed,
    feedback: passed
      ? 'Bilan réparé et justifié avec exactitude (Actif = Passif = 14 500 USD) !'
      : !balanced
      ? `Écart détecté : Actif (${actifTotal.toLocaleString()} USD) vs Passif (${passifTotal.toLocaleString()} USD). Rappel : la dette fournisseur omise de 1 500 USD et l’ajustement de stock à 4 500 USD rétablissent l’équilibre à 14 500 USD.`
      : 'Rédigez une justification comptable claire (au moins 25 caractères) expliquant l’ajustement.',
  };
}

export function evaluateContractClauses(selectedClauseIds: string[]): {
  scorePct: number;
  passed: boolean;
  missedTraps: string[];
  falsePositives: string[];
  feedback: string;
} {
  const expectedTraps = ['clause_2_renonciation', 'clause_4_unilaterale', 'clause_5_penalite_50'];
  const trueHits = selectedClauseIds.filter((id) => expectedTraps.includes(id));
  const falsePositives = selectedClauseIds.filter((id) => !expectedTraps.includes(id));
  const missedTraps = expectedTraps.filter((id) => !selectedClauseIds.includes(id));
  const raw = Math.max(0, trueHits.length * 33 + (trueHits.length === 3 ? 1 : 0) - falsePositives.length * 20);
  const scorePct = Math.min(100, raw);
  const passed = missedTraps.length === 0 && falsePositives.length === 0;
  return {
    scorePct,
    passed,
    missedTraps,
    falsePositives,
    feedback: passed
      ? 'Analyse juridique impeccable : toutes les clauses abusives ou déséquilibrées ont été isolées sans faux positif.'
      : `Score ${scorePct}% · Pièges manqués : ${missedTraps.length}, clauses saines signalées à tort : ${falsePositives.length}.`,
  };
}

export interface DecisionBranchResult {
  cashImpact: number;
  marginImpact: number;
  complianceRisk: 'Faible' | 'Modéré' | 'Élevé';
  verdict: string;
  passed: boolean;
}

export function evaluateDecisionTreeBranch(
  step1: 'negocier_delai' | 'emprunt_cher' | 'couper_stock',
  step2: 'relance_echelonnee' | 'rupture_brute'
): DecisionBranchResult {
  let cashImpact = 0;
  let marginImpact = 0;
  let complianceRisk: 'Faible' | 'Modéré' | 'Élevé' = 'Faible';

  if (step1 === 'negocier_delai') {
    cashImpact += 1200;
    marginImpact -= 150;
  } else if (step1 === 'emprunt_cher') {
    cashImpact += 2000;
    marginImpact -= 950;
    complianceRisk = 'Modéré';
  } else {
    cashImpact += 500;
    marginImpact -= 1400;
    complianceRisk = 'Élevé';
  }

  if (step2 === 'relance_echelonnee') {
    cashImpact += 1400;
    marginImpact += 300;
  } else {
    cashImpact -= 600;
    marginImpact -= 1200;
    complianceRisk = 'Élevé';
  }

  const passed = cashImpact >= 2000 && marginImpact >= 0 && complianceRisk === 'Faible';
  return {
    cashImpact,
    marginImpact,
    complianceRisk,
    passed,
    verdict: passed
      ? 'Trajectoire optimale : trésorerie protégée (+2 600 USD), marge positive (+150 USD) et relation commerciale préservée.'
      : 'Attention : cette combinaison dégrade soit votre marge nette, soit la stabilité de votre relation client/fournisseur.',
  };
}

export function evaluateNegotiationOffer(params: {
  discountPct: number;
  paymentDays: number;
  volumeCommitUnits: number;
}): {
  accepted: boolean;
  netMarginPct: number;
  counterpartyMessage: string;
} {
  const volumeEfficiency = params.volumeCommitUnits >= 200 ? 4 : params.volumeCommitUnits >= 100 ? 2 : 0;
  const financeCarryCost = params.paymentDays > 45 ? 3 : params.paymentDays > 30 ? 1 : 0;
  const netMarginPct = Math.round((34 - params.discountPct + volumeEfficiency - financeCarryCost) * 10) / 10;

  if (netMarginPct < 20) {
    return {
      accepted: false,
      netMarginPct,
      counterpartyMessage: `Direction Finance IA : Refusé. Votre marge nette tombe à ${netMarginPct}% (plancher interne : 20%). Réduisez la remise ou exigez un paiement plus court.`,
    };
  }
  if (params.discountPct < 5 && params.paymentDays <= 15) {
    return {
      accepted: false,
      netMarginPct,
      counterpartyMessage: `Client Acheteur IA : Offre trop rigide (${params.discountPct}% de remise à ${params.paymentDays}j). Accordez au moins 5% de remise ou 30 jours si l'engagement atteint 100+ unités.`,
    };
  }
  return {
    accepted: true,
    netMarginPct,
    counterpartyMessage: `Accord signé ! Client satisfait et marge nette préservée à ${netMarginPct}% avec engagement de ${params.volumeCommitUnits} unités à ${params.paymentDays} jours.`,
  };
}

const BLITZ_QUESTIONS = [
  {
    q: 'Un approvisionnement de marchandises de 1 000 USD à crédit modifie simultanément :',
    options: [
      'Le stock (Actif 311) de +1 000 et la dette fournisseur (Passif 401) de +1 000',
      'La trésorerie de +1 000 et le capital de +1 000',
      'Uniquement les charges sans impact sur le bilan',
    ],
    correct: 0,
    rule: 'SYSCOHADA révisé : achat stocké à crédit = Débit 311/601 et Crédit 401 Fournisseurs.',
  },
  {
    q: 'Si FRNG = 4 000 USD et BFR = 2 500 USD dans une coopérative de Matadi, la Trésorerie Nette vaut :',
    options: ['1 500 USD', '6 500 USD', '-1 500 USD'],
    correct: 0,
    rule: 'Trésorerie Nette = FRNG - BFR = 4 000 - 2 500 = +1 500 USD.',
  },
  {
    q: 'Pourquoi séparer les rôles d’achat, de réception physique et de règlement bancaire ?',
    options: [
      'Pour prévenir les paiements fictifs et assurer la traçabilité du contrôle interne',
      'Pour ralentir volontairement les livraisons clients',
      'Pour supprimer la comptabilité en partie double',
    ],
    correct: 0,
    rule: 'La séparation des fonctions garantit qu’aucun intervenant ne contrôle seul la chaîne entière d’un flux.',
  },
  {
    q: 'Un opérateur facture 10 000 USD HT (TVA RDC 16%) et justifie 6 000 USD HT d’achats déductibles. Quelle TVA nette reverse-t-il ?',
    options: ['640 USD', '1 600 USD', '960 USD'],
    correct: 0,
    rule: 'TVA collectée (1 600 USD) - TVA déductible (960 USD) = 640 USD de TVA nette due.',
  },
  {
    q: 'En négociation B2B, quel effet produit un passage du paiement comptant à 60 jours sur le BFR ?',
    options: [
      'Le BFR augmente et immobilise davantage de trésorerie',
      'Le BFR diminue automatiquement à zéro',
      'La marge brute double immédiatement',
    ],
    correct: 0,
    rule: 'Allonger le délai client gonfle les créances d’exploitation (Actif circulant), donc accroît le BFR.',
  },
];

interface ActiveExerciseWorkbenchProps {
  defaultMode?: ActiveFormatMode;
  onRewardCoins?: (amount: number, reason: string) => void;
}

export const ActiveExerciseWorkbench: React.FC<ActiveExerciseWorkbenchProps> = ({
  defaultMode = 'journal',
  onRewardCoins,
}) => {
  const [mode, setMode] = useState<ActiveFormatMode>(defaultMode);

  const [journalDesc, setJournalDesc] = useState('Approvisionnement en intrants à crédit — Atelier Matadi');
  const [lines, setLines] = useState<UiJournalLine[]>([
    { accountCode: '311', accountLabel: 'Stocks de marchandises', side: 'debit', amount: 1000 },
    { accountCode: '401', accountLabel: 'Fournisseurs', side: 'credit', amount: 1000 },
  ]);
  const [journalResult, setJournalResult] = useState<string | null>(null);

  const [repStock, setRepStock] = useState<number>(4000);
  const [repDettes, setRepDettes] = useState<number>(3000);
  const [repJustif, setRepJustif] = useState('');
  const [repEval, setRepEval] = useState<BalanceRepairEvaluation | null>(null);

  const [negDiscount, setNegDiscount] = useState(8);
  const [negDays, setNegDays] = useState(30);
  const [negVolume, setNegVolume] = useState(120);
  const [negHistory, setNegHistory] = useState<string[]>([]);

  const [selectedClauses, setSelectedClauses] = useState<string[]>([]);
  const [clauseEval, setClauseEval] = useState<ReturnType<typeof evaluateContractClauses> | null>(null);

  const [treeStep1, setTreeStep1] = useState<'negocier_delai' | 'emprunt_cher' | 'couper_stock'>('negocier_delai');
  const [treeStep2, setTreeStep2] = useState<'relance_echelonnee' | 'rupture_brute'>('relance_echelonnee');
  const [treeEval, setTreeEval] = useState<DecisionBranchResult | null>(null);

  const [blitzActive, setBlitzActive] = useState(false);
  const [blitzSeed, setBlitzSeed] = useState(1);
  const [v2Seed, setV2Seed] = useState(1);
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState(300);
  // Store Blitz answers by stable question ID -> exact selected option text (never positional index)
  const [blitzAnswers, setBlitzAnswers] = useState<Record<string, string>>({});
  const [blitzSubmitted, setBlitzSubmitted] = useState(false);

  const shuffledBlitzQuestions = useMemo(() => {
    const bag = new PositionBag();
    return BLITZ_QUESTIONS.map((q, idx) => {
      const qId = `blitz_${idx}`;
      const correctOptionText = q.options[q.correct];
      const sh = shuffleQuizQuestionWithBag(
        {
          question: q.q,
          options: q.options,
          correctIndex: q.correct,
          explanation: q.rule,
        },
        qId,
        'workbench_user',
        `run_${blitzSeed}`,
        bag
      );
      return {
        id: qId,
        q: sh.question,
        options: sh.options,
        correctOptionText,
        rule: q.rule,
      };
    });
  }, [blitzSeed]);

  const v2SampleItems = useMemo<ItemV2[]>(() => {
    const paramL1 = generateParametricItemsForLevel('stage_u1', `wb_${v2Seed}`, 2);
    const multiItem: ItemV2 = {
      id: 'wb_v2_multi_syscohada',
      levelId: 'stage_u1',
      subjectId: 'u1_syscohada',
      skillId: 'u1_sys_achat_credit',
      type: 'multi',
      difficulty: 4,
      bloom: 'analyze',
      hideCorrectCountHint: true,
      stem: 'Achat de marchandises à crédit : 1 000 000 CDF HT, TVA 16 % (RDC). Quelles lignes figurent dans l’écriture comptable correcte ? (vérifier les numéros exacts selon le plan comptable)',
      options: [
        { id: 'm1', text: 'Débit 601 Achats de marchandises : 1 000 000 CDF', correct: true },
        { id: 'm2', text: 'Débit 445 TVA récupérable sur achats : 160 000 CDF', correct: true },
        { id: 'm3', text: 'Crédit 401 Fournisseurs : 1 160 000 CDF', correct: true },
        { id: 'm4', text: 'Crédit 601 Achats de marchandises : 1 000 000 CDF', correct: false, misconceptionId: 'SYSCOHADA_DEBIT_CREDIT' },
        { id: 'm5', text: 'Débit 401 Fournisseurs : 1 160 000 CDF', correct: false, misconceptionId: 'SYSCOHADA_DEBIT_CREDIT' },
      ],
      explanation: 'Les achats (classe 6) et la TVA déductible (445) augmentent au Débit ; la dette fournisseur (401) augmente au Crédit pour le total TTC.',
      source: 'SYSCOHADA révisé & TVA RDC 16 % (à valider)',
      status: 'review',
      needsReview: true,
      tags: ['syscohada', 'multi'],
      version: 1,
    };
    const orderItem: ItemV2 = {
      id: 'wb_v2_order_docom',
      levelId: 'stage_u1',
      subjectId: 'u1_docom',
      skillId: 'u1_doc_chaine',
      type: 'order',
      difficulty: 3,
      bloom: 'apply',
      stem: 'Ordonne la chaîne documentaire commerciale normale d’une vente B2B :',
      orderItems: [
        { id: 'o1', label: 'Facture proforma (devis)', correctPosition: 0 },
        { id: 'o2', label: 'Bon de commande signé', correctPosition: 1 },
        { id: 'o3', label: 'Bon de livraison contresigné', correctPosition: 2 },
        { id: 'o4', label: 'Facture Doit normalisée', correctPosition: 3 },
      ],
      explanation: 'Le devis précède la commande ferme, suivie de la livraison physique puis de la facturation définitive.',
      status: 'published',
      tags: ['docom', 'order'],
      version: 1,
    };
    return [...paramL1, multiItem, orderItem];
  }, [v2Seed]);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    // Pause Blitz timer whenever the user leaves the Blitz mode tab
    if (!blitzActive || blitzSubmitted || mode !== 'blitz') return;
    const t = window.setInterval(() => {
      setBlitzSecondsLeft((prev) => {
        if (prev <= 1) {
          setBlitzSubmitted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [blitzActive, blitzSubmitted, mode]);

  const journalCheck = useMemo(() => {
    const engineLines: JournalLine[] = lines.map((l) => ({
      accountCode: l.accountCode,
      accountLabel: l.accountLabel,
      debit: l.side === 'debit' ? l.amount : 0,
      credit: l.side === 'credit' ? l.amount : 0,
    }));
    return validateBalancedLines(engineLines);
  }, [lines]);

  const contractClauses = [
    {
      id: 'clause_1_livraison',
      text: 'Art. 1 — Le fournisseur s’engage à livrer la marchandise conforme sous 10 jours ouvrés avec bordereau signé.',
      isTrap: false,
    },
    {
      id: 'clause_2_renonciation',
      text: 'Art. 2 — L’acheteur renonce irrévocablement à toute réclamation même en cas de défaut caché ou de non-livraison.',
      isTrap: true,
    },
    {
      id: 'clause_3_paiement',
      text: 'Art. 3 — Le règlement intervient à 30 jours date de facture conforme par virement ou quittance tracée.',
      isTrap: false,
    },
    {
      id: 'clause_4_unilaterale',
      text: 'Art. 4 — Le vendeur peut multiplier librement ses tarifs par trois sans préavis ni droit de résiliation pour le client.',
      isTrap: true,
    },
    {
      id: 'clause_5_penalite_50',
      text: 'Art. 5 — Un retard de paiement de 24 heures entraîne immédiatement une pénalité forfaitaire de 50% du montant total.',
      isTrap: true,
    },
  ];

  const handleValidateJournal = () => {
    if (!journalCheck.valid) {
      setJournalResult(`Écriture déséquilibrée : Débit ${journalCheck.totalDebit} ≠ Crédit ${journalCheck.totalCredit}.`);
      return;
    }
    const baseState = createKinshasaPmeCaseLedger();
    const afterStock = recordStockPurchaseOnCredit(baseState, 1000);
    const stAfter = computeDeterministicStatements(afterStock.state);
    setJournalResult(
      `Écriture validée (${journalCheck.totalDebit.toLocaleString()} USD équilibrés). Impact moteur PME : stock porté à ${stAfter.stocks.toLocaleString()} USD et dettes fournisseurs à ${stAfter.dettesFournisseurs.toLocaleString()} USD.`
    );
    onRewardCoins?.(10, 'Journal comptable débit/crédit équilibré');
  };

  const blitzMinutes = Math.floor(blitzSecondsLeft / 60);
  const blitzSecs = String(blitzSecondsLeft % 60).padStart(2, '0');
  const blitzScore = shuffledBlitzQuestions.reduce(
    (sum, item) => sum + (blitzAnswers[item.id] === item.correctOptionText ? 1 : 0),
    0
  );

  const modes: Array<{ id: ActiveFormatMode; label: string; icon: React.ReactNode }> = [
    { id: 'journal', label: 'Journal D/C', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'bilan_repair', label: 'Audit Bilan', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'negociation', label: 'Négociation B2B', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'clauses', label: 'Clauses Contrat', icon: <FileWarning className="w-3.5 h-3.5" /> },
    { id: 'arbre', label: 'Arbre Décision', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'v2_mixte', label: 'Formats v2', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'blitz', label: 'Blitz 5 min', icon: <Timer className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="rounded-xl border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#111927] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]">
            Laboratoire Économie, Comptabilité & Gestion (Facultatif)
          </div>
          <h3 className="text-lg font-bold text-[#101828] dark:text-[#F1F5F9]">
            Atelier Multi-Formats & Simulation Métier
          </h3>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] p-1 rounded-xl">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              mode === m.id
                ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                : 'text-[#475467] dark:text-[#94A3B8] hover:text-[#101828] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {m.icon}
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      {/* Format A: Journal Comptable Interactif */}
      {mode === 'journal' && (
        <div className="space-y-4">
          <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
            Enregistrez une écriture équilibrée en unités entières (Total Débit = Total Crédit). Cas de référence : achat stocké à crédit de 1 000 USD.
          </p>
          <input
            type="text"
            value={journalDesc}
            onChange={(e) => setJournalDesc(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-[#F7F8FA] dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
          />
          <div className="space-y-2">
            {lines.map((line, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center text-xs">
                <input
                  type="text"
                  value={line.accountCode}
                  onChange={(e) =>
                    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, accountCode: e.target.value } : l)))
                  }
                  placeholder="Compte"
                  className="col-span-2 px-2.5 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B] font-mono text-[#101828] dark:text-[#F1F5F9]"
                />
                <input
                  type="text"
                  value={line.accountLabel}
                  onChange={(e) =>
                    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, accountLabel: e.target.value } : l)))
                  }
                  placeholder="Libellé"
                  className="col-span-4 px-2.5 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
                />
                <select
                  value={line.side}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, idx) => (idx === i ? { ...l, side: e.target.value as 'debit' | 'credit' } : l))
                    )
                  }
                  className="col-span-2 px-2 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
                >
                  <option value="debit">Débit</option>
                  <option value="credit">Crédit</option>
                </select>
                <input
                  type="number"
                  step={1}
                  min={1}
                  value={line.amount}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, idx) =>
                        idx === i ? { ...l, amount: Math.max(0, Math.round(Number(e.target.value) || 0)) } : l
                      )
                    )
                  }
                  className="col-span-3 px-2.5 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B] font-mono tabular-nums text-[#101828] dark:text-[#F1F5F9]"
                />
                <button
                  type="button"
                  disabled={lines.length <= 2}
                  onClick={() => setLines((prev) => prev.filter((_, idx) => idx !== i))}
                  className="col-span-1 p-2 text-rose-600 disabled:opacity-30 cursor-pointer"
                  title="Supprimer ligne"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#101828] dark:text-[#F1F5F9]">
              <span>Débit : <strong>{journalCheck.totalDebit.toLocaleString()}</strong></span>
              <span>Crédit : <strong>{journalCheck.totalCredit.toLocaleString()}</strong></span>
              <span className={journalCheck.valid ? 'text-[#047857] dark:text-[#10B981] font-bold' : 'text-rose-600 font-bold'}>
                {journalCheck.valid ? 'Équilibré' : 'Déséquilibré'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    { accountCode: '521', accountLabel: 'Banque', side: 'debit', amount: 100 },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-[#F7F8FA] dark:bg-[#182235] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Ligne
              </button>
              <button
                type="button"
                onClick={handleValidateJournal}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                Passer l’écriture dans le moteur
              </button>
            </div>
          </div>
          {journalResult && (
            <div className="p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#0F4C81]/30 dark:border-[#38BDF8]/30 text-xs text-[#101828] dark:text-[#F1F5F9]">
              {journalResult}
            </div>
          )}
        </div>
      )}

      {/* Format B: Réparateur de Bilan */}
      {mode === 'bilan_repair' && (
        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100">
            <strong>Anomalie à corriger :</strong> Le bilan affiche Actif Immobilisé = 6 000, Créances = 2 000, Trésorerie = 2 000, Capital = 10 000. L’inventaire révèle un stock réel de <strong>4 500 USD</strong> (au lieu de 4 000) et une facture fournisseur omise portant les Dettes Fournisseurs à <strong>4 500 USD</strong> (au lieu de 3 000). Rétablissez l’équilibre (14 500 = 14 500) et justifiez.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-[#101828] dark:text-[#F1F5F9]">Stock rectifié (USD)</label>
              <input
                type="number"
                value={repStock}
                onChange={(e) => setRepStock(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] font-mono tabular-nums bg-white dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#101828] dark:text-[#F1F5F9]">Dettes Fournisseurs rectifiées (USD)</label>
              <input
                type="number"
                value={repDettes}
                onChange={(e) => setRepDettes(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] font-mono tabular-nums bg-white dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[#101828] dark:text-[#F1F5F9]">Justification comptable écrite :</label>
            <textarea
              rows={2}
              value={repJustif}
              onChange={(e) => setRepJustif(e.target.value)}
              placeholder="Expliquez pourquoi le stock et le passif circulant doivent être ajustés..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B] text-[#101828] dark:text-[#F1F5F9]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const res = evaluateBalanceRepair({
                adjustedStock: repStock,
                adjustedDettesFournisseurs: repDettes,
                justification: repJustif,
              });
              setRepEval(res);
              if (res.passed) onRewardCoins?.(15, 'Bilan réparé et justifié');
            }}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Vérifier la réparation du bilan
          </button>
          {repEval && (
            <div
              className={`p-3 rounded-xl border ${
                repEval.passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-400 text-rose-900 dark:text-rose-200'
              }`}
            >
              {repEval.feedback}
            </div>
          )}
        </div>
      )}

      {/* Format C: Négociation Multi-Tours */}
      {mode === 'negociation' && (
        <div className="space-y-4 text-xs">
          <p className="text-[#475467] dark:text-[#94A3B8]">
            Négociez avec l’Acheteur Client et le DAF : préservez une marge nette &gt;= 20% tout en concluant le contrat B2B.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[#101828] dark:text-[#F1F5F9]">
            <div>
              <label className="block font-semibold mb-1">Remise accordée ({negDiscount}%)</label>
              <input
                type="range"
                min={0}
                max={20}
                value={negDiscount}
                onChange={(e) => setNegDiscount(Number(e.target.value))}
                className="w-full accent-[#0F4C81]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Délai de paiement (jours)</label>
              <select
                value={negDays}
                onChange={(e) => setNegDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B]"
              >
                <option value={15}>15 jours</option>
                <option value={30}>30 jours</option>
                <option value={45}>45 jours</option>
                <option value={60}>60 jours</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Volume engagé (unités)</label>
              <input
                type="number"
                value={negVolume}
                onChange={(e) => setNegVolume(Math.max(10, Number(e.target.value) || 10))}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] font-mono tabular-nums bg-white dark:bg-[#0B111B]"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = evaluateNegotiationOffer({
                discountPct: negDiscount,
                paymentDays: negDays,
                volumeCommitUnits: negVolume,
              });
              setNegHistory((prev) => [res.counterpartyMessage, ...prev.slice(0, 4)]);
              if (res.accepted) onRewardCoins?.(15, 'Accord commercial B2B validé');
            }}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Soumettre cette proposition (Tour #{negHistory.length + 1})
          </button>
          <div className="space-y-2">
            {negHistory.map((msg, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] text-[#101828] dark:text-[#F1F5F9]"
              >
                {msg}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Format D: Détecteur de clauses piégées */}
      {mode === 'clauses' && (
        <div className="space-y-3 text-xs">
          <p className="text-[#475467] dark:text-[#94A3B8]">
            Sélectionnez uniquement les clauses abusives ou dangereuses dans ce contrat commercial fictif :
          </p>
          <div className="space-y-2">
            {contractClauses.map((c) => {
              const checked = selectedClauses.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-[#101828] dark:text-[#F1F5F9] ${
                    checked
                      ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 border-[#0F4C81] dark:border-[#38BDF8]'
                      : 'bg-[#F7F8FA] dark:bg-[#0B111B] border-[#E2E6EC] dark:border-[#1F2A3C]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedClauses((prev) =>
                        prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                      )
                    }
                    className="mt-0.5 accent-[#0F4C81]"
                  />
                  <span>{c.text}</span>
                </label>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => {
              const res = evaluateContractClauses(selectedClauses);
              setClauseEval(res);
              if (res.passed) onRewardCoins?.(15, 'Audit de clauses contractuelles réussi');
            }}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Auditer le contrat
          </button>
          {clauseEval && (
            <div
              className={`p-3 rounded-xl border ${
                clauseEval.passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400 text-emerald-900 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-400 text-amber-900 dark:text-amber-200'
              }`}
            >
              {clauseEval.feedback}
            </div>
          )}
        </div>
      )}

      {/* Format E: Arbre de décision déterministe */}
      {mode === 'arbre' && (
        <div className="space-y-4 text-xs">
          <p className="text-[#475467] dark:text-[#94A3B8]">
            Cas Atelier PME : hausse fournisseur +12% et retard client de 30 jours. Choisissez votre séquence de décisions (calcul déterministe) :
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[#101828] dark:text-[#F1F5F9]">
            <div>
              <label className="block font-bold mb-1">Étape 1 — Réaction fournisseur</label>
              <select
                value={treeStep1}
                onChange={(e) => setTreeStep1(e.target.value as typeof treeStep1)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B]"
              >
                <option value="negocier_delai">Négocier un délai + fractionnement des commandes</option>
                <option value="emprunt_cher">Contracter un découvert urgent très coûteux</option>
                <option value="couper_stock">Stopper tout réapprovisionnement (rupture)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Étape 2 — Gestion du client en retard</label>
              <select
                value={treeStep2}
                onChange={(e) => setTreeStep2(e.target.value as typeof treeStep2)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] bg-white dark:bg-[#0B111B]"
              >
                <option value="relance_echelonnee">Plan d’apurement écrit + acompte 40% sous 72h</option>
                <option value="rupture_brute">Rompre immédiatement sans relance formelle</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = evaluateDecisionTreeBranch(treeStep1, treeStep2);
              setTreeEval(res);
              if (res.passed) onRewardCoins?.(15, 'Arbre de décision optimal validé');
            }}
            className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            Calculer l’impact déterministe
          </button>
          {treeEval && (
            <div className="p-4 rounded-xl bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2 text-[#101828] dark:text-[#F1F5F9]">
              <div className="flex flex-wrap gap-4 font-mono tabular-nums">
                <span>Trésorerie : <strong>{treeEval.cashImpact >= 0 ? `+${treeEval.cashImpact}` : treeEval.cashImpact} USD</strong></span>
                <span>Marge : <strong>{treeEval.marginImpact >= 0 ? `+${treeEval.marginImpact}` : treeEval.marginImpact} USD</strong></span>
                <span>Risque conformité : <strong>{treeEval.complianceRisk}</strong></span>
              </div>
              <p className={treeEval.passed ? 'text-[#047857] dark:text-[#10B981] font-semibold' : 'text-[#B45309] dark:text-[#F59E0B] font-semibold'}>
                {treeEval.verdict}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Format F: Formats Mixtes v2 */}
      {mode === 'v2_mixte' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#475467] dark:text-[#94A3B8]">
              Série paramétrique v2 (variables dynamiques, choix multiples à notation partielle, classement documentaire).
            </p>
            <button
              type="button"
              onClick={() => setV2Seed((s) => s + 1)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E6EC] dark:border-[#1F2A3C] text-xs font-semibold cursor-pointer hover:bg-[#F7F8FA] dark:hover:bg-[#182235] text-[#101828] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
            >
              Nouvelles variantes
            </button>
          </div>
          <div className="space-y-3">
            {v2SampleItems.map((it) => (
              <InteractiveItemV2Card
                key={`${it.id}_${v2Seed}`}
                item={it}
                learnerId="workbench_user"
                stageId="stage_u1"
                stageCategory="universite"
                stageTitle="Licence 1 · Atelier Économie & Gestion"
                attemptSeed={v2Seed}
                onScored={(_, res) => {
                  if (res.isCorrect) onRewardCoins?.(10, `Item v2 réussi (${it.skillId})`);
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* AEHS Blitz 5 min */}
      {mode === 'blitz' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F7F8FA] dark:bg-[#182235] border border-[#0F4C81]/25 dark:border-[#38BDF8]/25">
            <div>
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                AEHS Blitz · Sprint Quotidien (5 minutes · 100% facultatif, zéro pénalité)
              </div>
              <div className="text-[11px] text-[#475467] dark:text-[#94A3B8]">
                Réactivation rapide de 5 réflexes économiques & conformité (positions équilibrées).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm tabular-nums text-[#101828] dark:text-[#F1F5F9]">
                {blitzMinutes}:{blitzSecs}
              </span>
              {!blitzActive && (
                <button
                  type="button"
                  onClick={() => {
                    setBlitzSeed((s) => s + 1);
                    setBlitzActive(true);
                    setBlitzSubmitted(false);
                    setBlitzAnswers({});
                    setBlitzSecondsLeft(300);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Démarrer le Blitz
                </button>
              )}
            </div>
          </div>

          {blitzActive && (
            <div className="space-y-3">
              {shuffledBlitzQuestions.map((item, qIdx) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#0B111B] border border-[#E2E6EC] dark:border-[#1F2A3C] space-y-2 text-[#101828] dark:text-[#F1F5F9]"
                >
                  <div className="font-bold">
                    {qIdx + 1}. {item.q}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {item.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={blitzSubmitted}
                        onClick={() => setBlitzAnswers((p) => ({ ...p, [item.id]: opt }))}
                        className={`px-3 py-2 rounded-lg text-left border cursor-pointer ${
                          blitzSubmitted && opt === item.correctOptionText
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 border-[#047857] font-semibold'
                            : blitzAnswers[item.id] === opt
                            ? 'bg-[#0F4C81]/10 dark:bg-[#38BDF8]/15 border-[#0F4C81] dark:border-[#38BDF8]'
                            : 'bg-white dark:bg-[#111927] border-[#E2E6EC] dark:border-[#1F2A3C]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {blitzSubmitted && (
                    <div className="text-[11px] text-[#475467] dark:text-[#94A3B8] pt-1">
                      <strong>Règle :</strong> {item.rule}
                    </div>
                  )}
                </div>
              ))}

              {!blitzSubmitted ? (
                <button
                  type="button"
                  onClick={() => {
                    setBlitzSubmitted(true);
                    const finalScore = shuffledBlitzQuestions.reduce(
                      (s, q) => s + (blitzAnswers[q.id] === q.correctOptionText ? 1 : 0),
                      0
                    );
                    if (finalScore >= 4) onRewardCoins?.(15, `Sprint Blitz réussi (${finalScore}/5)`);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Terminer le Blitz
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#111927] border border-[#0F4C81] dark:border-[#38BDF8] flex items-center justify-between text-[#101828] dark:text-[#F1F5F9]">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    {blitzScore >= 4 ? (
                      <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#10B981]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#F59E0B]" />
                    )}
                    Résultat Blitz : {blitzScore} / {shuffledBlitzQuestions.length}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8] font-semibold">
                    <Award className="w-4 h-4" /> Sans pénalité
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
