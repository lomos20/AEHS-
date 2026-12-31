// Référentiel institutionnel officiel de l'Académie d'Excellence & Hautes Sciences (AEHS)
// Contient : Constitution (20 articles), Calendrier académique intelligent, Observatoire
// international, Registre d'accréditations, Registre des agents IA (1 agent = 1 cours),
// 3 mandats qualité et photographie vérifiée de l'audit anti-biais (audit-report.json).

export interface ConstitutionArticle {
  number: number;
  title: string;
  chapter: 'Mission' | 'Apprenants' | 'Pédagogie' | 'Protection' | 'Gouvernance' | 'Finances' | 'Révision';
  summary: string;
  bindingRule: string;
}

export const AEHS_CONSTITUTION_ARTICLES: ConstitutionArticle[] = [
  {
    number: 1,
    title: 'Mission éducative et souveraineté du savoir',
    chapter: 'Mission',
    summary: 'Former des apprenants autonomes, éthiques et opérationnels de la maternelle jusqu’au niveau exécutif et doctoral.',
    bindingRule: 'Aucune décision commerciale ne peut primer sur l’intégrité pédagogique ou la vérité scientifique.',
  },
  {
    number: 2,
    title: 'Unité du parcours de compétences',
    chapter: 'Mission',
    summary: 'Les sept dimensions (Classes, Formations, Évaluations, Pratique, Projets, Stages, Certification) forment un seul dossier cohérent.',
    bindingRule: 'Chaque acquis validé est relié à une compétence précise et à une preuve vérifiable.',
  },
  {
    number: 3,
    title: 'Droits fondamentaux de l’apprenant',
    chapter: 'Apprenants',
    summary: 'Droit à la clarté des critères, à un feedback exploitable, à la confidentialité des données et à un recours indépendant.',
    bindingRule: 'Toute évaluation contestée peut être soumise à un évaluateur distinct ou à une revue humaine.',
  },
  {
    number: 4,
    title: 'Obligations d’honnêteté et d’engagement',
    chapter: 'Apprenants',
    summary: 'L’apprenant s’engage à produire un travail sincère et à déclarer l’usage éventuel de l’IA et des sources externes.',
    bindingRule: 'Toute simulation ou plagiat entraîne l’invalidation ciblée de la preuve concernée sans effacer l’historique éducatif.',
  },
  {
    number: 5,
    title: 'Isolation stricte des données personnelles',
    chapter: 'Apprenants',
    summary: 'Sur un appareil partagé comme en ligne, deux comptes ne peuvent jamais consulter leurs mémoires ou brouillons mutuels.',
    bindingRule: 'Toute mémoire locale et serveur est cloisonnée par identifiant utilisateur vérifié (UID).',
  },
  {
    number: 6,
    title: 'Progression par maîtrise, délai court & trois mécanismes distincts',
    chapter: 'Pédagogie',
    summary: 'Un apprenant très actif n’est jamais bloqué par une année scolaire civile de 9 mois : il franchit les périodes dès maîtrise prouvée, tout en respectant le court délai de consolidation entre deux niveaux consécutifs. En complément, AEHS distingue le recul pédagogique, le blocage de progression et la réorientation académique.',
    bindingRule: 'Les périodes servent uniquement de repères structurels (jamais d’attente annuelle). Le délai court de consolidation protège l’ancrage mémoriel et un recul ne retire jamais un acquis historique validé.',
  },
  {
    number: 7,
    title: 'Indépendance obligatoire entre Tuteur et Jury',
    chapter: 'Pédagogie',
    summary: 'Le fournisseur IA qui accompagne l’apprenant ne peut jamais être seul juge de l’examen correspondant.',
    bindingRule: 'OpenAI accompagne principalement le tutorat ; OpenRouter pilote les jurys écrits et oraux indépendants.',
  },
  {
    number: 8,
    title: 'Équité des QCM et lutte contre le biais de longueur',
    chapter: 'Pédagogie',
    summary: 'Les réponses correctes ne doivent pas être systématiquement les options les plus longues ou reconnaissables visuellement.',
    bindingRule: 'Toute banque dépassant 35 % de biais de longueur passe en correction prioritaire et mélange équilibré.',
  },
  {
    number: 9,
    title: 'Transparence des stages simulés vs réels',
    chapter: 'Pédagogie',
    summary: 'Les ateliers et stages virtuels constituent un entraînement rigoureux mais ne sont jamais vendus comme un emploi réel.',
    bindingRule: 'Chaque attestation mentionne explicitement sa nature : simulée, tutorée ou réalisée chez un partenaire externe.',
  },
  {
    number: 10,
    title: 'Protection des mineurs fondée sur la date de naissance déclarée',
    chapter: 'Protection',
    summary: 'La protection s’applique selon l’âge réel calculé depuis la date de naissance déclarée, indépendamment de la classe suivie.',
    bindingRule: 'La modification de la date de naissance est réservée à l’administration sur présentation de justificatif.',
  },
  {
    number: 11,
    title: 'Consentement parental et sécurité numérique des mineurs',
    chapter: 'Protection',
    summary: 'Aucune mise en relation externe, compétition monétisable ou exposition publique n’est autorisée pour un mineur sans accord parental.',
    bindingRule: 'Les fonctionnalités sociales et de concours vérifient automatiquement le statut mineur/majeur.',
  },
  {
    number: 12,
    title: 'Suppression de compte et délai de rétractation',
    chapter: 'Protection',
    summary: 'Tout apprenant peut demander la suppression de son compte avec un délai de réflexion protecteur de 15 à 30 jours.',
    bindingRule: 'Aucune suppression définitive irréversible n’est exécutée instantanément sur un clic impulsif.',
  },
  {
    number: 13,
    title: 'Politique anti-jeu d’argent dans les compétitions',
    chapter: 'Protection',
    summary: 'Les concours AEHS récompensent le mérite intellectuel, jamais le hasard ni la mise financière.',
    bindingRule: 'Aucun pari monétisable n’est permis ; les dotations de sponsors restent isolées des jurys.',
  },
  {
    number: 14,
    title: 'Limites constitutionnelles de l’intelligence artificielle',
    chapter: 'Gouvernance',
    summary: 'L’IA assiste, explique, propose et prépare ; elle ne promulgue ni règles constitutionnelles ni diplômes officiels seule.',
    bindingRule: 'Tout nouvel agent IA, cours sensible ou réforme reste en statut « en évaluation » jusqu’à validation humaine.',
  },
  {
    number: 15,
    title: 'Discipline des agents enseignants (1 agent = 1 cours)',
    chapter: 'Gouvernance',
    summary: 'Chaque agent IA spécialisé porte un identifiant unique, une méthode distincte et une seule responsabilité de cours.',
    bindingRule: 'Le quota de propositions nouvelles est plafonné à 2 candidats par jour pour préserver la qualité.',
  },
  {
    number: 16,
    title: 'Limites de pouvoir du Super Administrateur',
    chapter: 'Gouvernance',
    summary: 'Les actions sensibles exigent traçabilité, justification écrite et, le cas échéant, double validation humaine.',
    bindingRule: 'Le Super Administrateur ne peut pas effacer le journal d’audit ni falsifier la preuve d’un examen passé.',
  },
  {
    number: 17,
    title: 'Séparation stricte des six états de trésorerie',
    chapter: 'Finances',
    summary: 'La comptabilité distingue les soldes : virtuel, enregistré, disponible, financé, approuvé et payé.',
    bindingRule: 'Les AEHS Coins (AC) restent gelés à 0 AC tant que la monétisation réelle n’est pas légalement ouverte.',
  },
  {
    number: 18,
    title: 'Séparation entre XP pédagogique et récompense financière',
    chapter: 'Finances',
    summary: 'L’XP mesure la persévérance et l’effort démontré ; il ne constitue jamais une créance monétaire automatique.',
    bindingRule: 'Le temps d’écran passif ou l’ouverture d’une page ne génère aucun XP ni aucun AC.',
  },
  {
    number: 19,
    title: 'Honnêteté des titres et accréditations',
    chapter: 'Mission',
    summary: 'AEHS distingue rigoureusement attestation de participation, certificat interne, certification pro, diplôme reconnu et équivalence.',
    bindingRule: 'Aucune affiliation officielle à Harvard, MIT, Oxford ou une université tierce n’est revendiquée sans accord signé.',
  },
  {
    number: 20,
    title: 'Procédure d’amendement constitutionnel',
    chapter: 'Révision',
    summary: 'Toute révision exige une proposition humaine motivée, un comparatif avant/après, un examen collégial et une date d’entrée en vigueur.',
    bindingRule: 'Aucune IA n’est autorisée à modifier unilatéralement un article de la présente Constitution.',
  },
];

