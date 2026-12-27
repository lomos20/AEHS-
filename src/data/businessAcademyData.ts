// Données complètes et typées du Pôle Économique, Commercial & Professionnel (Points 76 à 90)

export interface ContinuingEdTrack {
  id: string;
  order: number;
  title: string;
  duration: string;
  objective: string;
  deliverable: string;
  exerciseQuestion: string;
  exerciseOptions: string[];
  correctIndex: number;
  explanation: string;
}

// 76. Centre de formation continue — progression automatique strictement séquentielle
export const CONTINUING_ED_TRACKS: ContinuingEdTrack[] = [
  {
    id: 'fc_01_compta',
    order: 1,
    title: 'Comptabilité pratique',
    duration: '12 h',
    objective: 'Enregistrer les opérations courantes (achats, ventes, trésorerie, TVA) selon le SYSCOHADA révisé.',
    deliverable: 'Journal équilibré de 10 écritures mensuelles',
    exerciseQuestion: 'Dans le SYSCOHADA révisé, quel compte enregistre les ventes de marchandises ?',
    exerciseOptions: ['Compte 601', 'Compte 701', 'Compte 411', 'Compte 521'],
    correctIndex: 1,
    explanation: 'Le compte 701 enregistre les ventes de marchandises ; 601 correspond aux achats, 411 aux clients et 521 aux banques.',
  },
  {
    id: 'fc_02_fiscalite',
    order: 2,
    title: 'Fiscalité congolaise',
    duration: '14 h',
    objective: 'Maîtriser la TVA, l’IBP, l’IPR et les obligations déclaratives DGI/CNSS en RDC.',
    deliverable: 'Calendrier fiscal & social annuel d’une PME congolaise',
    exerciseQuestion: 'Quel est le taux normal de la TVA applicable en République Démocratique du Congo ?',
    exerciseOptions: ['10 %', '16 %', '18 %', '20 %'],
    correctIndex: 1,
    explanation: 'Le taux normal de la TVA en RDC est fixé à 16 % (hors exonérations ou taux réduits spécifiques).',
  },
  {
    id: 'fc_03_pme',
    order: 3,
    title: 'Gestion de PME',
    duration: '10 h',
    objective: 'Piloter la trésorerie, le BFR et le seuil de rentabilité au quotidien.',
    deliverable: 'Plan de trésorerie glissant sur 12 mois',
    exerciseQuestion: 'Que signifie un Besoin en Fonds de Roulement (BFR) positif ?',
    exerciseOptions: [
      'L’entreprise encaisse avant de payer ses fournisseurs',
      'L’entreprise doit financer le décalage entre stocks/clients et dettes fournisseurs',
      'L’entreprise est automatiquement en faillite',
      'L’entreprise n’a aucune dette bancaire',
    ],
    correctIndex: 1,
    explanation: 'Un BFR positif indique que les actifs circulants (stocks + créances clients) dépassent les dettes d’exploitation (fournisseurs, fiscales et sociales).',
  },
  {
    id: 'fc_04_entrepreneuriat',
    order: 4,
    title: 'Entrepreneuriat',
    duration: '12 h',
    objective: 'Valider une proposition de valeur, structurer un modèle économique et formaliser une société.',
    deliverable: 'Lean Canvas + note d’étude de marché',
    exerciseQuestion: 'Quelle étape doit précéder l’investissement massif dans un stock ?',
    exerciseOptions: [
      'Louer le plus grand bureau du quartier',
      'Valider la demande réelle auprès de premiers clients pilotes',
      'Commander un logo coûteux',
      'Embaucher 10 commerciaux',
    ],
    correctIndex: 1,
    explanation: 'La validation marché (précommandes, tests terrain) réduit fortement le risque d’immobilisation de trésorerie.',
  },
  {
    id: 'fc_05_finance',
    order: 5,
    title: 'Finance',
    duration: '14 h',
    objective: 'Évaluer la rentabilité d’un investissement (VAN, TRI, délai de récupération).',
    deliverable: 'Note d’arbitrage d’investissement chiffrée',
    exerciseQuestion: 'Selon le critère de la VAN, quand un projet crée-t-il de la valeur ?',
    exerciseOptions: ['VAN = -1', 'VAN < coût du capital', 'VAN > 0', 'Toujours quand le CA augmente'],
    correctIndex: 2,
    explanation: 'Une VAN strictement positive signifie que les flux actualisés couvrent l’investissement initial et rémunèrent le taux d’actualisation exigé.',
  },
  {
    id: 'fc_06_marketing',
    order: 6,
    title: 'Marketing digital',
    duration: '10 h',
    objective: 'Concevoir un tunnel d’acquisition rentable adapté aux réseaux sociaux et au mobile money.',
    deliverable: 'Plan de campagne multi-canal + suivi CAC/ROAS',
    exerciseQuestion: 'Quel indicateur mesure le coût dépensé pour obtenir un nouveau client payant ?',
    exerciseOptions: ['CTR', 'CAC (Coût d’Acquisition Client)', 'CPM', 'Taux de rebond'],
    correctIndex: 1,
    explanation: 'Le CAC rapporte les dépenses marketing/vente au nombre de clients acquis sur la période.',
  },
  {
    id: 'fc_07_rh',
    order: 7,
    title: 'Ressources humaines',
    duration: '10 h',
    objective: 'Structurer le recrutement, les contrats conformes au Code du travail et le suivi de performance.',
    deliverable: 'Fiche de poste + grille d’entretien structuré',
    exerciseQuestion: 'Quelle est la bonne pratique lors d’un entretien de recrutement ?',
    exerciseOptions: [
      'Poser uniquement des questions au feeling',
      'Utiliser une grille d’évaluation identique liée aux compétences du poste',
      'Décider uniquement sur la recommandation personnelle',
      'Éviter d’expliquer les objectifs du poste',
    ],
    correctIndex: 1,
    explanation: 'Un entretien structuré limite les biais cognitifs et améliore la fiabilité du recrutement.',
  },
  {
    id: 'fc_08_projet',
    order: 8,
    title: 'Gestion de projets',
    duration: '12 h',
    objective: 'Cadrer le périmètre, planifier les jalons (Gantt/chemin critique) et maîtriser les risques.',
    deliverable: 'Charte projet + matrice des risques',
    exerciseQuestion: 'Qu’appelle-t-on le chemin critique d’un projet ?',
    exerciseOptions: [
      'La liste des réunions annulées',
      'La séquence de tâches la plus longue déterminant la durée minimale totale',
      'Le budget le moins cher',
      'La liste des fournisseurs non fiables',
    ],
    correctIndex: 1,
    explanation: 'Tout retard sur une tâche du chemin critique décale directement la date de livraison finale du projet.',
  },
  {
    id: 'fc_09_audit',
    order: 9,
    title: 'Audit interne',
    duration: '14 h',
    objective: 'Cartographier les risques, tester les contrôles clés et rédiger un rapport orienté action.',
    deliverable: 'Programme de tests + matrice de recommandations',
    exerciseQuestion: 'Quel principe de contrôle interne empêche qu’une seule personne valide et paie une facture ?',
    exerciseOptions: [
      'La séparation des tâches',
      'La délégation orale',
      'La centralisation absolue',
      'Le stockage papier non classé',
    ],
    correctIndex: 0,
    explanation: 'La séparation des fonctions (engagement, comptabilisation, paiement, conservation) est le pilier contre la fraude et l’erreur.',
  },
  {
    id: 'fc_10_data',
    order: 10,
    title: 'Analyse de données',
    duration: '12 h',
    objective: 'Transformer des données brutes en tableaux de bord décisionnels fiables.',
    deliverable: 'Tableau de bord de 5 KPI commentés',
    exerciseQuestion: 'Pourquoi préférer la médiane à la moyenne face à quelques valeurs extrêmes ?',
    exerciseOptions: [
      'La médiane est toujours plus grande',
      'La médiane est moins sensible aux valeurs aberrantes',
      'La moyenne est interdite en statistique',
      'La médiane ne dépend pas des données',
    ],
    correctIndex: 1,
    explanation: 'Une seule donnée extrême (ex. un salaire exceptionnel) tire fortement la moyenne, tandis que la médiane reste représentative du centre.',
  },
  {
    id: 'fc_11_management',
    order: 11,
    title: 'Management',
    duration: '10 h',
    objective: 'Fixer des objectifs clairs (SMART), déléguer efficacement et conduire le feedback.',
    deliverable: 'Plan trimestriel d’animation d’équipe',
    exerciseQuestion: 'Que signifie le « M » dans un objectif SMART ?',
    exerciseOptions: ['Mystérieux', 'Mesurable', 'Maximum', 'Mensuel obligatoirement'],
    correctIndex: 1,
    explanation: 'Un objectif SMART est Spécifique, Mesurable, Atteignable, Réaliste/Pertinent et Temporellement défini.',
  },
  {
    id: 'fc_12_ia',
    order: 12,
    title: 'Intelligence artificielle',
    duration: '12 h',
    objective: 'Utiliser l’IA avec esprit critique, éthique et protection des données personnelles.',
    deliverable: 'Charte d’usage responsable de l’IA en entreprise',
    exerciseQuestion: 'Quelle règle doit guider toute décision sensible (sanction, recrutement, note) assistée par IA ?',
    exerciseOptions: [
      'Laisser l’IA décider sans revue humaine',
      'Maintenir une supervision humaine obligatoire et la traçabilité des critères',
      'Cacher l’usage de l’IA aux personnes concernées',
      'Envoyer des données confidentielles dans des prompts publics',
    ],
    correctIndex: 1,
    explanation: 'Les décisions à impact humain requièrent transparence, explicabilité, minimisation des données et validation humaine.',
  },
];

