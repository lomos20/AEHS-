import type { AccessibilityPrefs } from '../types/virtualLife';
import type { PrimaryTabId } from '../config/navigationConfig';

export type SupportedLanguage = AccessibilityPrefs['preferredLanguage'];

export const AEHS_LANGUAGE_STORAGE_KEY = 'aehs_preferred_language_v1';

export interface TranslationCatalog {
  // Existing core keys (preserved for backwards compatibility)
  continueWorkshop: string;
  heroSubtitle: string;
  greetingPrefix: string;
  streakDaysLabel: string;
  offlineSavedBadge: string;
  guidedTourLabel: string;
  tutorDashboardLabel: string;
  aboutAndFeedbackLabel: string;
  lowEndDeviceTitle: string;
  reviewDueLabel: string;
  spacesLabel: string;

  // Navigation & Workspaces
  navAccueil: string;
  navAccueilShort: string;
  navEtudier: string;
  navEtudierShort: string;
  navRessources: string;
  navRessourcesShort: string;
  navSocial: string;
  navSocialShort: string;
  navDefis: string;
  navDefisShort: string;
  navPlus: string;
  navPlusShort: string;
  navDirectAccess: string;
  navProgress: string;
  navStages16: string;
  navAiMentor: string;
  navWorkshops: string;
  navJournal: string;
  navCohortOnline: string;
  navStageMastery: string;
  navMainAria: string;
  navSidebarAria: string;
  navMobileAria: string;
  navSkipToContent: string;

  // Top Header & Profile Menu
  searchPlaceholder: string;
  searchAria: string;
  notificationsTitle: string;
  openProfileMenu: string;
  profileMenuAccount: string;
  profileMenuA11y: string;
  profileMenuTutor: string;
  profileMenuTour: string;
  profileMenuAbout: string;
  lightModeLabel: string;
  darkModeLabel: string;
  linkGoogleLabel: string;
  cloudSyncedLabel: string;
  signOutLabel: string;
  founderBadge: string;
  governanceLabel: string;
  minorProtectedBadge: string;
  catalogueShortcutAria: string;
  visionShortcutAria: string;
  coworkingShortcutAria: string;

  // Accessibility Drawer
  a11yTitle: string;
  a11ySubtitle: string;
  a11yClose: string;
  a11yDyslexia: string;
  a11yDyslexiaDesc: string;
  a11yColorblind: string;
  a11yColorblindDesc: string;
  a11yLowData: string;
  a11yLowDataDesc: string;
  a11yFalc: string;
  a11yFalcDesc: string;
  a11yActive: string;
  a11yInactive: string;
  a11yTextSize: string;
  a11yLanguageLabel: string;
  a11yAutoDetect: string;
  a11yApplyClose: string;
  a11yThemeSwitchLight: string;
  a11yThemeSwitchDark: string;
  a11yDownloadStage: string;
  a11yDownloading: string;
  a11ySyncNow: string;

  // Notification Center
  notifPushTitle: string;
  notifPushActiveDesc: string;
  notifPushIdleDesc: string;
  notifPushActivate: string;
  notifPushActiveBtn: string;
  notifPushMinorBlocked: string;
  notifPushTurnedOff: string;
  notifPushEnabledOk: string;
  notifPushInAppOnly: string;
  notifAllClearTitle: string;
  notifAllClearDesc: string;
  notifViewDetails: string;
  notifHideDetails: string;

  // Dashboard, Streak & Personal Progress
  overviewTabLabel: string;
  myProgressTabLabel: string;
  continueMaieutic: string;
  stageLabel: string;
  hoursCompletedLabel: string;
  xpWeekLabel: string;
  coursesPracticesLabel: string;
  whatsAppShareLabel: string;
  initialTestLabel: string;
  streakCardTitle: string;
  streakDaysUnit: string;
  streakXpBonusLabel: string;
  streakNextThresholdLabel: string;
  streakCalendar14Label: string;
  streakRecoveryNote: string;
  streakZeroAcNotice: string;
  streakBestLabel: string;
  streakShareBtn: string;
  progressTabTitle: string;
  progressTabSubtitle: string;
  progressCurveTitle: string;
  progressWeakSkillsTitle: string;
  progressSm2DueTitle: string;
  progressStagesTitle: string;
  progressNextStepTitle: string;
  progressStudyHoursLabel: string;
  progressZeroAiNotice: string;

  // Classroom Studio & Pedagogy
  courseLanguageBadge: string;
  backToCatalogue: string;
  maieuticTag: string;
  focusModeLabel: string;
  masteryLabel: string;
  hoursLabel: string;
  energyLabel: string;
  tabPlan: string;
  tabMaieuticCourse: string;
  tabExercises: string;
  tabSimulator: string;
  confirmReadingBtn: string;
  readingConfirmedLocked: string;
  viewExercisesBtn: string;
  writeAnswerLabel: string;
  mcqStructuredLabel: string;
  writtenAnswerBadge: string;
  selfConfidenceTitle: string;
  confMaster: string;
  confUnsure: string;
  confUnknown: string;
  verdictExact: string;
  verdictRecorded: string;
  aiCorrectionTitle: string;
  quickPromptSimple: string;
  quickPromptExample: string;
  quickPromptCheck: string;
  quickPromptError: string;
  quickPromptDeep: string;
  askQuestionPlaceholder: string;
  sendBtn: string;

  // AI Coach
  aiCoachHeader: string;
  aiCoachSubtitle: string;
  modeAskBtn: string;
  modeTeachBtn: string;
  socraticStrictLabel: string;
  targetedCourseLabel: string;
  professorLabel: string;
  aiOfflineQueueWait: string;
  aiSendNow: string;
  aiErrorFallback: string;

  // Challenges, RDC Mock Exams & Referrals
  challengesTitle: string;
  challengesHeaderSub: string;
  honorRollBtn: string;
  passageExamTitle: string;
  launchBlitzBtn: string;
  hideBlitzBtn: string;
  rdcMockExamSectionTitle: string;
  rdcMockExamSectionDesc: string;
  rdcMockExamLaunchLabel: string;
  rdcMockExamNoAiNotice: string;
  rdcMockExamSubmitBtn: string;
  rdcMockExamExportPdfBtn: string;
  referralSectionTitle: string;
  referralFrozenNotice: string;
  referralMinorNotice: string;
  referralCopyBtn: string;
  referralCopiedLabel: string;
  referralShareWhatsapp: string;
  referralCodeLabel: string;
  referralInviteInputLabel: string;
  referralInviteBtn: string;
  referralInviteSuccess: string;
  referralEmptyList: string;

  // Onboarding, Landing & Login
  landingBadge: string;
  landingHeroTitle: string;
  landingHeroSubtitle: string;
  landingLoginBtn: string;
  landingRegisterBtn: string;
  landingGuestBtn: string;
  landingVerifyCertBtn: string;
  landingAuthLoading: string;
  landingBackHome: string;
  onboardingLifetimeBadge: string;
  onboardingNameLabel: string;
  onboardingDobLabel: string;
  onboardingBioLabel: string;
  onboardingSubmitBtn: string;
  onboardingSwitchGoogle: string;
  onboardingGuestNotice: string;

  // Error Boundary & Modals
  errorBoundaryTitle: string;
  errorBoundaryMessage: string;
  errorBoundaryReload: string;
  tourPrevious: string;
  tourNext: string;
  tourFinish: string;
  aboutMissionTab: string;
  aboutChangelogTab: string;
  aboutFeedbackTab: string;
  feedbackSubmitBtn: string;
  profileTabAccount: string;
  profileTabCv: string;
  profileTabAnalytics: string;
  profileTabCerts: string;
  profileTabArchives: string;
  profileTabReferral: string;
}

