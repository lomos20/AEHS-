import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Globe,
  Loader2,
  Lock,
  Megaphone,
  Newspaper,
  Package,
  Rocket,
  Send,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  ADVANCED_ACCOUNTING_DOMAINS,
  AUDIT_MISSIONS,
  BUSINESS_SCHOOL_PROGRAMS,
  CERTIFICATION_PREP_TRACKS,
  CONSULTING_MISSIONS,
  CONTINUING_ED_TRACKS,
  DIGITAL_MARKETING_MODULES,
  DRC_MARKET_ZONES,
  ECONOMICS_LAB_THEMES,
  ECONOMIC_WATCH_RUBRICS,
  ENTREPRENEURIAL_PROJECTS,
  SUPPLY_CHAIN_MODULES,
} from '../data/businessAcademyData';

type PillarId =
  | 'formation_certs'
  | 'commerce_marketing_sc'
  | 'compta_audit'
  | 'conseil_projets_invest'
  | 'economie_veille';

const STORAGE_FC_KEY = 'aehs_continuing_ed_completed_v1';
const STORAGE_CERT_KEY = 'aehs_cert_prep_done_v1';
const STORAGE_FIRM_KEY = 'aehs_virtual_consulting_firm_v1';

interface AiEvalPayload {
  scorePct: number;
  verdict: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  recommendedNextStep?: string;
  source?: string;
}

interface DemandResult {
  source: string;
  zone: string;
  summary: string;
  caveat: string;
  trends: Array<{
    sector: string;
    product: string;
    demandLevel: string;
    signal: string;
    priceRange: string;
    action: string;
  }>;
  marketingAngles: string[];
}

interface PitchResult {
  source: string;
  impliedValuationUsd: number;
  verdict: string;
  readinessScore: number;
  feedback: string;
  strengths: string[];
  risks: string[];
  nextQuestions: string[];
}

interface WatchResult {
  source: string;
  scope: string;
  headline: string;
  synthesis: string;
  impacts: Array<{ stakeholder: string; effect: string }>;
  watchPoints: string[];
  sourceNote: string;
}