export interface AcademicCalendarCycle {
  id: 'primaire' | 'secondaire_humanites' | 'universite';
  label: string;
  structureLabel: string;
  progressionMode: string;
  fastTrackRule: string;
  periods: Array<{
    code: string;
    label: string;
    windowHint: string;
    focus: string;
  }>;
  evaluationCadence: string;
  bridgeNote: string;
}

export const AEHS_ACADEMIC_CALENDAR_CYCLES: AcademicCalendarCycle[] = [
  {
    id: 'primaire',
    label: 'Primaire (Paliers 1–6)',
    structureLabel: '4 séquences de maîtrise (repère équivalent : 4 périodes)',
    progressionMode: 'Par maîtrise · sans attente de date',
    fastTrackRule: 'Dès les objectifs validés et après le court délai de consolidation (minutes, jamais des mois), l’apprenant passe à la séquence ou au palier supérieur sans attendre la fin d’une année scolaire réelle.',
    periods: [
      { code: 'P1', label: 'Séquence 1 (P1)', windowHint: 'Sans date imposée · rép. offic. ~1er bimestre', focus: 'Diagnostic de rentrée, fondamentaux lecture/calcul' },
      { code: 'P2', label: 'Séquence 2 (P2)', windowHint: 'Sans date imposée · rép. offic. mi-parcours S1', focus: 'Consolidation et bilan du premier bloc' },
      { code: 'P3', label: 'Séquence 3 (P3)', windowHint: 'Sans date imposée · rép. offic. bloc 3', focus: 'Approfondissement et ateliers pratiques guidés' },
      { code: 'P4', label: 'Séquence 4 (P4)', windowHint: 'Sans date imposée · rép. offic. bilan final', focus: 'Synthèse et examen de passage vers la classe suivante' },
    ],
    evaluationCadence: 'Évaluations continues courtes + court délai de consolidation + passage dès maîtrise prouvée.',
    bridgeNote: 'Correspondance purement informative avec la RDC (EPST) et les systèmes francophones : l’année AEHS ne dure pas 9 mois civils.',
  },
  {
    id: 'secondaire_humanites',
    label: 'Secondaire & Humanités (Paliers 7–12)',
    structureLabel: '3 blocs progressifs (repère équivalent : 3 trimestres)',
    progressionMode: 'Par maîtrise · court délai de consolidation',
    fastTrackRule: 'Un élève très actif enchaîne les blocs et paliers dès réussite aux épreuves et respect du délai court d’ancrage — sans jamais attendre septembre ou la fin d’un trimestre civil.',
    periods: [
      { code: 'T1', label: 'Bloc 1 (T1)', windowHint: 'Sans date imposée · équiv. 1er trimestre', focus: 'Maîtrise des concepts clés & premiers projets pratiques' },
      { code: 'T2', label: 'Bloc 2 (T2)', windowHint: 'Sans date imposée · équiv. 2e trimestre', focus: 'Spécialisation, laboratoires et évaluations croisées' },
      { code: 'T3', label: 'Bloc 3 (T3)', windowHint: 'Sans date imposée · équiv. 3e trimestre', focus: 'Examens de synthèse, préparation Diplôme d’État / Bac' },
    ],
    evaluationCadence: 'Contrôles formatifs + interrogations + épreuves de synthèse & oral déclenchables dès maîtrise acquise.',
    bridgeNote: 'Aligné sur les filières scientifiques, commerciales, littéraires et techniques sans imposer d’année civile figée.',
  },
  {
    id: 'universite',
    label: 'Université & Exécutif (Paliers 13–16)',
    structureLabel: '2 unités capitalisables (repère équivalent : 2 semestres LMD)',
    progressionMode: 'Par crédits & preuves · délai court maintenu',
    fastTrackRule: 'Les crédits, projets appliqués et soutenances s’ouvrent dès validation des prérequis et du délai court de consolidation : un apprenant performant n’est jamais retenu par un semestre civil.',
    periods: [
      { code: 'S1', label: 'Unité 1 (S1)', windowHint: 'Sans date imposée · équiv. Semestre 1', focus: 'Unités fondamentales, séminaires, projets tutorés' },
      { code: 'S2', label: 'Unité 2 (S2)', windowHint: 'Sans date imposée · équiv. Semestre 2', focus: 'Spécialisation, stage/simulation avancée et soutenance' },
    ],
    evaluationCadence: 'Crédits capitalisables, double évaluation, mémoire ou projet appliqué et jury oral indépendant.',
    bridgeNote: 'Passerelles directes avec les pôles pratiques A→Z (Sage, Excel, Droit, IA, Finance, Ingénierie).',
  },
];