// 77. École de commerce virtuelle
export const BUSINESS_SCHOOL_PROGRAMS = [
  { id: 'com_int', title: 'Commerce international', focus: 'Incoterms 2020, paiements documentaires (crédit documentaire, remise documentaire) et risques de change.' },
  { id: 'nego', title: 'Négociation', focus: 'Préparation BATNA/MESORE, concessions graduelles, traitement des objections et closing B2B.' },
  { id: 'imp_exp', title: 'Import-export', focus: 'Facture commerciale, connaissement (B/L), certificat d’origine, assurance transport et fret maritime/aérien.' },
  { id: 'logistique', title: 'Logistique', focus: 'Chaîne multimodale (Matadi, Dar es Salaam, Pointe-Noire), emballage, groupage et suivi des délais.' },
  { id: 'douane', title: 'Douane', focus: 'Classement tarifaire SH, valeur en douane CIF, régimes suspensifs et exonérations préférentielles.' },
  { id: 'distribution', title: 'Distribution', focus: 'Réseaux grossistes/détaillants, merchandising terrain, couverture géographique et marges arrière.' },
  { id: 'gestion_com', title: 'Gestion commerciale', focus: 'Prévisions de ventes, portefeuille clients, quotas commerciaux et recouvrement des créances.' },
  { id: 'marketing_b', title: 'Marketing', focus: 'Étude de la demande, mix produit/prix/place/promotion et positionnement concurrentiel.' },
  { id: 'vente', title: 'Vente', focus: 'Prospection multicanale, qualification (BANT), démonstration de valeur et suivi pipeline.' },
  { id: 'crm', title: 'Relation client', focus: 'Onboarding client, gestion des réclamations, NPS et stratégies anti-attrition (churn).' },
  { id: 'strategie_com', title: 'Stratégie commerciale', focus: 'Expansion régionale, segmentation comptes clés (KAM), pricing dynamique et partenariats.' },
];

