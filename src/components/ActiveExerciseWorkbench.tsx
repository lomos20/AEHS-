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
  // Bilan initial erroné : Actif Immobilisé 6000 + Stock corrigé + Créances 2000 + Trésorerie 2000
  // vs Passif : Capital 10000 + Dettes fournisseurs corrigées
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
  // Base gross margin 34%. Discount reduces margin directly; volume lowers unit cost up to 4%.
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
    q: 'Un achat de stock de 1 000 USD à crédit augmente :',
    options: [
      'Le stock (Actif 311) de +1 000 et la dette fournisseur (Passif 401) de +1 000',
      'La trésorerie de +1 000 et le capital de +1 000',
      'Uniquement les charges sans toucher au bilan',
    ],
    correct: 0,
    rule: 'Article SYSCOHADA : achat stocké à crédit = Débit 311 (ou 601/31 selon méthode) et Crédit 401 Fournisseurs.',
  },
  {
    q: 'Si FRNG = 4 000 USD et BFR = 2 500 USD, la Trésorerie Nette vaut :',
    options: ['1 500 USD', '6 500 USD', '-1 500 USD'],
    correct: 0,
    rule: 'Trésorerie Nette = FRNG - BFR = 4 000 - 2 500 = +1 500 USD.',
  },
  {
    q: 'Pourquoi faut-il séparer les tâches de commande, réception et paiement ?',
    options: [
      'Pour prévenir les paiements fictifs et erreurs non détectées (contrôle interne)',
      'Pour ralentir volontairement les livraisons',
      'Pour supprimer la comptabilité en partie double',
    ],
    correct: 0,
    rule: 'Aucune personne seule ne doit contrôler l’intégralité d’un flux financier du déclenchement au paiement.',
  },
  {
    q: 'Une entreprise vend 10 000 USD HT (TVA RDC 16%) et achète 6 000 USD HT déductibles. Quelle TVA nette reverse-t-elle ?',
    options: ['640 USD', '1 600 USD', '960 USD'],
    correct: 0,
    rule: 'TVA collectée (1 600 USD) - TVA déductible (960 USD) = 640 USD de TVA nette due.',
  },
  {
    q: 'En négociation B2B, quel est le rôle du BFR si le client paie à 60 jours au lieu de comptant ?',
    options: [
      'Le BFR augmente et consomme de la trésorerie disponible',
      'Le BFR disparaît automatiquement',
      'La marge brute double immédiatement',
    ],
    correct: 0,
    rule: 'Allonger le délai client augmente les créances (Actif circulant), donc gonfle le BFR.',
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

  // Format A: Journal Debit/Credit
  const [journalDesc, setJournalDesc] = useState('Achat de marchandises à crédit auprès de Congo-Négoce');
  const [lines, setLines] = useState<UiJournalLine[]>([
    { accountCode: '311', accountLabel: 'Stocks de marchandises', side: 'debit', amount: 1000 },
    { accountCode: '401', accountLabel: 'Fournisseurs', side: 'credit', amount: 1000 },
  ]);
  const [journalResult, setJournalResult] = useState<string | null>(null);

  // Format B: Bilan Repair
  const [repStock, setRepStock] = useState<number>(4000);
  const [repDettes, setRepDettes] = useState<number>(3000);
  const [repJustif, setRepJustif] = useState('');
  const [repEval, setRepEval] = useState<BalanceRepairEvaluation | null>(null);

  // Format C: Negociation
  const [negDiscount, setNegDiscount] = useState(8);
  const [negDays, setNegDays] = useState(30);
  const [negVolume, setNegVolume] = useState(120);
  const [negHistory, setNegHistory] = useState<string[]>([]);

  // Format D: Clauses Detector
  const [selectedClauses, setSelectedClauses] = useState<string[]>([]);
  const [clauseEval, setClauseEval] = useState<ReturnType<typeof evaluateContractClauses> | null>(null);

  // Format E: Decision Tree
  const [treeStep1, setTreeStep1] = useState<'negocier_delai' | 'emprunt_cher' | 'couper_stock'>('negocier_delai');
  const [treeStep2, setTreeStep2] = useState<'relance_echelonnee' | 'rupture_brute'>('relance_echelonnee');
  const [treeEval, setTreeEval] = useState<DecisionBranchResult | null>(null);

  // Blitz 5 min
  const [blitzActive, setBlitzActive] = useState(false);
  const [blitzRoundSeed, setBlitzRoundSeed] = useState(1);
  const [blitzSecondsLeft, setBlitzSecondsLeft] = useState(300);
  const [blitzAnswers, setBlitzAnswers] = useState<Record<number, number>>({});
  const [blitzSubmitted, setBlitzSubmitted] = useState(false);

  const shuffledBlitzQuestions = useMemo(() => {
    const bag = new PositionBag();
    return BLITZ_QUESTIONS.map((q, idx) => {
      const sh = shuffleQuizQuestionWithBag(
        {
          question: q.q,
          options: q.options,
          correctIndex: q.correct,
          explanation: q.rule,
        },
        `blitz_${idx}`,
        'workbench_user',
        `run_${blitzRoundSeed}`,
        bag
      );
      return {
        q: sh.question,
        options: sh.options,
        correct: sh.correctIndex,
        rule: q.rule,
      };
    });
  }, [blitzRoundSeed]);

  const v2SampleItems = useMemo<ItemV2[]>(() => {
    const paramL1 = generateParametricItemsForLevel('stage_u1', `wb_${blitzRoundSeed}`, 2);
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
      stem: 'Ordonne la chaîne documentaire commerciale normale d’une vente B2B à Kinshasa :',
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
  }, [blitzRoundSeed]);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (!blitzActive || blitzSubmitted) return;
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
  }, [blitzActive, blitzSubmitted]);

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
      `Écriture validée (${journalCheck.totalDebit.toLocaleString()} USD équilibrés). Contrôle moteur déterministe Kinshasa PME : stock porté à ${stAfter.stocks.toLocaleString()} USD et dettes fournisseurs à ${stAfter.dettesFournisseurs.toLocaleString()} USD.`
    );
    onRewardCoins?.(10, 'Journal comptable débit/crédit équilibré');
  };

  const blitzMinutes = Math.floor(blitzSecondsLeft / 60);
  const blitzSecs = String(blitzSecondsLeft % 60).padStart(2, '0');
  const blitzScore = shuffledBlitzQuestions.reduce(
    (sum, item, idx) => sum + (blitzAnswers[idx] === item.correct ? 1 : 0),
    0
  );

  const modes: Array<{ id: ActiveFormatMode; label: string; icon: React.ReactNode }> = [
    { id: 'journal', label: 'A. Journal Débit/Crédit', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'bilan_repair', label: 'B. Réparateur Bilan', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'negociation', label: 'C. Négociation Multi-Tours', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'clauses', label: 'D. Clauses Piégées', icon: <FileWarning className="w-3.5 h-3.5" /> },
    { id: 'arbre', label: 'E. Arbre Déterministe', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'v2_mixte', label: 'F. Formats Mixtes v2', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'blitz', label: 'AEHS Blitz (5 min)', icon: <Timer className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#1877F2] dark:text-[#4599FF]">
            Chantier 4 & 12 · Formats d’Exercices Actifs & Blitz
          </div>
          <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB]">
            Atelier Pratique Déterministe & Simulation Multi-Formats
          </h3>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-[#F0F2F5] dark:bg-[#3A3B3C] p-1 rounded-xl">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mode === m.id
                ? 'bg-[#1877F2] text-white shadow-xs'
                : 'text-[#65676B] dark:text-[#B0B3B8] hover:text-[#050505] dark:hover:text-white'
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
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
            Passez une écriture équilibrée en unités entières (Total Débit = Total Crédit). Test de référence : achat de stock à crédit de 1 000 USD.
          </p>
          <input
            type="text"
            value={journalDesc}
            onChange={(e) => setJournalDesc(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] text-[#050505] dark:text-[#E4E6EB]"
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
                  className="col-span-2 px-2.5 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A] font-mono"
                />
                <input
                  type="text"
                  value={line.accountLabel}
                  onChange={(e) =>
                    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, accountLabel: e.target.value } : l)))
                  }
                  placeholder="Libellé"
                  className="col-span-4 px-2.5 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
                />
                <select
                  value={line.side}
                  onChange={(e) =>
                    setLines((prev) =>
                      prev.map((l, idx) => (idx === i ? { ...l, side: e.target.value as 'debit' | 'credit' } : l))
                    )
                  }
                  className="col-span-2 px-2 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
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
                  className="col-span-3 px-2.5 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A] font-mono tabular-nums"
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
            <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
              <span>Débit : <strong>{journalCheck.totalDebit.toLocaleString()}</strong></span>
              <span>Crédit : <strong>{journalCheck.totalCredit.toLocaleString()}</strong></span>
              <span className={journalCheck.valid ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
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
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Ligne
              </button>
              <button
                type="button"
                onClick={handleValidateJournal}
                className="px-4 py-2 text-xs font-bold rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white cursor-pointer"
              >
                Passer l’écriture dans le moteur
              </button>
            </div>
          </div>
          {journalResult && (
            <div className="p-3 rounded-xl bg-[#E7F3FF] dark:bg-[#263951] border border-[#1877F2]/40 text-xs text-[#050505] dark:text-[#E4E6EB]">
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
              <label className="block font-semibold mb-1">Stock rectifié (USD)</label>
              <input
                type="number"
                value={repStock}
                onChange={(e) => setRepStock(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] font-mono tabular-nums bg-white dark:bg-[#18191A]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Dettes Fournisseurs rectifiées (USD)</label>
              <input
                type="number"
                value={repDettes}
                onChange={(e) => setRepDettes(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] font-mono tabular-nums bg-white dark:bg-[#18191A]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Justification comptable écrite :</label>
            <textarea
              rows={2}
              value={repJustif}
              onChange={(e) => setRepJustif(e.target.value)}
              placeholder="Expliquez pourquoi le stock et le passif circulant doivent être ajustés..."
              className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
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
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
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
          <p className="text-[#65676B] dark:text-[#B0B3B8]">
            Négociez avec l’Acheteur Client et le DAF IA : préservez une marge nette &gt;= 20% tout en concluant le contrat B2B.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">Remise accordée ({negDiscount}%)</label>
              <input
                type="range"
                min={0}
                max={20}
                value={negDiscount}
                onChange={(e) => setNegDiscount(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Délai de paiement (jours)</label>
              <select
                value={negDays}
                onChange={(e) => setNegDays(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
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
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] font-mono bg-white dark:bg-[#18191A]"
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
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
          >
            Soumettre cette proposition (Tour #{negHistory.length + 1})
          </button>
          <div className="space-y-2">
            {negHistory.map((msg, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042]"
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
          <p className="text-[#65676B] dark:text-[#B0B3B8]">
            Sélectionnez uniquement les clauses abusives ou dangereuses dans ce contrat commercial fictif :
          </p>
          <div className="space-y-2">
            {contractClauses.map((c) => {
              const checked = selectedClauses.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${
                    checked
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2]'
                      : 'bg-[#F0F2F5] dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042]'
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
                    className="mt-0.5"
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
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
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
          <p className="text-[#65676B] dark:text-[#B0B3B8]">
            Cas Kinshasa PME : hausse fournisseur +12% et retard client de 30 jours. Choisissez votre séquence de décisions (calcul déterministe) :
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">Étape 1 — Réaction fournisseur</label>
              <select
                value={treeStep1}
                onChange={(e) => setTreeStep1(e.target.value as typeof treeStep1)}
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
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
                className="w-full px-3 py-2 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#18191A]"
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
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-bold cursor-pointer"
          >
            Calculer l’impact déterministe
          </button>
          {treeEval && (
            <div className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2">
              <div className="flex flex-wrap gap-4 font-mono tabular-nums">
                <span>Trésorerie : <strong>{treeEval.cashImpact >= 0 ? `+${treeEval.cashImpact}` : treeEval.cashImpact} USD</strong></span>
                <span>Marge : <strong>{treeEval.marginImpact >= 0 ? `+${treeEval.marginImpact}` : treeEval.marginImpact} USD</strong></span>
                <span>Risque conformité : <strong>{treeEval.complianceRisk}</strong></span>
              </div>
              <p className={treeEval.passed ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                {treeEval.verdict}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Format F: Formats Mixtes v2 (paramétrique, choix multiples, ordre) */}
      {mode === 'v2_mixte' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Série générée par le Moteur v2 (variables paramétrées, choix multiples à notation partielle, classement documentaire).
            </p>
            <button
              type="button"
              onClick={() => setBlitzRoundSeed((s) => s + 1)}
              className="px-3 py-1.5 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] text-xs font-semibold cursor-pointer hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C]"
            >
              Nouvelles variantes
            </button>
          </div>
          <div className="space-y-3">
            {v2SampleItems.map((it) => (
              <InteractiveItemV2Card
                key={`${it.id}_${blitzRoundSeed}`}
                item={it}
                learnerId="workbench_user"
                attemptSeed={blitzRoundSeed}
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
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#E7F3FF]/70 dark:bg-[#263951]/50 border border-[#1877F2]/30">
            <div>
              <div className="font-bold text-[#1877F2] dark:text-[#4599FF]">
                AEHS Blitz · Sprint Quotidien (5 minutes · 100% facultatif, zéro pénalité)
              </div>
              <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                Réactivation rapide de 5 réflexes économiques & conformité (positions équilibrées).
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-sm tabular-nums">
                {blitzMinutes}:{blitzSecs}
              </span>
              {!blitzActive && (
                <button
                  type="button"
                  onClick={() => {
                    setBlitzRoundSeed((s) => s + 1);
                    setBlitzActive(true);
                    setBlitzSubmitted(false);
                    setBlitzAnswers({});
                    setBlitzSecondsLeft(300);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1877F2] text-white font-bold cursor-pointer"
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
                  key={qIdx}
                  className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-2"
                >
                  <div className="font-bold">
                    {qIdx + 1}. {item.q}
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {item.options.map((opt, oIdx) => (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={blitzSubmitted}
                        onClick={() => setBlitzAnswers((p) => ({ ...p, [qIdx]: oIdx }))}
                        className={`px-3 py-2 rounded-lg text-left border cursor-pointer ${
                          blitzSubmitted && oIdx === item.correct
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-500 font-semibold'
                            : blitzAnswers[qIdx] === oIdx
                            ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2]'
                            : 'bg-white dark:bg-[#242526] border-[#CED0D4] dark:border-[#3E4042]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {blitzSubmitted && (
                    <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] pt-1">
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
                      (s, q, i) => s + (blitzAnswers[i] === q.correct ? 1 : 0),
                      0
                    );
                    if (finalScore >= 4) onRewardCoins?.(15, `Sprint Blitz réussi (${finalScore}/5)`);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  Terminer le Blitz
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-white dark:bg-[#242526] border border-[#1877F2] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    {blitzScore >= 4 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                    Résultat Blitz : {blitzScore} / {shuffledBlitzQuestions.length}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1877F2] font-semibold">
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