export interface InternationalFrameworkEntry {
  id: string;
  region: 'Afrique centrale' | 'Afrique de l’Ouest' | 'Observatoire mondial';
  name: string;
  systemSummary: string;
  alignmentFocus: string;
  affiliationNote: string;
}

export const AEHS_INTERNATIONAL_FRAMEWORKS: InternationalFrameworkEntry[] = [
  {
    id: 'cd',
    region: 'Afrique centrale',
    name: 'République démocratique du Congo (RDC)',
    systemSummary: 'Primaire (4 périodes), Secondaire/Humanités (Examen d’État), LMD universitaire, SYSCOHADA.',
    alignmentFocus: 'Calendrier de référence, droit OHADA, comptabilité Sage & pédagogie bilingue FR/EN.',
    affiliationNote: 'Alignement curriculaire interne — sans claim d’agrément ministériel externe.',
  },
  {
    id: 'cg',
    region: 'Afrique centrale',
    name: 'Congo-Brazzaville',
    systemSummary: 'Cycle fondamental, Baccalauréat national, architecture LMD et zone CEMAC.',
    alignmentFocus: 'Comptabilité SYSCOHADA révisé, mathématiques appliquées et gestion PME.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'cm',
    region: 'Afrique centrale',
    name: 'Cameroun',
    systemSummary: 'Double sous-système francophone et anglophone (Baccalauréat / GCE), LMD.',
    alignmentFocus: 'Pont linguistique français-anglais, droit des affaires OHADA et ingénierie numérique.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'ga',
    region: 'Afrique centrale',
    name: 'Gabon',
    systemSummary: 'Enseignement général et technique, Baccalauréat, LMD et économie de services.',
    alignmentFocus: 'Finance, audit, transformation digitale et gestion de projets énergétiques.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'ci',
    region: 'Afrique de l’Ouest',
    name: 'Côte d’Ivoire',
    systemSummary: 'BEPC, Baccalauréat, BTS/LMD, écosystème UEMOA et commerce régional.',
    alignmentFocus: 'Commerce B2B, entrepreneuriat, logistique, marketing digital et finance d’entreprise.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'sn',
    region: 'Afrique de l’Ouest',
    name: 'Sénégal',
    systemSummary: 'BFEM, Baccalauréat, système LMD et pôle numérique ouest-africain.',
    alignmentFocus: 'Développement web, data, cybersécurité, communication et innovation sociale.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'bj',
    region: 'Afrique de l’Ouest',
    name: 'Bénin',
    systemSummary: 'BEPC, Baccalauréat, LMD et réformes d’enseignement technique.',
    alignmentFocus: 'Bureautique A→Z, administration moderne, droit du travail et compétences métiers.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'tg',
    region: 'Afrique de l’Ouest',
    name: 'Togo',
    systemSummary: 'BEPC, Baccalauréat, LMD et pôles logistiques/financiers régionaux.',
    alignmentFocus: 'Gestion commerciale, risque crédit, anglais professionnel et bureautique.',
    affiliationNote: 'Référentiel comparatif interne.',
  },
  {
    id: 'world_obs',
    region: 'Observatoire mondial',
    name: 'Benchmarks pédagogiques internationaux',
    systemSummary: 'Étude comparative des méthodes : études de cas (type Harvard), apprentissage par projet (type MIT), tutorat socratique (type Oxford/Cambridge), rigueur expérimentale (type ETH Zurich), agilité tech (type NUS/Tokyo).',
    alignmentFocus: 'Inspiration méthodologique continue pour élever les rubriques et les projets pratiques AEHS.',
    affiliationNote: 'Observation académique uniquement : AEHS ne revendique aucune affiliation officielle avec ces universités.',
  },
];

