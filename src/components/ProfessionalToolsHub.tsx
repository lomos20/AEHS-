import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calculator,
  FileText,
  DollarSign,
  TrendingUp,
  ShieldAlert,
  Download,
  Briefcase,
  CheckCircle2,
  Search,
  Copy,
  ArrowRight,
  Sparkles,
  RefreshCw,
  Building2,
  PieChart,
  FileSpreadsheet,
  X,
  ShieldCheck,
  ExternalLink,
  Monitor,
} from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { formatFrenchCount } from '../utils/frenchGrammar';
import {
  SYSCOHADA_CLASS_LABELS,
  SYSCOHADA_REVISED_ACCOUNTS,
  SyscohadaClassNumber,
} from '../data/syscohadaPlanComptable';
import {
  auditFiscalRatesAgainstRegistry,
  getRegulatorySourceById,
} from '../data/rdcOhadaRegistry';
import { OfficeAndEnglishLab } from './OfficeAndEnglishLab';
import { SoftwareSupplyChainPanel } from './SoftwareSupplyChainPanel';
import { ScratchpadCalculator } from './ScratchpadCalculator';
import { exportSyscohadaPdf } from '../utils/syscohadaPdf';
import { RdcTaxAndZlecafSimulator } from './RdcTaxAndZlecafSimulator';
import { LoadingSkeleton } from './LoadingSkeleton';
import { lazyWithRetry } from '../utils/lazyWithRetry';

const BusinessAcademyHub = lazyWithRetry(() =>
  import('./BusinessAcademyHub').then((m) => ({ default: m.BusinessAcademyHub }))
);

const TrainingCenterHub = lazyWithRetry(() =>
  import('./TrainingCenterHub').then((m) => ({ default: m.TrainingCenterHub }))
);

interface LegalModelDoc {
  id: string;
  title: string;
  desc: string;
  tag: string;
  keyAlerts: string[];
  annotatedTemplate: string;
}

const LEGAL_MODELS: LegalModelDoc[] = [
  {
    id: 'sarl_syscohada',
    title: 'Statuts de SARL (SYSCOHADA)',
    desc: 'Modèle type de constitution de société à responsabilité limitée avec répartition des parts sociales et clauses d’agrément.',
    tag: 'Droit des Affaires',
    keyAlerts: [
      'Capital social librement fixé (ou minimum national en vigueur), divisé en parts sociales égales.',
      'Clause d’agrément obligatoire (majorité des associés représentant au moins les 3/4 des parts) pour toute cession à un tiers (Art. 319 AUSCGIE).',
      'Immatriculation obligatoire au RCCM + Identification Nationale + NIF DGI avant tout début d’exploitation.',
    ],
    annotatedTemplate: `STATUTS CONSTITUTIFS — [DENOMINATION SOCIALE] SARL\n\nArticle 1 – Forme : Société à Responsabilité Limitée régie par l’Acte Uniforme OHADA (AUSCGIE).\nArticle 2 – Objet social : [Activité principale : Commerce / Conseil / Industrie], et toutes opérations connexes.\nArticle 3 – Siège social : [Adresse complète, Commune, Ville].\nArticle 4 – Durée : 99 ans à compter de l’immatriculation au RCCM.\nArticle 5 – Capital social : Fixé à [Montant] CDF, divisé en [N] parts sociales de [Valeur nominale] CDF chacune, entièrement souscrites et libérées.\nArticle 6 – Gérance : Nommée pour [durée] par décision ordinaire ; le gérant engage la société vis-à-vis des tiers dans la limite de l’objet social.\nArticle 7 – Exercice social : Du 1er janvier au 31 décembre (états financiers annuels SYSCOHADA révisé).\n\n[Annotation Mentor : Toujours annexer le procès-verbal de dépôt de fonds en banque et la déclaration de régularité.]`,
  },
  {
    id: 'contrat_travail',
    title: 'Contrat de Travail CDI / CDD',
    desc: 'Contrat conforme au Code du Travail, incluant la période d’essai, la rémunération, la clause de non-concurrence et le préavis.',
    tag: 'Droit Social & GRH',
    keyAlerts: [
      'Tout CDD ne peut excéder 2 ans et ne peut être renouvelé plus d’une fois sous peine de requalification automatique en CDI.',
      'Période d’essai strictement plafonnée (1 mois ouvrier/employé, jusqu’à 6 mois cadre) et écrite dès la signature.',
      'Mention obligatoire de la rémunération brute, de l’affiliation CNSS et des retenues légales (IPR).',
    ],
    annotatedTemplate: `CONTRAT DE TRAVAIL À DURÉE [INDÉTERMINÉE / DÉTERMINÉE]\n\nEntre l’Employeur : [Raison Sociale], représenté par [Nom & Fonction],\nEt le Travailleur : [Nom complet], résidant à [Adresse].\n\nArticle 1 – Engagement & Poste : Engagé(e) en qualité de [Intitulé exact du poste], classification [Catégorie professionnelle].\nArticle 2 – Période d’essai : Fixée à [X] mois, renouvelable une seule fois par accord écrit.\nArticle 3 – Rémunération : Salaire de base mensuel brut de [Montant] CDF + indemnités légales (transport, logement).\nArticle 4 – Obligations & Confidentialité : Respect du règlement intérieur, secret professionnel et loyauté.\nArticle 5 – Sécurité sociale : Affiliation immédiate à la CNSS et retenue fiscale IPR à la source.\n\n[Annotation Mentor : Faire viser le contrat par l’Inspection du Travail / ONEM pour sa pleine opposabilité.]`,
  },
  {
    id: 'bail_commercial',
    title: 'Bail Commercial & Professionnel',
    desc: 'Contrat de location de locaux d’exploitation, durée de 3-6-9 ans, révision du loyer et destination des locaux.',
    tag: 'Droit Immobilier',
    keyAlerts: [
      'Droit au renouvellement acquis au preneur après 2 années d’exploitation effective conforme au bail (AUDCG OHADA Art. 123).',
      'Interdiction de modifier la destination des lieux ou de sous-louer sans accord écrit du bailleur.',
      'Enregistrement fiscal du bail et retenue locative à respecter pour sécuriser la déductibilité comptable (compte 622).',
    ],
    annotatedTemplate: `BAIL À USAGE PROFESSIONNEL (ACTE UNIFORME OHADA AUDCG)\n\nEntre le Bailleur : [Nom / Société],\nEt le Preneur : [Raison Sociale SARL/SA], immatriculée au RCCM sous [N°].\n\nArticle 1 – Désignation des locaux : [Adresse, superficie, état des lieux contradictoire annexé].\nArticle 2 – Destination : Activité exclusive de [Nature commerciale / bureaux].\nArticle 3 – Durée : [3 / 6 / 9] années à compter du [Date], avec droit au renouvellement selon l’AUDCG.\nArticle 4 – Loyer & Caution : Loyer mensuel de [Montant], payable le [Jour], assorti d’un dépôt de garantie de [X] mois (compte 275).\nArticle 5 – Révision & Résiliation : Préavis de 6 mois par acte extrajudiciaire avant expiration.\n\n[Annotation Mentor : Comptabilisez la caution versée au débit du compte 275 « Dépôts et cautionnements versés » et non en charge.]`,
  },
];