const CATALOG: Record<SupportedLanguage, TranslationCatalog> = {
  fr: {
    continueWorkshop: 'Continuer mon atelier',
    heroSubtitle: 'Poste de Pilotage Atelier',
    greetingPrefix: 'Bonjour',
    streakDaysLabel: 'Série active',
    offlineSavedBadge: 'Sauvegarde hors-ligne prête',
    guidedTourLabel: 'Visite guidée (5 étapes)',
    tutorDashboardLabel: 'Vue Parent / Tuteur',
    aboutAndFeedbackLabel: 'À propos, Nouveautés & Feedback',
    lowEndDeviceTitle: 'Mode Appareil Léger & Bas Débit',
    reviewDueLabel: 'Révisions SM-2 / Leitner dues',
    spacesLabel: 'Espaces de travail',

    navAccueil: 'Accueil',
    navAccueilShort: 'Accueil',
    navEtudier: 'Étudier',
    navEtudierShort: 'Étudier',
    navRessources: 'Ressources',
    navRessourcesShort: 'Ressources',
    navSocial: 'Social Media',
    navSocialShort: 'Social',
    navDefis: 'Défis',
    navDefisShort: 'Défis',
    navPlus: 'Plus',
    navPlusShort: 'Plus',
    navDirectAccess: 'Accès directs Atelier',
    navProgress: 'Ma progression',
    navStages16: 'Les 16 Paliers',
    navAiMentor: 'Mentorat Maïeutique IA',
    navWorkshops: 'Stages & Ateliers',
    navJournal: 'Journal de Parcours',
    navCohortOnline: 'Cohorte en ligne',
    navStageMastery: 'Maîtrise du palier',
    navMainAria: 'Navigation principale',
    navSidebarAria: 'Barre de navigation Atelier AEHS',
    navMobileAria: 'Navigation principale mobile',
    navSkipToContent: 'Aller au contenu principal',

    searchPlaceholder: 'Rechercher...',
    searchAria: "Rechercher dans l'Atelier AEHS",
    notificationsTitle: 'Notifications',
    openProfileMenu: 'Ouvrir le menu profil',
    profileMenuAccount: 'Mon Profil, CV & Attestations',
    profileMenuA11y: 'Confort, Accessibilité & Hors-ligne',
    profileMenuTutor: 'Tableau Parent / Tuteur',
    profileMenuTour: 'Relancer la visite guidée (5 étapes)',
    profileMenuAbout: 'À propos, Nouveautés & Feedback',
    lightModeLabel: 'Activer le mode clair',
    darkModeLabel: 'Activer le mode sombre',
    linkGoogleLabel: 'Lier mon compte Google (Cloud)',
    cloudSyncedLabel: 'Sauvegarde Cloud synchronisée',
    signOutLabel: 'Fermer la session',
    founderBadge: 'Fondateur',
    governanceLabel: 'Gouvernance',
    minorProtectedBadge: 'Mode Enfant protégé actif',
    catalogueShortcutAria: 'Catalogue complet des ateliers',
    visionShortcutAria: 'Scanner Visuel IA (Cahiers, calculs & bilans)',
    coworkingShortcutAria: 'Salons Pomodoro & Forum Modéré',

    a11yTitle: 'Accessibilité & Confort de Lecture',
    a11ySubtitle: 'Réglages WCAG sauvegardés automatiquement pour votre confort.',
    a11yClose: 'Fermer le panneau d’accessibilité',
    a11yDyslexia: 'Mode Dyslexie',
    a11yDyslexiaDesc: 'Espacement des lettres et interlignage augmentés pour une lecture fluide.',
    a11yColorblind: 'Mode Daltonien & Contraste Renforcé',
    a11yColorblindDesc: 'Contrastes nets WCAG AA et repères textuels systématiques.',
    a11yLowData: 'Mode Appareil Léger & Bas Débit (< 5 Mo)',
    a11yLowDataDesc: 'Optimisé Android entrée de gamme : coupe les animations, réduit les requêtes IA et favorise le cache local.',
    a11yFalc: 'Mode FALC (Facile à Lire)',
    a11yFalcDesc: 'Simplifie la présentation et met l’accent sur les consignes courtes.',
    a11yActive: 'Actif',
    a11yInactive: 'Inactif',
    a11yTextSize: 'Zoom & Taille du Texte',
    a11yLanguageLabel: 'Langue de Confort (RDC & International)',
    a11yAutoDetect: 'Détecter auto',
    a11yApplyClose: 'Appliquer & Fermer',
    a11yThemeSwitchLight: 'Thème actuel : Sombre (Passer en Clair)',
    a11yThemeSwitchDark: 'Thème actuel : Clair (Passer en Sombre)',
    a11yDownloadStage: 'Télécharger mon palier',
    a11yDownloading: 'Téléchargement...',
    a11ySyncNow: 'Synchroniser',

    notifPushTitle: 'Rappels d’étude intelligents',
    notifPushActiveDesc: 'Alerte douce (max 1/jour) si inactif ≥ 2 jours ou fiche SM-2 due.',
    notifPushIdleDesc: 'Activez les rappels intelligents sur appareil (opt-in explicite).',
    notifPushActivate: 'Activer',
    notifPushActiveBtn: 'Actifs',
    notifPushMinorBlocked: 'Désactivé en mode mineur protégé pour préserver la sérénité de l’enfant.',
    notifPushTurnedOff: 'Rappels push désactivés pour cet appareil.',
    notifPushEnabledOk: 'Rappels intelligents enregistrés (FCM / notifications autorisées).',
    notifPushInAppOnly: 'Rappels intelligents actifs dans votre centre AEHS (autorisation système facultative).',
    notifAllClearTitle: 'Tout est à jour',
    notifAllClearDesc: 'Aucune séance en attente ni alerte académique prioritaire.',
    notifViewDetails: 'Voir les séances',
    notifHideDetails: 'Masquer les détails',

    overviewTabLabel: 'Vue d’ensemble',
    myProgressTabLabel: 'Ma progression',
    continueMaieutic: 'Continuer mon atelier maïeutique',
    stageLabel: 'Palier',
    hoursCompletedLabel: 'Heures cumulées',
    xpWeekLabel: 'Points XP · Semaine',
    coursesPracticesLabel: 'Cours · Pratiques',
    whatsAppShareLabel: 'Partager WhatsApp',
    initialTestLabel: 'Test initial (15 Q.)',
    streakCardTitle: 'Série d’étude quotidienne',
    streakDaysUnit: 'jours consécutifs',
    streakXpBonusLabel: 'Multiplicateur XP',
    streakNextThresholdLabel: 'Prochain palier XP',
    streakCalendar14Label: '14 derniers jours',
    streakRecoveryNote: 'Pause ou rupture ? Vos acquis et XP restent 100 % acquis. Reprenez simplement aujourd’hui à votre rythme.',
    streakZeroAcNotice: 'XP uniquement · 0 AEHS Coin (gel pré-monétisation)',
    streakBestLabel: 'Record',
    streakShareBtn: 'Partager',
    progressTabTitle: 'Ma progression personnelle',
    progressTabSubtitle: 'Calculée à 100 % localement depuis vos séances, compétences et révisions SM-2 (0 appel IA).',
    progressCurveTitle: 'Activité des 30 derniers jours',
    progressWeakSkillsTitle: 'Compétences et notions à renforcer',
    progressSm2DueTitle: 'Révisions SM-2 à venir',
    progressStagesTitle: 'Paliers franchis & en cours (16 paliers)',
    progressNextStepTitle: 'Prochaine étape recommandée',
    progressStudyHoursLabel: 'Temps d’étude estimé',
    progressZeroAiNotice: '100 % local · 0 appel IA',

    courseLanguageBadge: 'Cours : FR',
    backToCatalogue: 'Catalogue',
    maieuticTag: 'Pédagogie Maïeutique AEHS',
    focusModeLabel: 'Mode Focus',
    masteryLabel: 'Maîtrise',
    hoursLabel: 'Heures',
    energyLabel: 'Énergie',
    tabPlan: 'Plan',
    tabMaieuticCourse: 'Cours Maïeutique',
    tabExercises: 'Exercices',
    tabSimulator: 'Atelier & Pratique',
    confirmReadingBtn: 'Confirmer la lecture et ouvrir les',
    readingConfirmedLocked: 'Lecture déjà confirmée (verrouillée)',
    viewExercisesBtn: 'Voir les',
    writeAnswerLabel: 'Rédigez votre réponse manuellement (corrigée en temps réel par l’IA) :',
    mcqStructuredLabel: 'QCM structuré',
    writtenAnswerBadge: 'Réponse rédigée',
    selfConfidenceTitle: 'Auto-évaluation avant réponse : choisis ton degré de certitude',
    confMaster: 'Je maîtrise',
    confUnsure: 'J’hésite',
    confUnknown: 'Je ne sais pas',
    verdictExact: 'Exact ! Voici la décomposition complète pour ancrer la notion.',
    verdictRecorded: 'Réponse enregistrée (tentative verrouillée). Lisez l’analyse ci-dessous puis poursuivez.',
    aiCorrectionTitle: 'Correction IA en temps réel',
    quickPromptSimple: 'Explique-moi cette notion simplement.',
    quickPromptExample: 'Donne-moi un autre exemple.',
    quickPromptCheck: 'Pose-moi une question pour vérifier ma compréhension.',
    quickPromptError: 'Aide-moi à comprendre mon erreur.',
    quickPromptDeep: 'Approfondissons cette notion.',
    askQuestionPlaceholder: 'Pose ta question sur ce cours ou un calcul...',
    sendBtn: 'Envoyer',

    aiCoachHeader: 'Tuteur IA Diagnostic & Collège des Professeurs',
    aiCoachSubtitle: 'Posez vos questions, analysez vos erreurs ou générez un rattrapage ciblé.',
    modeAskBtn: 'Poser une question',
    modeTeachBtn: 'Transmettre à l’IA (AEHS 4)',
    socraticStrictLabel: 'Mode Socrate Strict',
    targetedCourseLabel: 'Matière ciblée',
    professorLabel: 'Professeur / Persona IA',
    aiOfflineQueueWait: 'question(s) IA en attente de réseau dans la file hors-ligne.',
    aiSendNow: 'Envoyer maintenant',
    aiErrorFallback: 'Service IA temporairement indisponible. Réessayez dans un instant.',

    challengesTitle: 'Défis & Certifications Académiques',
    challengesHeaderSub: 'Évaluations, Examens QI, Examens blancs RDC & Jurys',
    honorRollBtn: 'Tableau d’honneur',
    passageExamTitle: 'Examen Adaptatif QI de Passage de Classe',
    launchBlitzBtn: 'Lancer AEHS Blitz (5 min)',
    hideBlitzBtn: 'Masquer AEHS Blitz',
    rdcMockExamSectionTitle: 'Examens blancs chronométrés (RDC)',
    rdcMockExamSectionDesc: 'Conditions réelles ENAFEP, TENAFEP et EXETAT · Chronomètre actif · Aide IA désactivée pendant l’épreuve · Rapport PDF.',
    rdcMockExamLaunchLabel: 'Passer l’examen blanc',
    rdcMockExamNoAiNotice: 'Conditions réelles : l’assistance IA est verrouillée jusqu’à la remise de votre copie.',
    rdcMockExamSubmitBtn: 'Soumettre ma copie',
    rdcMockExamExportPdfBtn: 'Télécharger le rapport PDF',
    referralSectionTitle: 'Parrainage AEHS · Partage & Suivi',
    referralFrozenNotice: '0 AC · Activées au lancement officiel (phase pré-monétisation gelée).',
    referralMinorNotice: 'Le parrainage externe et le partage social sont désactivés en mode mineur protégé.',
    referralCopyBtn: 'Copier le code',
    referralCopiedLabel: 'Code copié',
    referralShareWhatsapp: 'Partager sur WhatsApp',
    referralCodeLabel: 'Votre code de parrainage',
    referralInviteInputLabel: 'Enregistrer un code de parrain reçu',
    referralInviteBtn: 'Valider le code',
    referralInviteSuccess: 'Code de parrainage enregistré avec succès (0 AC en phase gelée).',
    referralEmptyList: 'Aucun filleul enregistré pour le moment.',

    landingBadge: 'Académie d’Excellence & Hautes Sciences · Pédagogie Active',
    landingHeroTitle: 'Comprendre en pratiquant, de la Maternelle à la Direction Générale.',
    landingHeroSubtitle: 'Un curriculum souverain de 16 paliers et 168 cours reconstruits autour de la Méthode Maïeutique en 4 Temps.',
    landingLoginBtn: 'Connexion',
    landingRegisterBtn: "S'inscrire",
    landingGuestBtn: 'Mode Découverte',
    landingVerifyCertBtn: 'Vérifier un diplôme',
    landingAuthLoading: 'Chargement...',
    landingBackHome: 'Retour à l’accueil',
    onboardingLifetimeBadge: 'Inscription unique · Compte à vie AEHS',
    onboardingNameLabel: 'Votre Nom Complet Réel (affiché sur vos futurs certificats internes AEHS)',
    onboardingDobLabel: 'Date de naissance réelle (protection mineurs)',
    onboardingBioLabel: 'Vision / Biographie courte (optionnel)',
    onboardingSubmitBtn: 'Valider mon inscription unique (Départ 2 ans)',
    onboardingSwitchGoogle: 'Changer de compte Google',
    onboardingGuestNotice: 'Mode Découverte active : sauvegarde locale dans ce navigateur.',

    errorBoundaryTitle: 'Interruption momentanée',
    errorBoundaryMessage: 'Une erreur s’est produite lors du chargement ou de la sauvegarde de votre session. Rechargez la page pour reprendre votre parcours.',
    errorBoundaryReload: 'Recharger l’application',
    tourPrevious: 'Précédent',
    tourNext: 'Suivant',
    tourFinish: 'Terminer la visite',
    aboutMissionTab: 'Mission & À propos',
    aboutChangelogTab: 'Changelog public',
    aboutFeedbackTab: 'Feedback in-app',
    feedbackSubmitBtn: 'Envoyer mon feedback',
    profileTabAccount: 'Profil & Identité',
    profileTabCv: 'CV Officiel & LinkedIn',
    profileTabAnalytics: 'Parcours & Analytique',
    profileTabCerts: 'Brevets & Diplômes',
    profileTabArchives: 'Archives & Notes',
    profileTabReferral: 'Parrainage',
  },
  en: {
    continueWorkshop: 'Continue my workshop',
    heroSubtitle: 'Workshop Control Center',
    greetingPrefix: 'Hello',
    streakDaysLabel: 'Active streak',
    offlineSavedBadge: 'Offline bundle ready',
    guidedTourLabel: 'Interactive tour (5 steps)',
    tutorDashboardLabel: 'Parent / Tutor view',
    aboutAndFeedbackLabel: 'About, Changelog & Feedback',
    lowEndDeviceTitle: 'Low-End Device & Lite Mode',
    reviewDueLabel: 'SM-2 / Leitner reviews due',
    spacesLabel: 'Workspaces',

    navAccueil: 'Home',
    navAccueilShort: 'Home',
    navEtudier: 'Study',
    navEtudierShort: 'Study',
    navRessources: 'Resources',
    navRessourcesShort: 'Resources',
    navSocial: 'Social Media',
    navSocialShort: 'Social',
    navDefis: 'Challenges',
    navDefisShort: 'Challenges',
    navPlus: 'More',
    navPlusShort: 'More',
    navDirectAccess: 'Workshop Quick Links',
    navProgress: 'My Progress',
    navStages16: 'All 16 Stages',
    navAiMentor: 'Maieutic AI Mentor',
    navWorkshops: 'Internships & Labs',
    navJournal: 'Learning Journal',
    navCohortOnline: 'Online Cohort',
    navStageMastery: 'Stage mastery',
    navMainAria: 'Main navigation',
    navSidebarAria: 'AEHS Studio navigation sidebar',
    navMobileAria: 'Mobile primary navigation',
    navSkipToContent: 'Skip to main content',

    searchPlaceholder: 'Search...',
    searchAria: 'Search AEHS Workshop',
    notificationsTitle: 'Notifications',
    openProfileMenu: 'Open profile menu',
    profileMenuAccount: 'Profile, Resume & Certificates',
    profileMenuA11y: 'Comfort, Accessibility & Offline',
    profileMenuTutor: 'Parent / Tutor Dashboard',
    profileMenuTour: 'Restart guided tour (5 steps)',
    profileMenuAbout: 'About, Changelog & Feedback',
    lightModeLabel: 'Switch to Light mode',
    darkModeLabel: 'Switch to Dark mode',
    linkGoogleLabel: 'Link Google Account (Cloud)',
    cloudSyncedLabel: 'Cloud backup synced',
    signOutLabel: 'Sign out',
    founderBadge: 'Founder',
    governanceLabel: 'Governance',
    minorProtectedBadge: 'Minor Protection Mode active',
    catalogueShortcutAria: 'Full workshop catalog',
    visionShortcutAria: 'AI Visual Scanner (Notebooks, calculations & statements)',
    coworkingShortcutAria: 'Pomodoro Rooms & Moderated Forum',

    a11yTitle: 'Accessibility & Reading Comfort',
    a11ySubtitle: 'WCAG settings automatically saved for your reading comfort.',
    a11yClose: 'Close accessibility drawer',
    a11yDyslexia: 'Dyslexia Mode',
    a11yDyslexiaDesc: 'Increased letter spacing and line height for smoother reading.',
    a11yColorblind: 'Colorblind & High-Contrast Mode',
    a11yColorblindDesc: 'Crisp WCAG AA contrast and explicit text indicators.',
    a11yLowData: 'Low-End Device & Lite Mode (< 5 MB)',
    a11yLowDataDesc: 'Built for entry-level Android: disables animations, reduces AI requests, prioritizes offline cache.',
    a11yFalc: 'Easy-to-Read Mode (FALC)',
    a11yFalcDesc: 'Simplifies layout and emphasizes short actionable instructions.',
    a11yActive: 'Active',
    a11yInactive: 'Inactive',
    a11yTextSize: 'Text Zoom & Size',
    a11yLanguageLabel: 'Interface Language (DRC & International)',
    a11yAutoDetect: 'Auto-detect',
    a11yApplyClose: 'Apply & Close',
    a11yThemeSwitchLight: 'Current theme: Dark (Switch to Light)',
    a11yThemeSwitchDark: 'Current theme: Light (Switch to Dark)',
    a11yDownloadStage: 'Download my stage',
    a11yDownloading: 'Downloading...',
    a11ySyncNow: 'Sync now',

    notifPushTitle: 'Smart Study Reminders',
    notifPushActiveDesc: 'Gentle reminder (max 1/day) when inactive ≥ 2 days or SM-2 cards are due.',
    notifPushIdleDesc: 'Enable smart device notifications (explicit opt-in).',
    notifPushActivate: 'Enable',
    notifPushActiveBtn: 'Active',
    notifPushMinorBlocked: 'Disabled in protected minor mode to safeguard young learners.',
    notifPushTurnedOff: 'Push reminders turned off on this device.',
    notifPushEnabledOk: 'Smart reminders saved (FCM / notifications enabled).',
    notifPushInAppOnly: 'Smart reminders active inside AEHS (system prompt optional).',
    notifAllClearTitle: 'Everything up to date',
    notifAllClearDesc: 'No pending sessions or priority academic alerts.',
    notifViewDetails: 'View sessions',
    notifHideDetails: 'Hide details',

    overviewTabLabel: 'Overview',
    myProgressTabLabel: 'My Progress',
    continueMaieutic: 'Continue my maieutic workshop',
    stageLabel: 'Stage',
    hoursCompletedLabel: 'Cumulative hours',
    xpWeekLabel: 'XP Points · Week',
    coursesPracticesLabel: 'Courses · Practices',
    whatsAppShareLabel: 'Share WhatsApp',
    initialTestLabel: 'Initial diagnostic (15 Q.)',
    streakCardTitle: 'Daily study streak',
    streakDaysUnit: 'consecutive days',
    streakXpBonusLabel: 'XP Multiplier',
    streakNextThresholdLabel: 'Next XP tier',
    streakCalendar14Label: 'Last 14 days',
    streakRecoveryNote: 'Break or pause? Your progress and XP remain 100% safe. Simply resume today at your own pace.',
    streakZeroAcNotice: 'XP only · 0 AEHS Coin (pre-monetization freeze)',
    streakBestLabel: 'Best',
    streakShareBtn: 'Share',
    progressTabTitle: 'My Personal Progress',
    progressTabSubtitle: '100% client-computed from your completed sessions, skills and SM-2 schedule (0 AI calls).',
    progressCurveTitle: 'Last 30 days of activity',
    progressWeakSkillsTitle: 'Skills and competencies to strengthen',
    progressSm2DueTitle: 'Upcoming SM-2 spaced reviews',
    progressStagesTitle: 'Completed & unlocked stages (16 stages)',
    progressNextStepTitle: 'Recommended next step',
    progressStudyHoursLabel: 'Estimated study time',
    progressZeroAiNotice: '100% local · 0 AI calls',

    courseLanguageBadge: 'Course: FR',
    backToCatalogue: 'Catalog',
    maieuticTag: 'AEHS Maieutic Pedagogy',
    focusModeLabel: 'Focus Mode',
    masteryLabel: 'Mastery',
    hoursLabel: 'Hours',
    energyLabel: 'Energy',
    tabPlan: 'Plan',
    tabMaieuticCourse: 'Maieutic Lesson',
    tabExercises: 'Exercises',
    tabSimulator: 'Lab & Practice',
    confirmReadingBtn: 'Confirm reading & open',
    readingConfirmedLocked: 'Reading already confirmed (locked)',
    viewExercisesBtn: 'Open',
    writeAnswerLabel: 'Write your answer manually (graded live by AI):',
    mcqStructuredLabel: 'Structured MCQ',
    writtenAnswerBadge: 'Written answer',
    selfConfidenceTitle: 'Self-assessment before submitting: choose your confidence level',
    confMaster: 'I know it',
    confUnsure: 'Unsure',
    confUnknown: 'I do not know',
    verdictExact: 'Correct! Review the complete breakdown below to lock in the concept.',
    verdictRecorded: 'Answer recorded (attempt locked). Read the analysis below and continue.',
    aiCorrectionTitle: 'Live AI Feedback',
    quickPromptSimple: 'Explain this concept simply.',
    quickPromptExample: 'Give me another example.',
    quickPromptCheck: 'Ask me a question to check my understanding.',
    quickPromptError: 'Help me understand my mistake.',
    quickPromptDeep: 'Let us explore this deeper.',
    askQuestionPlaceholder: 'Ask your question about this lesson or calculation...',
    sendBtn: 'Send',

    aiCoachHeader: 'Diagnostic AI Tutor & Faculty Council',
    aiCoachSubtitle: 'Ask questions, diagnose error patterns, or generate targeted drills.',
    modeAskBtn: 'Ask a question',
    modeTeachBtn: 'Teach back to AI (AEHS 4)',
    socraticStrictLabel: 'Strict Socratic Mode',
    targetedCourseLabel: 'Target subject',
    professorLabel: 'AI Professor / Persona',
    aiOfflineQueueWait: 'AI question(s) queued offline waiting for connection.',
    aiSendNow: 'Send now',
    aiErrorFallback: 'AI service temporarily unavailable. Please try again shortly.',

    challengesTitle: 'Academic Challenges & Certifications',
    challengesHeaderSub: 'Evaluations, IQ Exams, Timed DRC Mock Exams & Juries',
    honorRollBtn: 'Honor Roll',
    passageExamTitle: 'Adaptive IQ Stage Promotion Exam',
    launchBlitzBtn: 'Start AEHS Blitz (5 min)',
    hideBlitzBtn: 'Hide AEHS Blitz',
    rdcMockExamSectionTitle: 'Timed DRC Mock Exams',
    rdcMockExamSectionDesc: 'Realistic ENAFEP, TENAFEP & EXETAT conditions · Live countdown · AI help locked during exam · PDF Report.',
    rdcMockExamLaunchLabel: 'Take Mock Exam',
    rdcMockExamNoAiNotice: 'Exam rules: AI assistance is strictly disabled until you submit your paper.',
    rdcMockExamSubmitBtn: 'Submit Exam',
    rdcMockExamExportPdfBtn: 'Download PDF Report',
    referralSectionTitle: 'AEHS Referrals · Share & Tracking',
    referralFrozenNotice: '0 AC · Activated at official launch (pre-monetization freeze).',
    referralMinorNotice: 'External referrals and social sharing are disabled in protected minor mode.',
    referralCopyBtn: 'Copy code',
    referralCopiedLabel: 'Code copied',
    referralShareWhatsapp: 'Share on WhatsApp',
    referralCodeLabel: 'Your referral code',
    referralInviteInputLabel: 'Apply a friend referral code',
    referralInviteBtn: 'Apply code',
    referralInviteSuccess: 'Referral code registered (0 AC during frozen pre-monetization).',
    referralEmptyList: 'No invitees registered yet.',

    landingBadge: 'Académie d’Excellence & Hautes Sciences · Active Pedagogy',
    landingHeroTitle: 'Learn by doing, from Nursery School to Executive Leadership.',
    landingHeroSubtitle: 'A sovereign 16-stage curriculum with 168 courses rebuilt around the 4-Step Maieutic Method.',
    landingLoginBtn: 'Sign in',
    landingRegisterBtn: 'Register',
    landingGuestBtn: 'Guest Discovery',
    landingVerifyCertBtn: 'Verify a certificate',
    landingAuthLoading: 'Loading...',
    landingBackHome: 'Back to home',
    onboardingLifetimeBadge: 'One-time enrollment · Lifetime AEHS account',
    onboardingNameLabel: 'Full Legal Name (printed on your internal AEHS certificates)',
    onboardingDobLabel: 'Date of birth (minor protection)',
    onboardingBioLabel: 'Vision / Short Bio (optional)',
    onboardingSubmitBtn: 'Complete one-time enrollment (Start age 2)',
    onboardingSwitchGoogle: 'Switch Google account',
    onboardingGuestNotice: 'Guest Discovery active: saved locally in this browser.',

    errorBoundaryTitle: 'Temporary interruption',
    errorBoundaryMessage: 'An error occurred while loading or saving your session. Reload the page to continue safely.',
    errorBoundaryReload: 'Reload application',
    tourPrevious: 'Previous',
    tourNext: 'Next',
    tourFinish: 'Finish tour',
    aboutMissionTab: 'Mission & About',
    aboutChangelogTab: 'Public Changelog',
    aboutFeedbackTab: 'In-App Feedback',
    feedbackSubmitBtn: 'Send feedback',
    profileTabAccount: 'Profile & Identity',
    profileTabCv: 'Official CV & LinkedIn',
    profileTabAnalytics: 'Journey & Analytics',
    profileTabCerts: 'Certificates',
    profileTabArchives: 'Archives & Notes',
    profileTabReferral: 'Referrals',
  },
  ln: {
    continueWorkshop: 'Koba na kelasi na ngai',
    heroSubtitle: 'Esika ya Boyekoli AEHS',
    greetingPrefix: 'Mbote',
    streakDaysLabel: 'Mikolo ya kolanda',
    offlineSavedBadge: 'Ebombami mpo na kozanga internet',
    guidedTourLabel: 'Bokambi ya liboso (matambe 5)',
    tutorDashboardLabel: 'Tala mpo na Baboti / Molakisi',
    aboutAndFeedbackLabel: 'Makambo ya AEHS & Makanisi',
    lowEndDeviceTitle: 'Lolenge ya Telephone Moke',
    reviewDueLabel: 'Kozongela mayele esengeli',
    spacesLabel: 'Bisika ya mosala',

    navAccueil: 'Ebandeli',
    navAccueilShort: 'Ebandeli',
    navEtudier: 'Koyekola',
    navEtudierShort: 'Koyekola',
    navRessources: 'Mikanda',
    navRessourcesShort: 'Mikanda',
    navSocial: 'Basango',
    navSocialShort: 'Social',
    navDefis: 'Mimekano',
    navDefisShort: 'Mimekano',
    navPlus: 'Mosusu',
    navPlusShort: 'Mosusu',
    navDirectAccess: 'Nzela ya mbangu',
    navProgress: 'Bopusi na ngai',
    navStages16: 'Biteni 16',
    navAiMentor: 'Molakisi IA',
    navWorkshops: 'Misala & Bopusi',
    navJournal: 'Mokanda ya makambo',
    navCohortOnline: 'Banani bazali online',
    navStageMastery: 'Boyebi ya eteni',
    navMainAria: 'Botamboli ya liboso',
    navSidebarAria: 'Bisika ya mosala AEHS',
    navMobileAria: 'Botamboli na telephone',
    navSkipToContent: 'Kende mbala moko na mosala',

    searchPlaceholder: 'Koluka...',
    searchAria: 'Koluka na kati ya AEHS',
    notificationsTitle: 'Biyebisi',
    openProfileMenu: 'Fungola menu ya kombo',
    profileMenuAccount: 'Kombo na ngai, CV & Mikanda',
    profileMenuA11y: 'Bopemi, Botangi & Kozanga internet',
    profileMenuTutor: 'Tala mpo na Baboti / Molakisi',
    profileMenuTour: 'Zongela bokambi (matambe 5)',
    profileMenuAbout: 'Makambo ya AEHS & Makanisi',
    lightModeLabel: 'Kongenga ya moi',
    darkModeLabel: 'Molili ya butu',
    linkGoogleLabel: 'Kangisa Google (Cloud)',
    cloudSyncedLabel: 'Ebombami na Cloud',
    signOutLabel: 'Kobima',
    founderBadge: 'Mobandisi',
    governanceLabel: 'Boyangeli',
    minorProtectedBadge: 'Bobateli mwana ezali makasi',
    catalogueShortcutAria: 'Bisika nyonso ya mosala',
    visionShortcutAria: 'Camera ya IA mpo na bililingi',
    coworkingShortcutAria: 'Koyekola elongo (Pomodoro)',

    a11yTitle: 'Bopemi & Botangi Malamu',
    a11ySubtitle: 'Bopanzi WCAG ebombami mpo na bolamu na yo.',
    a11yClose: 'Kanga',
    a11yDyslexia: 'Lolenge ya Dyslexie',
    a11yDyslexiaDesc: 'Maloba ekabwani malamu mpo na kotanga mpasi te.',
    a11yColorblind: 'Langisi & Pole Makasi',
    a11yColorblindDesc: 'Pole ya WCAG AA mpo na komona malamu.',
    a11yLowData: 'Mode Telephone Moke (< 5 Mo)',
    a11yLowDataDesc: 'Ekataka ba animation mpe ebombaka internet na Android ya moke.',
    a11yFalc: 'Kotanga na pɛtɛɛ (FALC)',
    a11yFalcDesc: 'Maloba ya mokuse mpe ya polele.',
    a11yActive: 'Ezali',
    a11yInactive: 'Ezali te',
    a11yTextSize: 'Monene ya Makomi',
    a11yLanguageLabel: 'Lokota ya Kotambwisa (RDC & Mokili)',
    a11yAutoDetect: 'Luka lokota',
    a11yApplyClose: 'Simba & Kanga',
    a11yThemeSwitchLight: 'Molili (Bongola na Moi)',
    a11yThemeSwitchDark: 'Moi (Bongola na Molili)',
    a11yDownloadStage: 'Bomba eteni oyo',
    a11yDownloading: 'Ezali kobomba...',
    a11ySyncNow: 'Tinda sikoyo',

    notifPushTitle: 'Biyebisi ya mayele mpo na boyekoli',
    notifPushActiveDesc: 'Ekokundola yo mbala 1 na mokolo soki oumeli mikolo 2.',
    notifPushIdleDesc: 'Fungola biyebisi na telephone (na ndingisa na yo).',
    notifPushActivate: 'Fungola',
    notifPushActiveBtn: 'Efongwami',
    notifPushMinorBlocked: 'Ekangami mpo na kobatela bana mike.',
    notifPushTurnedOff: 'Biyebisi ekangami na telephone oyo.',
    notifPushEnabledOk: 'Biyebisi ya FCM ebombami malamu.',
    notifPushInAppOnly: 'Biyebisi ezali kosala na kati ya AEHS.',
    notifAllClearTitle: 'Nyonso ezali malamu',
    notifAllClearDesc: 'Mosala moko te ezali kozela.',
    notifViewDetails: 'Tala biteya',
    notifHideDetails: 'Bomba makambo',

    overviewTabLabel: 'Nyonso esika moko',
    myProgressTabLabel: 'Bopusi na ngai',
    continueMaieutic: 'Koba na kelasi na ngai',
    stageLabel: 'Eteni',
    hoursCompletedLabel: 'Bangonga esali',
    xpWeekLabel: 'XP · Poso oyo',
    coursesPracticesLabel: 'Mateya · Misala',
    whatsAppShareLabel: 'Kabola na WhatsApp',
    initialTestLabel: 'Momekano ya ebandeli',
    streakCardTitle: 'Mikolo ya kolanda na boyekoli',
    streakDaysUnit: 'mikolo elongo',
    streakXpBonusLabel: 'Mbakisi ya XP',
    streakNextThresholdLabel: 'Eteni ya XP elandi',
    streakCalendar14Label: 'Mikolo 14 oyo eleki',
    streakRecoveryNote: 'Okataki mwa moke? Mayele mpe XP na yo ebungi te. Koba kaka lelo na kimia.',
    streakZeroAcNotice: 'XP kaka · 0 AEHS Coin (ekangami liboso ya kofungwama)',
    streakBestLabel: 'Eleki monene',
    streakShareBtn: 'Kabola',
    progressTabTitle: 'Bopusi na ngai moko',
    progressTabSubtitle: 'Etangami awa 100 % kozanga kobenga IA (0 appel IA).',
    progressCurveTitle: 'Mosala ya mikolo 30 eleki',
    progressWeakSkillsTitle: 'Mayele ya kokolisa lisusu',
    progressSm2DueTitle: 'Kozongela SM-2 ezali koya',
    progressStagesTitle: 'Biteni 16 ya boyekoli',
    progressNextStepTitle: 'Litambe elandi malamu',
    progressStudyHoursLabel: 'Ngonga ya boyekoli',
    progressZeroAiNotice: '100 % awa · 0 appel IA',

    courseLanguageBadge: 'Liteya : FR',
    backToCatalogue: 'Catalogue',
    maieuticTag: 'Lolenge ya AEHS',
    focusModeLabel: 'Mode Focus',
    masteryLabel: 'Boyebi',
    hoursLabel: 'Ngonga',
    energyLabel: 'Makasi',
    tabPlan: 'Mibeko',
    tabMaieuticCourse: 'Liteya',
    tabExercises: 'Mimekano',
    tabSimulator: 'Mosala & Pratique',
    confirmReadingBtn: 'Ndimisa botangi mpe fungola',
    readingConfirmedLocked: 'Botangi endimami kala',
    viewExercisesBtn: 'Tala',
    writeAnswerLabel: 'Koma eyano na yo (Molakisi IA akotala yango):',
    mcqStructuredLabel: 'QCM ya kopona',
    writtenAnswerBadge: 'Eyano ya kokoma',
    selfConfidenceTitle: 'Mitala liboso ya kopesa eyano : ozali na bondimi nini?',
    confMaster: 'Nayebi malamu',
    confUnsure: 'Nazali na ntembe',
    confUnknown: 'Nayebi te',
    verdictExact: 'Sembo! Tala ndimbola mobimba awa na nse.',
    verdictRecorded: 'Eyano ebombami. Tanga ndimbola liboso ya kokoba.',
    aiCorrectionTitle: 'Botali ya IA mbala moko',
    quickPromptSimple: 'Limbola ngai yango na maloba pɛtɛɛ.',
    quickPromptExample: 'Pesa ngai ndakisa mosusu.',
    quickPromptCheck: 'Tuna ngai motuna mpo na kotala soki nayebi.',
    quickPromptError: 'Salisa ngai nayeba libunga na ngai.',
    quickPromptDeep: 'Tokende mosika na likambo oyo.',
    askQuestionPlaceholder: 'Tuna motuna na yo awa...',
    sendBtn: 'Tinda',

    aiCoachHeader: 'Molakisi IA & Bakonzi ya Mayele',
    aiCoachSubtitle: 'Tuna mituna, tala mabunga na yo, to sala mimekano.',
    modeAskBtn: 'Kotuna motuna',
    modeTeachBtn: 'Kolakisa IA (AEHS 4)',
    socraticStrictLabel: 'Lolenge ya Socrate',
    targetedCourseLabel: 'Liteya oyo olobi',
    professorLabel: 'Molakisi IA',
    aiOfflineQueueWait: 'mituna ezali kozela internet mpo ekende.',
    aiSendNow: 'Tinda sikoyo',
    aiErrorFallback: 'IA ezali na mokakatano moke sikoyo. Meka lisusu na sima.',

    challengesTitle: 'Mimekano & Mikanda ya Lokumu',
    challengesHeaderSub: 'Mimekano ya QI, Examens blancs RDC & Jury',
    honorRollBtn: 'Molongo ya lokumu',
    passageExamTitle: 'Momekano ya QI mpo na koleka eteni',
    launchBlitzBtn: 'Banda AEHS Blitz (miniti 5)',
    hideBlitzBtn: 'Bomba AEHS Blitz',
    rdcMockExamSectionTitle: 'Mimekano ya RDC na ntango (Examens blancs)',
    rdcMockExamSectionDesc: 'ENAFEP, TENAFEP mpe EXETAT · Ntango ezali kotambola · IA ekangami na kati ya momekano · PDF.',
    rdcMockExamLaunchLabel: 'Banda momekano',
    rdcMockExamNoAiNotice: 'Mibeko : lisungi ya IA ekangami kino okotinda kopie na yo.',
    rdcMockExamSubmitBtn: 'Tinda kopie na ngai',
    rdcMockExamExportPdfBtn: 'Zwa lapolo na PDF',
    referralSectionTitle: 'Parrainage AEHS · Kokabola',
    referralFrozenNotice: '0 AC · Ekofungwama na mokolo ya lancement officiel.',
    referralMinorNotice: 'Parrainage ekangami mpo na bana mike (< 13 ans).',
    referralCopyBtn: 'Kopiya code',
    referralCopiedLabel: 'Code ekopiyama',
    referralShareWhatsapp: 'Kabola na WhatsApp',
    referralCodeLabel: 'Code na yo ya parrainage',
    referralInviteInputLabel: 'Koma code ya moninga oyo abengi yo',
    referralInviteBtn: 'Tinda code',
    referralInviteSuccess: 'Code ya parrainage ebombami (0 AC sikoyo).',
    referralEmptyList: 'Moko te nanu abengami.',

    landingBadge: 'Académie d’Excellence & Hautes Sciences · Boyekoli ya Solosolo',
    landingHeroTitle: 'Koyekola na kosala, kobanda Maternelle kino Direction Générale.',
    landingHeroSubtitle: 'Biteni 16 mpe mateya 168 na lolenge ya Méthode Maïeutique na matambe 4.',
    landingLoginBtn: 'Kokota',
    landingRegisterBtn: 'Komikoma',
    landingGuestBtn: 'Meka kaka',
    landingVerifyCertBtn: 'Tala soki diplôme ezali ya solo',
    landingAuthLoading: 'Ezali koya...',
    landingBackHome: 'Zonga na ebandeli',
    onboardingLifetimeBadge: 'Komikoma mbala moko · Bomoi mobimba AEHS',
    onboardingNameLabel: 'Kombo na yo ya solo (mpo na diplôme mpe CV)',
    onboardingDobLabel: 'Mokolo ya mbotama (bobateli bana)',
    onboardingBioLabel: 'Mokano na yo (soki olingi)',
    onboardingSubmitBtn: 'Ndimisa komikoma na ngai (Ebandeli mbula 2)',
    onboardingSwitchGoogle: 'Bongola compte Google',
    onboardingGuestNotice: 'Ozali komeka na appareil oyo kaka.',

    errorBoundaryTitle: 'Mokakatano ya mwa ntango',
    errorBoundaryMessage: 'Libunga moke esalami. Zongela lokasa mpo na kokoba mosala na yo.',
    errorBoundaryReload: 'Zongela application',
    tourPrevious: 'Ya liboso',
    tourNext: 'Elandi',
    tourFinish: 'Silisa bokambi',
    aboutMissionTab: 'Mokano & Makambo',
    aboutChangelogTab: 'Makambo ya sika',
    aboutFeedbackTab: 'Tinda makanisi',
    feedbackSubmitBtn: 'Tinda makanisi na ngai',
    profileTabAccount: 'Kombo & Identité',
    profileTabCv: 'CV & LinkedIn',
    profileTabAnalytics: 'Bopusi & Mayele',
    profileTabCerts: 'Mikanda & Diplômes',
    profileTabArchives: 'Archives & Notes',
    profileTabReferral: 'Parrainage',
  },
  sw: {
    continueWorkshop: 'Endelea na warsha yangu',
    heroSubtitle: 'Kituo cha Mafunzo AEHS',
    greetingPrefix: 'Habari',
    streakDaysLabel: 'Mfululizo wa siku',
    offlineSavedBadge: 'Akiba ya nje ya mtandao iko tayari',
    guidedTourLabel: 'Mwongozo wa hatua 5',
    tutorDashboardLabel: 'Mtazamo wa Mzazi / Mlezi',
    aboutAndFeedbackLabel: 'Kuhusu AEHS, Mabadiliko & Maoni',
    lowEndDeviceTitle: 'Hali ya Simu Nyepesi',
    reviewDueLabel: 'Marudio ya SM-2 / Leitner yanahitajika',
    spacesLabel: 'Maeneo ya kazi',

    navAccueil: 'Mwanzo',
    navAccueilShort: 'Mwanzo',
    navEtudier: 'Kusoma',
    navEtudierShort: 'Kusoma',
    navRessources: 'Vyanzo',
    navRessourcesShort: 'Vyanzo',
    navSocial: 'Jamii AEHS',
    navSocialShort: 'Jamii',
    navDefis: 'Mitihani',
    navDefisShort: 'Mitihani',
    navPlus: 'Zaidi',
    navPlusShort: 'Zaidi',
    navDirectAccess: 'Njia za Haraka',
    navProgress: 'Maendeleo Yangu',
    navStages16: 'Ngazi 16 Zote',
    navAiMentor: 'Mwalimu Mshauri AI',
    navWorkshops: 'Warsha & Mafunzo',
    navJournal: 'Shajara ya Masomo',
    navCohortOnline: 'Wanafunzi Mtandaoni',
    navStageMastery: 'Umahiri wa ngazi',
    navMainAria: 'Urambazaji mkuu',
    navSidebarAria: 'Upau wa urambazaji AEHS',
    navMobileAria: 'Urambazaji wa simu',
    navSkipToContent: 'Ruka hadi maudhui makuu',

    searchPlaceholder: 'Tafuta...',
    searchAria: 'Tafuta ndani ya AEHS',
    notificationsTitle: 'Arifa',
    openProfileMenu: 'Fungua menyu ya wasifu',
    profileMenuAccount: 'Wasifu, CV & Vyeti',
    profileMenuA11y: 'Ufikivu & Hali ya Nje ya Mtandao',
    profileMenuTutor: 'Dashibodi ya Mzazi / Mlezi',
    profileMenuTour: 'Anzisha upya mwongozo (hatua 5)',
    profileMenuAbout: 'Kuhusu, Mabadiliko & Maoni',
    lightModeLabel: 'Washa hali ya mwanga',
    darkModeLabel: 'Washa hali ya giza',
    linkGoogleLabel: 'Unganisha Akaunti ya Google (Wingu)',
    cloudSyncedLabel: 'Hifadhi ya wingu imesawazishwa',
    signOutLabel: 'Toka',
    founderBadge: 'Mwanzilishi',
    governanceLabel: 'Utawala',
    minorProtectedBadge: 'Ulinzi wa Mtoto umewashwa',
    catalogueShortcutAria: 'Orodha kamili ya warsha',
    visionShortcutAria: 'Skana ya Maono ya AI',
    coworkingShortcutAria: 'Vyumba vya Pomodoro & Jukwaa',

    a11yTitle: 'Ufikivu & Faraja ya Kusoma',
    a11ySubtitle: 'Mipangilio ya WCAG huhifadhiwa kiotomatiki kwa faraja yako.',
    a11yClose: 'Funga',
    a11yDyslexia: 'Hali ya Dyslexia',
    a11yDyslexiaDesc: 'Nafasi kubwa zaidi kati ya herufi na mistari kwa usomaji rahisi.',
    a11yColorblind: 'Hali ya Utofautishaji Mkubwa',
    a11yColorblindDesc: 'Utofautishaji wa WCAG AA na alama za maandishi wazi.',
    a11yLowData: 'Hali ya Simu Nyepesi & Data Chache (< 5 MB)',
    a11yLowDataDesc: 'Imeboreshwa kwa Android ya bei nafuu: hupunguza uhuishaji na matumizi ya intaneti.',
    a11yFalc: 'Hali Rahisi Kusoma (FALC)',
    a11yFalcDesc: 'Hurahisisha mpangilio na kusisitiza maagizo mafupi.',
    a11yActive: 'Imewashwa',
    a11yInactive: 'Imezimwa',
    a11yTextSize: 'Ukubwa wa Maandishi',
    a11yLanguageLabel: 'Lugha ya Kiolesura (DRC & Kimataifa)',
    a11yAutoDetect: 'Tambua otomatiki',
    a11yApplyClose: 'Hifadhi & Funga',
    a11yThemeSwitchLight: 'Mandhari: Giza (Badili hadi Mwanga)',
    a11yThemeSwitchDark: 'Mandhari: Mwanga (Badili hadi Giza)',
    a11yDownloadStage: 'Pakua ngazi yangu',
    a11yDownloading: 'Inapakua...',
    a11ySyncNow: 'Sawazisha sasa',

    notifPushTitle: 'Vikumbusho Mahiri vya Masomo',
    notifPushActiveDesc: 'Kikumbusho cha upole (mara 1/siku) ukikosa siku ≥ 2 au marudio ya SM-2 yakiiva.',
    notifPushIdleDesc: 'Washa arifa mahiri kwenye kifaa (kwa idhini yako).',
    notifPushActivate: 'Washa',
    notifPushActiveBtn: 'Imewashwa',
    notifPushMinorBlocked: 'Imezimwa katika hali ya ulinzi wa mtoto.',
    notifPushTurnedOff: 'Arifa zimezimwa kwenye kifaa hiki.',
    notifPushEnabledOk: 'Vikumbusho mahiri vimehifadhiwa (FCM imewezeshwa).',
    notifPushInAppOnly: 'Vikumbusho vinafanya kazi ndani ya AEHS.',
    notifAllClearTitle: 'Kila kitu kiko sawa',
    notifAllClearDesc: 'Hakuna kipindi kinachosubiri wala tahadhari ya haraka.',
    notifViewDetails: 'Tazama vipindi',
    notifHideDetails: 'Ficha maelezo',

    overviewTabLabel: 'Muhtasari',
    myProgressTabLabel: 'Maendeleo Yangu',
    continueMaieutic: 'Endelea na warsha yangu',
    stageLabel: 'Ngazi',
    hoursCompletedLabel: 'Saa zilizokamilika',
    xpWeekLabel: 'Pointi za XP · Wiki',
    coursesPracticesLabel: 'Masomo · Mazoezi',
    whatsAppShareLabel: 'Shiriki WhatsApp',
    initialTestLabel: 'Mtihani wa mwanzo (Maswali 15)',
    streakCardTitle: 'Mfululizo wa masomo wa kila siku',
    streakDaysUnit: 'siku mfululizo',
    streakXpBonusLabel: 'Kizidishi cha XP',
    streakNextThresholdLabel: 'Lengo linalofuata la XP',
    streakCalendar14Label: 'Siku 14 zilizopita',
    streakRecoveryNote: 'Umepumzika? Maendeleo na XP zako ziko salama 100%. Endelea tu leo kwa kasi yako.',
    streakZeroAcNotice: 'XP pekee · 0 AEHS Coin (imegandishwa kabla ya uzinduzi)',
    streakBestLabel: 'Rekodi',
    streakShareBtn: 'Shiriki',
    progressTabTitle: 'Maendeleo Yangu Binafsi',
    progressTabSubtitle: 'Imehesabiwa 100% kwenye kifaa chako kutoka vipindi, ujuzi na ratiba ya SM-2 (0 simu za AI).',
    progressCurveTitle: 'Shughuli za siku 30 zilizopita',
    progressWeakSkillsTitle: 'Ujuzi unaohitaji kuimarishwa',
    progressSm2DueTitle: 'Marudio yajayo ya SM-2',
    progressStagesTitle: 'Ngazi 16 za masomo',
    progressNextStepTitle: 'Hatua inayopendekezwa',
    progressStudyHoursLabel: 'Muda wa masomo uliokadiriwa',
    progressZeroAiNotice: '100% ndani ya kifaa · 0 AI',

    courseLanguageBadge: 'Somo: FR',
    backToCatalogue: 'Orodha',
    maieuticTag: 'Mbinu ya AEHS',
    focusModeLabel: 'Hali ya Umakini',
    masteryLabel: 'Umahiri',
    hoursLabel: 'Saa',
    energyLabel: 'Nguvu',
    tabPlan: 'Mpango',
    tabMaieuticCourse: 'Somo',
    tabExercises: 'Mazoezi',
    tabSimulator: 'Warsha & Vitendo',
    confirmReadingBtn: 'Thibitisha kusoma na ufungue',
    readingConfirmedLocked: 'Usomaji umethibitishwa (umefungwa)',
    viewExercisesBtn: 'Fungua',
    writeAnswerLabel: 'Andika jibu lako mwenyewe (litakaguliwa na AI):',
    mcqStructuredLabel: 'Maswali ya kuchagua',
    writtenAnswerBadge: 'Jibu la kuandikwa',
    selfConfidenceTitle: 'Jitathmini kabla ya kujibu: kiwango chako cha uhakika',
    confMaster: 'Ninajua',
    confUnsure: 'Sina hakika',
    confUnknown: 'Sijui',
    verdictExact: 'Sahihi! Soma maelezo kamili hapa chini ili kuimarisha uelewa.',
    verdictRecorded: 'Jibu limehifadhiwa. Soma uchambuzi kisha endelea.',
    aiCorrectionTitle: 'Marekebisho ya AI Moja kwa Moja',
    quickPromptSimple: 'Nielezee dhana hii kwa urahisi.',
    quickPromptExample: 'Nipe mfano mwingine.',
    quickPromptCheck: 'Niulize swali kupima uelewa wangu.',
    quickPromptError: 'Nisaidie kuelewa kosa langu.',
    quickPromptDeep: 'Tuchimbue zaidi mada hii.',
    askQuestionPlaceholder: 'Uliza swali lako kuhusu somo hili...',
    sendBtn: 'Tuma',

    aiCoachHeader: 'Mshauri wa AI & Baraza la Walimu',
    aiCoachSubtitle: 'Uliza maswali, chambua makosa au tengeneza mazoezi maalum.',
    modeAskBtn: 'Uliza swali',
    modeTeachBtn: 'Fundisha AI (AEHS 4)',
    socraticStrictLabel: 'Hali Kali ya Sokrates',
    targetedCourseLabel: 'Somo lengwa',
    professorLabel: 'Mwalimu wa AI',
    aiOfflineQueueWait: 'maswali ya AI yanasubiri intaneti.',
    aiSendNow: 'Tuma sasa',
    aiErrorFallback: 'Huduma ya AI haipatikani kwa muda. Jaribu tena punde.',

    challengesTitle: 'Mitihani & Vyeti vya Kitaaluma',
    challengesHeaderSub: 'Tathmini, Mitihani ya IQ, Mitihani ya Majaribio RDC & Majaji',
    honorRollBtn: 'Orodha ya Heshima',
    passageExamTitle: 'Mtihani wa Kupanda Ngazi wa IQ',
    launchBlitzBtn: 'Anza AEHS Blitz (dakika 5)',
    hideBlitzBtn: 'Ficha AEHS Blitz',
    rdcMockExamSectionTitle: 'Mitihani ya Majaribio ya DRC Yenye Muda',
    rdcMockExamSectionDesc: 'Hali halisi ya ENAFEP, TENAFEP & EXETAT · Kipima muda · AI imefungwa wakati wa mtihani · Ripoti ya PDF.',
    rdcMockExamLaunchLabel: 'Fanya Mtihani wa Majaribio',
    rdcMockExamNoAiNotice: 'Sheria za mtihani: usaidizi wa AI umefungwa hadi utakapowasilisha karatasi yako.',
    rdcMockExamSubmitBtn: 'Wasilisha Mtihani',
    rdcMockExamExportPdfBtn: 'Pakua Ripoti ya PDF',
    referralSectionTitle: 'Rufaa za AEHS · Shiriki & Fuatilia',
    referralFrozenNotice: '0 AC · Zitawezeshwa katika uzinduzi rasmi.',
    referralMinorNotice: 'Rufaa za nje zimezimwa katika hali ya ulinzi wa mtoto.',
    referralCopyBtn: 'Nakili msimbo',
    referralCopiedLabel: 'Msimbo umenakiliwa',
    referralShareWhatsapp: 'Shiriki WhatsApp',
    referralCodeLabel: 'Msimbo wako wa rufaa',
    referralInviteInputLabel: 'Tumia msimbo wa rufaa wa rafiki',
    referralInviteBtn: 'Thibitisha msimbo',
    referralInviteSuccess: 'Msimbo wa rufaa umehifadhiwa (0 AC wakati wa kuzuiliwa).',
    referralEmptyList: 'Hakuna walioalikwa bado.',

    landingBadge: 'Académie d’Excellence & Hautes Sciences · Mafunzo ya Vitendo',
    landingHeroTitle: 'Jifunze kwa vitendo, kuanzia Chekechea hadi Uongozi Mkuu.',
    landingHeroSubtitle: 'Mtaala kamili wa ngazi 16 na masomo 168 yaliyojengwa kwa Mbinu ya Hatua 4.',
    landingLoginBtn: 'Ingia',
    landingRegisterBtn: 'Jisajili',
    landingGuestBtn: 'Hali ya Mgeni',
    landingVerifyCertBtn: 'Hakiki cheti',
    landingAuthLoading: 'Inapakia...',
    landingBackHome: 'Rudi nyumbani',
    onboardingLifetimeBadge: 'Usajili wa mara moja · Akaunti ya maisha AEHS',
    onboardingNameLabel: 'Jina Lako Kamili Halisi (kwa vyeti vyako na CV)',
    onboardingDobLabel: 'Tarehe ya kuzaliwa (ulinzi wa watoto)',
    onboardingBioLabel: 'Maono / Wasifu mfupi (hiari)',
    onboardingSubmitBtn: 'Kamilisha usajili (Anza umri wa miaka 2)',
    onboardingSwitchGoogle: 'Badili akaunti ya Google',
    onboardingGuestNotice: 'Hali ya Mgeni inafanya kazi kwenye kivinjari hiki pekee.',

    errorBoundaryTitle: 'Hitilafu ya muda',
    errorBoundaryMessage: 'Hitilafu imetokea wakati wa kupakia au kuhifadhi kipindi chako. Pakia upya ukurasa.',
    errorBoundaryReload: 'Pakia upya programu',
    tourPrevious: 'Iliyotangulia',
    tourNext: 'Inayofuata',
    tourFinish: 'Maliza mwongozo',
    aboutMissionTab: 'Dhamira & Kuhusu',
    aboutChangelogTab: 'Mabadiliko',
    aboutFeedbackTab: 'Tuma Maoni',
    feedbackSubmitBtn: 'Tuma maoni yangu',
    profileTabAccount: 'Wasifu & Utambulisho',
    profileTabCv: 'CV Rasmi & LinkedIn',
    profileTabAnalytics: 'Safari & Takwimu',
    profileTabCerts: 'Vyeti & Stashahada',
    profileTabArchives: 'Kumbukumbu & Maelezo',
    profileTabReferral: 'Rufaa',
  },
};