export interface AccreditationTier {
  id: string;
  levelLabel: string;
  title: string;
  meaning: string;
  legalBoundary: string;
  issuedBy: string;
}

export const AEHS_ACCREDITATION_TIERS: AccreditationTier[] = [
  {
    id: 'participation',
    levelLabel: 'Niveau 1',
    title: 'Attestation de participation',
    meaning: 'Confirme qu’un apprenant a suivi activement un atelier, un cours ou une session pratique.',
    legalBoundary: 'Ne certifie pas encore la maîtrise complète ni un diplôme académique.',
    issuedBy: 'AEHS — Registre interne',
  },
  {
    id: 'internal_cert',
    levelLabel: 'Niveau 2',
    title: 'Certificat interne AEHS',
    meaning: 'Valide un ensemble cohérent de compétences internes appuyées par des exercices et un livrable vérifié.',
    legalBoundary: 'Reconnaissance interne à l’écosystème AEHS ; valeur démonstrative de portfolio.',
    issuedBy: 'AEHS — Jury indépendant interne',
  },
  {
    id: 'pro_cert',
    levelLabel: 'Niveau 3',
    title: 'Certification professionnelle',
    meaning: 'Atteste une capacité opérationnelle vérifiée en situation simulée ou réelle avec épreuve pratique.',
    legalBoundary: 'Distinguée des diplômes d’État ; liée à des preuves consultables et horodatées.',
    issuedBy: 'AEHS + partenaire technique habilité (si applicable)',
  },
  {
    id: 'recognized_diploma',
    levelLabel: 'Niveau 4',
    title: 'Diplôme reconnu',
    meaning: 'Titre académique délivré uniquement dans le cadre d’une habilitation officielle ou d’un établissement partenaire agréé.',
    legalBoundary: 'Ne peut jamais être délivré ni promis par AEHS seul sans acte d’accréditation externe.',
    issuedBy: 'Autorité ministérielle ou université partenaire agréée',
  },
  {
    id: 'academic_equivalence',
    levelLabel: 'Niveau 5',
    title: 'Équivalence académique',
    meaning: 'Reconnaissance formelle d’un parcours auprès d’un autre système éducatif ou universitaire.',
    legalBoundary: 'Dépend exclusivement de la décision souveraine de l’autorité d’accueil.',
    issuedBy: 'Commission officielle d’équivalence',
  },
];