// 78. Laboratoire de comptabilité avancée (13 domaines)
export const ADVANCED_ACCOUNTING_DOMAINS = [
  'Comptabilité des sociétés',
  'Immobilisations',
  'Amortissements',
  'Provisions',
  'Stocks',
  'Opérations de clôture',
  'États financiers',
  'Consolidation',
  'Comptabilité analytique',
  'Contrôle de gestion',
  'Comptabilité budgétaire',
  'Analyse des coûts',
  'Audit comptable',
];

// 79. École d'audit et de contrôle IA (10 missions virtuelles)
export const AUDIT_MISSIONS = [
  { id: 'aud_fin', type: 'Audit financier', scope: 'Vérification des comptes clients (411), banques (521) et stocks (31) selon SYSCOHADA.', riskLevel: 'Élevé', criteria: ['Circularisation tiers', 'Tests d’exhaustivité', 'Cut-off de clôture'] },
  { id: 'aud_op', type: 'Audit opérationnel', scope: 'Efficacité du cycle achats-livraisons d’un réseau de 4 magasins à Kinshasa.', riskLevel: 'Moyen', criteria: ['Délais moyens', 'Taux de rupture', 'Conformité bon de commande'] },
  { id: 'aud_int', type: 'Audit interne', scope: 'Revue des caisses secondaires et des avances au personnel (compte 421).', riskLevel: 'Élevé', criteria: ['Séparation des tâches', 'Comptages inopinés', 'Justificatifs signés'] },
  { id: 'aud_conf', type: 'Audit de conformité', scope: 'Respect des obligations fiscales DGI (TVA/IPR) et sociales CNSS/ONEM/INPP.', riskLevel: 'Critique', criteria: ['Déclarations dans les délais', 'Exactitude des taux', 'Preuves de paiement'] },
  { id: 'ctrl_int', type: 'Contrôle interne', scope: 'Formalisation de la matrice des délégations de signature et plafonds de dépense.', riskLevel: 'Élevé', criteria: ['Double signature', 'Traçabilité ERP', 'Revue mensuelle'] },
  { id: 'carto_risques', type: 'Cartographie des risques', scope: 'Hiérarchisation probabilité × impact des 8 risques majeurs d’une PME importatrice.', riskLevel: 'Élevé', criteria: ['Cotation justifiée', 'Propriétaire du risque', 'Plan de mitigation'] },
  { id: 'tests_ctrl', type: 'Tests de contrôle', scope: 'Échantillonnage de 25 factures fournisseurs pour tester le rapprochement 3 voies.', riskLevel: 'Moyen', criteria: ['BC + BL + Facture', 'Écarts documentés', 'Taux d’anomalie'] },
  { id: 'anomalies', type: 'Analyse des anomalies', scope: 'Détection des doublons de paiement, factures week-end et fournisseurs non référencés.', riskLevel: 'Critique', criteria: ['Signaux d’alerte', 'Quantification financière', 'Investigation'] },
  { id: 'rapport_audit', type: 'Rapport d’audit', scope: 'Rédaction d’un rapport exécutif clair avec constats, causes racines et recommandations.', riskLevel: 'Moyen', criteria: ['Constat factuel', 'Risque associé', 'Recommandation actionnable'] },
  { id: 'plan_correctif', type: 'Plan d’action correctif', scope: 'Suivi trimestriel des recommandations critiques avec responsables et échéances.', riskLevel: 'Moyen', criteria: ['Responsable nommé', 'Échéance ferme', 'Preuve de clôture'] },
];

