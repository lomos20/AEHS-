export interface InterdisciplinaryLink {
  id: string;
  fromDomain: string;
  fromStageOrder: number;
  fromLabel: string;
  toDomain: string;
  toStageOrder: number;
  toLabel: string;
  pedagogicalReason: string;
  integrativeProject: string;
}

export interface SpiralCompetencyNode {
  id: string;
  title: string;
  domain: 'langage' | 'logique' | 'economie' | 'social';
  minStageOrder: number;
  prerequisites: string[];
  leadsTo: string[];
  realWorldAnchor: string;
}

export const INTERDISCIPLINARY_LINKS: InterdisciplinaryLink[] = [
  {
    id: 'link_m1_m3_eveil_logique',
    fromDomain: 'Maternelle — Éveil & Dénombrement',
    fromStageOrder: 1,
    fromLabel: 'Compter 1 à 5 objets concrets & tri par utilité',
    toDomain: 'Maternelle 3 — Logique d’Échange',
    toStageOrder: 3,
    toLabel: 'Comparaison juste, partage équitable & notion de besoin vs envie',
    pedagogicalReason:
      'La maîtrise du nombre concret et du tri précède la compréhension de la valeur, de l’échange juste et de l’épargne symbolique dès la petite enfance.',
    integrativeProject: 'Boutique de la classe maternelle : compter les mangues, rendre la monnaie en jetons et tenir son petit panier.',
  },
  {
    id: 'link_p1_p6_calcul_budget',
    fromDomain: 'Primaire — Opérations Fondamentales',
    fromStageOrder: 4,
    fromLabel: 'Addition, soustraction, multiplication & unités de mesure',
    toDomain: 'Primaire 5e–6e — Pourcentages & Budget Familial/Atelier',
    toStageOrder: 6,
    toLabel: 'Calcul de remise, marge unitaire, épargne hebdomadaire et règle de trois',
    pedagogicalReason:
      'Sans maîtrise fluide des quatre opérations, le calcul de marge commerciale ou de pourcentage devient une mémorisation mécanique fragile.',
    integrativeProject: 'Tenir le cahier de recettes et dépenses d’un petit kiosque scolaire sur 4 semaines sans erreur de caisse.',
  },
  {
    id: 'link_s1_s2_maths_compta',
    fromDomain: 'Secondaire 1re–2e — Fractions, Ratios & Proportions',
    fromStageOrder: 7,
    fromLabel: 'Proportions, équations linéaires & lecture de tableaux',
    toDomain: 'Humanités 3e–4e (Tronc Unifié) — Comptabilité Générale & Économie',
    toStageOrder: 8,
    toLabel: 'Équation du bilan (Actif = Passif), TVA à 16 % et marge commerciale',
    pedagogicalReason:
      'La partie double et la distinction HT/TVA reposent directement sur les proportions algébriques et l’équilibre d’une équation.',
    integrativeProject: 'Dossier intégré : facturation conforme, calcul TVA/IBP et bilan équilibré d’une PME de distribution.',
  },
  {
    id: 'link_s2_s3_droit_gestion',
    fromDomain: 'Humanités 3e–4e — Tronc Souverain Unifié AEHS',
    fromStageOrder: 8,
    fromLabel: 'Bilan comptable, droit commercial & logique algébrique',
    toDomain: 'Humanités 5e–6e — Prépa Entrepreneuriat & Cas OHADA',
    toStageOrder: 9,
    toLabel: 'FRNG, BFR, Trésorerie Nette, contrats AUDCG/AUSCGIE et seuil de rentabilité',
    pedagogicalReason:
      'Les mathématiques financières et le droit des sociétés s’unissent pour piloter la solvabilité et prévenir les litiges.',
    integrativeProject: 'Audit complet d’une PME : négociation fournisseur, protection du BFR et rédaction d’un contrat sécurisé.',
  },
  {
    id: 'link_l1_m2_finance_strategie',
    fromDomain: 'Université (L1–L3) — SYSCOHADA, Fiscalité RDC & Économie',
    fromStageOrder: 11,
    fromLabel: 'Journal multi-lignes, paie CNSS/IPR, DGI et analyse financière',
    toDomain: 'Master & Doctorat — Structuration Financière, Recherche & Gouvernance',
    toStageOrder: 14,
    toLabel: 'Valorisation DCF, procédures collectives AUPC, protocoles reproductibles et direction stratégique',
    pedagogicalReason:
      'La stratégie de haut niveau et la recherche scientifique exigent des états financiers fiables, une conformité fiscale vérifiée et des modèles mathématiquement audités.',
    integrativeProject: 'Structuration complète et soutenance devant jury IA d’un projet d’investissement ou de redressement d’entreprise.',
  },
];

