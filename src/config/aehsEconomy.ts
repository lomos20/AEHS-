/**
 * Source de vérité unique pour la politique économique AEHS.
 * Modèle de mérite en deux unités :
 *  - XP : progression, apprentissage quotidien, révisions (non convertible, jamais d'argent).
 *  - AEHS Coins (AC) : jalons rares vérifiés côté serveur (gelés à 0 AC tant que
 *    la monétisation et les moyens de paiement ne sont pas activés).
 *
 * IMPORTANT : la liste d'autorisation des comptes fondateurs n'est JAMAIS stockée ici.
 * Elle est vérifiée exclusivement côté serveur via GET /api/auth/entitlements.
 */

export type AehsEconomyMode = 'pre_monetization_frozen' | 'internal_utility' | 'funded_rewards';

export const AEHS_ECONOMY_MODE: AehsEconomyMode = 'pre_monetization_frozen';
export const AEHS_INITIAL_COINS = 0;
export const AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS = 30;
export const AEHS_REFERRAL_FREEZE_DAYS = 30;

export interface CoinRewardRule {
  id: string;
  label: string;
  proofRequired: string;
  amountAc: number;
  monthlyCapAc: number;
  category: 'pedagogical' | 'regularity';
}

export const AEHS_PEDAGOGICAL_REWARD_RULES: CoinRewardRule[] = [
  {
    id: 'official_exam_pass',
    label: 'Examen officiel de passage',
    proofRequired: 'Réussite autonome vérifiée, score ≥ 85 %',
    amountAc: 8,
    monthlyCapAc: 16,
    category: 'pedagogical',
  },
  {
    id: 'durable_mastery_d30',
    label: 'Maîtrise durable J+30',
    proofRequired: 'Test inédit vérifié, score ≥ 90 %',
    amountAc: 10,
    monthlyCapAc: 10,
    category: 'pedagogical',
  },
  {
    id: 'jury_ai_defense',
    label: 'Soutenance Jury IA',
    proofRequired: 'Grille de compétences validée et contrôle anti-triche',
    amountAc: 10,
    monthlyCapAc: 10,
    category: 'pedagogical',
  },
  {
    id: 'tutorial_project_complete',
    label: 'Projet tutoriel complet',
    proofRequired: 'Livrables, versions et évaluation ≥ 85 %',
    amountAc: 12,
    monthlyCapAc: 12,
    category: 'pedagogical',
  },
  {
    id: 'virtual_internship_complete',
    label: 'Stage virtuel complet',
    proofRequired: 'Missions chronologiques et livrables validés',
    amountAc: 10,
    monthlyCapAc: 10,
    category: 'pedagogical',
  },
  {
    id: 'professional_track_complete',
    label: 'Parcours professionnel',
    proofRequired: 'Évaluation finale et démonstration de compétences',
    amountAc: 15,
    monthlyCapAc: 15,
    category: 'pedagogical',
  },
  {
    id: 'pedagogical_contribution',
    label: 'Contribution pédagogique',
    proofRequired: 'Contribution originale approuvée par un administrateur',
    amountAc: 3,
    monthlyCapAc: 6,
    category: 'pedagogical',
  },
  {
    id: 'verified_bug_report',
    label: 'Signalement de bug',
    proofRequired: 'Bug reproductible, confirmé et corrigé',
    amountAc: 2,
    monthlyCapAc: 4,
    category: 'pedagogical',
  },
  {
    id: 'verified_mentoring',
    label: 'Mentorat documenté',
    proofRequired: 'Accompagnement confirmé par le bénéficiaire et contrôlé',
    amountAc: 3,
    monthlyCapAc: 6,
    category: 'pedagogical',
  },
  {
    id: 'streak_7d',
    label: 'Parcours de 7 jours',
    proofRequired: '7 jours distincts, 5 séances validées et 2 évaluations',
    amountAc: 1,
    monthlyCapAc: 1,
    category: 'regularity',
  },
  {
    id: 'streak_30d',
    label: 'Parcours de 30 jours',
    proofRequired: '20 jours d’activité, 12 évaluations et progression vérifiée',
    amountAc: 3,
    monthlyCapAc: 3,
    category: 'regularity',
  },
];

export const AEHS_REFERRAL_POLICY = {
  levels: 2,
  coinsPerQualifiedInvite: 5, // Niveau 1 (direct)
  level2CoinsPerQualifiedInvite: 1, // Niveau 2 (indirect, prime fixe pédagogique uniquement)
  maxQualifiedPerMonth: 3,
  maxCoinsPerMonth: 15,
  maxCoinsPerYear: 60,
  freezeDays: AEHS_REFERRAL_FREEZE_DAYS,
  inviteeSignupBonusAc: 0,
  requiredDistinctDays: 10,
  requiredSessions: 10,
  requiredUnseenExamScorePct: 80,
  requiresDelayedRevision: true,
  antiFraudPrinciples: [
    'Interdiction de l’auto-parrainage et des faux comptes.',
    'Aucune sanction automatique sur un Wi-Fi partagé (école/famille) ou un compte populaire vérifié.',
    '2 niveaux maximum à prime fixe pédagogique uniquement (5 AC niveau 1, 1 AC niveau 2) : aucune commission en % sur les gains futurs des filleuls et aucun paiement pour participer.',
    'Chaque palier exige la même preuve pédagogique réelle (10 séances / 10 jours distincts / examen ≥ 80 % / révision différée).',
    'Mise en attente et contrôle anti-fraude 30 jours avant disponibilité.',
    'Revue juridique locale obligatoire avant toute conversion monétaire (risque de requalification pyramidale si non encadré).',
  ],
} as const;