export type ProfessionalToolTab =
  | 'training_center'
  | 'plan_comptable'
  | 'paie'
  | 'fiscalite_rdc'
  | 'business_academy'
  | 'rapprochement'
  | 'calc_financiere'
  | 'modeles_juridiques'
  | 'metiers'
  | 'suite_office_en'
  | 'supply_chain';

interface ProfessionalToolsHubProps {
  life: VirtualLifeState;
  initialToolTab?: ProfessionalToolTab;
  founderUnlimited?: boolean;
}

export const ProfessionalToolsHub: React.FC<ProfessionalToolsHubProps> = ({
  life,
  initialToolTab,
  founderUnlimited = false,
}) => {
  const [activeToolTab, setActiveToolTab] = useState<ProfessionalToolTab>(
    initialToolTab || 'training_center'
  );

  useEffect(() => {
    if (initialToolTab) {
      setActiveToolTab(initialToolTab);
    }
  }, [initialToolTab]);

  // Plan Comptable State
  const [pcRef, setPcRef] = useState<'syscohada' | 'pcg'>('syscohada');
  const [pcSearch, setPcSearch] = useState('');
  const [pcClassFilter, setPcClassFilter] = useState<'ALL' | SyscohadaClassNumber>('ALL');
  const [pcReformOnly, setPcReformOnly] = useState(false);
  const [pcPage, setPcPage] = useState(1);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);

  // Financial Calculator State
  const [calcType, setCalcType] = useState<'van_tri' | 'seuil' | 'emprunt'>('van_tri');
  const [investInit, setInvestInit] = useState(15000000);
  const [cashFlows, setCashFlows] = useState('5000000, 6000000, 7000000, 8000000');
  const [discountRate, setDiscountRate] = useState(10); // %

  const [fixedCosts, setFixedCosts] = useState(12000000);
  const [unitPrice, setUnitPrice] = useState(50000);
  const [unitVarCost, setUnitVarCost] = useState(30000);

  const [loanCapital, setLoanCapital] = useState(30000000);
  const [loanRate, setLoanRate] = useState(12); // % annual
  const [loanYears, setLoanYears] = useState(5);

  // Payroll state
  const [baseSalary, setBaseSalary] = useState(450000);
  const [overtimeHours, setOvertimeHours] = useState(10);
  const [allowances, setAllowances] = useState(75000);

  // Legal models viewer modal state
  const [activeLegalModel, setActiveLegalModel] = useState<LegalModelDoc | null>(null);
  const [copiedLegalId, setCopiedLegalId] = useState<string | null>(null);

  // Dynamic career readiness scores derived from real learner state
  const testedSectorsCount = Object.keys(life.enterprisePortfolio || {}).length || 1;
  const completedCoursesCount = life.completedCourseIds.length;
  const completedPracticesCount = life.completedPracticeIds.length;
  const clampScore = (val: number) => Math.max(5, Math.min(100, Math.round(val)));

  const careerRolesData = [
    {
      role: 'Assistant Comptable & Fiscal',
      progress: clampScore(
        life.skills.economie * 0.55 +
          life.skills.logique * 0.25 +
          Math.min(20, completedPracticesCount * 4 + testedSectorsCount * 3)
      ),
      desc: 'Saisie des factures, rapprochement bancaire, déclarations TVA & IPR.',
    },
    {
      role: 'Contrôleur de Gestion',
      progress: clampScore(
        life.skills.logique * 0.45 +
          life.skills.economie * 0.4 +
          Math.min(15, completedCoursesCount * 2 + testedSectorsCount * 3)
      ),
      desc: 'Analyse des écarts budgétaires, calcul des coûts de revient, tableaux de bord.',
    },
    {
      role: 'Auditeur Junior',
      progress: clampScore(
        life.skills.logique * 0.4 +
          life.skills.social * 0.35 +
          life.skills.economie * 0.15 +
          Math.min(10, testedSectorsCount * 2)
      ),
      desc: 'Contrôle interne, révision des comptes, respect des procédures SYSCOHADA.',
    },
    {
      role: 'Chargé des Ressources Humaines & Paie',
      progress: clampScore(
        life.skills.social * 0.5 +
          life.skills.langage * 0.3 +
          Math.min(20, completedCoursesCount * 2 + testedSectorsCount * 2)
      ),
      desc: 'Bulletins de paie, déclarations CNSS, gestion des contrats et contentieux.',
    },
    {
      role: 'Analyste Financier & Trésorier',
      progress: clampScore(
        life.skills.economie * 0.5 +
          life.skills.logique * 0.35 +
          Math.min(15, testedSectorsCount * 3 + completedPracticesCount * 2)
      ),
      desc: 'Plans de trésorerie, calcul de VAN/TRI, évaluation de projets d’investissement.',
    },
  ].map((item) => ({
    ...item,
    badge:
      item.progress >= 80
        ? 'Niveau Confirmé'
        : item.progress >= 55
        ? 'Maîtrise Avancée'
        : 'En progression',
  }));

  const pcgComparisonAccounts = [
    { code: '101', name: 'Capital social (PCG France / SYSCOHADA)', class: 'Classe 1 — Capitaux propres', note: 'Équivalent direct SYSCOHADA 101' },
    { code: '164', name: 'Emprunts auprès des établissements de crédit (PCG)', class: 'Classe 1 — Dettes financières', note: 'SYSCOHADA utilise le compte 162' },
    { code: '211', name: 'Terrains (PCG)', class: 'Classe 2 — Immobilisations', note: 'SYSCOHADA utilise la série 22 (221–229)' },
    { code: '215', name: 'Installations techniques, matériel (PCG)', class: 'Classe 2 — Immobilisations', note: 'SYSCOHADA utilise 234 & 241' },
    { code: '37', name: 'Stocks de marchandises (PCG)', class: 'Classe 3 — Stocks', note: 'SYSCOHADA utilise le compte 31 / 311' },
    { code: '401', name: 'Fournisseurs (PCG & SYSCOHADA)', class: 'Classe 4 — Tiers', note: 'Identique dans les deux référentiels (SYSCOHADA ajoute 404 pour immo courantes)' },
    { code: '411', name: 'Clients (PCG & SYSCOHADA)', class: 'Classe 4 — Tiers', note: 'Identique (SYSCOHADA ajoute 413 valeurs impayées)' },
    { code: '4457', name: 'TVA collectée (PCG)', class: 'Classe 4 — État', note: 'SYSCOHADA utilise 443 (État, TVA facturée)' },
    { code: '4456', name: 'TVA déductible (PCG)', class: 'Classe 4 — État', note: 'SYSCOHADA utilise 445 (État, TVA récupérable)' },
    { code: '512', name: 'Banques (PCG)', class: 'Classe 5 — Financiers', note: 'SYSCOHADA utilise 521 (Banques locales) et 55x (Monnaie électronique)' },
    { code: '53', name: 'Caisse (PCG)', class: 'Classe 5 — Financiers', note: 'SYSCOHADA utilise 57 / 571' },
    { code: '607', name: 'Achats de marchandises (PCG)', class: 'Classe 6 — Charges', note: 'SYSCOHADA utilise 601' },
    { code: '641', name: 'Rémunérations du personnel (PCG)', class: 'Classe 6 — Charges', note: 'SYSCOHADA utilise 661' },
    { code: '707', name: 'Ventes de marchandises (PCG)', class: 'Classe 7 — Produits', note: 'SYSCOHADA utilise 701 (7015 sur internet)' },
    { code: '706', name: 'Prestations de services (PCG & SYSCOHADA)', class: 'Classe 7 — Produits', note: 'Identique (SYSCOHADA ajoute 7065 sur internet)' },
  ];

  const qSearch = pcSearch.trim().toLowerCase();
  const filteredSyscohadaAccounts = SYSCOHADA_REVISED_ACCOUNTS.filter((acc) => {
    if (pcClassFilter !== 'ALL' && acc.classNumber !== pcClassFilter) return false;
    if (pcReformOnly && !acc.isReform2018) return false;
    if (!qSearch) return true;
    return (
      acc.code.toLowerCase().includes(qSearch) ||
      acc.label.toLowerCase().includes(qSearch) ||
      acc.classe.toLowerCase().includes(qSearch) ||
      acc.nature.toLowerCase().includes(qSearch) ||
      (acc.reformNote ? acc.reformNote.toLowerCase().includes(qSearch) : false)
    );
  });

  const filteredPcgAccounts = pcgComparisonAccounts.filter(
    (acc) =>
      !qSearch ||
      acc.code.includes(qSearch) ||
      acc.name.toLowerCase().includes(qSearch) ||
      acc.class.toLowerCase().includes(qSearch) ||
      acc.note.toLowerCase().includes(qSearch)
  );

  const PAGE_SIZE = 50;
  const totalPages = Math.max(1, Math.ceil(filteredSyscohadaAccounts.length / PAGE_SIZE));
  const safePcPage = Math.min(pcPage, totalPages);
  const paginatedSyscohada = filteredSyscohadaAccounts.slice(
    (safePcPage - 1) * PAGE_SIZE,
    safePcPage * PAGE_SIZE
  );

  const handleCopyAccount = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedAccount(code);
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  // Calculations for Financial Calculator
  const cfArray = cashFlows
    .split(',')
    .map((s) => parseFloat(s.trim()))
    .filter(Number.isFinite);

  const calculatedVAN = cfArray.reduce((acc, cf, idx) => {
    return acc + cf / Math.pow(1 + discountRate / 100, idx + 1);
  }, -investInit);

  const marginOnVar = unitPrice - unitVarCost;
  const tauxMarge = unitPrice > 0 ? marginOnVar / unitPrice : 0;
  const seuilRentabiliteValeur = tauxMarge > 0 ? fixedCosts / tauxMarge : 0;
  const seuilRentabiliteVolume = marginOnVar > 0 ? Math.round(fixedCosts / marginOnVar) : 0;

  const monthlyRate = loanRate / 100 / 12;
  const totalMonths = loanYears * 12;
  const monthlyAnnuity =
    monthlyRate > 0
      ? (loanCapital * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1)
      : loanCapital / totalMonths;

  // Payroll calculations audited against official RDC registry (CNSS 18% total: 5% employee + 13% employer; ONEM 0.2%)
  const hourlyRate = baseSalary / 165;
  const overtimePay = overtimeHours * hourlyRate * 1.5;
  const grossSalary = baseSalary + overtimePay + allowances;
  const employeeCns = grossSalary * 0.05; // 5% CNSS employee
  const employerCns = grossSalary * 0.13; // 13% CNSS employer
  const onemEmployer = grossSalary * 0.002; // 0.2% ONEM
  const employeeTax = grossSalary * 0.1; // IPR estimation
  const netSalary = grossSalary - employeeCns - employeeTax;
  const employerCost = grossSalary + employerCns + onemEmployer + grossSalary * 0.048; // +18% global charges incl. CNSS 13% & ONEM 0.2%

  const payrollRegistryAudit = auditFiscalRatesAgainstRegistry({
    tvaRatePct: 16,
    ibpRatePct: 30,
    cnssTotalPct: 18,
    onemEmployerPct: 0.2,
  });
  const cnssSource = getRegulatorySourceById('rdc_cnss_regime_general_2016');
  const onemSource = getRegulatorySourceById('rdc_code_travail_onem_inpp');
  const audcifSource = getRegulatorySourceById('ohada_audcif_syscohada_2017');

  const exportCsv = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-8">
      {/* Compact Header */}
      <div className="bg-white dark:bg-[#111927] rounded-xl p-4 sm:p-6 border border-[#D9E1EC] dark:border-[#243146] space-y-1.5 shadow-xs">
        <div className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">
          Centre d’Expertise · Outils Professionnels Académie AEHS
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] font-display">
          Boîte à Outils de l’Expert & Pratique Métier
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
          Plans comptables SYSCOHADA/PCG, calculatrices financières (VAN, TRI, Seuil), paie, rapprochement bancaire et modèles juridiques annotés.
        </p>
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200">
          <strong>Cadre pédagogique &amp; vérification réglementaire (Ch. 18.1 &amp; 20.3) :</strong> ces outils ne remplacent pas un conseil comptable, fiscal ou juridique personnalisé ; tout taux social/fiscal RDC-OHADA doit être vérifié à sa source et date d’effet avant application réelle.
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-[#111927] p-2 rounded-xl border border-[#D9E1EC] dark:border-[#243146] shadow-xs">
        {[
          { id: 'training_center', label: 'Centre de Formation A→Z', icon: Monitor },
          { id: 'plan_comptable', label: 'Plan Comptable (SYSCOHADA / PCG)', icon: BookOpen },
          { id: 'calc_financiere', label: 'Calculatrice Financière (VAN, TRI, Seuil)', icon: Calculator },
          { id: 'paie', label: 'Atelier de Paie & GRH', icon: Briefcase },
          { id: 'fiscalite_rdc', label: 'Fiscalité & Social RDC (80)', icon: DollarSign },
          { id: 'business_academy', label: 'Pôle Économique & Pro (76–90)', icon: Building2 },
          { id: 'rapprochement', label: 'Rapprochement Bancaire & Trésorerie', icon: TrendingUp },
          { id: 'modeles_juridiques', label: 'Modèles Juridiques & Contrats', icon: FileText },
          { id: 'metiers', label: 'Suivi par Métier Visé & Emploi', icon: PieChart },
          { id: 'suite_office_en', label: 'Suite Bureautique & Anglais', icon: FileSpreadsheet },
          { id: 'supply_chain', label: 'Labo Sécurité SBOM', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeToolTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveToolTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:bg-[#EFF3F8] dark:hover:bg-[#182235] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Plan Comptable Interactif */}
      {activeToolTab === 'plan_comptable' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
                Plan Comptable Général SYSCOHADA Révisé (Classes 1 à 9)
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Nomenclature officielle complète AUDCIF ({SYSCOHADA_REVISED_ACCOUNTS.length} comptes) · En vigueur depuis {audcifSource?.effectiveDate || '2018-01-01'}.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-[#EFF3F8] dark:bg-[#182235] p-1 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPcRef('syscohada');
                  setPcPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  pcRef === 'syscohada'
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                SYSCOHADA ({SYSCOHADA_REVISED_ACCOUNTS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPcRef('pcg');
                  setPcPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  pcRef === 'pcg'
                    ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                Correspondance PCG
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-4 top-3.5" />
              <input
                type="text"
                value={pcSearch}
                onChange={(e) => {
                  setPcSearch(e.target.value);
                  setPcPage(1);
                }}
                placeholder="Rechercher par numéro (ex: 404, 413, 475, 55, 656, 7015) ou libellé..."
                className="w-full pl-11 pr-4 py-3 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
              />
            </div>

            {pcRef === 'syscohada' && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={String(pcClassFilter)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPcClassFilter(val === 'ALL' ? 'ALL' : (Number(val) as SyscohadaClassNumber));
                    setPcPage(1);
                  }}
                  className="min-h-[46px] px-3 py-2 bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="ALL">Toutes les classes (1 à 9)</option>
                  {([1, 2, 3, 4, 5, 6, 7, 8, 9] as SyscohadaClassNumber[]).map((num) => (
                    <option key={num} value={num}>
                      {SYSCOHADA_CLASS_LABELS[num]}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setPcReformOnly((v) => !v);
                    setPcPage(1);
                  }}
                  className={`min-h-[46px] px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    pcReformOnly
                      ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                      : 'bg-[#EFF3F8] dark:bg-[#182235] border-[#D9E1EC] dark:border-[#243146] text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  Nouveautés Réforme 2018
                </button>
              </div>
            )}
          </div>

          {pcRef === 'syscohada' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                <span className="font-mono tabular-nums">
                  {formatFrenchCount(filteredSyscohadaAccounts.length, 'compte affiché', 'comptes affichés')} · Page {safePcPage} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePcPage <= 1}
                    onClick={() => setPcPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 text-xs font-semibold cursor-pointer"
                  >
                    Précédent
                  </button>
                  <button
                    type="button"
                    disabled={safePcPage >= totalPages}
                    onClick={() => setPcPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 text-xs font-semibold cursor-pointer"
                  >
                    Suivant
                  </button>
                </div>
              </div>

              <div className="border border-[#D9E1EC] dark:border-[#243146] rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] uppercase tracking-wider">
                      <th className="py-3 px-4">Numéro</th>
                      <th className="py-3 px-4">Libellé du Compte</th>
                      <th className="py-3 px-4">Classe & Sens Normal</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146] text-sm">
                    {paginatedSyscohada.map((acc) => (
                      <tr key={acc.code} className="hover:bg-[#EFF3F8] dark:hover:bg-[#182235]/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8] align-top">
                          <div>{acc.code}</div>
                          {acc.isReform2018 && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-sans font-bold">
                              Réforme
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{acc.label}</div>
                          {(acc.reformNote || acc.example) && (
                            <div className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
                              {acc.reformNote || acc.example}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#475569] dark:text-[#94A3B8] align-top">
                          <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">Classe {acc.classNumber}</div>
                          <div>{acc.nature}</div>
                        </td>
                        <td className="py-3 px-4 text-right align-top">
                          <button
                            type="button"
                            onClick={() => handleCopyAccount(acc.code)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EBF3FA] dark:bg-[#162B44] hover:opacity-90 text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            {copiedAccount === acc.code ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Copié</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copier</span>
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {paginatedSyscohada.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                          Aucun compte SYSCOHADA révisé ne correspond à votre filtre.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="border border-[#D9E1EC] dark:border-[#243146] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF3F8] dark:bg-[#182235] border-b border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] uppercase tracking-wider">
                    <th className="py-3 px-4">Code PCG</th>
                    <th className="py-3 px-4">Libellé PCG</th>
                    <th className="py-3 px-4">Correspondance SYSCOHADA</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146] text-sm">
                  {filteredPcgAccounts.map((acc) => (
                    <tr key={acc.code} className="hover:bg-[#EFF3F8] dark:hover:bg-[#182235]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
                        {acc.code}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {acc.name}
                        <div className="text-xs text-[#475569] dark:text-[#94A3B8]">{acc.class}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] dark:text-[#94A3B8]">{acc.note}</td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopyAccount(acc.code)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#EBF3FA] dark:bg-[#162B44] hover:opacity-90 text-[#0F4C81] dark:text-[#38BDF8] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedAccount === acc.code ? 'Copié' : 'Copier'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {pcRef === 'syscohada' && totalPages > 1 ? (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={safePcPage <= 1}
                  onClick={() => setPcPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Page préc.
                </button>
                <span className="font-mono px-2 tabular-nums">
                  {safePcPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePcPage >= totalPages}
                  onClick={() => setPcPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] disabled:opacity-40 font-semibold cursor-pointer"
                >
                  Page suiv.
                </button>
              </div>
            ) : (
              <div />
            )}

            <div className="flex flex-wrap items-center gap-2">
              {pcRef === 'syscohada' && (
                <button
                  type="button"
                  onClick={() =>
                    exportSyscohadaPdf(
                      filteredSyscohadaAccounts,
                      'SYSCOHADA Révisé (Classes 1 à 9)'
                    )
                  }
                  className="px-4 py-2 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-2 shadow-xs"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Exporter PDF (Design officiel)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'plan_comptable_syscohada_revise_complet.csv',
                    'Code,Libelle,Classe,Nature\n' +
                      filteredSyscohadaAccounts
                        .map((a) => `${a.code},"${a.label.replace(/"/g, '""')}","${a.classe}","${a.nature}"`)
                        .join('\n')
                  )
                }
                className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-2 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exporter CSV ({filteredSyscohadaAccounts.length} comptes)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Calculatrice Financière & Fiscale */}
      {activeToolTab === 'calc_financiere' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
                Calculatrice Financière & Fiscale Intégrée
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Calculez instantanément la VAN (Valeur Actuelle Nette), le Seuil de Rentabilité et les Annuités d'Emprunt.
              </p>
            </div>
            <div className="flex items-center gap-2 bg-[#EFF3F8] dark:bg-[#182235] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setCalcType('van_tri')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  calcType === 'van_tri' ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-xs' : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                VAN & Flux
              </button>
              <button
                type="button"
                onClick={() => setCalcType('seuil')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  calcType === 'seuil' ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-xs' : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                Seuil de Rentabilité
              </button>
              <button
                type="button"
                onClick={() => setCalcType('emprunt')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  calcType === 'emprunt' ? 'bg-[#EBF3FA] dark:bg-[#162B44] text-[#0F4C81] dark:text-[#38BDF8] shadow-xs' : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                Emprunt & Annuité
              </button>
            </div>
          </div>

          {calcType === 'van_tri' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Investissement Initial (I0 en CDF)
                  </label>
                  <input
                    type="number"
                    value={investInit}
                    onChange={(e) => setInvestInit(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Flux de trésorerie annuels (séparés par des virgules)
                  </label>
                  <input
                    type="text"
                    value={cashFlows}
                    onChange={(e) => setCashFlows(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Taux d'actualisation (%)
                  </label>
                  <input
                    type="number"
                    value={discountRate}
                    onChange={(e) => setDiscountRate(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div className="bg-[#0F4C81] dark:bg-[#162B44] text-white rounded-xl p-6 flex flex-col justify-between space-y-4 shadow-sm border border-[#0F4C81] dark:border-[#264366]">
                <div className="space-y-1">
                  <div className="text-xs text-blue-100 uppercase tracking-wider font-semibold">Résultat Financier</div>
                  <div className="text-2xl font-bold font-mono text-white">
                    {Math.round(calculatedVAN).toLocaleString()} CDF
                  </div>
                  <div className="text-xs text-blue-100">
                    {calculatedVAN > 0 ? 'Projet Rentable (VAN > 0)' : 'Projet Non Rentable (VAN < 0)'}
                  </div>
                </div>
                <div className="text-xs text-blue-50 border-t border-white/25 pt-3 leading-relaxed">
                  La Valeur Actuelle Nette (VAN) actualise l'ensemble des flux futurs générés par l'investissement au taux d'actualisation choisi.
                </div>
              </div>
            </div>
          )}

          {calcType === 'seuil' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Charges Fixes Totales (CF en CDF)
                  </label>
                  <input
                    type="number"
                    value={fixedCosts}
                    onChange={(e) => setFixedCosts(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Prix de Vente Unitaire (PV)
                  </label>
                  <input
                    type="number"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Coût Variable Unitaire (CVU)
                  </label>
                  <input
                    type="number"
                    value={unitVarCost}
                    onChange={(e) => setUnitVarCost(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div className="bg-emerald-700 text-white rounded-xl p-6 flex flex-col justify-between space-y-4 shadow-sm">
                <div className="space-y-3">
                  <div className="text-xs text-emerald-100 uppercase tracking-wider font-semibold">Seuil de Rentabilité</div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-white">
                      {Math.round(seuilRentabiliteValeur).toLocaleString()} CDF
                    </div>
                    <div className="text-xs text-emerald-100">Chiffre d'affaires critique</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold font-mono text-white">
                      {seuilRentabiliteVolume.toLocaleString()} unités
                    </div>
                    <div className="text-xs text-emerald-100">Volume minimal à vendre</div>
                  </div>
                </div>
                <div className="text-xs text-emerald-100 border-t border-white/25 pt-3 leading-relaxed">
                  Taux de marge sur coût variable : {(tauxMarge * 100).toFixed(1)}%.
                </div>
              </div>
            </div>
          )}

          {calcType === 'emprunt' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Capital Emprunté (CDF)
                  </label>
                  <input
                    type="number"
                    value={loanCapital}
                    onChange={(e) => setLoanCapital(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Taux d'intérêt annuel (%)
                  </label>
                  <input
                    type="number"
                    value={loanRate}
                    onChange={(e) => setLoanRate(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                    Durée en années
                  </label>
                  <input
                    type="number"
                    value={loanYears}
                    onChange={(e) => setLoanYears(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              <div className="bg-[#0F4C81] dark:bg-[#162B44] text-white rounded-xl p-6 flex flex-col justify-between space-y-4 shadow-sm border border-[#0F4C81] dark:border-[#264366]">
                <div className="space-y-3">
                  <div className="text-xs text-blue-100 uppercase tracking-wider font-semibold">Tableau d'Amortissement</div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-white">
                      {Math.round(monthlyAnnuity).toLocaleString()} CDF
                    </div>
                    <div className="text-xs text-blue-100">Mensualité constante</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold font-mono text-white">
                      {Math.round(monthlyAnnuity * totalMonths).toLocaleString()} CDF
                    </div>
                    <div className="text-xs text-blue-100">Coût total cumulé (Capital + Intérêts)</div>
                  </div>
                </div>
                <div className="text-xs text-blue-50 border-t border-white/25 pt-3 leading-relaxed">
                  Amortissement constant ou progressif selon les clauses bancaires.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Atelier de Paie & GRH */}
      {activeToolTab === 'paie' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
                Atelier de Paie & Déclarations Sociales (GRH · RDC)
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Calculez le bulletin de paie complet, les heures supplémentaires majorées, les cotisations CNSS (18 %) et la contribution ONEM (0,2 %).
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {payrollRegistryAudit.valid
                  ? `Barème audité RDC (${payrollRegistryAudit.verifiedSourceIds.length} textes officiels)`
                  : payrollRegistryAudit.issues[0]}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  Salaire de Base (CDF)
                </label>
                <input
                  type="number"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  Heures Supplémentaires (majoration 50%)
                </label>
                <input
                  type="number"
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1">
                  Primes & Indemnités imposables (CDF)
                </label>
                <input
                  type="number"
                  value={allowances}
                  onChange={(e) => setAllowances(Number(e.target.value) || 0)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 space-y-4 shadow-xs">
              <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#D9E1EC] dark:border-[#243146] pb-2">
                Bulletin de Paie Synthétique
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Salaire Brut Total :</span>
                  <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9]">{Math.round(grossSalary).toLocaleString()} CDF</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Cotisations Salariales (CNSS 5%) :</span>
                  <span className="font-mono text-rose-600">- {Math.round(employeeCns).toLocaleString()} CDF</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#475569] dark:text-[#94A3B8]">Impôt Professionnel (IPR estimé) :</span>
                  <span className="font-mono text-rose-600">- {Math.round(employeeTax).toLocaleString()} CDF</span>
                </div>
                <div className="border-t border-[#D9E1EC] dark:border-[#243146] pt-2 flex justify-between font-bold text-sm">
                  <span className="text-emerald-700 dark:text-emerald-400">Salaire Net à Payer :</span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">{Math.round(netSalary).toLocaleString()} CDF</span>
                </div>
                <div className="border-t border-[#D9E1EC] dark:border-[#243146] pt-2 flex justify-between text-[#475569] dark:text-[#94A3B8]">
                  <span>CNSS Employeur (13%) + ONEM (0,2%) + INPP :</span>
                  <span className="font-mono">{Math.round(employerCost).toLocaleString()} CDF</span>
                </div>
              </div>
              <div className="pt-2 border-t border-[#D9E1EC] dark:border-[#243146] flex flex-wrap gap-3 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                {cnssSource && (
                  <a href={cnssSource.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8] hover:underline">
                    <span>CNSS ({cnssSource.referenceNumber})</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {onemSource && (
                  <a href={onemSource.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0F4C81] dark:text-[#38BDF8] hover:underline">
                    <span>ONEM (0,2%)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Rapprochement Bancaire */}
      {activeToolTab === 'rapprochement' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-6 shadow-xs">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
              Rapprochement Bancaire & Trésorerie (Compte 521 / 512)
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Pointez les opérations entre le journal de banque et le relevé bancaire pour identifier les écarts (chèques non débités, virements en attente, agios).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">Comptes Internes (521 SYSCOHADA)</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2.5 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                  <span>Solde initial en comptabilité</span>
                  <span className="font-mono font-bold">12 450 000 CDF</span>
                </div>
                <div className="flex justify-between p-2.5 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                  <span>Règlements clients non encore pointés</span>
                  <span className="font-mono font-bold text-emerald-600">+ 2 100 000 CDF</span>
                </div>
                <div className="flex justify-between p-2.5 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                  <span>Chèques émis non encore présentés</span>
                  <span className="font-mono font-bold text-rose-600">- 850 000 CDF</span>
                </div>
              </div>
            </div>

            <div className="bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">Relevé Bancaire Reçu</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2.5 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                  <span>Solde final sur relevé bancaire</span>
                  <span className="font-mono font-bold">13 700 000 CDF</span>
                </div>
                <div className="flex justify-between p-2.5 bg-white dark:bg-[#111927] rounded-lg border border-[#D9E1EC] dark:border-[#243146]">
                  <span>Agios et frais de tenue de compte</span>
                  <span className="font-mono font-bold text-rose-600">- 50 000 CDF</span>
                </div>
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-emerald-900 dark:text-emerald-200 font-semibold text-center">
                  Écart Rapprochement : 0 CDF (Équilibré avec succès)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Modèles Juridiques */}
      {activeToolTab === 'modeles_juridiques' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-6 shadow-xs">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
              Bibliothèque de Modèles Juridiques & Contrats Annotés
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Explorez des contrats types conformes au droit OHADA et congolais avec annotations sur les clauses clés et les risques juridiques.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {LEGAL_MODELS.map((model) => (
              <div key={model.id} className="bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{model.tag}</div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{model.title}</h3>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{model.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLegalModel(model)}
                  className="w-full py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Consulter le modèle annoté
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Suivi par Métier Visé */}
      {activeToolTab === 'metiers' && (
        <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-5 sm:p-6 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] font-display">
                Suivi par Métier Visé & Préparation Stage & Emploi
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                Scores calculés en temps réel selon vos compétences validées, cas pratiques réussis et secteurs testés ({testedSectorsCount} secteur{testedSectorsCount > 1 ? 's' : ''} exploré{testedSectorsCount > 1 ? 's' : ''}).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {careerRolesData.map((m, idx) => (
              <div key={idx} className="bg-[#EFF3F8] dark:bg-[#182235] p-5 rounded-xl border border-[#D9E1EC] dark:border-[#243146] space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-[#0F4C81] dark:text-[#38BDF8]">{m.badge}</span>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">{m.progress}%</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{m.role}</h3>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">{m.desc}</p>
                </div>
                <div className="w-full bg-[#D9E1EC] dark:bg-[#243146] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#0F4C81] dark:bg-[#38BDF8] h-full rounded-full transition-all" style={{ width: `${m.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legal Model Viewer Modal */}
      {activeLegalModel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-[#D9E1EC] dark:border-[#243146] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#0F4C81] dark:text-[#38BDF8]">
                  {activeLegalModel.tag} · Modèle Annoté OHADA
                </div>
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeLegalModel.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalModel(null)}
                aria-label="Fermer"
                className="p-2 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] rounded-lg hover:bg-[#EFF3F8] dark:hover:bg-[#182235] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  <span>Points de vigilance juridique & fiscale</span>
                </div>
                <ul className="space-y-1.5 text-xs text-amber-950 dark:text-amber-100">
                  {activeLegalModel.keyAlerts.map((al, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono font-bold text-amber-700 dark:text-amber-400">{i + 1}.</span>
                      <span>{al}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Texte du modèle prêt à adapter :
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl p-4 text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                  {activeLegalModel.annotatedTemplate}
                </pre>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#D9E1EC] dark:border-[#243146] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(activeLegalModel.annotatedTemplate);
                  setCopiedLegalId(activeLegalModel.id);
                  setTimeout(() => setCopiedLegalId(null), 2000);
                }}
                className="px-4 py-2 bg-[#0F4C81] hover:bg-[#0B3B66] dark:bg-[#38BDF8] dark:hover:bg-[#0EA5E9] text-white dark:text-[#0B111B] text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedLegalId === activeLegalModel.id ? 'Modèle copié !' : 'Copier le modèle'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveLegalModel(null)}
                className="px-4 py-2 bg-[#EFF3F8] dark:bg-[#182235] hover:bg-[#D9E1EC] dark:hover:bg-[#243146] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold rounded-lg cursor-pointer"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {activeToolTab === 'training_center' && (
        <React.Suspense fallback={<LoadingSkeleton compact label="Chargement du Centre de Formation A→Z..." />}>
          <TrainingCenterHub life={life} founderUnlimited={founderUnlimited} />
        </React.Suspense>
      )}

      {activeToolTab === 'fiscalite_rdc' && (
        <RdcTaxAndZlecafSimulator />
      )}

      {activeToolTab === 'business_academy' && (
        <React.Suspense fallback={<LoadingSkeleton compact label="Chargement de la Business Academy..." />}>
          <BusinessAcademyHub />
        </React.Suspense>
      )}

      {activeToolTab === 'suite_office_en' && (
        <div className="space-y-4">
          <OfficeAndEnglishLab />
          <ScratchpadCalculator sessionTag="Suite Bureautique & Finance" />
        </div>
      )}

      {activeToolTab === 'supply_chain' && (
        <div className="space-y-4">
          <SoftwareSupplyChainPanel />
          <ScratchpadCalculator sessionTag="Audit & Sécurité" />
        </div>
      )}
    </div>
  );
};
