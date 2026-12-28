import type { VirtualLifeState } from '../types/virtualLife.ts';

export const COMPETENCY_REGISTRY_VERSION = '2026.1';

export type CompetencyMasteryLevel =
  | 'non_demontree'
  | 'seance_validee'
  | 'en_progression'
  | 'demontree'
  | 'transferable';

export const COMPETENCY_MASTERY_LABELS: Record<CompetencyMasteryLevel, string> = {
  non_demontree: 'Non encore engagée',
  seance_validee: 'Séance validée (5/6 atteint)',
  en_progression: 'Compétence en progression',
  demontree: 'Compétence démontrée (autonome)',
  transferable: 'Compétence transférable (situation nouvelle)',
};

export type Set4JobsSectorId =
  | 'agriculture'
  | 'mines_energie'
  | 'transport_logistique'
  | 'industrie_fabrication'
  | 'tourisme_services'
  | 'numerique_tech';

export interface Set4JobsSector {
  id: Set4JobsSectorId;
  label: string;
  keySkills: string[];
  rdcContextNote: string;
}

export const SET4JOBS_RDC_SECTORS: Set4JobsSector[] = [
  {
    id: 'agriculture',
    label: 'Agriculture & agro-industrie',
    keySkills: ['Gestion d’exploitation', 'Transformation', 'Stockage', 'Distribution', 'Comptabilité agricole', 'Commercialisation'],
    rdcContextNote: 'Secteur prioritaire majeur pour l’emploi en RDC (environ 57 % de l’emploi selon les estimations Banque mondiale 2024 citées dans le cahier de référence).',
  },
  {
    id: 'mines_energie',
    label: 'Mines & énergie',
    keySkills: ['Gestion de projets', 'Achats', 'Logistique minière', 'Contrôle de gestion', 'Sécurité', 'Gestion environnementale'],
    rdcContextNote: 'Chaînes d’approvisionnement, redevances et contrôle des coûts en contexte d’exportations stratégiques.',
  },
  {
    id: 'transport_logistique',
    label: 'Transport & logistique',
    keySkills: ['Gestion des stocks', 'Approvisionnement', 'Transit', 'Planification', 'Analyse des coûts'],
    rdcContextNote: 'Optimisation des délais et coûts de fret entre corridors portuaires, fluviaux et routiers.',
  },
  {
    id: 'industrie_fabrication',
    label: 'Industrie & fabrication',
    keySkills: ['Production', 'Qualité', 'Maintenance', 'Organisation industrielle', 'Gestion des opérations'],
    rdcContextNote: 'Suivi du prix de revient industriel, des rebuts et des capacités machines.',
  },
  {
    id: 'tourisme_services',
    label: 'Tourisme & services',
    keySkills: ['Accueil', 'Gestion commerciale', 'Service clientèle', 'Gestion hôtelière', 'Marketing'],
    rdcContextNote: 'Fidélisation client, tarification et qualité de service dans les PME de services.',
  },
  {
    id: 'numerique_tech',
    label: 'Numérique & technologies',
    keySkills: ['Bureautique', 'Gestion de données', 'IA appliquée', 'Marketing digital', 'Cybersécurité', 'Outils de gestion'],
    rdcContextNote: 'Compétences transversales prioritaires pour combler l’écart entre formation et marché du travail.',
  },
];

export interface CompetencyRecord {
  id: string;
  version: string;
  title: string;
  domain: string;
  prerequisites: string[];
  objective: string;
  expectedProofs: string[];
  progressionSteps: {
    decouverte: string;
    applicationGuidee: string;
    applicationAutonome: string;
    transfert: string;
  };
  minStageOrder: number;
  sectors: Set4JobsSectorId[];
  relatedProfessions: string[];
  linkedCourseKeywords: string[];
  pilotTrackId?: 'assistant_gestion_pme';
  obsolescenceStatus: 'actuelle' | 'a_actualiser';
}