export interface ReconciledAcCapInput {
  pedagogicalAcThisMonth: number;
  referralAcThisMonth: number;
  requestedAc: number;
  globalMonthlyCapAc?: number;
  referralMonthlyCapAc?: number;
}

/**
 * Conciliation stricte du plafond mensuel global (30 AC/mois par défaut) et des plafonds
 * de parrainage/règles afin qu'aucun parrainage ne permette de contourner le plafond global (20.3).
 */
export function reconcileMonthlyAcCaps(input: ReconciledAcCapInput): {
  allowedAc: number;
  globalCapAc: number;
  remainingGlobalAc: number;
  reason?: string;
} {
  const globalCap = Math.max(0, Math.round(input.globalMonthlyCapAc ?? AEHS_MAX_MONTHLY_PEDAGOGICAL_COINS));
  const usedGlobal = Math.max(0, Math.round(input.pedagogicalAcThisMonth)) + Math.max(0, Math.round(input.referralAcThisMonth));
  const remainingGlobal = Math.max(0, globalCap - usedGlobal);
  const requested = Math.max(0, Math.round(input.requestedAc));
  const allowedAc = Math.min(requested, remainingGlobal);
  if (allowedAc < requested) {
    return {
      allowedAc,
      globalCapAc: globalCap,
      remainingGlobalAc: remainingGlobal,
      reason: `Plafond mensuel global concilié atteint (${usedGlobal}/${globalCap} AC cumulés incluant le parrainage).`,
    };
  }
  return {
    allowedAc,
    globalCapAc: globalCap,
    remainingGlobalAc: remainingGlobal,
  };
}

export interface CountryComplianceRule {
  code: string;
  name: string;
  p2pTransfersAllowed: boolean;
  p2pLegalNote: string;
  minorConsentAge: number;
  dataProtectionLaw: string;
  parentalRule: string;
  cashRedemptionStatus: 'legal_review_required' | 'blocked_pending_license';
  maxRetentionDaysForSecurityLogs: number;
}

export const AEHS_COUNTRY_COMPLIANCE_RULES: CountryComplianceRule[] = [
  {
    code: 'CD',
    name: 'République Démocratique du Congo (RDC)',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — encadrement monnaie électronique BCC requis.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Code du numérique (Ord.-loi n° 23/010) & Loi n° 23/012',
    parentalRule: 'Intervention du titulaire de l’autorité parentale (art. 247 Ord.-loi 23/010 & Loi n° 09/001).',
    cashRedemptionStatus: 'blocked_pending_license',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'CG',
    name: 'République du Congo',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — réglementation BEAC / monnaie électronique.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Loi n° 29-2019 (protection des données personnelles)',
    parentalRule: 'Consentement parental requis pour les mineurs.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'CI',
    name: 'Côte d’Ivoire',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — réglementation BCEAO requise.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Loi n° 2013-450 (ARTCI)',
    parentalRule: 'Autorisation parentale vérifiable requise.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'SN',
    name: 'Sénégal',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — réglementation BCEAO requise.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Loi n° 2008-12 (CDP)',
    parentalRule: 'Consentement parental requis pour les mineurs.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'CM',
    name: 'Cameroun',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — réglementation BEAC requise.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Cadre cybersécurité & protection des données Cameroun',
    parentalRule: 'Autorisation parentale requise.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'RW',
    name: 'Rwanda',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — revue réglementaire BNR requise.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Law No. 058/2021 on Data Protection and Privacy',
    parentalRule: 'Consentement du tuteur légal pour les mineurs.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'MA',
    name: 'Maroc',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — cadre Bank Al-Maghrib.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Loi n° 09-08 (CNDP)',
    parentalRule: 'Autorisation du représentant légal requise.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 90,
  },
  {
    code: 'FR',
    name: 'France',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — directive DSP2 / monnaie électronique ACPR.',
    minorConsentAge: 15,
    dataProtectionLaw: 'RGPD & Loi Informatique et Libertés (CNIL)',
    parentalRule: 'Consentement conjoint parent/mineur sous 15 ans (RGPD art. 8).',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 60,
  },
  {
    code: 'BE',
    name: 'Belgique',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — cadre DSP2 / BNB.',
    minorConsentAge: 13,
    dataProtectionLaw: 'RGPD & Loi belge du 30 juillet 2018 (APD)',
    parentalRule: 'Consentement parental sous 13 ans.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 60,
  },
  {
    code: 'CA',
    name: 'Canada',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — cadre FINTRAC / PSP.',
    minorConsentAge: 18,
    dataProtectionLaw: 'PIPEDA / Loi 25 (Québec)',
    parentalRule: 'Consentement parental vérifiable selon la province.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 60,
  },
  {
    code: 'US',
    name: 'États-Unis',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par défaut — réglementation Money Transmitter FinCEN/États.',
    minorConsentAge: 13,
    dataProtectionLaw: 'COPPA / lois d’États (ex. CCPA)',
    parentalRule: 'Consentement parental vérifiable strict sous 13 ans (COPPA).',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 60,
  },
  {
    code: 'OTHER',
    name: 'Autre pays (Défaut international prudent)',
    p2pTransfersAllowed: false,
    p2pLegalNote: 'Désactivé par prudence jusqu’à validation juridique locale.',
    minorConsentAge: 18,
    dataProtectionLaw: 'Principes internationaux de minimisation des données',
    parentalRule: 'Autorisation parentale requise pour tout utilisateur mineur.',
    cashRedemptionStatus: 'legal_review_required',
    maxRetentionDaysForSecurityLogs: 60,
  },
];

