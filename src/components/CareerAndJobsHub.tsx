import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileCheck2,
  Printer,
  ArrowRight,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { ACADEMIC_STAGES } from '../data/curriculumData';
import { formatFrenchCount } from '../utils/frenchGrammar';
import { LaborMarketRadarPanel } from './CompetencyPassportPanel';

export type CareerTab = 'search' | 'analyzer' | 'cv' | 'assessment' | 'roles_reversibles';

interface AssessmentDrill {
  id: string;
  track: string;
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  resolution: string;
}

const INTERNATIONAL_ASSESSMENT_DRILLS: AssessmentDrill[] = [
  {
    id: 'ac_profitability_bfr',
    track: 'Consulting / Private Equity',
    title: 'Cas 1 — Croissance rentable ou piège de trésorerie (BFR / Working Capital)',
    prompt:
      'Une société commerciale réalise 200 000 USD de ventes mensuelles avec 25 % de marge nette, mais ses clients paient à 60 jours (DSO = 60j), son stock tourne tous les 45 jours (DIO = 45j) et ses fournisseurs exigent le paiement comptant à 15 jours (DPO = 15j). Si les ventes doublent à 400 000 USD/mois sans ligne bancaire, que se passe-t-il ?',
    options: [
      'L’entreprise risque l’asphyxie de trésorerie (overtrading) car son Cycle de Conversion de Cash est de +90 jours (60 + 45 - 15) : doubler le CA consomme massivement du cash avant même l’encaissement',
      'La trésorerie double immédiatement dès le jour 1 puisque la marge nette de 25 % compense automatiquement tout décalage client',
      'Le BFR devient négatif grâce à la hausse du stock et dégage un excédent de cash utilisable pour verser des dividendes',
      'L’IBP annuel diminue à 0 % tant que les créances clients 411 restent non encaissées',
    ],
    correctIndex: 0,
    resolution:
      'Cycle de conversion de trésorerie (CCC) = DSO (60j) + DIO (45j) - DPO (15j) = 90 jours à financer. Doubler les ventes double le besoin en fonds de roulement (Working Capital). Solution patronale : négocier DPO 45–60j, réduire le stock à 20j et facturer avec acompte 30 %.',
  },
  {
    id: 'ac_syscohada_ifrs',
    track: 'Audit Big 4 (SYSCOHADA Révisé ↔ IFRS)',
    title: 'Cas 2 — Quality of Earnings (QoE) & Cut-Off',
    prompt:
      'Lors d’une due diligence financière entre une filiale en RDC (SYSCOHADA révisé) et une maison mère sous normes IFRS, l’auditeur découvre une facture de prestation annuelle de 120 000 USD encaissée et comptabilisée intégralement en produits le 15 décembre pour couvrir les 12 mois suivants. Quel retraitement est obligatoire ?',
    options: [
      'Neutraliser 11/12e ou la part non encore exécutée en Produits Constatés d’Avance (Compte 477 SYSCOHADA / Deferred Revenue IFRS 15) afin de respecter l’indépendance des exercices',
      'Conserver 100 % des 120 000 USD en chiffre d’affaires de l’exercice clos sous prétexte que l’argent a déjà été encaissé sur le compte bancaire 521',
      'Transférer la totalité du montant en capitaux propres permanents (Compte 101) sans passer par le Compte de Résultat',
      'Annuler la créance et comptabiliser le montant en dotation aux amortissements sur 5 ans',
    ],
    correctIndex: 0,
    resolution:
      'En comptabilité d’engagement (SYSCOHADA révisé comme IFRS 15), un revenu n’est reconnu qu’au fur et à mesure de l’exécution du service. L’encaissement anticipé crée un passif de Produits Constatés d’Avance (477 / Deferred Revenue), jamais un profit immédiat.',
  },
  {
    id: 'ac_bilingual_exec',
    track: 'Direction Financière Internationale (FR / EN)',
    title: 'Cas 3 — Terminologie Bilingue & Covenants Bancaires',
    prompt:
      'Une banque internationale impose un covenant « Net Debt / EBITDA ≤ 2.5x » et un « DSCR ≥ 1.30x » sur un prêt structuré. L’entreprise affiche un EBITDA de 400 000 USD, une dette financière brute de 1 200 000 USD et 300 000 USD de trésorerie disponible. Le covenant de levier est-il respecté ?',
    options: [
      'Oui : la Dette Nette (Net Debt = 1 200 000 - 300 000) vaut 900 000 USD, soit un ratio Net Debt / EBITDA de 2.25x (≤ 2.5x)',
      'Non : car il faut diviser la dette brute de 1 200 000 USD par la trésorerie de 300 000 USD, soit 4.0x (> 2.5x)',
      'Non : car la trésorerie disponible s’additionne à la dette brute pour former un levier de 1 500 000 / 400 000 = 3.75x',
      'Impossible à calculer sans connaître le délai fournisseur DPO en jours',
    ],
    correctIndex: 0,
    resolution:
      'Net Debt = Gross Debt (1 200 000) − Cash & Equivalents (300 000) = 900 000 USD. Net Debt / EBITDA = 900 000 / 400 000 = 2.25x, donc conforme au covenant (≤ 2.5x). Veiller toutefois à ce que le cash soit réellement libre (non bloqué / unrestricted cash).',
  },
];

