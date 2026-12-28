import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  AEHS_CAPITAL_MODEL,
  AEHS_COUNTRY_COMPLIANCE_RULES,
  AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
  AEHS_REFERRAL_POLICY,
  type AdminAuditEntry,
  type AdminFraudCase,
  type AdminInviteRecord,
  type AdminRuleVersion,
  type AdminTeamMember,
  type AdminTeamRole,
  type CountryComplianceRule,
  type DisciplineCaseRecord,
  type DualApprovalRequest,
  type KnowledgeVerdict,
  type ReversibleCareerStatus,
} from '../src/config/aehsEconomy.ts';

export const STORE_SCHEMA_VERSION = 2;

export interface EconomyLedgerRecord {
  id: string;
  uid: string;
  email: string;
  ruleId: string;
  label: string;
  category: 'pedagogical' | 'referral' | 'illustrative_founder';
  amountAc: number;
  xpConverted?: number;
  status: 'recorded_frozen' | 'credited_pending' | 'credited_available' | 'rejected_cap' | 'revoked';
  idempotencyKey: string;
  createdAtIso: string;
  note?: string;
}

export interface PermanentSpecialization {
  id: string;
  title: string;
  description: string;
  cycleType: 'continu' | 'mensuel' | 'trimestriel_semestriel' | 'evenement_exceptionnel';
  recommendedModules: string[];
  active: boolean;
}

export interface CourseEvolutionVersion {
  id: string;
  courseId: string;
  stageId: string;
  versionNumber: number;
  title: string;
  summary: string;
  contentBody: string;
  sources: string[];
  editorialOwner: string;
  sensitiveDomain: boolean;
  sensitiveTopicVerified: boolean;
  status: 'brouillon' | 'en_verification' | 'valide' | 'publie' | 'archive';
  cycle: 'continu' | 'mensuel' | 'trimestriel_semestriel' | 'evenement_exceptionnel';
  generatedByAi: boolean;
  approvedByEmail?: string;
  approvedAtIso?: string;
  createdAtIso: string;
  changeNote: string;
}

export interface ResearchLabDomain {
  id: string;
  title: string;
  category: 'starter' | 'interdisciplinary' | 'ai_proposed';
  description: string;
  coordinatorRole: string;
  ethicsRules: string[];
  createdAtIso: string;
}

export type ResearchCycleStep =
  | 'problematique'
  | 'sources'
  | 'hypothese'
  | 'methode'
  | 'donnees_outils'
  | 'analyse'
  | 'redaction'
  | 'revue_pairs'
  | 'revision'
  | 'soumis_publication';

export interface ResearchProjectRecord {
  id: string;
  labId: string;
  title: string;
  mode: 'individuel' | 'collectif';
  authorUid: string;
  authorName: string;
  currentStep: ResearchCycleStep;
  problemStatement: string;
  sourcesCited: string[];
  hypothesis: string;
  methodology: string;
  dataAndToolsSummary: string;
  analysisNotes: string;
  draftContent: string;
  ethicsChecklist: {
    ipRespected: boolean;
    citationsVerified: boolean;
    consentAndPrivacyChecked: boolean;
    humanSubjectsProtocolChecked: boolean;
    reproducibilityDocumented: boolean;
  };
  peerReviews: Array<{
    reviewerEmail: string;
    reviewerName: string;
    verdict: 'a_reviser' | 'valide_pairs' | 'rejete';
    comment: string;
    createdAtIso: string;
  }>;
  aiCannotAutoValidate: true;
  status: 'en_cours' | 'en_revue_pairs' | 'publie' | 'archive';
  version: number;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface KnowledgeDocumentRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  declaredAuthor: string;
  ownerUid: string;
  ownerEmail: string;
  rightsConfirmed: boolean;
  publicContributionConfirmed?: boolean;
  sharingWithdrawn: boolean;
  deletedByOwner: boolean;
  fileName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  verdict: KnowledgeVerdict;
  quarantined: boolean;
  quarantineReason?: string;
  indexedForSearch: boolean;
  linkedCourseIds: string[];
  extractedConcepts: string[];
  detectedIssues: string[];
  extractedTextPreview: string;
  jobId: string;
  reviewedByEmail?: string;
  reviewedAtIso?: string;
  createdAtIso: string;
}

export interface KnowledgeIngestionJob {
  id: string;
  documentId: string;
  status: 'uploaded' | 'scanning' | 'extracting' | 'analyzing' | 'verdict_ready' | 'quarantined' | 'failed';
  progressPct: number;
  stepsCompleted: string[];
  errorMessage?: string;
  updatedAtIso: string;
}

export interface CompetitionEditionRecord {
  id: string;
  title: string;
  frequency: 'mensuel' | 'trimestriel' | 'semestriel' | 'annuel' | 'exceptionnel';
  category: 'Initiation' | 'Intermédiaire' | 'Avancé' | 'Championnat d’excellence';
  specialty: string;
  minStageOrder: number;
  minMasteryPct: number;
  requireMinorConsentIfUnder18: boolean;
  requireIntegrityClean: boolean;
  maxCapacity: number;
  periodLabel: string;
  rulesSummary: string;
  gradingMethod: string;
  juryLabel: string;
  rewardType: string;
  financiallyFunded: boolean;
  sponsorName?: string;
  sponsorIsolatedFromJury: true;
  status: 'ouvert' | 'en_cours' | 'cloture';
}

export interface CompetitionRegistrationRecord {
  id: string;
  editionId: string;
  uid: string;
  learnerName: string;
  learnerEmail: string;
  stageOrder: number;
  masteryPct: number;
  isMinor: boolean;
  parentalConsentConfirmed: boolean;
  integrityEligible: boolean;
  submissionText?: string;
  scorePct?: number;
  rankingPosition?: number;
  appealText?: string;
  appealStatus?: 'none' | 'pending_review' | 'resolved';
  appealNote?: string;
  createdAtIso: string;
}