export function getCountryComplianceRule(code?: string): CountryComplianceRule {
  const norm = (code || 'CD').trim().toUpperCase();
  return (
    AEHS_COUNTRY_COMPLIANCE_RULES.find((r) => r.code === norm) ||
    AEHS_COUNTRY_COMPLIANCE_RULES[AEHS_COUNTRY_COMPLIANCE_RULES.length - 1]
  );
}

export const AEHS_ZERO_REWARD_ACTIONS = [
  'Création d’un compte ou première connexion',
  'Séance ordinaire validée',
  'Révision d’un cours déjà validé',
  'Répétition d’un exercice déjà rémunéré',
  'Test de positionnement initial',
  'Utilisation du Mode Focus (bonus en XP uniquement)',
  'Simple présence quotidienne ou consultation de document',
  'Échec à un examen',
  'Simple invitation envoyée sans parcours réel complété',
] as const;

/**
 * Hypothèse de lancement prudent (capital personnel de 100 $) & solvabilité dynamique.
 * Pm = min(Bm, 0,20 × Rm) : la cagnotte mensuelle ne dépasse jamais 20 % de la réserve.
 */
export const AEHS_CAPITAL_MODEL = {
  launchCapitalUsd: 100,
  experimentalReserveUsd: 20, // Rm initiale
  operationsCapitalUsd: 80, // Protégé pour les opérations du projet
  monthlyBudgetTargetUsd: 5, // Bm cible initiale
  reserveCapFraction: 0.2,
  liquidityAnchorAc: 400, // Plancher anti-pic artificiel quand l'offre est très faible
  minSpotRateUsd: 0.001,
  maxSpotRateUsd: 0.25,
  defaultSubscriptionToReserveShare: 0.25,
  estimatedMobileMoneyFeeUsd: 0.25,
  mobileMoneyFeeStatus: 'estimation_contractuelle_non_verifiee' as const,
  pastSubscriptionRuleStatus: 'en_revue_juridique_protection_acces_gratuit' as const,
  minWithdrawalUsd: 1,
  maxInitialWithdrawalUsd: 1,
  minAccountAgeDays: 30,
  coinFreezeDays: 30,
  freeMonthlyWithdrawalLimit: 1,
  premiumMonthlyWithdrawalLimit: 3,
} as const;

export function computeMonthlyPoolUsd(
  reserveUsd: number,
  monthlyBudgetUsd: number = AEHS_CAPITAL_MODEL.monthlyBudgetTargetUsd
): number {
  const safeReserve = Math.max(0, Number.isFinite(reserveUsd) ? reserveUsd : 0);
  const safeBudget = Math.max(0, Number.isFinite(monthlyBudgetUsd) ? monthlyBudgetUsd : 0);
  return Math.round(Math.min(safeBudget, safeReserve * AEHS_CAPITAL_MODEL.reserveCapFraction) * 100) / 100;
}

export function computeSpotRateUsd(poolUsd: number, eligibleSupplyAc: number): number {
  const safePool = Math.max(0, Number.isFinite(poolUsd) ? poolUsd : 0);
  const safeSupply = Math.max(0, Number.isFinite(eligibleSupplyAc) ? eligibleSupplyAc : 0);
  const denom = Math.max(safeSupply, AEHS_CAPITAL_MODEL.liquidityAnchorAc);
  const raw = safePool / denom;
  const clamped = Math.max(
    AEHS_CAPITAL_MODEL.minSpotRateUsd,
    Math.min(AEHS_CAPITAL_MODEL.maxSpotRateUsd, raw)
  );
  return Math.round(clamped * 10000) / 10000;
}

