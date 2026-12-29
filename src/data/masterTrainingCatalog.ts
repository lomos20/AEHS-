// Catalogue Maître Fusionné du Centre de Formation Pratique AEHS (A → Z)
// Regroupe et fusionne intelligemment l'ensemble des disciplines demandées
// sans créer une liste infinie, avec progression temporelle, prérequis de classe,
// pont bidirectionnel Formation ↔ Classe et questions intégrables aux quiz de classe.

export type SimulatorToolId =
  | 'desktop'
  | 'word'
  | 'excel'
  | 'powerpoint'
  | 'sage_erp'
  | 'terminal_code'
  | 'ai_lab'
  | 'creative_marketing'
  | 'markets_crypto'
  | 'interview_leadership';

export interface FormationQuizQuestion {
  id: string;
  pillarId: string;
  pillarTitle: string;
  tierId: string;
  tierLabel: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FormationStepTier {
  id: string;
  order: number;
  levelCode: 'A–D' | 'E–J' | 'K–P' | 'Q–V' | 'W–Z';
  levelLabel: string;
  title: string;
  durationLabel: string;
  minStageOrder: number; // Classe AEHS requise pour ouvrir ce palier spécifique
  minStudySeconds: number; // Temps minimal d'étude/pratique active avant validation
  unlockCooldownMinutes: number; // Délai progressif après validation du niveau précédent (0 pour le 1er)
  simulatorTool: SimulatorToolId;
  summary: string;
  deepDiveSections: Array<{
    heading: string;
    content: string;
    keyTip: string;
  }>;
  practiceMission: {
    title: string;
    instructions: string[];
    deliverable: string;
  };
  quiz: FormationQuizQuestion;
}

export interface FormationPillar {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  domainFamily: string;
  description: string;
  whyMerged: string;
  requiredStageOrder: number; // Classe AEHS minimale pour entrer dans le pôle
  helpsUnlockStageOrder: number; // Palier de classe renforcé / recommandé grâce à ce pôle
  primarySimulator: SimulatorToolId;
  mergedTopics: string[]; // Liste exhaustive des sujets fusionnés (recherche instantanée)
  bonusProposals: string[]; // Propositions complémentaires à haute valeur ajoutée
  targetRoles: string[]; // Métiers / fonctions visés (DG, DAF, Chef de travaux, etc.)
  standardsCovered: string[]; // Normes / Institutions RDC & Internationales
  tiers: FormationStepTier[];
}

export const SIMULATOR_LABELS: Record<SimulatorToolId, { label: string; shortLabel: string; description: string }> = {
  desktop: {
    label: 'Poste de Travail Virtuel AEHS (OS)',
    shortLabel: 'Bureau OS',
    description: 'Explorateur de fichiers (.docx, .xlsx, .pptx, .pdf, .csv, .txt, .sql, .py), détecteur d’appareil et navigateur interne.',
  },
  word: {
    label: 'Word Studio A→Z',
    shortLabel: 'Word A→Z',
    description: 'Traitement de texte riche, ruban complet, modèles CV / Lettre / PV / Note de service / Contrats OHADA et export .doc.',
  },
  excel: {
    label: 'Excel & Power BI Studio A→Z',
    shortLabel: 'Excel / BI',
    description: 'Tableur multi-feuilles avec formules FR/EN (=SOMME, =SI, =NB.SI, =SOMME.SI, =RECHERCHEV, =RECHERCHEX), graphiques KPI et export CSV.',
  },
  powerpoint: {
    label: 'PowerPoint Studio Animé A→Z',
    shortLabel: 'PowerPoint',
    description: 'Créateur de diapositives animées, thèmes, transitions, notes présentateur et mode diaporama plein écran.',
  },
  sage_erp: {
    label: 'Sage, ERP, Fiscalité & Audit Lab',
    shortLabel: 'Sage / ERP',
    description: 'Saisie journal SYSCOHADA équilibré, balance, bilan, fiscalité RDC (TVA/IBP/IPR/CNSS/DGRAD) et marchés publics.',
  },
  terminal_code: {
    label: 'Terminal, Termux, Code & Technique',
    shortLabel: 'Terminal / Code',
    description: 'Shell Linux/Termux interactif, aperçu HTML/CSS en direct, SQL en mémoire, logique Python, cybersécurité SMSI & atelier technique.',
  },
  ai_lab: {
    label: 'Labo IA, Agents & Mise à Jour AEHS',
    shortLabel: 'Labo IA',
    description: 'Prompt engineering multi-modèles (ChatGPT, Gemini, Claude, DeepSeek, Copilot, OpenRouter, AI Studio), agents IA & sync AEHS.',
  },
  creative_marketing: {
    label: 'Studio Créatif, Réseaux & Marketing',
    shortLabel: 'Design / Mkt',
    description: 'Générateur visuel Canva/Express (affiches & cartes de visite), SEO/Ads, tunnel de vente, e-commerce & import Alibaba.',
  },
  markets_crypto: {
    label: 'Salle de Marchés, Trading & Crypto',
    shortLabel: 'Marchés / Crypto',
    description: 'Simulateur de trading/Forex papier, gestion du risque, sécurité Trust Wallet/Binance, banque & KYC/LBC.',
  },
  interview_leadership: {
    label: 'Simulateur Entretien, Éloquence & Direction',
    shortLabel: 'Entretien / Lead',
    description: 'Questions d’entretien clés, méthode STAR, discours sans notes, négociation, gestion de crise VUCA & gouvernance.',
  },
};

function makeQuiz(
  pillarId: string,
  pillarTitle: string,
  tierId: string,
  tierLabel: string,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string
): FormationQuizQuestion {
  return {
    id: `fq_${tierId}`,
    pillarId,
    pillarTitle,
    tierId,
    tierLabel,
    question,
    options,
    correctIndex,
    explanation,
  };
}

export const MASTER_TRAINING_PILLARS: FormationPillar[] = [
  // =========================================================================
  // PÔLE 1 : BUREAUTIQUE TOTALE A→Z & POSTE DE TRAVAIL NUMÉRIQUE
  // =========================================================================
  {
    id: 'pole_bureautique_az',
    code: 'F01',
    title: 'Bureautique Totale A→Z (Word, Excel, PowerPoint, Workspace & OS)',
    shortTitle: 'Bureautique A→Z',
    domainFamily: 'Informatique & Productivité',
    description:
      'Maîtrise intégrale et sans angle mort de l’ordinateur et des outils bureautiques professionnels : de la prise en main de Windows/Chrome/fichiers jusqu’à l’ultra-expertise Word, Excel (Power Query, macros/VBA), PowerPoint animé, Power BI, Access, Outlook, Teams et Google Workspace.',
    whyMerged:
      'Word, LibreOffice, Google Docs/Sheets/Slides, PDF/DOCX/CSV/TXT, Excel, Power BI, PowerPoint, Outlook, Teams, Drive et la saisie clavier partagent le même socle : produire, structurer, automatiser et présenter un dossier professionnel fiable sur un poste de travail.',
    requiredStageOrder: 1,
    helpsUnlockStageOrder: 4,
    primarySimulator: 'word',
    mergedTopics: [
      'Microsoft Word de A à Z',
      'Microsoft Excel de A à Z',
      'Microsoft PowerPoint',
      'Conception de diapositives PowerPoint animées',
      'Microsoft Outlook',
      'Microsoft Teams',
      'Microsoft Access',
      'LibreOffice',
      'Google',
      'Google Workspace',
      'Google Docs',
      'Google Sheets',
      'Google Slides',
      'Google Drive et gestion des fichiers',
      'Drive',
      'Gestion des PDF',
      'PDF',
      'Docx',
      'CSV',
      'Txt',
      'Chrome',
      'Wikipédia',
      'Saisie rapide au clavier',
      'Recherche avancée sur Internet',
      'Système d’exploitation Windows',
      'Systèmes opérationnels',
      'Device Detector',
      'Formules et fonctions SI SOMME.SI NB.SI RECHERCHEX RECHERCHEV',
      'Tableaux croisés dynamiques',
      'Graphiques',
      'Validation des données',
      'Mise en forme conditionnelle',
      'Tableaux de bord Excel',
      'Automatisation avec Power Query',
      'Introduction aux macros et VBA',
      'Power BI',
      'Vente de solutions bureautiques',
      'Utilisation des outils numériques de gestion',
      'Capable de produire seul un rapport tableau de bord budget présentation et dossier administratif',
    ],
    bonusProposals: [
      'Gouvernance documentaire & nommage ISO des fichiers d’entreprise',
      'Raccourcis clavier productivité ×3 (Windows / Word / Excel / PowerPoint)',
      'Accessibilité numérique des documents (balises, contrastes, lecture vocale)',
    ],
    targetRoles: ['Assistant de direction', 'Analyste de données', 'Responsable administratif', 'Secrétaire général', 'Étudiant / Chercheur'],
    standardsCovered: ['WCAG 2.1 AA', 'Formats OpenXML (.docx/.xlsx/.pptx)', 'ISO 15489 (Archivage)'],
    tiers: [
      {
        id: 'f01_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Poste de travail Windows, fichiers (PDF/DOCX/CSV/TXT) & bases Word/Clavier',
        durationLabel: '6 h',
        minStageOrder: 1,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'desktop',
        summary: 'Comprendre son ordinateur (Windows, navigateur Chrome, détecteur d’appareil), classer ses dossiers et saisir un premier document propre.',
        deepDiveSections: [
          {
            heading: 'Architecture des fichiers et formats courants',
            content: 'Un poste de travail fiable repose sur une arborescence claire (01_Administration, 02_Finance, 03_Projets) et un nommage strict : AAAA-MM-JJ_Type_Objet_v1. Chaque extension a un rôle précis : .docx/.doc pour la rédaction éditable, .pdf pour la diffusion figée non modifiable, .csv pour les échanges de tableaux bruts, .txt pour le texte universel léger.',
            keyTip: 'Ne nommez jamais un fichier « final_definitif_vrai.docx » : utilisez toujours la date ISO et le numéro de version.',
          },
          {
            heading: 'Saisie rapide, recherche avancée & vérification Wikipédia',
            content: 'Utilisez les opérateurs de recherche Google (guillemets exacts "", site:, filetype:pdf, signe -) pour trouver une source fiable en secondes. Sur Wikipédia, remontez toujours aux références en bas de page avant de citer un fait.',
            keyTip: 'Essayez filetype:pdf OHADA acte uniforme pour cibler directement des textes officiels.',
          },
        ],
        practiceMission: {
          title: 'Inspecter votre machine et créer un document propre',
          instructions: [
            'Ouvrez le Bureau OS et vérifiez la fiche Device Detector de votre appareil.',
            'Parcourez les dossiers virtuels et identifiez les fichiers .docx, .xlsx, .csv et .pdf.',
            'Ouvrez Word Studio, rédigez une fiche de présentation structurée et exportez-la en .doc.',
          ],
          deliverable: 'Note de synthèse structurée exportée depuis Word Studio',
        },
        quiz: makeQuiz(
          'pole_bureautique_az',
          'Bureautique Totale A→Z',
          'f01_t1',
          'Niveau A–D',
          'Quel format de fichier est le plus adapté pour échanger un tableau de données brut entre deux logiciels différents (Excel, Sage, SQL) ?',
          ['.bmp', '.csv', '.mp3', '.pptx'],
          1,
          'Le format CSV (Comma-Separated Values) est un format texte structuré universel reconnu par presque tous les tableurs, ERP et bases de données.'
        ),
      },
      {
        id: 'f01_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Word Professionnel : styles, sommaire auto, publipostage, PV & rapports',
        durationLabel: '10 h',
        minStageOrder: 4,
        minStudySeconds: 90,
        unlockCooldownMinutes: 15,
        simulatorTool: 'word',
        summary: 'Passer du texte simple à la maîtrise complète de Word : hiérarchie des titres (H1/H2/H3), sauts de section, en-têtes/pieds de page, tableaux et modèles administratifs.',
        deepDiveSections: [
          {
            heading: 'Styles natifs, table des matières et sauts de section',
            content: 'Mettre en forme avec des styles (Titre 1, Titre 2, Normal) au lieu du gras manuel permet de générer automatiquement un sommaire cliquable, d’appliquer une numérotation cohérente et de modifier toute la charte d’un rapport de 80 pages en 1 clic.',
            keyTip: 'Séparez la page de garde (sans numéro) du corps du texte (numéroté dès 1) grâce à un saut de section « Page suivante ».',
          },
          {
            heading: 'Révision, suivi des modifications et correspondance',
            content: 'En équipe juridique ou administrative, activez le Suivi des modifications et les Commentaires. Préparez vos notes de service, PV de réunion et lettres de motivation sur des gabarits réutilisables avec publipostage depuis Excel/CSV.',
            keyTip: 'Avant d’envoyer un document Word à l’extérieur, exportez-le en PDF et vérifiez les métadonnées cachées.',
          },
        ],
        practiceMission: {
          title: 'Rédiger un PV de réunion et une note de service complète',
          instructions: [
            'Dans Word Studio, chargez le modèle « Procès-Verbal (PV) de Réunion ».',
            'Structurez l’ordre du jour, les présents/absents, les décisions chiffrées et le tableau des échéances.',
            'Appliquez les titres, alignements et enregistrez votre brouillon.',
          ],
          deliverable: 'Procès-verbal administratif complet prêt à diffusion',
        },
        quiz: makeQuiz(
          'pole_bureautique_az',
          'Bureautique Totale A→Z',
          'f01_t2',
          'Niveau E–J',
          'Dans Microsoft Word, que faut-il obligatoirement utiliser pour générer une table des matières automatique fiable ?',
          ['Des majuscules soulignées manuellement', 'Les styles hiérarchiques (Titre 1, Titre 2, Titre 3)', 'Des espaces multiples avant chaque ligne', 'Des zones de texte flottantes'],
          1,
          'Word construit automatiquement le sommaire et le volet de navigation à partir des styles de titre hiérarchiques.'
        ),
      },
      {
        id: 'f01_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Excel Maître : SI, SOMME.SI, NB.SI, RECHERCHEV / RECHERCHEX & mise en forme',
        durationLabel: '14 h',
        minStageOrder: 6,
        minStudySeconds: 120,
        unlockCooldownMinutes: 30,
        simulatorTool: 'excel',
        summary: 'Automatiser vos calculs financiers, commerciaux et RH avec les formules indispensables, les références absolues ($) et les contrôles de cohérence.',
        deepDiveSections: [
          {
            heading: 'Formules logiques, conditionnelles et de recherche',
            content: 'Maîtrisez la différence entre référence relative (A1), mixte ($A1) et absolue ($A$1). Combinez SI() pour les règles de décision (ex. prime ou alerte stock), SOMME.SI() / NB.SI() pour consolider par catégorie, et RECHERCHEV() / RECHERCHEX() pour relier deux tableaux (codes articles → prix unitaires).',
            keyTip: 'Privilégiez RECHERCHEX(valeur; plage_recherche; plage_retour; "Introuvable") car elle fonctionne à gauche comme à droite et gère les erreurs proprement.',
          },
          {
            heading: 'Validation des données & mise en forme conditionnelle',
            content: 'Protégez vos fichiers contre les erreurs humaines grâce aux listes déroulantes (Validation des données) et aux alertes visuelles automatiques (mise en forme conditionnelle doublée d’un libellé texte pour l’accessibilité).',
            keyTip: 'Ne tapez jamais un taux de TVA (16 %) en dur dans 50 formules : isolez-le dans une cellule d’hypothèse verrouillée par $B$1.',
          },
        ],
        practiceMission: {
          title: 'Construire un tableau de ventes automatisé dans Excel Studio',
          instructions: [
            'Ouvrez Excel Studio sur la feuille « Ventes ».',
            'Testez =SOMME(C2:C5), =MOYENNE(C2:C5), =SI(D2>1000;"Elevé";"Standard") et =NB.SI(D2:D5;">500").',
            'Observez la mise à jour instantanée des graphiques KPI et exportez le CSV.',
          ],
          deliverable: 'Feuille de calcul automatisée sans valeur calculée en dur',
        },
        quiz: makeQuiz(
          'pole_bureautique_az',
          'Bureautique Totale A→Z',
          'f01_t3',
          'Niveau K–P',
          'Quel est l’avantage principal de la fonction RECHERCHEX (XLOOKUP) par rapport à RECHERCHEV (VLOOKUP) ?',
          ['Elle ne fonctionne que sur 10 lignes', 'Elle peut rechercher vers la gauche ou la droite et gérer la valeur introuvable sans SIERREUR', 'Elle supprime les doublons automatiquement', 'Elle est incompatible avec les nombres'],
          1,
          'RECHERCHEX remplace les limites de RECHERCHEV : pas de numéro de colonne fragile, recherche bidirectionnelle et gestion native du cas non trouvé.'
        ),
      },
      {
        id: 'f01_t4',
        order: 4,
        levelCode: 'Q–V',
        levelLabel: 'Maître',
        title: 'PowerPoint Animé, Outlook, Teams & Collaboration Google Workspace',
        durationLabel: '12 h',
        minStageOrder: 8,
        minStudySeconds: 120,
        unlockCooldownMinutes: 45,
        simulatorTool: 'powerpoint',
        summary: 'Concevoir des présentations exécutives animées captivantes, piloter ses e-mails/agendas dans Outlook/Teams et collaborer efficacement sur Google Drive/Workspace.',
        deepDiveSections: [
          {
            heading: 'Design de diapositives animées & règle 1 idée / slide',
            content: 'Une présentation de direction n’est pas un document Word projeté. Limitez chaque diapositive à un titre d’action (conclusion chiffrée), 3 points clés maximum, un visuel ou graphique épuré et des animations discrètes (Apparaître, Fondu, Morphose) qui guident l’œil sans distraire.',
            keyTip: 'Placez tous les détails techniques dans les Notes présentateur, jamais en paragraphe sur la diapositive.',
          },
          {
            heading: 'Hygiène Outlook / Teams / Google Workspace',
            content: 'Appliquez la règle des 4D (Faire, Déléguer, Différer, Détruire) à votre boîte Outlook, utilisez des objets d’e-mail normalisés ([URGENT]/[INFO] Objet + Échéance) et structurez vos partages Google Drive avec des droits minimaux (Lecteur, Commentateur, Éditeur).',
            keyTip: 'Vérifiez toujours les destinataires en Cci lors d’envois externes groupés pour préserver la confidentialité.',
          },
        ],
        practiceMission: {
          title: 'Créer un deck exécutif animé de 4 diapositives',
          instructions: [
            'Ouvrez PowerPoint Studio.',
            'Créez 4 slides (Contexte, Diagnostic chiffré, Plan 90 jours, Budget/ROI) avec notes orateur.',
            'Choisissez un thème sobré, activez la transition « Glisser » et lancez la prévisualisation animée.',
          ],
          deliverable: 'Présentation exécutive animée avec notes présentateur',
        },
        quiz: makeQuiz(
          'pole_bureautique_az',
          'Bureautique Totale A→Z',
          'f01_t4',
          'Niveau Q–V',
          'Quelle est la meilleure pratique pour une diapositive PowerPoint destinée à un comité de direction ?',
          ['Copier-coller 300 mots en police 10pt', 'Utiliser un titre d’action clair, un chiffre/visuel clé et garder les détails en notes orateur', 'Mettre 6 animations différentes sur chaque mot', 'Changer de couleur de police à chaque ligne'],
          1,
          'Le comité doit saisir la décision en 5 secondes ; les détails figurent dans les notes présentateur ou en annexe.'
        ),
      },
      {
        id: 'f01_t5',
        order: 5,
        levelCode: 'W–Z',
        levelLabel: 'Ultra-Expert',
        title: 'Power Query, Macros/VBA, Power BI, Access & Tableaux de Bord Exécutifs',
        durationLabel: '16 h',
        minStageOrder: 10,
        minStudySeconds: 150,
        unlockCooldownMinutes: 60,
        simulatorTool: 'excel',
        summary: 'Industrialiser vos rapports : nettoyer des millions de lignes avec Power Query, créer des modèles relationnels Access/Power BI, automatiser par macros/VBA et sécuriser un classeur de direction.',
        deepDiveSections: [
          {
            heading: 'Pipeline ETL : Power Query → Modèle de données → Power BI',
            content: 'Ne nettoyez plus jamais vos exports ERP à la main chaque mois. Power Query enregistre vos étapes (supprimer colonnes, typer dates, dépivoter, fusionner fichiers) et les rejoue en 1 clic sur de nouvelles données. Power BI transforme ensuite ce modèle en tableau de bord interactif (KPI, slicers, tendances).',
            keyTip: 'Organisez toujours vos modèles en schéma en étoile : une table de faits (Ventes) reliée à des tables de dimensions (Clients, Produits, Temps).',
          },
          {
            heading: 'Introduction macros/VBA & audit de classeurs critiques',
            content: 'Utilisez l’enregistreur de macros puis nettoyez le code VBA (Option Explicit, gestion d’erreurs On Error GoTo, zéro Select inutile). Documentez chaque feuille : Onglet « Accueil/Doc », « Hypothèses », « Données brutes », « Calculs », « Sorties / Dashboard ».',
            keyTip: 'Désactivez la confiance aveugle dans les macros d’e-mails inconnus : c’est un vecteur majeur de ransomware.',
          },
        ],
        practiceMission: {
          title: 'Concevoir un tableau de bord KPI exécutif complet',
          instructions: [
            'Dans Excel Studio, basculez sur la feuille « KPI » et auditez les indicateurs dynamiques.',
            'Ajoutez une nouvelle ligne de prévision avec une formule =SI() de seuil d’alerte.',
            'Exportez votre tableau propre au format CSV pour intégration BI.',
          ],
          deliverable: 'Tableau de bord décisionnel multi-feuilles documenté',
        },
        quiz: makeQuiz(
          'pole_bureautique_az',
          'Bureautique Totale A→Z',
          'f01_t5',
          'Niveau W–Z',
          'Quel outil Excel / Power BI permet d’automatiser durablement l’importation et le nettoyage mensuel de fichiers CSV bruts sans écrire de VBA ?',
          ['WordArt', 'Power Query', 'Le correcteur orthographique', 'Le zoom de page'],
          1,
          'Power Query enregistre un pipeline de transformation répétable et auditable en un seul clic d’actualisation.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 2 : COMPTABILITÉ, SAGE, ERP, AUDIT & CONTRÔLE DE GESTION (SYSCOHADA)
  // =========================================================================
  {
    id: 'pole_sage_compta_audit',
    code: 'F02',
    title: 'Comptabilité Générale A→Z, Sage, ERP (Odoo/SAP/QuickBooks) & Audit',
    shortTitle: 'Sage & Compta A→Z',
    domainFamily: 'Comptabilité, ERP & Contrôle',
    description:
      'De la première écriture débit/crédit jusqu’à la clôture annuelle, la consolidation, le contrôle budgétaire, l’audit interne/externe COSO et le pilotage Sage Comptabilité, Sage Paie, Odoo, SAP, Oracle ERP et QuickBooks selon SYSCOHADA révisé et IFRS.',
    whyMerged:
      'La comptabilité générale, analytique, des sociétés, publique, budgétaire, Sage, les ERP (SAP/Odoo/Oracle/QuickBooks), l’analyse financière et l’audit partagent la même chaîne de valeur de la pièce justificative jusqu’aux états financiers certifiés.',
    requiredStageOrder: 6,
    helpsUnlockStageOrder: 10,
    primarySimulator: 'sage_erp',
    mergedTopics: [
      'Logiciel Sage de A à Z',
      'Comptabilité Sage',
      'Sage Comptabilité',
      'Sage Paie',
      'Odoo ERP',
      'SAP',
      'Oracle ERP',
      'QuickBooks',
      'Projet pratique de consultant en technologie SAP',
      'Utilisation des logiciels de comptabilité',
      'Utilisation des logiciels ERP et CRM',
      'Comptabilité informatisée',
      'Comptabilité générale de A à Z',
      'Introduction à la comptabilité / que faire pour être comptable',
      'Comptabilité : Comprendre un bilan et un compte de résultat',
      'Introduction à la comptabilité d’entreprise',
      'Plan comptable OHADA',
      'SYSCOHADA',
      'Enregistrement des opérations comptables',
      'Journal comptable',
      'Grand livre',
      'Balance générale',
      'Bilan comptable',
      'Compte de résultat',
      'Tableau des flux de trésorerie',
      'Analyse financière',
      'Gestion de trésorerie',
      'Gestion des créances et dettes',
      'Gestion des immobilisations',
      'Amortissements',
      'Provisions',
      'Élaboration des budgets',
      'Contrôle budgétaire',
      'Calcul des coûts de revient',
      'Analyse du seuil de rentabilité',
      'Rentabilité financière',
      'Ratios financiers',
      'Gestion des investissements',
      'Prévisions financières',
      'Plan de financement',
      'Audit financier',
      'Audit interne',
      'Audit externe',
      'Contrôle interne',
      'Contrôle de gestion',
      'Cartographie des risques',
      'Prévention de la fraude',
      'Comptabilité analytique',
      'Comptabilité des sociétés',
      'Comptabilité des matières',
      'Comptabilité publique',
      'Comptabilité budgétaire',
      'Comptabilité des stocks',
      'Comptabilité clients et fournisseurs',
      'Comptabilité de trésorerie',
      'Rapprochement bancaire',
      'IFRS',
      'COSO',
      'Financial Reporting',
      'Reddition des comptes',
      'Suivi des recommandations d’audit',
      'Cabinets d’audit',
      'Cabinets comptables',
    ],
    bonusProposals: [
      'Clôture mensuelle rapide (Fast Close J+5) pour PME congolaises',
      'Passerelle SYSCOHADA révisé ↔ IFRS pour filiales minières et bancaires',
      'Détection de fraude par loi de Benford et contrôle des doublons ERP',
    ],
    targetRoles: ['Comptable', 'Chef comptable', 'Auditeur interne/externe', 'Contrôleur de gestion', 'DAF / Consultant SAP'],
    standardsCovered: ['SYSCOHADA Révisé (AUDCIF)', 'IFRS', 'COSO', 'ISO 31000', 'CPCC (RDC)'],
    tiers: [
      {
        id: 'f02_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Fondamentaux débit/crédit, pièces justificatives & Plan SYSCOHADA',
        durationLabel: '8 h',
        minStageOrder: 6,
        minStudySeconds: 60,
        unlockCooldownMinutes: 0,
        simulatorTool: 'sage_erp',
        summary: 'Comprendre la partie double, classer les classes 1 à 8 du SYSCOHADA et enregistrer vos premières opérations d’achats, ventes et caisse.',
        deepDiveSections: [
          {
            heading: 'La règle d’or de la partie double',
            content: 'Toute écriture comptable équilibre strictement Total Débit = Total Crédit. Les Classes 1–5 forment le Bilan (patrimoine : capitaux, immobilisations, stocks, tiers, trésorerie). Les Classes 6–7 forment le Compte de Résultat (charges et produits). La Classe 8 retrace les opérations hors activités ordinaires.',
            keyTip: 'Une vente de marchandises à crédit débite 411 Clients et crédite 701 Ventes + 443 TVA facturée.',
          },
          {
            heading: 'Zéro écriture sans pièce justificative datée',
            content: 'Facture normalisée, bon de livraison, reçu de caisse signé ou relevé bancaire : chaque ligne du journal doit être rattachée à une preuve opposable en cas d’audit ou de contrôle fiscal.',
            keyTip: 'Archivez en double : classeur physique numéroté + scan PDF renommé par numéro de pièce.',
          },
        ],
        practiceMission: {
          title: 'Passer 3 écritures équilibrées dans le Journal Sage Lab',
          instructions: [
            'Ouvrez Sage / ERP Lab.',
            'Saisissez une vente avec TVA 16 % (411 / 701 / 443), un achat (601 / 445 / 401) et un règlement bancaire (521 / 411).',
            'Vérifiez que l’écart Débit − Crédit affiche exactement 0.',
          ],
          deliverable: 'Journal SYSCOHADA équilibré avec TVA',
        },
        quiz: makeQuiz(
          'pole_sage_compta_audit',
          'Sage & Compta A→Z',
          'f02_t1',
          'Niveau A–D',
          'Dans le SYSCOHADA révisé, quelle classe regroupe les comptes de trésorerie (banques 521, monnaie électronique 55, caisse 571) ?',
          ['Classe 2', 'Classe 3', 'Classe 5', 'Classe 7'],
          2,
          'La Classe 5 regroupe tous les comptes de trésorerie et assimilés (banques, établissements financiers, mobile money, caisses).'
        ),
      },
      {
        id: 'f02_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Sage Comptabilité & Paie : paramétrage journaux, rapprochement & tiers',
        durationLabel: '12 h',
        minStageOrder: 8,
        minStudySeconds: 90,
        unlockCooldownMinutes: 20,
        simulatorTool: 'sage_erp',
        summary: 'Paramétrer un dossier Sage (plan comptable, journaux ACH/VEN/BQ/OD, codes TVA), lettrer les comptes 401/411 et réussir son rapprochement bancaire.',
        deepDiveSections: [
          {
            heading: 'Cycle complet de saisie dans Sage / QuickBooks / Odoo',
            content: 'Paramétrez d’abord la devise, l’exercice (1er janv. – 31 déc.), les journaux auxiliaires et les taux de taxes avant la première saisie. Le lettrage des comptes clients (411) et fournisseurs (401) révèle immédiatement les factures impayées et doublons.',
            keyTip: 'Verrouillez la période mensuelle après validation de la déclaration TVA pour empêcher toute modification rétroactive.',
          },
          {
            heading: 'Rapprochement bancaire & prévention d’erreurs',
            content: 'Le solde du compte 521 en comptabilité diffère souvent du relevé bancaire (chèques non encaissés, agios, virements reçus non comptabilisés). L’état de rapprochement explique chaque franc d’écart.',
            keyTip: 'Tout virement en suspens depuis plus de 30 jours doit faire l’objet d’une enquête écrite.',
          },
        ],
        practiceMission: {
          title: 'Contrôler la Balance et le Bilan simplifié dans Sage Lab',
          instructions: [
            'Consultez l’onglet « Balance & Bilan » dans Sage / ERP Lab.',
            'Ajoutez une écriture d’achat d’immobilisation (244 / 404) et observez l’impact sur l’Actif et le Passif.',
          ],
          deliverable: 'Balance générale contrôlée et expliquée',
        },
        quiz: makeQuiz(
          'pole_sage_compta_audit',
          'Sage & Compta A→Z',
          'f02_t2',
          'Niveau E–J',
          'À quoi sert le lettrage d’un compte client (411) dans Sage ?',
          ['À imprimer le logo en couleur', 'À rapprocher chaque facture de son règlement pour isoler les impayés', 'À supprimer la TVA', 'À calculer les congés'],
          1,
          'Le lettrage associe factures et paiements correspondants afin d’identifier clairement le solde réellement dû par chaque client.'
        ),
      },
      {
        id: 'f02_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Clôture annuelle, immobilisations, provisions, ratios & IFRS',
        durationLabel: '14 h',
        minStageOrder: 10,
        minStudySeconds: 120,
        unlockCooldownMinutes: 30,
        simulatorTool: 'sage_erp',
        summary: 'Exécuter les travaux d’inventaire (amortissements 681/28, provisions, cut-off, stocks), bâtir le TFT et analyser la santé financière (BFR, FR, CAF, ROE).',
        deepDiveSections: [
          {
            heading: 'Écritures d’inventaire et principe d’indépendance des exercices',
            content: 'À la clôture, enregistrez la dépréciation des immobilisations (681 Débit / 28 Crédit), les provisions pour créances douteuses et risques, la variation de stocks et les régularisations (charges constatées d’avance 476, factures non parvenues 408).',
            keyTip: 'Le résultat net comptable n’est pas le cash disponible : analysez toujours le Tableau des Flux de Trésorerie (TFT).',
          },
          {
            heading: 'Lecture critique & passerelle IFRS',
            content: 'Comparez les grands retraitements entre SYSCOHADA et IFRS (contrats de location IFRS 16, dépréciation d’actifs IAS 36, juste valeur) pour dialoguer avec les auditeurs internationaux.',
            keyTip: 'Vérifiez le ratio Dettes Financières Nettes / EBE avant tout projet d’emprunt.',
          },
        ],
        practiceMission: {
          title: 'Simuler une clôture et calculer la TVA / IBP estimée',
          instructions: [
            'Dans Sage / ERP Lab, ouvrez le calculateur fiscal RDC.',
            'Testez un chiffre d’affaires et des charges déductibles pour calculer la TVA collectée/déductible et l’IBP (30 %).',
          ],
          deliverable: 'Note de clôture annuelle + calcul des provisions et impôts',
        },
        quiz: makeQuiz(
          'pole_sage_compta_audit',
          'Sage & Compta A→Z',
          'f02_t3',
          'Niveau K–P',
          'Quel compte SYSCOHADA est débité lors de la constatation d’une dotation aux amortissements d’exploitation ?',
          ['Compte 681', 'Compte 701', 'Compte 521', 'Compte 101'],
          0,
          'On débite la charge calculée 681 (Dotations aux amortissements d’exploitation) par le crédit du compte soustractif d’actif 28 (Amortissements).'
        ),
      },
      {
        id: 'f02_t4',
        order: 4,
        levelCode: 'Q–V',
        levelLabel: 'Maître',
        title: 'Audit interne/externe (COSO), ERP (SAP/Odoo/Oracle) & contrôle de gestion',
        durationLabel: '16 h',
        minStageOrder: 11,
        minStudySeconds: 120,
        unlockCooldownMinutes: 45,
        simulatorTool: 'sage_erp',
        summary: 'Mener une mission d’audit selon COSO, cartographier les risques, déployer les processus intégrés ERP (SAP/Odoo : P2P, O2C, R2R) et suivre les écarts budgétaires.',
        deepDiveSections: [
          {
            heading: 'Les 3 flux maîtres d’un ERP (SAP / Odoo / Oracle)',
            content: 'Un consultant ERP parle en flux intégrés : P2P (Procure-to-Pay : achats → réception → facture → paiement), O2C (Order-to-Cash : devis → commande → livraison → encaissement) et R2R (Record-to-Report : clôture et reporting consolidé).',
            keyTip: 'Exigez toujours le rapprochement 3 voies (Bon de commande = Bon de livraison = Facture) avant tout paiement fournisseur.',
          },
          {
            heading: 'Séparation des tâches & rédaction de constats d’audit',
            content: 'Un bon constat d’audit comporte 5 éléments : Critère (règle), Constat (faits mesurés), Cause racine, Risque/Impact et Recommandation actionnable avec responsable et date limite.',
            keyTip: 'Ne permettez jamais à une même personne de créer un fournisseur, valider le bon de commande et émettre le virement.',
          },
        ],
        practiceMission: {
          title: 'Compléter la grille d’audit interne & contrôle des risques',
          instructions: [
            'Dans Sage / ERP Lab, exécutez le contrôle des écritures et la check-list de séparation des fonctions.',
            'Documentez un plan de remédiation en 3 points pour une PME.',
          ],
          deliverable: 'Matrice de risques et recommandations d’audit',
        },
        quiz: makeQuiz(
          'pole_sage_compta_audit',
          'Sage & Compta A→Z',
          'f02_t4',
          'Niveau Q–V',
          'Que signifie le rapprochement « 3 voies » dans le cycle achats (P2P) d’un ERP ?',
          ['Trois signatures du même stagiaire', 'La concordance entre Bon de commande, Bon de livraison et Facture fournisseur', 'Trois paiements partiels', 'Trois devis verbaux'],
          1,
          'Le contrôle 3 voies vérifie qu’on paie uniquement ce qui a été commandé ET effectivement réceptionné.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 3 : INTELLIGENCE ARTIFICIELLE, PROMPT ENGINEERING & AGENTS IA
  // =========================================================================
  {
    id: 'pole_ia_agents_aehs',
    code: 'F03',
    title: 'Intelligence Artificielle, Multi-Modèles, Agents IA & Mise à Jour AEHS',
    shortTitle: 'IA & Agents A→Z',
    domainFamily: 'Intelligence Artificielle & SaaS',
    description:
      'Maîtriser professionnellement ChatGPT, Gemini, DeepSeek, Claude AI, Copilot AI, OpenRouter et AI Studio, rédiger des prompts d’expert, vérifier les hallucinations, concevoir des agents IA métier, piloter la conformité/gouvernance IA et automatiser l’évolution continue de l’application AEHS.',
    whyMerged:
      'Tous les grands assistants LLM (ChatGPT, Gemini, DeepSeek, Claude, Copilot), les passerelles (OpenRouter, AI Studio), les agents IA, le leadership technologique à l’ère de l’IA et la mise à jour continue AEHS relèvent d’une même discipline opérationnelle.',
    requiredStageOrder: 4,
    helpsUnlockStageOrder: 11,
    primarySimulator: 'ai_lab',
    mergedTopics: [
      'Intelligence Artificielle',
      'Intelligence artificielle appliquée au travail',
      'Intelligence artificielle générative',
      'Intelligence artificielle et sciences de données',
      'ChatGPT',
      'Utilisation professionnelle de ChatGPT',
      'Gemini',
      'DeepSeek',
      'OpenRouter',
      'AI Studio',
      'Copilot AI',
      'Claude AI',
      'Agent IA',
      'SAAS',
      'Rédaction de prompts professionnels',
      'Vérification des informations produites par l’IA',
      'Automatisation des tâches',
      'Transformation numérique',
      'Transformation digitale',
      'Digital Transformation',
      'Leadership technologique à l’ère de l’IA',
      'Risque éthique et gouvernance dans le domaine de l’innovation technologique',
      'Transformation et Conseil en IA d’entreprise chez IBM',
      'Mastering AI for Business : Compliance Risk and Leadership Success',
      'Mastering AI in Marketing & PR',
      'Maximizing E-commerce Success with Advanced Generative AI',
      'Apprendre cette application de AEHS (mise à jour par IA pour formations et classes)',
      'Innovation',
    ],
    bonusProposals: [
      'Architecture RAG (ancrage documentaire) pour éviter les réponses inventées',
      'FinOps IA : choix du modèle optimal coût/latence/qualité via OpenRouter',
      'Confidentialité des données d’entreprise avant tout prompt (anonymisation)',
    ],
    targetRoles: ['Consultant IA', 'Chef de projet digital', 'Directeur innovation', 'Product Manager SaaS', 'Formateur AEHS'],
    standardsCovered: ['EU AI Act (principes)', 'ISO/IEC 42001 (Management IA)', 'NIST AI RMF', 'Confidentialité des données'],
    tiers: [
      {
        id: 'f03_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Comparer les modèles (ChatGPT, Gemini, Claude, DeepSeek, Copilot) & prompts',
        durationLabel: '6 h',
        minStageOrder: 4,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'ai_lab',
        summary: 'Savoir quel outil choisir selon la tâche, structurer un prompt professionnel (Rôle + Contexte + Tâche + Contraintes + Format) et éviter les pièges.',
        deepDiveSections: [
          {
            heading: 'Écosystème multi-modèles & OpenRouter / AI Studio',
            content: 'Ne dépendez jamais d’un seul modèle : Gemini excelle en contexte très long et multimodal ; Claude en rédaction nuancée et code propre ; ChatGPT en polyvalence et raisonnement produit ; DeepSeek en analyse logique/coût ; Copilot intégré à Microsoft 365 ; OpenRouter permet de router dynamiquement vers des dizaines de modèles via une seule API ; AI Studio sert au prototypage rapide.',
            keyTip: 'Protégez les secrets : remplacez toujours les vrais noms de clients, salaires et numéros NIF par des étiquettes anonymes avant d’envoyer un prompt.',
          },
          {
            heading: 'Vérification anti-hallucination obligatoire',
            content: 'Un LLM prédit le texte le plus probable, pas la vérité absolue. Demandez toujours les sources primaires, vérifiez les calculs arithmétiques dans Excel/calculatrice et croisez tout article de loi OHADA/DGI avec les textes officiels.',
            keyTip: 'Ajoutez à vos prompts critiques : « Si une information ou référence n’est pas certaine, écris explicitement NON VÉRIFIÉ ». ',
          },
        ],
        practiceMission: {
          title: 'Construire et évaluer un prompt professionnel multi-modèles',
          instructions: [
            'Ouvrez le Labo IA.',
            'Testez un prompt structuré en sélectionnant un modèle cible et inspectez la grille de qualité automatique.',
            'Cochez les vérifications anti-hallucination et confidentialité.',
          ],
          deliverable: 'Prompt structuré validé + checklist de vérification IA',
        },
        quiz: makeQuiz(
          'pole_ia_agents_aehs',
          'IA & Agents A→Z',
          'f03_t1',
          'Niveau A–D',
          'Quelle règle de sécurité est obligatoire avant de soumettre un document d’entreprise à un assistant IA public ?',
          ['Copier les mots de passe pour que l’IA comprenne mieux', 'Anonymiser les données sensibles et confidentielles (clients, NIF, salaires, secrets)', 'Partager le lien public avec tout le monde', 'Demander à l’IA d’ignorer la loi'],
          1,
          'L’anonymisation protège la confidentialité des clients, des employés et les secrets d’affaires.'
        ),
      },
      {
        id: 'f03_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Agents IA, workflows automatisés & conception SaaS',
        durationLabel: '12 h',
        minStageOrder: 9,
        minStudySeconds: 90,
        unlockCooldownMinutes: 25,
        simulatorTool: 'ai_lab',
        summary: 'Concevoir un agent IA utile (Déclencheur → Contexte/Outils → Règles de garde → Action humaine) et comprendre l’économie SaaS (MRR, churn, LTV/CAC).',
        deepDiveSections: [
          {
            heading: 'Anatomie d’un Agent IA fiable en entreprise',
            content: 'Contrairement à un simple chat, un Agent IA combine un objectif, une mémoire, des outils (recherche, tableur, base de données, API) et une boucle de vérification. Pour les actions irréversibles (paiement, sanction RH, envoi client), imposez toujours une étape « Human-in-the-Loop ».',
            keyTip: 'Un bon agent exécute 80 % du travail préparatoire et soumet une synthèse sourcée à validation humaine.',
          },
          {
            heading: 'Modèle économique SaaS (Software as a Service)',
            content: 'Un produit SaaS repose sur l’abonnement récurrent (MRR/ARR), un onboarding rapide, la rétention (réduction du churn) et un ratio LTV / CAC supérieur à 3.',
            keyTip: 'Automatisez les tâches répétitives à forte douleur métier avant d’ajouter des gadgets visuels.',
          },
        ],
        practiceMission: {
          title: 'Assembler un workflow d’Agent IA dans le Labo IA',
          instructions: [
            'Dans le Labo IA, configurez les 4 étapes d’un Agent (Rôle, Outil de données, Garde-fou éthique, Validation humaine).',
            'Lancez la simulation d’exécution et analysez les risques résiduels.',
          ],
          deliverable: 'Architecture d’agent IA gouverné et prête au pilote',
        },
        quiz: makeQuiz(
          'pole_ia_agents_aehs',
          'IA & Agents A→Z',
          'f03_t2',
          'Niveau E–J',
          'Que signifie le principe « Human-in-the-Loop » pour un agent IA utilisé en RH ou en finance ?',
          ['Supprimer complètement le responsable humain', 'Conserver une validation humaine explicite avant toute décision sensible ou irréversible', 'Utiliser uniquement un robot vocal', 'Baisser la qualité des données'],
          1,
          'La supervision humaine reste indispensable sur les décisions à impact juridique, financier ou humain.'
        ),
      },
      {
        id: 'f03_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Maîtriser l’application AEHS & Auto-mise à jour IA des formations et classes',
        durationLabel: '10 h',
        minStageOrder: 11,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'ai_lab',
        summary: 'Comprendre toute l’architecture AEHS (16 paliers, simulateurs, examens anti-triche, offline) et utiliser le moteur d’évolution continue IA pour proposer des mises à jour de cours dès qu’une nouveauté apparaît.',
        deepDiveSections: [
          {
            heading: 'Comment fonctionne le cycle de mise à jour AEHS',
            content: 'À chaque mise à jour de l’application AEHS, du droit RDC/OHADA ou d’un logiciel (Excel, Sage, IA), le module d’évolution continue (/api/evolution/overview et /api/evolution/ai-suggest) génère un brouillon structuré rattaché à la classe ou formation concernée. Ce brouillon passe ensuite par validation éditoriale humaine avant publication aux apprenants.',
            keyTip: 'Ce flux garantit que les cours restent vivants et exacts sans laisser une hallucination IA modifier seule un examen officiel.',
          },
          {
            heading: 'Gouvernance, risques & conformité IA',
            content: 'Cartographiez les 5 risques IA majeurs : hallucinations, fuite de données, biais algorithmiques, dérive de modèle (drift) et dépendance fournisseur. Prévoyez des tests de régression et une bascule multi-fournisseurs.',
            keyTip: 'Journalisez les versions de prompts et de cours comme du code source.',
          },
        ],
        practiceMission: {
          title: 'Synchroniser et proposer une mise à jour de formation AEHS',
          instructions: [
            'Dans le Labo IA, ouvrez la section « Auto-Mise à Jour AEHS (IA) ».',
            'Consultez l’état des versions publiées et soumettez un thème d’actualisation (ex. nouvelle fonctionnalité Excel / réforme fiscale RDC).',
            'Inspectez le brouillon généré prêt pour relecture.',
          ],
          deliverable: 'Brouillon d’actualisation AEHS soumis via le moteur d’évolution',
        },
        quiz: makeQuiz(
          'pole_ia_agents_aehs',
          'IA & Agents A→Z',
          'f03_t3',
          'Niveau K–P',
          'Dans AEHS, que doit obligatoirement subir un brouillon de mise à jour généré par l’IA avant d’être publié dans les classes ou formations ?',
          ['Rien, il s’efface au bout d’une heure', 'Une validation éditoriale humaine (en particulier pour le droit, la fiscalité et la finance)', 'Une suppression du serveur', 'Un partage anonyme sur un forum'],
          1,
          'Le garde-fou AEHS garantit une relecture humaine qualifiée afin de préserver la fiabilité académique et réglementaire.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 4 : DÉVELOPPEMENT, TERMINAL/TERMUX, DATA, CYBER & TECHNIQUE
  // =========================================================================
  {
    id: 'pole_code_data_cyber',
    code: 'F04',
    title: 'Code (Python, HTML/CSS, SQL, Full-Stack), Termux, Cyber/SMSI & Technique',
    shortTitle: 'Code, Cyber & Tech',
    domainFamily: 'Ingénierie, Data & Sécurité',
    description:
      'Parcours pratique complet : logique de programmation, Terminal/Termux/Rooter (en bac à sable sûr), HTML/CSS, Python, SQL & Big Data, développement Full-Stack & mobile, tests logiciels (QA), AWS/Cloud, serveurs & réseaux, cybersécurité SMSI (ISO 27001), maintenance des transformateurs, montage SMT et microcontrôleurs embarqués.',
    whyMerged:
      'Développement web/mobile, scripting Termux/Python, bases de données SQL, Data Science, tests logiciels, réseaux, cybersécurité SMSI et électronique/énergie (SMT, microcontrôleurs, transformateurs) constituent le tronc technique et industriel moderne.',
    requiredStageOrder: 7,
    helpsUnlockStageOrder: 12,
    primarySimulator: 'terminal_code',
    mergedTopics: [
      'Termux code',
      'Terminal',
      'Rooter',
      'Python',
      'HTML',
      'CSS',
      'Base de données SQL',
      'Gestion des bases de données',
      'SQL',
      'Logique de programmation',
      'Serveurs Web et réseaux informatiques',
      'Programmation d’applications mobiles',
      'Test de logiciel',
      'Become a software tester',
      'Développement Back-end et Front-end',
      'Full stack web',
      'AWS Certified Developer - Beginner to Expert',
      'Data Science',
      'Analyse de données - Exploration et analyse du Big Data',
      'Data Analytics',
      'Business Intelligence',
      'Visualisation des données',
      'Cybersécurité',
      'Cybersécurité et protection des données',
      'Cybersécurité fondamentale',
      'Sécurité des informations',
      'Systèmes de management de la sécurité de l’information (SMSI)',
      'ISO 27001',
      'Gestion des systèmes d’information',
      'Expert en accessibilité numérique',
      'Microcontrôleur embarqué',
      'Microcontrôleur emberred',
      'Technologie de montage en surface : composants techniques et astuces',
      'Guide de maintenance des transformateurs',
      'Guide complet de la conception et de la gestion de la construction',
      'Technologie',
      'Cyberpunk',
      'Cybertruck',
    ],
    bonusProposals: [
      'Sécurité OWASP Top 10 & bonnes pratiques mots de passe / 2FA en entreprise',
      'Maintenance prédictive IoT pour infrastructures électriques africaines',
      'Architecture offline-first (PWA) pour zones à connectivité intermittente',
    ],
    targetRoles: ['Développeur Full-Stack', 'Data Analyst / BI', 'Testeur QA', 'Responsable Cybersécurité (RSSI)', 'Ingénieur Maintenance / Énergie'],
    standardsCovered: ['ISO/IEC 27001 (SMSI)', 'OWASP Top 10', 'WCAG 2.1 AA', 'IEEE / IEC (Transformateurs)'],
    tiers: [
      {
        id: 'f04_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Terminal / Termux sûr, logique de programmation & compréhension « root »',
        durationLabel: '8 h',
        minStageOrder: 7,
        minStudySeconds: 60,
        unlockCooldownMinutes: 0,
        simulatorTool: 'terminal_code',
        summary: 'Apprendre à naviguer en ligne de commande (Linux / Termux), comprendre les permissions système (pourquoi root comporte des risques) et la logique algorithmique.',
        deepDiveSections: [
          {
            heading: 'Commandes essentielles Linux & Termux',
            content: 'Maîtrisez pwd (où suis-je), ls (lister), cd (se déplacer), mkdir (créer dossier), touch/cat (créer/lire fichier), python (lancer un script) et git status. Sur Android, Termux offre un environnement Linux complet sans besoin de rooter son téléphone.',
            keyTip: 'Ne travaillez jamais au quotidien en super-utilisateur (root) : une simple faute de frappe (rm -rf) ou un script malveillant peut compromettre tout l’appareil.',
          },
          {
            heading: 'Logique de programmation & cybersécurité de base',
            content: 'Tout programme repose sur 4 briques : variables, conditions (si/sinon), boucles et fonctions. Combinez-les dès le premier jour avec le principe du moindre privilège et l’activation systématique du 2FA.',
            keyTip: 'Ne stockez jamais une clé API ou un mot de passe en clair dans votre code Git.',
          },
        ],
        practiceMission: {
          title: 'Exécuter une session complète dans le Terminal AEHS',
          instructions: [
            'Ouvrez le Terminal / Code Lab.',
            'Tapez successivement : help, ls, mkdir projet_rdc, cd projet_rdc, touch notes.txt, cat notes.txt et whoami.',
            'Testez la commande root-check pour comprendre les risques de privilèges élevés.',
          ],
          deliverable: 'Session Terminal maîtrisée et fichier de projet créé',
        },
        quiz: makeQuiz(
          'pole_code_data_cyber',
          'Code, Cyber & Tech',
          'f04_t1',
          'Niveau A–D',
          'Quelle est la recommandation de cybersécurité concernant l’usage du compte administrateur « root » sur un serveur ou un téléphone ?',
          ['L’utiliser en permanence pour gagner du temps', 'Appliquer le moindre privilège : éviter root au quotidien et ne l’utiliser que ponctuellement si indispensable', 'Désactiver tous les mots de passe', 'Partager l’accès root sur WhatsApp'],
          1,
          'Le principe du moindre privilège limite drastiquement l’impact d’une erreur humaine ou d’un logiciel malveillant.'
        ),
      },
      {
        id: 'f04_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'HTML, CSS, accessibilité numérique & aperçu web en direct',
        durationLabel: '10 h',
        minStageOrder: 8,
        minStudySeconds: 90,
        unlockCooldownMinutes: 20,
        simulatorTool: 'terminal_code',
        summary: 'Structurer des pages web sémantiques, styliser en CSS responsive, respecter les contrastes WCAG et tester vos interfaces dans la sandbox intégrée.',
        deepDiveSections: [
          {
            heading: 'HTML sémantique & CSS moderne',
            content: 'Utilisez <header>, <nav>, <main>, <section>, <article> et <footer> pour structurer clairement votre page. En CSS, Flexbox et Grid créent des mises en page adaptatives desktop/mobile sans bricolage.',
            keyTip: 'Une page bien structurée en HTML sémantique est immédiatement meilleure pour le SEO ET pour les lecteurs d’écran.',
          },
          {
            heading: 'Accessibilité numérique (WCAG AA)',
            content: 'Respectez un contraste texte/fond ≥ 4.5:1, donnez un attribut alt descriptif aux images, associez chaque champ <input> à un <label> et n’utilisez jamais uniquement la couleur rouge/verte pour signaler un état.',
            keyTip: 'Testez toujours la navigation au clavier (Tab / Entrée / Échap).',
          },
        ],
        practiceMission: {
          title: 'Coder une carte de service responsive en HTML/CSS',
          instructions: [
            'Dans le Terminal / Code Lab, ouvrez l’onglet « HTML / CSS Live ».',
            'Modifiez le titre, les couleurs contrastées et le bouton d’action, puis observez le rendu immédiat dans l’aperçu sécurisé.',
          ],
          deliverable: 'Page vitrine HTML/CSS accessible vérifiée',
        },
        quiz: makeQuiz(
          'pole_code_data_cyber',
          'Code, Cyber & Tech',
          'f04_t2',
          'Niveau E–J',
          'Quel ratio de contraste minimal WCAG AA est exigé pour un texte de corps standard afin d’assurer une bonne accessibilité numérique ?',
          ['1.5 : 1', '2.0 : 1', '4.5 : 1', '12 : 1'],
          2,
          'Le standard WCAG AA fixe un ratio de contraste minimum de 4.5:1 pour le texte normal (3:1 pour le grand texte).'
        ),
      },
      {
        id: 'f04_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'SQL, Python, Data Analytics & tests logiciels (QA)',
        durationLabel: '14 h',
        minStageOrder: 10,
        minStudySeconds: 120,
        unlockCooldownMinutes: 35,
        simulatorTool: 'terminal_code',
        summary: 'Interroger une vraie base relationnelle en SQL, automatiser des analyses en Python et concevoir des plans de tests logiciels fiables (unitaires, intégration, E2E).',
        deepDiveSections: [
          {
            heading: 'Requêtes SQL professionnelles & sécurité anti-injection',
            content: 'Maîtrisez SELECT, WHERE, GROUP BY, ORDER BY, JOIN et COUNT/SUM. En production, utilisez TOUJOURS des requêtes paramétrées — jamais de concaténation directe de texte utilisateur dans du SQL.',
            keyTip: 'Avant un UPDATE ou DELETE en production, testez d’abord le filtre avec un SELECT et sauvegardez la table.',
          },
          {
            heading: 'Pyramide des tests logiciels (QA)',
            content: 'Un testeur logiciel combine tests unitaires (rapides et nombreux), tests d’intégration (API/BD) et tests E2E (parcours utilisateur complet), sans oublier les cas limites (valeurs nulles, montants négatifs, perte réseau).',
            keyTip: 'Tout bug critique corrigé doit s’accompagner d’un test automatisé de non-régression.',
          },
        ],
        practiceMission: {
          title: 'Interroger la base clients & ventes RDC en SQL',
          instructions: [
            'Dans le Terminal / Code Lab, ouvrez l’onglet « SQL & Python ».',
            'Exécutez une requête filtrant les clients de Kinshasa puis un regroupement des ventes par secteur.',
          ],
          deliverable: 'Jeu de requêtes SQL analytiques validé',
        },
        quiz: makeQuiz(
          'pole_code_data_cyber',
          'Code, Cyber & Tech',
          'f04_t3',
          'Niveau K–P',
          'Quelle est la défense la plus efficace contre les attaques par injection SQL ?',
          ['Écrire les mots clés SQL en minuscules', 'Utiliser des requêtes préparées / paramétrées', 'Cacher la barre d’adresse du navigateur', 'Ralentir le serveur'],
          1,
          'Les requêtes paramétrées séparent strictement la syntaxe SQL des données utilisateur.'
        ),
      },
      {
        id: 'f04_t4',
        order: 4,
        levelCode: 'Q–V',
        levelLabel: 'Maître',
        title: 'Cloud AWS, Full-Stack, SMSI (ISO 27001), SMT & Maintenance Transformateurs',
        durationLabel: '16 h',
        minStageOrder: 12,
        minStudySeconds: 120,
        unlockCooldownMinutes: 45,
        simulatorTool: 'terminal_code',
        summary: 'Concevoir un SMSI complet (ISO 27001), industrialiser le déploiement Cloud/Full-Stack/Mobile et maîtriser les diagnostics techniques industriels (transformateurs, SMT, microcontrôleurs & chantiers).',
        deepDiveSections: [
          {
            heading: 'SMSI (ISO 27001) & cycle PDCA de sécurité',
            content: 'Un Système de Management de la Sécurité de l’Information protège la triade CIA (Confidentialité, Intégrité, Disponibilité) via l’analyse des risques, la Déclaration d’Applicabilité (SoA), la gestion des incidents, les sauvegardes chiffrées 3-2-1 et des audits réguliers.',
            keyTip: 'Une sauvegarde jamais testée en restauration n’est pas une sauvegarde fiable.',
          },
          {
            heading: 'Électronique SMT, microcontrôleurs & maintenance des transformateurs',
            content: 'En montage en surface (SMT), maîtrisez profil thermique de refusion, prévention ESD, inspection des ponts de soudure et marquage SMD. Sur un transformateur de puissance : consignation hors tension (LOTO), analyse huile diélectrique (DGA), résistance d’isolement (mégohmmètre), contrôle des traversées et refroidissement.',
            keyTip: 'Sécurité absolue : ne réalisez jamais de mesure ou d’intervention sur un transformateur sans procédure de consignation et EPI homologués.',
          },
        ],
        practiceMission: {
          title: 'Exécuter la check-list Technique (Transformateur / SMT / SMSI)',
          instructions: [
            'Dans le Terminal / Code Lab, ouvrez l’onglet « Technique & SMSI ».',
            'Passez en revue le protocole de maintenance préventive transformateur et le contrôle qualité SMT/ISO 27001.',
          ],
          deliverable: 'Rapport de contrôle SMSI & diagnostic technique',
        },
        quiz: makeQuiz(
          'pole_code_data_cyber',
          'Code, Cyber & Tech',
          'f04_t4',
          'Niveau Q–V',
          'En sécurité de l’information (SMSI / ISO 27001), que garantissent les 3 piliers de la triade CIA ?',
          ['Créativité, Innovation, Automatisation', 'Confidentialité, Intégrité, Disponibilité', 'Coût, Investissement, Audit', 'Commerce, Industrie, Agriculture'],
          1,
          'Confidentialité (accès autorisé), Intégrité (données exactes/non altérées) et Disponibilité (services accessibles quand requis).'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 5 : MARKETING DIGITAL, RÉSEAUX SOCIAUX, CRÉATION & E-COMMERCE
  // =========================================================================
  {
    id: 'pole_marketing_social_ecom',
    code: 'F05',
    title: 'Marketing Digital, Réseaux Sociaux, Création Visuelle, SEO & E-Commerce',
    shortTitle: 'Marketing & Médias',
    domainFamily: 'Marketing, Médias & Vente en ligne',
    description:
      'Former des spécialistes complets : Canva, Adobe Express, CapCut, audio-visuel, réalisation de films, chaîne TV/radio, journalisme, community management (Facebook, WhatsApp, Messenger, YouTube, Instagram, Snapchat, LinkedIn), SEO/SEO local/international, Email marketing, Ads/Display, tunnels de vente et E-commerce / Alibaba Private Label.',
    whyMerged:
      'Création de contenu visuel/vidéo, gestion des réseaux sociaux, référencement SEO, campagnes Ads, branding, relations publiques, médias et e-commerce fonctionnent ensemble comme un seul moteur d’acquisition et de monétisation.',
    requiredStageOrder: 6,
    helpsUnlockStageOrder: 9,
    primarySimulator: 'creative_marketing',
    mergedTopics: [
      'Canva',
      'Adobe Express',
      'CapCut',
      'Audio-Visuel',
      'Création de Contenu',
      'Réalisateur de films',
      'Chaîne TV',
      'Radio',
      'Journaliste',
      'Journalisme',
      'Carte de Visite',
      'Web design',
      'How to start a profitable web design business',
      'How to start a profitable video marketing agency',
      'Facebook',
      'WhatsApp',
      'Messenger',
      'YouTube',
      'Instagram',
      'Snapchat',
      'LinkedIn',
      'Community Management',
      'Gestion des réseaux sociaux',
      'Référencement naturel SEO',
      'SEO local',
      'Master international SEO : Global Strategies localization & Growth',
      'Marketing YouTube et référencement naturel (SEO)',
      'Email marketing',
      'Marketing digital',
      'Marketing fondamental',
      'Marketing stratégique',
      'Marketing opérationnel',
      'Marketing B2B et B2C',
      'Marketing des services',
      'Marketing industriel',
      'Marketing territorial',
      'Gestion de campagne publicitaire ads',
      'Publicité display pour la croissance des entreprises',
      'Publicité',
      'Branding',
      'Étude du comportement du consommateur',
      'Segmentation du marché',
      'Ciblage commercial',
      'Positionnement commercial',
      'Politique de prix',
      'Élaboration d’un plan marketing',
      'Analyse des performances marketing',
      'How to Easily Create Highly Profitable Sales Funnels',
      'E-commerce : comment vendre et comment acheter',
      'Electronic Commerce : The Strategic Perspective',
      'E-business : an overview',
      'Alibaba import Business : Private Label Products BluePrint',
      'Turn videos into books blog posts and transcripts',
      'Start making passive income today without content',
      'Proven ways to make money online',
      'Start an online business The complete Bundle',
      'Vodacom Congo Orange RDC Airtel RDC Africell RDC (distribution digitale & marketing)',
    ],
    bonusProposals: [
      'Vente conversationnelle WhatsApp Business + paiement Mobile Money RDC (M-Pesa / Airtel Money / Orange Money)',
      'Stratégie UGC (contenu généré par les utilisateurs) à faible budget',
      'Mesure propre de l’attribution ROAS / CAC sans dépendre des vues de vanité',
    ],
    targetRoles: ['Community Manager', 'Traffic Manager Ads', 'Expert SEO', 'Créateur / Réalisateur', 'Responsable E-commerce'],
    standardsCovered: ['RGPD / Consentement pub', 'CGV E-commerce', 'Droit d’auteur médias'],
    tiers: [
      {
        id: 'f05_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Design rapide (Canva, Adobe Express, Carte de visite) & CapCut',
        durationLabel: '6 h',
        minStageOrder: 6,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'creative_marketing',
        summary: 'Produire des visuels propres (posts, cartes de visite, miniatures YouTube) avec une hiérarchie lisible et monter des vidéos courtes efficaces.',
        deepDiveSections: [
          {
            heading: 'Les 4 règles d’un visuel professionnel',
            content: 'Alignement rigoureux, contraste élevé, maximum 2 polices et espace libre généreux (30–40 % de vide). Un bon visuel se comprend en moins de 3 secondes sur un petit écran mobile.',
            keyTip: 'Sur une carte de visite ou affiche, limitez le texte au nom, rôle, promesse claire, téléphone/WhatsApp et QR code.',
          },
          {
            heading: 'Audio-visuel, CapCut & réutilisation intelligente',
            content: 'Un bon son vaut plus qu’une caméra chère. Découpez une vidéo longue YouTube en 5 formats courts (Reels/Shorts/Statuts WhatsApp), un article SEO et un carrousel LinkedIn.',
            keyTip: 'Accrochez le spectateur dans les 3 premières secondes avec le problème concret ou le résultat chiffré.',
          },
        ],
        practiceMission: {
          title: 'Concevoir votre Carte de Visite & Affiche Promo',
          instructions: [
            'Ouvrez le Studio Créatif & Marketing.',
            'Personnalisez le nom de marque, le slogan, la couleur d’accent et le contact sur l’aperçu vectoriel en direct.',
            'Téléchargez le visuel SVG prêt à partager.',
          ],
          deliverable: 'Carte de visite / affiche professionnelle téléchargée',
        },
        quiz: makeQuiz(
          'pole_marketing_social_ecom',
          'Marketing & Médias',
          'f05_t1',
          'Niveau A–D',
          'En création vidéo pour les réseaux sociaux (YouTube Shorts, Reels, TikTok, Statut WhatsApp), quelle zone détermine principalement la rétention ?',
          ['Le générique de fin', 'Les 3 premières secondes (l’accroche / hook)', 'La taille de la police du mot de passe', 'Le nom du fichier MP4'],
          1,
          'Une accroche claire dans les 3 premières secondes évite le défilement immédiat et déclenche le visionnage complet.'
        ),
      },
      {
        id: 'f05_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Community Management (Facebook, WhatsApp, Instagram, YouTube, LinkedIn, Snapchat)',
        durationLabel: '10 h',
        minStageOrder: 8,
        minStudySeconds: 90,
        unlockCooldownMinutes: 20,
        simulatorTool: 'creative_marketing',
        summary: 'Choisir les bons canaux selon la cible, bâtir un calendrier éditorial hebdomadaire et convertir une audience engagée via WhatsApp / Messenger / LinkedIn.',
        deepDiveSections: [
          {
            heading: 'Un rôle précis par plateforme',
            content: 'Facebook & Instagram : découverte locale et preuve visuelle. WhatsApp Business & Messenger : closing rapide, catalogue et SAV. YouTube : tutoriels durables recherchés sur Google. LinkedIn : crédibilité B2B et recrutement. Snapchat : proximité jeune et coulisses.',
            keyTip: 'Publier 3 fois par semaine avec constance et répondre aux messages en moins de 15 minutes bat toujours les rafales irrégulières.',
          },
          {
            heading: 'Journalisme, vérification des faits & gestion de crise sociale',
            content: 'En communication publique ou média (TV/Radio/web), vérifiez deux sources avant toute publication (qui/quoi/où/quand/comment/pourquoi) et répondez aux critiques sur les réseaux avec calme, faits et solution concrète.',
            keyTip: 'Ne supprimez jamais un avis client légitime : répondez publiquement de façon courtoise puis résolvez en message privé.',
          },
        ],
        practiceMission: {
          title: 'Planifier un tunnel de campagne multi-canal',
          instructions: [
            'Dans le Studio Créatif & Marketing, ouvrez le calculateur de Tunnel & Campagne Ads.',
            'Testez plusieurs budgets, taux de clic (CTR) et taux de conversion WhatsApp pour calculer votre ROAS.',
          ],
          deliverable: 'Plan de campagne multi-canal avec KPI réalistes',
        },
        quiz: makeQuiz(
          'pole_marketing_social_ecom',
          'Marketing & Médias',
          'f05_t2',
          'Niveau E–J',
          'Quel indicateur mesure directement le chiffre d’affaires généré par dollar investi en publicité payante ?',
          ['Nombre de likes', 'ROAS (Return On Ad Spend)', 'Nombre de couleurs utilisées', 'Durée du logo'],
          1,
          'Le ROAS (Revenu publicitaire / Dépense publicitaire) mesure la rentabilité directe d’une campagne Ads.'
        ),
      },
      {
        id: 'f05_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'SEO, SEO Local & International, Email Marketing & Publicité Display/Ads',
        durationLabel: '12 h',
        minStageOrder: 9,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'creative_marketing',
        summary: 'Être trouvé gratuitement sur Google et YouTube, capter la clientèle de proximité (SEO local), automatiser les séquences d’e-mails et piloter les enchères Ads/Display.',
        deepDiveSections: [
          {
            heading: 'Les 3 piliers du SEO durable',
            content: 'Technique (vitesse mobile, HTTPS, balises), Contenu (répondre mieux que quiconque à l’intention de recherche) et Autorité (liens entrants qualifiés). En SEO local : fiche établissement complète, adresse exacte, photos réelles et avis clients réguliers.',
            keyTip: 'Sur YouTube comme sur Google, placez l’expression recherchée naturellement dans le titre, l’introduction et les sous-titres.',
          },
          {
            heading: 'Séquences Email & Display retargeting',
            content: 'L’audience sur réseaux sociaux ne vous appartient pas ; votre liste e-mail / WhatsApp opt-in si. Structurez une séquence de bienvenue (Valeur → Preuve → Offre) et réservez le Display surtout au reciblage des visiteurs ayant déjà manifesté un intérêt.',
            keyTip: 'Testez toujours un seul élément à la fois en A/B test (objet de mail, visuel OU appel à l’action).',
          },
        ],
        practiceMission: {
          title: 'Optimiser une fiche SEO locale & simuler le coût d’acquisition',
          instructions: [
            'Dans le Studio Créatif & Marketing, utilisez la grille d’audit SEO & Tunnel.',
            'Réduisez votre CAC cible en améliorant le taux de conversion sur page de vente.',
          ],
          deliverable: 'Audit SEO local + simulation de rentabilité Ads',
        },
        quiz: makeQuiz(
          'pole_marketing_social_ecom',
          'Marketing & Médias',
          'f05_t3',
          'Niveau K–P',
          'Pourquoi une liste e-mail ou WhatsApp opt-in est-elle un actif stratégique majeur par rapport aux abonnés d’un réseau social ?',
          ['Parce qu’elle permet d’envoyer du spam illimité', 'Parce qu’elle vous appartient directement sans dépendre d’un changement d’algorithme', 'Parce qu’elle ne coûte jamais de travail', 'Parce qu’elle remplace le produit'],
          1,
          'L’audience propriétaire réduit votre risque face aux baisses de portée organique ou suspensions de compte.'
        ),
      },
      {
        id: 'f05_t4',
        order: 4,
        levelCode: 'Q–V',
        levelLabel: 'Maître',
        title: 'E-Commerce rentable, Import Alibaba Private Label & Tunnels de vente',
        durationLabel: '14 h',
        minStageOrder: 10,
        minStudySeconds: 120,
        unlockCooldownMinutes: 45,
        simulatorTool: 'creative_marketing',
        summary: 'Acheter intelligemment (sourcing, MOQ, inspection qualité, Incoterms), calculer le coût rendu réel et bâtir une boutique rentable à forte récurrence.',
        deepDiveSections: [
          {
            heading: 'Sourcing Alibaba & Private Label sans pièges',
            content: 'Vérifiez le statut fournisseur (Trade Assurance, années d’activité, rapport d’usine), commandez toujours un échantillon avant tout gros lot, négociez le MOQ (quantité minimale) et budgétisez TOUS les coûts jusqu’à votre entrepôt : produit + emballage + fret + assurance + douane + livraison dernier kilomètre + retours.',
            keyTip: 'Ne vendez jamais sur la seule base du prix FOB usine : le prix rendu détermine votre vraie marge.',
          },
          {
            heading: 'Confiance client & conversion en Afrique francophone',
            content: 'Rassurez par des photos/vidéos réelles, une politique claire d’échange, le paiement mobile money ou à la livraison sécurisé par acompte transport et un suivi client proactif.',
            keyTip: 'Un client fidélisé coûte 5× moins cher à faire racheter qu’un nouveau prospect à acquérir.',
          },
        ],
        practiceMission: {
          title: 'Calculer la marge nette d’une importation e-commerce',
          instructions: [
            'Dans le Studio Créatif & Marketing, ouvrez le simulateur Coût Rendu Import & Marge.',
            'Ajustez prix fournisseur, fret, droits de douane et frais pub par vente pour trouver votre seuil de rentabilité.',
          ],
          deliverable: 'Fiche de rentabilité E-commerce Private Label',
        },
        quiz: makeQuiz(
          'pole_marketing_social_ecom',
          'Marketing & Médias',
          'f05_t4',
          'Niveau Q–V',
          'Quelle erreur détruit le plus souvent la rentabilité d’un débutant en importation Alibaba / E-commerce ?',
          ['Commander un échantillon test', 'Calculer sa marge uniquement sur le prix d’achat usine sans inclure fret, douane, pub et pertes', 'Répondre vite aux clients', 'Mesurer le stock'],
          1,
          'Le coût rendu complet + coût d’acquisition client (CAC) doit impérativement laisser une marge nette positive.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 6 : TRADING, FOREX, CRYPTO (BINANCE / TRUST WALLET) & BANQUE
  // =========================================================================
  {
    id: 'pole_finance_trading_crypto',
    code: 'F06',
    title: 'Finance de Marché, Trading, Forex, Crypto (Binance/Trust Wallet) & Banque',
    shortTitle: 'Marchés & Crypto',
    domainFamily: 'Finance, Banque & Investissement',
    description:
      'Maîtriser le système bancaire et la création monétaire, la banque d’investissement et d’entreprise, le crédit, la gestion des risques, le Forex, les marchés financiers, l’analyse Bloomberg, la crypto-monnaie (Binance, Trust Wallet, sécurité des clés privées), la richesse personnelle et la finance énergétique/internationale.',
    whyMerged:
      'Marchés financiers, Forex, crypto-monnaies, banque commerciale/d’investissement, crédit, assurances, gestion de patrimoine et finance d’entreprise obéissent aux mêmes lois de risque, de rendement, de liquidité et de conformité KYC/LBC.',
    requiredStageOrder: 9,
    helpsUnlockStageOrder: 13,
    primarySimulator: 'markets_crypto',
    mergedTopics: [
      'Trading',
      'Le forex',
      'Exploring the Foreign Exchange Market',
      'Le marché financier',
      'Markets',
      'Crypto monnaie',
      'Binance',
      'Trust Wallet',
      'Bloomberg',
      'Breaking News',
      'Braking News',
      'Banque d’investissement',
      'Banquier d’entreprise (Corporate Banker)',
      'Responsable crédit (Credit Manager)',
      'Chargé de clôture de prêts commerciaux',
      'Directeur d’agence',
      'Histoire de la finance d’entreprise',
      'Corporate Finance',
      'Diplôme en finance internationale',
      'Financement de projets énergétiques',
      'Money Magic Decoding Fractional Reserve Banking',
      'Your financial partners defining commercial banks and their services',
      'Produits et Services bancaires',
      'Aptitudes et compétences requises pour un caissier',
      'Comment contrôler vos finances personnelles pour être en bonne santé financière',
      'Fonctionnement du système bancaire',
      'Opérations bancaires',
      'Ouverture de comptes',
      'Analyse des dossiers de crédit',
      'Gestion des risques bancaires',
      'Conformité bancaire',
      'KYC (connaissance du client)',
      'Lutte contre le blanchiment de capitaux',
      'Banque digitale',
      'Recouvrement des créances',
      'Gestion de portefeuille',
      'Évaluation des entreprises',
      'Politique monétaire',
      'Economy',
      'Earning',
      'Devenir Riche',
      'Quitter la pauvreté',
      'Investisseur',
      'Courtier',
      'BCC',
      'Rawbank',
      'Equity BCDC',
      'FirstBank DRC',
      'FINCA RDC',
      'Assurances',
      'SONAS',
      'ARCA',
      'Techniques d’assurance',
      'Gestion des contrats d’assurance',
      'Assurance automobile transport maritime incendie responsabilité civile',
      'Gestion des sinistres',
      'Réassurance',
      'Expert en Risk',
      'Gestion des risques',
      'Enterprise Risk Management',
    ],
    bonusProposals: [
      'Éducation anti-arnaques (systèmes Ponzi, faux bots de trading, phishing seed phrase)',
      'Dollarisation CDF/USD : couverture pratique de trésorerie pour PME RDC',
      'Mobile Money & microfinance comme leviers d’inclusion bancaire',
    ],
    targetRoles: ['Analyste crédit', 'Banquier d’entreprise', 'Trésorier', 'Courtier / Gestionnaire de risques', 'Souscripteur assurance'],
    standardsCovered: ['Bâle III (principes)', 'LCB-FT / KYC', 'BCC (RDC)', 'ARCA (Assurances RDC)'],
    tiers: [
      {
        id: 'f06_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Finances personnelles, sortir de la pauvreté, banque & caisse',
        durationLabel: '6 h',
        minStageOrder: 9,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'markets_crypto',
        summary: 'Sécuriser ses bases financières (budget, épargne d’urgence, dettes toxiques vs investissement), comprendre la banque commerciale et les réserves fractionnaires.',
        deepDiveSections: [
          {
            heading: 'La discipline patrimoniale avant le trading',
            content: 'Personne ne s’enrichit durablement en risquant de l’argent dont il a besoin pour vivre. Construisez dans l’ordre : (1) suivi strict des revenus/dépenses, (2) fonds d’urgence 3–6 mois, (3) remboursement des dettes chères, (4) compétences à fort revenu, (5) investissements productifs diversifiés.',
            keyTip: 'Règle simple d’allocation : 50 % besoins essentiels / 30 % développement & envies maîtrisées / 20 % épargne & investissement.',
          },
          {
            heading: 'Banques commerciales, réserves fractionnaires & assurances',
            content: 'Les banques transforment les dépôts à court terme en crédits productifs tout en respectant des ratios prudentiels (BCC). En parallèle, les assurances (SONAS, régulation ARCA) transfèrent les risques catastrophiques (incendie, transport, responsabilité civile) contre prime.',
            keyTip: 'Un crédit bancaire crée de la valeur uniquement si le rendement net du projet dépasse le coût total du prêt.',
          },
        ],
        practiceMission: {
          title: 'Vérifier le calculateur d’exposition au risque financier',
          instructions: [
            'Ouvrez la Salle de Marchés & Crypto Lab.',
            'Testez la règle du risque maximal de 1 % à 2 % du capital par position.',
          ],
          deliverable: 'Plan de budget et charte de risque personnel',
        },
        quiz: makeQuiz(
          'pole_finance_trading_crypto',
          'Marchés & Crypto',
          'f06_t1',
          'Niveau A–D',
          'Quelle étape doit impérativement précéder toute prise de risque en trading ou en crypto-monnaie ?',
          ['Emprunter au maximum pour miser gros', 'Disposer d’un budget maîtrisé et d’une épargne d’urgence séparée du capital à risque', 'Vendre son outil de travail', 'Suivre aveuglément un groupe anonyme'],
          1,
          'Ne jamais risquer l’argent nécessaire aux dépenses vitales est la première loi de survie financière.'
        ),
      },
      {
        id: 'f06_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Crypto-monnaie, Binance, sécurité Trust Wallet & anti-arnaques',
        durationLabel: '10 h',
        minStageOrder: 9,
        minStudySeconds: 90,
        unlockCooldownMinutes: 25,
        simulatorTool: 'markets_crypto',
        summary: 'Distinguer plateforme d’échange centralisée (Binance, custodial) et portefeuille non-custodial (Trust Wallet), sécuriser une phrase de récupération et éviter le phishing.',
        deepDiveSections: [
          {
            heading: 'Custodial (Binance) vs Non-Custodial (Trust Wallet)',
            content: 'Sur Binance, la plateforme garde les clés privées et impose la vérification d’identité (KYC). Sur Trust Wallet, VOUS seul détenez la phrase secrète (12 ou 24 mots) : si vous la perdez, aucun support client ne peut récupérer les fonds ; si quelqu’un l’obtient, il vide le portefeuille instantanément.',
            keyTip: 'Ne saisissez jamais vos 12 mots sur un site web, un formulaire Google ou un message « Support technique ».',
          },
          {
            heading: 'Réseaux blockchain & frais de transaction',
            content: 'Avant tout transfert (ex. USDT), vérifiez que le réseau d’envoi et le réseau de réception sont STRICTEMENT identiques (ex. TRC20 ↔ TRC20, BEP20 ↔ BEP20). Faites toujours un test de petit montant.',
            keyTip: 'Écoutez votre esprit critique face aux promesses de « +10 % garantis par jour » : c’est la signature quasi certaine d’un Ponzi.',
          },
        ],
        practiceMission: {
          title: 'Compléter l’audit de sécurité Trust Wallet & transfert test',
          instructions: [
            'Dans la Salle de Marchés & Crypto Lab, ouvrez l’onglet « Sécurité Wallet & KYC ».',
            'Validez les contrôles de sauvegarde hors-ligne, double authentification et vérification de réseau.',
          ],
          deliverable: 'Check-list de sécurité crypto validée (aucune vraie clé saisie)',
        },
        quiz: makeQuiz(
          'pole_finance_trading_crypto',
          'Marchés & Crypto',
          'f06_t2',
          'Niveau E–J',
          'Que se passe-t-il si vous envoyez des USDT sur un mauvais réseau blockchain ou donnez vos 12 mots Trust Wallet à un inconnu ?',
          ['La banque centrale annule automatiquement la transaction', 'Les fonds risquent d’être définitivement perdus ou immédiatement volés', 'Vous recevez un bonus de sécurité', 'Le compte est simplement mis en pause 24 h'],
          1,
          'Les transactions blockchain sont irréversibles et la phrase secrète donne un contrôle total et immédiat sur le portefeuille.'
        ),
      },
      {
        id: 'f06_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Trading, Forex, lecture de marché & gestion mathématique du risque',
        durationLabel: '12 h',
        minStageOrder: 11,
        minStudySeconds: 120,
        unlockCooldownMinutes: 40,
        simulatorTool: 'markets_crypto',
        summary: 'S’entraîner en argent virtuel (paper trading), calculer taille de position, Stop-Loss, ratio Risque/Rendement (R:R) et lire les annonces macroéconomiques (taux directeurs, inflation).',
        deepDiveSections: [
          {
            heading: 'Position sizing & asymétrie Risque/Rendement',
            content: 'Formule vitale : Taille de position = (Capital × % Risque max) / Distance au Stop-Loss. Avec un ratio R:R de 1:2, même un taux de réussite de 45 % génère une espérance mathématique positive. Sans Stop-Loss ni journal de trading, c’est du casino.',
            keyTip: 'Méfiez-vous de l’effet de levier élevé : il multiplie aussi vite les pertes jusqu’à la liquidation totale.',
          },
          {
            heading: 'Forex & actualités économiques (style Bloomberg)',
            content: 'Les paires de devises réagissent aux écarts de taux d’intérêt entre banques centrales (Fed, BCE, BCC), à l’inflation (CPI), aux balances commerciales et aux matières premières (cuivre, cobalt, pétrole).',
            keyTip: 'Évitez d’ouvrir une position impulsive dans les secondes d’une annonce majeure à forte volatilité.',
          },
        ],
        practiceMission: {
          title: 'Exécuter 5 décisions disciplinées en Paper Trading',
          instructions: [
            'Dans la Salle de Marchés & Crypto Lab, lancez la simulation EUR/USD ou BTC/USDT.',
            'Avancez les bougies de marché, placez des ordres avec Stop-Loss défini et analysez votre journal de PnL.',
          ],
          deliverable: 'Journal de trading simulé avec respect strict du Stop-Loss',
        },
        quiz: makeQuiz(
          'pole_finance_trading_crypto',
          'Marchés & Crypto',
          'f06_t3',
          'Niveau K–P',
          'Avec un capital de 1 000 $ et un risque strict limité à 1 % par trade, quelle perte maximale est autorisée sur une seule opération ?',
          ['200 $', '100 $', '50 $', '10 $'],
          3,
          '1 % de 1 000 $ = 10 $. Ce plafonnement permet d’encaisser une série de pertes sans détruire son compte.'
        ),
      },
      {
        id: 'f06_t4',
        order: 4,
        levelCode: 'Q–V',
        levelLabel: 'Maître',
        title: 'Banque d’entreprise, analyse de crédit, KYC/LBC & financement énergétique',
        durationLabel: '14 h',
        minStageOrder: 13,
        minStudySeconds: 120,
        unlockCooldownMinutes: 45,
        simulatorTool: 'markets_crypto',
        summary: 'Évaluer un dossier de crédit PME/Corporate (5C du crédit), sécuriser la conformité KYC/LBC-FT, structurer un financement de projet énergétique et clôturer un prêt commercial.',
        deepDiveSections: [
          {
            heading: 'Les 5 C de l’analyse crédit bancaire',
            content: 'Un Credit Manager évalue : Caractère (intégrité, historique), Capacité (cash-flow / DSCR ≥ 1.25), Capital (fonds propres engagés), Collatéral (garanties réelles vérifiées) et Conditions (conjoncture sectorielle et change).',
            keyTip: 'Une garantie ne rembourse pas un mauvais projet : le cash-flow d’exploitation reste la première source de remboursement.',
          },
          {
            heading: 'Conformité KYC / LBC-FT & finance de projet',
            content: 'Identifiez les bénéficiaires effectifs (UBO), vérifiez l’origine licite des fonds et déclarez tout soupçon aux autorités compétentes. En financement énergétique (solaire, hydro, réseaux), maîtrisez les contrats d’achat (PPA), le ratio DSCR et le risque devise.',
            keyTip: 'Séparez strictement la prospection commerciale de la décision finale d’octroi de crédit.',
          },
        ],
        practiceMission: {
          title: 'Rédiger un avis motivé de comité de crédit PME',
          instructions: [
            'Dans la Salle de Marchés & Crypto Lab, testez la simulation de dossier KYC/DSCR.',
            'Validez les critères de conformité et préparez votre recommandation (Accorder / Conditions / Refuser).',
          ],
          deliverable: 'Note de décision de comité de crédit chiffrée',
        },
        quiz: makeQuiz(
          'pole_finance_trading_crypto',
          'Marchés & Crypto',
          'f06_t4',
          'Niveau Q–V',
          'Quel ratio vérifie principalement qu’une entreprise génère assez de trésorerie opérationnelle pour rembourser les échéances de sa dette ?',
          ['Le nombre d’abonnés Instagram', 'Le DSCR (Debt Service Coverage Ratio)', 'La hauteur du siège social', 'Le prix du logo'],
          1,
          'Le DSCR compare le flux de trésorerie disponible au service total de la dette (principal + intérêts) ; un seuil ≥ 1.2–1.3 est généralement recherché.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 7 : DROIT DES AFFAIRES, FISCALITÉ RDC, MARCHÉS PUBLICS & INSTITUTIONS
  // =========================================================================
  {
    id: 'pole_droit_fiscalite_rdc',
    code: 'F07',
    title: 'Droit des Affaires (OHADA), Fiscalité RDC (DGI/DGRAD), Travail & Marchés Publics',
    shortTitle: 'Droit & Fiscalité RDC',
    domainFamily: 'Droit, Fiscalité & Conformité',
    description:
      'Maîtriser l’écosystème juridique et fiscal complet : droit commercial, sociétés OHADA, contrats, travail congolais (CNSS/ONEM/INPP), droit bancaire/maritime/assurances/international, propriété intellectuelle, assiette/contrôle/recouvrement/contentieux fiscal RDC (TVA, IBP, IPR, foncier, mobilier), Code des marchés publics, institutions (GUCE, OCC, ARSP, ARCA, IGF, Cour des comptes) et défense en tribunal.',
    whyMerged:
      'Droit des affaires, fiscalité RDC, droit du travail, droit international/public, marchés publics et institutions étatiques forment le socle de sécurité juridique indispensable à tout dirigeant, juriste, inspecteur fiscal ou cadre public.',
    requiredStageOrder: 8,
    helpsUnlockStageOrder: 12,
    primarySimulator: 'sage_erp',
    mergedTopics: [
      'Droit',
      'Droit commercial',
      'Comprendre le droit des affaires',
      'Droit des affaires OHADA',
      'Droit des sociétés OHADA',
      'Droit des contrats',
      'Droit du travail (relations employeur-employé)',
      'Droit du travail congolais',
      'Droit civil appliqué aux affaires',
      'Droit administratif',
      'Droit des obligations',
      'Droit des marchés publics',
      'Droit des transports',
      'Droit maritime',
      'Droit douanier',
      'Droit des assurances',
      'Droit bancaire',
      'Droit des investissements',
      'Droit des entreprises publiques',
      'Droit international',
      'International Laws relations Security and strategy',
      'Droit d’auteur et stratégies de propriété intellectuelle',
      'Responsabilité civile et professionnelle',
      'Responsabilité juridique du dirigeant',
      'Gestion des contentieux',
      'Conformité juridique',
      'Conformité réglementaire',
      'Politique de confidentialité',
      'Avocat',
      'Tribunal',
      'Fiscalité des entreprises en RDC',
      'Fiscalité des personnes physiques',
      'TVA',
      'Impôt sur les bénéfices et profits (IBP)',
      'Impôt professionnel sur les rémunérations (IPR)',
      'Impôt mobilier',
      'Impôts fonciers',
      'Fiscalité immobilière',
      'Fiscalité douanière',
      'Fiscalité internationale',
      'Retenues à la source',
      'L’assiette fiscale',
      'Le contrôle fiscal',
      'Le recouvrement fiscal',
      'Le contentieux fiscal',
      'Identification immatriculation fiscale',
      'Vérification des factures et pièces justificatives',
      'Mise en demeure et recouvrement amiable ou forcé',
      'OHADA GUCE DGI DGRAD CNSS ONEM CPCC INPP OCC BCC ARSP ARCA IGF Cour des comptes',
      'Compréhension du Code des marchés publics de la RDC',
      'Préparation des dossiers d’appel d’offres',
      'Élaboration des cahiers des charges',
      'Analyse des offres et évaluation des soumissionnaires',
      'Gestion des avenants pénalités et litiges',
      'Finances publiques et gestion budgétaire de l’État',
      'Audit public',
      'Éthique et déontologie',
      'Gouvernance publique',
      'Formalisation d’une entreprise en RDC',
      'Réglementation des PME',
      'Code ISPS SOLAS STCW CMR',
    ],
    bonusProposals: [
      'Contenu local & sous-traitance nationale (ARSP RDC) dans les secteurs minier et pétrolier',
      'Procédure de réclamation gracieuse et contentieuse face à un avis de redressement fiscal',
      'Cartographie des délais de prescription légale et calendrier fiscal mensuel RDC',
    ],
    targetRoles: ['Juriste d’affaires / Avocat', 'Inspecteur fiscal / Douane', 'Responsable marchés publics', 'Assistant juridique', 'Dirigeant conforme'],
    standardsCovered: ['Actes Uniformes OHADA', 'Code général des impôts RDC', 'Code du travail RDC', 'Code des marchés publics RDC', 'ISPS / SOLAS / STCW'],
    tiers: [
      {
        id: 'f07_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'OHADA, création d’entreprise au GUCE & contrats commerciaux essentiels',
        durationLabel: '8 h',
        minStageOrder: 8,
        minStudySeconds: 60,
        unlockCooldownMinutes: 0,
        simulatorTool: 'word',
        summary: 'Comprendre la hiérarchie des normes, immatriculer une société au GUCE (RCCM, IdNat, NIF) et rédiger/relire un contrat commercial ou bail sans clause piège.',
        deepDiveSections: [
          {
            heading: 'Guichet Unique de Création d’Entreprise (GUCE) & OHADA',
            content: 'En RDC, le GUCE centralise les formalités de création (RCCM, Identification Nationale, NIF DGI, affiliation CNSS/INPP/ONEM). Choisissez la forme juridique adaptée (Établissement/EI, SARL, SAS, SA) selon la responsabilité des associés, le capital et les besoins de financement.',
            keyTip: 'Vérifiez toujours dans un contrat : objet précis, prix/devise, délais, pénalités, force majeure, résiliation et juridiction compétente.',
          },
          {
            heading: 'Propriété intellectuelle & confidentialité',
            content: 'Protégez marque, nom commercial, créations et code source par des clauses écrites de cession de droits et des accords de confidentialité (NDA) avant de partager un projet stratégique.',
            keyTip: 'Un contrat oral est un futur litige : documentez systématiquement les accords et avenants.',
          },
        ],
        practiceMission: {
          title: 'Rédiger un modèle de contrat commercial ou statuts SARL',
          instructions: [
            'Ouvrez Word Studio et chargez le modèle « Contrat / Acte OHADA ».',
            'Complétez les articles clés (objet, prix, délais, litiges) et vérifiez qu’aucune clause obligatoire ne manque.',
          ],
          deliverable: 'Projet de contrat commercial complet vérifié',
        },
        quiz: makeQuiz(
          'pole_droit_fiscalite_rdc',
          'Droit & Fiscalité RDC',
          'f07_t1',
          'Niveau A–D',
          'Quel organisme en RDC centralise le guichet de création et d’immatriculation formelle d’une entreprise (RCCM, IdNat, NIF) ?',
          ['Le GUCE (Guichet Unique de Création d’Entreprise)', 'Un réseau social', 'Une agence de publicité', 'La FIFA'],
          0,
          'Le GUCE permet de regrouper les démarches légales d’immatriculation d’entreprise en RDC.'
        ),
      },
      {
        id: 'f07_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Fiscalité RDC complète : Assiette, Contrôle, Recouvrement & Contentieux',
        durationLabel: '14 h',
        minStageOrder: 10,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'sage_erp',
        summary: 'Maîtriser les 4 piliers de l’administration fiscale (assiette, contrôle, recouvrement, contentieux) ainsi que TVA, IBP, IPR, impôts fonciers/mobiliers et DGRAD.',
        deepDiveSections: [
          {
            heading: 'Les 4 fonctions de la gestion fiscale',
            content: '(1) Assiette : identifier le contribuable et déterminer la base imposable. (2) Contrôle : recouper factures, journaux, balances, comptes bancaires et déclarations pour détecter anomalies ou fraude. (3) Recouvrement : suivre échéances, relances, mises en demeure, recouvrement amiable/forcé et échéanciers. (4) Contentieux : instruire réclamations motivées et respecter les garanties du contribuable.',
            keyTip: 'Toute vérification fiscale doit respecter la procédure légale écrite, les délais de réponse et le droit de défense.',
          },
          {
            heading: 'TVA, IBP, IPR & obligations sociales RDC',
            content: 'TVA normale 16 %, IBP sur bénéfices (vérifier taux/régime d’imposition des micro/petites/grandes entreprises à la date d’effet), IPR progressif retenu sur salaires, CNSS, ONEM, INPP. Distinguez les recettes fiscales (DGI) des recettes non fiscales/administratives (DGRAD) et droits de douane.',
            keyTip: 'Vérifiez toujours le texte légal et la loi de finances en vigueur avant d’appliquer un taux en situation réelle.',
          },
        ],
        practiceMission: {
          title: 'Contrôler une liasse TVA/IBP dans Sage / Fiscalité Lab',
          instructions: [
            'Dans Sage / ERP Lab, saisissez un jeu de factures ventes/achats et comparez la TVA collectée à la TVA récupérable.',
            'Documentez les pièces justificatives à vérifier en contrôle fiscal.',
          ],
          deliverable: 'Note d’assiette et de contrôle fiscal argumentée',
        },
        quiz: makeQuiz(
          'pole_droit_fiscalite_rdc',
          'Droit & Fiscalité RDC',
          'f07_t2',
          'Niveau E–J',
          'Parmi les 4 grandes fonctions fiscales, laquelle consiste à recouper factures, grands livres et déclarations pour vérifier la conformité ?',
          ['Le design graphique', 'Le contrôle fiscal', 'La publicité display', 'Le recrutement'],
          1,
          'Le contrôle fiscal vérifie l’exactitude des déclarations et pièces justificatives dans le respect des garanties légales.'
        ),
      },
      {
        id: 'f07_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Marchés publics RDC, institutions (IGF, Cour des comptes, OCC, ARSP) & Finances publiques',
        durationLabel: '14 h',
        minStageOrder: 12,
        minStudySeconds: 120,
        unlockCooldownMinutes: 40,
        simulatorTool: 'word',
        summary: 'Répondre et évaluer un appel d’offres conforme au Code des marchés publics, connaître les organes de contrôle de l’État et sécuriser l’exécution des avenants.',
        deepDiveSections: [
          {
            heading: 'Cycle d’un marché public conforme',
            content: 'Besoins & cahier des charges objectif → Dossier d’Appel d’Offres (DAO) → Publicité & égalité de traitement → Analyse technique/financière anonyme → Attribution motivée → Contrat → Suivi d’exécution/réception → Archivage et contrôle.',
            keyTip: 'Tout fractionnement artificiel de dépenses pour éviter un appel d’offres est une infraction grave.',
          },
          {
            heading: 'Institutions clés de régulation et contrôle (RDC)',
            content: 'OCC (contrôle qualité/conformité), ARSP (régulation de la sous-traitance), ARCA (assurances), BCC (banque centrale), IGF (Inspection générale des finances), Cour des comptes (contrôle juridictionnel des finances publiques), CPCC (normes comptables).',
            keyTip: 'Connaître exactement quel organe est compétent évite les rejets formels et accélère les dossiers.',
          },
        ],
        practiceMission: {
          title: 'Préparer une grille d’évaluation d’appel d’offres',
          instructions: [
            'Dans Word Studio, rédigez la structure d’un cahier des charges et la pondération technique/financière (70/30).',
          ],
          deliverable: 'Dossier d’analyse des offres structuré',
        },
        quiz: makeQuiz(
          'pole_droit_fiscalite_rdc',
          'Droit & Fiscalité RDC',
          'f07_t3',
          'Niveau K–P',
          'En RDC, quel principe fondamental doit guider l’évaluation des soumissionnaires dans un appel d’offres public ?',
          ['Le favoritisme familial', 'La transparence, la libre concurrence et l’égalité de traitement', 'La décision secrète sans critère écrit', 'L’absence de cahier des charges'],
          1,
          'Le Code des marchés publics impose transparence, concurrence ouverte et critères d’évaluation préalablement publiés.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 8 : MANAGEMENT, GRH, DIRECTION, ENTREPRENEURIAT & PROJETS
  // =========================================================================
  {
    id: 'pole_management_rh_projets',
    code: 'F08',
    title: 'Management, GRH, Entrepreneuriat, Stratégie & Gestion de Projets (PMBOK/Agile)',
    shortTitle: 'Management & PME',
    domainFamily: 'Direction, RH & Projets',
    description:
      'Tout pour créer, structurer et diriger une PME, une grande entreprise, une ONG (PNUD, UNICEF, BM, BAD, PAM, OIT, OIM) ou une administration : Business Plan, Business Model Canvas, validation d’idées, stratégie (SWOT/PESTEL/BCG), GRH complète, économie managériale, gestion de projets (Gantt, PMBOK, PRINCE2, Scrum/Agile), M&E et gestion du changement.',
    whyMerged:
      'Entrepreneuriat, conseil en gestion, management stratégique/opérationnel, GRH/paie, gestion de projets et économie managériale convergent vers une seule compétence : piloter des personnes, des budgets et des résultats.',
    requiredStageOrder: 7,
    helpsUnlockStageOrder: 11,
    primarySimulator: 'excel',
    mergedTopics: [
      'Entrepreneur',
      'Entrepreneuriat',
      'Développer un business plan avec Nada Soudi',
      'Entrepreneuriat avec Nada Soudi',
      'Nada Soudi',
      'Validation d’idées en entrepreneuriat',
      'Stratégie produit pour développer votre entreprise',
      'Business Model Canvas',
      'Business Strategy and Business Model innovation',
      'Mastering Business models : from creation to scaling-guide',
      'Mastering Platform Businesses',
      '10 skills required to succeed as an Entrepreneur',
      'How to become a Proactive Entrepreneur with your sixth sense',
      'Create your own business : the secure path',
      'Become an Entrepreneur the secure path',
      'How to start business while working',
      'How to start a profitable consulting business',
      'How to start a profitable coaching business',
      'Consultant en gestion IBM',
      'Gestion Stratégique des technologies',
      'Fondamentals of Product Management',
      'Mastering Product Management : From Vision to Growth',
      'Fondamentals of BPO (Business Process Outsourcing)',
      'Business Process Management',
      'Transmission et succession d’entreprise',
      'Restructuration d’entreprise',
      'Gestion d’une PME',
      'Sciences in business administration',
      'Business Analyst',
      'École de commerce',
      'RH',
      'GRH',
      'Human Capital Management',
      'Recrutement',
      'Sélection des candidats',
      'Élaboration des fiches de poste',
      'Gestion administrative du personnel',
      'Gestion de la paie',
      'Calcul des rémunérations',
      'Évaluation des employés',
      'Gestion des compétences',
      'GPEC',
      'Formation professionnelle',
      'Gestion des carrières',
      'Motivation du personnel',
      'Gestion disciplinaire',
      'Dialogue social',
      'Gestion des conflits sociaux',
      'Gestion des absences et congés',
      'Santé et sécurité au travail',
      'Mastering global HR Management',
      'Management stratégique et opérationnel',
      'Management par objectifs',
      'Management de la qualité',
      'Culture organisationnelle',
      'Gouvernance d’entreprise',
      'Corporate Governance',
      'Élaboration des procédures et organigrammes',
      'Gestion du changement',
      'Change management',
      'Gestion des crises',
      'Emergency management',
      'Leadership in emergency management',
      'Event management',
      'How to Thrive in a VUCA work environment',
      'Gestion de projets',
      'PMBOK',
      'PRINCE2',
      'Scrum',
      'Méthodes Agile',
      'Diagramme de Gantt',
      'Cahier des charges',
      'Suivi et évaluation (M&E)',
      'PNUD UNICEF Banque mondiale BAD PAM OIT OIM',
      'Gestion des subventions et propositions de financement',
      'Économie managériale : théorie des coûts, monopole et concurrence parfaite, optimisation',
      'Statistiques descriptives probabilités mathématiques financières',
      'SWOT PESTEL Matrice BCG',
      'Méthodologie de recherche scientifique et enquêtes',
      'Sustainability Management ESG',
      'Ancienneté',
      'Expérience',
      'Expérience professionnelle',
      'Formation d’expérience',
      'La contribution',
      'L’impact',
      'Bien fixer les objectifs',
      'Effective time management skills',
      'Business productivity training course',
      'New manager success system',
      'Want to grow with google managers',
      'Projet',
      'Meilleur Projet',
      'Projet tutoriel',
      'Pratique professionnelle',
      'Stage observation et professionnel',
      'Bénévole',
    ],
    bonusProposals: [
      'Gouvernance ONG & redevabilité bailleurs (cadre logique, indicateurs M&E)',
      'Économie d’entreprise RDC : tarification en contexte d’inflation et multi-devises',
      'Plans de continuité d’activité (PCA) pour PME face aux coupures énergie/réseau',
    ],
    targetRoles: ['DG / DGR / Manager', 'Chef de projet / M&E', 'DRH', 'Entrepreneur / Fondateur PME', 'Consultant en organisation'],
    standardsCovered: ['PMBOK', 'PRINCE2', 'Scrum Guide', 'ISO 9001', 'ESG / ODD'],
    tiers: [
      {
        id: 'f08_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Validation d’idée, Business Model Canvas & économie managériale',
        durationLabel: '8 h',
        minStageOrder: 7,
        minStudySeconds: 60,
        unlockCooldownMinutes: 0,
        simulatorTool: 'excel',
        summary: 'Valider un besoin réel avant de dépenser, structurer les 9 blocs du Business Model Canvas et maîtriser coûts fixes/variables, monopole et concurrence.',
        deepDiveSections: [
          {
            heading: 'Économie managériale : coûts & structures de marché',
            content: 'Distinguez coûts fixes (loyer, salaires fixes) et coûts variables (matières, commissions). Le seuil de rentabilité = Coûts Fixes / Taux de marge sur coût variable. En concurrence parfaite l’entreprise subit le prix ; en monopole ou différenciation forte elle dispose d’un pouvoir de prix.',
            keyTip: 'Ne lancez pas un gros stock avant d’avoir validé 10 à 20 précommandes payées ou lettres d’intention.',
          },
          {
            heading: 'SWOT, PESTEL & Matrice BCG',
            content: 'Croisez diagnostic interne (Forces/Faiblesses) et externe (Opportunités/Menaces). PESTEL cartographie les risques Politiques, Économiques, Sociaux, Technologiques, Environnementaux et Légaux.',
            keyTip: 'Transformez chaque faiblesse critique en objectif SMART avec responsable et date butoir.',
          },
        ],
        practiceMission: {
          title: 'Modéliser les coûts et le seuil de rentabilité',
          instructions: [
            'Dans Excel Studio, ouvrez la feuille « Budget ».',
            'Testez plusieurs scénarios de prix de vente et volumes pour identifier le point mort mensuel.',
          ],
          deliverable: 'Modèle de seuil de rentabilité chiffré',
        },
        quiz: makeQuiz(
          'pole_management_rh_projets',
          'Management & PME',
          'f08_t1',
          'Niveau A–D',
          'Quelle analyse examine les facteurs externes Politique, Économique, Social, Technologique, Environnemental et Légal ?',
          ['Le lettrage comptable', 'L’analyse PESTEL', 'Le graphique circulaire', 'La mise en page Word'],
          1,
          'PESTEL structure la veille macro-environnementale avant tout lancement stratégique.'
        ),
      },
      {
        id: 'f08_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'GRH complète, recrutement structuré, motivation & dialogue social',
        durationLabel: '12 h',
        minStageOrder: 9,
        minStudySeconds: 90,
        unlockCooldownMinutes: 25,
        simulatorTool: 'word',
        summary: 'Écrire des fiches de poste claires, recruter sans biais, gérer la paie/absences/congés, évaluer équitablement et prévenir les conflits sociaux.',
        deepDiveSections: [
          {
            heading: 'Recrutement objectif & onboarding 30-60-90 jours',
            content: 'Évaluez chaque candidat sur la même grille liée au poste (méthode STAR : Situation, Tâche, Action, Résultat). Un bon onboarding 30-60-90 jours réduit fortement les démissions précoces.',
            keyTip: 'Félicitez en public, recadrez en privé sur des faits observables et jamais sur la personne.',
          },
          {
            heading: 'Droit disciplinaire, sécurité au travail & GPEC',
            content: 'Respectez scrupuleusement le règlement intérieur, le contradictoire et les délais légaux avant toute sanction. Anticipez les compétences critiques de demain grâce à la GPEC.',
            keyTip: 'Documentez par écrit les entretiens d’évaluation et plans d’amélioration.',
          },
        ],
        practiceMission: {
          title: 'Rédiger une fiche de poste et grille d’entretien',
          instructions: [
            'Dans Word Studio, bâtissez une fiche de poste complète (missions, KPI, prérequis, rattachement).',
            'Ajoutez 4 questions comportementales avec critères de notation de 1 à 5.',
          ],
          deliverable: 'Kit de recrutement structuré',
        },
        quiz: makeQuiz(
          'pole_management_rh_projets',
          'Management & PME',
          'f08_t2',
          'Niveau E–J',
          'Dans un entretien structuré, que signifie la méthode STAR ?',
          ['Salaire, Temps, Âge, Région', 'Situation, Tâche, Action, Résultat', 'Stratégie, Taxe, Audit, Risque', 'Service, Transport, Achat, Réception'],
          1,
          'STAR permet d’obtenir des preuves concrètes de comportements passés plutôt que des promesses vagues.'
        ),
      },
      {
        id: 'f08_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Gestion de Projets (PMBOK, PRINCE2, Agile/Scrum, Gantt) & M&E ONG',
        durationLabel: '14 h',
        minStageOrder: 11,
        minStudySeconds: 120,
        unlockCooldownMinutes: 40,
        simulatorTool: 'excel',
        summary: 'Arbitrer triangle Coût–Délai–Qualité, identifier le chemin critique, animer des sprints Scrum et rédiger des propositions de subvention / rapports M&E (PNUD/UNICEF/BM/BAD).',
        deepDiveSections: [
          {
            heading: 'Prédictif (PMBOK/PRINCE2) vs Agile (Scrum)',
            content: 'Utilisez le prédictif quand le périmètre est fixe et normé (construction, audit). Utilisez Agile/Scrum (sprints de 2 semaines, Product Backlog, Daily, Sprint Review, Rétrospective) quand l’incertitude est forte (logiciel, innovation).',
            keyTip: 'Protégez le chemin critique : un retard d’un jour sur une tâche critique décale toute la livraison finale.',
          },
          {
            heading: 'Suivi & Évaluation (M&E) et redevabilité bailleurs',
            content: 'Distinguez Intrants (ressources) → Activités → Extrants (outputs immédiats) → Effets (outcomes) → Impact durable. Chaque indicateur doit avoir une valeur de référence (baseline), une cible et une source de vérification.',
            keyTip: 'Les bailleurs financent des résultats mesurables et auditables, jamais des intentions générales.',
          },
        ],
        practiceMission: {
          title: 'Planifier un mini-Gantt et budget M&E',
          instructions: [
            'Dans Excel Studio, structurez 6 tâches avec dates, responsables, budget et statut d’avancement.',
          ],
          deliverable: 'Chronogramme de projet et cadre logique M&E',
        },
        quiz: makeQuiz(
          'pole_management_rh_projets',
          'Management & PME',
          'f08_t3',
          'Niveau K–P',
          'En suivi-évaluation (M&E) d’un projet ONG ou bailleur, quelle est la différence entre un « extrant » (output) et un « effet » (outcome) ?',
          ['Ce sont deux synonymes', 'L’extrant est le livrable direct produit (ex. 500 personnes formées) ; l’effet est le changement concret observé ensuite (ex. 60 % trouvent un emploi)', 'L’extrant est le budget', 'L’effet est uniquement la photo'],
          1,
          'Distinguer activités, extrants, effets et impact rend les rapports de projet rigoureux et convaincants.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 9 : COMMERCIAL, VENTE B2B, SUPPLY CHAIN, IMMOBILIER & SECTEURS RDC
  // =========================================================================
  {
    id: 'pole_commerce_supply_secteurs',
    code: 'F09',
    title: 'Vente B2B, Supply Chain, Immobilier, Import-Export & Grands Secteurs (Mines/Aéro/Retail)',
    shortTitle: 'Vente, Supply & Secteurs',
    domainFamily: 'Commerce, Logistique & Opérations',
    description:
      'Maîtriser la prospection, la vente B2B/technologique, le closing, le service client/SAV, la Supply Chain & douanes (Incoterms, CMR, ISPS, stocks, entrepôts), la gestion locative et négociation immobilière, les supermarchés/distribution, les télécoms, les mines/pétrole (Gécamines, Kamoa, TFM, Kibali, Perenco) et les services aéroportuaires (RVA).',
    whyMerged:
      'Toutes ces fonctions opèrent sur la chaîne physique et commerciale : acheter, transporter, stocker, vendre, négocier, livrer et fidéliser dans des secteurs réels exigeants.',
    requiredStageOrder: 8,
    helpsUnlockStageOrder: 12,
    primarySimulator: 'excel',
    mergedTopics: [
      'B2B (Business-to-Business)',
      'Principes de la vente et du marketing B2B',
      'Business development & sales mastery for B2B Businesses',
      'The Ultimate Sales Training BluePrint',
      'Mastering inside sales',
      'Asking great sales questions that close deals',
      'Principe de la vente de technologies',
      'Fondamentaux de la vente de technologies et de logiciels',
      'Prospection commerciale avec Technique de vente',
      'Négociation commerciale',
      'Gestion de la relation client CRM',
      'Fidélisation de la clientèle',
      'Service après-vente',
      'Gestion des réclamations',
      'Compétences efficaces en service client',
      'Service client secrétariat d’accueil',
      'Techniques de merchandising',
      'Gestion des magasins points de vente supermarchés',
      'Gestion des caisses inventaires promotions',
      'Supply Chain Management',
      'Procurement Management',
      'Comprehensive Guide to Ethical Supply Chain Management',
      'Gestion des achats approvisionnements fournisseurs',
      'Gestion des stocks entrepôts ruptures',
      'Transport et distribution',
      'Transit et dédouanement',
      'Incoterms',
      'CMR',
      'Code ISPS',
      'SOLAS',
      'STCW',
      'International Business',
      'International Trade',
      'Global Supply Chain Management',
      'Gestion de biens locatifs',
      'Gestion immobilière',
      'Négociation immobilière',
      'Administration des biens',
      'Analyse de rentabilité immobilière',
      'Mines pétrole et industries : Gécamines Kamoa Copper Tenke Fungurume Kibali Gold Mine Perenco RDC',
      'Gestion industrielle et reporting de production',
      'Distribution pharmaceutique',
      'Régie des voies aériennes RVA et services aéroportuaires',
      'Gestion du fret aérien bagages passagers sûreté',
      'Normes ISO 9001 ISO 14001 ISO 45001',
      'Santé et sécurité au travail prévention accidents sécurité portuaire',
      'Plans d’urgence et gestion environnementale',
      'Traçabilité des produits et marchandises',
    ],
    bonusProposals: [
      'Gestion de la chaîne du froid (distribution pharmaceutique & agroalimentaire)',
      'Souveraineté logistique RDC : corridors Matadi, Lobito, Dar es Salaam et Mombasa',
      'KPI QHSE pour sous-traitants miniers et pétroliers',
    ],
    targetRoles: ['Directeur commercial (CCO)', 'Key Account Manager B2B', 'Responsable Supply Chain', 'Gestionnaire immobilier', 'Agent fret / QHSE'],
    standardsCovered: ['Incoterms 2020', 'ISO 9001 / 14001 / 45001', 'CMR / ISPS / SOLAS / STCW'],
    tiers: [
      {
        id: 'f09_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Prospection, vente B2B/Tech, questions qui concluent & service client',
        durationLabel: '8 h',
        minStageOrder: 8,
        minStudySeconds: 60,
        unlockCooldownMinutes: 0,
        simulatorTool: 'interview_leadership',
        summary: 'Qualifier un prospect (BANT/SPIN), vendre la valeur plutôt que le prix, traiter les objections et transformer une réclamation en fidélité.',
        deepDiveSections: [
          {
            heading: 'Vendre par les questions (méthode SPIN)',
            content: 'Posez dans l’ordre des questions de Situation, de Problème, d’Implication (combien coûte l’inaction ?) et de Need-Payoff (quel gain si c’est résolu ?). Le client se convainc lui-même quand il chiffre sa propre perte.',
            keyTip: 'Ne présentez jamais votre catalogue avant d’avoir identifié le vrai problème prioritaire du décideur.',
          },
          {
            heading: 'Service client & rétention retail/télécoms',
            content: 'Face à un client mécontent : Écouter sans couper → Reformuler & reconnaître le désagrément → Proposer une solution concrète et un délai ferme → Assurer le suivi.',
            keyTip: 'Mesurez le taux de résolution au premier contact (FCR) et le NPS.',
          },
        ],
        practiceMission: {
          title: 'Préparer un script d’appel et traitement d’objection « c’est trop cher »',
          instructions: [
            'Dans Word Studio ou le Simulateur Entretien/Leadership, rédigez votre réponse en recentrant sur le coût de l’inaction et le ROI.',
          ],
          deliverable: 'Argumentaire commercial B2B + fiche de traitement d’objections',
        },
        quiz: makeQuiz(
          'pole_commerce_supply_secteurs',
          'Vente, Supply & Secteurs',
          'f09_t1',
          'Niveau A–D',
          'Lorsqu’un client B2B répond « Votre solution est trop chère », quelle est la réaction la plus professionnelle ?',
          ['Baisser immédiatement le prix de 50 %', 'Explorer sa référence de comparaison et démontrer le retour sur investissement / coût de l’inaction', 'Couper l’appel', 'Critiquer ses finances'],
          1,
          'Le prix s’évalue toujours par rapport à la valeur créée et au risque évité.'
        ),
      },
      {
        id: 'f09_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Achats, stocks, Supply Chain, Incoterms 2020 & normes QHSE',
        durationLabel: '12 h',
        minStageOrder: 10,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'excel',
        summary: 'Éviter les ruptures comme le surstockage (EOQ, stock de sécurité), maîtriser les Incoterms (EXW, FOB, CIF, DDP), la traçabilité et les normes ISO 9001/14001/45001.',
        deepDiveSections: [
          {
            heading: 'Incoterms & partage des risques internationaux',
            content: 'EXW = tout aux risques/frais de l’acheteur dès l’usine. FOB = vendeur charge la marchandise à bord au port d’embarquement. CIF = vendeur paie fret + assurance jusqu’au port d’arrivée. DDP = livré droits acquittés chez l’acheteur.',
            keyTip: 'Précisez toujours l’Incoterm, le lieu exact ET l’édition (« CIF Matadi Incoterms 2020 »).',
          },
          {
            heading: 'QHSE : Qualité (9001), Environnement (14001), Sécurité (45001)',
            content: 'Dans les mines, le pétrole, les ports (ISPS) ou les aéroports (RVA), la tolérance zéro incident exige EPI, procédures écrites, causeries sécurité et plans d’urgence testés.',
            keyTip: 'Un gain de productivité qui compromet une vie humaine est un échec opérationnel total.',
          },
        ],
        practiceMission: {
          title: 'Calculer un coût rendu CIF et un stock de sécurité',
          instructions: [
            'Dans Excel Studio, simulez une commande import et calculez le point de commande (demande × délai + stock de sécurité).',
          ],
          deliverable: 'Tableau Supply Chain & coût rendu vérifié',
        },
        quiz: makeQuiz(
          'pole_commerce_supply_secteurs',
          'Vente, Supply & Secteurs',
          'f09_t2',
          'Niveau E–J',
          'Dans l’Incoterm CIF (Cost, Insurance and Freight), que prend en charge le vendeur jusqu’au port de destination ?',
          ['Uniquement l’emballage en usine', 'Le coût des marchandises, le fret principal et l’assurance transport minimale', 'Les salaires des employés du magasin client', 'La TVA de revente locale'],
          1,
          'CIF inclut le coût marchandise, le fret maritime et l’assurance minimale jusqu’au port convenu.'
        ),
      },
      {
        id: 'f09_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Gestion immobilière, grands secteurs RDC (Mines/Télécoms/RVA/Pharma)',
        durationLabel: '12 h',
        minStageOrder: 12,
        minStudySeconds: 90,
        unlockCooldownMinutes: 40,
        simulatorTool: 'excel',
        summary: 'Évaluer la rentabilité nette d’un bien locatif, piloter les opérations multi-sites (supermarchés, télécoms, pharma, fret aérien, extraction industrielle) et sécuriser les contrats fournisseurs.',
        deepDiveSections: [
          {
            heading: 'Rentabilité locative nette & négociation immobilière',
            content: 'Rendement net = (Loyers annuels encaissés − charges non récupérables − taxe foncière − vacance locative − entretien) / Prix d’acquisition total (avec frais de mutation et travaux).',
            keyTip: 'Avant toute signature immobilière, vérifiez systématiquement les titres de propriété, bornage et charges en cours.',
          },
          {
            heading: 'Pilotage des secteurs stratégiques RDC',
            content: 'Mines/pétrole (reporting production, maintenance, contenu local), Télécoms (distribution, ARPU, churn, réclamations), Pharma (lots, dates de péremption FEFO, chaîne du froid), Aéroportuaire (sûreté, créneaux, fret).',
            keyTip: 'En distribution pharmaceutique ou alimentaire, appliquez FEFO (First Expired, First Out) et non simplement FIFO.',
          },
        ],
        practiceMission: {
          title: 'Évaluer un investissement immobilier locatif',
          instructions: [
            'Dans Excel Studio, calculez le rendement brut, le rendement net et le délai de récupération d’un immeuble de rapport.',
          ],
          deliverable: 'Étude de rentabilité immobilière complète',
        },
        quiz: makeQuiz(
          'pole_commerce_supply_secteurs',
          'Vente, Supply & Secteurs',
          'f09_t3',
          'Niveau K–P',
          'Dans la gestion des stocks pharmaceutiques ou périssables, que signifie la méthode FEFO ?',
          ['First In, First Out', 'First Expired, First Out (premier périmé, premier sorti)', 'Fast Export, Fast Order', 'Fixed Equity, Fixed Option'],
          1,
          'FEFO minimise les pertes et protège la santé publique en sortant d’abord les lots dont la date d’expiration est la plus proche.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 10 : ADMINISTRATION, SECRÉTARIAT DE DIRECTION & CARRIÈRE / ENTRETIENS
  // =========================================================================
  {
    id: 'pole_admin_carriere_entretien',
    code: 'F10',
    title: 'Administration, Secrétariat de Direction, CV, Candidature & Entretien d’Embauche',
    shortTitle: 'Admin & Entretien',
    domainFamily: 'Carrière, Direction & Support',
    description:
      'Tout pour devenir un assistant administratif/de direction irréprochable (agenda, PV, notes, courrier, archivage, confidentialité, circuits de validation, appui DG/Chef de travaux/Professeur) ET réussir chaque candidature : CV, Lettre de motivation, LinkedIn, Job, et toutes les questions pièges d’entretien d’embauche.',
    whyMerged:
      'L’excellence administrative et la réussite des recrutements/entretiens partagent la maîtrise de l’écrit officiel, de l’organisation rigoureuse, de la confidentialité et de la présentation professionnelle de son impact.',
    requiredStageOrder: 4,
    helpsUnlockStageOrder: 10,
    primarySimulator: 'interview_leadership',
    mergedTopics: [
      'Gestion Administrative',
      'Administration et secrétariat de direction',
      'Secrétariat de direction',
      'Connaissances pour être un assistant administratif complet et performant',
      'Assistant',
      'Assistant commercial',
      'Assistant manager',
      'Assistant law',
      'Assistant d’administration',
      'Assistant de Projet',
      'Business Support',
      'Gestion d’agenda et rendez-vous',
      'Organisation des réunions',
      'Rédaction des procès-verbaux (PV)',
      'Rédaction des comptes rendus',
      'Rédaction des notes de service et notes administratives',
      'Rédaction des rapports',
      'Gestion du courrier entrant et sortant',
      'Classement et archivage physique et numérique',
      'Gestion documentaire',
      'Accueil physique et téléphonique',
      'Préparation des déplacements professionnels et missions',
      'Suivi des décisions de la direction et échéances',
      'Circuits de validation',
      'Confidentialité professionnelle',
      'Assister un Directeur général',
      'Gestion administrative des entreprises',
      'Curriculum Vitæ',
      'Lettre de Motivation',
      'Bien Candidater',
      'Meilleur Candidat',
      'Carrière',
      'Job',
      'Règle du travail',
      'Règle invisible des travails',
      'L’art de faire un bon entretien d’embauche',
      'Pourquoi vous et non quelqu’un d’autre',
      'Quels ont été vos impacts',
      'Quel était votre salaire',
      'Pourquoi avoir quitté l’autre entreprise',
      'Quels outils maîtrisez-vous',
      'Quels sont vos pires défauts',
      'Est-ce que vous avez d’autres entretiens en cours',
      'Certification',
      'Diplôme',
      'Compétence',
      'Feedback',
      'Discipline Ponctualité Rigueur Intégrité Honnêteté Respect hiérarchie',
      'Chef de groupe chef de promotion président coordinateur université',
      'Enseignant Professeur Chef de Travaux Professeur Ordinaire',
    ],
    bonusProposals: [
      'Simulateur d’optimisation CV compatible ATS (filtres automatiques recruteurs)',
      'Négociation salariale en RDC (brut, net, avantages transport/logement/santé)',
      'Protocole administratif et préséance lors de réceptions officielles',
    ],
    targetRoles: ['Assistant de Direction DG', 'Office Manager', 'Candidat / Cadre', 'Coordinateur universitaire', 'Chargé administratif'],
    standardsCovered: ['Rédaction administrative francophone', 'ISO 15489', 'Éthique & confidentialité'],
    tiers: [
      {
        id: 'f10_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Discipline, secrétariat d’accueil, courrier, archivage & rédaction administrative',
        durationLabel: '6 h',
        minStageOrder: 4,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'word',
        summary: 'Adopter les postures qui distinguent un professionnel fiable (ponctualité, rigueur, intégrité, discrétion) et rédiger courriers, notes de service et PV irréprochables.',
        deepDiveSections: [
          {
            heading: 'Les règles d’or du secrétariat de direction',
            content: 'Tenez un registre chrono du courrier entrant/sortant, préparez chaque réunion avec ordre du jour + dossier de décision 48 h avant, diffusez le relevé de décisions sous 24 h avec qui/quoi/quand et verrouillez les dossiers confidentiels.',
            keyTip: 'Ne dites jamais simplement « C’est en cours » à un DG : précisez l’étape exacte, le blocage éventuel et l’échéance ferme.',
          },
          {
            heading: 'Les règles invisibles du monde du travail',
            content: 'Fiabilité (faire ce qu’on dit dans les délais), clarté écrite, loyauté professionnelle, gestion calme de la pression, respect des circuits de validation et anticipation des besoins du supérieur.',
            keyTip: 'Prévenez d’un risque de retard AVANT l’échéance en apportant deux options de solution.',
          },
        ],
        practiceMission: {
          title: 'Rédiger une note de service officielle dans Word Studio',
          instructions: [
            'Ouvrez Word Studio, choisissez le gabarit « Note de service ».',
            'Rédigez objet, contexte, directives numérotées, date d’effet et signature hiérarchique.',
          ],
          deliverable: 'Note de service professionnelle prête à signer',
        },
        quiz: makeQuiz(
          'pole_admin_carriere_entretien',
          'Admin & Entretien',
          'f10_t1',
          'Niveau A–D',
          'Quel document synthétise rapidement les décisions prises en réunion, les responsables désignés et les dates d’échéance ?',
          ['Une publicité display', 'Le procès-verbal (PV) / relevé de décisions', 'La facture d’électricité', 'Un slogan Instagram'],
          1,
          'Le PV et le plan de suivi des décisions transforment une réunion en exécution traçable.'
        ),
      },
      {
        id: 'f10_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'CV à impact, Lettre de motivation ciblée & profil LinkedIn',
        durationLabel: '8 h',
        minStageOrder: 7,
        minStudySeconds: 60,
        unlockCooldownMinutes: 20,
        simulatorTool: 'word',
        summary: 'Remplacer les listes de tâches fades par des résultats chiffrés (Verbe d’action + Chiffre + Contexte) et adapter chaque candidature à l’offre.',
        deepDiveSections: [
          {
            heading: 'Passer d’un CV descriptif à un CV d’impact',
            content: 'N’écrivez pas « Gestion des factures ». Écrivez : « Traitement mensuel de 240 factures fournisseurs sous Sage avec réduction de 35 % des retards de paiement ». Gardez 1 à 2 pages max, police lisible, zéro faute d’orthographe et format PDF nommé Nom_Prenom_Poste.pdf.',
            keyTip: 'Adaptez les mots-clés exacts de l’offre pour franchir les filtres de lecture rapide (6 secondes) et logiciels ATS.',
          },
          {
            heading: 'Lettre de motivation en 3 paragraphes (Vous / Moi / Nous)',
            content: 'Paragraphe 1 (Vous) : montrer que vous comprenez le défi précis de l’entreprise. Paragraphe 2 (Moi) : 2 preuves chiffrées de votre capacité à le résoudre. Paragraphe 3 (Nous) : proposition concrète d’entretien.',
            keyTip: 'Évitez les lettres génériques copiées-collées commençant par « Madame, Monsieur, je suis très motivé… ».',
          },
        ],
        practiceMission: {
          title: 'Rédiger votre CV à impact dans Word Studio',
          instructions: [
            'Dans Word Studio, chargez le modèle « CV Professionnel à Impact ».',
            'Reformulez au moins 2 expériences avec des chiffres précis et exportez en .doc.',
          ],
          deliverable: 'CV orienté impact + Lettre de motivation',
        },
        quiz: makeQuiz(
          'pole_admin_carriere_entretien',
          'Admin & Entretien',
          'f10_t2',
          'Niveau E–J',
          'Quelle formulation est la plus convaincante sur un CV professionnel ?',
          ['Responsable des ventes dans le magasin', 'Augmentation du chiffre d’affaires de +22 % en 6 mois via relance WhatsApp structurée', 'J’aime bien travailler dur', 'Sérieux et dynamique'],
          1,
          'Les recruteurs retiennent en priorité les résultats concrets, mesurables et contextualisés.'
        ),
      },
      {
        id: 'f10_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Maîtriser les 7 questions clés de l’entretien d’embauche',
        durationLabel: '10 h',
        minStageOrder: 9,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'interview_leadership',
        summary: 'Répondre avec assurance, finesse stratégique et honnêteté à chaque question décisive du jury de recrutement grâce à notre simulateur interactif.',
        deepDiveSections: [
          {
            heading: 'Les 7 réponses structurées',
            content: '1) Pourquoi vous ? → alignement unique 3 preuves + besoin du poste. 2) Vos impacts ? → faits chiffrés avant/après. 3) Ancien salaire ? → fourchette marché + focus package global/valeur. 4) Pourquoi avoir quitté ? → jamais dénigrer l’ex-employeur ; parler de recherche de défi/croissance. 5) Outils maîtrisés ? → honnête + niveau réel + preuve pratique. 6) Pires défauts ? → un vrai défaut en cours d’amélioration + méthode corrective concrète. 7) Autres entretiens en cours ? → transparence stratégique valorisant votre profil sans arrogance.',
            keyTip: 'Préparez toujours 3 questions intelligentes à poser au recruteur en fin d’entretien (objectifs à 90 jours, critères de réussite, culture d’équipe).',
          },
        ],
        practiceMission: {
          title: 'Passer les 7 questions du Simulateur d’Entretien',
          instructions: [
            'Ouvrez le Simulateur Entretien & Leadership.',
            'Répondez à chacune des 7 questions clés, comparez avec la grille experte et améliorez votre score de structure.',
          ],
          deliverable: 'Simulation complète d’entretien réussie',
        },
        quiz: makeQuiz(
          'pole_admin_carriere_entretien',
          'Admin & Entretien',
          'f10_t3',
          'Niveau K–P',
          'En entretien d’embauche, quelle erreur faut-il absolument éviter en répondant à « Pourquoi avez-vous quitté votre ancien emploi ? »',
          ['Expliquer sereinement sa recherche d’évolution et de nouveaux défis', 'Critiquer violemment ou insulter son ancien patron et ses collègues', 'Parler de ses compétences acquises', 'Rester bref et positif'],
          1,
          'Dénigrer un ancien employeur fait craindre au recruteur que vous teniez le même discours à son sujet plus tard.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 11 : ART ORATOIRE, LANGUES, INFLUENCE, MÉTHODE & LEADERSHIP
  // =========================================================================
  {
    id: 'pole_eloquence_langues_leadership',
    code: 'F11',
    title: 'Français, Anglais, Art Oratoire, Négociation, Psychologie & Leadership',
    shortTitle: 'Langues & Leadership',
    domainFamily: 'Communication, Langues & Influence',
    description:
      'Maîtriser le français et l’anglais professionnels, l’art d’apprendre rapidement, l’art de comprendre/enseigner/former, l’art de poser des questions (Qui/Quoi/Où/Quand/Comment/Pourquoi), l’art oratoire sans notes, le charisme et non-verbal, le storytelling, la persuasion, la diplomatie tactique (dire la vérité avec tact sans nuire), le leadership transformationnel, la psychologie et l’analyse critique du pouvoir (démocratie, dictature, propagande, populisme).',
    whyMerged:
      'Langues, communication orale/écrite, pédagogie, questionnement socratique, persuasion, leadership, psychologie sociale et décryptage des discours politiques forment l’arsenal intellectuel et relationnel du dirigeant moderne.',
    requiredStageOrder: 2,
    helpsUnlockStageOrder: 9,
    primarySimulator: 'interview_leadership',
    mergedTopics: [
      'Français',
      'Expression écrite française',
      'Expression orale française',
      'Rédaction professionnelle',
      'Correspondance commerciale',
      'Anglais',
      'Anglais professionnel',
      'Anglais des affaires',
      'Lecture de documents professionnels en anglais',
      'Rédaction de courriels en anglais',
      'L’art d’apprendre rapidement',
      'L’art de tout connaître',
      'L’art de comprendre',
      'L’art d’enseigner',
      'L’art de former',
      'L’art de bien parler',
      'L’art oratoire (L’orateur)',
      'Master Note-Free Speaking : Engage & Captivate Audiences',
      'Comprendre les essentiels de la communication et de la prise de parole en public',
      'Charismatique',
      'Mastering leadership through body language & non-verbal cues',
      'Leadership',
      'Best leadership & Management Training',
      'Corporate Leadership and people management',
      'Transformationale leadership',
      'Day-to-day leadership that gets results',
      'Motivate people to achieve',
      'Communication interpersonnelle institutionnelle interne externe',
      'Communication de crise',
      'Écoute active',
      'Networking',
      'Personal Business Networking Skills',
      'Bien convaincre',
      'The art of persuasion',
      'Mastering Business Storytelling',
      'Mastering conflict resolution',
      'Mastering Advanced stakeholder management',
      'L’art de bien mentir mais dans le bon (tact diplomatique et confidentialité)',
      'Négociation',
      'Bien poser des questions',
      'Expert en question',
      'Pourquoi Comment Parce que Quoi Qui Où',
      'Esprit critique et pensée analytique',
      'Intelligence émotionnelle',
      'Gestion du stress',
      'Adaptabilité résilience',
      'Science en psychologie',
      'La démocratie',
      'La dictature',
      'Propagande politique et techniques d’influence',
      'Le populisme',
      'Les invisibles',
      'Président de la République Gouverneur Maire de la ville',
      'Dirigeant Ancien Dirigeant futur dirigeant',
      'Médias et communication',
    ],
    bonusProposals: [
      'Détection des biais cognitifs (confirmation, ancrage, effet de halo) dans les décisions',
      'Communication interculturelle pour affaires RDC–Europe–Asie–Amérique',
      'Préparation aux conférences de presse et interviews médiatiques hostiles',
    ],
    targetRoles: ['Orateur / Formateur', 'Dirigeant / Politique', 'Négociateur / Diplomate', 'Enseignant / Professeur', 'Manager d’équipe'],
    standardsCovered: ['CECRL Langues (A1–C1)', 'Rhétorique & Pensée critique', 'Éthique de communication'],
    tiers: [
      {
        id: 'f11_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'L’art d’apprendre vite, poser les bonnes questions (QQOQCCP) & langues pro',
        durationLabel: '6 h',
        minStageOrder: 2,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'interview_leadership',
        summary: 'Mémoriser durablement (répétition espacée, technique Feynman), interroger la réalité avec méthode et renforcer français/anglais d’affaires.',
        deepDiveSections: [
          {
            heading: 'Technique Feynman : apprendre en expliquant simplement',
            content: 'Pour vérifier que vous comprenez vraiment un sujet, expliquez-le en français simple comme à un élève de 12 ans. Là où vous bloquez ou utilisez du jargon flou se trouve exactement ce qu’il faut retravailler.',
            keyTip: 'Combinez rappel actif (se tester sans regarder) + répétition espacée (J+1, J+3, J+7, J+21) pour une rétention ×3.',
          },
          {
            heading: 'La matrice du questionnement (QQOQCCP)',
            content: 'Avant d’agir ou de croire une rumeur, demandez : Qui ? Quoi ? Où ? Quand ? Comment ? Combien ? Pourquoi ? Puis creusez jusqu’aux causes racines avec la méthode des « 5 Pourquoi ».',
            keyTip: 'Celui qui pose la meilleure question dirige souvent la qualité de la décision.',
          },
        ],
        practiceMission: {
          title: 'Pratiquer une présentation claire sans jargon',
          instructions: [
            'Dans le Simulateur Entretien & Leadership, testez l’exercice « Discours structuré & minuteur sans notes ».',
          ],
          deliverable: 'Pitch d’une minute clair et mémorable',
        },
        quiz: makeQuiz(
          'pole_eloquence_langues_leadership',
          'Langues & Leadership',
          'f11_t1',
          'Niveau A–D',
          'Quelle méthode consiste à réexpliquer une notion complexe avec des mots très simples pour repérer instantanément ses lacunes ?',
          ['La lecture passive en boucle', 'La technique Feynman', 'Copier sans comprendre', 'Apprendre uniquement la veille de l’examen'],
          1,
          'La technique Feynman force la clarification réelle des mécanismes au lieu de l’illusion de compétence.'
        ),
      },
      {
        id: 'f11_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Art oratoire sans notes, charisme, non-verbal & art d’enseigner/former',
        durationLabel: '10 h',
        minStageOrder: 6,
        minStudySeconds: 90,
        unlockCooldownMinutes: 25,
        simulatorTool: 'interview_leadership',
        summary: 'Captiver un auditoire par la voix, les silences et la posture ; structurer une formation mémorable et convaincre avec tact.',
        deepDiveSections: [
          {
            heading: 'Structure d’un discours sans notes (3 actes)',
            content: '1) Accroche (anecdote, question forte ou chiffre choc). 2) Trois points clés illustrés chacun par un exemple vécu. 3) Appel à l’action mémorable et silence final d’une seconde.',
            keyTip: 'Un silence maîtrisé de 2 secondes avant une idée forte a plus de poids qu’une phrase criée.',
          },
          {
            heading: 'Tact diplomatique, négociation & « protéger sans tromper »',
            content: 'En négociation et en diplomatie, la franchise brutale braque tandis que le mensonge destructeur ruine la confiance à vie. Maîtrisez la retenue stratégique, la formulation positive, la protection du secret professionnel et le recadrage des attentes sans jamais falsifier les faits critiques.',
            keyTip: 'Préparez toujours votre BATNA (meilleure solution de rechange) avant d’entrer en négociation.',
          },
        ],
        practiceMission: {
          title: 'Chronométrer un exposé sans notes de 2 minutes',
          instructions: [
            'Lancez le minuteur dans le Simulateur Entretien & Leadership et structurez vos 3 idées clés.',
          ],
          deliverable: 'Plan de discours en 3 actes + retour chronométré',
        },
        quiz: makeQuiz(
          'pole_eloquence_langues_leadership',
          'Langues & Leadership',
          'f11_t2',
          'Niveau E–J',
          'En négociation, que désigne l’acronyme BATNA (ou MESORE en français) ?',
          ['Le montant maximum de TVA', 'Votre meilleure alternative si la négociation échoue', 'La durée du contrat', 'Le salaire du secrétaire'],
          1,
          'Connaître son BATNA empêche d’accepter un mauvais accord sous pression.'
        ),
      },
      {
        id: 'f11_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Psychologie, décryptage politique (Démocratie/Dictature/Populisme) & Leadership',
        durationLabel: '12 h',
        minStageOrder: 10,
        minStudySeconds: 90,
        unlockCooldownMinutes: 35,
        simulatorTool: 'interview_leadership',
        summary: 'Comprendre les mécanismes psychologiques de l’influence, distinguer démocratie, autoritarisme et populisme, et exercer un leadership éthique et mobilisateur.',
        deepDiveSections: [
          {
            heading: 'Reconnaître la propagande & le populisme',
            content: 'Repérez les leviers classiques : simplification binaire (« nous les purs » contre « eux les ennemis »), peur fabriquée, généralisation abusive, répétition émotionnelle et attaque de la personne (ad hominem) plutôt que des arguments.',
            keyTip: 'Face à tout discours émotionnel intense, demandez : « Quel fait vérifiable et mesurable soutient cette affirmation ? »',
          },
          {
            heading: 'Démocratie, État de droit & leadership de service',
            content: 'La démocratie repose sur la séparation des pouvoirs, des contre-pouvoirs indépendants, la liberté de la presse et la reddition des comptes. Un grand leader (entreprise ou État) bâtit des institutions qui fonctionnent même après lui.',
            keyTip: 'Écoutez aussi « les invisibles » (employés de terrain, usagers modestes) : ils voient les dysfonctionnements bien avant la salle de conseil.',
          },
        ],
        practiceMission: {
          title: 'Analyser une situation de crise VUCA et choisir sa posture de leader',
          instructions: [
            'Dans le Simulateur Entretien & Leadership, résolvez le scénario de décision éthique et gestion de crise.',
          ],
          deliverable: 'Note de décision de leadership responsable',
        },
        quiz: makeQuiz(
          'pole_eloquence_langues_leadership',
          'Langues & Leadership',
          'f11_t3',
          'Niveau K–P',
          'Quel indice révèle le plus fréquemment un discours populiste ou de propagande ?',
          ['La présentation nuancée de données vérifiables et de limites', 'La division binaire simpliste (« nous » contre « eux ») et l’appel à la peur plutôt qu’aux faits', 'La citation de sources contradictoires', 'L’ouverture au débat contradictoire'],
          1,
          'La pensée critique consiste à vérifier les faits, détecter les boucs émissaires et refuser les réponses simplistes aux problèmes complexes.'
        ),
      },
    ],
  },

  // =========================================================================
  // PÔLE 12 : SPIRITUALITÉ, BIBLE INTÉGRALE (PARCOURS CHRÉTIEN) & SAGESSE
  // =========================================================================
  {
    id: 'pole_bible_spiritualite',
    code: 'F12',
    title: 'Bible Intégrale (Ancien & Nouveau Testament), Spiritualité & Pouvoir de la Parole',
    shortTitle: 'Bible & Spiritualité',
    domainFamily: 'Culture, Éthique & Spiritualité',
    description:
      'Parcours d’étude approfondi, respectueux et complet pour les chrétiens qui souhaitent étudier toute la Bible en détail (des origines à l’Apocalypse : Pentateuque, Livres historiques, Poétiques/Sagesse, Prophètes, Évangiles, Actes, Épîtres & Apocalypse), ainsi que la spiritualité, la croyance, le pouvoir constructif de la parole et l’éthique de vie.',
    whyMerged:
      'L’étude biblique détaillée, la réflexion spirituelle, la compréhension de la croyance et la maîtrise morale de la parole forment un ensemble cohérent de culture intérieure, d’espérance et de discernement.',
    requiredStageOrder: 1,
    helpsUnlockStageOrder: 5,
    primarySimulator: 'word',
    mergedTopics: [
      'Bible (Pour les Chrétiens : tout apprendre en détail)',
      'Ancien Testament',
      'Nouveau Testament',
      'La spiritualité',
      'Le pouvoir de la parole',
      'La Croyance',
      'Éthique des affaires et intégrité',
    ],
    bonusProposals: [
      'Méthode d’étude biblique inductive (Observation → Interprétation → Application)',
      'Géographie et chronologie historique du Proche-Orient biblique',
      'Leadership serviteur inspiré des textes de sagesse (Proverbes, Évangiles)',
    ],
    targetRoles: ['Étudiant biblique', 'Animateur / Enseignant', 'Leader éthique', 'Citoyen engagé'],
    standardsCovered: ['Méthode inductive d’étude textuelle', 'Respect de la liberté de conscience'],
    tiers: [
      {
        id: 'f12_t1',
        order: 1,
        levelCode: 'A–D',
        levelLabel: 'Initiation',
        title: 'Vue d’ensemble des 66 livres & méthode d’étude (Observation / Contexte)',
        durationLabel: '8 h',
        minStageOrder: 1,
        minStudySeconds: 45,
        unlockCooldownMinutes: 0,
        simulatorTool: 'word',
        summary: 'Se repérer dans la structure de la Bible (Ancien Testament : 39 livres ; Nouveau Testament : 27 livres dans le canon protestant ; 73 dans le canon catholique) et lire chaque passage dans son contexte.',
        deepDiveSections: [
          {
            heading: 'Architecture complète de la Bibliothèque biblique',
            content: 'Ancien Testament : Pentateuque (Genèse à Deutéronome, 5), Livres historiques (Josué à Esther, 12), Livres poétiques et de sagesse (Job à Cantique, 5), Grands Prophètes (Ésaïe à Daniel, 5) et Petits Prophètes (Osée à Malachie, 12). Nouveau Testament : Évangiles (Matthieu, Marc, Luc, Jean, 4), Actes des Apôtres (1), Épîtres (Romains à Jude, 21) et Apocalypse (1).',
            keyTip: 'Ne lisez jamais un verset isolé : regardez toujours le chapitre entier, l’auteur, les destinataires et l’époque.',
          },
          {
            heading: 'Pouvoir constructif de la parole & éthique',
            content: 'Les textes de sagesse (Proverbes, Jacques) soulignent que la parole peut bâtir, encourager et apaiser ou au contraire blesser et diviser. La discipline verbale, la vérité et l’écoute patiente fondent la crédibilité spirituelle et sociale.',
            keyTip: 'Appliquez la triple grille : Est-ce vrai ? Est-ce utile ? Est-ce dit avec bienveillance ?',
          },
        ],
        practiceMission: {
          title: 'Rédiger une fiche d’étude inductive sur un passage au choix',
          instructions: [
            'Dans Word Studio, structurez votre fiche en 3 colonnes : 1) Ce que le texte dit (Observation), 2) Ce qu’il signifiait pour ses premiers lecteurs (Interprétation), 3) Action concrète aujourd’hui (Application).',
          ],
          deliverable: 'Fiche d’étude biblique inductive complète',
        },
        quiz: makeQuiz(
          'pole_bible_spiritualite',
          'Bible & Spiritualité',
          'f12_t1',
          'Niveau A–D',
          'Quels sont les cinq premiers livres de l’Ancien Testament appelés le Pentateuque (ou Torah) ?',
          ['Matthieu, Marc, Luc, Jean, Actes', 'Genèse, Exode, Lévitique, Nombres, Deutéronome', 'Psaumes, Proverbes, Ecclésiaste, Job, Cantique', 'Romains, Galates, Éphésiens, Philippiens, Colossiens'],
          1,
          'Le Pentateuque regroupe les 5 livres fondateurs : Genèse, Exode, Lévitique, Nombres et Deutéronome.'
        ),
      },
      {
        id: 'f12_t2',
        order: 2,
        levelCode: 'E–J',
        levelLabel: 'Intermédiaire',
        title: 'Ancien Testament en profondeur : Alliances, Sagesse (Psaumes/Proverbes) & Prophètes',
        durationLabel: '12 h',
        minStageOrder: 4,
        minStudySeconds: 90,
        unlockCooldownMinutes: 20,
        simulatorTool: 'word',
        summary: 'Parcourir les grandes alliances (Noé, Abraham, Moïse, David), l’histoire d’Israël, la poésie des Psaumes, la sagesse pratique des Proverbes et l’appel à la justice des Prophètes.',
        deepDiveSections: [
          {
            heading: 'Le fil conducteur des Alliances et de l’Histoire',
            content: 'Création et chute (Genèse 1–11) → Patriarches et promesse (Genèse 12–50) → Exode, Loi et Sinaï → Juges et Royauté (Saül, David, Salomon) → Division des royaumes, Exil à Babylone et Retour (Esdras, Néhémie).',
            keyTip: 'Les livres prophétiques appellent autant à la justice envers les faibles et les pauvres qu’à la fidélité spirituelle.',
          },
          {
            heading: 'Sagesse pratique & leadership moral',
            content: 'Les Proverbes offrent des principes concrets de travail diligent, d’honnêteté dans les balances commerciales, de prudence financière, de maîtrise de la colère et de choix des conseillers.',
            keyTip: 'Relisez 1 chapitre des Proverbes par jour (31 chapitres = 1 mois complet).',
          },
        ],
        practiceMission: {
          title: 'Synthétiser 5 principes d’intégrité tirés des Proverbes',
          instructions: [
            'Dans Word Studio, rédigez un parallèle entre 5 enseignements de sagesse biblique et l’éthique professionnelle moderne.',
          ],
          deliverable: 'Note de réflexion éthique et sagesse',
        },
        quiz: makeQuiz(
          'pole_bible_spiritualite',
          'Bible & Spiritualité',
          'f12_t2',
          'Niveau E–J',
          'Quel genre littéraire dominent les livres de Job, des Psaumes, des Proverbes, de l’Ecclésiaste et du Cantique des Cantiques ?',
          ['Les cartes géographiques', 'Les livres poétiques et de sagesse', 'Les journaux comptables', 'Les codes routiers'],
          1,
          'Ces cinq livres regroupent la prière poétique, la réflexion existentielle et la sagesse pratique.'
        ),
      },
      {
        id: 'f12_t3',
        order: 3,
        levelCode: 'K–P',
        levelLabel: 'Avancé',
        title: 'Nouveau Testament intégral : Évangiles, Actes, Épîtres & Apocalypse',
        durationLabel: '14 h',
        minStageOrder: 7,
        minStudySeconds: 90,
        unlockCooldownMinutes: 30,
        simulatorTool: 'word',
        summary: 'Comparer les quatre Évangiles (angles complémentaires), suivre la naissance de l’Église dans les Actes, maîtriser les thèmes des Épîtres et lire la symbolique de l’Apocalypse avec rigueur.',
        deepDiveSections: [
          {
            heading: 'Les 4 Évangiles et les Actes',
            content: 'Matthieu souligne Jésus comme Roi/Messie accomplissant les Écritures ; Marc met l’accent sur l’action et le service ; Luc sur la compassion universelle et l’histoire rigoureuse ; Jean sur la divinité du Verbe et la vie éternelle. Les Actes retracent l’expansion de l’Église primitive (Pentecôte, Pierre, Paul).',
            keyTip: 'Lire les 4 Évangiles en parallèle révèle la richesse et la cohérence des différents témoignages.',
          },
          {
            heading: 'Épîtres & lecture sobre de l’Apocalypse',
            content: 'Les Épîtres articulent doctrine (grâce, foi, espérance) et vie pratique (amour, pardon, unité, intégrité, service). L’Apocalypse utilise le langage symbolique apocalyptique pour encourager la persévérance face à l’épreuve.',
            keyTip: 'Gardez toujours l’équilibre entre étude sérieuse, humilité intellectuelle et amour concret du prochain.',
          },
        ],
        practiceMission: {
          title: 'Dresser le tableau comparatif des 4 Évangiles',
          instructions: [
            'Dans Word Studio, rédigez une synthèse comparative (auteur, public cible, thème central, verset repère) et une conclusion personnelle.',
          ],
          deliverable: 'Tableau synthétique du Nouveau Testament',
        },
        quiz: makeQuiz(
          'pole_bible_spiritualite',
          'Bible & Spiritualité',
          'f12_t3',
          'Niveau K–P',
          'Quel livre du Nouveau Testament raconte la naissance et l’expansion de l’Église primitive après la résurrection, notamment les voyages de Paul ?',
          ['Les Actes des Apôtres', 'Le Lévitique', 'Le livre d’Esther', 'Les Nombres'],
          0,
          'Écrit par Luc comme suite de son Évangile, le livre des Actes décrit l’histoire des premières communautés chrétiennes.'
        ),
      },
    ],
  },
];

// =========================================================================
// INDEX & HELPERS DE RECHERCHE ET DE LIAISON AUX QUIZ DE CLASSE
// =========================================================================

export interface TopicSearchHit {
  pillar: FormationPillar;
  matchedTopics: string[];
}

export function getTotalMergedTopicsCount(): number {
  return MASTER_TRAINING_PILLARS.reduce((sum, p) => sum + p.mergedTopics.length, 0);
}

export function getTotalTiersCount(): number {
  return MASTER_TRAINING_PILLARS.reduce((sum, p) => sum + p.tiers.length, 0);
}

export function searchTrainingPillarsByTopic(query: string): TopicSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return MASTER_TRAINING_PILLARS.map((pillar) => ({ pillar, matchedTopics: [] }));
  }
  const results: TopicSearchHit[] = [];
  for (const pillar of MASTER_TRAINING_PILLARS) {
    const matchedTopics = pillar.mergedTopics.filter((t) => t.toLowerCase().includes(q));
    const headerHit =
      pillar.title.toLowerCase().includes(q) ||
      pillar.shortTitle.toLowerCase().includes(q) ||
      pillar.description.toLowerCase().includes(q) ||
      pillar.domainFamily.toLowerCase().includes(q) ||
      pillar.targetRoles.some((r) => r.toLowerCase().includes(q)) ||
      pillar.standardsCovered.some((s) => s.toLowerCase().includes(q)) ||
      pillar.tiers.some((t) => t.title.toLowerCase().includes(q));
    if (matchedTopics.length > 0 || headerHit) {
      results.push({ pillar, matchedTopics: matchedTopics.slice(0, 6) });
    }
  }
  return results;
}

export function getAllFormationQuizQuestions(): FormationQuizQuestion[] {
  return MASTER_TRAINING_PILLARS.flatMap((pillar) => pillar.tiers.map((tier) => tier.quiz));
}

/**
 * Retourne les questions de formation pertinentes pour une classe donnée :
 * - Priorise les niveaux validés par l'apprenant (révision active)
 * - Inclut également les niveaux déjà débloqués par son palier de classe actuel
 */
export function getFormationQuizQuestionsForStage(
  effectiveStageOrder: number,
  completedTierIds: string[] = []
): FormationQuizQuestion[] {
  const completedSet = new Set(completedTierIds);
  const completedQuestions: FormationQuizQuestion[] = [];
  const accessibleQuestions: FormationQuizQuestion[] = [];

  for (const pillar of MASTER_TRAINING_PILLARS) {
    for (const tier of pillar.tiers) {
      if (completedSet.has(tier.id)) {
        completedQuestions.push(tier.quiz);
      } else if (tier.minStageOrder <= effectiveStageOrder) {
        accessibleQuestions.push(tier.quiz);
      }
    }
  }

  return [...completedQuestions, ...accessibleQuestions];
}

export function getPillarsRecommendedForStageUnlock(targetStageOrder: number): FormationPillar[] {
  return MASTER_TRAINING_PILLARS.filter((p) => p.helpsUnlockStageOrder === targetStageOrder);
}

export function getPillarsUnlockedByStage(stageOrder: number): FormationPillar[] {
  return MASTER_TRAINING_PILLARS.filter((p) => p.requiredStageOrder <= stageOrder);
}