export const CENTRAL_COMPETENCY_REGISTRY: CompetencyRecord[] = [
  {
    id: 'COM-GES-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Calculer et interpréter la marge commerciale',
    domain: 'Gestion commerciale',
    prerequisites: ['Addition', 'Soustraction', 'Multiplication', 'Pourcentage'],
    objective: 'Déterminer la marge brute, le taux de marge et évaluer la rentabilité réelle d’une vente.',
    expectedProofs: [
      'Identifier le prix d’achat et le prix de vente',
      'Calculer la marge en valeur et le taux de marge',
      'Expliquer la rentabilité nette d’une vente',
    ],
    progressionSteps: {
      decouverte: 'Comprendre la différence entre prix de vente, coût d’achat et marge.',
      applicationGuidee: 'Calculer une marge sur des exemples chiffrés guidés.',
      applicationAutonome: 'Résoudre un cas commercial complet sans assistance.',
      transfert: 'Conseiller un commerçant sur la fixation de son prix de vente.',
    },
    minStageOrder: 5,
    sectors: ['agriculture', 'tourisme_services', 'industrie_fabrication'],
    relatedProfessions: ['Assistant de gestion PME', 'Gestionnaire commercial', 'Gérant de boutique'],
    linkedCourseKeywords: ['commerce', 'marge', 'prix', 'march', 'vente', 'rentabilit'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-CPT-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Enregistrer les opérations comptables (SYSCOHADA)',
    domain: 'Comptabilité & Audit',
    prerequisites: ['COM-GES-001', 'Logique de partie double'],
    objective: 'Passer des écritures équilibrées au journal, tenir la balance et interpréter le bilan.',
    expectedProofs: [
      'Saisir des opérations comptables à partir de pièces justificatives',
      'Produire un journal équilibré Débit = Crédit',
      'Préparer une balance et expliquer l’équilibre Actif/Passif',
    ],
    progressionSteps: {
      decouverte: 'Distinguer actif, passif, charges et produits.',
      applicationGuidee: 'Enregistrer des factures d’achat et de vente simples.',
      applicationAutonome: 'Établir un journal et une balance sans aide IA.',
      transfert: 'Produire la clôture mensuelle d’une PME fictive complète.',
    },
    minStageOrder: 8,
    sectors: ['mines_energie', 'industrie_fabrication', 'agriculture', 'tourisme_services'],
    relatedProfessions: ['Assistant comptable', 'Assistant de gestion PME', 'Contrôleur de gestion junior'],
    linkedCourseKeywords: ['syscohada', 'compta', 'bilan', 'journal', 'balance', 'audit'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-FIN-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Construire et piloter un tableau de trésorerie',
    domain: 'Finance & Trésorerie',
    prerequisites: ['COM-GES-001'],
    objective: 'Anticiper les encaissements, décaissements, BFR et alertes de liquidité.',
    expectedProofs: [
      'Construire un tableau de trésorerie mensuel prévisionnel',
      'Réaliser un rapprochement bancaire exact',
      'Proposer des mesures correctives en cas de déficit',
    ],
    progressionSteps: {
      decouverte: 'Distinguer résultat comptable et trésorerie disponible.',
      applicationGuidee: 'Compléter un budget de trésorerie sur 3 mois.',
      applicationAutonome: 'Détecter un trou de trésorerie causé par un délai client.',
      transfert: 'Défendre un plan de trésorerie face à un banquier simulé.',
    },
    minStageOrder: 9,
    sectors: ['transport_logistique', 'mines_energie', 'agriculture', 'tourisme_services'],
    relatedProfessions: ['Assistant de gestion PME', 'Trésorier junior', 'Analyste financier'],
    linkedCourseKeywords: ['trésorerie', 'tresorerie', 'budget', 'bfr', 'frng', 'financ', 'banq'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-FISC-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Appliquer les obligations fiscales et sociales RDC (sourcées)',
    domain: 'Fiscalité & Conformité',
    prerequisites: ['COM-CPT-001'],
    objective: 'Calculer TVA (16 %), IBP et charges sociales CNSS/ONEM en se référant au registre officiel daté.',
    expectedProofs: [
      'Calculer TVA collectée, déductible et nette',
      'Comparer IBP 30 % et minimum fiscal 1 % du CA',
      'Citer la source officielle datée du registre AEHS',
    ],
    progressionSteps: {
      decouverte: 'Identifier les impôts et organismes en vigueur (DGI, CNSS, ONEM, DGRAD).',
      applicationGuidee: 'Vérifier une facture TVA 16 % avec le registre.',
      applicationAutonome: 'Établir une simulation fiscale complète sans recourir à un texte abrogé (ex. ICA).',
      transfert: 'Auditer la conformité fiscale d’une PME fictive.',
    },
    minStageOrder: 9,
    sectors: ['mines_energie', 'industrie_fabrication', 'tourisme_services'],
    relatedProfessions: ['Assistant comptable', 'Assistant administratif', 'Fiscaliste junior'],
    linkedCourseKeywords: ['fisc', 'tva', 'ibp', 'dgi', 'cnss', 'ohada', 'droit', 'imp'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-LOG-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Optimiser la gestion des stocks et approvisionnements',
    domain: 'Logistique & Opérations',
    prerequisites: ['COM-GES-001'],
    objective: 'Éviter les ruptures et surstocks en calculant le coût de revient et le point de commande.',
    expectedProofs: [
      'Réaliser une fiche de stock cohérente',
      'Mesurer l’impact d’une hausse du fret sur la marge',
      'Planifier un réapprovisionnement réaliste',
    ],
    progressionSteps: {
      decouverte: 'Identifier les coûts de commande, de stockage et de rupture.',
      applicationGuidee: 'Tenir un tableau d’entrées/sorties simple.',
      applicationAutonome: 'Réagir à un retard fournisseur dans un scénario PME.',
      transfert: 'Concevoir une politique de stock pour une coopérative agricole ou un distributeur.',
    },
    minStageOrder: 8,
    sectors: ['transport_logistique', 'agriculture', 'industrie_fabrication'],
    relatedProfessions: ['Assistant logistique', 'Gestionnaire de stocks', 'Assistant de gestion PME'],
    linkedCourseKeywords: ['stock', 'logistiq', 'approvisionn', 'opérat', 'transport'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-COM-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Produire et défendre un rapport professionnel de gestion',
    domain: 'Communication & Pilotage',
    prerequisites: ['COM-GES-001'],
    objective: 'Synthétiser des chiffres exacts, rédiger des recommandations claires et soutenir oralement.',
    expectedProofs: [
      'Présenter un rapport cohérent avec les tableaux chiffrés',
      'Expliquer les hypothèses et limites',
      'Défendre le dossier en 90 secondes devant le jury IA',
    ],
    progressionSteps: {
      decouverte: 'Structurer un compte rendu professionnel clair.',
      applicationGuidee: 'Rédiger un mémo à partir de données fournies.',
      applicationAutonome: 'Présenter un résultat de simulation sans contradiction chiffrée.',
      transfert: 'Soutenir un diagnostic PME complet devant un jury multi-rôles.',
    },
    minStageOrder: 7,
    sectors: ['tourisme_services', 'numerique_tech', 'mines_energie', 'agriculture'],
    relatedProfessions: ['Assistant de gestion PME', 'Assistant administratif', 'Chargé de reporting'],
    linkedCourseKeywords: ['rapport', 'rédact', 'redact', 'communic', 'éloquen', 'synth', 'projet', 'leadership'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
  {
    id: 'COM-NUM-001',
    version: COMPETENCY_REGISTRY_VERSION,
    title: 'Exploiter les outils numériques et données de gestion',
    domain: 'Numérique & Données',
    prerequisites: ['Logique de base'],
    objective: 'Organiser des données chiffrées, détecter les anomalies et vérifier les sources numériques.',
    expectedProofs: [
      'Détecter un double paiement ou une incohérence de relevé',
      'Vérifier la fiabilité d’une source documentaire',
      'Utiliser l’IA avec transparence (déclaration des contributions)',
    ],
    progressionSteps: {
      decouverte: 'Comprendre la valeur de la donnée fiable et de la cybersécurité de base.',
      applicationGuidee: 'Nettoyer et rapprocher un tableau de transactions simulées.',
      applicationAutonome: 'Identifier une tentative de fraude ou un faux reçu pédagogique.',
      transfert: 'Produire un tableau de bord de suivi numérique pour une PME.',
    },
    minStageOrder: 7,
    sectors: ['numerique_tech', 'transport_logistique', 'mines_energie', 'tourisme_services'],
    relatedProfessions: ['Assistant administratif digital', 'Analyste données junior', 'Assistant de gestion PME'],
    linkedCourseKeywords: ['numériq', 'numer', 'data', 'cyber', 'informatiq', 'ia', 'excel', 'bureaut'],
    pilotTrackId: 'assistant_gestion_pme',
    obsolescenceStatus: 'actuelle',
  },
];

export interface PilotTrackMilestone {
  id: string;
  order: number;
  title: string;
  deliverable: string;
  competencyId: string;
  targetRoute: string;
}

export const PILOT_TRACK_ASSISTANT_GESTION_PME = {
  id: 'assistant_gestion_pme',
  title: 'Parcours pilote : Assistant de gestion et comptabilité PME',
  version: COMPETENCY_REGISTRY_VERSION,
  summary:
    'Parcours professionnel intégré reliant sciences commerciales, gestion PME, comptabilité SYSCOHADA, trésorerie et fiscalité RDC avant de débloquer d’autres spécialisations.',
  targetRoles: [
    'Assistant comptable',
    'Gestionnaire commercial',
    'Contrôleur de gestion junior',
    'Assistant administratif',
  ],
  disclaimer:
    'Preuve interne de compétences AEHS fondée sur des travaux pratiques évalués — ne constitue pas un diplôme d’État.',
  milestones: [
    {
      id: 'pm_1',
      order: 1,
      title: 'Saisir les opérations comptables & produire un journal',
      deliverable: 'Journal équilibré (Débit = Crédit) à partir de pièces justificatives',
      competencyId: 'COM-CPT-001',
      targetRoute: 'tools_syscohada',
    },
    {
      id: 'pm_2',
      order: 2,
      title: 'Préparer une balance et calculer les marges',
      deliverable: 'Balance vérifiée + tableau de marge et rentabilité',
      competencyId: 'COM-GES-001',
      targetRoute: 'tools_calc',
    },
    {
      id: 'pm_3',
      order: 3,
      title: 'Construire un tableau de trésorerie mensuel',
      deliverable: 'Plan de trésorerie prévisionnel avec alerte liquidité',
      competencyId: 'COM-FIN-001',
      targetRoute: 'tools_rapprochement',
    },
    {
      id: 'pm_4',
      order: 4,
      title: 'Réaliser un rapprochement bancaire & contrôle anomalies',
      deliverable: 'État de rapprochement + détection de doublon/fraude simulée',
      competencyId: 'COM-NUM-001',
      targetRoute: 'enterprise',
    },
    {
      id: 'pm_5',
      order: 5,
      title: 'Vérifier les obligations fiscales et sociales RDC',
      deliverable: 'Synthèse TVA 16 %, IBP, CNSS/ONEM sourcée au registre officiel',
      competencyId: 'COM-FISC-001',
      targetRoute: 'tools_juridique',
    },
    {
      id: 'pm_6',
      order: 6,
      title: 'Élaborer un budget & gérer les stocks PME',
      deliverable: 'Budget d’exploitation et fiche de stock cohérente',
      competencyId: 'COM-LOG-001',
      targetRoute: 'enterprise',
    },
    {
      id: 'pm_7',
      order: 7,
      title: 'Dossier final PME & rapport de gestion devant jury',
      deliverable: 'Dossier fictif complet + présentation orale cohérente avec les chiffres',
      competencyId: 'COM-COM-001',
      targetRoute: 'workshops',
    },
  ] as PilotTrackMilestone[],
};

export interface EvaluatedCompetencyStatus {
  record: CompetencyRecord;
  level: CompetencyMasteryLevel;
  scorePct: number;
  evidenceSummary: string;
  lastValidatedIso?: string;
}

/**
 * Calcule le niveau réel d'une compétence à partir des preuves enregistrées,
 * sans modifier la règle pédagogique de validation 5/6 des séances.
 */
export function evaluateCompetenciesFromLife(
  life: VirtualLifeState
): EvaluatedCompetencyStatus[] {
  const completedSessions = life.completedSessionIds?.length || 0;
  const completedCourses = life.completedCourseIds?.length || 0;
  const completedPractices = life.completedPracticeIds?.length || 0;
  const completedWorkshops = life.completedWorkshopIds?.length || 0;
  const passedJuries = life.passedJuryStageIds?.length || 0;
  const enterpriseCount = life.enterprisePortfolio
    ? Object.keys(life.enterprisePortfolio).length
    : 0;
  const skills = life.skills || { langage: 0, logique: 0, economie: 0, social: 0 };

  return CENTRAL_COMPETENCY_REGISTRY.map((rec) => {
    const primarySkill =
      rec.domain.includes('Comptabilité') ||
      rec.domain.includes('Finance') ||
      rec.domain.includes('Fiscalité') ||
      rec.domain.includes('Gestion')
        ? skills.economie
        : rec.domain.includes('Communication')
        ? skills.langage
        : skills.logique;

    const hasTransferProof =
      passedJuries > 0 || (completedWorkshops > 0 && enterpriseCount > 0 && primarySkill >= 55);
    const hasAutonomousProof =
      completedPractices > 0 || completedWorkshops > 0 || primarySkill >= 45;
    const hasCourseProgress = completedCourses > 0 || primarySkill >= 20;
    const hasSessionValidated = completedSessions > 0;

    let level: CompetencyMasteryLevel = 'non_demontree';
    let scorePct = 0;
    let evidenceSummary = 'Aucune preuve enregistrée pour l’instant.';

    if (hasTransferProof) {
      level = 'transferable';
      scorePct = Math.min(100, Math.max(85, primarySkill + 15));
      evidenceSummary = `Démontrée en situation nouvelle (${completedWorkshops} stage(s)/atelier(s), ${passedJuries} jury(s) validé(s), simulation active).`;
    } else if (hasAutonomousProof) {
      level = 'demontree';
      scorePct = Math.min(84, Math.max(65, primarySkill + 10));
      evidenceSummary = `Application autonome validée (${completedPractices} cas pratique(s), indice ${primarySkill}/100).`;
    } else if (hasCourseProgress) {
      level = 'en_progression';
      scorePct = Math.min(64, Math.max(30, primarySkill));
      evidenceSummary = `Compréhension partielle en cours (${completedCourses} cours terminé(s), indice ${primarySkill}/100).`;
    } else if (hasSessionValidated) {
      level = 'seance_validee';
      scorePct = 25;
      evidenceSummary = `Seuil pédagogique 5/6 atteint sur ${completedSessions} séance(s) : poursuivez vers un exercice autonome.`;
    }

    return {
      record: rec,
      level,
      scorePct,
      evidenceSummary,
    };
  });
}