export interface MonetizationPlanSpec {
  id: 'gratuit' | 'badge_bleu' | 'premium';
  name: string;
  indicativeMonthlyUsd: number;
  billingLabel: string;
  withdrawalWindowsPerMonth: number;
  summary: string;
  features: string[];
  caveat: string;
}

export const AEHS_MONETIZATION_PLANS: MonetizationPlanSpec[] = [
  {
    id: 'gratuit',
    name: 'Gratuit',
    indicativeMonthlyUsd: 0,
    billingLabel: '0 $ / mois',
    withdrawalWindowsPerMonth: 1,
    summary: 'Accès pédagogique intégral aux 16 paliers, 168 cours et examens sans aucun AEHS Coin requis.',
    features: [
      'Tous les cours, révisions, exercices et examens accessibles avec 0 AC',
      'XP de progression et suivi de maîtrise complets',
      '1 fenêtre de retrait indicatif / mois (uniquement si cagnotte financée et validée)',
    ],
    caveat:
      'En cours de revue juridique (20.3) : la condition historique d’abonnement passé pour un compte gratuit est suspendue pour réexamen afin de ne pas transformer l’accès gratuit en obligation indirecte d’achat. Aucun prélèvement ni retrait réel n’est actif.',
  },
  {
    id: 'badge_bleu',
    name: 'Badge Bleu Vérifié',
    indicativeMonthlyUsd: 1.5,
    billingLabel: '≈ 1,50 $ / mois (hypothèse indicative)',
    withdrawalWindowsPerMonth: 1,
    summary: 'Vérification renouvelable du compte (hypothèse de conception non facturée en mode gelé).',
    features: [
      'Badge de compte vérifié anti-fraude',
      'Statut vérifié en interface sans garantie de retrait',
      'Part hypothétique des recettes allouée à la réserve expérimentale (Rm)',
    ],
    caveat:
      'Le Badge Bleu ne garantit ni un revenu ni la disponibilité de la cagnotte mensuelle (Pm = 4 USD au lancement expérimental). Aucun paiement réel n’est activé.',
  },
  {
    id: 'premium',
    name: 'Premium',
    indicativeMonthlyUsd: 5,
    billingLabel: '≈ 5,00 $ / mois (hypothèse indicative)',
    withdrawalWindowsPerMonth: 3,
    summary: 'Confort avancé, quotas IA élargis et 3 fenêtres de demande soumises au pool collectif Pm.',
    features: [
      'Outils confort & quotas IA pédagogiques étendus',
      'Jusqu’à 3 fenêtres / mois (ne garantit pas un paiement au-delà de Pm = 4 USD/mois)',
      'Contribue potentiellement au renforcement de la réserve Rm',
    ],
    caveat:
      'Premium n’est jamais une promesse de gain financier : les retraits restent limités par le plafond individuel (1 $ initial) et la cagnotte collective globale Pm.',
  },
];

export type SubscriptionTier = 'gratuit' | 'badge_bleu' | 'premium';

/**
 * Les 10 responsabilités institutionnelles (Chapitre 8) intégrant et alignant les 4 rôles techniques initiaux :
 * finance_manager, fraud_analyst, compliance_officer et support_moderator.
 */
export type AdminTeamRole =
  | 'super_admin'
  | 'secretary_general'
  | 'operations_director'
  | 'pedagogical_director'
  | 'exams_certifications'
  | 'fraud_analyst'
  | 'finance_manager'
  | 'compliance_officer'
  | 'security_it'
  | 'research_knowledge'
  | 'partnerships_dev'
  | 'hr_talent_director'
  | 'quality_accreditation_lead'
  | 'treasury_budget_controller'
  | 'career_placement_director'
  | 'support_moderator'
  | 'executive_assistant'
  | 'pedagogical_collaborator'
  | 'integrity_junior_investigator'
  | 'hr_recruitment_coordinator'
  | 'community_support_assistant'
  | 'partnerships_scout';

