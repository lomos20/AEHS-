export interface MisconceptionMeta {
  id: string;
  domain:
    | 'syscohada'
    | 'finance'
    | 'analyse'
    | 'algebre'
    | 'droit'
    | 'statistique'
    | 'excel'
    | 'maternelle'
    | 'primaire'
    | 'general';
  label: string;
  remediationRule: string;
}

export const MISCONCEPTION_TAXONOMY: Record<string, MisconceptionMeta> = {
  SYSCOHADA_CLASSE: {
    id: 'SYSCOHADA_CLASSE',
    domain: 'syscohada',
    label: 'Confusion de classe de compte SYSCOHADA',
    remediationRule:
      'Vérifie les 9 classes : 1 Ressources durables, 2 Actif immobilisé, 3 Stocks, 4 Tiers, 5 Trésorerie, 6 Charges, 7 Produits, 8 HAO, 9 Analytique.',
  },
  SYSCOHADA_DEBIT_CREDIT: {
    id: 'SYSCOHADA_DEBIT_CREDIT',
    domain: 'syscohada',
    label: 'Inversion Débit / Crédit',
    remediationRule:
      'Un actif ou une charge augmente au Débit et diminue au Crédit ; un passif ou un produit augmente au Crédit.',
  },
  SYSCOHADA_TVA_OUBLIEE: {
    id: 'SYSCOHADA_TVA_OUBLIEE',
    domain: 'syscohada',
    label: 'TVA 16 % omise ou confondue avec le HT',
    remediationRule:
      'En RDC (Ord.-loi 10/001), la TVA standard de 16 % s’enregistre sur un compte 443/445 distinct et ne constitue pas une charge ou un produit propre.',
  },
  SYSCOHADA_TVA_DOUBLE: {
    id: 'SYSCOHADA_TVA_DOUBLE',
    domain: 'syscohada',
    label: 'TVA incluse deux fois ou prise pour une marge',
    remediationRule:
      'Partir du HT : TVA = HT × 0,16 ; si le montant est TTC, diviser par 1,16 pour retrouver le HT.',
  },
  SYSCOHADA_DESEQUILIBRE: {
    id: 'SYSCOHADA_DESEQUILIBRE',
    domain: 'syscohada',
    label: 'Écriture ou bilan déséquilibré',
    remediationRule:
      'Le total des débits doit toujours égaler exactement le total des crédits pour chaque pièce comptable.',
  },
  FIN_JOURS_ANNEES: {
    id: 'FIN_JOURS_ANNEES',
    domain: 'finance',
    label: 'Confusion entre jours et années dans la durée',
    remediationRule:
      'Convertis toujours la durée dans la même unité que le taux annuel (n jours / 360 ou n mois / 12).',
  },
  FIN_BASE_360: {
    id: 'FIN_BASE_360',
    domain: 'finance',
    label: 'Erreur de convention de décompte des jours (360 vs 365)',
    remediationRule:
      'Respecte explicitement la convention énoncée dans le contrat (base commerciale 360 jours sauf mention contraire 365).',
  },
  FIN_SIMPLE_VS_COMPOSE: {
    id: 'FIN_SIMPLE_VS_COMPOSE',
    domain: 'finance',
    label: 'Intérêts simples appliqués au lieu des intérêts composés',
    remediationRule:
      'En capitalisation composée sur n périodes, les intérêts produisent eux-mêmes des intérêts : Cn = C0 × (1 + i)^n.',
  },
  FIN_ACTUALISATION_INVERS: {
    id: 'FIN_ACTUALISATION_INVERS',
    domain: 'finance',
    label: 'Actualisation inversée (multiplication au lieu de division)',
    remediationRule:
      'Actualiser ramène un flux futur vers aujourd’hui : VA = Fn / (1 + i)^n (toujours ≤ Fn si i > 0).',
  },
  ANA_FACTEUR_DERIVEE: {
    id: 'ANA_FACTEUR_DERIVEE',
    domain: 'analyse',
    label: 'Exposant ou facteur oublié lors de la dérivation',
    remediationRule:
      'La dérivée de a·q^n est a·n·q^(n−1) : n’oublie jamais de multiplier par l’exposant (ex. dérivée de -2q² est -4q).',
  },
  ANA_SIGNE_INVERSE: {
    id: 'ANA_SIGNE_INVERSE',
    domain: 'analyse',
    label: 'Signe inversé dans la dérivée ou l’équation',
    remediationRule:
      'Conserve attentivement le signe devant chaque terme en résolvant f\'(q) = 0.',
  },
  ANA_EXTREMUM_VALEUR: {
    id: 'ANA_EXTREMUM_VALEUR',
    domain: 'analyse',
    label: 'Confusion entre q* (quantité optimale) et P(q*) (valeur du profit)',
    remediationRule:
      'Résoudre P\'(q)=0 donne la quantité optimale q* ; il faut ensuite réinjecter q* dans P(q) (avec la constante) pour trouver le profit maximal.',
  },
  ALG_MATRICE_TERME: {
    id: 'ALG_MATRICE_TERME',
    domain: 'algebre',
    label: 'Produit matriciel effectué terme à terme',
    remediationRule:
      'Le produit A × B multiplie les lignes de A par les colonnes de B, jamais élément par élément.',
  },
  ALG_DETERMINANT: {
    id: 'ALG_DETERMINANT',
    domain: 'algebre',
    label: 'Signe ou ordre inversé dans le déterminant 2×2',
    remediationRule:
      'Pour [[a, b], [c, d]], det = a·d − b·c. Si det = 0, le système n’a pas de solution unique.',
  },
  DROIT_PERSONNE_MORALE: {
    id: 'DROIT_PERSONNE_MORALE',
    domain: 'droit',
    label: 'Confusion entre patrimoine de l’associé et de la société',
    remediationRule:
      'Une société immatriculée au RCCM acquiert la personnalité morale distincte (AUSCGIE OHADA).',
  },
  DROIT_HIERARCHIE_NORMES: {
    id: 'DROIT_HIERARCHIE_NORMES',
    domain: 'droit',
    label: 'Erreur dans la hiérarchie des normes (Constitution / Acte uniforme / Arrêté)',
    remediationRule:
      'En RDC et dans l’espace OHADA, les Actes uniformes priment sur les lois nationales contraires et la Constitution domine l’ordre interne.',
  },
  DROIT_COMMETTANT: {
    id: 'DROIT_COMMETTANT',
    domain: 'droit',
    label: 'Responsabilité du commettant ignorée',
    remediationRule:
      'La victime peut agir contre le préposé fautif ET contre son employeur (commettant) si la faute survient dans l’exercice de la mission.',
  },
  DROIT_ACTE_COMMERCE: {
    id: 'DROIT_ACTE_COMMERCE',
    domain: 'droit',
    label: 'Confusion acte de commerce par nature et acte civil',
    remediationRule:
      'L’achat pour revendre avec intention spéculative constitue un acte de commerce par nature (AUDCG).',
  },
  STAT_MOYENNE_ABERRANTE: {
    id: 'STAT_MOYENNE_ABERRANTE',
    domain: 'statistique',
    label: 'Sensibilité de la moyenne aux valeurs aberrantes',
    remediationRule:
      'Lorsqu’une série contient une valeur extrême (outlier), privilégie la médiane plutôt que la moyenne arithmétique.',
  },
  STAT_MEDIANE_NON_ORDONNEE: {
    id: 'STAT_MEDIANE_NON_ORDONNEE',
    domain: 'statistique',
    label: 'Médiane calculée sans trier la série au préalable',
    remediationRule:
      'Classe toujours les observations par ordre croissant avant de repérer la valeur centrale.',
  },
  STAT_ECART_TYPE_VARIANCE: {
    id: 'STAT_ECART_TYPE_VARIANCE',
    domain: 'statistique',
    label: 'Confusion entre variance et écart-type',
    remediationRule:
      'L’écart-type est la racine carrée de la variance : il s’exprime dans la même unité que les données.',
  },
  EXCEL_REF_RELATIVE: {
    id: 'EXCEL_REF_RELATIVE',
    domain: 'excel',
    label: 'Oubli de référence absolue ($B$2) lors de la recopie',
    remediationRule:
      'Verrouille la cellule constante avec $ (ex. $B$2) avant d’étirer la formule vers le bas.',
  },
  PRIM_STOCK_RESTANT_OUBLIE: {
    id: 'PRIM_STOCK_RESTANT_OUBLIE',
    domain: 'primaire',
    label: 'Bénéfice calculé sur le stock acheté total au lieu des unités vendues',
    remediationRule:
      'Compare le prix de vente au coût des seules unités vendues ; les articles restants restent en stock.',
  },
  PRIM_RECETTE_VS_BENEFICE: {
    id: 'PRIM_RECETTE_VS_BENEFICE',
    domain: 'primaire',
    label: 'Recette brute confondue avec le bénéfice net',
    remediationRule:
      'Bénéfice = Recette encaissée − Coût d’achat et frais des articles vendus.',
  },
  MAT_QUANTITE_VS_TAILLE: {
    id: 'MAT_QUANTITE_VS_TAILLE',
    domain: 'maternelle',
    label: 'Confusion entre la taille visuelle et le nombre d’objets',
    remediationRule:
      'Pointe chaque objet un par un avec le doigt pour compter sans te laisser distraire par sa taille.',
  },
  MAT_SYLLABE_VS_LETTRES: {
    id: 'MAT_SYLLABE_VS_LETTRES',
    domain: 'maternelle',
    label: 'Confusion entre syllabes orales et lettres du mot',
    remediationRule:
      'Frappe dans tes mains à chaque morceau du mot prononcé lentement (ex. ba-na-ne = 3 frappes).',
  },
  MAT_INTRUS_TRI: {
    id: 'MAT_INTRUS_TRI',
    domain: 'maternelle',
    label: 'Critère de classement ignoré (intrus ou couleur/forme mélangée)',
    remediationRule:
      'Regarde bien la règle du panier avant d’y déposer chaque image.',
  },
  CONCEPT_CONFUSION_VOISINE: {
    id: 'CONCEPT_CONFUSION_VOISINE',
    domain: 'general',
    label: 'Confusion entre deux notions voisines ou inversion de règle',
    remediationRule:
      'Relis attentivement chaque mot-clé de l’énoncé pour vérifier les conditions d’application.',
  },
};

