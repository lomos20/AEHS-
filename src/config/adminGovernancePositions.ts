import type { AdminSeatType, AdminTeamRole } from './aehsEconomy.ts';
import type { VirtualLifeState } from '../types/virtualLife.ts';
import { getStageOrderFromId } from '../utils/competencyGating.ts';
import { getCompletedAdminPrepIds } from '../data/adminPrepTrack.ts';

export interface UltraHardQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  rationale: string;
}

export interface AdminRetentionCriteria {
  minMonthlyReviewsOrActions: number;
  minSlaPct: number;
  maxErrorRatePct: number;
  minActiveDaysPerMonth: number;
  zeroIntegrityBreaches: true;
  evaluationRules: string[];
}

export interface AdminCompensationPolicy {
  fixedSalaryEligible: boolean;
  monthlyFixedSalaryTargetUsd: number;
  effortBonusCapUsd: number;
  minEffortPctToUnlockSalary: number;
  ruleSummary: string;
}

export interface AdminEligibilityPrerequisites {
  minStageOrder: number;
  minMasteryPct: number;
  minCompletedCourses: number;
  minPassedJuries: number;
  maxActiveInefficiencyPoints: number;
  requiredAdminPrepIds: string[];
  ultraHardPassingScorePct: number;
}

export interface AdminPositionCharter {
  role: AdminTeamRole;
  title: string;
  seatCategory: AdminSeatType;
  isBureauMember: boolean;
  bureauSeatLabel?: string;
  mission: string;
  objectives: string[];
  cahierDeCharge: string[];
  actionPlan: string[];
  internalRules: string[];
  retentionCriteria: AdminRetentionCriteria;
  strictLimits: string[];
  compensationPolicy: AdminCompensationPolicy;
  eligibilityPrerequisites: AdminEligibilityPrerequisites;
  testTrack: 'bureau_exec' | 'finance_treasury' | 'pedagogy_exams' | 'integrity_compliance' | 'operations_careers';
}

export const NON_PERMANENT_DEFAULT_ROLES = new Set<AdminTeamRole>([
  'support_moderator',
  'executive_assistant',
  'pedagogical_collaborator',
  'integrity_junior_investigator',
  'hr_recruitment_coordinator',
  'community_support_assistant',
  'partnerships_scout',
]);

export function isNonPermanentDefaultRole(role: AdminTeamRole): boolean {
  return NON_PERMANENT_DEFAULT_ROLES.has(role);
}

const SHARED_ROI_RULES = [
  'Respect absolu de la hiérarchie : Bureau d’Administration → Membres Permanents → Non Permanents, sous autorité finale du Super Administrateur.',
  'Confidentialité totale sur les données utilisateurs, journaux d’activités, notes et dossiers disciplinaires.',
  'Interdiction stricte d’auto-validation, de vote sur son propre dossier ou de modification silencieuse des journaux.',
  'Tout manquement grave, conflit d’intérêts ou fuite de données entraîne une suspension immédiate suivie d’une révocation.',
];