export const BusinessAcademyHub: React.FC = () => {
  const [pillar, setPillar] = useState<PillarId>('formation_certs');

  // 76. Formation continue (progression strictement séquentielle automatique)
  const [fcCompleted, setFcCompleted] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_FC_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [fcSelectedOption, setFcSelectedOption] = useState<number | null>(null);
  const [fcFeedback, setFcFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FC_KEY, JSON.stringify(fcCompleted));
    } catch {}
  }, [fcCompleted]);

  // Détermine automatiquement le niveau actif : premier module non encore validé
  const activeFcTrack = useMemo(
    () =>
      CONTINUING_ED_TRACKS.find((t) => !fcCompleted.includes(t.id)) ||
      CONTINUING_ED_TRACKS[CONTINUING_ED_TRACKS.length - 1],
    [fcCompleted]
  );
  const allFcDone = fcCompleted.length >= CONTINUING_ED_TRACKS.length;

  // 88. Certifications prep
  const [certDone, setCertDone] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CERT_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CERT_KEY, JSON.stringify(certDone));
    } catch {}
  }, [certDone]);

  // 77. Import-export & Incoterms calculator
  const [fobUsd, setFobUsd] = useState(12000);
  const [freightUsd, setFreightUsd] = useState(1800);
  const [insuranceUsd, setInsuranceUsd] = useState(320);
  const [dutyPct, setDutyPct] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const cifUsd = fobUsd + freightUsd + insuranceUsd;
  const landedCostUsd = cifUsd * (1 + dutyPct / 100);
  const recommendedPriceUsd = landedCostUsd / Math.max(0.1, 1 - targetMarginPct / 100);

  // 82. Supply chain EOQ / Stock de sécurité
  const [annualDemand, setAnnualDemand] = useState(2400);
  const [orderCostUsd, setOrderCostUsd] = useState(45);
  const [holdingCostUsd, setHoldingCostUsd] = useState(3);
  const [leadTimeDays, setLeadTimeDays] = useState(14);
  const [safetyDays, setSafetyDays] = useState(5);
  const eoq = Math.round(Math.sqrt((2 * annualDemand * orderCostUsd) / Math.max(0.1, holdingCostUsd)));
  const dailyDemand = annualDemand / 365;
  const safetyStock = Math.ceil(dailyDemand * safetyDays);
  const reorderPoint = Math.ceil(dailyDemand * leadTimeDays + safetyStock);
  const totalScCostUsd = Math.round(
    (annualDemand / Math.max(1, eoq)) * orderCostUsd + (eoq / 2 + safetyStock) * holdingCostUsd
  );

  // 83. Live DRC demand sensing
  const [mktZone, setMktZone] = useState(DRC_MARKET_ZONES[0]);
  const [mktSector, setMktSector] = useState('Tous secteurs');
  const [mktBudget, setMktBudget] = useState(2000);
  const [mktGoal, setMktGoal] = useState('Lancer une offre locale rentable');
  const [demandLoading, setDemandLoading] = useState(false);
  const [demandResult, setDemandResult] = useState<DemandResult | null>(null);
  const [demandError, setDemandError] = useState('');

  const handleRunDemandSensing = async () => {
    setDemandLoading(true);
    setDemandError('');
    try {
      const resp = await fetch('/api/business/demand-sensing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone: mktZone, sector: mktSector, budgetUsd: mktBudget, goal: mktGoal }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setDemandError(data.error || 'Analyse indisponible.');
      } else {
        setDemandResult(data);
      }
    } catch {
      setDemandError('Erreur réseau lors de l’analyse de marché.');
    } finally {
      setDemandLoading(false);
    }
  };

  // 78. Comptabilité avancée (Amortissement & Écart budgétaire)
  const [assetCost, setAssetCost] = useState(15000);
  const [assetYears, setAssetYears] = useState(5);
  const [assetMethod, setAssetMethod] = useState<'lineaire' | 'degressif'>('lineaire');
  const [budgetCost, setBudgetCost] = useState(12000);
  const [actualCost, setActualCost] = useState(13400);
  const depRows = useMemo(() => {
    const rows: Array<{ year: number; base: number; charge: number; vnc: number }> = [];
    const coeff = assetYears <= 4 ? 1.25 : assetYears <= 6 ? 1.75 : 2.25;
    let remaining = assetCost;
    for (let y = 1; y <= Math.max(1, Math.min(10, assetYears)); y++) {
      const yearsLeft = assetYears - y + 1;
      const lin = assetCost / assetYears;
      const deg = remaining * ((1 / assetYears) * coeff);
      const charge =
        assetMethod === 'lineaire'
          ? Math.min(remaining, lin)
          : yearsLeft === 1
          ? remaining
          : Math.min(remaining, Math.max(deg, remaining / yearsLeft));
      const next = Math.max(0, remaining - charge);
      rows.push({ year: y, base: remaining, charge, vnc: next });
      remaining = next;
    }
    return rows;
  }, [assetCost, assetYears, assetMethod]);

  // 79. École d'audit et contrôle IA
  const [auditMissionId, setAuditMissionId] = useState(AUDIT_MISSIONS[0].id);
  const [auditProb, setAuditProb] = useState(3);
  const [auditImpact, setAuditImpact] = useState(4);
  const [auditDraft, setAuditDraft] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditEval, setAuditEval] = useState<AiEvalPayload | null>(null);
  const [auditErr, setAuditErr] = useState('');
  const activeAudit = AUDIT_MISSIONS.find((m) => m.id === auditMissionId) || AUDIT_MISSIONS[0];
  const riskScore = auditProb * auditImpact;

  const evaluateText = async (
    context: string,
    title: string,
    criteria: string[],
    content: string,
    setBusy: (v: boolean) => void,
    setOut: (v: AiEvalPayload | null) => void,
    setErr: (v: string) => void
  ) => {
    setErr('');
    setOut(null);
    if (content.trim().length < 30) {
      setErr('Rédigez au moins 30 caractères avant de soumettre à l’évaluation.');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/business/evaluate-deliverable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context, title, criteria, content: content.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) setErr(data.error || 'Échec de l’évaluation.');
      else setOut(data);
    } catch {
      setErr('Erreur réseau pendant l’évaluation.');
    } finally {
      setBusy(false);
    }
  };

  // 84. Agence virtuelle de conseil
  const [firmName, setFirmName] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_FIRM_KEY) || 'Cabinet Horizon Conseil';
    } catch {
      return 'Cabinet Horizon Conseil';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FIRM_KEY, firmName);
    } catch {}
  }, [firmName]);
  const [consultingId, setConsultingId] = useState(CONSULTING_MISSIONS[0].id);
  const [consultingDraft, setConsultingDraft] = useState('');
  const [consultingLoading, setConsultingLoading] = useState(false);
  const [consultingEval, setConsultingEval] = useState<AiEvalPayload | null>(null);
  const [consultingErr, setConsultingErr] = useState('');
  const activeConsulting =
    CONSULTING_MISSIONS.find((m) => m.id === consultingId) || CONSULTING_MISSIONS[0];

  // 85. Banque de projets entrepreneuriaux
  const [projSector, setProjSector] = useState('Tous');
  const [projMaxBudget, setProjMaxBudget] = useState(20000);
  const filteredProjects = useMemo(
    () =>
      ENTREPRENEURIAL_PROJECTS.filter(
        (p) => (projSector === 'Tous' || p.sector === projSector) && p.startupCapitalUsd <= projMaxBudget
      ),
    [projSector, projMaxBudget]
  );

  // 86. Espace investisseurs & financement
  const [fundingAskUsd, setFundingAskUsd] = useState(25000);
  const [equityPct, setEquityPct] = useState(20);
  const [projAnnualProfit, setProjAnnualProfit] = useState(14000);
  const [dividendPayoutPct, setDividendPayoutPct] = useState(30);
  const [stockDays, setStockDays] = useState(40);
  const [clientDays, setClientDays] = useState(30);
  const [supplierDays, setSupplierDays] = useState(25);
  const [annualSalesUsd, setAnnualSalesUsd] = useState(90000);
  const [pitchProjectName, setPitchProjectName] = useState('KongoSolar Distribution');
  const [pitchSector, setPitchSector] = useState('Énergie');
  const [pitchText, setPitchText] = useState('');
  const [pitchAnswer, setPitchAnswer] = useState('');
  const [pitchLoading, setPitchLoading] = useState(false);
  const [pitchResult, setPitchResult] = useState<PitchResult | null>(null);
  const [pitchErr, setPitchErr] = useState('');

  const postMoneyVal = fundingAskUsd / Math.max(0.01, equityPct / 100);
  const preMoneyVal = Math.max(0, postMoneyVal - fundingAskUsd);
  const bfrUsd = Math.round((annualSalesUsd / 365) * (stockDays + clientDays - supplierDays));
  const investorDividend = Math.round(projAnnualProfit * (dividendPayoutPct / 100) * (equityPct / 100));

  const handleRunPitch = async () => {
    setPitchErr('');
    setPitchResult(null);
    setPitchLoading(true);
    try {
      const resp = await fetch('/api/business/investor-pitch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName: pitchProjectName,
          sector: pitchSector,
          fundingAskUsd,
          equityPct,
          pitchText,
          questionAnswer: pitchAnswer,
          round: pitchAnswer.trim() ? 2 : 1,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) setPitchErr(data.error || 'Échec du pitch.');
      else setPitchResult(data);
    } catch {
      setPitchErr('Erreur réseau pendant le pitch investisseur.');
    } finally {
      setPitchLoading(false);
    }
  };

  // 89. Laboratoire d'économie (simulateur tarif ZLECAf)
  const [tradeValueUsd, setTradeValueUsd] = useState(50000);
  const [normalTariffPct, setNormalTariffPct] = useState(15);
  const [zlecafTariffPct, setZlecafTariffPct] = useState(3);
  const [inflationPct, setInflationPct] = useState(11);
  const tariffSavingUsd = tradeValueUsd * ((normalTariffPct - zlecafTariffPct) / 100);
  const realPurchasingPowerUsd = tradeValueUsd / (1 + inflationPct / 100);

  // 90. Centre de veille économique
  const [watchScope, setWatchScope] = useState(ECONOMIC_WATCH_RUBRICS[0]);
  const [watchTopic, setWatchTopic] = useState('');
  const [watchLoading, setWatchLoading] = useState(false);
  const [watchResult, setWatchResult] = useState<WatchResult | null>(null);
  const [watchErr, setWatchErr] = useState('');

  const handleWatchSynthesis = async () => {
    setWatchErr('');
    setWatchResult(null);
    setWatchLoading(true);
    try {
      const resp = await fetch('/api/business/economic-watch-synthesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: watchScope, topic: watchTopic }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) setWatchErr(data.error || 'Synthèse indisponible.');
      else setWatchResult(data);
    } catch {
      setWatchErr('Erreur réseau pendant la synthèse.');
    } finally {
      setWatchLoading(false);
    }
  };

  const handleSubmitFcAnswer = () => {
    if (fcSelectedOption === null) return;
    if (fcSelectedOption === activeFcTrack.correctIndex) {
      if (!fcCompleted.includes(activeFcTrack.id)) {
        setFcCompleted((prev) => [...prev, activeFcTrack.id]);
      }
      setFcFeedback({
        ok: true,
        text: `Niveau ${activeFcTrack.order} validé ! ${activeFcTrack.explanation}`,
      });
      setFcSelectedOption(null);
    } else {
      setFcFeedback({
        ok: false,
        text: `Pas encore exact. Indice : ${activeFcTrack.explanation}`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-2 shadow-xs">
        <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
          Pôle Économique, Commercial & Professionnel · Modules 76 à 90
        </div>
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          Formation Continue, Commerce, Audit IA, Conseil, Projets & Veille Économique
        </h2>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-3xl">
          Parcours progressif piloté par l’IA, simulateurs financiers et logistiques, détection de la demande en RDC, agence de conseil virtuelle, espace investisseurs et veille économique.
        </p>
      </div>

      {/* 5 Clean Pillar Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#111927] p-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] shadow-xs">
        {[
          { id: 'formation_certs', label: 'Formation & Certifications', icon: Award },
          { id: 'commerce_marketing_sc', label: 'Commerce, Marketing & Supply Chain', icon: Package },
          { id: 'compta_audit', label: 'Compta Avancée & Audit IA', icon: ClipboardCheck },
          { id: 'conseil_projets_invest', label: 'Conseil, Projets & Investisseurs', icon: Rocket },
          { id: 'economie_veille', label: 'Économie & Veille', icon: Globe },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setPillar(id as PillarId)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pillar === id
                ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* PILLAR 1: 76 & 88 */}
      {pillar === 'formation_certs' && (
        <div className="space-y-5">
          {/* 76. Formation continue à progression automatique */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Centre de formation continue (Progression automatique IA)
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                  Les 12 niveaux se débloquent automatiquement dans l’ordre après réussite de l’exercice contrôlé. Aucun saut manuel n’est autorisé.
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] tabular-nums">
                {fcCompleted.length} / {CONTINUING_ED_TRACKS.length} niveaux validés
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Locked/Unlocked sequential rail */}
              <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                {CONTINUING_ED_TRACKS.map((t) => {
                  const done = fcCompleted.includes(t.id);
                  const current = !allFcDone && t.id === activeFcTrack.id;
                  return (
                    <div
                      key={t.id}
                      className={`px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        current
                          ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81]/30 dark:border-[#38BDF8]/40 font-semibold text-[#0F172A] dark:text-[#F1F5F9]'
                          : done
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          : 'bg-[#EFF3F8]/60 dark:bg-[#182235]/60 border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      <span className="truncate">
                        {t.order}. {t.title}
                      </span>
                      <span className="flex items-center gap-1 shrink-0 font-mono text-[11px]">
                        <span>{t.duration}</span>
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        ) : current ? (
                          <span className="text-[#0F4C81] dark:text-[#38BDF8]">Actif</span>
                        ) : (
                          <Lock className="w-3.5 h-3.5 opacity-60" />
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Active controlled level */}
              <div className="lg:col-span-2 rounded-xl bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4">
                {allFcDone ? (
                  <div className="space-y-3 text-center py-6">
                    <Award className="w-10 h-10 mx-auto text-emerald-600 dark:text-emerald-400" />
                    <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Attestation interne AEHS — Formation Continue Complète (12/12)
                    </h4>
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
                      Vous avez validé séquentiellement les 12 formations courtes (142 h indicatives). Cette attestation interne AEHS ne se substitue pas à un diplôme d’État officiel.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                        Niveau imposé {activeFcTrack.order} / {CONTINUING_ED_TRACKS.length} · Durée {activeFcTrack.duration}
                      </div>
                      <h4 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {activeFcTrack.title}
                      </h4>
                      <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{activeFcTrack.objective}</p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        Livrable attendu : <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{activeFcTrack.deliverable}</span>
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Exercice de validation : {activeFcTrack.exerciseQuestion}
                      </div>
                      <div className="space-y-1.5">
                        {activeFcTrack.exerciseOptions.map((opt, idx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setFcSelectedOption(idx)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                              fcSelectedOption === idx
                                ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] text-[#0F172A] dark:text-[#F1F5F9] font-semibold'
                                : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-slate-50 dark:hover:bg-[#1E293B]'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={handleSubmitFcAnswer}
                        disabled={fcSelectedOption === null}
                        className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                      >
                        Valider ce niveau et débloquer le suivant
                      </button>
                      {fcFeedback && (
                        <div
                          className={`text-xs font-medium ${
                            fcFeedback.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {fcFeedback.text}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 88. Centre de préparation aux certifications */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="space-y-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Centre de préparation aux certifications (8 domaines)
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Les attestations de préparation de l’Académie AEHS sont internes et ne doivent jamais être confondues avec les certifications officielles délivrées par des organismes externes propriétaires de leurs marques.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CERTIFICATION_PREP_TRACKS.map((c) => {
                const done = certDone.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                        {c.domain} · {c.hours}
                      </div>
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{c.title}</h4>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">{c.refNote}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCertDone((prev) => (prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                      }`}
                    >
                      {done ? 'Préparation terminée' : 'Marquer suivi'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 2: 77, 82, 83 */}
      {pillar === 'commerce_marketing_sc' && (
        <div className="space-y-5">
          {/* 83. Détecteur IA en direct de la demande par zone RDC */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] flex items-center gap-1.5">
                <Megaphone className="w-4 h-4" />
                <span>Laboratoire marketing & commerce numérique · Détection de la demande RDC</span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Modules couverts : {DIGITAL_MARKETING_MODULES.join(' · ')}.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Ville / Zone RDC</span>
                <select
                  value={mktZone}
                  onChange={(e) => setMktZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {DRC_MARKET_ZONES.map((z) => (
                    <option key={z} value={z}>{z}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Secteur</span>
                <input
                  type="text"
                  value={mktSector}
                  onChange={(e) => setMktSector(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Budget (USD)</span>
                <input
                  type="number"
                  min={100}
                  value={mktBudget}
                  onChange={(e) => setMktBudget(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => void handleRunDemandSensing()}
                  disabled={demandLoading}
                  className="w-full min-h-[38px] px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {demandLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                  <span>Analyser la demande IA</span>
                </button>
              </div>
            </div>

            {demandError && <div className="text-xs text-rose-600 dark:text-rose-400">{demandError}</div>}

            {demandResult && (
              <div className="space-y-3 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                <p className="text-xs text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">{demandResult.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {demandResult.trends.map((t, idx) => (
                    <div key={idx} className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3.5 space-y-1.5 text-xs">
                      <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                        {t.sector} · Demande : {t.demandLevel}
                      </div>
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{t.product}</div>
                      <p className="text-[#475569] dark:text-[#94A3B8]">{t.signal}</p>
                      <div className="font-mono text-[11px] text-[#0F172A] dark:text-[#F1F5F9]">{t.priceRange}</div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300">{t.action}</div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{demandResult.caveat}</span>
                </div>
              </div>
            )}
          </div>

          {/* 77. École de commerce virtuelle + calculateur import/export */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                École de commerce virtuelle (11 programmes)
              </h3>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 text-xs">
                {BUSINESS_SCHOOL_PROGRAMS.map((p) => (
                  <div key={p.id} className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3 space-y-0.5">
                    <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{p.title}</div>
                    <div className="text-[#475569] dark:text-[#94A3B8]">{p.focus}</div>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-[#D9E1EC] dark:border-[#243146] space-y-3 text-xs">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Simulateur Import-Export (Coût rendu CIF & Prix)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">FOB ($)</span>
                    <input type="number" value={fobUsd} onChange={(e) => setFobUsd(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Fret ($)</span>
                    <input type="number" value={freightUsd} onChange={(e) => setFreightUsd(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Douane (%)</span>
                    <input type="number" value={dutyPct} onChange={(e) => setDutyPct(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-4 font-mono tabular-nums">
                  <span>CIF : <strong>${Math.round(cifUsd).toLocaleString('fr-FR')}</strong></span>
                  <span>Rendu : <strong>${Math.round(landedCostUsd).toLocaleString('fr-FR')}</strong></span>
                  <span className="text-[#0F4C81] dark:text-[#38BDF8]">Prix cible ({targetMarginPct}%) : <strong>${Math.round(recommendedPriceUsd).toLocaleString('fr-FR')}</strong></span>
                </div>
              </div>
            </div>

            {/* 82. Simulateur de supply chain (EOQ, stock sécurité, rupture) */}
            <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 space-y-4 shadow-xs">
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Simulateur de supply chain (EOQ & ruptures)
                </h3>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  Couvre : {SUPPLY_CHAIN_MODULES.join(' · ')}.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Demande annuelle (unités)</span>
                  <input type="number" min={1} value={annualDemand} onChange={(e) => setAnnualDemand(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Coût par commande ($)</span>
                  <input type="number" min={1} value={orderCostUsd} onChange={(e) => setOrderCostUsd(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Coût détention / u / an ($)</span>
                  <input type="number" min={0.1} step={0.5} value={holdingCostUsd} onChange={(e) => setHoldingCostUsd(Math.max(0.1, Number(e.target.value) || 0.1))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Délai fournisseur (jours)</span>
                  <input type="number" min={1} value={leadTimeDays} onChange={(e) => setLeadTimeDays(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                </label>
                <label className="space-y-1 col-span-2">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Marge de sécurité (jours) : {safetyDays} j</span>
                  <input type="range" min={0} max={30} value={safetyDays} onChange={(e) => setSafetyDays(Number(e.target.value))} className="w-full" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                <div className="rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] p-3">
                  <div className="text-[#475569] dark:text-[#94A3B8]">Quantité économique (EOQ)</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0F4C81] dark:text-[#38BDF8]">{eoq} u</div>
                </div>
                <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">
                  <div className="text-[#475569] dark:text-[#94A3B8]">Point de commande</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">{reorderPoint} u</div>
                </div>
                <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">
                  <div className="text-[#475569] dark:text-[#94A3B8]">Stock de sécurité</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">{safetyStock} u</div>
                </div>
                <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">
                  <div className="text-[#475569] dark:text-[#94A3B8]">Coût logistique annuel</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">${totalScCostUsd.toLocaleString('fr-FR')}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 3: 78 & 79 */}
      {pillar === 'compta_audit' && (
        <div className="space-y-5">
          {/* 78. Comptabilité avancée */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="space-y-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Laboratoire de comptabilité avancée (13 domaines SYSCOHADA)
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {ADVANCED_ACCOUNTING_DOMAINS.join(' · ')}.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-3 text-xs">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Plan d’amortissement d’immobilisation (Classe 2 → 681 / 28)</div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Valeur ($)</span>
                    <input type="number" value={assetCost} onChange={(e) => setAssetCost(Math.max(100, Number(e.target.value) || 0))} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Durée (ans)</span>
                    <input type="number" min={2} max={10} value={assetYears} onChange={(e) => setAssetYears(Math.max(2, Math.min(10, Number(e.target.value) || 2)))} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Méthode</span>
                    <select value={assetMethod} onChange={(e) => setAssetMethod(e.target.value as 'lineaire' | 'degressif')} className="w-full px-2.5 py-1.5 rounded bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]">
                      <option value="lineaire">Linéaire</option>
                      <option value="degressif">Dégressif</option>
                    </select>
                  </label>
                </div>
                <table className="w-full text-left border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]">
                      <th className="py-1.5">An</th>
                      <th className="py-1.5">Base</th>
                      <th className="py-1.5">Dotation 681</th>
                      <th className="py-1.5">VNC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                    {depRows.map((r) => (
                      <tr key={r.year}>
                        <td className="py-1.5">{r.year}</td>
                        <td className="py-1.5">${Math.round(r.base).toLocaleString('fr-FR')}</td>
                        <td className="py-1.5 text-[#0F4C81] dark:text-[#38BDF8]">${Math.round(r.charge).toLocaleString('fr-FR')}</td>
                        <td className="py-1.5">${Math.round(r.vnc).toLocaleString('fr-FR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-4 space-y-3 text-xs">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">Contrôle budgétaire & analyse d’écart</div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Coût budgété ($)</span>
                    <input type="number" value={budgetCost} onChange={(e) => setBudgetCost(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#475569] dark:text-[#94A3B8]">Coût réel constaté ($)</span>
                    <input type="number" value={actualCost} onChange={(e) => setActualCost(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  </label>
                </div>
                <div className="rounded-lg bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-3 font-mono tabular-nums">
                  Écart global (Réel − Budget) :{' '}
                  <strong className={actualCost > budgetCost ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                    {actualCost - budgetCost >= 0 ? '+' : ''}
                    {(actualCost - budgetCost).toLocaleString('fr-FR')} $ ({actualCost > budgetCost ? 'Défavorable' : 'Favorable'})
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* 79. École d'audit et de contrôle IA */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              École d’audit et de contrôle IA (10 missions virtuelles)
            </h3>
            <div className="flex flex-wrap gap-2">
              {AUDIT_MISSIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setAuditMissionId(m.id);
                    setAuditEval(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    m.id === auditMissionId
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {m.type}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-4 space-y-3">
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{activeAudit.type}</div>
                <p className="text-[#475569] dark:text-[#94A3B8]">{activeAudit.scope}</p>
                <div className="space-y-2 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
                  <label className="block">
                    <span>Probabilité du risque : {auditProb}/5</span>
                    <input type="range" min={1} max={5} value={auditProb} onChange={(e) => setAuditProb(Number(e.target.value))} className="w-full" />
                  </label>
                  <label className="block">
                    <span>Impact financier/conformité : {auditImpact}/5</span>
                    <input type="range" min={1} max={5} value={auditImpact} onChange={(e) => setAuditImpact(Number(e.target.value))} className="w-full" />
                  </label>
                  <div className="font-mono font-bold tabular-nums">
                    Cotation risque : {riskScore} / 25 ({riskScore >= 15 ? 'Critique' : riskScore >= 8 ? 'Élevé' : 'Modéré'})
                  </div>
                </div>
              </div>
              <div className="lg:col-span-2 space-y-3">
                <textarea
                  rows={5}
                  value={auditDraft}
                  onChange={(e) => setAuditDraft(e.target.value)}
                  placeholder={`Rédigez votre rapport d’audit (${activeAudit.criteria.join(', ')}) et votre plan d’action correctif...`}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                />
                <button
                  type="button"
                  disabled={auditLoading}
                  onClick={() =>
                    void evaluateText(
                      `École d’audit IA — ${activeAudit.type}`,
                      activeAudit.scope,
                      activeAudit.criteria,
                      `${auditDraft}\n[Cotation risque : ${auditProb}x${auditImpact}=${riskScore}/25]`,
                      setAuditLoading,
                      setAuditEval,
                      setAuditErr
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] text-xs font-semibold flex items-center gap-2 cursor-pointer"
                >
                  {auditLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Soumettre le rapport d’audit à l’IA</span>
                </button>
                {auditErr && <div className="text-rose-600 dark:text-rose-400">{auditErr}</div>}
                {auditEval && (
                  <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-2">
                    <div className="flex justify-between font-bold">
                      <span>{auditEval.verdict}</span>
                      <span className="font-mono tabular-nums">{auditEval.scorePct}/100</span>
                    </div>
                    <p className="text-[#475569] dark:text-[#94A3B8]">{auditEval.summary}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 4: 84, 85, 86 */}
      {pillar === 'conseil_projets_invest' && (
        <div className="space-y-5">
          {/* 84. Agence virtuelle de conseil */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
                <span>Agence virtuelle de conseil (7 missions clients)</span>
              </h3>
              <input
                type="text"
                value={firmName}
                onChange={(e) => setFirmName(e.target.value)}
                aria-label="Nom de votre cabinet"
                className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {CONSULTING_MISSIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setConsultingId(m.id);
                    setConsultingEval(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    m.id === consultingId
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3.5">
                <strong>{firmName}</strong> → Client : <strong>{activeConsulting.client}</strong> — {activeConsulting.brief}
              </div>
              <textarea
                rows={4}
                value={consultingDraft}
                onChange={(e) => setConsultingDraft(e.target.value)}
                placeholder="Rédigez votre livrable exécutif (diagnostic, leviers chiffrés, plan 30/60/90 jours, KPI de suivi)..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <button
                type="button"
                disabled={consultingLoading}
                onClick={() =>
                  void evaluateText(
                    `Cabinet de conseil : ${firmName}`,
                    `${activeConsulting.title} (${activeConsulting.client})`,
                    ['Diagnostic précis', 'Impact chiffré', 'Plan d’action 30-60-90j', 'KPI mesurables'],
                    consultingDraft,
                    setConsultingLoading,
                    setConsultingEval,
                    setConsultingErr
                  )
                }
                className="px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center gap-2 cursor-pointer"
              >
                {consultingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Faire évaluer le livrable</span>
              </button>
              {consultingErr && <div className="text-rose-600 dark:text-rose-400">{consultingErr}</div>}
              {consultingEval && (
                <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-1.5">
                  <div className="flex justify-between font-bold">
                    <span>{consultingEval.verdict}</span>
                    <span className="font-mono tabular-nums">{consultingEval.scorePct}/100</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8]">{consultingEval.summary}</p>
                </div>
              )}
            </div>
          </div>

          {/* 85. Banque de projets entrepreneuriaux */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Banque de projets entrepreneuriaux (12 secteurs)
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={projSector}
                  onChange={(e) => setProjSector(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
                >
                  <option value="Tous">Tous les secteurs</option>
                  {ENTREPRENEURIAL_PROJECTS.map((p) => (
                    <option key={p.id} value={p.sector}>{p.sector}</option>
                  ))}
                </select>
                <span className="font-mono tabular-nums text-[#475569] dark:text-[#94A3B8]">
                  Capital max : ${projMaxBudget.toLocaleString('fr-FR')}
                </span>
                <input
                  type="range"
                  min={2000}
                  max={20000}
                  step={1000}
                  value={projMaxBudget}
                  onChange={(e) => setProjMaxBudget(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredProjects.map((p) => (
                <div key={p.id} className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-2 text-xs">
                  <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{p.sector}</div>
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{p.title}</div>
                  <p className="text-[#475569] dark:text-[#94A3B8]">{p.feasibility}</p>
                  <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    Cible : {p.targetMarket} · Risques : {p.risks.join(', ')}.
                  </div>
                  <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] flex justify-between font-mono tabular-nums text-[11px]">
                    <span>Cap. ${p.startupCapitalUsd.toLocaleString('fr-FR')}</span>
                    <span>CA/mois ~${p.monthlyRevenueEstUsd.toLocaleString('fr-FR')}</span>
                    <span>PM {p.breakEvenMonths}m</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 86. Espace investisseurs & financement + Pitch IA */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Espace investisseurs, valorisation, BFR & Pitch IA
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#475569] dark:text-[#94A3B8]">Levée demandée ($)</span>
                <input type="number" value={fundingAskUsd} onChange={(e) => setFundingAskUsd(Math.max(100, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="text-[#475569] dark:text-[#94A3B8]">Parts cédées (%)</span>
                <input type="number" min={1} max={90} value={equityPct} onChange={(e) => setEquityPct(Math.max(1, Math.min(90, Number(e.target.value) || 1)))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="text-[#475569] dark:text-[#94A3B8]">Bénéfice annuel prévu ($)</span>
                <input type="number" value={projAnnualProfit} onChange={(e) => setProjAnnualProfit(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
              <label className="space-y-1">
                <span className="text-[#475569] dark:text-[#94A3B8]">CA annuel BFR ($)</span>
                <input type="number" value={annualSalesUsd} onChange={(e) => setAnnualSalesUsd(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">Pre-money : <strong>${Math.round(preMoneyVal).toLocaleString('fr-FR')}</strong></div>
              <div className="rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] p-3 text-[#0F4C81] dark:text-[#38BDF8]">Post-money : <strong>${Math.round(postMoneyVal).toLocaleString('fr-FR')}</strong></div>
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">BFR estimé : <strong>${bfrUsd.toLocaleString('fr-FR')}</strong></div>
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] p-3">Dividende inv. : <strong>${investorDividend.toLocaleString('fr-FR')}/an</strong></div>
            </div>
            <div className="space-y-2.5 text-xs pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input type="text" value={pitchProjectName} onChange={(e) => setPitchProjectName(e.target.value)} placeholder="Nom du projet" className="px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]" />
                <input type="text" value={pitchSector} onChange={(e) => setPitchSector(e.target.value)} placeholder="Secteur" className="px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]" />
              </div>
              <textarea rows={3} value={pitchText} onChange={(e) => setPitchText(e.target.value)} placeholder="Présentez votre projet à l’investisseur IA (problème, solution, traction, utilisation des fonds)..." className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]" />
              {pitchResult && (
                <input type="text" value={pitchAnswer} onChange={(e) => setPitchAnswer(e.target.value)} placeholder="Répondez ici aux questions de l’investisseur pour le tour 2..." className="w-full px-3 py-2 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]" />
              )}
              <button
                type="button"
                disabled={pitchLoading}
                onClick={() => void handleRunPitch()}
                className="px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center gap-2 cursor-pointer"
              >
                {pitchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{pitchResult ? 'Répondre à l’investisseur IA' : 'Présenter mon projet à l’investisseur IA'}</span>
              </button>
              {pitchErr && <div className="text-rose-600 dark:text-rose-400">{pitchErr}</div>}
              {pitchResult && (
                <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-2">
                  <div className="flex justify-between font-bold">
                    <span>{pitchResult.verdict}</span>
                    <span className="font-mono tabular-nums">Préparation : {pitchResult.readinessScore}/100</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#94A3B8]">{pitchResult.feedback}</p>
                  <div className="space-y-1">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Questions du comité d’investissement :</div>
                    {pitchResult.nextQuestions.map((q, i) => (
                      <div key={i} className="text-[#475569] dark:text-[#94A3B8]">{i + 1}. {q}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PILLAR 5: 89 & 90 */}
      {pillar === 'economie_veille' && (
        <div className="space-y-5">
          {/* 89. Laboratoire d'économie */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Laboratoire d’économie (RDC, CEMAC, SADC, CEDEAO, ZLECAf)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {ECONOMICS_LAB_THEMES.map((e) => (
                <div key={e.id} className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-3.5 space-y-1">
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{e.region}</div>
                  <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{e.summary}</p>
                  <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{e.keyIndicator}</div>
                </div>
              ))}
            </div>
            <div className="rounded-lg bg-[#EBF3FA] dark:bg-[#162B44] border border-[#0F4C81]/20 dark:border-[#38BDF8]/30 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1">
                <span>Flux export ($)</span>
                <input type="number" value={tradeValueUsd} onChange={(e) => setTradeValueUsd(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
              <label className="space-y-1">
                <span>Tarif NPF (%) / ZLECAf (%)</span>
                <div className="flex gap-1.5">
                  <input type="number" value={normalTariffPct} onChange={(e) => setNormalTariffPct(Number(e.target.value) || 0)} className="w-1/2 px-2 py-1.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                  <input type="number" value={zlecafTariffPct} onChange={(e) => setZlecafTariffPct(Number(e.target.value) || 0)} className="w-1/2 px-2 py-1.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
                </div>
              </label>
              <label className="space-y-1">
                <span>Inflation annuelle (%)</span>
                <input type="number" value={inflationPct} onChange={(e) => setInflationPct(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] font-mono tabular-nums" />
              </label>
              <div className="font-mono tabular-nums space-y-1 flex flex-col justify-center">
                <span>Gain ZLECAf : <strong>${Math.round(tariffSavingUsd).toLocaleString('fr-FR')}</strong></span>
                <span>Pouvoir réel : <strong>${Math.round(realPurchasingPowerUsd).toLocaleString('fr-FR')}</strong></span>
              </div>
            </div>
          </div>

          {/* 90. Centre de veille économique */}
          <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-5 sm:p-6 space-y-4 shadow-xs">
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
              <span>Centre de veille économique & synthèse IA</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {ECONOMIC_WATCH_RUBRICS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setWatchScope(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    watchScope === r
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
              <input
                type="text"
                value={watchTopic}
                onChange={(e) => setWatchTopic(e.target.value)}
                placeholder={`Collez un sujet ou une actualité (${watchScope}) : ex. évolution du taux directeur BCC, cours du cobalt, TVA...`}
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146]"
              />
              <button
                type="button"
                disabled={watchLoading}
                onClick={() => void handleWatchSynthesis()}
                className="px-4 py-2.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {watchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Synthétiser avec l’IA</span>
              </button>
            </div>
            {watchErr && <div className="text-xs text-rose-600 dark:text-rose-400">{watchErr}</div>}
            {watchResult && (
              <div className="rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] p-4 space-y-3 text-xs">
                <div className="font-bold text-sm text-[#0F172A] dark:text-[#F1F5F9]">{watchResult.headline}</div>
                <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{watchResult.synthesis}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {watchResult.impacts.map((imp, idx) => (
                    <div key={idx} className="rounded bg-white dark:bg-[#111927] p-3 border border-[#D9E1EC] dark:border-[#243146]">
                      <div className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{imp.stakeholder}</div>
                      <div className="text-[#475569] dark:text-[#94A3B8]">{imp.effect}</div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{watchResult.sourceNote}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