export const ADMIN_TEAM_ROLE_LABELS: Record<AdminTeamRole, string> = {
  super_admin: '1. Super Admin — Fondateur (Bureau)',
  operations_director: '2. Direction des opérations (Permanent · Bureau)',
  pedagogical_director: '3. Direction pédagogique (Permanent · Bureau)',
  exams_certifications: '4. Examens et certifications (Permanent)',
  fraud_analyst: '5. Discipline et intégrité — Analyste Anti-Fraude (Permanent)',
  finance_manager: '6. Direction financière — Finance & Réserve (Permanent · Bureau)',
  compliance_officer: '7. Conformité et protection — Pays & Mineurs (Permanent · Bureau)',
  security_it: '8. Sécurité et informatique (Permanent · Bureau)',
  research_knowledge: '9. Recherche et connaissances (Permanent)',
  partnerships_dev: '10. Partenariats et développement (Permanent)',
  secretary_general: 'Secrétaire Général(e) de l’Académie (Permanent · Bureau)',
  hr_talent_director: 'Direction RH, Recrutement & Carrières (Permanent · Bureau)',
  quality_accreditation_lead: 'Direction Qualité, Audits & Accréditation (Permanent)',
  treasury_budget_controller: 'Contrôleur Trésorerie, Paie & Équilibre (Permanent)',
  career_placement_director: 'Direction Insertion Professionnelle & Offres Réelles (Permanent)',
  support_moderator: 'Support & Modération (Non Permanent · Sans salaire fixe)',
  executive_assistant: 'Assistant(e) Exécutif(ve) du Bureau (Non Permanent · Sans salaire fixe)',
  pedagogical_collaborator: 'Collaborateur(trice) Pédagogique & Tutorat (Non Permanent · Sans salaire fixe)',
  integrity_junior_investigator: 'Enquêteur(trice) Junior Intégrité & Surveillance (Non Permanent · Sans salaire fixe)',
  hr_recruitment_coordinator: 'Coordinateur(trice) Recrutement & Dossiers CV (Non Permanent · Sans salaire fixe)',
  community_support_assistant: 'Assistant(e) Support & Modération Communauté (Non Permanent · Sans salaire fixe)',
  partnerships_scout: 'Chargé(e) de Veille Entreprises & Offres Officielles (Non Permanent · Sans salaire fixe)',
};

export interface InstitutionalResponsibilitySpec {
  order: number;
  role: AdminTeamRole;
  title: string;
  mission: string;
  essentialLimits: string;
  requiresHardwareOrMfa: boolean;
}

export const ADMIN_INSTITUTIONAL_RESPONSIBILITIES: InstitutionalResponsibilitySpec[] = [
  {
    order: 1,
    role: 'super_admin',
    title: 'Super Admin — Fondateur',
    mission: 'Direction générale, nominations, révocations, stratégie et validation finale des opérations critiques.',
    essentialLimits: 'MFA/passkey obligatoire ; actions critiques journalisées ; double validation recommandée.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 2,
    role: 'operations_director',
    title: 'Direction des opérations',
    mission: 'Coordination des services, planning, ressources humaines et continuité d’activité.',
    essentialLimits: 'Ne modifie pas les soldes AC, résultats académiques ni preuves disciplinaires.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 3,
    role: 'pedagogical_director',
    title: 'Direction pédagogique',
    mission: 'Programmes, cours, Université permanente, évolution des contenus et qualité pédagogique.',
    essentialLimits: 'Publie selon workflow de validation ; ne décide pas seule des sanctions.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 4,
    role: 'exams_certifications',
    title: 'Examens et certifications',
    mission: 'Banques de questions, sessions, résultats, jurys, concours et certificats.',
    essentialLimits: 'Ne modifie pas les règles financières ni les journaux d’intégrité.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 5,
    role: 'fraud_analyst',
    title: 'Discipline et intégrité',
    mission: 'Enquêtes, dossiers disciplinaires, mesures conservatoires et décisions motivées susceptibles d’appel.',
    essentialLimits: 'Décisions graves humaines uniquement ; séparation enquête/décision et IA purement consultative.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 6,
    role: 'finance_manager',
    title: 'Direction financière',
    mission: 'Budgets, comptabilité, réserve Rm, plans et contrôles de solvabilité.',
    essentialLimits: 'Aucun crédit manuel direct d’AC ; rapprochements et doubles validations requises.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 7,
    role: 'compliance_officer',
    title: 'Conformité et protection',
    mission: 'Règles pays, vie privée, consentements, conservation des données et protection des mineurs.',
    essentialLimits: 'Peut bloquer une fonctionnalité non conforme ; ne peut pas modifier les résultats académiques.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 8,
    role: 'security_it',
    title: 'Sécurité et informatique',
    mission: 'Infrastructure, authentification, incidents, contrôles d’accès et sauvegardes.',
    essentialLimits: 'Accès technique contrôlé ; aucune suppression silencieuse des journaux d’audit.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 9,
    role: 'research_knowledge',
    title: 'Recherche et connaissances',
    mission: 'Laboratoires virtuels, corpus Knowledge Center, publications scientifiques et modération de sources.',
    essentialLimits: 'Respect des droits d’auteur, citations, confidentialité et revue scientifique humaine.',
    requiresHardwareOrMfa: true,
  },
  {
    order: 10,
    role: 'partnerships_dev',
    title: 'Partenariats et développement',
    mission: 'Sponsors, entreprises, concours, formations spécialisées et modèle de croissance.',
    essentialLimits: 'Aucun pouvoir de modifier les classements, les jurys ou les résultats des concours.',
    requiresHardwareOrMfa: true,
  },
];

export interface ServerEntitlements {
  verified: boolean;
  isFounder: boolean;
  isSuperAdmin: boolean;
  teamRole: AdminTeamRole | null;
  canAccessAdminDashboard: boolean;
  adminPermissions: string[];
  mfaVerified?: boolean;
  recentReauthIso?: string | null;
  unlimitedAccess: boolean;
  allStagesUnlocked: boolean;
  coinRestrictionsBypassed: boolean;
  illustrativeCoinsOnly: boolean;
  subscriptionTier: SubscriptionTier;
  hasEverSubscribed: boolean;
  blueBadgeActive: boolean;
  message?: string;
}