export function normalizeSupportedLanguage(raw?: string | null): SupportedLanguage {
  const clean = (raw || '').toLowerCase().trim().slice(0, 2);
  if (clean === 'en') return 'en';
  if (clean === 'ln') return 'ln';
  if (clean === 'sw') return 'sw';
  return 'fr';
}

export function detectPreferredLanguage(navigatorLang?: string): SupportedLanguage {
  const raw =
    navigatorLang ||
    (typeof navigator !== 'undefined' ? navigator.language : '') ||
    'fr';
  return normalizeSupportedLanguage(raw);
}

export function resolveInitialLanguage(storedFromLife?: SupportedLanguage | null): SupportedLanguage {
  if (storedFromLife) return normalizeSupportedLanguage(storedFromLife);
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(AEHS_LANGUAGE_STORAGE_KEY);
      if (saved === 'fr' || saved === 'en' || saved === 'ln' || saved === 'sw') {
        return saved;
      }
    } catch {}
  }
  return detectPreferredLanguage();
}

export function persistPreferredLanguage(lang: SupportedLanguage): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AEHS_LANGUAGE_STORAGE_KEY, lang);
    } catch {}
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export function getTranslations(lang?: SupportedLanguage): TranslationCatalog {
  return CATALOG[lang || 'fr'] || CATALOG.fr;
}

