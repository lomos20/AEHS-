// ---------------------------------------------------------------------------
// 1. AEHS Mission Exchange & Labor Market Radar (NO invented real job offers!)
// ---------------------------------------------------------------------------
export interface SimulatedMissionTemplate {
  id: string;
  gapLabel: string;
  competencyId: string;
  title: string;
  sector: string;
  scenario: string;
  deliverable: string;
  isSimulated: true; // Toujours distingué d'une vraie offre partenaire
}

export const SIMULATED_MISSION_TEMPLATES: SimulatedMissionTemplate[] = [
  {
    id: 'mis_tresorerie_01',
    gapLabel: 'Faible maîtrise de la trésorerie',
    competencyId: 'COM-FIN-001',
    title: 'Plan de trésorerie mensuel d’un distributeur de Kinshasa',
    sector: 'Commerce & Distribution',
    scenario:
      'Un client important paie avec 30 jours de retard, le loyer augmente et une échéance fiscale approche. L’entreprise dispose de 5 000 USD fictifs.',
    deliverable: 'Tableau de trésorerie prévisionnel + plan d’action pour éviter le découvert.',
    isSimulated: true,
  },
  {
    id: 'mis_compta_01',
    gapLabel: 'Difficulté en comptabilité & rapprochement',
    competencyId: 'COM-CPT-001',
    title: 'Rapprochement comptable et journal d’une PME agricole',
    sector: 'Agriculture & agro-industrie',
    scenario:
      'Vérifiez 5 factures d’achat et ventes, équilibrez le journal Débit/Crédit et repérez une opération en double.',
    deliverable: 'Journal équilibré + état de rapprochement annoté.',
    isSimulated: true,
  },
  {
    id: 'mis_comm_01',
    gapLabel: 'Communication professionnelle insuffisante',
    competencyId: 'COM-COM-001',
    title: 'Pitch exécutif de 90 secondes devant le comité',
    sector: 'Tourisme & services',
    scenario:
      'Présentez une recommandation d’investissement ou de réduction des coûts avec des chiffres cohérents face aux questions du jury IA.',
    deliverable: 'Présentation orale de 90 secondes cohérente avec les tableaux.',
    isSimulated: true,
  },
  {
    id: 'mis_marge_01',
    gapLabel: 'Analyse de rentabilité insuffisante',
    competencyId: 'COM-GES-001',
    title: 'Note de diagnostic de marge et prix de vente',
    sector: 'Transport & logistique',
    scenario:
      'Le coût du carburant grimpe de 18 %. Calculez l’impact sur la marge nette d’une boutique ou d’un transporteur et proposez un ajustement.',
    deliverable: 'Note de diagnostic chiffrée avec seuil de rentabilité.',
    isSimulated: true,
  },
  {
    id: 'mis_num_01',
    gapLabel: 'Hygiène numérique & contrôle interne insuffisants',
    competencyId: 'COM-NUM-001',
    title: 'Audit d’un relevé de paiements électroniques fictif',
    sector: 'Numérique & technologies',
    scenario:
      'Examinez un lot de transactions simulées pour identifier doubles paiements, frais anormaux et faux reçus.',
    deliverable: 'Rapport d’anomalies et procédure de contrôle interne.',
    isSimulated: true,
  },
];

// ---------------------------------------------------------------------------
// 2. Civic Intelligence Lab (RDC) — Aucun tarif/délai inventé, aucun identifiant demandé
// ---------------------------------------------------------------------------
export interface CivicGuideItem {
  id: string;
  levelBand: 'primaire' | 'secondaire' | 'licence' | 'master_doc_pro';
  title: string;
  authority: string;
  officialPortalNote: string;
  stepsToVerify: string[];
  fraudRedFlags: string[];
}