export interface QualityMandate {
  id: string;
  title: string;
  rule: string;
  checkLabel: string;
}

export const AEHS_QUALITY_MANDATES: QualityMandate[] = [
  {
    id: 'qm_objectives',
    title: 'Aucun cours sans objectifs mesurables',
    rule: 'Chaque module doit énoncer explicitement les savoirs visés, les prérequis de palier et les critères de réussite avant publication.',
    checkLabel: 'Obligatoire avant mise en ligne',
  },
  {
    id: 'qm_rubric',
    title: 'Aucun examen sans compétences ni grille',
    rule: 'Toute évaluation relie chaque question ou tâche à une compétence précise et à une grille (rubrique) connue de l’apprenant.',
    checkLabel: 'Contrôlé par le jury indépendant',
  },
  {
    id: 'qm_evidence',
    title: 'Aucune maîtrise revendiquée sans preuve',
    rule: 'Le statut « Maîtrisée » exige des preuves répétées (quiz, pratique sur outil réel ou livrable horodaté), jamais le simple temps de présence.',
    checkLabel: 'Vérifié par le Passeport numérique',
  },
];

export interface AiAgentRegistryEntry {
  id: string;
  name: string;
  courseCode: string;
  singleResponsibility: string;
  pedagogicalMethod: string;
  primaryProvider: 'openai' | 'gemini' | 'openrouter';
  roleClass: 'tuteur' | 'jury' | 'orchestrateur';
  status: 'active' | 'en_evaluation';
}