export function getTranslationKeys(): Array<keyof TranslationCatalog> {
  return Object.keys(CATALOG.fr) as Array<keyof TranslationCatalog>;
}

export function getLocalizedPrimaryTabs(lang?: SupportedLanguage): Array<{
  id: PrimaryTabId;
  label: string;
  shortLabel: string;
}> {
  const t = getTranslations(lang);
  return [
    { id: 'accueil', label: t.navAccueil, shortLabel: t.navAccueilShort },
    { id: 'etudier', label: t.navEtudier, shortLabel: t.navEtudierShort },
    { id: 'ressources', label: t.navRessources, shortLabel: t.navRessourcesShort },
    { id: 'social', label: t.navSocial, shortLabel: t.navSocialShort },
    { id: 'defis', label: t.navDefis, shortLabel: t.navDefisShort },
    { id: 'plus', label: t.navPlus, shortLabel: t.navPlusShort },
  ];
}

export const SUPPORTED_LANGUAGES: Array<{
  code: SupportedLanguage;
  label: string;
  regionHint: string;
}> = [
  { code: 'fr', label: 'Français', regionHint: 'Principal AEHS' },
  { code: 'en', label: 'English', regionHint: 'International & Finance' },
  { code: 'ln', label: 'Lingala', regionHint: 'Kinshasa / Congo' },
  { code: 'sw', label: 'Kiswahili', regionHint: 'Est RDC & Afrique Est' },
];
