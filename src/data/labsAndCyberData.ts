export interface EconomicLabDefinition {
  id: string;
  order: number;
  title: string;
  subtopics: string[];
  minStageOrder: number;
  deterministicCheckHint: string;
  sampleBrief: string;
  expectedKeywords: string[];
}

export interface CyberRangeScenario {
  id: string;
  order: number;
  title: string;
  difficulty: 'Niveau 1' | 'Niveau 2' | 'Niveau 3' | 'Niveau 4' | 'Niveau 5';
  minAge: number;
  situation: string;
  fictionalNotice: string;
  clues: string[];
  causeOptions: string[];
  correctCauseIndex: number;
  riskLevel: 'Faible' | 'Modéré' | 'Élevé' | 'Critique';
  recommendedAction: string;
  reportChecklist: string[];
}

export interface VirtualWorldRole {
  id: string;
  title: string;
  department: string;
  minStageOrder: number;
  missionBrief: string;
  documentsProvided: string[];
  aiColleagues: Array<{ name: string; role: string; stance: string }>;
  constraints: string[];
  deliverablePrompt: string;
  evaluationCriteria: string[];
}

/**
 * Chantier 3 — 12 Laboratoires Économiques & Scientifiques AEHS
 */
export const AEHS_TWELVE_LABS: EconomicLabDefinition[] = [
  {
    id: 'lab_commerce',
    order: 1,
    title: '1. Commerce & Distribution',
    subtopics: ['Achats & Ventes', 'Prix & Marges', 'Stocks & Pertes', 'Fournisseurs & Clients'],
    minStageOrder: 1,
    deterministicCheckHint: 'Marge brute = Chiffre d’affaires - Coût d’achat des marchandises vendues.',
    sampleBrief:
      'Une boutique à Kinshasa achète 100 unités à 8 USD l’unité et les revend 11 USD avec 5 unités avariées. Calculez le chiffre d’affaires encaissable, le coût réel et la marge nette sur le lot.',
    expectedKeywords: ['marge', 'stock', 'coût', 'vente', 'client'],
  },
  {
    id: 'lab_compta_finance',
    order: 2,
    title: '2. Comptabilité & Finance SYSCOHADA',
    subtopics: ['Journal & Grand Livre', 'Balance & Bilan', 'Compte de Résultat', 'FRNG, BFR & Trésorerie'],
    minStageOrder: 9,
    deterministicCheckHint: 'Total Débit = Total Crédit ; Trésorerie Nette = FRNG - BFR.',
    sampleBrief:
      'Enregistrez un achat de stock de marchandises à crédit de 1 000 USD (311 Débit / 401 Crédit) puis analysez son effet neutre sur la trésorerie immédiate mais direct sur le passif circulant.',
    expectedKeywords: ['débit', 'crédit', 'bilan', 'trésorerie', 'bfr'],
  },
  {
    id: 'lab_banque',
    order: 3,
    title: '3. Banque & Microfinance',
    subtopics: ['Dossier de Crédit', 'Garanties', 'Taux & Échéancier', 'Risque & Remboursement'],
    minStageOrder: 10,
    deterministicCheckHint: 'Capacité d’endettement : annuité <= 35% de la CAF nette.',
    sampleBrief:
      'Préparez un dossier de crédit de 15 000 USD sur 24 mois à 14% l’an. Identifiez les garanties acceptables et la marge de sécurité en cas de retard client de 30 jours.',
    expectedKeywords: ['crédit', 'taux', 'garantie', 'échéancier', 'remboursement'],
  },
  {
    id: 'lab_logistique',
    order: 4,
    title: '4. Logistique & Supply Chain',
    subtopics: ['Approvisionnement', 'Stock de sécurité', 'Douane & Transit', 'Ruptures & Chaîne de valeur'],
    minStageOrder: 10,
    deterministicCheckHint: 'Point de commande = (Consommation moyenne × Délai) + Stock de sécurité.',
    sampleBrief:
      'Le corridor Matadi-Kinshasa subit un retard de 8 jours alors que votre consommation est de 50 colis/jour. Dimensionnez le stock de sécurité et le plan d’approvisionnement alternatif.',
    expectedKeywords: ['stock', 'délai', 'douane', 'approvisionnement', 'rupture'],
  },
  {
    id: 'lab_juridique',
    order: 5,
    title: '5. Juridique & Actes Uniformes OHADA',
    subtopics: ['Contrats commerciaux', 'Responsabilité dirigeant', 'Sociétés SARL/SA', 'Recouvrement & Litiges'],
    minStageOrder: 10,
    deterministicCheckHint: 'Distinguer droit OHADA (AUSCGIE, AUDCG, AUPCAP) et droit du travail congolais.',
    sampleBrief:
      'Un contrat fournisseur impose une clause de renonciation totale à tout recours même en cas de vice caché grave. Identifiez la non-conformité et rédigez une clause équilibrée.',
    expectedKeywords: ['ohada', 'contrat', 'clause', 'responsabilité', 'recouvrement'],
  },
  {
    id: 'lab_fiscal',
    order: 6,
    title: '6. Fiscalité RDC & Conformité DGI',
    subtopics: ['TVA (16%)', 'IBP & Impôt minimum', 'IPR & CNSS/ONEM', 'Échéances & Justificatifs'],
    minStageOrder: 11,
    deterministicCheckHint: 'TVA due = TVA collectée - TVA déductible sur factures régulières.',
    sampleBrief:
      'Pour une PME réalisant 12 000 USD HT de ventes et 7 500 USD HT d’achats taxables (taux 16%), calculez la TVA nette à déclarer et listez les justificatifs obligatoires DGI.',
    expectedKeywords: ['tva', 'dgi', 'ibp', 'déclaration', 'justificatif'],
  },
  {
    id: 'lab_strategie',
    order: 7,
    title: '7. Stratégie Commerciale & Pricing',
    subtopics: ['Segmentation', 'Positionnement', 'Acquisition & Fidélisation', 'Rentabilité client'],
    minStageOrder: 10,
    deterministicCheckHint: 'Seuil de rentabilité = Charges fixes / Taux de marge sur coûts variables.',
    sampleBrief:
      'Un concurrent casse les prix de 10%. Proposez une stratégie sans guerre des prix destructive (valeur ajoutée, offre groupée, fidélisation B2B).',
    expectedKeywords: ['marge', 'client', 'prix', 'fidélisation', 'positionnement'],
  },
  {
    id: 'lab_industriel',
    order: 8,
    title: '8. Industriel & Production',
    subtopics: ['Coûts de revient', 'Contrôle qualité', 'Productivité', 'Maintenance préventive'],
    minStageOrder: 11,
    deterministicCheckHint: 'Coût complet unitaire = (Matières + Main d’œuvre + Frais fixes alloués) / Unités conformes.',
    sampleBrief:
      'Une ligne d’emballage perd 9% de matières premières par panne récurrente. Calculez l’économie annuelle d’un plan de maintenance préventive de 400 USD/mois.',
    expectedKeywords: ['coût', 'qualité', 'maintenance', 'productivité', 'rendement'],
  },
  {
    id: 'lab_numerique_cyber',
    order: 9,
    title: '9. Numérique, Automatisation & Cybersécurité',
    subtopics: ['Qualité des données', 'Détection fraude interne', 'Sécurité des accès', 'Automatisation responsable'],
    minStageOrder: 9,
    deterministicCheckHint: 'Principe du moindre privilège + double validation sur virements > seuil.',
    sampleBrief:
      'Un collaborateur demande l’accès administrateur complet pour simplement exporter des factures PDF. Appliquez le moindre privilège et concevez la procédure de contrôle.',
    expectedKeywords: ['accès', 'données', 'contrôle', 'fraude', 'sécurité'],
  },
  {
    id: 'lab_gouvernance',
    order: 10,
    title: '10. Gouvernance, Audit & Contrôle Interne',
    subtopics: ['Conseil d’administration', 'Conflits d’intérêts', 'Séparation des tâches', 'Responsabilité'],
    minStageOrder: 12,
    deterministicCheckHint: 'Séparer celui qui commande, celui qui réceptionne et celui qui paie.',
    sampleBrief:
      'Le même responsable valide les bons de commande fournisseurs et exécute les paiements mobiles. Rédigez un dispositif simple de séparation des fonctions pour PME.',
    expectedKeywords: ['contrôle', 'séparation', 'audit', 'risque', 'gouvernance'],
  },
  {
    id: 'lab_scientifique',
    order: 11,
    title: '11. Recherche Scientifique & Reproductibilité',
    subtopics: ['Problématique & Hypothèses', 'Protocole statistique', 'Vérification des sources', 'Reproductibilité'],
    minStageOrder: 12,
    deterministicCheckHint: 'Corrélation observable != causalité sans groupe témoin ou contrôle des variables.',
    sampleBrief:
      'Formulez une hypothèse testable sur l’impact du délai de paiement client sur la survie à 12 mois de 30 PME fictives, avec variables et limites méthodologiques.',
    expectedKeywords: ['hypothèse', 'méthode', 'données', 'source', 'limite'],
  },
  {
    id: 'lab_creation_entreprise',
    order: 12,
    title: '12. Création d’Entreprise & Plan d’Affaires',
    subtopics: ['Problème réel', 'Étude de marché', 'Modèle économique', 'Financement & Lancement'],
    minStageOrder: 1,
    deterministicCheckHint: 'Besoin de financement initial = Investissements + BFR de démarrage + Trésorerie de sécurité.',
    sampleBrief:
      'Décrivez un besoin réel vérifié dans votre quartier ou secteur, chiffrez les coûts fixes de départ, le prix juste et le seuil d’équilibre du 1er trimestre.',
    expectedKeywords: ['besoin', 'client', 'coût', 'trésorerie', 'lancement'],
  },
];