export const DEFAULT_ORDINARY_ENTITLEMENTS: ServerEntitlements = {
  verified: false,
  isFounder: false,
  isSuperAdmin: false,
  teamRole: null,
  canAccessAdminDashboard: false,
  adminPermissions: [],
  mfaVerified: false,
  recentReauthIso: null,
  unlimitedAccess: false,
  allStagesUnlocked: false,
  coinRestrictionsBypassed: false,
  illustrativeCoinsOnly: false,
  subscriptionTier: 'gratuit',
  hasEverSubscribed: false,
  blueBadgeActive: false,
};

export interface AdminAuditEntry {
  id: string;
  actorEmail: string;
  actorRole: AdminTeamRole;
  action: string;
  target: string;
  previousValue?: string;
  nextValue?: string;
  reason: string;
  correlationId?: string;
  result?: 'success' | 'denied' | 'pending_approval';
  createdAtIso: string;
}

export type AdminSeatType = 'permanent' | 'non_permanent';
export type GovernanceVoteChoice = 'pour' | 'contre' | 'neutre';
export type GovernanceVoteType =
  | 'novel_competition_launch'
  | 'novel_competition_keep_retire'
  | 'policy_proposal';
export type GovernanceVoteStatus =
  | 'pending_super_admin_launch'
  | 'open'
  | 'closed'
  | 'rejected_launch';

export type CompetitionFrequency =
  | 'journalier'
  | 'j3'
  | 'hebdomadaire'
  | 'mensuel'
  | 'trimestriel'
  | 'semestriel'
  | 'annuel'
  | 'exceptionnel';

export const COMPETITION_FREQUENCY_LABELS: Record<CompetitionFrequency, string> = {
  journalier: 'Journalier',
  j3: 'Tous les 3 jours (J3)',
  hebdomadaire: 'Hebdomadaire',
  mensuel: 'Mensuel',
  trimestriel: 'Trimestriel',
  semestriel: 'Semestriel',
  annuel: 'Annuel',
  exceptionnel: 'Inédit / Spécial',
};

export type CompetitionSkillDomain = 'langage' | 'logique' | 'economie' | 'social';

export interface GovernanceVoteBallot {
  voterEmail: string;
  voterName: string;
  voterRole: Exclude<AdminTeamRole, 'super_admin'>;
  seatType: AdminSeatType;
  weightSnapshot: number;
  choice: GovernanceVoteChoice;
  comment?: string;
  castAtIso: string;
}

export interface GovernanceVoteRecord {
  id: string;
  voteType: GovernanceVoteType;
  title: string;
  description: string;
  targetEditionId?: string;
  proposedByEmail: string;
  proposedByRole: AdminTeamRole;
  createdAtIso: string;
  launchedByEmail?: string;
  launchedAtIso?: string;
  /** null = sans délai de clôture (ex : concours inédits proposés par l'IA) */
  deadlineIso: string | null;
  status: GovernanceVoteStatus;
  ballots: GovernanceVoteBallot[];
  eligibleVoterCountSnapshot?: number;
  closedAtIso?: string;
  closedReason?: 'all_voted' | 'deadline_expired' | 'super_admin_early_decision' | 'rejected_launch';
  /** Issue pondérée des membres administrateurs (hors Super Admin qui ne vote pas) */
  majorityOutcome?: GovernanceVoteChoice;
  pourPct?: number;
  contrePct?: number;
  neutrePct?: number;
  totalCastWeight?: number;
  /** Décision souveraine finale du Super Administrateur */
  superAdminDecision?: 'adopt' | 'reject' | 'keep' | 'retire';
  superAdminDecidedByEmail?: string;
  superAdminDecidedAtIso?: string;
  superAdminDecisionNote?: string;
  superAdminOverrodeMajority?: boolean;
}

export interface AdminTeamMember {
  email: string;
  displayName: string;
  role: Exclude<AdminTeamRole, 'super_admin'>;
  seatType?: AdminSeatType;
  seatOrder?: number;
  voteWeight?: number;
  voteWeightUpdatedAtIso?: string;
  assignedByEmail: string;
  assignedAtIso: string;
  active: boolean;
  status?: 'pending_invite' | 'pending_super_admin_activation' | 'active' | 'revoked';
  mfaEnrolled?: boolean;
  activatedByEmail?: string;
  activatedAtIso?: string;
  revokedByEmail?: string;
  revokedAtIso?: string;
  revocationReason?: string;
}

export interface AdminInviteRecord {
  id: string;
  tokenHash: string;
  invitedEmail: string;
  displayName: string;
  role: Exclude<AdminTeamRole, 'super_admin'>;
  createdByEmail: string;
  createdAtIso: string;
  expiresAtIso: string;
  status: 'pending' | 'accepted_pending_activation' | 'activated' | 'revoked' | 'expired';
  acceptedAtIso?: string;
}