// 81. Laboratoire de ressources humaines (Admin) — 13 volets
export const HR_LAB_MODULES = [
  { id: 'recrutement', label: 'Recrutement', scenario: 'Définir la stratégie de sourcing et la fiche de poste pour un Responsable Comptable senior (RDC).' },
  { id: 'selection', label: 'Sélection', scenario: 'Établir une grille de présélection objective sur 4 critères pondérés sans biais discriminatoire.' },
  { id: 'entretiens', label: 'Entretiens', scenario: 'Préparer 5 questions comportementales (méthode STAR) pour évaluer l’intégrité et la rigueur.' },
  { id: 'contrats', label: 'Contrats', scenario: 'Choisir entre CDD, CDI et période d’essai conforme au Code du travail congolais.' },
  { id: 'integration', label: 'Intégration', scenario: 'Concevoir un parcours d’onboarding 30-60-90 jours pour réduire le turnover précoce.' },
  { id: 'formation', label: 'Formation', scenario: 'Arbitrer un plan annuel de montée en compétences (budget limité, priorités critiques).' },
  { id: 'evaluation', label: 'Évaluation', scenario: 'Conduire un entretien annuel équitable basé sur des KPI documentés et observables.' },
  { id: 'remuneration', label: 'Rémunération', scenario: 'Structurer fixe + variable + primes légales en veillant à l’équité interne et à la masse salariale.' },
  { id: 'conges', label: 'Gestion des congés', scenario: 'Planifier le roulement des congés légaux annuels sans bloquer les clôtures mensuelles.' },
  { id: 'conflits', label: 'Gestion des conflits', scenario: 'Désamorcer une tension entre le service commercial et la direction financière par médiation.' },
  { id: 'motivation', label: 'Motivation', scenario: 'Améliorer l’engagement d’une équipe hybride sans recourir uniquement aux augmentations.' },
  { id: 'performances', label: 'Gestion des performances', scenario: 'Mettre en place un plan d’amélioration documenté (PIP) avec accompagnement et suivi humain.' },
  { id: 'departs', label: 'Départs', scenario: 'Sécuriser un départ négocié / fin de contrat : préavis, solde de tout compte et entretien de départ.' },
];