export interface CareerRoleAssignmentRecord {
  id: string;
  uid: string;
  learnerName: string;
  learnerEmail: string;
  roleTitle:
    | 'apprenant_avance'
    | 'expert'
    | 'chercheur'
    | 'innovateur'
    | 'mentor'
    | 'formateur'
    | 'contributeur';
  status: ReversibleCareerStatus;
  evidenceSummary: string;
  evaluationScore: number;
  historicalAcquis: Array<{
    id: string;
    title: string;
    earnedAtIso: string;
    immutable: true;
  }>;
  statusHistory: Array<{
    fromStatus: ReversibleCareerStatus | null;
    toStatus: ReversibleCareerStatus;
    reason: string;
    actorEmail: string;
    atIso: string;
  }>;
  updatedAtIso: string;
}

export interface SponsorPartnerRecord {
  id: string;
  organizationName: string;
  domain: string;
  contributionType: 'financement_concours' | 'bourse_formation' | 'partenariat_academique' | 'equipement_labo';
  budgetCommittedUsd: number;
  clearlyLabeled: boolean;
  nonInterferenceClauseSigned: boolean;
  canModifyJuryOrGrades: false;
  active: boolean;
  createdAtIso: string;
}

export interface PersistentServerStore {
  schemaVersion: number;
  lastMigratedAtIso: string;
  lastSavedAtIso: string;
  economyLedger: EconomyLedgerRecord[];
  economySeenKeys: string[];
  adminGovernance: {
    controls: {
      mintingPaused: boolean;
      withdrawalsPaused: boolean;
      ruleVersion: string;
      monthlyBudgetTargetUsd: number;
      maxMonthlyPedagogicalCoins: number;
      reserveCapFraction: number;
      referralLevel1Ac: number;
      referralLevel2Ac: number;
      updatedAtIso: string;
      note: string;
    };
    totalXpTracked: number;
    coinsPendingFrozenAc: number;
    coinsSpentAc: number;
    coinsRevokedAc: number;
    founderIllustrativeAcTracked: number;
    qualifiedReferrals: number;
    aiBenefitsCostUsd: number;
    countryRules: CountryComplianceRule[];
    teamMembers: AdminTeamMember[];
    invites: AdminInviteRecord[];
    dualApprovals: DualApprovalRequest[];
    fraudCases: AdminFraudCase[];
    disciplineCases: DisciplineCaseRecord[];
    ruleHistory: AdminRuleVersion[];
    auditLogs: AdminAuditEntry[];
    geminiModelOverride?: string;
    providerModelOverrides?: Partial<Record<string, string>>;
  };
  evolution: {
    specializations: PermanentSpecialization[];
    courseVersions: CourseEvolutionVersion[];
    lastCycleRunIso: string;
    aiOrchestratorGuardrailActive: true;
  };
  researchLabs: {
    labs: ResearchLabDomain[];
    projects: ResearchProjectRecord[];
  };
  knowledgeCenter: {
    quotas: {
      maxFileBytes: number;
      maxUploadsPerUserPerDay: number;
      maxTotalCorpusBytes: number;
    };
    documents: KnowledgeDocumentRecord[];
    jobs: KnowledgeIngestionJob[];
  };
  competitions: {
    editions: CompetitionEditionRecord[];
    registrations: CompetitionRegistrationRecord[];
  };
  careers: {
    roleAssignments: CareerRoleAssignmentRecord[];
  };
  partners: {
    sponsors: SponsorPartnerRecord[];
  };
  scheduledJobs: Array<{
    id: string;
    name: string;
    cadence: string;
    lastRunIso: string;
    lastStatus: 'ok' | 'degraded' | 'pending';
    detail: string;
  }>;
  backups: Array<{
    id: string;
    createdAtIso: string;
    filePath: string;
    schemaVersion: number;
    reason: string;
  }>;
}