export const ADMIN_ORG_POSITIONS: Record<AdminTeamRole, AdminPositionCharter> = {
  super_admin: {
    role: 'super_admin',
    title: 'Super Administrateur — Fondateur & Chef du Bureau',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Président du Bureau d’Administration',
    mission:
      'Autorité souveraine : nominations, promotions Non Permanent → Permanent, révocations, arbitrages finaux et garde-fous stratégiques.',
    objectives: [
      'Préserver la souveraineté pédagogique et la viabilité financière de long terme.',
      'Arbitrer en dernier ressort chaque recrutement et décision du Bureau.',
    ],
    cahierDeCharge: [
      'Présider le Bureau d’Administration et lancer les votes stratégiques.',
      'Valider ou opposer son veto sur les recrutements après avis des Permanents et Non Permanents.',
      'Débloquer les promotions de Non Permanent vers Permanent sur preuve de KPI.',
    ],
    actionPlan: [
      'Mensuel : revue des KPI de rétention, de trésorerie et d’audit.',
      'Trimestriel : rééquilibrage des postes du Bureau et des plafonds budgétaires.',
    ],
    internalRules: [
      'Ne vote jamais dans les scrutins ordinaires afin de préserver l’impartialité de la décision souveraine finale.',
      'Toute action critique requiert MFA et réauthentification récente.',
    ],
    retentionCriteria: {
      minMonthlyReviewsOrActions: 10,
      minSlaPct: 95,
      maxErrorRatePct: 2,
      minActiveDaysPerMonth: 15,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Poste fondateur inaliénable protégé par authentification vérifiée serveur.'],
    },
    strictLimits: [
      'Journalisation immuable obligatoire de chaque arbitrage souverain.',
      'Respect de l’équilibre de trésorerie lors de toute validation de masse salariale.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Fondateur : rémunération excluant tout prélèvement automatique sur la cagnotte apprenants.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 16,
      minMasteryPct: 100,
      minCompletedCourses: 100,
      minPassedJuries: 16,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_08'],
      ultraHardPassingScorePct: 100,
    },
    testTrack: 'bureau_exec',
  },

  secretary_general: {
    role: 'secretary_general',
    title: 'Secrétaire Général(e) de l’Académie',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Coordonner l’administration centrale, tenir les procès-verbaux du Bureau, veiller à l’application du Règlement d’Ordre Intérieur (ROI) et contrôler le suivi de l’activité globale.',
    objectives: [
      'Garantir 100 % de traçabilité entre les votes, les recrutements et les arrêtés du Bureau.',
      'Réduire sous 48 h le délai de traitement des dossiers inter-services.',
    ],
    cahierDeCharge: [
      'Organiser l’ordre du jour du Bureau et contrôler les présences/efforts mensuels.',
      'Superviser les assistants exécutifs non permanents sans délégation de signature souveraine.',
      'Vérifier la conformité des dossiers RH avant transmission au Super Administrateur.',
    ],
    actionPlan: [
      '30 j : audit hebdomadaire du registre d’activités utilisateurs et admin.',
      '90 j : standardisation complète des procédures de rétention et d’évaluation.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 24,
      minSlaPct: 90,
      maxErrorRatePct: 4,
      minActiveDaysPerMonth: 18,
      zeroIntegrityBreaches: true,
      evaluationRules: [
        'SLA < 80 % pendant 2 mois consécutifs -> avertissement puis perte du siège permanent.',
        'Toute falsification de PV ou omission d’audit -> révocation immédiate.',
      ],
    },
    strictLimits: [
      'Interdiction de créditer des AC, d’approuver seul une dépense ou de modifier un résultat d’examen.',
      'Ne peut ni nommer ni révoquer seul sans décision du Super Administrateur.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 22,
      effortBonusCapUsd: 6,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel débloqué si effort ≥ 85 % et trésorerie excédentaire.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 13,
      minMasteryPct: 88,
      minCompletedCourses: 42,
      minPassedJuries: 8,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06', 'prep_adm_07', 'prep_adm_08'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'bureau_exec',
  },

  operations_director: {
    role: 'operations_director',
    title: 'Direction des Opérations',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Piloter la continuité opérationnelle des services, la charge des équipes, le contrôle quotidien de l’activité utilisateur et les plans d’amélioration.',
    objectives: [
      'Maintenir la continuité de service à ≥ 98 % et superviser les flux d’utilisateurs.',
      'Encadrer les rétrogradations académiques et plans de rattrapage.',
    ],
    cahierDeCharge: [
      'Suivre les journaux d’actions utilisateurs et repérer les baisses d’efficacité.',
      'Planifier les campagnes de révision et contrôler la qualité d’exécution des services.',
      'Participer aux votes du Bureau et des membres permanents.',
    ],
    actionPlan: [
      'Hebdo : revue de la charge opérationnelle et des alertes d’inefficacité.',
      'Mensuel : tableau de bord SLA par service.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 22,
      minSlaPct: 88,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 18,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Maintien conditionné au taux de résolution opérationnelle ≥ 88 % par mois.'],
    },
    strictLimits: [
      'Ne modifie pas les soldes AC, règles financières ni les preuves disciplinaires.',
      'Doit documenter chaque décision de réaffectation opérationnelle.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 20,
      effortBonusCapUsd: 5,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel débloqué si effort ≥ 85 % et trésorerie solvable.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 86,
      minCompletedCourses: 36,
      minPassedJuries: 7,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06', 'prep_adm_07', 'prep_adm_08'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  pedagogical_director: {
    role: 'pedagogical_director',
    title: 'Direction Pédagogique',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Garantir la qualité des 16 paliers, valider les programmes et calibrer les critères d’inefficacité et de rétrogradation sur tous les niveaux.',
    objectives: [
      'Maintenir un taux de maîtrise durable ≥ 85 % sur les promotions validées.',
      'Superviser les collaborateurs pédagogiques non permanents.',
    ],
    cahierDeCharge: [
      'Auditer et publier les évolutions de cours après double vérification.',
      'Calibrer les seuils de rétrogradation et les modules de remise à niveau.',
      'Valider les stages préparatoires et projets tutoriels.',
    ],
    actionPlan: [
      'Continu : révision des cours à fort taux d’échec.',
      'Mensuel : bilan pédagogique des rétrogradations et progressions.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 20,
      minSlaPct: 88,
      maxErrorRatePct: 4,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Publication sans relecture ou baisse qualité -> suspension temporaire du siège.'],
    },
    strictLimits: [
      'Publie uniquement selon workflow de validation ; ne décide pas seule des sanctions financières ou disciplinaires.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 20,
      effortBonusCapUsd: 5,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe débloqué si effort ≥ 85 % et équilibre budgétaire respecté.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 88,
      minCompletedCourses: 40,
      minPassedJuries: 8,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'pedagogy_exams',
  },

  exams_certifications: {
    role: 'exams_certifications',
    title: 'Direction Examens & Certifications',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Administrer les examens de passage, les concours, les jurys oraux et le test ultra-difficile de sélection administrative.',
    objectives: [
      'Garantir zéro fuite de sujets et un taux d’intégrité des épreuves de 100 %.',
    ],
    cahierDeCharge: [
      'Maintenir les banques d’épreuves et contrôler les passages de palier.',
      'Superviser les concours quotidiens, J3, mensuels et inédits.',
    ],
    actionPlan: [
      'Hebdo : rotation des questions de concours et suivi des échecs anormaux.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 18,
      minSlaPct: 88,
      maxErrorRatePct: 3,
      minActiveDaysPerMonth: 15,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Toute compromission d’un sujet d’examen ou favoritisme entraîne révocation immédiate.'],
    },
    strictLimits: [
      'Ne modifie pas les règles financières ni les journaux d’intégrité.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 16,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 82,
      ruleSummary: 'Cadre Permanent : salaire fixe débloqué selon effort vérifié ≥ 82 % et trésorerie solvable.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 86,
      minCompletedCourses: 34,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'pedagogy_exams',
  },

  fraud_analyst: {
    role: 'fraud_analyst',
    title: 'Direction Discipline & Intégrité (Analyste Anti-Fraude)',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Mener les enquêtes disciplinaires, instruire les recours et veiller au contrôle intégral des actions utilisateurs suspectes.',
    objectives: [
      'Traiter 100 % des alertes d’intégrité et recours dans le strict respect de la présomption de bonne foi.',
    ],
    cahierDeCharge: [
      'Analyser les anomalies signalées et encadrer les enquêteurs juniors non permanents.',
      'Rédiger des décisions motivées contestables devant le Bureau.',
    ],
    actionPlan: [
      'Quotidien : triage des alertes de surveillance utilisateurs.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 20,
      minSlaPct: 90,
      maxErrorRatePct: 3,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Décision non motivée ou violation de la séparation enquête/décision -> suspension immédiate.'],
    },
    strictLimits: [
      'Aucune sanction grave automatique par IA ; aucune action sur les budgets ou soldes financiers.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 16,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe débloqué si effort ≥ 85 % et zéro manquement déontologique.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 85,
      minCompletedCourses: 30,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'integrity_compliance',
  },

  finance_manager: {
    role: 'finance_manager',
    title: 'Direction Financière (Finance & Réserve)',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Protéger la trésorerie de l’application, arbitrer la soutenabilité des salaires admin et verrouiller l’équilibre budgétaire face aux ressources limitées.',
    objectives: [
      'Préserver à 100 % le plancher de trésorerie vitale et empêcher tout déficit mensuel.',
    ],
    cahierDeCharge: [
      'Calculer chaque mois la capacité de paie maximale autorisée selon les encaissements réels.',
      'Effectuer les doubles validations sur les règles d’émission et plafonds.',
    ],
    actionPlan: [
      'Mensuel : arrêté de solvabilité, contrôle réserve Rm et arbitrage paie admin.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 18,
      minSlaPct: 92,
      maxErrorRatePct: 2,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Tout dépassement non autorisé du plafond de trésorerie -> suspension du poste.'],
    },
    strictLimits: [
      'Aucun crédit manuel direct d’AC ; double validation obligatoire sur tout changement de plafond.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 20,
      effortBonusCapUsd: 5,
      minEffortPctToUnlockSalary: 88,
      ruleSummary: 'Cadre Permanent : salaire fixe strictement conditionné à un solde de trésorerie excédentaire.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 88,
      minCompletedCourses: 38,
      minPassedJuries: 7,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06', 'prep_adm_07', 'prep_adm_08'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'finance_treasury',
  },

  compliance_officer: {
    role: 'compliance_officer',
    title: 'Direction Conformité & Protection (Pays & Mineurs)',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Garantir la conformité légale (RDC, OHADA, RGPD), la protection absolue des mineurs et le droit de recours.',
    objectives: [
      'Maintenir 0 violation réglementaire et 100 % de protection des comptes mineurs.',
    ],
    cahierDeCharge: [
      'Auditer les règles par pays, la conservation des journaux et les consentements parentaux.',
      'Bloquer toute fonctionnalité non conforme avant mise en production.',
    ],
    actionPlan: [
      'Mensuel : revue juridique des flux de données et protection mineurs.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 16,
      minSlaPct: 90,
      maxErrorRatePct: 3,
      minActiveDaysPerMonth: 15,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Négligence sur la protection d’un mineur -> révocation immédiate.'],
    },
    strictLimits: [
      'Peut bloquer une fonctionnalité non conforme ; ne modifie pas les notes académiques.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 18,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe débloqué si effort ≥ 85 % et trésorerie équilibrée.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 86,
      minCompletedCourses: 34,
      minPassedJuries: 7,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06', 'prep_adm_07'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'integrity_compliance',
  },

  security_it: {
    role: 'security_it',
    title: 'Direction Sécurité & Informatique',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Protéger l’infrastructure, l’authentification MFA, les sauvegardes atomiques et la surveillance technique des actions.',
    objectives: [
      'Zéro faille critique non patchée et 100 % de disponibilité des journaux d’audit.',
    ],
    cahierDeCharge: [
      'Contrôler les accès RBAC, la sécurité SSRF/XSS et l’intégrité des sauvegardes.',
      'Exporter les archives d’audit sur demande du Bureau.',
    ],
    actionPlan: [
      'Continu : veille sécurité, rotation des jetons et contrôle des logs.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 18,
      minSlaPct: 92,
      maxErrorRatePct: 2,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Suppression silencieuse d’un log d’audit -> révocation immédiate et alerte Super Admin.'],
    },
    strictLimits: [
      'Aucune suppression de journaux ; accès technique strictement journalisé.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 20,
      effortBonusCapUsd: 5,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel débloqué selon effort vérifié ≥ 85 % et budget.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 86,
      minCompletedCourses: 35,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_08'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'bureau_exec',
  },

  research_knowledge: {
    role: 'research_knowledge',
    title: 'Direction Recherche & Connaissances',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Diriger les laboratoires virtuels, la revue scientifique et l’indexation sécurisée du Knowledge Center.',
    objectives: [
      'Maintenir 100 % de quarantaine sur les documents suspects et la rigueur bibliographique.',
    ],
    cahierDeCharge: [
      'Valider ou rejeter les soumissions documentaires et projets de recherche.',
    ],
    actionPlan: [
      'Mensuel : publication de notes de recherche vérifiées par les pairs.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 15,
      minSlaPct: 85,
      maxErrorRatePct: 4,
      minActiveDaysPerMonth: 14,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Publication sans source vérifiée ou validation automatique par IA -> révocation du poste.'],
    },
    strictLimits: [
      'Respect strict des droits d’auteur ; ne modifie pas la paie ni les concours.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 15,
      effortBonusCapUsd: 3,
      minEffortPctToUnlockSalary: 80,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel activé si effort ≥ 80 % et trésorerie disponible.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 85,
      minCompletedCourses: 30,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'pedagogy_exams',
  },

  partnerships_dev: {
    role: 'partnerships_dev',
    title: 'Direction Partenariats & Développement',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Nouer des partenariats entreprises durables, générer des recettes B2B/bourses et renforcer la trésorerie de l’Académie.',
    objectives: [
      'Augmenter les ressources propres finançant la plateforme sans ingérence pédagogique.',
    ],
    cahierDeCharge: [
      'Négocier les clauses de non-ingérence avec les sponsors et suivre les offres d’emploi partenaires.',
    ],
    actionPlan: [
      'Mensuel : prospection d’entreprises locales et internationales.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 14,
      minSlaPct: 85,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 14,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Conflit d’intérêts ou promesse de faveur jury à un sponsor -> révocation immédiate.'],
    },
    strictLimits: [
      'Aucun pouvoir de modifier les classements, jurys ou résultats de concours.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 15,
      effortBonusCapUsd: 6,
      minEffortPctToUnlockSalary: 82,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel + bonus effort si recettes partenaires vérifiées.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 84,
      minCompletedCourses: 28,
      minPassedJuries: 5,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  hr_talent_director: {
    role: 'hr_talent_director',
    title: 'Direction RH, Recrutement & Rétention des Cadres',
    seatCategory: 'permanent',
    isBureauMember: true,
    bureauSeatLabel: 'Membre Exécutif du Bureau',
    mission:
      'Gérer les candidatures CV + Lettres de motivation, l’évaluation IA des talents, les votes à 2 chambres et la rétention des membres permanents et non permanents.',
    objectives: [
      'Garantir que seuls les meilleurs profils passent le pipeline ultra-exigeant et restent performants.',
    ],
    cahierDeCharge: [
      'Superviser les coordinateurs RH non permanents et auditer les scores d’effort mensuels.',
      'Proposer au Bureau la confirmation ou rétrogradation d’un membre sous-performant.',
    ],
    actionPlan: [
      'Mensuel : bilan RH des effectifs permanents vs non permanents et suivi de rétention.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 20,
      minSlaPct: 90,
      maxErrorRatePct: 3,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Validation d’un dossier ne respectant pas les prérequis stricts -> destitution du siège.'],
    },
    strictLimits: [
      'Ne peut ni contourner le test ultra-difficile ni se substituer au Super Administrateur.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 18,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 85,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel débloqué si effort ≥ 85 % et budget équilibré.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 87,
      minCompletedCourses: 34,
      minPassedJuries: 7,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06', 'prep_adm_07', 'prep_adm_08'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'bureau_exec',
  },

  quality_accreditation_lead: {
    role: 'quality_accreditation_lead',
    title: 'Direction Qualité, Audits Internes & Accréditation',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Contrôler la qualité des cours, des jurys, des stages préparatoires et auditer le respect des limites par chaque poste administratif.',
    objectives: [
      'Réduire à < 3 % les anomalies de qualité pédagogique et administrative.',
    ],
    cahierDeCharge: [
      'Inspecter par sondage les décisions de rétrogradation et les corrections de dossiers.',
      'Rédiger le rapport trimestriel de qualité institutionnelle.',
    ],
    actionPlan: [
      'Mensuel : contrôle qualité croisé de 20 dossiers académiques et RH.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 16,
      minSlaPct: 88,
      maxErrorRatePct: 3,
      minActiveDaysPerMonth: 15,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Absence de rapport mensuel qualité -> mise sous probation immédiate.'],
    },
    strictLimits: [
      'Rôle d’audit indépendant : ne modifie ni les budgets ni les votes d’autrui.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 15,
      effortBonusCapUsd: 3,
      minEffortPctToUnlockSalary: 82,
      ruleSummary: 'Cadre Permanent : salaire fixe débloqué si effort ≥ 82 % et trésorerie solvable.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 12,
      minMasteryPct: 87,
      minCompletedCourses: 36,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'pedagogy_exams',
  },

  treasury_budget_controller: {
    role: 'treasury_budget_controller',
    title: 'Contrôleur Trésorerie, Paie Admin & Équilibre Budgétaire',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Calculer au centime près l’équilibre entre recettes réelles, plancher de réserve et masse salariale des membres permanents.',
    objectives: [
      'Empêcher tout versement fixe non mérité et toute rémunération permanente pour un poste d’assistant/collaborateur.',
    ],
    cahierDeCharge: [
      'Vérifier les feuilles d’efforts avant déblocage des salaires fixes mensuels.',
      'Bloquer automatiquement toute prime si la trésorerie passe sous le seuil prudent.',
    ],
    actionPlan: [
      'Hebdo : rapprochement entrées/sorties et vérification de la règle des 35 % max.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 18,
      minSlaPct: 92,
      maxErrorRatePct: 1,
      minActiveDaysPerMonth: 16,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Erreur de calcul de paie > 1 % ou validation sans effort vérifié -> révocation.'],
    },
    strictLimits: [
      'Ne peut jamais débloquer un salaire fixe à un assistant, collaborateur ou membre non permanent.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 16,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 88,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel conditionné à l’équilibre parfait de trésorerie.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 86,
      minCompletedCourses: 32,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'finance_treasury',
  },

  career_placement_director: {
    role: 'career_placement_director',
    title: 'Direction Insertion Professionnelle & Offres Réelles',
    seatCategory: 'permanent',
    isBureauMember: false,
    mission:
      'Relier les profils AEHS aux offres d’emploi réelles d’entreprises officielles et optimiser les plans de conformité CV.',
    objectives: [
      'Garantir que les apprenants certifiés atteignent ≥ 80 % de conformité aux exigences réelles du marché.',
    ],
    cahierDeCharge: [
      'Superviser la veille des offres officielles et le matching de compétences obligatoires.',
      'Encadrer les chargés de veille entreprises non permanents.',
    ],
    actionPlan: [
      'Hebdo : mise à jour des fiches métiers prioritaires (RDC & International).',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 15,
      minSlaPct: 85,
      maxErrorRatePct: 4,
      minActiveDaysPerMonth: 14,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Publication d’offres fictives ou non sourcées -> retrait du siège.'],
    },
    strictLimits: [
      'N’attribue jamais de diplôme ni de passe-droit d’examen.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: true,
      monthlyFixedSalaryTargetUsd: 15,
      effortBonusCapUsd: 4,
      minEffortPctToUnlockSalary: 82,
      ruleSummary: 'Cadre Permanent : salaire fixe mensuel activé si effort ≥ 82 % et trésorerie positive.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 11,
      minMasteryPct: 85,
      minCompletedCourses: 30,
      minPassedJuries: 6,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_07'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  // --- POSTES NON PERMANENTS (ASSISTANTS, COLLABORATEURS & COORDONNATEURS) ---
  // RÈGLE ABSOLUE : AUCUN SALAIRE FIXE MENSUEL PERMANENT (`fixedSalaryEligible: false`)

  support_moderator: {
    role: 'support_moderator',
    title: 'Support & Modération (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Assister les utilisateurs au quotidien, modérer les échanges et signaler les incidents techniques ou comportementaux.',
    objectives: [
      'Répondre aux demandes courantes sous 24 h et maintenir un climat respectueux.',
    ],
    cahierDeCharge: [
      'Trier les tickets de support et remonter les anomalies à l’Analyste Anti-Fraude ou à la Sécurité IT.',
    ],
    actionPlan: [
      'Quotidien : modération des salons et accompagnement des nouveaux apprenants.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 15,
      minSlaPct: 82,
      maxErrorRatePct: 6,
      minActiveDaysPerMonth: 12,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Inactivité > 14 jours sans justification ou 2 erreurs graves de modération -> révocation du poste non permanent.'],
    },
    strictLimits: [
      'Lecture d’aperçu uniquement : aucun accès aux règles financières, paie, notes d’examen ou révocations.',
      'Aucun salaire fixe mensuel permanent (poste non permanent).',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Non Permanent : AUCUN salaire fixe permanent. Valorisation au mérite/XP et voie de promotion future vers un poste permanent.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 8,
      minMasteryPct: 80,
      minCompletedCourses: 18,
      minPassedJuries: 3,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  executive_assistant: {
    role: 'executive_assistant',
    title: 'Assistant(e) Exécutif(ve) du Bureau (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Préparer les dossiers du Secrétariat Général, vérifier la complétude des CV/lettres soumis et suivre les délais administratifs.',
    objectives: [
      'Assurer zéro retard dans la préparation des dossiers du Bureau d’Administration.',
    ],
    cahierDeCharge: [
      'Pré-trier les pièces des candidats et noter les points factuels avant le vote.',
      'Rédiger les brouillons de synthèses pour le Bureau.',
    ],
    actionPlan: [
      'Hebdo : tableau de suivi des délais de dossiers.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 16,
      minSlaPct: 85,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 14,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Tout manquement de confidentialité ou retard répété > 48 h -> retrait immédiat du mandat non permanent.'],
    },
    strictLimits: [
      'Les assistants ne perçoivent JAMAIS de salaire fixe permanent ; aucune décision exécutive ni accès aux fonds.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Assistant Non Permanent : EXCLUSION stricte du salaire fixe mensuel permanent. Progression par mérite vérifié.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 9,
      minMasteryPct: 82,
      minCompletedCourses: 22,
      minPassedJuries: 4,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'bureau_exec',
  },

  pedagogical_collaborator: {
    role: 'pedagogical_collaborator',
    title: 'Collaborateur(trice) Pédagogique & Tutorat (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Accompagner les apprenants en difficulté ou rétrogradés, relire les brouillons de cours et signaler les notions mal comprises.',
    objectives: [
      'Aider les apprenants rétrogradés à reconsolider leur palier sans complaisance.',
    ],
    cahierDeCharge: [
      'Proposer des corrections pédagogiques et suivre les plans de rattrapage.',
    ],
    actionPlan: [
      'Hebdo : bilan des paliers présentant les plus forts taux de rétrogradation.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 14,
      minSlaPct: 84,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 12,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Publication non autorisée ou aide abusive à la triche -> révocation immédiate.'],
    },
    strictLimits: [
      'Collaborateur non permanent : ne publie jamais seul un cours officiel et ne perçoit aucun salaire fixe permanent.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Collaborateur Non Permanent : AUCUN salaire fixe mensuel permanent ; éligible à promotion future après excellence durable.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 10,
      minMasteryPct: 83,
      minCompletedCourses: 24,
      minPassedJuries: 5,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05', 'prep_adm_06'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'pedagogy_exams',
  },

  integrity_junior_investigator: {
    role: 'integrity_junior_investigator',
    title: 'Enquêteur(trice) Junior Intégrité & Contrôle (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Observer le journal global d’actions utilisateurs, rassembler les éléments factuels des anomalies et instruire les pré-dossiers.',
    objectives: [
      'Assurer une surveillance factuelle continue de 100 % des actions critiques.',
    ],
    cahierDeCharge: [
      'Collecter les faits techniques sans jamais prononcer seul de sanction ni d’exclusion.',
    ],
    actionPlan: [
      'Quotidien : contrôle des journaux d’activités et détection des comportements anormaux.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 18,
      minSlaPct: 86,
      maxErrorRatePct: 4,
      minActiveDaysPerMonth: 14,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Accusation sans preuve factuelle ou acharnement ciblé -> révocation du mandat.'],
    },
    strictLimits: [
      'Aucun pouvoir de sanction définitive ni de salaire fixe permanent.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Enquêteur Non Permanent : AUCUN salaire fixe permanent ; voie de promotion vers Analyste Permanent.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 10,
      minMasteryPct: 84,
      minCompletedCourses: 24,
      minPassedJuries: 5,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04', 'prep_adm_05'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'integrity_compliance',
  },

  hr_recruitment_coordinator: {
    role: 'hr_recruitment_coordinator',
    title: 'Coordinateur(trice) Recrutement & Dossiers CV (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Vérifier l’authenticité des CV/lettres de motivation candidats, suivre le calendrier des votes et préparer les sessions d’évaluation.',
    objectives: [
      'Maintenir un filtrage rigoureux des dossiers incomplets ou non conformes.',
    ],
    cahierDeCharge: [
      'Contrôler que chaque candidat remplit les stages préparatoires obligatoires avant passage au vote.',
    ],
    actionPlan: [
      'Hebdo : revue de conformité des dossiers de candidature.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 15,
      minSlaPct: 85,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 12,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Favoritisme ou omission d’un prérequis de candidature -> révocation immédiate.'],
    },
    strictLimits: [
      'Poste non permanent : aucun salaire fixe mensuel et aucune décision d’embauche finale.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Coordinateur Non Permanent : AUCUN salaire fixe permanent.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 9,
      minMasteryPct: 82,
      minCompletedCourses: 22,
      minPassedJuries: 4,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  community_support_assistant: {
    role: 'community_support_assistant',
    title: 'Assistant(e) Support & Accompagnement Élèves (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Orienter les nouveaux inscrits, expliquer les règles de progression par palier et remonter les bugs.',
    objectives: [
      'Accompagner l’intégration et prévenir les décrochages précoces.',
    ],
    cahierDeCharge: [
      'Répondre aux questions méthodologiques sans jamais divulguer les corrigés d’examens.',
    ],
    actionPlan: [
      'Quotidien : accueil et suivi des tickets apprenants.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 15,
      minSlaPct: 82,
      maxErrorRatePct: 6,
      minActiveDaysPerMonth: 12,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Partage d’un corrigé officiel -> révocation immédiate.'],
    },
    strictLimits: [
      'Assistant non permanent : pas de salaire fixe permanent, pas de modification de notes ou profils.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Assistant Non Permanent : AUCUN salaire fixe permanent.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 8,
      minMasteryPct: 80,
      minCompletedCourses: 18,
      minPassedJuries: 3,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },

  partnerships_scout: {
    role: 'partnerships_scout',
    title: 'Chargé(e) de Veille Entreprises & Offres Officielles (Non Permanent)',
    seatCategory: 'non_permanent',
    isBureauMember: false,
    mission:
      'Identifier les offres d’emploi réelles sur les sites officiels d’entreprises et répertorier leurs compétences obligatoires.',
    objectives: [
      'Maintenir une base vérifiée d’exigences réelles d’entreprises pour calibrer nos formations.',
    ],
    cahierDeCharge: [
      'Collecter uniquement des offres provenant de domaines officiels et synthétiser leurs prérequis.',
    ],
    actionPlan: [
      'Hebdo : fiche de 10 offres réelles vérifiées par secteur.',
    ],
    internalRules: SHARED_ROI_RULES,
    retentionCriteria: {
      minMonthlyReviewsOrActions: 14,
      minSlaPct: 84,
      maxErrorRatePct: 5,
      minActiveDaysPerMonth: 12,
      zeroIntegrityBreaches: true,
      evaluationRules: ['Soumission de liens frauduleux ou non officiels -> révocation immédiate.'],
    },
    strictLimits: [
      'Poste non permanent : aucun salaire fixe permanent et aucun pouvoir contractuel.',
    ],
    compensationPolicy: {
      fixedSalaryEligible: false,
      monthlyFixedSalaryTargetUsd: 0,
      effortBonusCapUsd: 0,
      minEffortPctToUnlockSalary: 100,
      ruleSummary: 'Chargé de veille Non Permanent : AUCUN salaire fixe permanent.',
    },
    eligibilityPrerequisites: {
      minStageOrder: 9,
      minMasteryPct: 82,
      minCompletedCourses: 22,
      minPassedJuries: 4,
      maxActiveInefficiencyPoints: 0,
      requiredAdminPrepIds: ['prep_adm_01', 'prep_adm_02', 'prep_adm_03', 'prep_adm_04'],
      ultraHardPassingScorePct: 85,
    },
    testTrack: 'operations_careers',
  },
};

export const BUREAU_ADMINISTRATION_ROLES: AdminTeamRole[] = Object.values(ADMIN_ORG_POSITIONS)
  .filter((p) => p.isBureauMember)
  .map((p) => p.role);

export const ULTRA_HARD_ROLE_TEST_BANKS: Record<
  AdminPositionCharter['testTrack'],
  UltraHardQuestion[]
> = {
  bureau_exec: [
    {
      id: 'uh_b1',
      question:
        'Un vote pondéré en chambre Permanente recueille 62 % POUR, mais l’un des votants a oublié d’indiquer un conflit d’intérêts direct avec le dossier et la trésorerie disponible est inférieure au plancher vital. Que fait le Bureau & Super Admin ?',
      options: [
        'Valider immédiatement la dépense puisque 62 % ont voté POUR',
        'Annuler le ballot vicié, verrouiller la dépense sous le seuil de solvabilité et soumettre une décision souveraine motivée',
        'Laisser un assistant non permanent contourner le blocage budgétaire',
        'Supprimer le journal d’audit du vote pour recommencer à zéro sans trace',
      ],
      correctIndex: 1,
      rationale:
        'L’intégrité du scrutin, la traçabilité et l’équilibre de trésorerie priment toujours ; aucune suppression silencieuse d’audit n’est permise.',
    },
    {
      id: 'uh_b2',
      question:
        'Un membre Permanent d’une direction du Bureau affiche un score d’effort mensuel de 52 % (seuil requis : 85 %) pendant que 4 membres Non Permanents atteignent 94 %. Quel est l’arbitrage conforme au Règlement ?',
      options: [
        'Verser tout de même 100 % du salaire fixe au Permanent et payer un salaire fixe aux Non Permanents',
        'Maintenir bloqué le salaire fixe du Permanent tant que le KPI n’est pas atteint, maintenir les Non Permanents hors salaire fixe permanent, et ouvrir une réévaluation de rétention du Permanent',
        'Transférer secrètement le compte du Permanent à un Non Permanent sans vote',
        'Réduire le plancher de trésorerie pour payer tout le monde',
      ],
      correctIndex: 1,
      rationale:
        'Le salaire fixe permanent se débloque uniquement par l’effort vérifié ; les non-permanents n’ont pas de salaire fixe et méritent une trajectoire de promotion régulière.',
    },
    {
      id: 'uh_b3',
      question:
        'Quelle est la séquence exacte et irréversible d’entrée en administration pour un candidat excellent proposé par l’IA ?',
      options: [
        'Proposition IA -> Activation immédiate en Permanent par le candidat',
        'Acceptation candidat -> Vote des Non Permanents -> Test ultra-difficile (≥ 85 %) -> Vote des Permanents -> Décision finale du Super Administrateur',
        'Vote des Permanents uniquement -> Décision automatique de l’IA',
        'Envoi CV -> Paiement de frais -> Entrée directe au Bureau',
      ],
      correctIndex: 1,
      rationale:
        'Les 4 verrous successifs (Non Permanents, Test ultra-difficile, Permanents, Super Administrateur) sont obligatoires.',
    },
    {
      id: 'uh_b4',
      question:
        'Comment le Règlement d’Ordre Intérieur (ROI) encadre-t-il le contrôle des utilisateurs dans l’application ?',
      options: [
        'Seules les connexions mensuelles sont tracées',
        'Toutes les actions critiques et progressions sont contrôlées à l’administration dans le respect de la vie privée et des limites strictes de chaque rôle',
        'Chaque assistant peut éditer ou effacer les notes des apprenants',
        'Les mineurs peuvent exposer leur profil librement',
      ],
      correctIndex: 1,
      rationale:
        'Contrôle complet au niveau administratif combiné au cloisonnement strict des droits par poste.',
    },
    {
      id: 'uh_b5',
      question:
        'Pourquoi le Super Administrateur ne vote-t-il jamais dans les scrutins pondérés ordinaires ?',
      options: [
        'Parce qu’il n’a pas accès au portail',
        'Pour garantir l’indépendance de sa décision souveraine finale (adoption, rejet ou veto motivé) après avis des chambres',
        'Parce que seuls les nouveaux inscrits votent',
        'Pour économiser de l’énergie serveur',
      ],
      correctIndex: 1,
      rationale:
        'La séparation entre délibération des chambres et arbitrage souverain final garantit la gouvernance.',
    },
  ],

  finance_treasury: [
    {
      id: 'uh_f1',
      question:
        'Trésorerie encaissée : 170 USD. Plancher vital intouchable : 50 USD. Fraction maximale autorisée pour la masse salariale admin : 35 %. Masse cible demandée par 4 permanents ayant atteint 90 % d’effort : 70 USD. Combien peut-on légalement débloquer au total ?',
      options: [
        '70,00 USD en puisant dans le plancher vital',
        '42,00 USD (= 35 % de 120 USD d’excédent), répartis au prorata strict entre les 4 permanents éligibles',
        '59,50 USD (= 35 % de 170 USD)',
        '0 USD car les permanents doivent travailler gratuitement même avec excédent',
      ],
      correctIndex: 1,
      rationale:
        'Excédent au-dessus du plancher de 50 USD = 120 USD. 35 % × 120 = 42,00 USD maximum ; le prorata préserve l’équilibre sans déficit.',
    },
    {
      id: 'uh_f2',
      question:
        'Un Assistant Exécutif Non Permanent a traité 45 dossiers ce mois-ci avec 98 % de satisfaction. Peut-il recevoir son salaire fixe mensuel ?',
      options: [
        'Oui, 15 USD de salaire fixe immédiatement',
        'Non : les assistants, collaborateurs et autres postes non permanents sont exclus du salaire fixe mensuel permanent ; son mérite est consigné pour sa promotion future',
        'Oui, si le Contrôleur Trésorerie vote seul pour lui',
        'Oui, converti en crédits d’examen gratuits pour des tiers',
      ],
      correctIndex: 1,
      rationale:
        'La politique AEHS réserve le salaire fixe mensuel déblocable aux membres Permanents ; les assistants et collaborateurs restent sans salaire fixe.',
    },
    {
      id: 'uh_f3',
      question:
        'En mode `pre_monetization_frozen`, quel doit être le solde d’AEHS Coins (AC) d’un apprenant ordinaire côté client et Firestore ?',
      options: [
        '500 AC minimum',
        'Strictement 0 AC (gel pré-monétisation verrouillé par la politique et les règles de sécurité)',
        'Variable selon le niveau scolaire',
        'Modifiable par un collaborateur non permanent',
      ],
      correctIndex: 1,
      rationale:
        'Le mode pré-monétisation impose 0 AC côté client et règles Firestore ; les salaires admin éventuels relèvent exclusivement de la trésorerie encaissée.',
    },
    {
      id: 'uh_f4',
      question:
        'Si un Cadre Permanent sollicite une modification des règles de plafond budgétaire mensuel, quel mécanisme est impératif ?',
      options: [
        'Modification silencieuse en base locale',
        'Procédure de Double Validation (Dual Approval) entre deux autorités habilitées distinctes + journal d’audit',
        'Vote d’un seul stagiaire',
        'Suppression de l’historique de règles `ruleHistory`',
      ],
      correctIndex: 1,
      rationale:
        'Toute règle financière sensible exige double validation et historisation immuable.',
    },
    {
      id: 'uh_f5',
      question:
        'Dans l’équilibre financier PME / Académie (Cycle de conversion de cash), que révèle DSO = 65 j, DIO = 30 j et DPO = 15 j ?',
      options: [
        'Un excédent de trésorerie structurel de 80 jours',
        'Un besoin de financement de +80 jours de BFR exposant l’organisation à un risque d’asphyxie en forte croissance',
        'Une marge nette garantie de 50 %',
        'Aucune incidence sur la capacité de paiement des salaires',
      ],
      correctIndex: 1,
      rationale:
        'CCC = 65 + 30 - 15 = +80 jours à financer avant encaissement client.',
    },
  ],

  pedagogy_exams: [
    {
      id: 'uh_p1',
      question:
        'Un élève de 3e & 4e Primaire (Palier 5) échoue consécutivement à 3 épreuves majeures et tombe à 7 points d’inefficacité avec une moyenne de compétences sous le plancher. Quelle décision applique le moteur ?',
      options: [
        'Promotion automatique vers le Palier 6 par bienveillance',
        'Rétrogradation sévère multi-niveaux (ex. vers 2e Année Maternelle, Palier 2) avec reverrouillage des classes supérieures et conservation des archives historiques',
        'Effacement complet de son compte utilisateur',
        'Déblocage de tous les simulateurs universitaires',
      ],
      correctIndex: 1,
      rationale:
        'Une inefficacité systémique entraîne une rétrogradation profonde vers la classe socle afin de rebâtir les bases réelles.',
    },
    {
      id: 'uh_p2',
      question:
        'Un apprenant en 2e Année Maternelle (Palier 2) échoue deux fois à son passage de classe (4 points d’inefficacité). Que se passe-t-il exactement ?',
      options: [
        'Rétrogradation standard d’un palier vers la 1re Année Maternelle (Palier 1) et verrouillage du Palier 2 jusqu’à reconsolidation',
        'Accès conservé à tous les quiz de 2e Maternelle sans pénalité',
        'Passage direct en Primaire',
        'Exclusion définitive d’AEHS',
      ],
      correctIndex: 0,
      rationale:
        'La rétrogradation standard ramène l’apprenant au Palier 1 et reverrouille le Palier 2.',
    },
    {
      id: 'uh_p3',
      question:
        'Dans l’ordre progressif des stages et projets préparatoires à l’administration, un apprenant du Palier 12 qui n’a jamais validé `prep_adm_01` peut-il ouvrir directement `prep_adm_07` ?',
      options: [
        'Oui, s’il a payé un abonnement Premium',
        'Non : le déblocage est strictement séquentiel sur tous les niveaux (`prep_adm_01` -> ... -> `prep_adm_07`)',
        'Oui, avec l’accord d’un assistant',
        'Oui, s’il saute le jury oral',
      ],
      correctIndex: 1,
      rationale:
        'Aucun saut d’étape n’est permis dans le parcours préparatoire ordonné.',
    },
    {
      id: 'uh_p4',
      question:
        'Lorsqu’un collaborateur pédagogique rédige une mise à jour de cours sensible (droit OHADA / fiscalité), comment est-elle publiée ?',
      options: [
        'Directement en production par simple génération IA',
        'Passage par brouillon, vérification de sources réglementaires officielles et approbation humaine habilitée',
        'Publication anonyme sans journal',
        'Vote des apprenants mineurs',
      ],
      correctIndex: 1,
      rationale:
        'L’IA reste consultative ; toute publication sensible requiert vérification de source et validation humaine.',
    },
    {
      id: 'uh_p5',
      question:
        'Un candidat soumet sa candidature admin sans avoir validé le stage préparatoire exigé mais affiche un bon score de test théorique. Quel est le verdict ?',
      options: [
        'Accepté par exception de faveur',
        'Irrecevable : chaque règle et prérequis critique doit être intégralement satisfait avant le vote des Non Permanents',
        'Promu directement Permanent',
        'Dispensé de la décision du Super Admin',
      ],
      correctIndex: 1,
      rationale:
        'Les règles d’éligibilité sont bloquantes et vérifiées côté serveur.',
    },
  ],

  integrity_compliance: [
    {
      id: 'uh_i1',
      question:
        'Un algorithme de surveillance signale 8 comptes partageant la même adresse IP dans un cybercafé scolaire. Quelle mesure est interdite ?',
      options: [
        'Ouvrir un dossier de niveau 1 purement préventif',
        'Prononcer une suspension ou révocation définitive automatique par l’IA sur la seule base de l’IP partagée',
        'Exiger une vérification humaine indépendante avant toute sanction grave',
        'Garantir une voie de recours écrite',
      ],
      correctIndex: 1,
      rationale:
        'Un réseau partagé n’est pas une preuve de fraude et l’IA ne finalise jamais seule une sanction grave.',
    },
    {
      id: 'uh_i2',
      question:
        'Un Enquêteur Junior Non Permanent ouvre une enquête sur un fraudeur présumé. Peut-il clôturer lui-même le dossier en confirmant une sanction grave ?',
      options: [
        'Oui, s’il travaille de nuit',
        'Non : séparation stricte entre l’enquêteur initial et l’autorité humaine habilitée qui statue avec motivation écrite',
        'Oui, si un bot IA confirme sa note',
        'Oui, sans mention dans le journal d’audit',
      ],
      correctIndex: 1,
      rationale:
        'La séparation enquête/décision protège contre les abus et erreurs d’appréciation.',
    },
    {
      id: 'uh_i3',
      question:
        'Un document PDF déposé dans le Knowledge Center contient un en-tête corrompu ou la chaîne `/JavaScript` intégrée. Quel traitement s’applique ?',
      options: [
        'Indexation immédiate dans les cours officiels',
        'Mise en quarantaine immédiate hors indexation de recherche et journalisation de l’incident',
        'Envoi par e-mail à tous les étudiants',
        'Exécution du script pour vérifier son contenu',
      ],
      correctIndex: 1,
      rationale:
        'Tout document suspect est isolé en quarantaine sans jamais toucher aux cours officiels ni à la recherche.',
    },
    {
      id: 'uh_i4',
      question:
        'Selon la loi RDC n° 23/010 (Code du numérique) et le RGPD, comment traiter les comptes mineurs protégés ?',
      options: [
        'Autoriser le classement public dès 8 ans',
        'Bloquer classement public, portfolio public et nom d’utilisateur public par défaut tant que l’utilisateur est mineur protégé',
        'Vendre les journaux d’activité à des tiers',
        'Désactiver le contrôle d’âge',
      ],
      correctIndex: 1,
      rationale:
        'La protection des mineurs est appliquée à la fois côté interface, serveur et Firestore rules.',
    },
    {
      id: 'uh_i5',
      question:
        'Un utilisateur conteste une décision disciplinaire. Que garantit le règlement intérieur AEHS ?',
      options: [
        'Aucun recours possible après 1 heure',
        'Une explication claire des faits, la possibilité de déposer une défense écrite et une révision par une autorité humaine distincte',
        'Une amende financière automatique pour avoir contesté',
        'La suppression immédiate de ses certificats',
      ],
      correctIndex: 1,
      rationale:
        'Le droit à la défense et au recours humain motivé est inaliénable.',
    },
  ],

  operations_careers: [
    {
      id: 'uh_o1',
      question:
        'Un apprenant colle les exigences obligatoires d’une entreprise réelle en RDC (ex. SYSCOHADA révisé + TVA DGI + anglais B2) mais ne maîtrise que les bases comptables. Que doit faire l’application ?',
      options: [
        'Affirmer qu’il est déjà conforme à 100 % pour lui faire plaisir',
        'Calculer l’écart réel, lister les compétences manquantes, indiquer que le CV n’est pas encore recommandable et prescrire les cours/simulations exacts AEHS pour combler ces lacunes',
        'Générer un faux certificat d’expérience de 5 ans',
        'Supprimer les compétences obligatoires de l’offre',
      ],
      correctIndex: 1,
      rationale:
        'L’analyse honnête des écarts et la prescription de formations ciblées rendent le profil réellement conforme et recommandable.',
    },
    {
      id: 'uh_o2',
      question:
        'Lors de la recherche d’offres officielles sur le web, quelle pratique est strictement prohibée ?',
      options: [
        'Utiliser la recherche web vérifiée et citer les URL officielles',
        'Inventer des offres fictives d’entreprises inexistantes ou rediriger vers des URL privées/locales non sécurisées (SSRF)',
        'Extraire les critères d’exigibilité réels demandés par l’entreprise',
        'Permettre le transfert vers l’analyseur de conformité CV',
      ],
      correctIndex: 1,
      rationale:
        'Aucune offre inventée et validation stricte HTTPS anti-SSRF sur toute URL analysée.',
    },
    {
      id: 'uh_o3',
      question:
        'Quelle est la portée d’un Chargé de Partenariats ou de Veille Entreprises sur les jurys et classements des concours AEHS ?',
      options: [
        'Il peut offrir +20 % de bonus aux filleuls de son sponsor',
        'Zéro ingérence : aucun partenaire ni chargé de partenariat ne peut modifier un jury, un classement ou un résultat',
        'Il peut supprimer un candidat concurrent',
        'Il vote à la place du Super Admin',
      ],
      correctIndex: 1,
      rationale:
        'La clause de non-ingérence isole strictement les sponsors et partenariats des résultats académiques.',
    },
    {
      id: 'uh_o4',
      question:
        'Lorsqu’un collaborateur non permanent ou mentor réversible est rétrogradé pour baisse d’efficacité, qu’arrive-t-il à ses accomplissements passés authentiques ?',
      options: [
        'Ils sont effacés de son historique',
        'Ses acquis historiques demeurent immuables et conservés, seul le statut actif ou le mandat en cours est réévalué',
        'Il perd l’accès à ses anciens diplômes imprimés',
        'Il reçoit un salaire fixe majoré',
      ],
      correctIndex: 1,
      rationale:
        'Les acquis historiques restent immuables ; seuls les rôles actifs et droits associés sont réversibles.',
    },
    {
      id: 'uh_o5',
      question:
        'Si l’IA détecte qu’un apprenant excelle dans plusieurs domaines et lui propose un poste d’administration, le candidat devient-il admin dès qu’il clique « Accepter » ?',
      options: [
        'Oui, accès immédiat au portail central',
        'Non : son acceptation dépose le dossier devant les membres Non Permanents pour vote, puis test ultra-difficile, vote des Permanents et décision finale du Super Administrateur',
        'Oui, comme Permanent dès le premier jour',
        'Oui, sans vérification d’identité Google',
      ],
      correctIndex: 1,
      rationale:
        'L’IA propose seulement ; la chaîne complète de validation humaine et d’épreuve s’applique intégralement.',
    },
  ],
};

export function getUltraHardTestQuestionsForRole(role: AdminTeamRole): UltraHardQuestion[] {
  const charter = ADMIN_ORG_POSITIONS[role] || ADMIN_ORG_POSITIONS.executive_assistant;
  return ULTRA_HARD_ROLE_TEST_BANKS[charter.testTrack] || ULTRA_HARD_ROLE_TEST_BANKS.bureau_exec;
}

export function gradeAdminUltraHardTest(
  role: AdminTeamRole,
  answers: number[]
): {
  scorePct: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  passingScorePct: number;
  details: Array<{ id: string; ok: boolean; rationale: string }>;
} {
  const charter = ADMIN_ORG_POSITIONS[role] || ADMIN_ORG_POSITIONS.executive_assistant;
  const bank = getUltraHardTestQuestionsForRole(role);
  const passingScorePct = charter.eligibilityPrerequisites.ultraHardPassingScorePct || 85;
  let correctCount = 0;
  const details = bank.map((q, idx) => {
    const ok = answers[idx] === q.correctIndex;
    if (ok) correctCount += 1;
    return { id: q.id, ok, rationale: q.rationale };
  });
  const totalQuestions = Math.max(1, bank.length);
  const scorePct = Math.round((correctCount / totalQuestions) * 100);
  return {
    scorePct,
    correctCount,
    totalQuestions,
    passed: scorePct >= passingScorePct,
    passingScorePct,
    details,
  };
}

export interface CandidateEligibilitySnapshot {
  stageOrder: number;
  masteryPct: number;
  completedCoursesCount: number;
  passedJuriesCount: number;
  inefficiencyPoints: number;
  demotionCount: number;
  completedAdminPrepIds: string[];
  hasConfirmedFraud?: boolean;
  isMinorProtected?: boolean;
}

export function extractCandidateSnapshotFromLife(
  life: VirtualLifeState,
  overrides?: Partial<CandidateEligibilitySnapshot>
): CandidateEligibilitySnapshot {
  const skills = life.skills || { langage: 0, logique: 0, economie: 0, social: 0 };
  const avgSkill = Math.round(
    ((skills.langage || 0) + (skills.logique || 0) + (skills.economie || 0) + (skills.social || 0)) / 4
  );
  return {
    stageOrder: getStageOrderFromId(life.currentStageId),
    masteryPct: avgSkill,
    completedCoursesCount: (life.completedCourseIds || []).length,
    passedJuriesCount: (life.passedJuryStageIds || []).length,
    inefficiencyPoints: life.progressionRecords?.inefficiencyPoints ?? 0,
    demotionCount: (life.progressionRecords?.demotionHistory || []).length,
    completedAdminPrepIds: getCompletedAdminPrepIds(life),
    isMinorProtected: Boolean(life.isMinorProtected),
    ...overrides,
  };
}

export function checkCandidateRoleEligibility(
  role: Exclude<AdminTeamRole, 'super_admin'>,
  snap: CandidateEligibilitySnapshot
): {
  eligible: boolean;
  fitScorePct: number;
  unmetRules: string[];
  metRules: string[];
} {
  const charter = ADMIN_ORG_POSITIONS[role];
  const req = charter.eligibilityPrerequisites;
  const unmetRules: string[] = [];
  const metRules: string[] = [];

  if (snap.isMinorProtected) {
    unmetRules.push('Postes administratifs réservés aux comptes majeurs vérifiés (non mineur protégé).');
  } else {
    metRules.push('Statut majeur vérifié');
  }
  if (snap.hasConfirmedFraud) {
    unmetRules.push('Dossier d’intégrité bloqué (fraude confirmée active).');
  } else {
    metRules.push('Intégrité vierge');
  }
  if (snap.stageOrder < req.minStageOrder) {
    unmetRules.push(`Palier académique ${req.minStageOrder} requis (actuel : Palier ${snap.stageOrder}).`);
  } else {
    metRules.push(`Palier ${snap.stageOrder} ≥ ${req.minStageOrder}`);
  }
  if (snap.masteryPct < req.minMasteryPct) {
    unmetRules.push(`Maîtrise moyenne ≥ ${req.minMasteryPct}% requise (actuelle : ${snap.masteryPct}%).`);
  } else {
    metRules.push(`Maîtrise ${snap.masteryPct}% ≥ ${req.minMasteryPct}%`);
  }
  if (snap.completedCoursesCount < req.minCompletedCourses) {
    unmetRules.push(`${req.minCompletedCourses} cours validés requis (actuels : ${snap.completedCoursesCount}).`);
  } else {
    metRules.push(`${snap.completedCoursesCount} cours validés`);
  }
  if (snap.passedJuriesCount < req.minPassedJuries) {
    unmetRules.push(`${req.minPassedJuries} jurys oraux réussis requis (actuels : ${snap.passedJuriesCount}).`);
  } else {
    metRules.push(`${snap.passedJuriesCount} jurys validés`);
  }
  if (snap.inefficiencyPoints > req.maxActiveInefficiencyPoints) {
    unmetRules.push(`Points d’inefficacité actifs (${snap.inefficiencyPoints}) supérieurs au maximum autorisé (${req.maxActiveInefficiencyPoints}).`);
  } else {
    metRules.push('Zéro point d’inefficacité actif');
  }

  const missingPrep = req.requiredAdminPrepIds.filter(
    (id) => !snap.completedAdminPrepIds.includes(id)
  );
  if (missingPrep.length > 0) {
    unmetRules.push(
      `${missingPrep.length} module(s) du parcours préparatoire admin manquant(s) : ${missingPrep.join(', ')}.`
    );
  } else {
    metRules.push(`Tous les pré-stages préparatoires validés (${req.requiredAdminPrepIds.length})`);
  }

  const totalChecks = 8;
  const passedChecks = totalChecks - unmetRules.length;
  const fitScorePct = Math.max(0, Math.min(100, Math.round((passedChecks / totalChecks) * 100)));

  return {
    eligible: unmetRules.length === 0,
    fitScorePct,
    unmetRules,
    metRules,
  };
}

export interface PayrollMemberLine {
  email: string;
  displayName: string;
  role: Exclude<AdminTeamRole, 'super_admin'>;
  roleTitle: string;
  seatType: AdminSeatType;
  isBureauMember: boolean;
  effortPct: number;
  retentionStatus: 'conforme' | 'avertissement' | 'risque_revocation';
  fixedSalaryEligible: boolean;
  salaryUnlockedByEffort: boolean;
  targetMonthlySalaryUsd: number;
  authorizedMonthlySalaryUsd: number;
  proRatedFactor: number;
  reason: string;
}

export interface PayrollEquilibriumSummary {
  totalTreasuryUsd: number;
  safetyFloorUsd: number;
  distributableSurplusUsd: number;
  maxPayrollCapFraction: number;
  maxAuthorizedPayrollPoolUsd: number;
  totalTargetDemandUsd: number;
  totalAllocatedPayrollUsd: number;
  equilibriumStatus: 'equilibre' | 'plafonne_par_tresorerie' | 'gel_tresorerie_insuffisante';
  proRataAppliedFactor: number;
  note: string;
  lines: PayrollMemberLine[];
}

/**
 * Calcule l'équilibre budgétaire strict de la paie administration :
 * - Plancher de trésorerie vitale (50 USD) intouchable
 * - Plafond masse salariale admin <= 35 % de l'excédent distribuable réel
 * - Aucun salaire fixe mensuel pour assistants, collaborateurs et sièges non permanents
 * - Déblocage du salaire fixe permanent uniquement si effort >= seuil requis et rétention conforme
 */
export function computeAdminPayrollEquilibrium(params: {
  totalTreasuryUsd: number;
  safetyFloorUsd?: number;
  maxPayrollCapFraction?: number;
  members: Array<{
    email: string;
    displayName: string;
    role: Exclude<AdminTeamRole, 'super_admin'>;
    seatType?: AdminSeatType;
    effortPct?: number;
    retentionStatus?: 'conforme' | 'avertissement' | 'risque_revocation';
  }>;
}): PayrollEquilibriumSummary {
  const safeTreasury = Math.max(0, Number.isFinite(params.totalTreasuryUsd) ? params.totalTreasuryUsd : 0);
  const safetyFloorUsd = Math.max(20, params.safetyFloorUsd ?? 50);
  const maxPayrollCapFraction = Math.max(0.05, Math.min(0.45, params.maxPayrollCapFraction ?? 0.35));
  const distributableSurplusUsd = Math.max(0, Math.round((safeTreasury - safetyFloorUsd) * 100) / 100);
  const maxAuthorizedPayrollPoolUsd =
    Math.round(distributableSurplusUsd * maxPayrollCapFraction * 100) / 100;

  const rawLines = params.members.map((m) => {
    const charter = ADMIN_ORG_POSITIONS[m.role] || ADMIN_ORG_POSITIONS.support_moderator;
    const seatType: AdminSeatType =
      m.seatType || (isNonPermanentDefaultRole(m.role) ? 'non_permanent' : charter.seatCategory);
    const effortPct = Math.max(0, Math.min(100, Math.round(m.effortPct ?? 0)));
    const retentionStatus = m.retentionStatus || 'conforme';

    // Règle explicite : seuls les membres permanents sur un poste permanent débloquent un salaire fixe mensuel.
    // Tous les assistants, collaborateurs et membres non permanents sont exclus du salaire fixe permanent.
    const fixedSalaryEligible =
      seatType === 'permanent' &&
      charter.compensationPolicy.fixedSalaryEligible &&
      !isNonPermanentDefaultRole(m.role);

    const requiredEffort = charter.compensationPolicy.minEffortPctToUnlockSalary;
    const salaryUnlockedByEffort =
      fixedSalaryEligible && effortPct >= requiredEffort && retentionStatus === 'conforme';

    const targetMonthlySalaryUsd = fixedSalaryEligible
      ? charter.compensationPolicy.monthlyFixedSalaryTargetUsd
      : 0;

    let reason = '';
    if (!fixedSalaryEligible) {
      reason =
        'Poste non permanent / assistant / collaborateur : exclu du salaire fixe permanent (progression par mérite).';
    } else if (retentionStatus !== 'conforme') {
      reason = `Rétention « ${retentionStatus} » : salaire fixe suspendu jusqu’à régularisation.`;
    } else if (!salaryUnlockedByEffort) {
      reason = `Effort mensuel vérifié insuffisant (${effortPct}% < ${requiredEffort}% requis pour débloquer le fixe).`;
    } else if (maxAuthorizedPayrollPoolUsd <= 0) {
      reason = `Trésorerie au plancher de sécurité (${safeTreasury.toFixed(2)} $ ≤ ${safetyFloorUsd} $) : salaire gelé par prudence.`;
    } else {
      reason = `Effort vérifié (${effortPct}% ≥ ${requiredEffort}%) : salaire fixe éligible au prorata de trésorerie.`;
    }

    return {
      email: m.email,
      displayName: m.displayName,
      role: m.role,
      roleTitle: charter.title,
      seatType,
      isBureauMember: charter.isBureauMember,
      effortPct,
      retentionStatus,
      fixedSalaryEligible,
      salaryUnlockedByEffort,
      targetMonthlySalaryUsd,
      requestedUsd: salaryUnlockedByEffort ? targetMonthlySalaryUsd : 0,
      reason,
    };
  });

  const totalTargetDemandUsd =
    Math.round(rawLines.reduce((acc, l) => acc + l.requestedUsd, 0) * 100) / 100;

  let proRataAppliedFactor = 1;
  if (maxAuthorizedPayrollPoolUsd <= 0 || totalTargetDemandUsd <= 0) {
    proRataAppliedFactor = maxAuthorizedPayrollPoolUsd <= 0 ? 0 : 1;
  } else if (totalTargetDemandUsd > maxAuthorizedPayrollPoolUsd) {
    proRataAppliedFactor = maxAuthorizedPayrollPoolUsd / totalTargetDemandUsd;
  }

  const lines: PayrollMemberLine[] = rawLines.map((l) => {
    const authorized =
      l.requestedUsd > 0 && maxAuthorizedPayrollPoolUsd > 0
        ? Math.round(l.requestedUsd * proRataAppliedFactor * 100) / 100
        : 0;
    return {
      email: l.email,
      displayName: l.displayName,
      role: l.role,
      roleTitle: l.roleTitle,
      seatType: l.seatType,
      isBureauMember: l.isBureauMember,
      effortPct: l.effortPct,
      retentionStatus: l.retentionStatus,
      fixedSalaryEligible: l.fixedSalaryEligible,
      salaryUnlockedByEffort: l.salaryUnlockedByEffort,
      targetMonthlySalaryUsd: l.targetMonthlySalaryUsd,
      authorizedMonthlySalaryUsd: authorized,
      proRatedFactor: l.requestedUsd > 0 ? Math.round(proRataAppliedFactor * 1000) / 1000 : 0,
      reason: l.reason,
    };
  });

  const totalAllocatedPayrollUsd =
    Math.round(lines.reduce((acc, l) => acc + l.authorizedMonthlySalaryUsd, 0) * 100) / 100;

  let equilibriumStatus: PayrollEquilibriumSummary['equilibriumStatus'] = 'equilibre';
  if (maxAuthorizedPayrollPoolUsd <= 0) {
    equilibriumStatus = 'gel_tresorerie_insuffisante';
  } else if (totalTargetDemandUsd > maxAuthorizedPayrollPoolUsd) {
    equilibriumStatus = 'plafonne_par_tresorerie';
  }

  const note =
    equilibriumStatus === 'gel_tresorerie_insuffisante'
      ? `Trésorerie disponible (${safeTreasury.toFixed(2)} $) ≤ plancher vital (${safetyFloorUsd} $). Aucun salaire fixe versé afin de protéger la survie de la plateforme.`
      : equilibriumStatus === 'plafonne_par_tresorerie'
      ? `Enveloppe plafonnée à ${maxAuthorizedPayrollPoolUsd.toFixed(2)} $ (35 % de l’excédent). Les salaires fixes permanents débloqués sont ajustés au prorata (${Math.round(proRataAppliedFactor * 100)} %) sans jamais créer de déficit.`
      : `Équilibre budgétaire respecté : ${totalAllocatedPayrollUsd.toFixed(2)} $ alloués sur un plafond soutenable de ${maxAuthorizedPayrollPoolUsd.toFixed(2)} $.`;

  return {
    totalTreasuryUsd: Math.round(safeTreasury * 100) / 100,
    safetyFloorUsd,
    distributableSurplusUsd,
    maxPayrollCapFraction,
    maxAuthorizedPayrollPoolUsd,
    totalTargetDemandUsd,
    totalAllocatedPayrollUsd,
    equilibriumStatus,
    proRataAppliedFactor: Math.round(proRataAppliedFactor * 1000) / 1000,
    note,
    lines,
  };
}