// 82. Supply Chain — fournisseurs par défaut
export const SUPPLY_CHAIN_MODULES = [
  'Achats',
  'Fournisseurs',
  'Approvisionnement',
  'Stocks',
  'Entrepôts',
  'Transport',
  'Distribution',
  'Délais',
  'Coûts logistiques',
  'Gestion des ruptures',
  'Optimisation des flux',
];

// 83. Marketing & Commerce numérique — zones RDC + 13 modules
export const DRC_MARKET_ZONES = [
  'Kinshasa',
  'Lubumbashi',
  'Goma',
  'Matadi',
  'Kisangani',
  'Bukavu',
  'Kolwezi',
  'Mbuji-Mayi',
];

export const DIGITAL_MARKETING_MODULES = [
  'Études de marché',
  'Segmentation',
  'Positionnement',
  'Branding',
  'Marketing stratégique',
  'Publicité',
  'Réseaux sociaux',
  'SEO',
  'E-commerce',
  'Tunnel de conversion',
  'CRM',
  'Fidélisation',
  'Analyse de performance',
];

// 84. Agence virtuelle de conseil — 7 types de missions clients
export const CONSULTING_MISSIONS = [
  { id: 'restruct_pme', title: 'Restructurer une PME', client: 'Maison Kongo Distribution SARL', brief: 'Croissance rapide mais trésorerie tendue et doublons administratifs. Proposer un plan de restructuration en 90 jours.' },
  { id: 'reduce_costs', title: 'Réduire les coûts', client: 'Atelier Agro-Lumumba', brief: 'Les charges d’exploitation absorbent 88 % du CA. Identifier 15 % d’économies sans dégrader la qualité produit.' },
  { id: 'boost_sales', title: 'Améliorer les ventes', client: 'Boutique Élégance Limete', brief: 'Stagnation du panier moyen depuis 6 mois. Construire une stratégie acquisition + conversion + fidélisation.' },
  { id: 'reorg_rh', title: 'Réorganiser les ressources humaines', client: 'TransLogistique Fleuve', brief: 'Turnover de 32 % chez les chauffeurs et techniciens. Revoir organisation, motivation et contrats.' },
  { id: 'business_plan', title: 'Élaborer un business plan', client: 'SolarKivu Mini-Réseau', brief: 'Structurer un business plan bancable sur 3 ans pour lever 45 000 USD de financement mixte.' },
  { id: 'audit_sys', title: 'Auditer un système de gestion', client: 'Clinique Non-Clinique / Gestion Équipements', brief: 'Évaluer la fiabilité de la facturation, du suivi des stocks et des rapprochements bancaires.' },
  { id: 'kpi_dash', title: 'Concevoir un tableau de bord', client: 'PME Textile Kasai', brief: 'Définir 8 KPI hebdomadaires/mensuels pour la direction (trésorerie, marge, stock, clients, RH).' },
];