export function buildDefaultPermanentSpecializations(): PermanentSpecialization[] {
  return [
    {
      id: 'spec_fin_corp',
      title: 'Finance d’entreprise avancée',
      description: 'Structure du capital, évaluation d’actifs, trésorerie multi-devises et ingénierie financière.',
      cycleType: 'continu',
      recommendedModules: ['VAN/TRI Avancé', 'Ingénierie Bilancielle SYSCOHADA', 'Couverture de change'],
      active: true,
    },
    {
      id: 'spec_eco_intl',
      title: 'Économie internationale',
      description: 'Commerce mondial, matières premières, politiques monétaires et intégration régionale africaine.',
      cycleType: 'mensuel',
      recommendedModules: ['Macroéconomie ouverte', 'Zlecaf & Douanes', 'Banques centrales'],
      active: true,
    },
    {
      id: 'spec_ia',
      title: 'Intelligence artificielle',
      description: 'Apprentissage statistique, évaluation des modèles, sécurité IA, gouvernance et automatisation responsable.',
      cycleType: 'continu',
      recommendedModules: ['Fondements IA', 'Sécurité des Prompts & RAG', 'Audit algorithmique'],
      active: true,
    },
    {
      id: 'spec_droit_affaires',
      title: 'Droit des affaires',
      description: 'Actes Uniformes OHADA, gouvernance d’entreprise, fiscalité documentée et conformité contractuelle.',
      cycleType: 'trimestriel_semestriel',
      recommendedModules: ['AUSCGIE Approfondi', 'Procédures collectives', 'Conformité DGI/BCC'],
      active: true,
    },
    {
      id: 'spec_entreprenariat',
      title: 'Entrepreneuriat avancé',
      description: 'Création, croissance, gouvernance de PME, financement structuré et résilience opérationnelle.',
      cycleType: 'mensuel',
      recommendedModules: ['Business Plan Bancable', 'Scaling & Trésorerie', 'Redressement PME'],
      active: true,
    },
    {
      id: 'spec_sc_po',
      title: 'Sciences politiques & gouvernance',
      description: 'Institutions publiques, finances publiques, déontologie et évaluation des politiques publiques.',
      cycleType: 'trimestriel_semestriel',
      recommendedModules: ['Finances Publiques', 'Gouvernance & Intégrité', 'Économie du Développement'],
      active: true,
    },
    {
      id: 'spec_math_app',
      title: 'Mathématiques appliquées',
      description: 'Optimisation, probabilités appliquées, actuariat, modélisation quantitative et cryptographie.',
      cycleType: 'continu',
      recommendedModules: ['Statistiques bayésiennes', 'Calcul stochastique', 'Recherche opérationnelle'],
      active: true,
    },
    {
      id: 'spec_sc_tech',
      title: 'Sciences et technologies',
      description: 'Génie logiciel, réseaux, systèmes distribués, énergie et transition numérique sécurisée.',
      cycleType: 'continu',
      recommendedModules: ['Architecture Cloud Résiliente', 'Cybersécurité Défensive', 'Systèmes Embarqués'],
      active: true,
    },
    {
      id: 'spec_mgmt_strat',
      title: 'Management stratégique',
      description: 'Leadership éthique, gestion des risques, stratégie compétitive et pilotage des organisations.',
      cycleType: 'mensuel',
      recommendedModules: ['Stratégie d’entreprise', 'GRH & Transformation', 'Audit de performance'],
      active: true,
    },
    {
      id: 'spec_recherche',
      title: 'Recherche scientifique',
      description: 'Méthodologie rigoureuse, revue par les pairs, reproductibilité, éthique et publication sourcée.',
      cycleType: 'evenement_exceptionnel',
      recommendedModules: ['Protocole de Recherche', 'Éthique & Intégrité', 'Soutenance Scientifique'],
      active: true,
    },
  ];
}

export function buildDefaultResearchLabs(): ResearchLabDomain[] {
  const now = new Date().toISOString();
  const baseEthics = [
    'Respect strict de la propriété intellectuelle et citation obligatoire des sources.',
    'Consentement éclairé et anonymisation obligatoire des données personnelles.',
    'Déclaration explicite des conflits d’intérêts et reproductibilité documentée.',
    'Aucune validation scientifique automatique par simple génération IA.',
  ];
  const starters: Array<[string, string, string]> = [
    ['lab_eco_fin', 'Économie et finance', 'Modélisation macroéconomique, microfinance et solvabilité d’entreprise.'],
    ['lab_comm_gestion', 'Sciences commerciales et gestion', 'Supply chain, pricing, distribution et pilotage comptable SYSCOHADA.'],
    ['lab_ia', 'Intelligence artificielle', 'Évaluation de robustesse IA, alignement pédagogique et détection des biais.'],
    ['lab_math_stat', 'Mathématiques et statistiques', 'Statistiques appliquées, économétrie et théorie de la décision.'],
    ['lab_sciences_soc', 'Sciences sociales', 'Sociologie économique, accès éducatif et inclusion numérique.'],
    ['lab_entreprenariat', 'Entrepreneuriat et innovation', 'Modèles d’affaires africains, PME résilientes et économie circulaire.'],
    ['lab_droit_gouv', 'Droit et gouvernance', 'Droit OHADA comparé, protection numérique et transparence publique.'],
    ['lab_tech_ing', 'Technologies et ingénierie', 'Architectures sobres, applications résilientes bas-débit et sécurité applicative.'],
    ['lab_sc_nat', 'Sciences naturelles', 'Agronomie durable, climat, gestion des ressources et santé publique.'],
    ['lab_interdisciplinaire', 'Recherche interdisciplinaire', 'Projets transversaux combinant économie, droit, IA et sciences sociales.'],
  ];
  return starters.map(([id, title, description]) => ({
    id,
    title,
    category: id === 'lab_interdisciplinaire' ? 'interdisciplinary' : 'starter',
    description,
    coordinatorRole: 'Responsable Recherche & Connaissances',
    ethicsRules: baseEthics,
    createdAtIso: now,
  }));
}

