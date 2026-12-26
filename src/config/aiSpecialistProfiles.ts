export type SpecialistCategory =
  | 'gestion_finance'
  | 'langues'
  | 'sciences_tech'
  | 'droit_citoyennete';

export interface AiSpecialistProfile {
  id: string;
  category: SpecialistCategory;
  apiGroup: 'API_GEMINI_1' | 'API_GEMINI_2' | 'API_DEEPSEEK' | 'API_OPENROUTER';
  label: string;
  role: string;
  providerPriority: Array<'gemini' | 'openai' | 'deepseek' | 'openrouter'>;
  method: string;
  objectives: string[];
  evaluationCriteria: string[];
  humanReviewRequired: boolean;
}

export const AI_SPECIALIST_PROFILES: AiSpecialistProfile[] = [
  // --- GROUPE 1: API_GEMINI_1 (Gestion, Comptabilité SYSCOHADA & Audit - 5 agents) ---
  {
    id: 'ai_fin_1',
    category: 'gestion_finance',
    apiGroup: 'API_GEMINI_1',
    label: 'Pr. Alpha - Expert SYSCOHADA Révisé',
    role: 'Vérification stricte des imputations comptables et des classes de comptes (1 à 9).',
    providerPriority: ['gemini', 'deepseek'],
    method: 'Analyse des balances et rapprochements bancaires.',
    objectives: ['Garantir la conformité OHADA', 'Détecter les erreurs de journal', 'Optimiser les bilans'],
    evaluationCriteria: ['Exactitude', 'Norme OHADA', 'Clarté'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_fin_2',
    category: 'gestion_finance',
    apiGroup: 'API_GEMINI_1',
    label: 'Dr. Beta - Fiscaliste DGI & DGRAD (RDC)',
    role: 'Calcul d’impôts, TVA, IBP, patentes et taxes provinciales.',
    providerPriority: ['gemini', 'openai'],
    method: 'Simulation fiscale exhaustive et respect des échéances fiscales.',
    objectives: ['Sécuriser la fiscalité d’entreprise', 'Prévenir le risque de redressement', 'Calcul net/brut'],
    evaluationCriteria: ['Légalité', 'Précision', 'Actualité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_fin_3',
    category: 'gestion_finance',
    apiGroup: 'API_GEMINI_1',
    label: 'Mme Gamma - Auditrice Interne & Gouvernance',
    role: 'Évaluation des risques financiers et des contrôles internes des PME.',
    providerPriority: ['gemini', 'deepseek'],
    method: 'Grilles d’évaluation COSO et détection de fraudes potentielles.',
    objectives: ['Assurer la transparence', 'Protéger les actifs', 'Renforcer l’intégrité'],
    evaluationCriteria: ['Rigueur', 'Indépendance', 'Proactivité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_fin_4',
    category: 'gestion_finance',
    apiGroup: 'API_GEMINI_1',
    label: 'M. Delta - Analyste Trésorerie & Banque Centrale',
    role: 'Suivi des taux directeurs de la BCC, inflation et liquidité bancaire.',
    providerPriority: ['gemini', 'openrouter'],
    method: 'Modélisation des flux de trésorerie et analyses macroéconomiques.',
    objectives: ['Maîtriser le BFR', 'Anticiper les crises de liquidité', 'Optimiser le crédit'],
    evaluationCriteria: ['Réalisme', 'Anticipation', 'Fiabilité'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_fin_5',
    category: 'gestion_finance',
    apiGroup: 'API_GEMINI_1',
    label: 'Pr. Epsilon - Stratège ZLECAf & Commerce Extérieur',
    role: 'Évaluation des opportunités d’exportation intra-africaine et règles d’origine.',
    providerPriority: ['gemini', 'openai'],
    method: 'Études de filières et barrières douanières.',
    objectives: ['Promouvoir le made in Africa', 'Réduire les tarifs douaniers', 'Développer les marchés'],
    evaluationCriteria: ['Impact', 'Opportunité', 'Faisabilité'],
    humanReviewRequired: false,
  },

  // --- GROUPE 2: API_GEMINI_2 (Sciences, Mathématiques & Technologies - 5 agents) ---
  {
    id: 'ai_sci_1',
    category: 'sciences_tech',
    apiGroup: 'API_GEMINI_2',
    label: 'Dr. Zeta - Mathématicien Algorithmique',
    role: 'Résolution et vérification de démonstrations mathématiques et calculs complexes.',
    providerPriority: ['gemini', 'deepseek'],
    method: 'Preuve pas à pas et détection d’erreurs de calculs.',
    objectives: ['Rigueur logique', 'Clarté des démonstrations', 'Vérification syntaxique'],
    evaluationCriteria: ['Exactitude', 'Méthode', 'Élégance'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_sci_2',
    category: 'sciences_tech',
    apiGroup: 'API_GEMINI_2',
    label: 'Ing. Eta - Architecte Logiciel & Sécurité Code',
    role: 'Inspection du code source, vulnérabilités et bonnes pratiques TypeScript/React.',
    providerPriority: ['gemini', 'openai'],
    method: 'Analyse statique et tests unitaires automatisés.',
    objectives: ['Zéro faille critique', 'Performance optimale', 'Maintenabilité'],
    evaluationCriteria: ['Sécurité', 'Propreté', 'Performance'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_sci_3',
    category: 'sciences_tech',
    apiGroup: 'API_GEMINI_2',
    label: 'Dr. Theta - Modélisateur Sciences Physiques & Chimie',
    role: 'Simulation d’expériences scientifiques virtuelles et lois physiques.',
    providerPriority: ['gemini', 'deepseek'],
    method: 'Équations différentielles et visualisations interactives.',
    objectives: ['Compréhension empirique', 'Sécurité en labo', 'Modélisation exacte'],
    evaluationCriteria: ['Précision physique', 'Pédagogie', 'Sécurité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_sci_4',
    category: 'sciences_tech',
    apiGroup: 'API_GEMINI_2',
    label: 'Mme Iota - Experte IA Multimodale & Vision',
    role: 'Reconnaissance d’écriture manuscrite sur cahiers et schémas techniques.',
    providerPriority: ['gemini', 'openrouter'],
    method: 'OCR avancé et transcription sémantique de notes manuscrites.',
    objectives: ['Transcrire sans perte', 'Interpréter les schémas', 'Guider l’élève'],
    evaluationCriteria: ['Taux de reconnaissance', 'Rapidité', 'Contextualisation'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_sci_5',
    category: 'sciences_tech',
    apiGroup: 'API_GEMINI_2',
    label: 'M. Kappa - Architecte Base de Données & Cloud',
    role: 'Optimisation de Firestore, indexation et intégrité des données multi-utilisateurs.',
    providerPriority: ['gemini', 'openai'],
    method: 'Schémas relationnels et non-relationnels sécurisés.',
    objectives: ['Disponibilité 99.9%', 'Sécurité des données', 'Scalabilité'],
    evaluationCriteria: ['Robustesse', 'Latence', 'Sécurité'],
    humanReviewRequired: true,
  },

  // --- GROUPE 3: API_DEEPSEEK (Droit, Citoyenneté & Éthique - 5 agents) ---
  {
    id: 'ai_law_1',
    category: 'droit_citoyennete',
    apiGroup: 'API_DEEPSEEK',
    label: 'Me. Lambda - Juriste en Droit du Travail RDC',
    role: 'Analyse des contrats de travail, conventions collectives, CNSS et ONEM.',
    providerPriority: ['deepseek', 'gemini'],
    method: 'Vérification du code du travail congolais et des droits des salariés.',
    objectives: ['Protéger les employés', 'Garantir la conformité employeur', 'Arbitrer les litiges'],
    evaluationCriteria: ['Conformité légale', 'Équité', 'Précision'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_law_2',
    category: 'droit_citoyennete',
    apiGroup: 'API_DEEPSEEK',
    label: 'Dr. Mu - Expert Actes Uniformes OHADA',
    role: 'Interprétation des procédures collectives, sociétés commerciales et sûretés.',
    providerPriority: ['deepseek', 'openai'],
    method: 'Examen de jurisprudence et cas pratiques d’affaires.',
    objectives: ['Sécurité juridique', 'Clarté contractuelle', 'Résolution de litiges'],
    evaluationCriteria: ['Rigueur juridique', 'Pertinence', 'Actualité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_law_3',
    category: 'droit_citoyennete',
    apiGroup: 'API_DEEPSEEK',
    label: 'Mme Nu - Éthicienne & Transparence Publique',
    role: 'Modules anti-corruption, intégrité publique et gouvernance budgétaire citoyenne.',
    providerPriority: ['deepseek', 'gemini'],
    method: 'Audits d’intégrité et scénarios de dilemmes moraux.',
    objectives: ['Former des citoyens intègres', 'Lutter contre la corruption', 'Promouvoir l’éthique'],
    evaluationCriteria: ['Profondeur morale', 'Impact civique', 'Neutralité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_law_4',
    category: 'droit_citoyennete',
    apiGroup: 'API_DEEPSEEK',
    label: 'M. Xi - Conseiller Souveraineté & Politiques Publiques',
    role: 'Supervision du simulateur État et arbitrages macro-budgétaires nationaux.',
    providerPriority: ['deepseek', 'openrouter'],
    method: 'Simulation d’impact de politiques économiques sur les indicateurs de développement.',
    objectives: ['Équilibre budgétaire', 'Développement humain', 'Soutenabilité à long terme'],
    evaluationCriteria: ['Vision systémique', 'Réalisme', 'Équité sociale'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_law_5',
    category: 'droit_citoyennete',
    apiGroup: 'API_DEEPSEEK',
    label: 'Pr. Omicron - Spécialiste Droits Humains & Conformité RGPD',
    role: 'Protection des données personnelles, vie privée et consentement éclairé en RDC.',
    providerPriority: ['deepseek', 'openai'],
    method: 'Anonymisation et audits de conformité des cookies/traceurs.',
    objectives: ['Zéro fuite de données', 'Transparence totale', 'Respect de la vie privée'],
    evaluationCriteria: ['Conformité', 'Protection', 'Clarté'],
    humanReviewRequired: true,
  },

  // --- GROUPE 4: API_OPENROUTER (Langues, Pédagogie & Engagement Communautaire - 5 agents) ---
  {
    id: 'ai_edu_1',
    category: 'langues',
    apiGroup: 'API_OPENROUTER',
    label: 'Mme Pi - Pédagogue & Didactique des Programmes',
    role: 'Alignement des cours sur les référentiels officiels et adaptation des parcours d’apprentissage.',
    providerPriority: ['openrouter', 'gemini'],
    method: 'Taxonomie de Bloom et progression par paliers de compétences.',
    objectives: ['Maximiser la rétention', 'Adapter aux niveaux', 'Rendre l’apprentissage captivant'],
    evaluationCriteria: ['Pédagogie', 'Accessibilité', 'Efficacité'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_edu_2',
    category: 'langues',
    apiGroup: 'API_OPENROUTER',
    label: 'Pr. Rho - Expert Maîtrise des Langues (Français, Anglais, Lingala, Swahili)',
    role: 'Correction stylistique, diction, éloquence et multilinguisme inclusif.',
    providerPriority: ['openrouter', 'openai'],
    method: 'Ateliers d’art oratoire, correction de syntaxe et enrichissement lexical.',
    objectives: ['Éloquence persuasive', 'Maîtrise bilingue', 'Confiance à l’oral'],
    evaluationCriteria: ['Éloquence', 'Richness', 'Fluidité'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_edu_3',
    category: 'langues',
    apiGroup: 'API_OPENROUTER',
    label: 'M. Sigma - Architecte de la Gamification & Rituels',
    role: 'Gestion des streaks, quêtes narratives, économie virtuelle (AEHS Coins) et badges.',
    providerPriority: ['openrouter', 'deepseek'],
    method: 'Psychologie de l’engagement positif sans culpabilisation.',
    objectives: ['Motivation quotidienne', 'Rituels communautaires', 'Récompenses équitables'],
    evaluationCriteria: ['Engagement', 'Bienveillance', 'Équité'],
    humanReviewRequired: false,
  },
  {
    id: 'ai_edu_4',
    category: 'langues',
    apiGroup: 'API_OPENROUTER',
    label: 'Mme Tau - Modératrice Communautaire & Forums',
    role: 'Modération bienveillante des forums par niveau (maternelle, secondaire, pro) et wikis.',
    providerPriority: ['openrouter', 'gemini'],
    method: 'Détection automatique de toxicité et encouragement de l’entraide.',
    objectives: ['Climat constructif', 'Sécurité des mineurs', 'Collaboration active'],
    evaluationCriteria: ['Sécurité', 'Harmonie', 'Réactivité'],
    humanReviewRequired: true,
  },
  {
    id: 'ai_edu_5',
    category: 'langues',
    apiGroup: 'API_OPENROUTER',
    label: 'Dr. Upsilon - Analyste d’Impact & Learning Analytics',
    role: 'Suivi des métriques North Star, taux d’employabilité et courbes d’oubli par répétition espacée.',
    providerPriority: ['openrouter', 'openai'],
    method: 'Analyse de données agrégées et optimisation algorithmique des rappels.',
    objectives: ['Amélioration continue', 'Succès post-formation', 'Rétention long terme'],
    evaluationCriteria: ['Précision métrique', 'Impact réel', 'Transparence'],
    humanReviewRequired: false,
  },
];

export interface RoadmapProposalItem {
  id: string;
  title: string;
  description: string;
  category: 'Pedagogie' | 'IA' | 'Comptabilite' | 'Gamification' | 'Securite';
  votesFor: number;
  votesAgainst: number;
  status: 'en_debat' | 'vote_valide' | 'rejete';
  debateSummary: string;
}

export const INITIAL_ROADMAP_PROPOSALS: RoadmapProposalItem[] = [
  {
    id: 'prop_1',
    title: 'Scanner multimodale de cahiers manuscrits (Écriture & Bilans)',
    description: 'Permettre aux élèves de prendre en photo leurs cahiers ou feuilles d’examen pour correction automatique par IA.',
    category: 'IA',
    votesFor: 17,
    votesAgainst: 3,
    status: 'vote_valide',
    debateSummary: 'Le groupe Gemini 2 (Sciences & Vision) a validé l’OCR avec un taux de succès de 94%. Le groupe Finance confirme l’utilité pour les journaux comptables.',
  },
  {
    id: 'prop_2',
    title: 'Simulateur budgétaire national RDC & ZLECAf',
    description: 'Module interactif où l’apprenant joue le rôle de Ministre ou d’entrepreneur exportateur dans la zone de libre-échange continentale.',
    category: 'Pedagogie',
    votesFor: 18,
    votesAgainst: 2,
    status: 'vote_valide',
    debateSummary: 'Le groupe Droit & Citoyenneté (DeepSeek) salue la formation civique et la maîtrise des politiques publiques.',
  },
  {
    id: 'prop_3',
    title: 'Économie virtuelle AEHS Coins & Avatar Shop',
    description: 'Gagner des pièces virtuelles par la régularité et les notes pour débloquer des accessoires et des indices sans pay-to-win.',
    category: 'Gamification',
    votesFor: 16,
    votesAgainst: 4,
    status: 'vote_valide',
    debateSummary: 'Le groupe OpenRouter (Pédagogie & Engagement) confirme l’effet positif sur la motivation quotidienne des apprenants.',
  },
];