// 85. Banque de projets entrepreneuriaux — 12 secteurs
export interface EntrepreneurialProject {
  id: string;
  sector: string;
  title: string;
  targetMarket: string;
  feasibility: string;
  risks: string[];
  startupCapitalUsd: number;
  monthlyRevenueEstUsd: number;
  breakEvenMonths: number;
}

export const ENTREPRENEURIAL_PROJECTS: EntrepreneurialProject[] = [
  { id: 'p_agri', sector: 'Agriculture', title: 'Ferme maraîchère périurbaine irriguée', targetMarket: 'Ménages, restaurants et marchés de gros urbains', feasibility: 'Forte demande quotidienne, cycles courts (45–90 jours) avec irrigation goutte-à-goutte.', risks: ['Aléas climatiques', 'Pertes post-récolte', 'Coût du transport'], startupCapitalUsd: 3500, monthlyRevenueEstUsd: 1600, breakEvenMonths: 9 },
  { id: 'p_elev', sector: 'Élevage', title: 'Atelier avicole (poulets de chair / œufs)', targetMarket: 'Supérettes, hôtels et détaillants de quartier', feasibility: 'Rotation rapide (42 jours pour la chair), maîtrise impérative des vaccins et provendes.', risks: ['Fluctuation du prix de l’aliment', 'Risque sanitaire', 'Coupures d’eau/énergie'], startupCapitalUsd: 4800, monthlyRevenueEstUsd: 2100, breakEvenMonths: 10 },
  { id: 'p_com', sector: 'Commerce', title: 'Distribution B2B de biens essentiels via mobile money', targetMarket: 'Boutiques de proximité et kiosques', feasibility: 'Très faible stock mort si réapprovisionnement hebdomadaire sur précommandes.', risks: ['Crédit clients non maîtrisé', 'Concurrence par les prix', 'Insécurité de trésorerie'], startupCapitalUsd: 2500, monthlyRevenueEstUsd: 1800, breakEvenMonths: 6 },
  { id: 'p_transfo', sector: 'Transformation', title: 'Unité semi-industrielle de farine & jus locaux', targetMarket: 'Consommateurs urbains et enseignes alimentaires', feasibility: 'Forte création de valeur locale et substitution aux importations.', risks: ['Qualité d’emballage', 'Conformité hygiène', 'Approvisionnement régulier en matières premières'], startupCapitalUsd: 8500, monthlyRevenueEstUsd: 3400, breakEvenMonths: 12 },
  { id: 'p_transp', sector: 'Transport', title: 'Flotte urbaine de livraison dernier kilomètre (e-commerce)', targetMarket: 'Commerçants en ligne, pharmacies et PME', feasibility: 'Demande soutenue par le commerce WhatsApp/Instagram dans les grandes villes.', risks: ['Entretien des engins', 'Hausse du carburant', 'Retards liés au trafic'], startupCapitalUsd: 5200, monthlyRevenueEstUsd: 2300, breakEvenMonths: 8 },
  { id: 'p_tech', sector: 'Technologie', title: 'Micro-SaaS de gestion de stock & paie PME', targetMarket: 'PME formelles, pharmacies et quincailleries', feasibility: 'Revenus récurrents mensuels, coûts marginaux faibles après développement.', risks: ['Acquisition initiale lente', 'Connectivité instable', 'Support client exigeant'], startupCapitalUsd: 3000, monthlyRevenueEstUsd: 1900, breakEvenMonths: 7 },
  { id: 'p_serv', sector: 'Services', title: 'Cabinet d’assistance comptable & formalisation PME', targetMarket: 'Commerçants, artisans et jeunes SARL', feasibility: 'Besoin permanent de tenue SYSCOHADA, déclarations DGI et CNSS.', risks: ['Pression tarifaire', 'Dépendance à la compétence des collaborateurs'], startupCapitalUsd: 1800, monthlyRevenueEstUsd: 1500, breakEvenMonths: 5 },
  { id: 'p_educ', sector: 'Éducation', title: 'Centre de formations pratiques courtes (bureautique, IA, langues)', targetMarket: 'Étudiants, jeunes diplômés et agents PME', feasibility: 'Modèle en cohortes mensuelles offrant une trésorerie prévisible.', risks: ['Obsolescence des supports', 'Baisse saisonnière des inscriptions'], startupCapitalUsd: 2900, monthlyRevenueEstUsd: 1700, breakEvenMonths: 7 },
  { id: 'p_sante', sector: 'Santé non clinique', title: 'Logistique & maintenance préventive d’équipements médicaux (non clinique)', targetMarket: 'Cliniques privées, laboratoires et pharmacies', feasibility: 'Marché de niche B2B à forte valeur ajoutée (aucun acte médical direct).', risks: ['Délais d’importation des pièces', 'Exigence de certification technique'], startupCapitalUsd: 7000, monthlyRevenueEstUsd: 2800, breakEvenMonths: 11 },
  { id: 'p_ener', sector: 'Énergie', title: 'Distribution & installation de kits solaires PME/ménages', targetMarket: 'Bureaux, ateliers, écoles et foyers', feasibility: 'Rentabilité accélérée par la demande de continuité électrique.', risks: ['Change USD/CDF', 'Garantie et SAV des batteries'], startupCapitalUsd: 9000, monthlyRevenueEstUsd: 3800, breakEvenMonths: 10 },
  { id: 'p_ind', sector: 'Industrie', title: 'Fabrication locale de blocs/pavés écologiques et menuiserie pro', targetMarket: 'Promoteurs immobiliers, chantiers et particuliers', feasibility: 'Besoins structurels d’habitat et d’infrastructures dans les pôles urbains.', risks: ['Coût de l’énergie', 'Volatilité du prix du ciment'], startupCapitalUsd: 12000, monthlyRevenueEstUsd: 4500, breakEvenMonths: 13 },
  { id: 'p_tour', sector: 'Tourisme', title: 'Éco-hébergement et circuits culturels / business', targetMarket: 'Voyageurs d’affaires, diaspora et résidents locaux', feasibility: 'Différenciation par la qualité d’accueil et la réservation digitale.', risks: ['Saisonnalité', 'Coûts fixes immobiliers élevés'], startupCapitalUsd: 14000, monthlyRevenueEstUsd: 4200, breakEvenMonths: 15 },
];