export const SPIRAL_COMPETENCY_NODES: SpiralCompetencyNode[] = [
  {
    id: 'comp_operations_base',
    title: 'Opérations fondamentales & ordre de grandeur',
    domain: 'logique',
    minStageOrder: 1,
    prerequisites: [],
    leadsTo: ['comp_pourcentages', 'comp_compta_simple'],
    realWorldAnchor: 'Vérifier une facture fournisseur et éviter les erreurs de caisse.',
  },
  {
    id: 'comp_compta_simple',
    title: 'Comptes, Actif/Passif & Partie Double',
    domain: 'economie',
    minStageOrder: 7,
    prerequisites: ['comp_operations_base'],
    leadsTo: ['comp_economie_valeur', 'comp_compta_syscohada'],
    realWorldAnchor: 'Enregistrer un achat à crédit de 1 000 sans déséquilibrer le bilan.',
  },
  {
    id: 'comp_pourcentages',
    title: 'Pourcentages, marges, taux & actualisation',
    domain: 'logique',
    minStageOrder: 6,
    prerequisites: ['comp_operations_base'],
    leadsTo: ['comp_economie_valeur', 'comp_fiscalite_rdc'],
    realWorldAnchor: 'Calculer l’impact réel d’une hausse fournisseur de +12 % sur la marge.',
  },
  {
    id: 'comp_economie_valeur',
    title: 'Prix, demande, concurrence & création de valeur',
    domain: 'economie',
    minStageOrder: 8,
    prerequisites: ['comp_pourcentages', 'comp_compta_simple'],
    leadsTo: ['comp_compta_syscohada', 'comp_cas_integrateur'],
    realWorldAnchor: 'Arbitrer le prix de vente sans perdre les clients ni vendre à perte.',
  },
  {
    id: 'comp_compta_syscohada',
    title: 'SYSCOHADA révisé, FRNG/BFR & trésorerie',
    domain: 'economie',
    minStageOrder: 9,
    prerequisites: ['comp_compta_simple', 'comp_economie_valeur'],
    leadsTo: ['comp_fiscalite_rdc', 'comp_cas_integrateur'],
    realWorldAnchor: 'Piloter le délai client (DSO) et fournisseur (DPO) pour éviter la rupture de cash.',
  },
  {
    id: 'comp_fiscalite_rdc',
    title: 'Conformité DGI (TVA/IBP/IPR) & Social (CNSS/ONEM)',
    domain: 'social',
    minStageOrder: 11,
    prerequisites: ['comp_pourcentages', 'comp_compta_syscohada'],
    leadsTo: ['comp_cas_integrateur'],
    realWorldAnchor: 'Établir une déclaration conforme et éviter les redressements fiscaux.',
  },
  {
    id: 'comp_cas_integrateur',
    title: 'Cas Intégrateur : Direction, Négociation & Droit OHADA',
    domain: 'economie',
    minStageOrder: 8,
    prerequisites: ['comp_compta_simple', 'comp_economie_valeur'],
    leadsTo: [],
    realWorldAnchor: 'Piloter une PME en crise de trésorerie en protégeant marge, cash et conformité.',
  },
];

export function getLinksForStage(stageOrder: number): InterdisciplinaryLink[] {
  return INTERDISCIPLINARY_LINKS.filter(
    (l) => stageOrder >= l.fromStageOrder - 1 && stageOrder <= l.toStageOrder + 2
  );
}

export function getRecommendedNextCompetency(
  stageOrder: number,
  masteredNodeIds: string[] = []
): SpiralCompetencyNode {
  const masteredSet = new Set(masteredNodeIds);
  const candidate = SPIRAL_COMPETENCY_NODES.find(
    (node) =>
      node.minStageOrder <= stageOrder &&
      !masteredSet.has(node.id) &&
      node.prerequisites.every((p) => masteredSet.has(p))
  );
  return candidate || SPIRAL_COMPETENCY_NODES[Math.min(SPIRAL_COMPETENCY_NODES.length - 1, Math.max(0, stageOrder - 6))];
}