export function buildDefaultCompetitions(): CompetitionEditionRecord[] {
  return [
    {
      id: 'olymp_init_2026',
      title: 'Olympiade Fondamentale AEHS — Initiation',
      frequency: 'mensuel',
      category: 'Initiation',
      specialty: 'Fondamentaux Logique, Langage & Gestion',
      minStageOrder: 4,
      minMasteryPct: 75,
      requireMinorConsentIfUnder18: true,
      requireIntegrityClean: true,
      maxCapacity: 500,
      periodLabel: 'Édition Mensuelle En Cours',
      rulesSummary: 'Épreuve composée de questions et exercices de base inédits. Seuil indicatif : 75 % sur les fondamentaux.',
      gradingMethod: 'Barème déterministe + vérification anti-replay serveur.',
      juryLabel: 'Commission Examens & Certifications AEHS',
      rewardType: 'Certificat d’excellence, XP de progression et mention tableau d’honneur (sans promesse monétaire)',
      financiallyFunded: false,
      sponsorName: 'Programme Académique Interne AEHS',
      sponsorIsolatedFromJury: true,
      status: 'ouvert',
    },
    {
      id: 'olymp_inter_2026',
      title: 'Challenge Pratique SYSCOHADA & PME — Intermédiaire',
      frequency: 'trimestriel',
      category: 'Intermédiaire',
      specialty: 'Comptabilité SYSCOHADA & Gestion PME',
      minStageOrder: 8,
      minMasteryPct: 80,
      requireMinorConsentIfUnder18: true,
      requireIntegrityClean: true,
      maxCapacity: 300,
      periodLabel: 'Trimestre en cours',
      rulesSummary: 'Épreuve pratique et cas contextualisé sur bilan, TVA et BFR. Seuil indicatif : 80 %.',
      gradingMethod: 'Double évaluation déterministe comptable + revue de cohérence.',
      juryLabel: 'Jury Finance & SYSCOHADA AEHS',
      rewardType: 'Attestation spécialisée & accès mentorat avancé',
      financiallyFunded: false,
      sponsorName: 'Partenariat Pédagogique Réseau OHADA (sans accès jury)',
      sponsorIsolatedFromJury: true,
      status: 'ouvert',
    },
    {
      id: 'olymp_avance_2026',
      title: 'Concours Stratégie, Droit OHADA & IA — Avancé',
      frequency: 'semestriel',
      category: 'Avancé',
      specialty: 'Université Permanente & Recherche Appliquée',
      minStageOrder: 12,
      minMasteryPct: 85,
      requireMinorConsentIfUnder18: true,
      requireIntegrityClean: true,
      maxCapacity: 150,
      periodLabel: 'Semestre 2026',
      rulesSummary: 'Projet, épreuve inédite et soutenance argumentée. Seuil indicatif : 85 % et maîtrise stable.',
      gradingMethod: 'Grille de soutenance + revue humaine indépendante.',
      juryLabel: 'Conseil Scientifique & Pédagogique AEHS',
      rewardType: 'Bourse de formation spécialisée interne & badge Chercheur/Innovateur',
      financiallyFunded: false,
      sponsorIsolatedFromJury: true,
      status: 'ouvert',
    },
    {
      id: 'champ_excellence_2026',
      title: 'Grand Championnat d’Excellence AEHS',
      frequency: 'annuel',
      category: 'Championnat d’excellence',
      specialty: 'Excellence Pluridisciplinaire & Innovation',
      minStageOrder: 14,
      minMasteryPct: 90,
      requireMinorConsentIfUnder18: true,
      requireIntegrityClean: true,
      maxCapacity: 60,
      periodLabel: 'Édition Annuelle 2026',
      rulesSummary: 'Sélection sur dossier d’excellence (maîtrise indicative ≥ 90 %), jury et démonstration approfondie.',
      gradingMethod: 'Jury humain souverain, double vérification anti-fraude et voie de recours ouverte.',
      juryLabel: 'Grand Jury Institutionnel AEHS',
      rewardType: 'Distinction institutionnelle majeure, accès bourse/stage (aucune récompense cash non financée)',
      financiallyFunded: false,
      sponsorIsolatedFromJury: true,
      status: 'ouvert',
    },
    {
      id: 'qpuc_champion_2026',
      title: 'Questions pour un Champion AEHS',
      frequency: 'mensuel',
      category: 'Initiation',
      specialty: 'RDC, OHADA, Sciences, Logique & Culture Générale',
      minStageOrder: 1,
      minMasteryPct: 0,
      requireMinorConsentIfUnder18: true,
      requireIntegrityClean: true,
      maxCapacity: 1000,
      periodLabel: 'Édition Ouverte Mensuelle',
      rulesSummary: 'Format en 3 manches chronométrées : 9 Points Gagnants, 4 à la Suite et Face à Face à indices progressifs. Zéro aide IA pendant l’épreuve.',
      gradingMethod: 'Barème déterministe immédiat en points (0 AC — XP et palmarès uniquement).',
      juryLabel: 'Commission Quiz & Culture AEHS',
      rewardType: 'Titre Champion de la session, XP de progression et classement tableau d’honneur (gel 0 AC)',
      financiallyFunded: false,
      sponsorName: 'Programme Académique Interne AEHS',
      sponsorIsolatedFromJury: true,
      status: 'ouvert',
    },
  ];
}

