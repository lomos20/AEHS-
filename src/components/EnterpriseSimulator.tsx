import React, { useState, useEffect } from 'react';
import { EnterpriseSimState, EnterpriseRankingRecord } from '../types/virtualLife';
import {
  ENTERPRISE_TEMPLATES,
  SectorDecisionOption,
  createEnterpriseFromTemplate,
  createCustomEnterprise,
} from '../data/enterpriseTemplates';
import { fetchEnterpriseRankings, syncEnterpriseRanking } from '../firebase';
import { AehsWorkLabPanels } from './AehsWorkLabPanels';
import { ScratchpadCalculator } from './ScratchpadCalculator';
import {
  NATIVE_TEXT_PRACTICE_SCENARIOS,
  checkReportNumberConsistency,
  evaluateNativeTextPracticeLocal,
} from '../utils/practiceContinuity';
import {
  Building2,
  TrendingUp,
  TrendingDown,
  Users,
  ShieldCheck,
  Landmark,
  Briefcase,
  CheckCircle2,
  Edit3,
  AlertTriangle,
  Plus,
  Layers,
  BookOpen,
  UserCheck,
  ArrowRightLeft,
  Lock,
  Sparkles,
  Award,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import {
  ENTERPRISE_TEMPLATE_REQUIREMENTS,
  CUSTOM_ENTERPRISE_CREATION_REQUIREMENT,
  checkCompetencyCompatibility,
} from '../utils/competencyGating';
import {
  PersistentLedgerState,
  CaseDecisionChoice,
  createKinshasaPmeCaseLedger,
  recordStockPurchaseOnCredit,
  computeTrialBalance,
  computeDeterministicStatements,
  getSeededShockForPeriod,
  closePeriodWithCaseDecision,
} from '../utils/accountingLedgerEngine';
import {
  buildDeterministicSimulatorDebrief,
  buildSimulatorDecisionExercise,
  pickSeededSimulatorEvent,
  REALISTIC_RANDOM_EVENTS,
  recordSimulatorDecisionInJournal,
  SIMULATOR_GUIDED_SCENARIOS,
} from '../utils/simulatorScenarios';
import { ItemV2 } from '../engine/assessmentEngineV2';
import { InteractiveItemV2Card } from './InteractiveItemV2Card';
import { PositionBag } from '../engine/seededRandom';

interface EnterpriseSimulatorProps {
  life?: VirtualLifeState;
  enterprise: EnterpriseSimState;
  activeEnterpriseId: string;
  enterprisePortfolio: Record<string, EnterpriseSimState>;
  learnerName: string;
  stageTitle: string;
  uid?: string;
  aehsCoins?: number;
  onSpendCoins?: (cost: number, reason: string) => boolean;
  onAdvanceEnterprise: (
    nextEnterprise: EnterpriseSimState,
    economieDelta: number,
    logSummary: string
  ) => void;
  onSwitchEnterprise: (
    enterpriseId: string,
    createdState?: EnterpriseSimState
  ) => void;
  onUpdateRole: (roleTitle: string) => void;
}

const TRANSVERSE_DECISIONS: SectorDecisionOption[] = [
  {
    id: 'recrutement_rh',
    title: 'Recrutement Qualifié & Plan de Formation',
    category: 'Ressources Humaines & CNSS',
    description:
      'Embauchez 2 spécialistes et structurez la paie CNSS pour augmenter votre capacité de livraison et vos contrats institutionnels.',
    costNowCdf: 1200000,
    revenueDeltaCdf: 1350000,
    fixedCostDeltaCdf: 680000,
    debtDeltaCdf: 0,
    employeesDelta: 2,
    taxDelta: 2,
    reputationDelta: 6,
    pedagogicalLesson:
      'Un recrutement rentable doit générer plus de marge additionnelle que son coût salarial complet (salaire brut + charges patronales CNSS).',
  },
  {
    id: 'ligne_credit',
    title: 'Lever un Financement Bancaire Productif',
    category: 'Gestion Financière & Levier',
    description:
      'Contractez un crédit d’investissement de 6 000 000 CDF pour renforcer la trésorerie et financer de nouveaux équipements.',
    costNowCdf: -6000000,
    revenueDeltaCdf: 650000,
    fixedCostDeltaCdf: 280000,
    debtDeltaCdf: 6000000,
    employeesDelta: 0,
    taxDelta: 0,
    reputationDelta: -1,
    pedagogicalLesson:
      'L’effet de levier n’est positif que si la rentabilité économique de l’investissement dépasse le taux d’intérêt de la dette bancaire.',
  },
  {
    id: 'desendettement',
    title: 'Rembourser une Tranche de Dette Bancaire',
    category: 'Gouvernance & Solvabilité',
    description:
      'Affectez 2 500 000 CDF de trésorerie au remboursement anticipé du principal afin de réduire vos charges financières mensuelles.',
    costNowCdf: 2500000,
    revenueDeltaCdf: 0,
    fixedCostDeltaCdf: -180000,
    debtDeltaCdf: -2500000,
    employeesDelta: 0,
    taxDelta: 2,
    reputationDelta: 5,
    pedagogicalLesson:
      'Réduire la dette améliore l’autonomie financière et abaisse le point mort en supprimant des intérêts fixes mensuels.',
  },
];

export const EnterpriseSimulator: React.FC<EnterpriseSimulatorProps> = ({
  life,
  enterprise,
  activeEnterpriseId,
  enterprisePortfolio,
  learnerName,
  stageTitle,
  uid = 'local_guest',
  aehsCoins = 120,
  onSpendCoins,
  onAdvanceEnterprise,
  onSwitchEnterprise,
  onUpdateRole,
}) => {
  const [editingMeta, setEditingMeta] = useState(false);
  const [draftName, setDraftName] = useState(enterprise.companyName);
  const [draftSector, setDraftSector] = useState(enterprise.sector);
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastDecisionLesson, setLastDecisionLesson] = useState<{
    title: string;
    lesson: string;
  } | null>(null);

  const fallbackLife: VirtualLifeState = life || ({
    currentStageId: 'stage_u1',
    unlockedStageIds: ['stage_u1'],
    skills: { langage: 50, logique: 50, economie: 50, social: 50 },
    completedPracticeIds: ['p1'],
    completedWorkshopIds: ['w1'],
  } as unknown as VirtualLifeState);

  // Create custom company form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanySector, setNewCompanySector] = useState('');
  const [newTemplateId, setNewTemplateId] = useState(ENTERPRISE_TEMPLATES[0].id);

  // Inter-enterprise rankings & peer investment
  const [rankings, setRankings] = useState<EnterpriseRankingRecord[]>([]);
  const [investMessage, setInvestMessage] = useState<string | null>(null);

  // Tactical cash-conversion & pricing levers
  const [dsoDays, setDsoDays] = useState<15 | 30 | 60>(30);
  const [dpoDays, setDpoDays] = useState<15 | 30 | 60>(30);
  const [pricingStrategy, setPricingStrategy] = useState<'competitif' | 'equilibre' | 'premium'>('equilibre');

  // Double-entry SYSCOHADA deterministic ledger & Kinshasa PME real case (persisted per company ID)
  const ledgerStorageKey = `aehs_ledger_v1_${activeEnterpriseId}`;
  const [ledgerState, setLedgerState] = useState<PersistentLedgerState>(() => {
    try {
      const raw = window.localStorage.getItem(ledgerStorageKey);
      if (raw) return JSON.parse(raw) as PersistentLedgerState;
    } catch {
      // fallback
    }
    return createKinshasaPmeCaseLedger();
  });
  const [caseDecisionChoice, setCaseDecisionChoice] = useState<CaseDecisionChoice>(
    'negocier_fournisseur_recouvrement'
  );
  const [ledgerNotice, setLedgerNotice] = useState<string | null>(null);
  const [simSeed, setSimSeed] = useState<number>(() => ledgerState.seed || 202601);
  const [activeGuidedScenarioId, setActiveGuidedScenarioId] = useState<string>(
    SIMULATOR_GUIDED_SCENARIOS[0].id
  );
  const [pendingExerciseDecision, setPendingExerciseDecision] = useState<{
    decision: SectorDecisionOption;
    exercise: ItemV2;
  } | null>(null);
  const [microExerciseCleared, setMicroExerciseCleared] = useState(false);
  const [debriefLoading, setDebriefLoading] = useState(false);
  const [simDebrief, setSimDebrief] = useState<ReturnType<
    typeof buildDeterministicSimulatorDebrief
  > & { offlineStaticFallback?: boolean } | null>(null);
  const microBag = new PositionBag();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ledgerStorageKey);
      if (raw) {
        setLedgerState(JSON.parse(raw) as PersistentLedgerState);
      } else {
        setLedgerState(createKinshasaPmeCaseLedger());
      }
    } catch {
      setLedgerState(createKinshasaPmeCaseLedger());
    }
  }, [ledgerStorageKey]);

  const persistLedger = (next: PersistentLedgerState) => {
    setLedgerState(next);
    try {
      window.localStorage.setItem(ledgerStorageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  useEffect(() => {
    fetchEnterpriseRankings().then(setRankings).catch(() => {});
  }, [enterprise.month, enterprise.companyName]);

  const activeTemplate =
    ENTERPRISE_TEMPLATES.find((t) => t.id === (enterprise.templateId || activeEnterpriseId)) ||
    ENTERPRISE_TEMPLATES[0];

  const currentRole =
    enterprise.employeeRole || activeTemplate.possibleEmployeeRoles[0];

  const operatingMargin = enterprise.monthlyRevenueCdf - enterprise.monthlyCostCdf;
  const estTvaNet = Math.round(enterprise.monthlyRevenueCdf * 0.16 * 0.35);
  const estIbp =
    operatingMargin > 0
      ? Math.round(operatingMargin * 0.3)
      : Math.round(enterprise.monthlyRevenueCdf * 0.01);
  const estNetResult = operatingMargin - estIbp;

  // Financial Ratios
  const operatingMarginPct = Math.round(
    (operatingMargin / Math.max(1, enterprise.monthlyRevenueCdf)) * 100
  );
  const debtToEquityPct = Math.round(
    (enterprise.debtCdf / Math.max(1, enterprise.equityCdf)) * 100
  );
  const costRatioPct = Math.round(
    (enterprise.monthlyCostCdf / Math.max(1, enterprise.monthlyRevenueCdf)) * 100
  );

  // Live Balanced SYSCOHADA Financial Statements (FRNG - BFR === Trésorerie Nette)
  const tresorerieActif = Math.max(0, enterprise.cashCdf);
  const concoursBancaires = enterprise.cashCdf < 0 ? Math.abs(enterprise.cashCdf) : 0;
  const creancesClients = Math.round(enterprise.monthlyRevenueCdf * (dsoDays / 30) * 0.55);
  const stocksExistant = Math.round(enterprise.monthlyCostCdf * 0.35);
  const dettesFournisseurs = Math.round(enterprise.monthlyCostCdf * (dpoDays / 30) * 0.45);
  const ressourcesStables = enterprise.equityCdf + enterprise.debtCdf;
  const basePassifHorsFisc = ressourcesStables + dettesFournisseurs + concoursBancaires;
  const baseActifCirculantEtCash = tresorerieActif + creancesClients + stocksExistant;
  const rawImmo = basePassifHorsFisc - baseActifCirculantEtCash;
  const actifImmobilise =
    rawImmo >= 1000000
      ? rawImmo
      : Math.max(1000000, Math.round(Math.max(0, enterprise.equityCdf) * 0.45));
  const totalActif = actifImmobilise + stocksExistant + creancesClients + tresorerieActif;
  const dettesFiscalesSociales = Math.max(0, totalActif - basePassifHorsFisc);
  const totalPassif =
    enterprise.equityCdf +
    enterprise.debtCdf +
    dettesFournisseurs +
    dettesFiscalesSociales +
    concoursBancaires;
  const frngCdf = ressourcesStables - actifImmobilise;
  const bfrCdf = stocksExistant + creancesClients - (dettesFournisseurs + dettesFiscalesSociales);
  const tresorerieNetteCdf = frngCdf - bfrCdf;

  const combinedDecisions: SectorDecisionOption[] = [
    ...activeTemplate.sectorDecisions,
    ...TRANSVERSE_DECISIONS,
  ];

  const customPortfolioEntries = Object.entries(enterprisePortfolio).filter(
    ([id]) => !ENTERPRISE_TEMPLATES.some((t) => t.id === id)
  );

  const portfolioList = Object.entries(enterprisePortfolio);

  const handleSelectTemplate = (templateId: string) => {
    setActionError(null);
    setLastDecisionLesson(null);

    const tplReq = ENTERPRISE_TEMPLATE_REQUIREMENTS[templateId];
    if (tplReq) {
      const compat = checkCompetencyCompatibility(tplReq, fallbackLife);
      if (!compat.compatible) {
        setActionError(
          `Secteur « ${tplReq.title} » protégé : ce secteur exige des compétences spécifiques (${compat.missingRequirements.join(' · ')}). En toute humilité, consolidez votre parcours dans ces cours pour débloquer l’accès à cette simulation.`
        );
        return;
      }
    }

    const existing = enterprisePortfolio[templateId];
    if (existing) {
      onSwitchEnterprise(templateId);
    } else {
      const created = createEnterpriseFromTemplate(templateId, learnerName);
      onSwitchEnterprise(templateId, created);
    }
  };

  const handleCreateCustomCompany = (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    const cleanName = newCompanyName.trim();
    if (!cleanName) return;

    const customReq = CUSTOM_ENTERPRISE_CREATION_REQUIREMENT;
    const customCompat = checkCompetencyCompatibility(customReq, fallbackLife);
    if (!customCompat.compatible) {
      setActionError(
        `Création d’entreprise protégée : pour fonder une société test viable, l'Académie exige la consolidation des compétences clés (${customCompat.missingRequirements.join(' · ')}). L’Académie vous invite à avancer avec humilité.`
      );
      return;
    }

    if (onSpendCoins) {
      onSpendCoins(0, `Création de société simulée : ${cleanName}`);
    }
    const tpl =
      ENTERPRISE_TEMPLATES.find((t) => t.id === newTemplateId) || ENTERPRISE_TEMPLATES[0];
    const customId = `custom_${Date.now()}`;
    const created = createCustomEnterprise(
      cleanName,
      newCompanySector.trim() || tpl.sector,
      tpl.id,
      tpl.possibleEmployeeRoles[0]
    );
    onSwitchEnterprise(customId, created);
    if (uid !== 'local_guest') {
      syncEnterpriseRanking(`${uid}_${customId}`, uid, learnerName, created).catch(() => {});
    }
    setNewCompanyName('');
    setNewCompanySector('');
    setShowCreateForm(false);
    setLastDecisionLesson(null);
  };

  const handleSaveCompanyIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftName.trim().slice(0, 80) || enterprise.companyName;
    const cleanSector = draftSector.trim().slice(0, 60) || enterprise.sector;
    onAdvanceEnterprise(
      {
        ...enterprise,
        companyName: cleanName,
        sector: cleanSector,
        lastEventSummary: `Identité mise à jour : ${cleanName} (${cleanSector}).`,
      },
      0,
      `Mise à jour des statuts de l’entreprise "${cleanName}".`
    );
    setEditingMeta(false);
  };

  const handleExecuteDecision = (dec: SectorDecisionOption) => {
    setActionError(null);
    if (dec.id === 'desendettement' && enterprise.debtCdf <= 0) {
      setActionError('Cette entreprise n’a plus aucune dette bancaire à rembourser.');
      return;
    }
    if (dec.costNowCdf > 0 && enterprise.cashCdf - dec.costNowCdf < -5000000) {
      setActionError(
        'Trésorerie insuffisante pour engager cette dépense sans risque de cessation de paiement. Redressez votre cash ou levez un financement.'
      );
      return;
    }

    const pricingMult =
      pricingStrategy === 'premium' ? 1.07 : pricingStrategy === 'competitif' ? 0.95 : 1;
    const dsoCashEffect =
      dsoDays === 15
        ? Math.round(enterprise.monthlyRevenueCdf * 0.08)
        : dsoDays === 60
        ? -Math.round(enterprise.monthlyRevenueCdf * 0.12)
        : 0;
    const dpoCashEffect =
      dpoDays === 60
        ? Math.round(enterprise.monthlyCostCdf * 0.1)
        : dpoDays === 15
        ? -Math.round(enterprise.monthlyCostCdf * 0.08)
        : 0;
    const leverRepDelta =
      (pricingStrategy === 'competitif' ? 2 : pricingStrategy === 'premium' ? -1 : 0) +
      (dpoDays === 15 ? 1 : dpoDays === 60 ? -1 : 0);

    const nextRev = Math.max(
      500000,
      Math.round((enterprise.monthlyRevenueCdf + dec.revenueDeltaCdf) * pricingMult)
    );
    const nextCost = Math.max(400000, Math.round(enterprise.monthlyCostCdf + dec.fixedCostDeltaCdf));
    const ebit = nextRev - nextCost;
    const ibpMonth = ebit > 0 ? Math.round(ebit * 0.3) : Math.round(nextRev * 0.01);
    const netProfit = ebit - ibpMonth;

    const nextTax = Math.max(0, Math.min(100, Math.round(enterprise.taxComplianceScore + dec.taxDelta - 1)));
    const eventsPool = activeTemplate.sectorEvents;
    const macro = eventsPool[enterprise.month % eventsPool.length];
    let macroCashDelta = macro.cashDelta;
    let macroNote = macro.label;

    if (macro.taxPenaltyThreshold > 0) {
      if (nextTax < macro.taxPenaltyThreshold) {
        macroCashDelta = -1200000;
        macroNote = `Redressement / pénalité (-1 200 000 CDF) suite à un score de conformité < ${macro.taxPenaltyThreshold}%.`;
      } else {
        macroCashDelta = 0;
        macroNote = `Contrôle réglementaire passé avec zéro pénalité grâce à votre conformité (${nextTax}%).`;
      }
    }

    const debtReduction =
      dec.debtDeltaCdf < 0 ? Math.min(enterprise.debtCdf, Math.abs(dec.debtDeltaCdf)) * -1 : dec.debtDeltaCdf;
    const nextDebt = Math.max(0, Math.round(enterprise.debtCdf + debtReduction));
    const effectiveCostNow =
      dec.id === 'desendettement' ? Math.min(enterprise.debtCdf, dec.costNowCdf) : dec.costNowCdf;

    const nextCash = Math.round(
      enterprise.cashCdf - effectiveCostNow + netProfit + macroCashDelta + dsoCashEffect + dpoCashEffect
    );
    const nextEquity = Math.round(enterprise.equityCdf + netProfit + (macroCashDelta < 0 ? macroCashDelta : 0));
    const nextEmployees = Math.max(1, Math.min(5000, Math.round(enterprise.employeesCount + dec.employeesDelta)));
    const nextRep = Math.max(0, Math.min(100, Math.round(enterprise.reputationScore + dec.reputationDelta + leverRepDelta)));
    const nextMonth = Math.min(600, enterprise.month + 1);
    const isBankrupt = nextEquity <= 0 || nextCash < -4000000;

    const summary = isBankrupt
      ? `FAILLITE DÉCLARÉE : Capitaux propres épuisés ou cessation de paiement (${nextCash.toLocaleString()} CDF). Déclenchez un plan de redressement.`
      : `[${currentRole}] Mois ${enterprise.month} clos (${dec.title}) : résultat net ${netProfit.toLocaleString()} CDF. ${macroNote}`;

    const nextState: EnterpriseSimState = {
      ...enterprise,
      templateId: activeTemplate.id,
      employeeRole: currentRole,
      month: nextMonth,
      cashCdf: nextCash,
      equityCdf: nextEquity,
      debtCdf: nextDebt,
      monthlyRevenueCdf: nextRev,
      monthlyCostCdf: nextCost,
      employeesCount: nextEmployees,
      taxComplianceScore: nextTax,
      reputationScore: nextRep,
      isBankrupt,
      lastEventSummary: summary.slice(0, 300),
    };

    setLastDecisionLesson({
      title: dec.title,
      lesson: `${dec.pedagogicalLesson} · Aléa tiré (graine #${simSeed}) : ${seededRandomEv.title}`,
    });

    // Automatic balanced SYSCOHADA journal entry for this decision
    const journalSync = recordSimulatorDecisionInJournal(
      ledgerState,
      dec.id,
      dec.title,
      dec.revenueDeltaCdf,
      dec.costNowCdf
    );
    if (journalSync.recorded) {
      persistLedger(journalSync.state);
    }

    const econBonus = netProfit > 0 ? 2 : 1;
    onAdvanceEnterprise(nextState, econBonus, summary);
    if (uid !== 'local_guest') {
      syncEnterpriseRanking(`${uid}_${activeEnterpriseId}`, uid, learnerName, nextState)
        .then(() => fetchEnterpriseRankings().then(setRankings))
        .catch(() => {});
    }
  };

  const seededRandomEv = pickSeededSimulatorEvent(simSeed, enterprise.month);

  const handleRequestDecisionWithExercise = (dec: SectorDecisionOption) => {
    setActionError(null);
    const ex = buildSimulatorDecisionExercise(
      dec.category,
      enterprise.companyName,
      Math.max(500000, dec.revenueDeltaCdf || dec.costNowCdf || enterprise.monthlyRevenueCdf),
      `${simSeed}_m${enterprise.month}_${dec.id}`
    );
    setMicroExerciseCleared(false);
    setPendingExerciseDecision({ decision: dec, exercise: ex });
  };

  const handleLaunchGuidedScenario = (scenarioId: string) => {
    const sc = SIMULATOR_GUIDED_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setActiveGuidedScenarioId(sc.id);
    setSimSeed(sc.defaultSeed);
    setSimDebrief(null);
    setPendingExerciseDecision(null);
    const freshLedger = createKinshasaPmeCaseLedger(sc.defaultSeed);
    persistLedger({
      ...freshLedger,
      companyLabel: sc.title,
    });
    const baseState = createEnterpriseFromTemplate(sc.templateId, learnerName);
    onSwitchEnterprise(sc.templateId, {
      ...baseState,
      companyName: sc.title,
      cashCdf: sc.initialCashCdf,
      taxComplianceScore: sc.initialCompliance,
      reputationScore: sc.initialReputation,
      lastEventSummary: `Scénario guidé démarré (${sc.city} · ${sc.legalForm} · Graine #${sc.defaultSeed}).`,
    });
  };

  const handleGenerateDebrief = async () => {
    setDebriefLoading(true);
    try {
      const res = await fetch('/api/simulator/debrief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: enterprise.companyName,
          month: enterprise.month,
          cashCdf: enterprise.cashCdf,
          operatingMarginCdf: operatingMargin,
          taxComplianceScore: enterprise.taxComplianceScore,
          reputationScore: enterprise.reputationScore,
          seed: simSeed,
          levelId: fallbackLife.currentStageId || 'stage_u1',
          learnerAge: fallbackLife.age || 19,
        }),
      });
      const data = await res.json();
      if (data.success && data.debrief) {
        setSimDebrief({
          ...data.debrief,
          offlineStaticFallback: Boolean(data.offlineStaticFallback),
        });
      }
    } catch {
      setSimDebrief({
        ...buildDeterministicSimulatorDebrief({
          companyName: enterprise.companyName,
          month: enterprise.month,
          cashCdf: enterprise.cashCdf,
          operatingMarginCdf: operatingMargin,
          taxComplianceScore: enterprise.taxComplianceScore,
          reputationScore: enterprise.reputationScore,
          seed: simSeed,
        }),
        offlineStaticFallback: true,
      });
    } finally {
      setDebriefLoading(false);
    }
  };

  const handleBankruptcyRecovery = () => {
    const recovered: EnterpriseSimState = {
      ...enterprise,
      cashCdf: 5000000,
      equityCdf: 6000000,
      debtCdf: Math.round(enterprise.debtCdf * 0.5),
      isBankrupt: false,
      reputationScore: Math.max(30, enterprise.reputationScore - 15),
      lastEventSummary: 'Concordat de redressement judiciaire OHADA validé : recapitalisation et reprise d’activité.',
    };
    onAdvanceEnterprise(recovered, 0, 'Plan de redressement OHADA exécuté.');
  };

  const handleSimulatePeerInvestment = (target: EnterpriseRankingRecord) => {
    if (enterprise.cashCdf < 2000000) {
      setInvestMessage('Trésorerie insuffisante (< 2 000 000 CDF) pour investir dans une entreprise tierce.');
      return;
    }
    const roiPct = target.isBankrupt ? -35 : target.performanceScore >= 300 ? 18 : 9;
    const gainCdf = Math.round(2000000 * (roiPct / 100));
    setInvestMessage(
      `Simulation d’apport de 2 000 000 CDF dans "${target.companyName}" (${target.ownerName}) : rendement calculé ${roiPct >= 0 ? `+${roiPct}%` : `${roiPct}%`} (${gainCdf.toLocaleString()} CDF net selon son bilan et sa solvabilité).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Mention obligatoire Ch. 18.1 — Simulation strictement fictive */}
      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 font-medium">
        <strong>Environnement pédagogique strictement fictif (Ch. 18.1) :</strong> les entreprises, montants CDF/USD, bilans SYSCOHADA, simulations Mobile Money et scénarios macroéconomiques ci-dessous ne constituent ni des comptes réels, ni des transactions réelles, ni des conseils professionnels personnalisés.
      </div>
      {/* Multi-Company & Multi-Sector Switcher */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Layers className="w-4 h-4" />
              <span>Simulateur Multi-Entreprises & Multi-Secteurs ({portfolioList.length} testée{portfolioList.length > 1 ? 's' : ''})</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Testez plusieurs entreprises et métiers selon votre futur emploi
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              Après vos études, vous pouvez intégrer une banque, un cabinet d’audit, une industrie, un opérateur télécom, une société minière ou une ONG. Basculez librement entre ces 7 secteurs ou créez une société test personnalisée : chaque portefeuille sauvegarde ses propres chiffres.
            </p>
          </div>

          {(() => {
            const customCompat = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, fallbackLife);
            return (
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className={`px-4 py-2.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  !customCompat.compatible
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B]'
                }`}
              >
                {!customCompat.compatible ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {showCreateForm
                    ? 'Fermer le formulaire'
                    : !customCompat.compatible
                    ? `Créer une société (${customCompat.pct}% requis)`
                    : 'Créer une société test'}
                </span>
              </button>
            );
          })()}
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateCustomCompany}
            className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3"
          >
            {(() => {
              const customCompat = checkCompetencyCompatibility(CUSTOM_ENTERPRISE_CREATION_REQUIREMENT, fallbackLife);
              if (!customCompat.compatible) {
                return (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-lg text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Création d’entreprise protégée ({customCompat.pct}%) : </strong>
                      En toute humilité, créer une entreprise exige des bases managériales : {customCompat.missingRequirements.join(' · ')}. Vous pouvez préparer le projet mais la validation nécessite ces compétences.
                    </div>
                  </div>
                );
              }
              return (
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Votre profil est compatible pour fonder et tester votre propre société.</span>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Nom de l’entreprise à tester
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  placeholder="Ex: Société Minière Kivu SA"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  required
                />
              </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Modèle sectoriel de base
              </label>
              <select
                value={newTemplateId}
                onChange={(e) => setNewTemplateId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {ENTERPRISE_TEMPLATES.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Sous-secteur / Activité (optionnel)
              </label>
              <input
                type="text"
                maxLength={60}
                value={newCompanySector}
                onChange={(e) => setNewCompanySector(e.target.value)}
                placeholder="Ex: Logistique Fluviale"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              />
            </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Lancer cette société test
            </button>
          </form>
        )}

        {/* Action Error Banner */}
        {actionError && (
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 rounded-xl text-xs text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold">Accès protégé par déblocage de compétences</div>
              <p className="leading-relaxed">{actionError}</p>
            </div>
          </div>
        )}

        {/* 5 Guided Scenarios & Seeded Replayability Panel */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>5 Scénarios Guidés RDC / OHADA & Partie Rejouable par Graine</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-[#475569] dark:text-[#94A3B8]">
                <span>Graine :</span>
                <input
                  type="number"
                  value={simSeed}
                  onChange={(e) => setSimSeed(Math.max(1, Number(e.target.value) || 202601))}
                  className="w-24 px-2 py-1 rounded border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235] font-mono text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <button
                type="button"
                onClick={handleGenerateDebrief}
                disabled={debriefLoading}
                className="px-3 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] disabled:opacity-50 text-white dark:text-[#0B111B] text-xs font-semibold cursor-pointer"
              >
                {debriefLoading ? 'Débriefing...' : 'Débriefing IA fin de partie'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {SIMULATOR_GUIDED_SCENARIOS.map((sc) => {
              const selected = activeGuidedScenarioId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleLaunchGuidedScenario(sc.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F4C81] dark:text-[#38BDF8]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/60 dark:hover:border-[#38BDF8]/60'
                  }`}
                >
                  <div className="text-[11px] font-bold leading-snug">{sc.title}</div>
                  <div className="text-[10px] text-[#475569] dark:text-[#94A3B8] mt-1">
                    {sc.legalForm} · {sc.city}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-amber-900 dark:text-amber-200">
                Aléa économique tiré (Mois {enterprise.month} · Graine #{simSeed} · {REALISTIC_RANDOM_EVENTS.length} aléas) :
              </span>{' '}
              <span className="text-amber-950 dark:text-amber-100">{seededRandomEv.title}</span> — {seededRandomEv.description}
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/80 dark:bg-[#111927] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200">
              Cours lié : {seededRandomEv.linkedCourse}
            </span>
          </div>

          {simDebrief && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#111927] border border-[#BFD9F2] dark:border-[#264366] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-sm text-[#0F4C81] dark:text-[#38BDF8]">
                  {simDebrief.verdictTitle}
                </div>
                {simDebrief.offlineStaticFallback && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]">
                    Analyse déterministe hors-ligne
                  </span>
                )}
              </div>
              <p className="text-[#0F172A] dark:text-[#F1F5F9]">{simDebrief.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <div className="font-bold text-emerald-800 dark:text-emerald-300 mb-1">Points forts</div>
                  <ul className="list-disc list-inside space-y-0.5 text-emerald-950 dark:text-emerald-100">
                    {simDebrief.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="font-bold text-amber-800 dark:text-amber-300 mb-1">Risques détectés</div>
                  <ul className="list-disc list-inside space-y-0.5 text-amber-950 dark:text-amber-100">
                    {simDebrief.risks.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
                <div className="p-2.5 rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366]">
                  <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8] mb-1">Prochaines décisions</div>
                  <ul className="list-disc list-inside space-y-0.5 text-[#0F172A] dark:text-[#F1F5F9]">
                    {simDebrief.nextActions.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7 Sector Cards with Competency Status */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          {ENTERPRISE_TEMPLATES.map((tpl) => {
            const isActive = activeEnterpriseId === tpl.id;
            const saved = enterprisePortfolio[tpl.id];
            const tplReq = ENTERPRISE_TEMPLATE_REQUIREMENTS[tpl.id];
            const tplCompat = tplReq
              ? checkCompetencyCompatibility(tplReq, fallbackLife)
              : { compatible: true, pct: 100 };
            const isTplCompatible = tplCompat.compatible;

            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-1.5 ${
                  isActive
                    ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B] shadow-sm'
                    : saved
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#BFD9F2] dark:border-[#264366] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81] dark:hover:border-[#38BDF8]'
                    : !isTplCompatible
                    ? 'bg-[#EFF3F8]/70 dark:bg-[#0B111B]/40 border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] opacity-75'
                    : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81]/50 dark:hover:border-[#38BDF8]/50'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-semibold opacity-80 truncate">
                  <span className="truncate">{tpl.sectorTag}</span>
                  {!isTplCompatible && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                </div>
                <div className="text-xs font-bold leading-snug">{tpl.shortLabel}</div>
                <div
                  className={`text-[10px] font-mono tabular-nums ${
                    isActive
                      ? 'text-white/90'
                      : !isTplCompatible
                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {saved
                    ? `Mois ${saved.month} · Actif`
                    : !isTplCompatible
                    ? `${tplCompat.pct}% requis`
                    : 'Compatible ✓'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom created companies strip if any */}
        {customPortfolioEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              Vos sociétés personnalisées :
            </span>
            {customPortfolioEntries.map(([id, ent]) => {
              const isActive = activeEnterpriseId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActionError(null);
                    setLastDecisionLesson(null);
                    onSwitchEnterprise(id);
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#D9E1EC] dark:hover:bg-[#243146]'
                  }`}
                >
                  {ent.companyName} (Mois {ent.month})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Enterprise Header & Role Selector */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              <span>
                Entreprise active · Collaborateur / Décideur : {learnerName} · Palier : {stageTitle}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {enterprise.companyName}
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Secteur : {enterprise.sector} · Exercice Mois {enterprise.month} · Poste simulé :{' '}
              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{currentRole}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setDraftName(enterprise.companyName);
              setDraftSector(enterprise.sector);
              setEditingMeta((v) => !v);
            }}
            className="px-3.5 py-2 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editingMeta ? 'Annuler' : 'Modifier la société'}</span>
          </button>
        </div>

        {/* Employee Role Selector */}
        <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl space-y-2.5">
          <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Poste d’employé ou de cadre que vous testez dans cette entreprise :</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeTemplate.possibleEmployeeRoles.map((role) => {
              const selected = currentRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => onUpdateRole(role)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F4C81] dark:hover:border-[#38BDF8]'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sector Business Model & Key Risks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              Fonctionnement réel du secteur
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeTemplate.sectorSummary}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed pt-1">
              <strong>Modèle économique :</strong> {activeTemplate.businessModel}
            </p>
          </div>
          <div className="p-4 bg-amber-50/50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 rounded-xl space-y-1.5">
            <div className="text-xs font-bold text-amber-900 dark:text-amber-200">
              3 risques critiques à surveiller dans ce métier
            </div>
            <ul className="space-y-1 text-xs text-amber-950 dark:text-amber-100">
              {activeTemplate.keyRisks.map((risk, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                    {idx + 1}.
                  </span>
                  <span>{risk}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {editingMeta && (
          <form
            onSubmit={handleSaveCompanyIdentity}
            className="p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Raison sociale
              </label>
              <input
                type="text"
                maxLength={80}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Secteur stratégique
              </label>
              <input
                type="text"
                maxLength={60}
                value={draftSector}
                onChange={(e) => setDraftSector(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                required
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Enregistrer les statuts
            </button>
          </form>
        )}

        {/* Financial KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
          <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Trésorerie disponible</div>
            <div
              className={`text-base sm:text-lg font-mono font-bold tabular-nums mt-0.5 ${
                enterprise.cashCdf >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
              }`}
            >
              {enterprise.cashCdf.toLocaleString()} CDF
            </div>
          </div>

          <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Capitaux Propres / Dette</div>
            <div className="text-base sm:text-lg font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-0.5">
              {enterprise.equityCdf.toLocaleString()} CDF
            </div>
            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
              Dette : {enterprise.debtCdf.toLocaleString()} CDF
            </div>
          </div>

          <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Résultat Net Mensuel estimé</div>
            <div
              className={`text-base sm:text-lg font-mono font-bold tabular-nums mt-0.5 flex items-center gap-1.5 ${
                estNetResult >= 0 ? 'text-[#0F4C81] dark:text-[#38BDF8]' : 'text-red-700 dark:text-red-400'
              }`}
            >
              {estNetResult >= 0 ? (
                <TrendingUp className="w-4 h-4 shrink-0" />
              ) : (
                <TrendingDown className="w-4 h-4 shrink-0" />
              )}
              <span>{estNetResult.toLocaleString()} CDF</span>
            </div>
            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
              CA {enterprise.monthlyRevenueCdf.toLocaleString()} · Coûts {enterprise.monthlyCostCdf.toLocaleString()}
            </div>
          </div>

          <div className="p-4 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl space-y-1">
            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Gouvernance & Capital Humain</div>
            <div className="flex items-center justify-between text-xs font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8]" /> {enterprise.employeesCount} empl.
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> DGI {enterprise.taxComplianceScore}%
              </span>
            </div>
            <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums">
              Réputation marché : {enterprise.reputationScore}% · TVA/IBP ≈ {(estTvaNet + estIbp).toLocaleString()} CDF
            </div>
          </div>
        </div>

        {/* 3 Diagnostic Financial Ratios */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Marge Opérationnelle (EBIT / CA)</div>
              <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                {operatingMarginPct >= 20
                  ? 'Rentabilité solide'
                  : operatingMarginPct > 0
                  ? 'Marge positive à consolider'
                  : 'Zone déficitaire'}
              </div>
            </div>
            <span
              className={`text-base font-mono font-bold tabular-nums ${
                operatingMarginPct >= 15
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : operatingMarginPct > 0
                  ? 'text-[#0F4C81] dark:text-[#38BDF8]'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {operatingMarginPct}%
            </span>
          </div>

          <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Ratio Endettement (Dette / Capitaux)</div>
              <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                {debtToEquityPct <= 50
                  ? 'Endettement maîtrisé'
                  : debtToEquityPct <= 100
                  ? 'Levier modéré'
                  : 'Endettement élevé'}
              </div>
            </div>
            <span className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {debtToEquityPct}%
            </span>
          </div>

          <div className="p-3.5 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">Poids des Charges (Coûts / CA)</div>
              <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9]">
                {costRatioPct <= 75 ? 'Structure efficiente' : 'Charges élevées'}
              </div>
            </div>
            <span className="text-base font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {costRatioPct}%
            </span>
          </div>
        </div>

        {/* Tactical Working Capital & Pricing Levers */}
        <div className="p-4 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Leviers Tactiques de Direction (Cycle de Trésorerie & Tarification)
            </div>
            <span className="text-[11px] font-mono text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
              DSO {dsoDays}j · DPO {dpoDays}j · Prix {pricingStrategy}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Délai d’encaissement clients (DSO)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([15, 30, 60] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDsoDays(d)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      dsoDays === d
                        ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {d}j
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Délai règlement fournisseurs (DPO)
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([15, 30, 60] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDpoDays(d)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      dpoDays === d
                        ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {d}j
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                Positionnement tarifaire & marge
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'competitif', label: '-5% Prix' },
                    { id: 'equilibre', label: 'Standard' },
                    { id: 'premium', label: '+7% Marge' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPricingStrategy(p.id)}
                    className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      pricingStrategy === p.id
                        ? 'bg-[#0F4C81] border-[#0F4C81] dark:bg-[#38BDF8] dark:border-[#38BDF8] text-white dark:text-[#0B111B]'
                        : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Balanced SYSCOHADA Financial Statements */}
        <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8]/60 dark:bg-[#182235]/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                États Financiers SYSCOHADA en Direct (Mois {enterprise.month})
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Équilibre comptable vérifié : Total Actif = Total Passif & Capitaux Propres · FRNG − BFR = Trésorerie Nette.
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              Équilibre {totalActif === totalPassif ? '✓ 100% Exact' : 'À ajuster'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
            {/* Compte de Résultat */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8] pb-1 border-b border-[#D9E1EC] dark:border-[#243146]">
                Compte de Résultat (Mensuel)
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">70 · Chiffre d’Affaires</span>
                <span className="font-semibold">{enterprise.monthlyRevenueCdf.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">60/66 · Charges Exploitat.</span>
                <span>-{enterprise.monthlyCostCdf.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">135 · EBE / EBIT</span>
                <span className="font-semibold">{operatingMargin.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">89 · Impôt IBP estimé</span>
                <span>-{estIbp.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums pt-1 border-t border-[#D9E1EC] dark:border-[#243146] font-bold">
                <span>131 · Résultat Net</span>
                <span className={estNetResult >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}>
                  {estNetResult.toLocaleString()} CDF
                </span>
              </div>
            </div>

            {/* Bilan Actif */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-1 border-b border-[#D9E1EC] dark:border-[#243146]">
                Bilan — ACTIF (Emplois)
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">2 · Actif Immobilisé Net</span>
                <span>{actifImmobilise.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">3 · Stocks & En-cours</span>
                <span>{stocksExistant.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">411 · Clients ({dsoDays}j)</span>
                <span>{creancesClients.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">521 · Trésorerie Actif</span>
                <span>{tresorerieActif.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums pt-1 border-t border-[#D9E1EC] dark:border-[#243146] font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                <span>TOTAL ACTIF</span>
                <span>{totalActif.toLocaleString()} CDF</span>
              </div>
            </div>

            {/* Bilan Passif & FRNG/BFR */}
            <div className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5">
              <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-1 border-b border-[#D9E1EC] dark:border-[#243146]">
                Bilan — PASSIF (Ressources)
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">10/13 · Capitaux Propres</span>
                <span>{enterprise.equityCdf.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">16 · Dettes Financières</span>
                <span>{enterprise.debtCdf.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">401 · Fournisseurs ({dpoDays}j)</span>
                <span>{dettesFournisseurs.toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-[#475569] dark:text-[#94A3B8]">44/56 · Fisc & Concours</span>
                <span>{(dettesFiscalesSociales + concoursBancaires).toLocaleString()}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums pt-1 border-t border-[#D9E1EC] dark:border-[#243146] font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                <span>TOTAL PASSIF</span>
                <span>{totalPassif.toLocaleString()} CDF</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
            <div className="p-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] flex justify-between">
              <span className="text-[#475569] dark:text-[#94A3B8]">FRNG (Ress. stables - Immo)</span>
              <span className="font-bold">{frngCdf.toLocaleString()} CDF</span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] flex justify-between">
              <span className="text-[#475569] dark:text-[#94A3B8]">BFR ({bfrCdf <= 0 ? 'BFR Négatif ✓' : 'À financer'})</span>
              <span className={`font-bold ${bfrCdf <= 0 ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>
                {bfrCdf.toLocaleString()} CDF
              </span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] flex justify-between">
              <span className="text-[#475569] dark:text-[#94A3B8]">Trésorerie Nette (FRNG - BFR)</span>
              <span className={`font-bold ${tresorerieNetteCdf >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                {tresorerieNetteCdf.toLocaleString()} CDF
              </span>
            </div>
          </div>
        </div>

        {/* Last Event Bulletin */}
        <div className="p-3.5 bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] rounded-xl text-xs text-[#0F172A] dark:text-[#F1F5F9] flex items-start gap-2.5">
          <Landmark className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Dernier rapport de gestion : </span>
            <span>{enterprise.lastEventSummary}</span>
          </div>
        </div>

        {/* Pedagogical Lesson after Decision */}
        {lastDecisionLesson && (
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs text-emerald-950 dark:text-emerald-100 flex items-start gap-2.5">
            <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold">Leçon pédagogique de la décision : {lastDecisionLesson.title}</div>
              <p className="leading-relaxed">{lastDecisionLesson.lesson}</p>
            </div>
          </div>
        )}

        {actionError && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-900 dark:text-red-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
      </div>

      {/* Executive Monthly Decisions */}
      <div className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Arbitrages Mensuels de Direction — {activeTemplate.shortLabel} (Mois {enterprise.month})
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Les 3 premières décisions sont propres à votre secteur ({activeTemplate.shortLabel}) ; les 3 suivantes concernent la gestion générale (RH, crédit, désendettement).
          </p>
        </div>

        {/* Contextualized Micro-Exercise Drawer linked to Simulator Decision */}
        {pendingExerciseDecision && (
          <div className="p-5 rounded-2xl bg-[#EBF3FA]/70 dark:bg-[#162B44]/50 border-2 border-[#0F4C81] dark:border-[#38BDF8] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                  Lien avec les cours · Micro-exercice contextualisé avant validation
                </div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Décision sélectionnée : {pendingExerciseDecision.decision.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingExerciseDecision(null)}
                className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                Fermer
              </button>
            </div>

            <InteractiveItemV2Card
              key={`${pendingExerciseDecision.exercise.id}_${simSeed}_m${enterprise.month}`}
              item={pendingExerciseDecision.exercise}
              learnerId={uid || learnerName || 'aehs'}
              learnerName={learnerName}
              learnerAge={life?.age}
              stageId={life?.currentStageId}
              stageTitle={stageTitle}
              courseName={pendingExerciseDecision.decision.title}
              attemptSeed={`${simSeed}_m${enterprise.month}`}
              positionBag={microBag}
              onScored={() => {
                setMicroExerciseCleared(true);
              }}
            />

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const chosen = pendingExerciseDecision.decision;
                  setPendingExerciseDecision(null);
                  handleExecuteDecision(chosen);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {microExerciseCleared
                  ? 'Appliquer la décision & journaliser en SYSCOHADA ✓'
                  : 'Appliquer la décision & comptabiliser ce mois'}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {combinedDecisions.map((dec) => (
            <div
              key={dec.id}
              className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-[#0F4C81] dark:hover:border-[#38BDF8] transition-colors"
            >
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{dec.category}</span>
                </div>
                <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{dec.title}</h4>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{dec.description}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] tabular-nums space-y-0.5">
                  <div>
                    Impact trésorerie immédiat :{' '}
                    <span
                      className={
                        dec.costNowCdf <= 0
                          ? 'text-emerald-700 dark:text-emerald-400 font-bold'
                          : 'text-[#0F172A] dark:text-[#F1F5F9] font-bold'
                      }
                    >
                      {dec.costNowCdf <= 0
                        ? `+${Math.abs(dec.costNowCdf).toLocaleString()} CDF`
                        : `-${dec.costNowCdf.toLocaleString()} CDF`}
                    </span>
                  </div>
                  {dec.revenueDeltaCdf !== 0 && (
                    <div>CA mensuel : +{dec.revenueDeltaCdf.toLocaleString()} CDF</div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleRequestDecisionWithExercise(dec)}
                  className="w-full py-2.5 px-4 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Exécuter & micro-exercice</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio Comparison Table */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Comparatif de votre Portefeuille Multi-Entreprises
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Comparez vos performances selon les entreprises et secteurs dans lesquels vous vous êtes exercé(e).
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
            {portfolioList.length} entreprise{portfolioList.length > 1 ? 's' : ''} enregistrée{portfolioList.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]">
                <th className="py-2.5 px-3 font-semibold">Entreprise & Poste</th>
                <th className="py-2.5 px-3 font-semibold">Mois</th>
                <th className="py-2.5 px-3 font-semibold text-right">Trésorerie</th>
                <th className="py-2.5 px-3 font-semibold text-right">Résultat Net/m</th>
                <th className="py-2.5 px-3 font-semibold text-right">DGI / Rép.</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
              {portfolioList.map(([entId, ent]) => {
                const isAct = entId === activeEnterpriseId;
                const ebit = ent.monthlyRevenueCdf - ent.monthlyCostCdf;
                const ibp = ebit > 0 ? Math.round(ebit * 0.3) : Math.round(ent.monthlyRevenueCdf * 0.01);
                const net = ebit - ibp;
                return (
                  <tr
                    key={entId}
                    className={
                      isAct
                        ? 'bg-[#EBF3FA] dark:bg-[#162B44]'
                        : 'hover:bg-[#EFF3F8] dark:hover:bg-[#182235]/60'
                    }
                  >
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{ent.companyName}</div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {ent.employeeRole || 'Dirigeant / Analyste'} · {ent.sector}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      M{ent.month}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {ent.cashCdf.toLocaleString()} CDF
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono tabular-nums text-right font-semibold ${
                        net >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {net.toLocaleString()} CDF
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#0F172A] dark:text-[#F1F5F9]">
                      {ent.taxComplianceScore}% · {ent.reputationScore}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {isAct ? (
                        <span className="text-[11px] font-bold text-[#0F4C81] dark:text-[#38BDF8]">Active</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setActionError(null);
                            setLastDecisionLesson(null);
                            onSwitchEnterprise(entId);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span>Basculer</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bankruptcy Recovery Alert if bankrupt */}
      {enterprise.isBankrupt && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-rose-900 dark:text-rose-200">
              Procédure de Faillite / Redressement OHADA Requise
            </h3>
            <p className="text-xs text-rose-800 dark:text-rose-300">
              Votre entreprise est en cessation de paiement. Exécutez un concordat de recapitalisation pour repartir sur des bases saines.
            </p>
          </div>
          <button
            type="button"
            onClick={handleBankruptcyRecovery}
            className="px-4 py-2.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Exécuter le Plan de Redressement
          </button>
        </div>
      )}

      {/* Inter-Enterprise Performance Ranking (Highest to Lowest) & Co-Financing */}
      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Classement Général des Entreprises (Plus Performante → Moins Performante)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Analysez les entreprises des autres participants, comparez les scores de solvabilité et simulez un financement / prise de participation.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
            Solde : {aehsCoins} AEHS Coins
          </span>
        </div>

        {investMessage && (
          <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] text-xs text-[#0F172A] dark:text-[#F1F5F9]">
            {investMessage}
          </div>
        )}

        <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]">
                <th className="py-2.5 px-3 font-semibold">Rang</th>
                <th className="py-2.5 px-3 font-semibold">Entreprise & Dirigeant</th>
                <th className="py-2.5 px-3 font-semibold text-right">Score</th>
                <th className="py-2.5 px-3 font-semibold text-right">Trésorerie</th>
                <th className="py-2.5 px-3 font-semibold text-right">Statut</th>
                <th className="py-2.5 px-3 font-semibold text-right">Co-Financement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
              {rankings.slice(0, 12).map((rec, idx) => (
                <tr key={rec.id}>
                  <td className="py-2.5 px-3 font-mono font-bold tabular-nums text-[#475569] dark:text-[#94A3B8]">
                    #{idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{rec.companyName}</div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                      {rec.ownerName} · {rec.sector}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                    {rec.performanceScore} pts
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {rec.cashCdf.toLocaleString()} CDF
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold">
                    {rec.isBankrupt ? (
                      <span className="text-rose-600 dark:text-rose-400">En faillite</span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400">Solvable</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSimulatePeerInvestment(rec)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Simuler Apport 2M
                    </button>
                  </td>
                </tr>
              ))}
              {rankings.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500 dark:text-slate-400">
                    Exécutez un premier mois de gestion pour publier votre entreprise au classement général.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chantier 3 & 14: Noyau Déterministe Double-Entrée & Cas PME Kinshasa Reproductible */}
      {(() => {
        const statements = computeDeterministicStatements(ledgerState);
        const trialBalance = computeTrialBalance(ledgerState);
        const currentShock = getSeededShockForPeriod(ledgerState.seed, ledgerState.period);

        return (
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] uppercase tracking-wider">
                  Noyau Déterministe Partie Double · {ledgerState.isFictional ? 'Dossier Fictif Pédagogique' : 'Dossier Réel'}
                </div>
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                  Journal SYSCOHADA & Cas {ledgerState.companyLabel} (Période #{ledgerState.period})
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1">
                  Données : {ledgerState.dataDateLabel} · Territoire : {ledgerState.jurisdiction} · Seed : {ledgerState.seed}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold font-mono tabular-nums ${
                  statements.isBalanced
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-rose-50 text-rose-700 border border-rose-300'
                }`}
              >
                {statements.isBalanced
                  ? `Bilan équilibré : ${statements.totalActif.toLocaleString()} = ${statements.totalPassif.toLocaleString()} USD`
                  : `Déséquilibre : ${statements.totalActif} ≠ ${statements.totalPassif}`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[#475569] dark:text-[#94A3B8]">Stocks (311)</div>
                <div className="font-mono font-bold text-sm tabular-nums mt-0.5">{statements.stocks.toLocaleString()} USD</div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[#475569] dark:text-[#94A3B8]">Créances Clients (411)</div>
                <div className="font-mono font-bold text-sm tabular-nums mt-0.5">{statements.creancesClients.toLocaleString()} USD</div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[#475569] dark:text-[#94A3B8]">Dettes Fourn. (401)</div>
                <div className="font-mono font-bold text-sm tabular-nums mt-0.5">{statements.dettesFournisseurs.toLocaleString()} USD</div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[#475569] dark:text-[#94A3B8]">Trésorerie Nette</div>
                <div className="font-mono font-bold text-sm tabular-nums mt-0.5">{statements.tresorerieNette.toLocaleString()} USD</div>
              </div>
              <div className="p-3 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                <div className="text-[#475569] dark:text-[#94A3B8]">Résultat Net</div>
                <div className="font-mono font-bold text-sm tabular-nums mt-0.5">{statements.resultatNet.toLocaleString()} USD</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#EBF3FA]/70 dark:bg-[#162B44]/50 border border-[#BFD9F2] dark:border-[#264366] space-y-3 text-xs">
              <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                Événement sectoriel reproductible · {currentShock.title}
              </div>
              <p className="text-[#0F172A] dark:text-[#F1F5F9]">{currentShock.description}</p>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={caseDecisionChoice}
                  onChange={(e) => setCaseDecisionChoice(e.target.value as CaseDecisionChoice)}
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
                >
                  <option value="negocier_fournisseur_recouvrement">
                    Négocier remise fournisseur (-6 %) + échelonnement amiable client (recommandé)
                  </option>
                  <option value="acheter_stock_credit_cible">
                    Réapprovisionnement ciblé à crédit (1 000 USD) & maintien prix qualité
                  </option>
                  <option value="brader_prix_credit_long">
                    Rabais massif (-15 %) + crédit client non garanti (risque trésorerie)
                  </option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const res = closePeriodWithCaseDecision(ledgerState, caseDecisionChoice);
                    persistLedger(res.state);
                    setLedgerNotice(res.summary);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer"
                >
                  Clôturer la période & calculer les écritures
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = recordStockPurchaseOnCredit(ledgerState, 1000);
                    if (res.error) {
                      setLedgerNotice(res.error);
                    } else {
                      persistLedger(res.state);
                      setLedgerNotice(
                        'Achat de stock à crédit de 1 000 USD enregistré : Débit 311 (+1 000) / Crédit 401 (+1 000).'
                      );
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-semibold cursor-pointer"
                >
                  + Achat stock à crédit (1 000 USD)
                </button>
              </div>
              {ledgerNotice && (
                <div className="text-emerald-700 dark:text-emerald-300 font-semibold">{ledgerNotice}</div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-3 space-y-2">
                <div className="font-bold">Balance des Comptes ({trialBalance.length} comptes)</div>
                <div className="max-h-48 overflow-y-auto divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                  {trialBalance.map((r) => (
                    <div key={r.accountCode} className="py-1.5 flex items-center justify-between font-mono tabular-nums">
                      <span>{r.accountCode} · {r.accountLabel}</span>
                      <span>D {r.totalDebit.toLocaleString()} / C {r.totalCredit.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-3 space-y-2">
                <div className="font-bold">Journal Append-Only ({ledgerState.entries.length} écritures)</div>
                <div className="max-h-48 overflow-y-auto divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                  {ledgerState.entries.slice(-6).reverse().map((ent) => (
                    <div key={ent.id} className="py-1.5 space-y-0.5">
                      <div className="font-semibold">P{ent.period} · {ent.description}</div>
                      <div className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                        {ent.lines
                          .map((l) =>
                            l.debit > 0
                              ? `D ${l.accountCode}: ${l.debit}`
                              : `C ${l.accountCode}: ${l.credit}`
                          )
                          .join(' | ')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      <AehsWorkLabPanels stageTitle={stageTitle} />
      <EnterpriseTextPracticeAndScratchpad stageTitle={stageTitle} />
    </div>
  );
};

const EnterpriseTextPracticeAndScratchpad: React.FC<{ stageTitle: string }> = ({ stageTitle }) => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [draft, setDraft] = useState('');
  const [evalResult, setEvalResult] = useState<ReturnType<typeof evaluateNativeTextPracticeLocal> | null>(null);
  const [consistencyNotes, setConsistencyNotes] = useState<string[]>([]);
  const scenario = NATIVE_TEXT_PRACTICE_SCENARIOS[scenarioIdx] || NATIVE_TEXT_PRACTICE_SCENARIOS[0];

  const handleEvaluate = () => {
    const res = evaluateNativeTextPracticeLocal(scenario, draft);
    setEvalResult(res);
    const issues = checkReportNumberConsistency(draft, {
      'Écart rapprochement': 420000,
      'Bénéfice comptable': 1200000,
      'Facture fournisseur': 900000,
    });
    setConsistencyNotes(issues.map((i) => i.explanationPrompt));
  };

  return (
    <div className="space-y-4 mt-4">
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
            Atelier de rédaction professionnelle native (Scénarios textuels)
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200">
            {stageTitle}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {NATIVE_TEXT_PRACTICE_SCENARIOS.map((sc, i) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setScenarioIdx(i);
                setEvalResult(null);
                setConsistencyNotes([]);
              }}
              className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                i === scenarioIdx ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]' : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#0F172A] dark:text-[#F1F5F9]'
              }`}
            >
              {sc.title.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>
        <div className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] space-y-1">
          <div className="font-bold">{scenario.title}</div>
          <p className="text-[11px] opacity-90">{scenario.context}</p>
          <p className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{scenario.instructions}</p>
        </div>
        <textarea
          rows={4}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Rédigez votre note professionnelle, lettre commerciale ou protocole ici..."
          className="w-full p-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#182235]"
        />
        <button
          type="button"
          onClick={handleEvaluate}
          disabled={!draft.trim()}
          className="px-4 py-1.5 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] font-bold cursor-pointer disabled:opacity-50"
        >
          Vérifier ma production & la cohérence chiffrée
        </button>
        {evalResult && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 space-y-1">
            <div className="font-bold">
              Score indicatif : {evalResult.scorePct}% · {evalResult.wordCount} mot(s)
            </div>
            <p className="text-[11px]">{evalResult.feedback}</p>
            {consistencyNotes.length > 0 && (
              <div className="pt-1 text-[11px] text-amber-800 dark:text-amber-300 space-y-0.5">
                {consistencyNotes.map((n, idx) => <div key={idx}>• {n}</div>)}
              </div>
            )}
          </div>
        )}
      </div>
      <ScratchpadCalculator sessionTag="Simulateur Entreprise" />
    </div>
  );
};