// 88. Centre de préparation aux certifications (avec avertissement de marque strict)
export const CERTIFICATION_PREP_TRACKS = [
  { id: 'cert_compta', domain: 'Comptabilité', title: 'Préparation aux fondamentaux comptables & normes internationales', hours: '24 h', refNote: 'Préparation pédagogique indépendante (réf. SYSCOHADA / IFRS). Aucune affiliation officielle avec un ordre externe.' },
  { id: 'cert_audit', domain: 'Audit', title: 'Préparation méthodologie Audit Interne & Contrôle', hours: '20 h', refNote: 'Parcours préparatoire interne AEHS. Les diplômes officiels externes (ex. CIA) relèvent exclusivement des organismes titulaires.' },
  { id: 'cert_proj', domain: 'Gestion de projet', title: 'Préparation gestion de projet prédictive & agile', hours: '22 h', refNote: 'Préparation générale indépendante (planification, risques, agile). Ne remplace pas un examen officiel externe.' },
  { id: 'cert_fin', domain: 'Finance', title: 'Préparation analyse financière & évaluation d’actifs', hours: '26 h', refNote: 'Contenu préparatoire interne AEHS sans usage ni revendication de marque officielle tierce.' },
  { id: 'cert_it', domain: 'Informatique', title: 'Préparation fondamentaux Cloud, Réseaux & Cybersécurité', hours: '24 h', refNote: 'Préparation conceptuelle indépendante. Les certifications constructeurs officielles se passent auprès des éditeurs.' },
  { id: 'cert_data', domain: 'Analyse de données', title: 'Préparation SQL, tableurs avancés & visualisation BI', hours: '20 h', refNote: 'Attestation interne de préparation uniquement.' },
  { id: 'cert_lang', domain: 'Langues', title: 'Préparation anglais & français professionnel (oral/écrit)', hours: '18 h', refNote: 'Entraînement préparatoire ; ne constitue pas un test officiel standardisé externe.' },
  { id: 'cert_mgmt', domain: 'Management', title: 'Préparation leadership, gouvernance & stratégie d’équipe', hours: '18 h', refNote: 'Attestation interne de préparation délivrée par l’Académie AEHS.' },
];

