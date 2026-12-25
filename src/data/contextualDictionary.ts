export type DictionaryDiscipline =
  | 'general'
  | 'comptabilite_finance'
  | 'droit_ohada'
  | 'fiscalite_rdc'
  | 'economie_strategie'
  | 'numerique_cyber';

export interface ContextualDictionarySense {
  discipline: DictionaryDiscipline;
  disciplineLabel: string;
  definition: string;
  concreteExample: string;
}

export interface ContextualDictionaryEntry {
  id: string;
  term: string;
  pronunciation?: string;
  minStageOrder: number;
  generalMeaning: string;
  senses: ContextualDictionarySense[];
  synonyms: string[];
  relatedTerms: string[];
  childFriendlyNote?: string;
}

export const CONTEXTUAL_DICTIONARY: ContextualDictionaryEntry[] = [
  {
    id: 'dict_capital',
    term: 'Capital',
    pronunciation: 'ka-pi-tal',
    minStageOrder: 1,
    generalMeaning:
      'Ensemble de ressources (argent, outils, savoirs) conservées pour bâtir quelque chose de durable plutôt que d’être dépensées tout de suite.',
    childFriendlyNote:
      'Pour les plus jeunes : c’est ta boîte à outils et ta tirelire qui t’aident à fabriquer et à aider les autres demain.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Comptabilité (SYSCOHADA · Compte 101)',
        definition:
          'Ressource stable inscrite au Passif du Bilan représentant les apports initiaux des associés ou fondateurs (en numéraire ou en nature).',
        concreteExample:
          'Si vous apportez 10 000 USD pour lancer une PME, le compte 101 Capital social est crédité de 10 000 USD et la Banque/Caisse est débitée de 10 000 USD.',
      },
      {
        discipline: 'droit_ohada',
        disciplineLabel: 'Droit des Sociétés (AUSCGIE)',
        definition:
          'Gage commun minimal des créanciers sociaux, divisé en parts sociales (SARL) ou actions (SA/SAS) qui déterminent les droits de vote et dividendes.',
        concreteExample:
          'En SARL OHADA, le capital social est librement fixé par les statuts avec libération effective des apports.',
      },
      {
        discipline: 'economie_strategie',
        disciplineLabel: 'Économie & Richesse',
        definition:
          'Stock de facteurs productifs (financier, humain, matériel, intellectuel) capable de générer un flux de revenus récurrents.',
        concreteExample:
          'Former une équipe qualifiée augmente le capital humain de l’entreprise et sa marge future.',
      },
    ],
    synonyms: ['Fonds propres initiaux', 'Apport social', 'Patrimoine productif'],
    relatedTerms: ['Bilan', 'Trésorerie', 'Solde', 'Crédit'],
  },
  {
    id: 'dict_credit',
    term: 'Crédit',
    pronunciation: 'kré-di',
    minStageOrder: 4,
    generalMeaning:
      'Confiance accordée à une personne ou à une entreprise qui reçoit un bien ou de l’argent aujourd’hui contre promesse de payer plus tard.',
    childFriendlyNote:
      'C’est recevoir un cahier aujourd’hui et promettre sérieusement de le payer à la date prévue.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Comptabilité (Colonne de droite)',
        definition:
          'Colonne droite d’un compte en T. Créditer un compte augmente un Passif/Produit et diminue un Actif/Charge.',
        concreteExample:
          'Lors d’un achat de stock à crédit de 1 000, on débite le Stock (+1 000) et on crédite le compte Fournisseurs 401 (+1 000).',
      },
      {
        discipline: 'economie_strategie',
        disciplineLabel: 'Banque & Financement',
        definition:
          'Mise à disposition temporaire de fonds par une banque moyennant intérêts, garanties et échéancier de remboursement.',
        concreteExample:
          'Un crédit de 5 000 USD à 12 % l’an sur 12 mois exige de vérifier que la rentabilité du projet dépasse le coût des intérêts.',
      },
      {
        discipline: 'fiscalite_rdc',
        disciplineLabel: 'Fiscalité (Crédit de TVA)',
        definition:
          'Excédent de TVA déductible payée sur les achats par rapport à la TVA collectée sur les ventes, reportable sur les mois suivants.',
        concreteExample:
          'TVA déductible = 1 200 USD, TVA collectée = 800 USD → Crédit de TVA reportable = 400 USD.',
      },
    ],
    synonyms: ['Confiance différée', 'Prêt bancaire', 'Colonne droite comptable'],
    relatedTerms: ['Débit', 'BFR', 'Trésorerie', 'Solvabilité'],
  },
  {
    id: 'dict_debit',
    term: 'Débit',
    pronunciation: 'dé-bi',
    minStageOrder: 4,
    generalMeaning:
      'Quantité qui entre, s’écoule ou ce qui est imputé sur la gauche d’un compte ; dans la vie courante, vitesse d’un flux (eau, internet).',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Comptabilité (Colonne de gauche)',
        definition:
          'Colonne gauche d’un compte en partie double. Débiter un compte augmente un Actif ou une Charge et diminue un Passif ou un Produit.',
        concreteExample:
          'Encaisser 2 000 USD d’un client en banque : Débit 521 Banque (+2 000), Crédit 411 Clients (-2 000).',
      },
      {
        discipline: 'numerique_cyber',
        disciplineLabel: 'Numérique & Réseaux',
        definition:
          'Volume de données transférées par seconde sur une connexion (ex. kbps, Mbps), critique pour l’accès mobile faible débit.',
        concreteExample:
          'Les paquets hors-ligne AEHS permettent d’étudier même lorsque le débit mobile tombe à zéro.',
      },
    ],
    synonyms: ['Emploi comptable', 'Flux entrant', 'Colonne gauche'],
    relatedTerms: ['Crédit', 'Bilan', 'Trésorerie'],
  },
  {
    id: 'dict_bfr',
    term: 'BFR (Besoin en Fonds de Roulement)',
    pronunciation: 'bé-èf-èr',
    minStageOrder: 8,
    generalMeaning:
      'Argent immobilisé dans le fonctionnement quotidien parce qu’on doit payer ses achats ou stocks avant que tous les clients n’aient payé.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Analyse Financière',
        definition:
          'BFR = Stocks + Créances clients − Dettes fournisseurs et dettes d’exploitation à court terme.',
        concreteExample:
          'Stock 4 000 + Créances 2 000 − Dettes fournisseurs 1 500 = BFR de 4 500 USD à financer par le FRNG.',
      },
      {
        discipline: 'economie_strategie',
        disciplineLabel: 'Pilotage de Trésorerie',
        definition:
          'Indicateur de survie d’une PME : une croissance rapide des ventes sans maîtrise du délai client peut provoquer une asphyxie de trésorerie.',
        concreteExample:
          'Si un client majeur retarde son paiement de 30 jours, les créances augmentent et le BFR absorbe la trésorerie disponible.',
      },
    ],
    synonyms: ['Décalage de trésorerie d’exploitation', 'Besoin cyclique'],
    relatedTerms: ['Trésorerie', 'FRNG', 'Crédit', 'Solvabilité'],
  },
  {
    id: 'dict_marge',
    term: 'Marge',
    pronunciation: 'marj',
    minStageOrder: 5,
    generalMeaning:
      'Espace blanc autour d’une page, ou différence entre ce que l’on encaisse et ce que cela coûte directement.',
    childFriendlyNote:
      'Si tu achètes un beignet à 300 FC et le revends à 500 FC, tu as 200 FC de marge pour couvrir le transport et garder une épargne.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Comptabilité & Gestion Commerciale',
        definition:
          'Marge commerciale = Prix de vente HT − Coût d’achat des marchandises vendues. Attention à ne pas confondre taux de marge et taux de marque.',
        concreteExample:
          'Achat 1 000 USD, vente 1 400 USD → Marge brute = 400 USD (40 % sur coût d’achat, 28,57 % sur prix de vente).',
      },
      {
        discipline: 'droit_ohada',
        disciplineLabel: 'Pratique Contractuelle',
        definition:
          'Marge de tolérance ou de manœuvre prévue dans une clause d’ajustement de prix ou de délai contractuel.',
        concreteExample:
          'Prévoir une clause plafonnant la hausse fournisseur à 5 % protège la marge commerciale.',
      },
    ],
    synonyms: ['Écart bénéficiaire brut', 'Rentabilité directe'],
    relatedTerms: ['Trésorerie', 'BFR', 'Capital'],
  },
  {
    id: 'dict_tresorerie',
    term: 'Trésorerie',
    pronunciation: 'tré-zo-re-ri',
    minStageOrder: 6,
    generalMeaning:
      'Argent liquide réellement disponible tout de suite en caisse ou sur le compte bancaire pour payer les urgences et salaires.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Analyse Financière (OHADA)',
        definition:
          'Trésorerie Nette = Trésorerie Actif (Banque + Caisse) − Trésorerie Passif (Concours bancaires courants). Toujours égale à FRNG − BFR.',
        concreteExample:
          'Une entreprise peut être rentable sur papier (bénéfice) mais en faillite de trésorerie si ses clients paient à 90 jours.',
      },
    ],
    synonyms: ['Liquidités immédiates', 'Cash disponible'],
    relatedTerms: ['BFR', 'Solvabilité', 'Débit', 'Crédit'],
  },
  {
    id: 'dict_solvabilite',
    term: 'Solvabilité',
    pronunciation: 'sol-va-bi-li-té',
    minStageOrder: 8,
    generalMeaning:
      'Capacité réelle d’une personne ou d’une société à rembourser l’ensemble de ses dettes avec ses actifs.',
    senses: [
      {
        discipline: 'comptabilite_finance',
        disciplineLabel: 'Banque & Risque',
        definition:
          'Ratio mesurant l’autonomie financière (Capitaux propres / Total Passif ou Dettes / Capitaux propres) sur le moyen et long terme.',
        concreteExample:
          'Un ratio d’endettement maîtrisé rassure le banquier lors d’une demande de ligne de crédit.',
      },
      {
        discipline: 'droit_ohada',
        disciplineLabel: 'Procédures Collectives (AUPC)',
        definition:
          'L’insolvabilité prolongée (cessation des paiements) déclenche le règlement préventif, le redressement ou la liquidation des biens sous l’Acte uniforme AUPC.',
        concreteExample:
          'Un dirigeant doit surveiller l’alerte précoce dès que l’actif disponible ne couvre plus le passif exigible.',
      },
    ],
    synonyms: ['Solidité financière', 'Capacité de remboursement'],
    relatedTerms: ['Capital', 'Trésorerie', 'BFR'],
  },
  {
    id: 'dict_mise_en_demeure',
    term: 'Mise en demeure',
    pronunciation: 'miz-an-de-meur',
    minStageOrder: 9,
    generalMeaning:
      'Avertissement écrit formel sommant quelqu’un d’exécuter une obligation ou de payer une somme due dans un délai précis.',
    senses: [
      {
        discipline: 'droit_ohada',
        disciplineLabel: 'Droit Commercial & Contentieux OHADA',
        definition:
          'Acte formel (lettre recommandée ou exploit d’huissier) constatant le retard du débiteur, faisant courir les intérêts moratoires et préparant le recouvrement.',
        concreteExample:
          'Avant d’engager une injonction de payer OHADA sur une facture impayée depuis 30 jours, l’entreprise adresse une mise en demeure datée.',
      },
    ],
    synonyms: ['Sommation formelle', 'Injonction préalable'],
    relatedTerms: ['Solvabilité', 'Crédit'],
  },
  {
    id: 'dict_phishing',
    term: 'Hameçonnage (Phishing)',
    pronunciation: 'fi-ching',
    minStageOrder: 5,
    generalMeaning:
      'Ruse consistant à se faire passer pour une personne ou un organisme de confiance (banque, école, collègue) pour voler un mot de passe ou de l’argent.',
    childFriendlyNote:
      'Si un message bizarre te demande un secret ou un code en te faisant peur ou en promettant un cadeau magique, ne clique jamais et montre-le à un adulte de confiance.',
    senses: [
      {
        discipline: 'numerique_cyber',
        disciplineLabel: 'Cybersécurité Défensive (AEHS CyberRange)',
        definition:
          'Attaque par ingénierie sociale via email, SMS ou faux portail visant à capter des identifiants, jetons de session ou valider un faux virement.',
        concreteExample:
          'Vérifier toujours le domaine exact de l’expéditeur et ne jamais valider une facture urgente inhabituelle par simple email sans contre-appel.',
      },
    ],
    synonyms: ['Filoutage', 'Ingénierie sociale'],
    relatedTerms: ['Trésorerie', 'Capital'],
  },
  {
    id: 'dict_tva',
    term: 'TVA (Taxe sur la Valeur Ajoutée)',
    pronunciation: 'té-vé-a',
    minStageOrder: 8,
    generalMeaning:
      'Impôt indirect sur la consommation collecté par les entreprises pour le compte de l’État à chaque étape de la production.',
    senses: [
      {
        discipline: 'fiscalite_rdc',
        disciplineLabel: 'Fiscalité RDC (DGI · Ord.-loi 10/001)',
        definition:
          'Taux normal de 16 % en RDC. L’entreprise reverse : TVA collectée sur ventes − TVA déductible sur achats conformes, au plus tard le 15 du mois suivant.',
        concreteExample:
          'Pour un bien vendu 1 000 USD HT, le client paie 1 160 USD TTC (dont 160 USD de TVA collectée pour la DGI).',
      },
    ],
    synonyms: ['Taxe indirecte sur consommation'],
    relatedTerms: ['Crédit', 'Marge', 'Débit'],
  },
];

export function searchContextualDictionary(
  query: string,
  options?: { discipline?: DictionaryDiscipline | 'all'; maxStageOrder?: number }
): ContextualDictionaryEntry[] {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const q = norm(query);
  return CONTEXTUAL_DICTIONARY.filter((entry) => {
    if (options?.maxStageOrder && entry.minStageOrder > options.maxStageOrder) {
      return false;
    }
    if (
      options?.discipline &&
      options.discipline !== 'all' &&
      !entry.senses.some((s) => s.discipline === options.discipline)
    ) {
      return false;
    }
    if (!q) return true;
    const hay = norm(
      `${entry.term} ${entry.generalMeaning} ${entry.synonyms.join(' ')} ${entry.senses
        .map((s) => `${s.disciplineLabel} ${s.definition}`)
        .join(' ')}`
    );
    return hay.includes(q);
  });
}