export interface DualApprovalRequest {
  id: string;
  actionType:
    | 'revoke_admin'
    | 'update_emission_rules'
    | 'toggle_withdrawals'
    | 'update_country_compliance'
    | 'permanent_account_deletion'
    | 'publish_sensitive_course';
  title: string;
  payload: Record<string, unknown>;
  requestedByEmail: string;
  requestedByRole: AdminTeamRole;
  reason: string;
  createdAtIso: string;
  status: 'pending_second_approver' | 'approved' | 'rejected';
  decidedByEmail?: string;
  decidedAtIso?: string;
  decisionNote?: string;
}

export type DisciplineCaseStatus = 'open' | 'watch' | 'cleared' | 'confirmed_fraud';
export type DisciplineIncidentLevel = 1 | 2 | 3;
export type DisciplineMeasureType =
  | 'avertissement'
  | 'accompagnement_pedagogique'
  | 'restriction_temporaire'
  | 'probation'
  | 'suspension_privileges'
  | 'suspension_compte'
  | 'retrogradation_statut'
  | 'revocation_qualite'
  | 'suppression_definitive';

export interface DisciplineAppealRecord {
  id: string;
  caseId: string;
  appellantUid: string;
  appellantEmail: string;
  submittedAtIso: string;
  defenseText: string;
  evidenceSummary: string;
  status: 'pending_review' | 'maintained' | 'modified' | 'annulled_reinstated';
  reviewedByEmail?: string;
  reviewedAtIso?: string;
  reviewDecisionNote?: string;
}

export interface DisciplineCaseRecord {
  id: string;
  subjectUid?: string;
  subjectEmail?: string;
  subjectLabel: string;
  level: DisciplineIncidentLevel;
  category: 'referral_spike' | 'multi_account' | 'exam_replay' | 'withdrawal_review' | 'shared_network' | 'plagiarism';
  status: DisciplineCaseStatus;
  detectedBy: 'ai_signal' | 'human_report' | 'system_rule';
  detectorEmail?: string;
  summary: string;
  evidenceNote: string;
  explanationToLearner: string;
  learnerDefense?: string;
  learnerDefenseAtIso?: string;
  proposedMeasure?: DisciplineMeasureType;
  finalMeasure?: DisciplineMeasureType;
  finalizedByHumanEmail?: string;
  finalizedAtIso?: string;
  aiCannotFinalizeGraveSanction: true;
  contestable: boolean;
  appealDeadlineIso?: string;
  appeals: DisciplineAppealRecord[];
  createdAtIso: string;
  updatedAtIso: string;
  decisionNote?: string;
}

export type ReversibleCareerStatus =
  | 'Actif'
  | 'À réévaluer'
  | 'Probation'
  | 'Suspendu'
  | 'Rétrogradé'
  | 'Révoqué';

export type KnowledgeVerdict =
  | 'Pertinent et validable'
  | 'À vérifier'
  | 'Non pertinent'
  | 'En quarantaine';

export interface AdminFraudCase {
  id: string;
  subjectLabel: string;
  category: 'referral_spike' | 'multi_account' | 'exam_replay' | 'withdrawal_review' | 'shared_network';
  severity: 'info' | 'moyenne' | 'elevee';
  status: 'en_attente' | 'en_examen' | 'classe_legitime' | 'revoque_justifie';
  summary: string;
  evidenceNote: string;
  contestable: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  decisionNote?: string;
}

export interface AdminRuleVersion {
  version: string;
  effectiveFromIso: string;
  changedByEmail: string;
  reason: string;
  maxMonthlyPedagogicalCoins: number;
  referralLevel1Ac: number;
  referralLevel2Ac: number;
  monthlyBudgetTargetUsd: number;
  reserveCapFraction: number;
}

export interface AdminEconomyOverview {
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
  pedagogicalKpis: {
    totalXpDistributed: number;
    coinsIssuedAc: number;
    coinsAvailableAc: number;
    coinsPendingFrozenAc: number;
    coinsSpentAc: number;
    coinsRevokedAc: number;
    coinsEligibleForConversionAc: number;
    founderIllustrativeExcludedAc: number;
    qualifiedReferrals: number;
    fraudCasesOpen: number;
    aiBenefitsCostUsd: number;
  };
  financialKpis: {
    initialCapitalUsd: number;
    rewardsReserveUsd: number;
    remainingReserveUsd: number;
    authorizedMonthlyPoolUsd: number;
    requestedWithdrawalsUsd: number;
    validatedWithdrawalsUsd: number;
    paidWithdrawalsUsd: number;
    mobileMoneyFeesUsd: number;
    paymentCommitmentsUsd: number;
    deferredRequestsUsd: number;
    premiumAndB2bRevenueUsd: number;
  };
  anomalyAlerts: Array<{
    id: string;
    label: string;
    active: boolean;
    level: 'ok' | 'warning' | 'critical';
    detail: string;
  }>;
  countryRules: CountryComplianceRule[];
  teamMembers: AdminTeamMember[];
  fraudCases: AdminFraudCase[];
  ruleHistory: AdminRuleVersion[];
  auditLogs: AdminAuditEntry[];
}