// 89. Laboratoire d'économie (12 thèmes)
export const ECONOMICS_LAB_THEMES = [
  { id: 'rdc', region: 'Économie de la RDC', summary: 'Économie riche en minerais stratégiques (cobalt, cuivre), en fort potentiel agricole et hydroélectrique, nécessitant diversification industrielle et maîtrise de la dollarisation.', keyIndicator: 'Taux directeur BCC & inflation CPI' },
  { id: 'cemac', region: 'Économie de la CEMAC', summary: 'Communauté économique d’Afrique centrale (6 États) partageant le franc CFA (BEAC), fortement exposée aux hydrocarbures et au bois.', keyIndicator: 'Cours du brut & convergence macro' },
  { id: 'sadc', region: 'Économie de la SADC', summary: 'Communauté de développement d’Afrique australe (16 États dont la RDC), dotée d’infrastructures ferroviaires/minières et d’un grand marché industriel.', keyIndicator: 'Corridors sud-africains & énergie' },
  { id: 'cedeao', region: 'Économie de la CEDEAO', summary: 'Bloc ouest-africain dynamique dans les services, le mobile money, l’agro-industrie et les échanges côtiers.', keyIndicator: 'Commerce intracommunautaire & UEMOA' },
  { id: 'zlecaf', region: 'ZLECAf', summary: 'Zone de libre-échange continentale africaine visant la réduction progressive des droits de douane et l’harmonisation des règles d’origine.', keyIndicator: 'Droits tarifaires préférentiels' },
  { id: 'integ', region: 'Intégration régionale', summary: 'Harmonisation juridique (OHADA), corridors transfrontaliers et interconnexion bancaire pour abaisser les coûts de transaction.', keyIndicator: 'Temps moyen de passage frontière' },
  { id: 'intra', region: 'Commerce intra-africain', summary: 'Part historiquement faible des échanges inter-africains mais en potentiel d’accélération via la transformation locale et le paiement instantané.', keyIndicator: 'Part intra-africaine des exportations' },
  { id: 'indus', region: 'Industrialisation', summary: 'Passage de l’exportation de matières premières brutes à la transformation locale (batteries, agro-industrie, matériaux).', keyIndicator: 'Valeur ajoutée manufacturière / PIB' },
  { id: 'dev', region: 'Développement', summary: 'Articulation entre croissance économique, capital humain (éducation, santé), infrastructures et gouvernance institutionnelle.', keyIndicator: 'IDH & accès à l’électricité' },
  { id: 'mon', region: 'Politique monétaire', summary: 'Arbitrage des banques centrales entre maîtrise de l’inflation, stabilité du taux de change et financement du crédit à l’économie.', keyIndicator: 'Taux directeur & réserves obligatoires' },
  { id: 'nat', region: 'Ressources naturelles', summary: 'Gestion de la rente extractive, contenu local (sous-traitance nationale) et investissement dans les secteurs productifs durables.', keyIndicator: 'Redevances & transparence ITIE' },
  { id: 'inf', region: 'Économie informelle', summary: 'Poids majeur dans l’emploi urbain et rural ; enjeux de formalisation progressive via fiscalité simplifiée et inclusion financière.', keyIndicator: 'Taux d’immatriculation RCCM/NIF' },
];

// 90. Centre de veille économique (10 rubriques)
export const ECONOMIC_WATCH_RUBRICS = [
  'RDC',
  'Afrique',
  'Économie mondiale',
  'Entreprises',
  'Marchés',
  'Fiscalité',
  'Réglementation',
  'Entrepreneuriat',
  'Innovation',
  'Emploi',
];