export const CIVIC_INTELLIGENCE_GUIDES: CivicGuideItem[] = [
  {
    id: 'civ_prim_01',
    levelBand: 'primaire',
    title: 'Notions de citoyenneté et respect des règles communes',
    authority: 'École, Commune & Services publics locaux',
    officialPortalNote: 'Se référer aux informations officielles affichées à l’école ou avec un parent.',
    stepsToVerify: [
      'Comprendre pourquoi les règles protègent tout le monde.',
      'Demander l’aide d’un adulte de confiance face à un inconnu.',
    ],
    fraudRedFlags: ['Promesses trop belles venant d’un inconnu', 'Demande de mot de passe ou d’argent'],
  },
  {
    id: 'civ_sec_01',
    levelBand: 'secondaire',
    title: 'Institutions et vérification des documents officiels',
    authority: 'Administration publique RDC & Registres officiels',
    officialPortalNote: 'Vérifier toujours la source officielle (.gouv.cd / portail institutionnel) avant toute démarche.',
    stepsToVerify: [
      'Identifier l’autorité réellement compétente pour la démarche.',
      'Exiger un reçu officiel numéroté portant l’en-tête exact de l’institution.',
      'Ne jamais transmettre de code secret ou d’identifiant personnel.',
    ],
    fraudRedFlags: [
      'Faux intermédiaires promettant une procédure accélérée contre paiement informel',
      'Reçu sans référence vérifiable ou adresse web suspecte',
    ],
  },
  {
    id: 'civ_lic_01',
    levelBand: 'licence',
    title: 'Création d’entreprise et formalités fiscales de base (simulation)',
    authority: 'GUCE / RCCM / DGI / CNSS / ONEM (consulter les portails officiels à jour)',
    officialPortalNote:
      'Tarifs et délais officiels non figés ici : consultez toujours le portail officiel compétent au moment de votre démarche réelle.',
    stepsToVerify: [
      'Choisir la forme juridique adaptée (entreprenant, SARL, SAS, SA — voir AUSCGIE/AUDCG).',
      'Rassembler un dossier fictif complet : statuts, identité, adresse, déclaration.',
      'Identifier les déclarations périodiques auprès de la DGI, CNSS et ONEM.',
    ],
    fraudRedFlags: [
      'Numéro d’impôt ou document RCCM non vérifiable sur le canal officiel',
      'Facturation de frais fictifs sans note de perception officielle',
    ],
  },
  {
    id: 'civ_pro_01',
    levelBand: 'master_doc_pro',
    title: 'Analyse administrative, gouvernance et contrôle des faux documents',
    authority: 'Institutions publiques, DGI, DGRAD, BCC & OHADA',
    officialPortalNote:
      'L’AEHS informe et forme sans jamais se substituer à l’administration congolaise.',
    stepsToVerify: [
      'Recouper dates de publication, dates d’entrée en vigueur et textes modificatifs.',
      'Contrôler la cohérence des montants, références légales et signatures.',
      'Archiver les preuves et tracer chaque validation administrative.',
    ],
    fraudRedFlags: [
      'Application d’un texte abrogé (ex. ICA au lieu de la TVA 16 %)',
      'Portail cloné demandant des identifiants gouvernementaux privés',
    ],
  },
];

// ---------------------------------------------------------------------------
// 3. FieldLab — Observations terrain sécurisées (la photo seule ne suffit jamais)
// ---------------------------------------------------------------------------
export interface FieldLabProtocol {
  id: string;
  title: string;
  levelLabel: string;
  objective: string;
  protocolSteps: string[];
  safetyRules: string;
  requiredProof: string;
}

export const FIELD_LAB_PROTOCOLS: FieldLabProtocol[] = [
  {
    id: 'fl_germ',
    title: 'Observation scientifique : germination d’une graine',
    levelLabel: 'Maternelle / Primaire',
    objective: 'Observer l’évolution d’une graine sur 7 jours et mesurer sa croissance.',
    protocolSteps: [
      'Placer une graine de haricot dans un coton humide avec un adulte.',
      'Noter la taille en millimètres/centimètres chaque matin.',
      'Comparer un pot exposé à la lumière et un pot à l’ombre.',
    ],
    safetyRules: 'Se laver les mains après manipulation. Accompagnement d’un adulte recommandé.',
    requiredProof: 'Carnet de relevés quotidiens + courte explication orale ou écrite (une photo seule ne suffit pas).',
  },
  {
    id: 'fl_inv',
    title: 'Inventaire physique & écarts de stock',
    levelLabel: 'Secondaire / Licence / PME',
    objective: 'Comparer un stock compté physiquement au stock théorique sur fiche.',
    protocolSteps: [
      'Compter au moins 5 articles dans une boutique familiale ou en classe (fictif ou réel autorisé).',
      'Comparer avec le tableau théorique et calculer les écarts en quantité et valeur.',
      'Proposer une cause probable (erreur de saisie, casse, démarque).',
    ],
    safetyRules: 'Demander l’autorisation du responsable avant tout inventaire dans un commerce.',
    requiredProof: 'Tableau d’inventaire signé/daté + calcul des écarts + note d’analyse (une photo seule ne suffit pas).',
  },
  {
    id: 'fl_prix',
    title: 'Relevé statistique des prix sur le marché local',
    levelLabel: 'Secondaire / Université',
    objective: 'Mesurer la dispersion des prix d’un panier simple de 3 produits.',
    protocolSteps: [
      'Relever le prix affiché chez 3 vendeurs différents pour 3 produits courants.',
      'Calculer moyenne, minimum, maximum et écart en %.',
      'Formuler une hypothèse économique expliquant la différence (transport, quantité, emplacement).',
    ],
    safetyRules: 'Respecter les vendeurs et ne pas photographier de personnes sans accord.',
    requiredProof: 'Tableau chiffré des relevés + calculs vérifiables + courte synthèse écrite.',
  },
];