export interface MarketHistoryPoint {
  dateLabel: string;
  isoDate: string;
  rateUsd: number;
  reserveUsd: number;
  poolUsd: number;
  eligibleSupplyAc: number;
  inflowsUsd: number;
  outflowsUsd: number;
}

export interface ForecastParams {
  monthlyNewSubscribers: number;
  avgSubscriptionUsd: number;
  reserveSharePct: number;
  monthlyEligibleCoinGrowth: number;
  monthlyPayoutsUsd: number;
  monthlyBudgetTargetUsd: number;
}

export interface ForecastPoint {
  monthLabel: string;
  rateUsd: number;
  reserveUsd: number;
  poolUsd: number;
  eligibleSupplyAc: number;
  netFlowUsd: number;
}

export interface MarketSnapshot {
  mode: AehsEconomyMode;
  asOfIso: string;
  launchCapitalUsd: number;
  reserveUsd: number;
  operationsCapitalUsd: number;
  monthlyBudgetTargetUsd: number;
  monthlyPoolUsd: number;
  poolUsedUsd: number;
  poolRemainingUsd: number;
  circulatingEligibleCoinsAc: number;
  founderIllustrativeCoinsExcludedAc: number;
  spotRateUsd: number;
  delta7dPct: number;
  delta30dPct: number;
  liquidityAnchorAc: number;
  history: MarketHistoryPoint[];
  scenarios: Record<'prudent' | 'base' | 'croissance', ForecastParams>;
  warnings: string[];
}

export function computeForecastProjection(
  baseReserveUsd: number,
  baseSupplyAc: number,
  params: ForecastParams,
  months: number = 6
): ForecastPoint[] {
  const points: ForecastPoint[] = [];
  let reserve = Math.max(0, baseReserveUsd);
  let supply = Math.max(0, baseSupplyAc);
  const reserveShare = Math.max(0, Math.min(0.8, params.reserveSharePct / 100));

  for (let m = 1; m <= months; m += 1) {
    const grossSubUsd = Math.max(0, params.monthlyNewSubscribers) * Math.max(0, params.avgSubscriptionUsd);
    const inflowToReserve = grossSubUsd * reserveShare;
    const poolBefore = computeMonthlyPoolUsd(reserve + inflowToReserve, params.monthlyBudgetTargetUsd);
    const cappedPayout = Math.min(poolBefore, Math.max(0, params.monthlyPayoutsUsd));
    reserve = Math.max(0, Math.round((reserve + inflowToReserve - cappedPayout) * 100) / 100);
    supply = Math.max(0, Math.round(supply + Math.max(0, params.monthlyEligibleCoinGrowth)));
    const poolAfter = computeMonthlyPoolUsd(reserve, params.monthlyBudgetTargetUsd);
    const rateUsd = computeSpotRateUsd(poolAfter, supply);
    points.push({
      monthLabel: `M+${m}`,
      rateUsd,
      reserveUsd: reserve,
      poolUsd: poolAfter,
      eligibleSupplyAc: supply,
      netFlowUsd: Math.round((inflowToReserve - cappedPayout) * 100) / 100,
    });
  }
  return points;
}

export interface WithdrawalCheckResult {
  eligible: boolean;
  reasons: string[];
  checks: Array<{ id: string; label: string; ok: boolean; detail: string }>;
  estimatedGrossUsd: number;
  estimatedMobileMoneyFeeUsd: number;
  estimatedNetUsd: number;
  poolRemainingUsd: number;
  spotRateUsd: number;
  maxTransactionsPerMonth: number;
}

/**
 * Pendant la phase de pré-monétisation, le solde AEHS Coins reste verrouillé à 0 AC.
 * Les anciens crédits pédagogiques de test (ex. 120 coins) ne sont pas convertibles.
 */
export function resolvePolicyCoinBalance(
  rawCoins?: number,
  options?: { isFounderIllustrative?: boolean }
): number {
  if (options?.isFounderIllustrative) {
    if (typeof rawCoins !== 'number' || !Number.isFinite(rawCoins)) return 0;
    return Math.max(0, Math.min(10000000, Math.round(rawCoins)));
  }
  if (AEHS_ECONOMY_MODE === 'pre_monetization_frozen') {
    return AEHS_INITIAL_COINS;
  }
  if (typeof rawCoins !== 'number' || !Number.isFinite(rawCoins)) {
    return AEHS_INITIAL_COINS;
  }
  return Math.max(0, Math.min(10000000, Math.round(rawCoins)));
}

export function isCoinsMintingEnabled(): boolean {
  return AEHS_ECONOMY_MODE !== 'pre_monetization_frozen';
}
