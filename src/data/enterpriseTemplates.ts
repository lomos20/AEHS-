import { EnterpriseSimState } from '../types/virtualLife';

export interface SectorDecisionOption {
  id: string;
  title: string;
  category: string;
  description: string;
  costNowCdf: number;
  revenueDeltaCdf: number;
  fixedCostDeltaCdf: number;
  debtDeltaCdf: number;
  employeesDelta: number;
  taxDelta: number;
  reputationDelta: number;
  pedagogicalLesson: string;
}

export interface SectorMacroEvent {
  label: string;
  cashDelta: number;
  taxPenaltyThreshold: number;
}

export interface EnterpriseTemplate {
  id: string;
  shortLabel: string;
  sectorTag: string;
  companyName: string;
  sector: string;
  sectorSummary: string;
  businessModel: string;
  keyRisks: string[];
  possibleEmployeeRoles: string[];
  initialState: Omit<EnterpriseSimState, 'companyName' | 'sector' | 'templateId' | 'employeeRole'>;
  sectorDecisions: SectorDecisionOption[];
  sectorEvents: SectorMacroEvent[];
}

export const ENTERPRISE_TEMPLATES: EnterpriseTemplate[] = [
  {
    id: 'commerce_distrib',
    shortLabel: 'Commerce & Distribution',
    sectorTag: 'Négoce & Grande Distribution',
    companyName: 'Kinshasa Distribution & Négoce SARL',
    sector: 'Commerce, Import-Export & Grande Distribution',
    sectorSummary:
      'Entreprise à forte rotation de stocks et marges commerciales serrées. La survie dépend du contrôle du BFR, du crédit fournisseur et de la TVA collectée.',
    businessModel:
      'Achat en gros (import et fournisseurs locaux), stockage en entrepôt et revente aux détaillants et supermarchés avec délai client de 30 jours.',
    keyRisks: [
      'Rupture de stock sur les produits phares ou invendus périmés',
      'Tension de trésorerie si les créances clients dépassent les délais fournisseurs',
      'Erreurs de facturation TVA (16 %) lors des contrôles DGI',
    ],
    possibleEmployeeRoles: [
      'Comptable Clients & Fournisseurs',
      'Contrôleur de Gestion Stock & Marge',
      'Responsable Achats & Approvisionnement',
      'Directeur Commercial B2B',
    ],
    initialState: {
      month: 1,
      cashCdf: 12000000,
      equityCdf: 15000000,
      debtCdf: 3000000,
      monthlyRevenueCdf: 8500000,
      monthlyCostCdf: 6900000,
      employeesCount: 8,
      taxComplianceScore: 88,
      reputationScore: 74,
      lastEventSummary:
        'Dépôt approvisionné pour le mois. Veillez à l’équilibre entre rotation des stocks et encaissements clients.',
    },
    sectorDecisions: [
      {
        id: 'negocier_delai_fournisseur',
        title: 'Renégocier le Crédit Fournisseur (+15 jours) & Lots',
        category: 'Gestion du BFR & Achats',
        description:
          'Obtenez des remises sur volume (-5 % sur le coût d’achat) et allongez vos délais de règlement fournisseurs pour libérer de la trésorerie immédiate.',
        costNowCdf: 400000,
        revenueDeltaCdf: 350000,
        fixedCostDeltaCdf: -380000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 1,
        reputationDelta: 3,
        pedagogicalLesson:
          'En distribution, allonger le délai fournisseur réduit le BFR et améliore mécaniquement la trésorerie nette sans emprunt bancaire.',
      },
      {
        id: 'campagne_promo_rotation',
        title: 'Déstockage Ciblé & Promotion Grande Surface',
        category: 'Commercial & Rotation Stocks',
        description:
          'Accélérez la sortie des stocks dormants via des packs promotionnels : forte hausse du chiffre d’affaires mais effort marketing initial.',
        costNowCdf: 1100000,
        revenueDeltaCdf: 1450000,
        fixedCostDeltaCdf: 320000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 0,
        reputationDelta: 5,
        pedagogicalLesson:
          'Transformer un stock dormant en cash vaut souvent mieux qu’une marge théorique élevée sur un produit qui ne tourne pas.',
      },
      {
        id: 'audit_caisse_tva',
        title: 'Audit de Caisse, Inventaire & Déclaration TVA (16 %)',
        category: 'Comptabilité & Fiscalité DGI',
        description:
          'Rapprochez l’inventaire physique du stock comptable (classe 3) et sécurisez la TVA collectée/déductible.',
        costNowCdf: 750000,
        revenueDeltaCdf: 100000,
        fixedCostDeltaCdf: 50000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 9,
        reputationDelta: 4,
        pedagogicalLesson:
          'Dans le négoce, la démarque inconnue et les factures sans NIF fournisseur font exploser les redressements fiscaux.',
      },
    ],
    sectorEvents: [
      {
        label: 'Forte demande saisonnière : hausse exceptionnelle des ventes au comptant (+700 000 CDF).',
        cashDelta: 700000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Contrôle DGI sur les factures TVA & bordereaux de livraison.',
        cashDelta: 0,
        taxPenaltyThreshold: 72,
      },
      {
        label: 'Retard portuaire sur un conteneur : frais de magasinage imprévus (-450 000 CDF).',
        cashDelta: -450000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'cabinet_audit',
    shortLabel: 'Cabinet Audit & Conseil',
    sectorTag: 'Services Intellectuels & B2B',
    companyName: 'Kongo Audit, Fiscalité & Conseil SARL',
    sector: 'Audit Comptable, Droit OHADA & Conseil Stratégique',
    sectorSummary:
      'Entreprise de services à très faible stock mais forte intensité en capital humain. La rentabilité dépend du taux de facturation des consultants et du recouvrement des honoraires.',
    businessModel:
      'Missions d’audit légal (commissariat aux comptes), assistance fiscale DGI, rédaction de contrats OHADA et conseil financier facturés au forfait ou au temps passé.',
    keyRisks: [
      'Sous-utilisation des consultants (heures non facturables)',
      'Retard de paiement des honoraires clients (BFR élevé sur créances 411)',
      'Engagement de responsabilité professionnelle en cas d’erreur d’audit',
    ],
    possibleEmployeeRoles: [
      'Auditeur Financier Junior / Senior',
      'Collaborateur Comptable SYSCOHADA',
      'Conseiller Fiscal & Juridique OHADA',
      'Manager Mission & Contrôle Interne',
    ],
    initialState: {
      month: 1,
      cashCdf: 9500000,
      equityCdf: 11000000,
      debtCdf: 1200000,
      monthlyRevenueCdf: 6200000,
      monthlyCostCdf: 4100000,
      employeesCount: 6,
      taxComplianceScore: 95,
      reputationScore: 82,
      lastEventSummary:
        'Cabinet opérationnel avec 3 mandats d’audit annuel en cours. Surveillez le taux d’occupation des équipes.',
    },
    sectorDecisions: [
      {
        id: 'mandat_commissariat',
        title: 'Répondre à un Appel d’Offres d’Audit Institutionnel',
        category: 'Développement Mandats B2B',
        description:
          'Mobilisez le cabinet pour décrocher des honoraires récurrents de commissariat aux comptes et de révision SYSCOHADA.',
        costNowCdf: 800000,
        revenueDeltaCdf: 1650000,
        fixedCostDeltaCdf: 450000,
        debtDeltaCdf: 0,
        employeesDelta: 1,
        taxDelta: 1,
        reputationDelta: 7,
        pedagogicalLesson:
          'En cabinet, un mandat récurrent sécurise la charge de travail annuelle et stabilise la trésorerie mensuelle.',
      },
      {
        id: 'formation_syscohada_equipe',
        title: 'Séminaire Technique SYSCOHADA Révisé & Excel Audit',
        category: 'Capital Humain & Qualité',
        description:
          'Formez vos collaborateurs pour réduire les erreurs de révision et facturer des missions à plus haute valeur ajoutée.',
        costNowCdf: 650000,
        revenueDeltaCdf: 700000,
        fixedCostDeltaCdf: 120000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 4,
        reputationDelta: 6,
        pedagogicalLesson:
          'Dans les services intellectuels, la compétence technique des équipes est le principal actif productif de l’entreprise.',
      },
      {
        id: 'relance_creances_honoraires',
        title: 'Procédure Structurée de Recouvrement des Honoraires',
        category: 'Trésorerie & Compte 411',
        description:
          'Mettez en place des acomptes de 40 % au démarrage des missions et relancez les factures échues à 30 jours.',
        costNowCdf: 250000,
        revenueDeltaCdf: 300000,
        fixedCostDeltaCdf: -120000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 2,
        reputationDelta: 2,
        pedagogicalLesson:
          'Exiger un acompte au démarrage finance les salaires pendant la mission et évite l’asphyxie du BFR.',
      },
    ],
    sectorEvents: [
      {
        label: 'Mission d’expertise urgente facturée au tarif premium (+850 000 CDF).',
        cashDelta: 850000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Audit de conformité professionnelle & retenues IPR sur salaires.',
        cashDelta: 0,
        taxPenaltyThreshold: 75,
      },
      {
        label: 'Décalage de paiement d’un grand client corporate (-400 000 CDF sur le cash du mois).',
        cashDelta: -400000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'banque_microfinance',
    shortLabel: 'Banque & Microfinance',
    sectorTag: 'Secteur Bancaire & Crédit',
    companyName: 'Banque Horizon & Microcrédit SA',
    sector: 'Banque Commerciale, Microfinance & Services Financiers',
    sectorSummary:
      'Institution financière régulée par la Banque Centrale (BCC). Elle collecte des dépôts et octroie des crédits : son cœur de métier est la marge d’intérêt et la maîtrise du risque de défaut.',
    businessModel:
      'Collecte d’épargne et dépôts à vue/terme rémunérés à faible taux, octroi de crédits PME et consommation à taux supérieur, plus commissions sur virements et change.',
    keyRisks: [
      'Explosion des créances douteuses / impayés (NPL)',
      'Crise de liquidité si les retraits clients dépassent les réserves disponibles',
      'Non-respect des ratios prudentiels de la Banque Centrale (solvabilité & réserves obligatoires)',
    ],
    possibleEmployeeRoles: [
      'Analyste Risque & Crédit PME',
      'Chargé de Clientèle Entreprises',
      'Trésorier Bancaire & Change (FX)',
      'Contrôleur Permanent & Conformité BCC',
    ],
    initialState: {
      month: 1,
      cashCdf: 35000000,
      equityCdf: 42000000,
      debtCdf: 12000000,
      monthlyRevenueCdf: 12500000,
      monthlyCostCdf: 8900000,
      employeesCount: 14,
      taxComplianceScore: 94,
      reputationScore: 80,
      lastEventSummary:
        'Portefeuille crédit sain (taux d’impayés < 3 %). Veillez au ratio de liquidité BCC.',
    },
    sectorDecisions: [
      {
        id: 'scoring_credit_pme',
        title: 'Renforcer le Scoring Crédit & Garanties Réelles',
        category: 'Gestion du Risque Bancaire',
        description:
          'Exigez des états financiers certifiés et une couverture de garantie sur les nouveaux prêts PME pour réduire le coût du risque.',
        costNowCdf: 900000,
        revenueDeltaCdf: 600000,
        fixedCostDeltaCdf: -350000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 3,
        reputationDelta: 6,
        pedagogicalLesson:
          'En banque, accorder un mauvais crédit détruit non seulement l’intérêt attendu mais surtout le capital prêté !',
      },
      {
        id: 'produit_epargne_digitale',
        title: 'Lancer un Compte Épargne Mobile & Commissions Virements',
        category: 'Collecte de Dépôts & Commissions',
        description:
          'Attirez de nouveaux déposants pour baisser le coût des ressources et générer des revenus hors intérêts.',
        costNowCdf: 1800000,
        revenueDeltaCdf: 1950000,
        fixedCostDeltaCdf: 650000,
        debtDeltaCdf: 0,
        employeesDelta: 2,
        taxDelta: 1,
        reputationDelta: 7,
        pedagogicalLesson:
          'Les dépôts peu coûteux et les commissions digitales diversifient le Produit Net Bancaire (PNB).',
      },
      {
        id: 'reserve_prudentielle_bcc',
        title: 'Consolider les Réserves Obligatoires & Audit Conformité BCC',
        category: 'Régulation & Prudentiel',
        description:
          'Vérifiez les déclarations réglementaires, la lutte anti-blanchiment (LAB/FT) et la liquidité de court terme.',
        costNowCdf: 1100000,
        revenueDeltaCdf: 250000,
        fixedCostDeltaCdf: 100000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 8,
        reputationDelta: 5,
        pedagogicalLesson:
          'La confiance est le seul vrai capital d’une banque : la conformité réglementaire protège contre les sanctions et la panique.',
      },
    ],
    sectorEvents: [
      {
        label: 'Forte activité sur le desk de change & opérations documentaires (+1 100 000 CDF).',
        cashDelta: 1100000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Inspection prudentielle BCC & conformité fiscale bancaire.',
        cashDelta: 0,
        taxPenaltyThreshold: 78,
      },
      {
        label: 'Provisionnement d’une créance commerciale en défaut (-950 000 CDF).',
        cashDelta: -950000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'industrie_agro',
    shortLabel: 'Industrie & Logistique',
    sectorTag: 'Production & Transformation',
    companyName: 'Agro-Industrie du Fleuve SA',
    sector: 'Industrie Agro-Alimentaire, Transformation & Logistique',
    sectorSummary:
      'Entreprise industrielle avec machines lourdes, coûts fixes élevés et besoin vital d’atteindre le seuil de rentabilité par le volume et la maîtrise des intrants.',
    businessModel:
      'Approvisionnement en matières premières agricoles, transformation en usine, conditionnement et distribution logistique vers grossistes et grande consommation.',
    keyRisks: [
      'Pannes d’équipements et sous-capacité de l’usine (coûts fixes non couverts)',
      'Flambée du prix des matières premières ou de l’énergie/carburant',
      'Retards CNSS/Sécurité au travail sur les effectifs de production',
    ],
    possibleEmployeeRoles: [
      'Contrôleur de Gestion Industriel (Coût de Revient)',
      'Ingénieur / Analyste Recherche Opérationnelle',
      'Responsable Paie & RH Usine (CNSS)',
      'Directeur Supply Chain & Logistique',
    ],
    initialState: {
      month: 1,
      cashCdf: 14500000,
      equityCdf: 28000000,
      debtCdf: 9500000,
      monthlyRevenueCdf: 14000000,
      monthlyCostCdf: 11200000,
      employeesCount: 18,
      taxComplianceScore: 86,
      reputationScore: 76,
      lastEventSummary:
        'Chaîne de production à 75 % de capacité. Optimisez le coût de revient unitaire et l’énergie.',
    },
    sectorDecisions: [
      {
        id: 'maintenance_preventive_ro',
        title: 'Plan de Maintenance & Ordonnancement R.O. des Chaînes',
        category: 'Recherche Opérationnelle & Coûts',
        description:
          'Réduisez les rebuts de fabrication et les temps d’arrêt machine pour abaisser le coût variable unitaire.',
        costNowCdf: 1300000,
        revenueDeltaCdf: 900000,
        fixedCostDeltaCdf: -650000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 1,
        reputationDelta: 4,
        pedagogicalLesson:
          'En industrie, gagner 5 % de rendement matière et éviter les pannes augmente la marge sur coût variable sur toute la production.',
      },
      {
        id: 'contrat_appro_producteurs',
        title: 'Contrats Cadres Directs avec Coopératives Agricoles',
        category: 'Supply Chain & Intrants',
        description:
          'Sécurisez vos approvisionnements en volume à prix stable et augmentez la capacité livrable.',
        costNowCdf: 1900000,
        revenueDeltaCdf: 2200000,
        fixedCostDeltaCdf: 550000,
        debtDeltaCdf: 0,
        employeesDelta: 2,
        taxDelta: 2,
        reputationDelta: 6,
        pedagogicalLesson:
          'Sécuriser l’amont protège les marges industrielles contre la volatilité brutale des prix du marché.',
      },
      {
        id: 'securite_cnss_usine',
        title: 'Conformité Sociale CNSS & Sécurité Industrielle',
        category: 'GRH & Droit du Travail',
        description:
          'Mettez à jour toutes les cotisations sociales ouvrières et les équipements de protection pour éviter tout arrêt.',
        costNowCdf: 850000,
        revenueDeltaCdf: 200000,
        fixedCostDeltaCdf: 150000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 8,
        reputationDelta: 5,
        pedagogicalLesson:
          'Une grève ou un accident du travail immobilise une usine dont les charges fixes continuent de courir chaque heure.',
      },
    ],
    sectorEvents: [
      {
        label: 'Gros contrat de fourniture signé avec une chaîne de supermarchés (+1 200 000 CDF).',
        cashDelta: 1200000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Contrôle conjoint DGI / Inspection du Travail & CNSS.',
        cashDelta: 0,
        taxPenaltyThreshold: 72,
      },
      {
        label: 'Hausse ponctuelle du coût du carburant et de la logistique (-650 000 CDF).',
        cashDelta: -650000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'tech_telecom',
    shortLabel: 'Tech, Télécoms & SaaS',
    sectorTag: 'Numérique & Abonnements',
    companyName: 'CongoConnect Télécoms & Digital SA',
    sector: 'Télécommunications, Logiciels & Paiements Mobiles',
    sectorSummary:
      'Entreprise technologique à forts investissements initiaux (R&D, serveurs, réseau) et revenus récurrents par abonnements. L’enjeu clé est le coût d’acquisition client (CAC) vs la valeur vie client (LTV).',
    businessModel:
      'Vente de connectivité fibre/4G et d’abonnements logiciels B2B/B2C avec facturation mensuelle automatisée et support client.',
    keyRisks: [
      'Taux de résiliation client élevé (churn) si la qualité réseau baisse',
      'Investissements serveurs/licences en devises (risque de change)',
      'Cyberincidents ou non-conformité des licences télécoms & fiscales',
    ],
    possibleEmployeeRoles: [
      'Business Analyst & Data / BI',
      'Product Manager & Pricing Abonnements',
      'Comptable Immobilisations Incorporelles (R&D)',
      'Responsable Acquisition & Revenus Récurrents (ARR)',
    ],
    initialState: {
      month: 1,
      cashCdf: 16000000,
      equityCdf: 22000000,
      debtCdf: 4500000,
      monthlyRevenueCdf: 9200000,
      monthlyCostCdf: 6500000,
      employeesCount: 10,
      taxComplianceScore: 90,
      reputationScore: 79,
      lastEventSummary:
        'Base de 1 400 abonnés actifs. Surveillez le taux de rétention et le coût d’acquisition client.',
    },
    sectorDecisions: [
      {
        id: 'acquisition_b2b_saas',
        title: 'Campagne B2B Abonnements Entreprises & Fibres Dédiées',
        category: 'Marketing Digital & Croissance ARR',
        description:
          'Ciblez 120 PME avec des contrats annuels récurrents : fort investissement commercial mais revenus prévisibles.',
        costNowCdf: 1700000,
        revenueDeltaCdf: 1850000,
        fixedCostDeltaCdf: 420000,
        debtDeltaCdf: 0,
        employeesDelta: 1,
        taxDelta: 1,
        reputationDelta: 6,
        pedagogicalLesson:
          'Dans la Tech, un revenu récurrent (MRR/ARR) multiplie la valorisation de l’entreprise à condition que LTV > 3 × CAC.',
      },
      {
        id: 'fiabilite_cloud_support',
        title: 'Redondance Serveurs & Support Client 24/7 (Zéro Churn)',
        category: 'Qualité Produit & Rétention',
        description:
          'Réduisez les coupures et fidélisez vos abonnés existants pour stabiliser la marge sans racheter sans cesse de nouveaux clients.',
        costNowCdf: 950000,
        revenueDeltaCdf: 650000,
        fixedCostDeltaCdf: 180000,
        debtDeltaCdf: 0,
        employeesDelta: 1,
        taxDelta: 2,
        reputationDelta: 8,
        pedagogicalLesson:
          'Retenir un client existant coûte 5 fois moins cher que d’en acquérir un nouveau.',
      },
      {
        id: 'automatisation_facturation',
        title: 'Automatisation Facturation Électronique & Licences ARPTC/DGI',
        category: 'Conformité Tech & Fiscale',
        description:
          'Connectez le module de facturation aux normes fiscales numériques et éliminez les fuites de revenus.',
        costNowCdf: 600000,
        revenueDeltaCdf: 400000,
        fixedCostDeltaCdf: -200000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 8,
        reputationDelta: 4,
        pedagogicalLesson:
          'L’automatisation de la facturation réduit les impayés et abaisse les coûts administratifs par client.',
      },
    ],
    sectorEvents: [
      {
        label: 'Signature d’un contrat annuel de connectivité avec un campus universitaire (+1 050 000 CDF).',
        cashDelta: 1050000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Contrôle réglementaire télécoms & TVA sur services numériques.',
        cashDelta: 0,
        taxPenaltyThreshold: 74,
      },
      {
        label: 'Renouvellement de licences cloud indexées sur le dollar (-550 000 CDF).',
        cashDelta: -550000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'mines_energie',
    shortLabel: 'Mines, Énergie & BTP',
    sectorTag: 'Grands Projets & Export',
    companyName: 'Katanga Énergie & Infrastructures SA',
    sector: 'Énergie Solaire, BTP & Sous-Traitance Minière',
    sectorSummary:
      'Entreprise de grands contrats industriels et énergétiques. Cycles longs, paiements par décomptes de travaux, forte exposition aux devises et aux normes HSE/Environnement.',
    businessModel:
      'Réalisation de chantiers solaires, génie civil et sous-traitance minière sur appels d’offres pluriannuels avec cautionnement bancaire.',
    keyRisks: [
      'Retard de paiement des décomptes par les donneurs d’ordre',
      'Fluctuation des cours des métaux / matériaux et taux de change USD/CDF',
      'Pénalités de retard chantier ou sanctions environnementales/fiscales',
    ],
    possibleEmployeeRoles: [
      'Contrôleur Financier de Chantier / Projets',
      'Chef de Projet Gantt & Planification',
      'Juriste Contrats Publics & Sous-Traitance',
      'Trésorier Devises & Financements CAPEX',
    ],
    initialState: {
      month: 1,
      cashCdf: 24000000,
      equityCdf: 45000000,
      debtCdf: 15000000,
      monthlyRevenueCdf: 18500000,
      monthlyCostCdf: 14200000,
      employeesCount: 22,
      taxComplianceScore: 89,
      reputationScore: 77,
      lastEventSummary:
        'Deux chantiers énergétiques actifs. Surveillez les décomptes clients et la couverture de change.',
    },
    sectorDecisions: [
      {
        id: 'chantier_solaire_pp',
        title: 'Soumissionner à un Marché Solaire & Génie Civil Sécurisé',
        category: 'Développement Grands Projets',
        description:
          'Engagez un nouveau chantier avec avance de démarrage de 30 % pour financer les achats de matériaux.',
        costNowCdf: 2800000,
        revenueDeltaCdf: 3400000,
        fixedCostDeltaCdf: 1200000,
        debtDeltaCdf: 0,
        employeesDelta: 3,
        taxDelta: 1,
        reputationDelta: 7,
        pedagogicalLesson:
          'Dans le BTP et l’énergie, l’avance de démarrage est essentielle pour ne pas financer le chantier sur votre propre découvert bancaire.',
      },
      {
        id: 'pilotage_gantt_couts',
        title: 'Ordonnancement Chemin Critique (PERT/Gantt) & Achat Groupé',
        category: 'Gestion de Projet & Marges',
        description:
          'Évitez les pénalités de retard et bloquez le prix du cuivre/ciment par achat groupé.',
        costNowCdf: 1400000,
        revenueDeltaCdf: 750000,
        fixedCostDeltaCdf: -800000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 2,
        reputationDelta: 6,
        pedagogicalLesson:
          'Un retard sur le chemin critique déclenche des pénalités journalières qui effacent toute la marge d’un contrat.',
      },
      {
        id: 'conformite_fiscale_miniere',
        title: 'Audit Redevances, Douanes & Normes Environnementales HSE',
        category: 'Conformité & Risque Souverain',
        description:
          'Validez toutes les quittances douanières, la retenue à la source sous-traitants et la sécurité chantier.',
        costNowCdf: 1200000,
        revenueDeltaCdf: 300000,
        fixedCostDeltaCdf: 150000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 9,
        reputationDelta: 5,
        pedagogicalLesson:
          'La traçabilité douanière et fiscale conditionne l’éligibilité aux marchés internationaux et miniers.',
      },
    ],
    sectorEvents: [
      {
        label: 'Validation et paiement rapide d’un décompte de chantier (+1 600 000 CDF).',
        cashDelta: 1600000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Vérification fiscale sur la sous-traitance & retenues légales.',
        cashDelta: 0,
        taxPenaltyThreshold: 74,
      },
      {
        label: 'Surcoût d’acheminement matériel en zone rurale (-900 000 CDF).',
        cashDelta: -900000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
  {
    id: 'secteur_public_ong',
    shortLabel: 'Secteur Public & ONG',
    sectorTag: 'Administration & Projets Bailleurs',
    companyName: 'Agence Nationale de Développement & Projets',
    sector: 'Établissement Public, Marchés Publics & Gestion ONG',
    sectorSummary:
      'Organisation à mission d’intérêt général financée par dotations publiques ou bailleurs internationaux. Ici, la performance ne se mesure pas au profit mais à la rigueur budgétaire, la transparence des marchés publics et l’impact social.',
    businessModel:
      'Exécution de programmes éducatifs, sanitaires ou d’infrastructures via budgets votés et décaissements sur justification stricte des pièces.',
    keyRisks: [
      'Dépenses non éligibles rejetées par les bailleurs ou la Cour des Comptes',
      'Retard dans la passation des marchés publics (ARMP)',
      'Sous-exécution budgétaire privant les bénéficiaires du service attendu',
    ],
    possibleEmployeeRoles: [
      'Auditeur Interne & Contrôle Budgétaire Public',
      'Spécialiste Passation des Marchés Publics',
      'Responsable Administratif & Financier (RAF) ONG',
      'Économiste de Politiques Publiques',
    ],
    initialState: {
      month: 1,
      cashCdf: 20000000,
      equityCdf: 20000000,
      debtCdf: 0,
      monthlyRevenueCdf: 10000000,
      monthlyCostCdf: 9200000,
      employeesCount: 15,
      taxComplianceScore: 96,
      reputationScore: 84,
      lastEventSummary:
        'Budget annuel approuvé. Chaque dépense doit être justifiée par appel d’offres conforme et pièce comptable.',
    },
    sectorDecisions: [
      {
        id: 'marche_public_transparent',
        title: 'Procédure d’Appel d’Offres Ouvert & Traçabilité ARMP',
        category: 'Gouvernance & Marchés Publics',
        description:
          'Obtenez le meilleur rapport qualité-prix auprès de 3 soumissionnaires vérifiés et débloquez la tranche suivante du bailleur.',
        costNowCdf: 500000,
        revenueDeltaCdf: 1200000,
        fixedCostDeltaCdf: -350000,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 4,
        reputationDelta: 8,
        pedagogicalLesson:
          'La mise en concurrence transparente réduit les coûts publics de 15 à 25 % et garantit la reconduction des financements.',
      },
      {
        id: 'suivi_impact_terrain',
        title: 'Évaluation d’Impact Terrain & Déploiement Opérationnel',
        category: 'Politiques Publiques & Impact',
        description:
          'Renforcez les équipes de suivi-évaluation pour mesurer les résultats réels sur les bénéficiaires.',
        costNowCdf: 950000,
        revenueDeltaCdf: 800000,
        fixedCostDeltaCdf: 450000,
        debtDeltaCdf: 0,
        employeesDelta: 2,
        taxDelta: 2,
        reputationDelta: 7,
        pedagogicalLesson:
          'Un projet public ou ONG se juge sur ses indicateurs de résultats mesurables, pas seulement sur l’argent dépensé.',
      },
      {
        id: 'audit_pieces_bailleurs',
        title: 'Audit de Conformité Bailleur & Retenues Fiscales Personnel',
        category: 'Transparence & Redevabilité',
        description:
          'Vérifiez 100 % des pièces justificatives, ordres de mission et retenues IPR/CNSS avant l’audit annuel.',
        costNowCdf: 450000,
        revenueDeltaCdf: 200000,
        fixedCostDeltaCdf: 0,
        debtDeltaCdf: 0,
        employeesDelta: 0,
        taxDelta: 8,
        reputationDelta: 6,
        pedagogicalLesson:
          'Une seule pièce justificative manquante peut entraîner la suspension d’un financement international complet.',
      },
    ],
    sectorEvents: [
      {
        label: 'Déblocage d’une subvention de performance après audit favorable (+1 100 000 CDF).',
        cashDelta: 1100000,
        taxPenaltyThreshold: 0,
      },
      {
        label: 'Audit de la Cour des Comptes / Inspection Générale des Finances.',
        cashDelta: 0,
        taxPenaltyThreshold: 80,
      },
      {
        label: 'Réallocation d’urgence pour une action humanitaire ou sociale (-500 000 CDF).',
        cashDelta: -500000,
        taxPenaltyThreshold: 0,
      },
    ],
  },
];

export function createEnterpriseFromTemplate(
  templateId: string,
  learnerName = 'Apprenant'
): EnterpriseSimState {
  const tpl = ENTERPRISE_TEMPLATES.find((t) => t.id === templateId) || ENTERPRISE_TEMPLATES[0];
  const shortName = learnerName.split(' ')[0] || 'Élite';
  return {
    ...tpl.initialState,
    companyName:
      tpl.id === 'commerce_distrib'
        ? `${shortName} Distribution & Négoce SARL`
        : tpl.companyName,
    sector: tpl.sector,
    templateId: tpl.id,
    employeeRole: tpl.possibleEmployeeRoles[0],
  };
}

export function createCustomEnterprise(
  companyName: string,
  sector: string,
  templateId: string,
  employeeRole: string
): EnterpriseSimState {
  const tpl = ENTERPRISE_TEMPLATES.find((t) => t.id === templateId) || ENTERPRISE_TEMPLATES[0];
  return {
    ...tpl.initialState,
    companyName: companyName.trim().slice(0, 80) || tpl.companyName,
    sector: sector.trim().slice(0, 60) || tpl.sector,
    templateId: tpl.id,
    employeeRole: employeeRole.trim().slice(0, 60) || tpl.possibleEmployeeRoles[0],
    lastEventSummary: `Nouvelle société test "${companyName.trim()}" créée dans le secteur ${tpl.shortLabel}.`,
  };
}