/**
 * Chantier 15 — 10 Scénarios Défensifs AEHS CyberRange
 * Strictement isolés, données fictives, zéro vrai mot de passe, zéro malware exécutable, zéro attaque.
 */
export const CYBER_RANGE_SCENARIOS: CyberRangeScenario[] = [
  {
    id: 'cyber_1_compromised',
    order: 1,
    title: '1. Compte utilisateur compromis (Simulation)',
    difficulty: 'Niveau 1',
    minAge: 8,
    situation:
      'Dans le journal fictif de la société école Kivu-Distrib, le compte "j.mbala_sim" s’est connecté à 03h14 depuis un terminal inconnu alors que l’utilisateur était déconnecté.',
    fictionalNotice: 'Données 100% fictives · Aucun identifiant réel utilisé.',
    clues: [
      'Alerte : 5 échecs successifs puis 1 succès à 03h14.',
      'Absence de double authentification (2FA) sur ce compte fictif.',
      'Aucune modification de fichier critique n’a encore été enregistrée.',
    ],
    causeOptions: [
      'Mot de passe faible réutilisé et absence de validation à deux facteurs (2FA)',
      'Erreur d’affichage de l’écran d’accueil',
      'Surcharge normale de la calculatrice hors-ligne',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Élevé',
    recommendedAction:
      'Révoquer immédiatement la session fictive active, forcer le renouvellement sécurisé de l’accès, activer la double vérification et auditer les dernières actions.',
    reportChecklist: ['Horodatage exact', 'Sessions révoquées', '2FA activée', 'Vérification des journaux'],
  },
  {
    id: 'cyber_2_phishing',
    order: 2,
    title: '2. Détection d’hameçonnage (Phishing)',
    difficulty: 'Niveau 1',
    minAge: 6,
    situation:
      'Un message simulé imitant la direction financière demande de cliquer sur "http://paiement-urgent-fictif.example" et de saisir un code secret dans les 10 minutes.',
    fictionalNotice: 'Adresse d’exemple non active (.example) · Zéro lien réel.',
    clues: [
      'Pression d’urgence artificielle ("dans les 10 minutes").',
      'Nom de domaine différent du domaine officiel de l’organisation.',
      'Demande directe de code confidentiel par messagerie.',
    ],
    causeOptions: [
      'Tentative d’ingénierie sociale exploitant l’urgence et un domaine sosie',
      'Mise à jour officielle du navigateur web',
      'Facture mensuelle régulière du fournisseur d’eau',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Élevé',
    recommendedAction:
      'Ne jamais cliquer ni saisir de code, signaler le message au responsable sécurité, vérifier le vrai expéditeur par un autre canal (téléphone interne).',
    reportChecklist: ['Domaine suspect relevé', 'Alerte équipe envoyée', 'Aucun secret saisi'],
  },
  {
    id: 'cyber_3_permissions',
    order: 3,
    title: '3. Permissions d’accès excessives',
    difficulty: 'Niveau 2',
    minAge: 10,
    situation:
      'Un stagiaire virtuel chargé uniquement de lire les catalogues produits dispose par erreur des droits de suppression sur la base comptable simulée.',
    fictionalNotice: 'Environnement pédagogique isolé AEHS.',
    clues: [
      'Rôle attribué : "Lecteur_Catalogue".',
      'Permission réelle détectée : "ecriture_suppression_toutes_collections".',
      'Principe du moindre privilège non respecté.',
    ],
    causeOptions: [
      'Attribution de droits globaux par défaut au lieu de permissions granulaires par rôle',
      'Écran en mode sombre activé',
      'Vitesse de connexion internet élevée',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Critique',
    recommendedAction:
      'Restreindre le rôle au seul droit de lecture sur le catalogue, appliquer le principe du moindre privilège et tester les règles d’accès côté serveur.',
    reportChecklist: ['Matrice des rôles corrigée', 'Tests de refus vérifiés', 'Journal d’audit consigné'],
  },
  {
    id: 'cyber_4_leak',
    order: 4,
    title: '4. Fuite de données fictives (Export non chiffré)',
    difficulty: 'Niveau 2',
    minAge: 12,
    situation:
      'Un fichier CSV fictif contenant 200 noms et adresses factices a été déposé dans un dossier public accessible sans authentification.',
    fictionalNotice: 'Jeu de données synthétique généré à des fins d’exercice.',
    clues: [
      'Dossier configuré en lecture publique sans jeton d’accès.',
      'Données nominatives non anonymisées.',
      'Journal d’accès montrant 4 téléchargements externes simulés.',
    ],
    causeOptions: [
      'Dossier de partage laissé public avec données sensibles en clair',
      'Sauvegarde locale chiffrée sur le poste',
      'Compression normale d’un document texte',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Critique',
    recommendedAction:
      'Fermer l’accès public immédiatement, anonymiser/pseudonymiser les exports statistiques, notifier les parties concernées et activer des liens temporaires authentifiés.',
    reportChecklist: ['Accès public fermé', 'Export anonymisé', 'Traçabilité des accès'],
  },
  {
    id: 'cyber_5_network',
    order: 5,
    title: '5. Activité réseau inhabituelle (Simulation)',
    difficulty: 'Niveau 3',
    minAge: 13,
    situation:
      'Un poste fictif de comptabilité envoie 14 000 requêtes vers un port externe inconnu chaque heure pendant la pause de midi.',
    fictionalNotice: 'Télémétrie fictive en laboratoire textuel.',
    clues: [
      'Volume sortant multiplié par 80 par rapport à la moyenne historique.',
      'Trafic sur un port non utilisé par le logiciel comptable.',
      'Processus inconnu lancé depuis le dossier Téléchargements.',
    ],
    causeOptions: [
      'Tâche non autorisée effectuant des appels répétitifs automatisés en arrière-plan',
      'Impression normale d’un bilan de fin d’année',
      'Lecture vocale hors-ligne d’un cours',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Élevé',
    recommendedAction:
      'Isoler le poste virtuel du réseau interne sans l’éteindre brutalement, bloquer la destination sortante au pare-feu et analyser le processus dans un bac à sable.',
    reportChecklist: ['Poste isolé', 'Port filtré', 'Preuves horodatées conservées'],
  },
  {
    id: 'cyber_6_server_incident',
    order: 6,
    title: '6. Incident serveur simulé (Saturation / Erreur 503)',
    difficulty: 'Niveau 3',
    minAge: 14,
    situation:
      'Le portail fictif de soumission des devoirs répond par des erreurs 503 après un pic de requêtes sans limitation de débit.',
    fictionalNotice: 'Simulation défensive sans outil d’attaque.',
    clues: [
      'Taux d’erreur HTTP 503 passé à 64% en 5 minutes.',
      'Absence de limitation de requêtes par IP/session (rate-limiting).',
      'La base de données reste intègre mais les connexions sont saturées.',
    ],
    causeOptions: [
      'Saturation des connexions faute de rate-limiting et de mise en cache',
      'Couleur des boutons dans l’interface utilisateur',
      'Traduction française des libellés',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Élevé',
    recommendedAction:
      'Activer le rate-limiting sur les endpoints publics, activer le cache sur les lectures statiques et vérifier la file d’attente des écritures critiques.',
    reportChecklist: ['Rate-limiting actif', 'Cache vérifié', 'Intégrité BD confirmée'],
  },
  {
    id: 'cyber_7_malware_noexec',
    order: 7,
    title: '7. Suspicion de pièce jointe piégée (Sans exécution)',
    difficulty: 'Niveau 4',
    minAge: 14,
    situation:
      'Une pièce jointe reçue par courriel simulé porte le nom "Facture_DGI_2026.pdf.exe" (double extension).',
    fictionalNotice: 'Aucun fichier exécutable réel présent dans l’application.',
    clues: [
      'Double extension ".pdf.exe" masquant un programme exécutable.',
      'Signature de fichier ne correspondant pas au format PDF (%PDF-).',
      'Demande de désactiver la protection du poste avant ouverture.',
    ],
    causeOptions: [
      'Usurpation d’extension visant à faire exécuter un programme à la place d’un PDF',
      'Document PDF standard signé numériquement',
      'Tableau CSV exporté depuis un tableur',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Critique',
    recommendedAction:
      'Ne jamais ouvrir ni exécuter le fichier, le placer en quarantaine défensive, bloquer les extensions exécutables en pièce jointe et vérifier les en-têtes MIME côté serveur.',
    reportChecklist: ['Fichier non exécuté', 'Quarantaine effectuée', 'Filtre extensions mis à jour'],
  },
  {
    id: 'cyber_8_app_hardening',
    order: 8,
    title: '8. Sécurisation d’application web fictive',
    difficulty: 'Niveau 4',
    minAge: 15,
    situation:
      'L’audit d’un formulaire fictif révèle que le champ "Nom de l’entreprise" est injecté directement dans du HTML brut et que la clé API privée apparaît dans le bundle navigateur.',
    fictionalNotice: 'Audit de code pédagogique.',
    clues: [
      'Risque XSS via rendu HTML non échappé.',
      'Secret API exposé côté client.',
      'Absence de validation stricte du schéma côté serveur.',
    ],
    causeOptions: [
      'Absence d’échappement des entrées utilisateur et fuite d’un secret côté frontend',
      'Utilisation d’un composant React standard',
      'Police d’écriture à chasse fixe sur les montants',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Critique',
    recommendedAction:
      'Déplacer immédiatement les clés secrètes dans process.env côté serveur (/api/*), utiliser les liaisons sûres React sans HTML brut et valider toutes les entrées côté serveur.',
    reportChecklist: ['Secrets retirés du frontend', 'Échappement XSS appliqué', 'Validation serveur ajoutée'],
  },
  {
    id: 'cyber_9_privacy',
    order: 9,
    title: '9. Incident de confidentialité & mineurs',
    difficulty: 'Niveau 5',
    minAge: 15,
    situation:
      'Un prototype propose d’afficher un classement public avec les vrais noms et âges d’apprenants de 7 à 11 ans et de conserver leurs photos de cahier indéfiniment.',
    fictionalNotice: 'Cas de conformité & éthique des données.',
    clues: [
      'Exposition publique nominative de comptes mineurs (3–12 ans).',
      'Rétention non justifiée d’images temporaires.',
      'Absence de minimisation et de consentement documenté.',
    ],
    causeOptions: [
      'Violation des principes de protection renforcée des mineurs et de minimisation des données',
      'Calcul exact de la progression en heures',
      'Sauvegarde hors-ligne des cours publics',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Critique',
    recommendedAction:
      'Supprimer le classement nominatif pour les mineurs, supprimer immédiatement les images temporaires après extraction pédagogique et appliquer la minimisation des données.',
    reportChecklist: ['Profils mineurs masqués', 'Rétention temporaire supprimée', 'Audit conformité validé'],
  },
  {
    id: 'cyber_10_response_plan',
    order: 10,
    title: '10. Plan de réponse à incident & continuité (PCA/PRA)',
    difficulty: 'Niveau 5',
    minAge: 16,
    situation:
      'À la suite d’une panne majeure simulée, l’équipe doit restaurer l’activité en moins de 2 heures (RTO) sans perdre plus de 15 minutes de données (RPO).',
    fictionalNotice: 'Exercice de continuité d’activité AEHS.',
    clues: [
      'Objectif RTO < 2h et RPO < 15 min.',
      'Sauvegarde chiffrée isolée disponible.',
      'Journal d’événements append-only à rejouer après vérification d’intégrité.',
    ],
    causeOptions: [
      'Nécessité d’exécuter dans l’ordre : contenir, vérifier la sauvegarde isolée, restaurer, tester et documenter le retour d’expérience',
      'Réinitialiser toutes les progressions à zéro sans diagnostic',
      'Ignorer les journaux d’erreurs et relancer immédiatement en production',
    ],
    correctCauseIndex: 0,
    riskLevel: 'Élevé',
    recommendedAction:
      'Exécuter la check-list PCA : 1) Isolation & diagnostic, 2) Test de restauration en bac à sable, 3) Réconciliation append-only, 4) Réouverture contrôlée & rapport post-incident.',
    reportChecklist: ['RPO/RTO mesurés', 'Restauration testée', 'Rapport post-incident livré'],
  },
];

/**
 * Chantier 9 — 11 Rôles du Monde Professionnel Virtuel AEHS
 */
export const VIRTUAL_WORLD_ROLES: VirtualWorldRole[] = [
  {
    id: 'role_admin_assistant',
    title: 'Assistant Administratif',
    department: 'Secrétariat Général & Conformité',
    minStageOrder: 9,
    missionBrief: 'Classer 6 courriers urgents, rédiger un ordre du jour de comité et signaler les pièces manquantes.',
    documentsProvided: ['4 courriers fournisseurs', '1 mise en demeure fiscale fictive', '1 note RH interne'],
    aiColleagues: [
      { name: 'Mme Ngalula (IA)', role: 'Directrice Administrative', stance: 'Exige rigueur et traçabilité.' },
      { name: 'M. Kalombo (IA)', role: 'Juriste OHADA', stance: 'Vérifie les délais légaux de réponse.' },
      { name: 'Céline (IA)', role: 'Chargée d’Accueil', stance: 'Remonte les urgences clients.' },
    ],
    constraints: ['Respecter le délai de 48h sur les notifications officielles', 'Ne jamais divulguer les salaires internes'],
    deliverablePrompt: 'Rédigez votre note de classement par ordre de priorité avec action et responsable pour chaque dossier.',
    evaluationCriteria: ['Priorisation exacte', 'Respect de la confidentialité', 'Clarté administrative'],
  },
  {
    id: 'role_junior_accountant',
    title: 'Comptable Junior (Dossier 15 Factures)',
    department: 'Comptabilité SYSCOHADA',
    minStageOrder: 9,
    missionBrief:
      'Vous recevez 15 factures, 8 reçus de caisse, 3 relevés bancaires, 2 contrats et 1 tableau de stocks pour produire une situation financière cohérente.',
    documentsProvided: ['15 factures (ventes/achats)', '8 reçus de caisse', '3 relevés bancaires', '2 contrats', '1 état des stocks'],
    aiColleagues: [
      { name: 'M. Mukendi (IA)', role: 'Chef Comptable', stance: 'Contrôle strictement Débit = Crédit et pièces justificatives.' },
      { name: 'Mme Ilunga (IA)', role: 'Trésorière', stance: 'Pointe chaque écart de rapprochement bancaire.' },
      { name: 'Audit Interne (IA)', role: 'Auditeur', stance: 'Rejette toute écriture sans pièce datée.' },
    ],
    constraints: ['Chaque écriture doit respecter Débit = Crédit', 'Signaler toute facture sans numéro d’identification fiscale'],
    deliverablePrompt: 'Présentez les écritures de régularisation, les anomalies détectées et l’impact sur la trésorerie et le BFR.',
    evaluationCriteria: ['Exactitude des comptes SYSCOHADA', 'Détection des écarts de caisse/banque', 'Justification documentée'],
  },
  {
    id: 'role_finance_assistant',
    title: 'Assistant Financier',
    department: 'Finance & Trésorerie',
    minStageOrder: 10,
    missionBrief: 'Construire un plan de trésorerie glissant sur 12 semaines avec un choc de retard client de 30 jours.',
    documentsProvided: ['Budget prévisionnel', 'Échéancier fournisseurs', 'Balance âgée clients'],
    aiColleagues: [
      { name: 'DAF (IA)', role: 'Directeur Financier', stance: 'Refuse toute rupture de trésorerie non anticipée.' },
      { name: 'Banquier (IA)', role: 'Chargé d’Affaires', stance: 'Évalue le besoin de ligne de découvert.' },
      { name: 'Recouvrement (IA)', role: 'Analyste Crédit', stance: 'Négocie l’échelonnement client.' },
    ],
    constraints: ['Maintenir une encaisse minimale de sécurité de 1 500 USD'],
    deliverablePrompt: 'Proposez le plan d’action trésorerie semaine par semaine avec arbitrages paiements/relances.',
    evaluationCriteria: ['Calcul exact du solde cumulé', 'Mesures réalistes sans destruction commerciale'],
  },
  {
    id: 'role_commercial',
    title: 'Commercial B2B',
    department: 'Ventes & Relation Client',
    minStageOrder: 9,
    missionBrief: 'Négocier un contrat annuel tout en protégeant la marge brute face à une demande de remise de 18%.',
    documentsProvided: ['Grille tarifaire', 'Coût de revient unitaire', 'Historique d’achat du client'],
    aiColleagues: [
      { name: 'Directeur Commercial (IA)', role: 'Superviseur', stance: 'Interdit toute vente à perte.' },
      { name: 'Client B2B (IA)', role: 'Acheteur', stance: 'Teste votre fermeté sur le prix.' },
      { name: 'Contrôleur de Gestion (IA)', role: 'Analyste Marge', stance: 'Vérifie la marge nette après remise.' },
    ],
    constraints: ['Marge nette minimale requise : 20%'],
    deliverablePrompt: 'Formulez votre contre-proposition commerciale chiffrée (remise sur volume, délai de paiement, engagement trimestriel).',
    evaluationCriteria: ['Préservation de la marge', 'Qualité argumentative', 'Conditions de paiement sécurisées'],
  },
  {
    id: 'role_market_analyst',
    title: 'Analyste de Marché',
    department: 'Études & Stratégie',
    minStageOrder: 10,
    missionBrief: 'Évaluer l’opportunité d’ouvrir un second point de vente dans un marché concurrentiel en distinguant faits et hypothèses.',
    documentsProvided: ['Enquête terrain fictive (120 répondants)', 'Relevé prix concurrents', 'Coûts locatifs'],
    aiColleagues: [
      { name: 'DG (IA)', role: 'Directeur Général', stance: 'Veut des chiffres vérifiables, pas des promesses.' },
      { name: 'Chercheur Stats (IA)', role: 'Méthodologue', stance: 'Vérifie la taille d’échantillon et les biais.' },
      { name: 'Chef Secteur (IA)', role: 'Opérations', stance: 'Rappelle les contraintes logistiques locales.' },
    ],
    constraints: ['Séparer explicitement données observées, estimations et hypothèses'],
    deliverablePrompt: 'Rédigez une recommandation Go / No-Go chiffrée avec seuil de rentabilité et risques majeurs.',
    evaluationCriteria: ['Distinction faits/hypothèses', 'Cohérence du seuil de rentabilité', 'Recommandation argumentée'],
  },
  {
    id: 'role_legal_assistant',
    title: 'Assistant Juridique OHADA',
    department: 'Juridique & Contentieux',
    minStageOrder: 11,
    missionBrief: 'Auditer un contrat de prestation informatique et préparer une mise en demeure de recouvrement conforme OHADA.',
    documentsProvided: ['Projet de contrat (8 articles)', 'Facture impayée échue depuis 45 jours', 'Bon de livraison signé'],
    aiColleagues: [
      { name: 'Directrice Juridique (IA)', role: 'Avocate Conseil', stance: 'Exige des références exactes vérifiées.' },
      { name: 'Fournisseur (IA)', role: 'Partie adverse', stance: 'Tente d’imposer une clause de compétence abusive.' },
      { name: 'Compliance (IA)', role: 'Conformité', stance: 'Contrôle la validité réglementaire.' },
    ],
    constraints: ['Ne jamais inventer d’article de loi : signaler toute incertitude'],
    deliverablePrompt: 'Listez les clauses à risque et rédigez le projet de clause rectifiée et la trame de mise en demeure.',
    evaluationCriteria: ['Identification des clauses piégées', 'Rigueur des preuves', 'Absence d’affirmation non vérifiée'],
  },
  {
    id: 'role_logistics',
    title: 'Responsable Logistique',
    department: 'Chaîne d’Approvisionnement',
    minStageOrder: 10,
    missionBrief: 'Éviter une rupture sur 3 références critiques malgré un retard portuaire de 12 jours.',
    documentsProvided: ['État des stocks', 'Commandes en transit', 'Coûts fret routier vs urgent'],
    aiColleagues: [
      { name: 'Magasinier Chef (IA)', role: 'Entrepôt', stance: 'Signale l’espace réel disponible.' },
      { name: 'Transitaire (IA)', role: 'Douane', stance: 'Communique les frais de dédouanement.' },
      { name: 'DAF (IA)', role: 'Finance', stance: 'Plafonne le surcoût de transport.' },
    ],
    constraints: ['Ne pas dépasser 15% de surcoût logistique sur le lot'],
    deliverablePrompt: 'Établissez le plan de réallocation des stocks et d’achat d’urgence fractionné.',
    evaluationCriteria: ['Zéro rupture critique', 'Respect du plafond de coût', 'Calcul exact des jours de stock'],
  },
  {
    id: 'role_junior_auditor',
    title: 'Auditeur Junior',
    department: 'Audit & Contrôle Interne',
    minStageOrder: 12,
    missionBrief: 'Contrôler un cycle Achats-Fournisseurs et détecter 3 failles de séparation des tâches ou doublons de factures.',
    documentsProvided: ['Grand livre fournisseurs fictif', 'Procédure d’achat interne', 'Échantillon de 10 paiements'],
    aiColleagues: [
      { name: 'Associé Signataire (IA)', role: 'Chef de Mission', stance: 'Exige des preuves matérielles avant toute conclusion.' },
      { name: 'Contrôleur Interne (IA)', role: 'Risques', stance: 'Classe chaque anomalie par niveau de criticité.' },
      { name: 'Comptable Audité (IA)', role: 'Interlocuteur', stance: 'Apporte des réponses contradictoires à vérifier.' },
    ],
    constraints: ['Appliquer la vérification contradictoire avant toute accusation'],
    deliverablePrompt: 'Produisez la feuille de révélation d’audit : Fait observé, Risque, Preuve manquante et Recommandation corrective.',
    evaluationCriteria: ['Objectivité des constats', 'Preuves exactes', 'Pertinence des contrôles proposés'],
  },
  {
    id: 'role_marketing',
    title: 'Responsable Marketing',
    department: 'Croissance & Acquisition',
    minStageOrder: 10,
    missionBrief: 'Allouer un budget modeste de 1 200 USD sur 3 canaux mesurables sans dégrader le coût d’acquisition client (CAC).',
    documentsProvided: ['Données campagnes précédentes', 'Taux de conversion par canal', 'Marge moyenne par client'],
    aiColleagues: [
      { name: 'Directeur Stratégie (IA)', role: 'Direction', stance: 'Exige un ROI vérifiable à 60 jours.' },
      { name: 'Analyste Data (IA)', role: 'Attribution', stance: 'Rejette les indicateurs de vanité.' },
      { name: 'Service Client (IA)', role: 'Qualité', stance: 'Mesure la rétention après achat.' },
    ],
    constraints: ['LTV / CAC doit rester >= 3'],
    deliverablePrompt: 'Présentez la répartition budgétaire, les objectifs chiffrés par canal et le mécanisme de mesure.',
    evaluationCriteria: ['Calcul correct du CAC et ROI', 'Priorisation des canaux rentables'],
  },
  {
    id: 'role_cfo',
    title: 'Directeur Financier (CFO)',
    department: 'Direction Financière',
    minStageOrder: 13,
    missionBrief: 'Arbitrer entre emprunt bancaire, réinvestissement des bénéfices et ouverture minoritaire du capital pour financer une expansion.',
    documentsProvided: ['États financiers N-1 et N', 'Term-sheet bancaire simulée', 'Projection de flux sur 3 ans'],
    aiColleagues: [
      { name: 'PDG (IA)', role: 'Président', stance: 'Veut conserver le contrôle majoritaire.' },
      { name: 'Comité Crédit (IA)', role: 'Banque', stance: 'Exige un ratio Dette Nette / EBITDA < 3.' },
      { name: 'Auditeur Externe (IA)', role: 'Commissaire', stance: 'Contrôle la soutenabilité des hypothèses.' },
    ],
    constraints: ['Maintenir la solvabilité et le contrôle stratégique'],
    deliverablePrompt: 'Rédigez la note d’arbitrage de structure financière avec chiffrage du coût moyen du capital et des risques.',
    evaluationCriteria: ['Maîtrise des ratios de solvabilité', 'Cohérence financière', 'Protection de la gouvernance'],
  },
  {
    id: 'role_ceo',
    title: 'Directeur Général (CEO)',
    department: 'Direction Générale',
    minStageOrder: 14,
    missionBrief: 'Piloter une crise simultanée : hausse fournisseur 12%, retard client 30 jours et départ d’un cadre clé.',
    documentsProvided: ['Tableau de bord complet', 'Note juridique contrats', 'Situation sociale'],
    aiColleagues: [
      { name: 'CFO (IA)', role: 'Finance', stance: 'Alerte sur le point mort de trésorerie.' },
      { name: 'DRH (IA)', role: 'Capital Humain', stance: 'Propose un plan de continuité des compétences.' },
      { name: 'Conseil d’Admin (IA)', role: 'Gouvernance', stance: 'Évalue la responsabilité et la transparence.' },
    ],
    constraints: ['Protéger la trésorerie, la conformité légale et la continuité opérationnelle sur 90 jours'],
    deliverablePrompt: 'Livrez le plan de redressement exécutif à 30/60/90 jours avec indicateurs de suivi et plan de communication.',
    evaluationCriteria: ['Vision transversale', 'Cohérence chiffrée', 'Leadership éthique et réaliste'],
  },
];