export const AEHS_INITIAL_AI_AGENTS: AiAgentRegistryEntry[] = [
  {
    id: 'AGT-COMPTA-01',
    name: 'Agent Comptabilité SYSCOHADA & Sage',
    courseCode: 'F02-COMPTA',
    singleResponsibility: 'Accompagnement pas-à-pas des écritures comptables, bilans et contrôles Sage.',
    pedagogicalMethod: 'Apprentissage par cas chiffrés et double vérification débit/crédit.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    status: 'active',
  },
  {
    id: 'AGT-BUREAU-01',
    name: 'Agent Suite Bureautique A→Z',
    courseCode: 'F01-OFFICE',
    singleResponsibility: 'Formation pratique Word, Excel (formules & tableaux), PowerPoint et productivité.',
    pedagogicalMethod: 'Démonstration guidée suivie d’exercices pratiques sur simulateur intégré.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    status: 'active',
  },
  {
    id: 'AGT-CODE-01',
    name: 'Agent Ingénierie Web, Python & Termux',
    courseCode: 'F04-CODE',
    singleResponsibility: 'Initiation et perfectionnement HTML/CSS, Python, logique algorithmique et terminal.',
    pedagogicalMethod: 'Débogage socratique progressif sans livrer la solution complète d’emblée.',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    status: 'active',
  },
  {
    id: 'AGT-DROIT-01',
    name: 'Agent Droit des Affaires & Contrats',
    courseCode: 'F06-DROIT',
    singleResponsibility: 'Analyse juridique OHADA, droit commercial, droit du travail et propriété intellectuelle.',
    pedagogicalMethod: 'Méthode du syllogisme juridique (faits, règle, application, conclusion).',
    primaryProvider: 'openai',
    roleClass: 'tuteur',
    status: 'active',
  },
  {
    id: 'AGT-ORAT-01',
    name: 'Agent Jury Éloquence & Soutenance',
    courseCode: 'JURY-ORAL',
    singleResponsibility: 'Contre-évaluation indépendante des présentations orales, entretiens et soutenances.',
    pedagogicalMethod: 'Grille critériée indépendante (clarté, structure, argumentation, maîtrise).',
    primaryProvider: 'openrouter',
    roleClass: 'jury',
    status: 'active',
  },
  {
    id: 'AGT-CONTEST-01',
    name: 'Agent Médiation & Contestation',
    courseCode: 'JURY-APPEAL',
    singleResponsibility: 'Réexamen impartial des copies et décisions pédagogiques contestées.',
    pedagogicalMethod: 'Double lecture analytique hors moteur tuteur avec escalade humaine possible.',
    primaryProvider: 'openrouter',
    roleClass: 'jury',
    status: 'active',
  },
  {
    id: 'AGT-DOC-01',
    name: 'Agent Synthèse & Alignement Programme',
    courseCode: 'ORCH-CORE',
    singleResponsibility: 'Orchestration documentaire multimodale et vérification d’alignement des contenus.',
    pedagogicalMethod: 'Extraction structurée, contrôle de cohérence et signalement des lacunes.',
    primaryProvider: 'gemini',
    roleClass: 'orchestrateur',
    status: 'active',
  },
];

export interface AuditBiasSnapshotRow {
  bankId: string;
  label: string;
  totalQuestions: number;
  longestCorrectPct: number;
  targetMaxPct: number;
  status: 'critique' | 'acceptable' | 'sain';
  remediation: string;
}

/**
 * Photographie vérifiée issue de audit-report.json à la racine du dépôt.
 * Permet un suivi honnête et concret du biais de longueur des QCM.
 */