interface CareerAndJobsHubProps {
  life: VirtualLifeState;
  initialTab?: CareerTab;
  onNavigateHub: (hub: string) => void;
  onRequestIdToken?: () => Promise<string | null>;
}

interface SearchedJobItem {
  title: string;
  company: string;
  location: string;
  contractType: string;
  officialSiteHint: string;
  requiredSkills: string[];
  whyMatch: string;
}

interface GroundingLink {
  title: string;
  url: string;
}

interface GapAnalysisResult {
  compliancePct: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendedAehsModules: Array<{ title: string; hubTarget: string; reason: string }>;
  actionPlan7Days: string[];
  tailoredCvSummary: string;
  coverLetterDraft: string;
}

export const CareerAndJobsHub: React.FC<CareerAndJobsHubProps> = ({
  life,
  initialTab,
  onNavigateHub,
  onRequestIdToken,
}) => {
  const [activeTab, setActiveTab] = useState<CareerTab>(initialTab || 'search');
  const [careerRoles, setCareerRoles] = useState<Array<Record<string, any>>>([]);
  const [selectedRoleTitle, setSelectedRoleTitle] = useState('mentor');
  const [roleEvidence, setRoleEvidence] = useState('');
  const [roleMsg, setRoleMsg] = useState<string | null>(null);

  const loadReversibleRoles = async () => {
    try {
      const token = onRequestIdToken ? await onRequestIdToken() : null;
      if (!token) return;
      const r = await fetch('/api/careers/overview', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const d = await r.json();
      if (d?.success) {
        setCareerRoles(Array.isArray(d.assignments) ? d.assignments : []);
      }
    } catch {}
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (activeTab === 'roles_reversibles') {
      void loadReversibleRoles();
    }
  }, [activeTab]);

  // Job search states
  const [queryText, setQueryText] = useState('Comptable Senior / Contrôleur Financier');
  const [sector, setSector] = useState('Banque, Mines, Télécoms, Audit');
  const [location, setLocation] = useState('Kinshasa, Lubumbashi, Afrique');
  const [searchingJobs, setSearchingJobs] = useState(false);
  const [jobsError, setJobsError] = useState('');
  const [jobsSummary, setJobsSummary] = useState('');
  const [foundJobs, setFoundJobs] = useState<SearchedJobItem[]>([]);
  const [groundingLinks, setGroundingLinks] = useState<GroundingLink[]>([]);

  // Gap analyzer states
  const [jobTitle, setJobTitle] = useState('Auditeur Financier & Fiscal');
  const [companyName, setCompanyName] = useState('Entreprise Recruteuse');
  const [mandatoryRequirements, setMandatoryRequirements] = useState('');
  const [analyzingGap, setAnalyzingGap] = useState(false);
  const [gapError, setGapError] = useState('');
  const [gapResult, setGapResult] = useState<GapAnalysisResult | null>(null);

  // Assessment Center states
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, number>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<Record<string, boolean>>({});

  const currentStage =
    ACADEMIC_STAGES.find((s) => s.id === life.currentStageId) || ACADEMIC_STAGES[0];
  const completedCourseNames = ACADEMIC_STAGES.flatMap((s) => s.courses)
    .filter((c) => life.completedCourseIds.includes(c.id))
    .map((c) => c.name);

  const handleSearchJobs = async () => {
    setSearchingJobs(true);
    setJobsError('');
    try {
      const resp = await fetch('/api/jobs-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText,
          sector,
          location,
          stageTitle: currentStage.title,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setJobsError(data.error || 'Recherche impossible pour le moment.');
        return;
      }
      setFoundJobs(data.jobs || []);
      setGroundingLinks(data.groundingUrls || []);
      setJobsSummary(data.summaryNote || '');
    } catch {
      setJobsError('Erreur réseau lors de la recherche d’offres officielles.');
    } finally {
      setSearchingJobs(false);
    }
  };

  const handleTransferJobToAnalyzer = (job: SearchedJobItem) => {
    setJobTitle(job.title);
    setCompanyName(job.company);
    setMandatoryRequirements(
      `Poste : ${job.title} chez ${job.company} (${job.location})\nCompétences obligatoires : ${job.requiredSkills.join(', ')}\nCritère d'exigibilité : ${job.whyMatch}`
    );
    setActiveTab('analyzer');
  };

  const handleAnalyzeGap = async () => {
    if (!mandatoryRequirements.trim()) {
      setGapError('Collez les compétences obligatoires exigées par l’entreprise.');
      return;
    }
    setAnalyzingGap(true);
    setGapError('');
    try {
      const resp = await fetch('/api/job-gap-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: life.learnerName,
          stageTitle: currentStage.title,
          jobTitle,
          companyName,
          mandatoryRequirements,
          completedCoursesCount: life.completedCourseIds.length,
          passedJuriesCount: life.passedJuryStageIds.length,
          completedCoursesSample: completedCourseNames.slice(0, 18),
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setGapError(data.error || 'Analyse d’écarts impossible.');
        return;
      }
      setGapResult(data);
    } catch {
      setGapError('Erreur réseau lors de l’analyse CV.');
    } finally {
      setAnalyzingGap(false);
    }
  };

  const totalHours = ACADEMIC_STAGES.filter((s) => life.unlockedStageIds.includes(s.id)).reduce(
    (acc, s) => acc + Math.round((s.totalHours * Math.min(1, life.completedCourseIds.length / 20)) / 2),
    0
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1877F2] dark:text-[#4599FF]">
              Offres Officielles en Direct · Analyse de Conformité CV · Emploi & Portfolio
            </p>
            <h2 className="text-2xl font-bold text-[#050505] dark:text-[#E4E6EB] mt-1">
              Carrière, Offres d’Emploi & Adéquation Entreprise
            </h2>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] mt-1">
              Recherchez des offres réelles sur les sites officiels d’entreprises, envoyez les exigences obligatoires d’un recruteur et obtenez un plan AEHS exact pour rendre votre CV conforme.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('search')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'search'
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8]'
              }`}
            >
              Offres Officielles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analyzer')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'analyzer'
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8]'
              }`}
            >
              Conformité CV
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cv')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'cv'
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8]'
              }`}
            >
              CV & Portfolio
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assessment')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'assessment'
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8]'
              }`}
            >
              Assessment Center
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roles_reversibles')}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'roles_reversibles'
                  ? 'bg-[#1877F2] text-white shadow-sm'
                  : 'text-[#65676B] dark:text-[#B0B3B8]'
              }`}
            >
              Rôles &amp; Acquis Réversibles
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'search' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Poste ou critères recherchés
                </label>
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Secteur d’activité
                </label>
                <input
                  type="text"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Zone géographique
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={searchingJobs}
              onClick={handleSearchJobs}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Search className="w-4 h-4" />
              {searchingJobs ? 'Recherche sur les sites officiels en cours...' : 'Rechercher les offres officielles en direct'}
            </button>
            {jobsError && <p className="text-sm text-rose-600 dark:text-rose-400">{jobsError}</p>}
          </div>

          {(jobsSummary || foundJobs.length > 0 || groundingLinks.length > 0) && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              {jobsSummary && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{jobsSummary}</p>
              )}

              {foundJobs.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {foundJobs.map((job, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5"
                    >
                      <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        {job.company} · {job.location} · {job.contractType}
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-slate-100">{job.title}</h3>
                      {job.whyMatch && (
                        <p className="text-xs text-slate-600 dark:text-slate-400">{job.whyMatch}</p>
                      )}
                      {job.requiredSkills.length > 0 && (
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          <strong>Exigences :</strong> {job.requiredSkills.join(' · ')}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 gap-2">
                        <span className="text-xs text-slate-500 truncate">{job.officialSiteHint}</span>
                        <button
                          type="button"
                          onClick={() => handleTransferJobToAnalyzer(job)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] hover:underline shrink-0"
                        >
                          Vérifier mon CV <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {groundingLinks.length > 0 && (
                <div className="pt-4 border-t border-[#E4E6EB] dark:border-[#3E4042] space-y-2">
                  <h4 className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB]">
                    Sources Web Vérifiées (Sites Carrières & Portails)
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {groundingLinks.map((lnk, i) => (
                      <a
                        key={i}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] text-xs text-[#1877F2] dark:text-[#4599FF] hover:bg-[#F0F2F5] dark:hover:bg-[#3A3B3C]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span className="max-w-[240px] truncate">{lnk.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'analyzer' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Envoyer les Compétences Obligatoires d’une Entreprise
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Intitulé du poste visé
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nom de l’entreprise
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Compétences obligatoires, diplômes ou critères exigés dans l’offre
              </label>
              <textarea
                rows={5}
                value={mandatoryRequirements}
                onChange={(e) => setMandatoryRequirements(e.target.value)}
                placeholder="Ex : Maîtrise SYSCOHADA révisé, déclarations fiscales DGI/CNSS, audit des stocks, Excel avancé, anglais professionnel B2, 2 ans d'expérience pratique..."
                className="w-full p-3 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            {gapError && <p className="text-sm text-rose-600 dark:text-rose-400">{gapError}</p>}
            <button
              type="button"
              disabled={analyzingGap}
              onClick={handleAnalyzeGap}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 text-white text-sm font-semibold"
            >
              <Sparkles className="w-4 h-4" />
              {analyzingGap ? 'Diagnostic d’écarts IA en cours...' : 'Analyser mon profil & recommander les formations'}
            </button>
          </div>

          {gapResult && (
            <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E6EB] dark:border-[#3E4042]">
                <div>
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                    Audit de conformité pour {jobTitle} — {companyName}
                  </div>
                  <h3 className="text-xl font-bold text-[#050505] dark:text-[#E4E6EB]">
                    Taux de Conformité Actuel :{' '}
                    <span className="tabular-nums text-[#1877F2] dark:text-[#4599FF]">
                      {gapResult.compliancePct}%
                    </span>
                  </h3>
                </div>
                <div className="w-full sm:w-56 h-3 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] overflow-hidden">
                  <div
                    className="h-full bg-[#1877F2] transition-all"
                    style={{ width: `${gapResult.compliancePct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
                  <h4 className="font-bold text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Compétences déjà conformes
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    {gapResult.matchedSkills.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
                  <h4 className="font-bold text-sm text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" /> Écarts à combler prioritairement
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
                    {gapResult.missingSkills.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Formations & Simulations AEHS Recommandées pour devenir Recommandable
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {gapResult.recommendedAehsModules.map((mod, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                          {mod.title}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{mod.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateHub(mod.hubTarget || 'classroom')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1877F2] dark:text-[#4599FF] hover:underline"
                      >
                        Lancer ce module <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Accroche CV Optimisée
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 whitespace-pre-wrap">
                    {gapResult.tailoredCvSummary}
                  </p>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 pt-2">
                    Plan d’Action 7 Jours
                  </h4>
                  <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {gapResult.actionPlan7Days.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Brouillon Lettre de Motivation Conforme
                  </h4>
                  <div className="text-xs text-slate-700 dark:text-slate-300 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 whitespace-pre-wrap leading-relaxed">
                    {gapResult.coverLetterDraft}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'cv' && (
        <div className="space-y-4">
          <div className="flex justify-end no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
            >
              <Printer className="w-4 h-4" /> Imprimer / Exporter mon CV en PDF
            </button>
          </div>

          <div className="print-cv-target rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {life.learnerName}
                  {life.username && !life.isMinorProtected ? ` (@${life.username})` : ''}
                </h3>
                <p className="text-sm text-[#1877F2] dark:text-[#4599FF] font-medium">
                  {life.headline || `${currentStage.title} — Parcours Académie AEHS`}
                </p>
                <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1">
                  {life.location || 'Kinshasa / International'} · {life.bio || 'Apprenant engagé en gestion, finance et gouvernance.'}
                </p>
              </div>
              <div className="text-right tabular-nums text-xs text-[#65676B] dark:text-[#B0B3B8] space-y-1">
                <div>Cours validés : {life.completedCourseIds.length}</div>
                <div>Exercices réussis : {life.completedPracticeIds.length}</div>
                <div>Jurys oraux : {life.passedJuryStageIds.length}</div>
                <div>Heures estimées : {totalHours} h</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h4 className="font-bold text-sm text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-600" /> Compétences Prouvées
                </h4>
                <ul className="text-xs text-[#050505] dark:text-[#E4E6EB] space-y-1.5">
                  <li>Langage & Communication : {life.skills.langage}/100</li>
                  <li>Logique & Méthodes Quantitatives : {life.skills.logique}/100</li>
                  <li>Économie, Finance & SYSCOHADA : {life.skills.economie}/100</li>
                  <li>Leadership & Gouvernance : {life.skills.social}/100</li>
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-sm text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#1877F2] dark:text-[#4599FF]" /> Expérience en Entreprises Simulées
                </h4>
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {(() => {
                    const count = Object.keys(life.enterprisePortfolio || { default: life.enterprise }).length;
                    return (
                      <>
                        Portefeuille de {formatFrenchCount(count, 'entreprise gérée', 'entreprises gérées')}, incluant{' '}
                      </>
                    );
                  })()}
                  <strong>{life.enterprise.companyName}</strong> ({life.enterprise.sector}) — Score conformité fiscale :{' '}
                  {life.enterprise.taxComplianceScore}/100.
                </p>
              </div>
            </div>

            {completedCourseNames.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Matières Maîtrisées & Validées
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {completedCourseNames.slice(0, 24).join(' · ')}
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Document de synthèse généré exclusivement par l’Académie AEHS (plateforme éducative privée et indépendante, sans valeur de diplôme d’État).
            </div>
          </div>
        </div>
      )}

      {activeTab === 'assessment' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#1877F2] dark:text-[#4599FF]">
                  Standards Internationaux · Consulting, Big 4 & Direction Financière
                </div>
                <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">
                  Assessment Center International (FR / EN)
                </h3>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums text-[#1877F2] dark:text-[#4599FF]">
                {
                  INTERNATIONAL_ASSESSMENT_DRILLS.filter(
                    (d) =>
                      assessmentChecked[d.id] &&
                      assessmentAnswers[d.id] === d.correctIndex
                  ).length
                }{' '}
                / {INTERNATIONAL_ASSESSMENT_DRILLS.length} validés
              </span>
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] leading-relaxed">
              Entraînez-vous aux tests techniques exigés par les cabinets internationaux, banques d’affaires, Big 4 et directions générales : Working Capital, Quality of Earnings (SYSCOHADA ↔ IFRS) et covenants bilingues.
            </p>
          </div>

          <div className="space-y-4">
            {INTERNATIONAL_ASSESSMENT_DRILLS.map((drill) => {
              const selectedIdx = assessmentAnswers[drill.id];
              const isChecked = Boolean(assessmentChecked[drill.id]);
              const isCorrect = isChecked && selectedIdx === drill.correctIndex;
              return (
                <div
                  key={drill.id}
                  className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-5 space-y-3"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#1877F2] dark:text-[#4599FF]">
                      {drill.track}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-[#050505] dark:text-[#E4E6EB]">
                      {drill.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#050505] dark:text-[#E4E6EB] leading-relaxed pt-1">
                      {drill.prompt}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {drill.options.map((opt, idx) => {
                      const isChosen = selectedIdx === idx;
                      const isRightOpt = idx === drill.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isChecked}
                          onClick={() =>
                            setAssessmentAnswers((prev) => ({ ...prev, [drill.id]: idx }))
                          }
                          className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                            isChecked
                              ? isRightOpt
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-950 dark:text-emerald-100 font-semibold'
                                : isChosen
                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-900 dark:text-rose-200'
                                : 'bg-[#F0F2F5]/60 dark:bg-[#18191A] border-[#CED0D4] dark:border-[#3E4042] opacity-70'
                              : isChosen
                              ? 'bg-[#E7F3FF] dark:bg-[#263951] border-[#1877F2] text-[#050505] dark:text-[#E4E6EB] font-semibold cursor-pointer'
                              : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] border-[#CED0D4] dark:border-[#3E4042] text-[#050505] dark:text-[#E4E6EB] hover:border-[#1877F2] cursor-pointer'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {!isChecked ? (
                    <button
                      type="button"
                      disabled={selectedIdx === undefined}
                      onClick={() =>
                        setAssessmentChecked((prev) => ({ ...prev, [drill.id]: true }))
                      }
                      className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                    >
                      Valider l’épreuve technique
                    </button>
                  ) : (
                    <div
                      className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                        isCorrect
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                      }`}
                    >
                      <div className="font-bold mb-1">
                        {isCorrect ? 'Réussite — Niveau Cabinet International ✓' : 'Correction technique'}
                      </div>
                      <p>{drill.resolution}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'roles_reversibles' && (
        <div className="rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-6 space-y-5 text-xs">
          <div>
            <div className="text-xs font-bold text-[#1877F2] dark:text-[#4599FF]">
              Chapitre 15 · Carrières Réversibles, Mentorat &amp; Acquis Historiques Immuables
            </div>
            <h3 className="text-lg font-bold text-[#050505] dark:text-[#E4E6EB] mt-0.5">
              Statuts Actifs Fondés sur les Preuves (Actif · À réévaluer · Probation · Suspendu · Rétrogradé · Révoqué)
            </h3>
            <p className="text-[#65676B] dark:text-[#B0B3B8]">
              Les fonctions actives (apprenant avancé, expert, chercheur, innovateur, mentor, formateur, contributeur) sont réévaluables, mais vos diplômes et réussites historiques authentiquement acquis restent intégralement protégés et jamais effacés (Ch. 15.3).
            </p>
          </div>

          {roleMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-200">
              {roleMsg}
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setRoleMsg(null);
              const token = onRequestIdToken ? await onRequestIdToken() : null;
              if (!token) {
                setRoleMsg('Connectez-vous avec Google pour demander un rôle actif AEHS.');
                return;
              }
              const r = await fetch('/api/careers/apply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({
                  roleTitle: selectedRoleTitle,
                  learnerName: life.learnerName,
                  evidenceSummary: roleEvidence.trim(),
                  historicalTitles: [
                    `${currentStage.milestoneTitle} (${currentStage.title})`,
                    `${life.completedCourseIds.length} cours validés`,
                  ],
                }),
              });
              const d = await r.json();
              if (r.ok && d.success) {
                setRoleEvidence('');
                setRoleMsg(`Statut actif « ${d.assignment.roleTitle} » enregistré avec préservation de vos acquis historiques.`);
                await loadReversibleRoles();
              } else {
                setRoleMsg(d.error || 'Demande refusée.');
              }
            }}
            className="p-4 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={selectedRoleTitle}
                onChange={(e) => setSelectedRoleTitle(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
              >
                <option value="apprenant_avance">Apprenant avancé</option>
                <option value="expert">Expert en développement</option>
                <option value="chercheur">Chercheur</option>
                <option value="innovateur">Innovateur</option>
                <option value="mentor">Mentor</option>
                <option value="formateur">Formateur</option>
                <option value="contributeur">Contributeur scientifique &amp; professionnel</option>
              </select>
              <input
                type="text"
                required
                minLength={15}
                placeholder="Preuves vérifiables de compétences / réalisations (≥ 15 car.)"
                value={roleEvidence}
                onChange={(e) => setRoleEvidence(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white dark:bg-[#242526] border border-[#CED0D4] dark:border-[#3E4042]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1877F2] text-white font-bold cursor-pointer"
            >
              Activer ce rôle fondé sur les preuves
            </button>
          </form>

          <div className="space-y-2.5">
            <div className="font-bold text-sm">Mes rôles actifs &amp; acquis historiques ({careerRoles.length})</div>
            {careerRoles.map((cr) => (
              <div
                key={cr.id}
                className="p-3.5 rounded-xl bg-[#F0F2F5] dark:bg-[#18191A] border border-[#CED0D4] dark:border-[#3E4042] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{cr.roleTitle}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-bold text-[10px]">
                    Statut actif : {cr.status}
                  </span>
                </div>
                <div className="text-[#65676B] dark:text-[#B0B3B8]">{cr.evidenceSummary}</div>
                <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                  Acquis historiques immuables ({(cr.historicalAcquis || []).length}) :{' '}
                  {(cr.historicalAcquis || []).map((a: any) => a.title).join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <LaborMarketRadarPanel />
    </div>
  );
};