export function createInitialPersistentStore(): PersistentServerStore {
  const nowIso = new Date().toISOString();
  const initialVersion: AdminRuleVersion = {
    version: 'v2.0-2026-12',
    effectiveFromIso: nowIso,
    changedByEmail: 'hetek326@gmail.com',
    reason:
      'Consolidation Cahier des Charges Maître : séparation stricte 3 sphères, réconciliation plafond global 30 AC (parrainage inclus), revue juridique past_subscription.',
    maxMonthlyPedagogicalCoins: AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS,
    referralLevel1Ac: AEHS_REFERRAL_POLICY.coinsPerQualifiedInvite,
    referralLevel2Ac: AEHS_REFERRAL_POLICY.level2CoinsPerQualifiedInvite,
    monthlyBudgetTargetUsd: AEHS_CAPITAL_MODEL.monthlyBudgetTargetUsd,
    reserveCapFraction: AEHS_CAPITAL_MODEL.reserveCapFraction,
  };

  const initialCase: DisciplineCaseRecord = {
    id: 'CASE-2026-001',
    subjectLabel: 'Dossier réseau partagé (Université Kinshasa — vérification préventive)',
    level: 1,
    category: 'shared_network',
    status: 'watch',
    detectedBy: 'ai_signal',
    summary:
      '12 inscriptions depuis une adresse IP universitaire partagée : aucune sanction automatique (le Wi-Fi partagé n’est pas une preuve de fraude).',
    evidenceNote:
      'Signal algorithmique consultatif uniquement. Vérification humaine requise avant toute mesure.',
    explanationToLearner:
      'Votre session partage un réseau local fréquenté par d’autres étudiants. Aucun manquement n’est retenu ; une vérification simple d’autonomie peut être proposée.',
    aiCannotFinalizeGraveSanction: true,
    contestable: true,
    appeals: [],
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  const initialLegacyFraud: AdminFraudCase = {
    id: initialCase.id,
    subjectLabel: initialCase.subjectLabel,
    category: 'shared_network',
    severity: 'info',
    status: 'en_examen',
    summary: initialCase.summary,
    evidenceNote: initialCase.evidenceNote,
    contestable: true,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  return {
    schemaVersion: STORE_SCHEMA_VERSION,
    lastMigratedAtIso: nowIso,
    lastSavedAtIso: nowIso,
    economyLedger: [],
    economySeenKeys: [],
    adminGovernance: {
      controls: {
        mintingPaused: false,
        withdrawalsPaused: true,
        ruleVersion: initialVersion.version,
        monthlyBudgetTargetUsd: initialVersion.monthlyBudgetTargetUsd,
        maxMonthlyPedagogicalCoins: initialVersion.maxMonthlyPedagogicalCoins,
        reserveCapFraction: initialVersion.reserveCapFraction,
        referralLevel1Ac: initialVersion.referralLevel1Ac,
        referralLevel2Ac: initialVersion.referralLevel2Ac,
        updatedAtIso: nowIso,
        note: 'Mode pré-monétisation verrouillé (0 AC ordinaire, retraits bloqués tant que validation juridique et PSP incomplets).',
      },
      totalXpTracked: 0,
      coinsPendingFrozenAc: 0,
      coinsSpentAc: 0,
      coinsRevokedAc: 0,
      founderIllustrativeAcTracked: 0,
      qualifiedReferrals: 0,
      aiBenefitsCostUsd: 0,
      countryRules: AEHS_COUNTRY_COMPLIANCE_RULES.map((r) => ({ ...r })),
      teamMembers: [],
      invites: [],
      dualApprovals: [],
      fraudCases: [initialLegacyFraud],
      disciplineCases: [initialCase],
      ruleHistory: [initialVersion],
      auditLogs: [
        {
          id: 'AUD-INIT-1',
          actorEmail: 'hetek326@gmail.com',
          actorRole: 'super_admin',
          action: 'INIT_SYSTEM_CONSOLIDATED_STORE',
          target: 'AEHS_CORE_v2',
          nextValue: 'pre_monetization_frozen / persist_disk_v2',
          reason: 'Initialisation du registre persistant audité et séparation des 10 responsabilités',
          correlationId: 'CORR-INIT-2026',
          result: 'success',
          createdAtIso: nowIso,
        },
      ],
    },
    evolution: {
      specializations: buildDefaultPermanentSpecializations(),
      courseVersions: [
        {
          id: 'CV-SYSCOHADA-V1',
          courseId: 'sys_bilan_1',
          stageId: 'stage_u1',
          versionNumber: 1,
          title: 'Équilibre comptable et états SYSCOHADA révisés',
          summary: 'Programme officiel initial vérifié : Actif = Passif, FRNG - BFR = Trésorerie nette.',
          contentBody:
            'Le bilan SYSCOHADA révisé distingue les emplois durables, actifs circulants, ressources stables et passifs circulants. Toute écriture en partie double respecte Débit = Crédit.',
          sources: ['Acte Uniforme OHADA AUDCIF (2017, en vigueur 01/01/2018)'],
          editorialOwner: 'Direction Pédagogique AEHS',
          sensitiveDomain: true,
          sensitiveTopicVerified: true,
          status: 'publie',
          cycle: 'trimestriel_semestriel',
          generatedByAi: false,
          approvedByEmail: 'hetek326@gmail.com',
          approvedAtIso: nowIso,
          createdAtIso: nowIso,
          changeNote: 'Version de référence initiale validée.',
        },
      ],
      lastCycleRunIso: nowIso,
      aiOrchestratorGuardrailActive: true,
    },
    researchLabs: {
      labs: buildDefaultResearchLabs(),
      projects: [
        {
          id: 'RPROJ-DEMO-01',
          labId: 'lab_eco_fin',
          title: 'Impact des délais DSO/DPO sur le BFR des PME de distribution à Kinshasa',
          mode: 'collectif',
          authorUid: 'seed_research_01',
          authorName: 'Équipe Labo Économie & Finance',
          currentStep: 'revue_pairs',
          problemStatement: 'Comment réduire l’asphyxie de trésorerie liée au décalage entre crédits clients (DSO) et fournisseurs (DPO) ?',
          sourcesCited: ['Acte Uniforme OHADA AUDCIF', 'Données simulées PME Négoce AEHS (14 M CDF)'],
          hypothesis: 'La synchronisation DPO >= DSO combinée au recouvrement J+15 améliore la trésorerie nette sans dette bancaire supplémentaire.',
          methodology: 'Simulation déterministe AEHS-LEDGER-1.0 sur 6 mois avec scénarios 15/30/60 jours.',
          dataAndToolsSummary: 'Moteur comptable interne SYSCOHADA + WorkLab Trésorerie.',
          analysisNotes: 'L’écart DSO 60j vs DPO 15j crée un déficit de trésorerie supérieur à 2 M CDF.',
          draftContent: 'Note de recherche méthodologique soumise à revue par les pairs avant publication.',
          ethicsChecklist: {
            ipRespected: true,
            citationsVerified: true,
            consentAndPrivacyChecked: true,
            humanSubjectsProtocolChecked: true,
            reproducibilityDocumented: true,
          },
          peerReviews: [],
          aiCannotAutoValidate: true,
          status: 'en_revue_pairs',
          version: 1,
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        },
      ],
    },
    knowledgeCenter: {
      quotas: {
        maxFileBytes: 6 * 1024 * 1024, // 6 Mo
        maxUploadsPerUserPerDay: 15,
        maxTotalCorpusBytes: 250 * 1024 * 1024, // 250 Mo configurable
      },
      documents: [],
      jobs: [],
    },
    competitions: {
      editions: buildDefaultCompetitions(),
      registrations: [],
    },
    careers: {
      roleAssignments: [],
    },
    partners: {
      sponsors: [
        {
          id: 'SPON-DEMO-01',
          organizationName: 'Alliance Pédagogique & Métiers OHADA',
          domain: 'Bourses de formation & cas pratiques comptables',
          contributionType: 'bourse_formation',
          budgetCommittedUsd: 0,
          clearlyLabeled: true,
          nonInterferenceClauseSigned: true,
          canModifyJuryOrGrades: false,
          active: true,
          createdAtIso: nowIso,
        },
      ],
    },
    scheduledJobs: [
      {
        id: 'job_persist_backup',
        name: 'Sauvegarde atomique & intégrité journal',
        cadence: 'Continu / sur écriture',
        lastRunIso: nowIso,
        lastStatus: 'ok',
        detail: 'Persistance disque atomique et archivage intégral des journaux actifs.',
      },
      {
        id: 'job_evolution_watch',
        name: 'Veille Continuous Evolution Engine',
        cadence: 'Continu / Mensuel',
        lastRunIso: nowIso,
        lastStatus: 'ok',
        detail: 'Surveillance des lacunes et préparation des brouillons soumis à validation humaine.',
      },
      {
        id: 'job_quota_cleanup',
        name: 'Contrôle quotas Knowledge Center & quarantaine',
        cadence: 'Quotidien',
        lastRunIso: nowIso,
        lastStatus: 'ok',
        detail: 'Isolation stricte des fichiers en quarantaine hors indexation.',
      },
    ],
    backups: [],
  };
}

export function migrateStoreData(raw: unknown): {
  migrated: PersistentServerStore;
  upgradedFromVersion: number;
} {
  const base = createInitialPersistentStore();
  if (!raw || typeof raw !== 'object') {
    return { migrated: base, upgradedFromVersion: 0 };
  }
  const src = raw as Partial<PersistentServerStore>;
  const prevVersion = typeof src.schemaVersion === 'number' ? src.schemaVersion : 1;

  // Non-destructive additive merge: preserves all prior users/ledger/audit/rules/cases
  const legacyFraud = Array.isArray(src.adminGovernance?.fraudCases)
    ? src.adminGovernance!.fraudCases
    : base.adminGovernance.fraudCases;

  const existingDiscipline = Array.isArray(src.adminGovernance?.disciplineCases)
    ? src.adminGovernance!.disciplineCases
    : [];

  const statusMap = {
    en_attente: 'open',
    en_examen: 'watch',
    classe_legitime: 'cleared',
    revoque_justifie: 'confirmed_fraud',
  } as const;

  const migratedDiscipline: DisciplineCaseRecord[] =
    existingDiscipline.length > 0
      ? existingDiscipline
      : legacyFraud.map((fc) => ({
          id: fc.id,
          subjectLabel: fc.subjectLabel,
          level: fc.severity === 'elevee' ? 3 : fc.severity === 'moyenne' ? 2 : 1,
          category: fc.category,
          status: statusMap[fc.status] || 'open',
          detectedBy: 'system_rule',
          summary: fc.summary,
          evidenceNote: fc.evidenceNote,
          explanationToLearner: fc.summary,
          aiCannotFinalizeGraveSanction: true,
          contestable: fc.contestable,
          appeals: [],
          createdAtIso: fc.createdAtIso,
          updatedAtIso: fc.updatedAtIso,
          decisionNote: fc.decisionNote,
        }));

  const srcAdmin = (src.adminGovernance || {}) as Partial<PersistentServerStore['adminGovernance']> &
    Partial<PersistentServerStore['adminGovernance']['controls']>;
  const mergedControls = {
    ...base.adminGovernance.controls,
    ...(srcAdmin.controls || {}),
    mintingPaused:
      typeof srcAdmin.controls?.mintingPaused === 'boolean'
        ? srcAdmin.controls.mintingPaused
        : typeof srcAdmin.mintingPaused === 'boolean'
        ? srcAdmin.mintingPaused
        : base.adminGovernance.controls.mintingPaused,
    withdrawalsPaused:
      typeof srcAdmin.controls?.withdrawalsPaused === 'boolean'
        ? srcAdmin.controls.withdrawalsPaused
        : typeof srcAdmin.withdrawalsPaused === 'boolean'
        ? srcAdmin.withdrawalsPaused
        : base.adminGovernance.controls.withdrawalsPaused,
    ruleVersion: srcAdmin.controls?.ruleVersion || srcAdmin.ruleVersion || base.adminGovernance.controls.ruleVersion,
    monthlyBudgetTargetUsd:
      typeof srcAdmin.controls?.monthlyBudgetTargetUsd === 'number'
        ? srcAdmin.controls.monthlyBudgetTargetUsd
        : typeof srcAdmin.monthlyBudgetTargetUsd === 'number'
        ? srcAdmin.monthlyBudgetTargetUsd
        : base.adminGovernance.controls.monthlyBudgetTargetUsd,
    maxMonthlyPedagogicalCoins:
      typeof srcAdmin.controls?.maxMonthlyPedagogicalCoins === 'number'
        ? srcAdmin.controls.maxMonthlyPedagogicalCoins
        : typeof srcAdmin.maxMonthlyPedagogicalCoins === 'number'
        ? srcAdmin.maxMonthlyPedagogicalCoins
        : base.adminGovernance.controls.maxMonthlyPedagogicalCoins,
    reserveCapFraction:
      typeof srcAdmin.controls?.reserveCapFraction === 'number'
        ? srcAdmin.controls.reserveCapFraction
        : typeof srcAdmin.reserveCapFraction === 'number'
        ? srcAdmin.reserveCapFraction
        : base.adminGovernance.controls.reserveCapFraction,
    referralLevel1Ac:
      typeof srcAdmin.controls?.referralLevel1Ac === 'number'
        ? srcAdmin.controls.referralLevel1Ac
        : typeof srcAdmin.referralLevel1Ac === 'number'
        ? srcAdmin.referralLevel1Ac
        : base.adminGovernance.controls.referralLevel1Ac,
    referralLevel2Ac:
      typeof srcAdmin.controls?.referralLevel2Ac === 'number'
        ? srcAdmin.controls.referralLevel2Ac
        : typeof srcAdmin.referralLevel2Ac === 'number'
        ? srcAdmin.referralLevel2Ac
        : base.adminGovernance.controls.referralLevel2Ac,
    updatedAtIso: srcAdmin.controls?.updatedAtIso || srcAdmin.updatedAtIso || base.adminGovernance.controls.updatedAtIso,
    note: srcAdmin.controls?.note || srcAdmin.note || base.adminGovernance.controls.note,
  };

  const migrated: PersistentServerStore = {
    ...base,
    ...src,
    schemaVersion: STORE_SCHEMA_VERSION,
    lastMigratedAtIso: prevVersion < STORE_SCHEMA_VERSION ? new Date().toISOString() : src.lastMigratedAtIso || base.lastMigratedAtIso,
    lastSavedAtIso: src.lastSavedAtIso || base.lastSavedAtIso,
    economyLedger: Array.isArray(src.economyLedger) ? src.economyLedger : base.economyLedger,
    economySeenKeys: Array.isArray(src.economySeenKeys) ? src.economySeenKeys : base.economySeenKeys,
    adminGovernance: {
      ...base.adminGovernance,
      controls: mergedControls,
      totalXpTracked: typeof srcAdmin.totalXpTracked === 'number' ? srcAdmin.totalXpTracked : 0,
      coinsPendingFrozenAc: typeof srcAdmin.coinsPendingFrozenAc === 'number' ? srcAdmin.coinsPendingFrozenAc : 0,
      coinsSpentAc: typeof srcAdmin.coinsSpentAc === 'number' ? srcAdmin.coinsSpentAc : 0,
      coinsRevokedAc: typeof srcAdmin.coinsRevokedAc === 'number' ? srcAdmin.coinsRevokedAc : 0,
      founderIllustrativeAcTracked:
        typeof srcAdmin.founderIllustrativeAcTracked === 'number' ? srcAdmin.founderIllustrativeAcTracked : 0,
      qualifiedReferrals: typeof srcAdmin.qualifiedReferrals === 'number' ? srcAdmin.qualifiedReferrals : 0,
      aiBenefitsCostUsd: typeof srcAdmin.aiBenefitsCostUsd === 'number' ? srcAdmin.aiBenefitsCostUsd : 0,
      countryRules: Array.isArray(src.adminGovernance?.countryRules) && src.adminGovernance!.countryRules.length > 0
        ? src.adminGovernance!.countryRules
        : base.adminGovernance.countryRules,
      teamMembers: Array.isArray(src.adminGovernance?.teamMembers) ? src.adminGovernance!.teamMembers : [],
      invites: Array.isArray(src.adminGovernance?.invites) ? src.adminGovernance!.invites : [],
      dualApprovals: Array.isArray(src.adminGovernance?.dualApprovals) ? src.adminGovernance!.dualApprovals : [],
      fraudCases: legacyFraud,
      disciplineCases: migratedDiscipline,
      ruleHistory: Array.isArray(src.adminGovernance?.ruleHistory) && src.adminGovernance!.ruleHistory.length > 0
        ? src.adminGovernance!.ruleHistory
        : base.adminGovernance.ruleHistory,
      auditLogs: Array.isArray(src.adminGovernance?.auditLogs) && src.adminGovernance!.auditLogs.length > 0
        ? src.adminGovernance!.auditLogs
        : base.adminGovernance.auditLogs,
    },
    evolution: {
      ...base.evolution,
      ...(src.evolution || {}),
      specializations:
        Array.isArray(src.evolution?.specializations) && src.evolution!.specializations.length >= 10
          ? src.evolution!.specializations
          : base.evolution.specializations,
      courseVersions:
        Array.isArray(src.evolution?.courseVersions) && src.evolution!.courseVersions.length > 0
          ? src.evolution!.courseVersions
          : base.evolution.courseVersions,
      aiOrchestratorGuardrailActive: true,
    },
    researchLabs: {
      labs:
        Array.isArray(src.researchLabs?.labs) && src.researchLabs!.labs.length >= 10
          ? src.researchLabs!.labs
          : base.researchLabs.labs,
      projects:
        Array.isArray(src.researchLabs?.projects) && src.researchLabs!.projects.length > 0
          ? src.researchLabs!.projects
          : base.researchLabs.projects,
    },
    knowledgeCenter: {
      quotas: {
        ...base.knowledgeCenter.quotas,
        ...(src.knowledgeCenter?.quotas || {}),
      },
      documents: Array.isArray(src.knowledgeCenter?.documents) ? src.knowledgeCenter!.documents : [],
      jobs: Array.isArray(src.knowledgeCenter?.jobs) ? src.knowledgeCenter!.jobs : [],
    },
    competitions: {
      editions: (() => {
        const existing = Array.isArray(src.competitions?.editions)
          ? src.competitions!.editions
          : [];
        if (existing.length === 0) return base.competitions.editions;
        const existingIds = new Set(existing.map((e) => e.id));
        const missingDefaults = base.competitions.editions.filter(
          (def) => !existingIds.has(def.id)
        );
        return [...existing, ...missingDefaults];
      })(),
      registrations: Array.isArray(src.competitions?.registrations) ? src.competitions!.registrations : [],
    },
    careers: {
      roleAssignments: Array.isArray(src.careers?.roleAssignments) ? src.careers!.roleAssignments : [],
    },
    partners: {
      sponsors:
        Array.isArray(src.partners?.sponsors) && src.partners!.sponsors.length > 0
          ? src.partners!.sponsors
          : base.partners.sponsors,
    },
    scheduledJobs:
      Array.isArray(src.scheduledJobs) && src.scheduledJobs.length > 0
        ? src.scheduledJobs
        : base.scheduledJobs,
    backups: Array.isArray(src.backups) ? src.backups : [],
  };

  return { migrated, upgradedFromVersion: prevVersion };
}

export class DurableStoreManager {
  public readonly dataDir: string;
  public readonly storeFilePath: string;
  public readonly backupDir: string;
  private state: PersistentServerStore;
  private writeChain: Promise<void> = Promise.resolve();

  constructor(customDataDir?: string) {
    this.dataDir = customDataDir || process.env.AEHS_DATA_DIR || path.resolve(process.cwd(), '.aehs-data');
    this.storeFilePath = path.join(this.dataDir, 'store.v2.json');
    this.backupDir = path.join(this.dataDir, 'backups');
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.mkdirSync(this.backupDir, { recursive: true });
    this.state = this.loadAndMigrateSync();
  }

  private loadAndMigrateSync(): PersistentServerStore {
    const legacyV1Path = path.join(this.dataDir, 'store.v1.json');
    const targetToRead = fs.existsSync(this.storeFilePath)
      ? this.storeFilePath
      : fs.existsSync(legacyV1Path)
      ? legacyV1Path
      : null;

    if (!targetToRead) {
      const fresh = createInitialPersistentStore();
      this.writeSyncAtomic(fresh);
      return fresh;
    }

    try {
      const rawText = fs.readFileSync(targetToRead, 'utf8');
      const parsed = JSON.parse(rawText) as unknown;
      const { migrated, upgradedFromVersion } = migrateStoreData(parsed);
      if (upgradedFromVersion < STORE_SCHEMA_VERSION || targetToRead !== this.storeFilePath) {
        const snap = this.createBackupSync(
          `pre_migration_v${upgradedFromVersion}_to_v${STORE_SCHEMA_VERSION}`,
          rawText
        );
        migrated.backups = [snap, ...migrated.backups].slice(0, 30);
        this.writeSyncAtomic(migrated);
      }
      return migrated;
    } catch {
      // Preserve corrupted snapshot for forensic recovery before re-initializing cleanly
      try {
        const broken = fs.readFileSync(targetToRead, 'utf8');
        this.createBackupSync('corrupted_recovery', broken);
      } catch {}
      const fresh = createInitialPersistentStore();
      this.writeSyncAtomic(fresh);
      return fresh;
    }
  }

  private writeSyncAtomic(data: PersistentServerStore): void {
    const tmpPath = `${this.storeFilePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.storeFilePath);
  }

  public createBackupSync(reason: string, overrideRaw?: string): {
    id: string;
    createdAtIso: string;
    filePath: string;
    schemaVersion: number;
    reason: string;
  } {
    const nowIso = new Date().toISOString();
    const id = `BKP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex')}`;
    const safeReason = reason.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50);
    const bkpFile = path.join(this.backupDir, `${id}_${safeReason}.json`);
    const content = overrideRaw ?? JSON.stringify(this.state, null, 2);
    fs.writeFileSync(bkpFile, content, 'utf8');
    return {
      id,
      createdAtIso: nowIso,
      filePath: bkpFile,
      schemaVersion: this.state?.schemaVersion || STORE_SCHEMA_VERSION,
      reason,
    };
  }

  public getState(): PersistentServerStore {
    return this.state;
  }

  public saveSync(): void {
    this.state.lastSavedAtIso = new Date().toISOString();
    this.writeSyncAtomic(this.state);
  }

  public async enqueueSave(): Promise<void> {
    this.writeChain = this.writeChain.then(async () => {
      this.state.lastSavedAtIso = new Date().toISOString();
      const tmpPath = `${this.storeFilePath}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
      await fs.promises.writeFile(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
      await fs.promises.rename(tmpPath, this.storeFilePath);
    });
    return this.writeChain;
  }

  public simulateMigrationDryRun(candidatePayload?: unknown): {
    ok: boolean;
    upgradedFromVersion: number;
    targetVersion: number;
    preservedAuditCount: number;
    preservedLedgerCount: number;
    preservedDisciplineCasesCount: number;
    wouldResetAnyData: false;
  } {
    const source = candidatePayload ?? this.state;
    const { migrated, upgradedFromVersion } = migrateStoreData(source);
    return {
      ok: true,
      upgradedFromVersion,
      targetVersion: STORE_SCHEMA_VERSION,
      preservedAuditCount: migrated.adminGovernance.auditLogs.length,
      preservedLedgerCount: migrated.economyLedger.length,
      preservedDisciplineCasesCount: migrated.adminGovernance.disciplineCases.length,
      wouldResetAnyData: false,
    };
  }

  public rollbackFromBackup(backupId: string): { ok: boolean; error?: string; restoredId?: string } {
    const entry = this.state.backups.find((b) => b.id === backupId);
    if (!entry || !fs.existsSync(entry.filePath)) {
      return { ok: false, error: 'Sauvegarde introuvable sur le disque.' };
    }
    try {
      const raw = fs.readFileSync(entry.filePath, 'utf8');
      const { migrated } = migrateStoreData(JSON.parse(raw));
      this.state = migrated;
      this.saveSync();
      return { ok: true, restoredId: entry.id };
    } catch {
      return { ok: false, error: 'Impossible de restaurer cette sauvegarde.' };
    }
  }
}