export const AEHS_AUDIT_REPORT_SNAPSHOT: AuditBiasSnapshotRow[] = [
  {
    bankId: 'course_quizzes',
    label: 'Quiz de cours (course_quizzes)',
    totalQuestions: 1000,
    longestCorrectPct: 70.3,
    targetMaxPct: 35,
    status: 'critique',
    remediation: 'Rebalancement de longueur et mélange équilibré via AdaptiveAssessmentEngine.',
  },
  {
    bankId: 'wealth_mastery_drills',
    label: 'Drills finance & patrimoine (wealth_mastery_drills)',
    totalQuestions: 48,
    longestCorrectPct: 10.4,
    targetMaxPct: 35,
    status: 'sain',
    remediation: 'Distracteurs rééquilibrés (66,7 % → 10,4 % sur les 48 QCM actuels) et mélange déterministe actif.',
  },
  {
    bankId: 'session_checks',
    label: 'Contrôles de session (session_checks)',
    totalQuestions: 1000,
    longestCorrectPct: 66.5,
    targetMaxPct: 35,
    status: 'critique',
    remediation: 'Signalement automatique et réécriture prioritaire des distracteurs courts.',
  },
  {
    bankId: 'exercise_bank_generator',
    label: 'Banque d’exercices générés',
    totalQuestions: 34,
    longestCorrectPct: 38.2,
    targetMaxPct: 35,
    status: 'acceptable',
    remediation: 'Légèrement au-dessus du seuil cible — surveillance continue active.',
  },
  {
    bankId: 'passage_exams',
    label: 'Examens de passage',
    totalQuestions: 100,
    longestCorrectPct: 31.0,
    targetMaxPct: 35,
    status: 'sain',
    remediation: 'Distribution conforme sous la barre des 35 %.',
  },
  {
    bankId: 'variable_exercises',
    label: 'Exercices paramétrés (variable_exercises)',
    totalQuestions: 1000,
    longestCorrectPct: 9.3,
    targetMaxPct: 35,
    status: 'sain',
    remediation: 'Référence saine (valeurs numériques équilibrées).',
  },
];

export const AEHS_ANTI_GAMBLING_RULES: string[] = [
  'Aucun pari financier ni mise monétisable n’est autorisé sur la plateforme.',
  'Les dotations de concours (XP ou bourses sponsorisées) sont isolées de la composition des jurys.',
  'Les mineurs ne peuvent participer qu’aux épreuves éducatives gratuites et non monétisables.',
  'Toute égalité ou anomalie de score est tranchée par double évaluation ou révision humaine.',
];

export interface DigitalLearningCommitment {
  id: string;
  pillar: 'Accessibilité' | 'Continuité' | 'Stabilité' | 'Confidentialité' | 'Performance';
  guarantee: string;
  reference: string;
  statusNote: string;
}

export const AEHS_DIGITAL_LEARNING_CONTRACT: DigitalLearningCommitment[] = [
  {
    id: 'dlc_accessibility',
    pillar: 'Accessibilité',
    guarantee: 'Parcours utilisable au clavier, tailles de texte réglables et respect de la réduction des mouvements.',
    reference: 'WCAG 2.2 (perceptible, utilisable, compréhensible, robuste)',
    statusNote: 'Engagements actifs — aucune certification externe revendiquée avant audit formel.',
  },
  {
    id: 'dlc_continuity',
    pillar: 'Continuité',
    guarantee: 'Distinction nette entre enregistrement local, synchronisation en cours et confirmation serveur.',
    reference: 'Proposition n° 49 — AEHS Trustworthy Session Continuity',
    statusNote: 'Idempotence et reprise actives pour exercices, projets et examens.',
  },
  {
    id: 'dlc_stability',
    pillar: 'Stabilité',
    guarantee: 'Les adaptations réseau ne déplacent jamais les commandes choisies par l’apprenant.',
    reference: 'W3C Personalization & Reversible UI Profile',
    statusNote: 'Restauration « mon interface habituelle » intégrée.',
  },
  {
    id: 'dlc_privacy',
    pillar: 'Confidentialité',
    guarantee: 'Collecte minimale, séparation stricte par compte (UID) et zéro email exposé sur les routes publiques.',
    reference: 'Web Platform Design Principles & politique mineurs AEHS',
    statusNote: 'Purge automatique locale sous 14 jours sur appareil partagé.',
  },
  {
    id: 'dlc_performance',
    pillar: 'Performance',
    guarantee: 'Mode économe automatique sans perdre les repères visuels ni la lisibilité sur smartphone.',
    reference: 'Web Sustainability Guidelines & bonnes pratiques PWA',
    statusNote: 'Suivi continu des temps de réponse API et fournisseurs IA.',
  },
];