export function getMisconceptionMeta(id?: string): MisconceptionMeta {
  if (id && MISCONCEPTION_TAXONOMY[id]) {
    return MISCONCEPTION_TAXONOMY[id];
  }
  return MISCONCEPTION_TAXONOMY.CONCEPT_CONFUSION_VOISINE;
}

export function inferMisconceptionId(domainHint: string, optionText: string): string {
  const txt = optionText.toLowerCase();
  if (txt.includes('365')) return 'FIN_BASE_360';
  if (txt.includes('tva') || txt.includes('ht')) return 'SYSCOHADA_TVA_OUBLIEE';
  if (txt.includes('crédit') && txt.includes('débit')) return 'SYSCOHADA_DEBIT_CREDIT';
  if (txt.includes('moyenne')) return 'STAT_MOYENNE_ABERRANTE';
  if (txt.includes('variance')) return 'STAT_ECART_TYPE_VARIANCE';
  if (domainHint === 'finance' || domainHint === 'math_fin') return 'FIN_JOURS_ANNEES';
  if (domainHint === 'accounting' || domainHint === 'syscohada') return 'SYSCOHADA_CLASSE';
  if (domainHint === 'math_analysis') return 'ANA_FACTEUR_DERIVEE';
  if (domainHint === 'law_case') return 'DROIT_HIERARCHIE_NORMES';
  if (domainHint === 'bureau_excel') return 'EXCEL_REF_RELATIVE';
  if (domainHint === 'counting' || domainHint === 'sensory') return 'MAT_QUANTITE_VS_TAILLE';
  return 'CONCEPT_CONFUSION_VOISINE';
}
