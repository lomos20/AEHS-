export type WealthCycle =
  | 'maternelle'
  | 'primaire'
  | 'secondaire'
  | 'universite'
  | 'carriere';

export interface PrepDrillQuestion {
  id: string;
  phaseLabel: 'Guidé' | 'Calcul & Logique' | 'Vigilance Réelle';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface AnomalyAuditLine {
  id: string;
  label: string;
  detail: string;
  isAnomaly: boolean;
  diagnosticIfClicked: string;
}

export interface AnomalyAuditDossier {
  id: string;
  title: string;
  documentType: string;
  context: string;
  lines: [AnomalyAuditLine, AnomalyAuditLine, AnomalyAuditLine, AnomalyAuditLine];
}

export interface StageWealthAndPrepModule {
  stageId: string;
  stageOrder: number;
  cycle: WealthCycle;
  wealthModule: {
    id: string;
    pillarTag: string;
    title: string;
    coreConcept: string;
    capitalistRealityRule: string;
    concreteExample: string;
    patronActionMission: string;
  };
  prepTraining: {
    id: string;
    title: string;
    warmupBrief: string;
    drills: [PrepDrillQuestion, PrepDrillQuestion, PrepDrillQuestion];
    anomalyDossier: AnomalyAuditDossier;
  };
}

export type RubricCriterionKey =
  | 'action'
  | 'quantitatif'
  | 'conformite'
  | 'risque'
  | 'orthographe'
  | 'presentation';

export interface RubricCriterionResult {
  key: RubricCriterionKey;
  label: string;
  score: number;
  maxScore: number;
  met: boolean;
  justification?: string;
}

export interface DossierRubricEvaluation {
  passed: boolean;
  scorePct: number;
  totalScore: number;
  totalMax: number;
  thresholdPct: number;
  levelLabel: string;
  gradingSource: 'ai' | 'local';
  calculationSummary: string;
  wordCount: number;
  rubricBreakdown: RubricCriterionResult[];
  missingCriteria: string[];
  feedback: string;
}

export interface RubricCriterionDefinition {
  key: RubricCriterionKey;
  label: string;
  maxScore: number;
}

export function getDossierRubricSchema(
  learnerAge: number,
  stageCategory?: string
): {
  levelLabel: string;
  isEarlyChild: boolean;
  isChild: boolean;
  minWords: number;
  targetWords: number;
  criteria: RubricCriterionDefinition[];
} {
  const cat = (stageCategory || '').toLowerCase();
  const isEarlyChild = cat === 'maternelle' || (!cat && learnerAge <= 6);
  const isChild = cat === 'primaire' || (!cat && learnerAge > 6 && learnerAge <= 11);
  const isSecondary = cat === 'secondaire' || (!cat && learnerAge > 11 && learnerAge <= 17);

  if (isEarlyChild) {
    return {
      levelLabel: 'Maternelle (Éveil, 2–6 ans)',
      isEarlyChild: true,
      isChild: false,
      minWords: 6,
      targetWords: 22,
      criteria: [
        { key: 'action', label: 'Clarté & étapes concrètes', maxScore: 20 },
        { key: 'quantitatif', label: 'Comptage, couleurs & formes', maxScore: 20 },
        { key: 'conformite', label: 'Respect de la consigne', maxScore: 15 },
        { key: 'risque', label: 'Observation & soin des objets', maxScore: 15 },
        { key: 'orthographe', label: 'Expression & vocabulaire simple', maxScore: 15 },
        { key: 'presentation', label: 'Présentation & volume (fiche)', maxScore: 15 },
      ],
    };
  }

  if (isChild) {
    return {
      levelLabel: 'Primaire (Fondamentaux, 6–11 ans)',
      isEarlyChild: false,
      isChild: true,
      minWords: 15,
      targetWords: 60,
      criteria: [
        { key: 'action', label: 'Clarté & étapes de la démarche', maxScore: 20 },
        { key: 'quantitatif', label: 'Calculs, chiffres & logique', maxScore: 20 },
        { key: 'conformite', label: 'Respect des règles & consignes', maxScore: 15 },
        { key: 'risque', label: 'Vérification & prudence', maxScore: 15 },
        { key: 'orthographe', label: 'Orthographe, accords & phrases', maxScore: 15 },
        { key: 'presentation', label: 'Présentation & structure (1–2 p.)', maxScore: 15 },
      ],
    };
  }

  if (isSecondary) {
    return {
      levelLabel: 'Secondaire (Méthode & Analyse, 12–17 ans)',
      isEarlyChild: false,
      isChild: false,
      minWords: 30,
      targetWords: 120,
      criteria: [
        { key: 'action', label: 'Pertinence & plan d’action', maxScore: 20 },
        { key: 'quantitatif', label: 'Chiffrage, calculs & logique', maxScore: 20 },
        { key: 'conformite', label: 'Conformité, règles & preuves', maxScore: 15 },
        { key: 'risque', label: 'Analyse des risques & limites', maxScore: 15 },
        { key: 'orthographe', label: 'Orthographe, grammaire & style', maxScore: 15 },
        { key: 'presentation', label: 'Présentation & structure Word', maxScore: 15 },
      ],
    };
  }

  return {
    levelLabel: cat === 'carriere' ? 'Professionnel & Carrière' : 'Université & Supérieur',
    isEarlyChild: false,
    isChild: false,
    minWords: 35,
    targetWords: 180,
    criteria: [
      { key: 'action', label: 'Plan d’action concret & structuré', maxScore: 20 },
      { key: 'quantitatif', label: 'Chiffrage, coûts & logique éco.', maxScore: 20 },
      { key: 'conformite', label: 'Conformité, normes & preuves', maxScore: 15 },
      { key: 'risque', label: 'Maîtrise des risques & esprit critique', maxScore: 15 },
      { key: 'orthographe', label: 'Orthographe, grammaire & rédaction', maxScore: 15 },
      { key: 'presentation', label: 'Présentation, plan & volume Word', maxScore: 15 },
    ],
  };
}

export function buildRubricCalculationSummary(
  criteria: RubricCriterionResult[],
  thresholdPct = 75
): { totalScore: number; totalMax: number; scorePct: number; summary: string } {
  const totalScore = criteria.reduce((sum, c) => sum + Math.max(0, Math.min(c.maxScore, Math.round(c.score))), 0);
  const totalMax = criteria.reduce((sum, c) => sum + c.maxScore, 0) || 100;
  const scorePct = Math.max(0, Math.min(100, Math.round((totalScore / totalMax) * 100)));
  const terms = criteria.map((c) => `${c.score}`).join(' + ');
  const summary = `${terms} = ${totalScore}/${totalMax} (${scorePct}%) · Seuil : ${thresholdPct}%`;
  return { totalScore, totalMax, scorePct, summary };
}

export const WEALTH_MASTERY_TRACK: StageWealthAndPrepModule[] = [
  {
    stageId: 'stage_m1',
    stageOrder: 1,
    cycle: 'maternelle',
    wealthModule: {
      id: 'wealth_stage_m1',
      pillarTag: 'Maternelle 1 · Prendre Soin des Outils',
      title: 'Protéger son matériel pour pouvoir créer demain',
      coreConcept:
        'Dès 2–3 ans, l’enfant découvre la différence entre casser/gaspiller un jouet aujourd’hui et ranger proprement son outil pour qu’il serve encore demain.',
      capitalistRealityRule:
        'Toute richesse durable commence par le soin apporté à ses outils avant même le jeu.',
      concreteExample:
        'Refermer le capuchon du feutre et poser ses 2 blocs dans la boîte évite d’avoir des feutres secs le lendemain.',
      patronActionMission:
        'Range chaque outil utilisé à sa place exacte avant de passer à une nouvelle activité.',
    },
    prepTraining: {
      id: 'prep_stage_m1',
      title: 'Pré-entraînement guidé · Observation & Soin (Palier 1)',
      warmupBrief:
        'Avant ton atelier d’éveil, vérifie tranquillement comment protéger tes objets et compter 1 à 3 sans te presser.',
      drills: [
        {
          id: 'prep_m1_d1',
          phaseLabel: 'Guidé',
          question: 'Après avoir dessiné avec 2 feutres bleus, quel geste garde tes feutres prêts pour demain ?',
          options: [
            'Laisser les pointes ouvertes sur le tapis',
            'Remettre chaque bouchon et ranger les 2 feutres dans la boîte',
            'Jeter les bouchons sous la table',
            'Mouiller la feuille avec de la terre',
          ],
          correctIndex: 1,
          hint: 'Un feutre sans bouchon sèche très vite.',
          explanation: 'Prendre soin de ses outils prolonge leur vie et évite le gaspillage.',
        },
        {
          id: 'prep_m1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu poses 1 cube jaune puis encore 2 cubes jaunes dans le panier. Combien y en a-t-il ?',
          options: ['1 cube', '2 cubes', '3 cubes', '5 cubes'],
          correctIndex: 2,
          hint: 'Compte 1, puis ajoute 2 de plus : 2, 3.',
          explanation: '1 + 2 = 3 cubes bien comptés du doigt.',
        },
        {
          id: 'prep_m1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Si tu veux demander une balle rouge à ton camarade, quelle attitude est juste ?',
          options: [
            'Arracher la balle directement de ses mains sans rien lui demander',
            'Crier très fort depuis le fond de la classe sans le regarder',
            'Demander calmement « S’il te plaît » puis dire « Merci »',
            'Quitter la table en bousculant la chaise devant les autres enfants',
          ],
          correctIndex: 2,
          hint: 'La politesse aide chacun à coopérer avec joie.',
          explanation: 'Respect et politesse créent la confiance dans toute la classe.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m1',
        title: 'Inspecteur Atelier · Coin Peinture & Cubes',
        documentType: 'Contrôle d’éveil visuel',
        context: 'Clique sur la ligne qui pose un souci sur la table d’activité :',
        lines: [
          {
            id: 'l1',
            label: 'Feuille de dessin',
            detail: 'Posée bien à plat loin du bord',
            isAnomaly: false,
            diagnosticIfClicked: 'Très bien : la feuille est bien sécurisée.',
          },
          {
            id: 'l2',
            label: 'Pot de peinture ouvert',
            detail: 'Posé tout au bord près du coude sans couvercle',
            isAnomaly: true,
            diagnosticIfClicked: 'Bien vu ! Un pot ouvert au bord de la table risque de se renverser sur tout le travail.',
          },
          {
            id: 'l3',
            label: 'Boîte des 3 cubes',
            detail: 'Rangée fermée au centre de l’étagère',
            isAnomaly: false,
            diagnosticIfClicked: 'Conforme : les pièces sont protégées.',
          },
          {
            id: 'l4',
            label: 'Chiffon propre',
            detail: 'Placé près du tablier',
            isAnomaly: false,
            diagnosticIfClicked: 'Conforme : prêt à essuyer si besoin.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_m2',
    stageOrder: 2,
    cycle: 'maternelle',
    wealthModule: {
      id: 'wealth_stage_m2',
      pillarTag: 'Maternelle 2 · Parole Tenue & Ordre',
      title: 'Livrer exactement ce qui a été promis sans oubli',
      coreConcept:
        'Un résultat fiable vaut mieux qu’une grande promesse : rendre exactement 5 jetons empruntés et aligner ses cartes dans l’ordre bâtit une vraie réputation.',
      capitalistRealityRule:
        'Dans toute équipe, on redonne confiance à celui qui ne perd pas les pièces et vérifie avant de rendre.',
      concreteExample:
        'Avant de remettre le jeu de société, tu comptes s’il y a bien toutes les 8 cartes sans aucune oubliée par terre.',
      patronActionMission:
        'Vérifie systématiquement la quantité exacte avant de rendre un objet prêté.',
    },
    prepTraining: {
      id: 'prep_stage_m2',
      title: 'Pré-entraînement guidé · Fiabilité & Suites Logiques (Palier 2)',
      warmupBrief:
        'Exerce-toi à vérifier les commandes de jetons jusqu’à 10 et à repérer la règle d’ordre.',
      drills: [
        {
          id: 'prep_m2_d1',
          phaseLabel: 'Guidé',
          question: 'Ton ami te confie une boîte contenant 4 perles pour l’atelier. Que fais-tu avant de la lui rendre ?',
          options: [
            'Je rends deux perles seulement en promettant de chercher les autres plus tard',
            'Je recompte les 4 perles pour vérifier qu’il n’en manque aucune',
            'Je range la boîte fermée avec les jouets du jardin sans regarder à l’intérieur',
            'Je garde la boîte dans mon sac jusqu’à la semaine prochaine sans prévenir',
          ],
          correctIndex: 1,
          hint: 'Rendre complet et intact construit la confiance.',
          explanation: 'Compter à la restitution garantit qu’aucun ami n’est lésé.',
        },
        {
          id: 'prep_m2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Une fleur demande 6 pétales autour du cœur. Tu en as posé 4. Combien en faut-il encore ?',
          options: ['4 pétales', '6 pétales', '2 pétales', '10 pétales'],
          correctIndex: 2,
          hint: 'De 4 pour arriver à 6, compte : 5, 6.',
          explanation: '4 + 2 = 6 : il manque exactement 2 pétales pour terminer la commande.',
        },
        {
          id: 'prep_m2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Pourquoi faut-il suivre le rythme alterné Rouge, Vert, Rouge, Vert sans changer au hasard ?',
          options: [
            'Parce qu’une règle claire permet à tout le monde de prévoir la suite sans erreur',
            'Pour pouvoir regrouper toutes les perles vertes dans le même bol en fin de séance',
            'Pour changer la couleur choisie à chaque tour selon l’envie du premier enfant',
            'Parce que le jeu impose d’enlever discrètement un objet à chaque nouveau passage',
          ],
          correctIndex: 0,
          hint: 'L’ordre logique rend le travail prévisible et beau.',
          explanation: 'Respecter la règle évite les anomalies de fabrication ou de tri.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m2',
        title: 'Inspecteur Potager · Préparation des 2 Paniers',
        documentType: 'Contrôle partage 1–10',
        context: 'Clique sur la ligne qui rompt l’équité ou la règle du partage :',
        lines: [
          {
            id: 'l1',
            label: 'Stock de départ',
            detail: '8 graines propres prêtes à répartir entre 2 amis',
            isAnomaly: false,
            diagnosticIfClicked: 'Stock de départ clair.',
          },
          {
            id: 'l2',
            label: 'Bol de Lina',
            detail: 'Contient 6 graines',
            isAnomaly: true,
            diagnosticIfClicked: 'Injustice repérée ! Sur 8 graines pour 2 amis, chacun doit avoir 4 graines (et non 6 contre 2).',
          },
          {
            id: 'l3',
            label: 'Tri par taille',
            detail: 'Bâtonnets rangés du petit à gauche au grand à droite',
            isAnomaly: false,
            diagnosticIfClicked: 'Ordre croissant correct.',
          },
          {
            id: 'l4',
            label: 'Nettoyage table',
            detail: 'Aucune graine tombée au sol',
            isAnomaly: false,
            diagnosticIfClicked: 'Conforme.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_m3',
    stageOrder: 3,
    cycle: 'maternelle',
    wealthModule: {
      id: 'wealth_stage_m3',
      pillarTag: 'Maternelle 3 · Échange Équitable',
      title: 'Créer une vraie utilité pour réussir un échange volontaire',
      coreConcept:
        'Un bon échange rend les deux amis satisfaits : chacun donne un objet bien fabriqué ou bien trié contre un autre dont il a besoin.',
      capitalistRealityRule:
        'On n’obtient rien durablement par ruse ou bousculade ; on gagne la coopération en offrant un travail propre et honnête.',
      concreteExample:
        'Un signet cartonné soigneusement colorié s’échange volontiers contre 3 billes nettes parce qu’il sert vraiment à marquer la page du livre.',
      patronActionMission:
        'Garde toujours 2 jetons dans ta tirelire avant de participer au jeu d’échanges.',
    },
    prepTraining: {
      id: 'prep_stage_m3',
      title: 'Pré-entraînement guidé · Syllabes, Retraits & Épargne (Palier 3)',
      warmupBrief:
        'Prépare ton entrée au primaire en décomptant jusqu’à 20 et en veillant à la justice de chaque échange.',
      drills: [
        {
          id: 'prep_m3_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il vérifier que les deux partenaires d’un échange voient bien l’état réel des objets ?',
          options: [
            'Pour garder l’objet abîmé emballé jusqu’à la fin de la récréation',
            'Pour garantir honnêteté, transparence et satisfaction mutuelle',
            'Pour pouvoir reprendre l’objet dès le lendemain sans demander l’avis',
            'Pour éviter de discuter ensemble de l’utilité réelle de chaque objet',
          ],
          correctIndex: 1,
          hint: 'La transparence protège l’amitié et les futurs échanges.',
          explanation: 'Tout échange sain repose sur l’accord éclairé des deux côtés.',
        },
        {
          id: 'prep_m3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu as 13 jetons dans ta boîte. Tu en donnes 5 pour un livret d’images. Combien en reste-t-il ?',
          options: ['18 jetons', '7 jetons', '8 jetons', '9 jetons'],
          correctIndex: 2,
          hint: '13 − 3 = 10, puis retire encore 2 : 10 − 2 = ?',
          explanation: '13 − 5 = 8 jetons restants (check : 8 + 5 = 13).',
        },
        {
          id: 'prep_m3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Dans le mot « MA-MAN », comment éviter le piège classique du comptage de syllabes ?',
          options: [
            'Compter une par une toutes les lettres écrites sur le cahier sans prononcer',
            'Frapper dans ses mains pour chaque son chanté : MA – MAN (= 2 syllabes)',
            'Lire le mot très vite en une seule respiration sans marquer les pauses',
            'Compter uniquement le nombre de voyelles identiques présentes dans le mot',
          ],
          correctIndex: 1,
          hint: 'Frappe du doigt ou des mains au rythme oral.',
          explanation: 'Les syllabes sont des unités sonores orales, jamais le nombre total de lettres.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m3',
        title: 'Inspecteur Studio · Fichier Syllabes & Jetons',
        documentType: 'Bilan fin maternelle',
        context: 'Clique sur la ligne qui contient une erreur de méthode :',
        lines: [
          {
            id: 'l1',
            label: 'Découpage de « TO-MA-TE »',
            detail: '3 frappes orales bien séparées',
            isAnomaly: false,
            diagnosticIfClicked: 'Exact : To-ma-te = 3 syllabes.',
          },
          {
            id: 'l2',
            label: 'Tirelire personnelle',
            detail: '3 jetons gardés intacts en réserve pour demain',
            isAnomaly: false,
            diagnosticIfClicked: 'Bon réflexe d’épargne.',
          },
          {
            id: 'l3',
            label: 'Contrôle d’échange',
            detail: 'Crayon à mine cassée caché dans un papier pour recevoir 4 billes neuves',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie d’intégrité ! Tromper son camarade sur la qualité réelle casse la confiance et ruine tout échange futur.',
          },
          {
            id: 'l4',
            label: 'Frise 1 à 20',
            detail: '1 paquet de 10 + 4 unités lu correctement « quatorze »',
            isAnomaly: false,
            diagnosticIfClicked: 'Lecture exacte.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_p1',
    stageOrder: 4,
    cycle: 'primaire',
    wealthModule: {
      id: 'wealth_stage_p1',
      pillarTag: 'Primaire 1 · Caisse de Travail vs Tirelire',
      title: 'Ne jamais mélanger le capital de l’activité et l’argent de poche',
      coreConcept:
        'Un élève organisé distingue deux enveloppes : celle qui rachète cahiers, crayons et fournitures de service, et celle dédiée à l’épargne/récompense.',
      capitalistRealityRule:
        'Celui qui dépense sa caisse de réapprovisionnement pour des envies immédiates arrête son activité dès le lendemain.',
      concreteExample:
        'Sur 3 000 CDF gagnés en aidant à trier et relier des fiches, 1 800 CDF reconstituent le stock, 700 CDF vont à la réserve et 500 CDF à la récompense personnelle.',
      patronActionMission:
        'Sépare toujours sur ton cahier la colonne « Stock / Outils » de la colonne « Dépense plaisir ».',
    },
    prepTraining: {
      id: 'prep_stage_p1',
      title: 'Pré-entraînement guidé · Calcul Posé & Monnaie CDF (Palier 4)',
      warmupBrief:
        'Vérifie tes automatismes d’additions à retenue, de rendu de monnaie exact et de tenue d’un petit cahier de caisse.',
      drills: [
        {
          id: 'prep_p1_d1',
          phaseLabel: 'Guidé',
          question: 'Que risque un petit vendeur qui mange ou dépense 100 % de sa caisse du soir sans mettre de côté de quoi racheter son stock ?',
          options: [
            'Le grossiste lui accordera le même volume de stock sans demander de paiement',
            'Il n’aura plus rien à vendre ni à travailler dès demain matin',
            'La vente du lendemain remboursera automatiquement les achats non réglés',
            'Son cahier de caisse rééquilibrera la différence tout seul en fin de semaine',
          ],
          correctIndex: 1,
          hint: 'Sans fonds de roulement pour réapprovisionner, l’activité meurt.',
          explanation: 'Protéger son capital de réapprovisionnement assure la continuité.',
        },
        {
          id: 'prep_p1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Une règle coûte 600 CDF et une gomme 400 CDF. Le client tend un billet de 5 000 CDF. Que rends-tu ?',
          options: ['1 000 CDF', '3 000 CDF', '4 000 CDF', '6 000 CDF'],
          correctIndex: 2,
          hint: 'Additionne d’abord 600 + 400 = 1 000, puis retire de 5 000.',
          explanation: 'Total achat = 1 000 CDF. 5 000 − 1 000 = 4 000 CDF rendus.',
        },
        {
          id: 'prep_p1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Quelle règle garde un carnet de caisse fiable de la première à la dernière ligne ?',
          options: [
            'Tout noter au moment même (date, objet, somme exacte)',
            'Attendre trois semaines pour deviner de mémoire',
            'Arrondir toutes les sommes au millier le plus proche',
            'Effacer les sorties d’argent',
          ],
          correctIndex: 0,
          hint: 'La mémoire seule trompe vite face aux petites dépenses répétées.',
          explanation: 'Un enregistrement immédiat prévient pertes et contestations.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p1',
        title: 'Inspecteur Librairie · Relevé de Fin de Journée',
        documentType: 'Cahier de caisse élémentaire',
        context: 'Clique sur la ligne fautive dans le contrôle du soir :',
        lines: [
          {
            id: 'l1',
            label: 'Fond de caisse matin',
            detail: '4 000 CDF vérifiés devant le maître',
            isAnomaly: false,
            diagnosticIfClicked: 'Solde initial exact.',
          },
          {
            id: 'l2',
            label: 'Vente ardoise + craies',
            detail: '+2 500 CDF inscrits au moment de la vente',
            isAnomaly: false,
            diagnosticIfClicked: 'Caisse attendue : 4 000 + 2 500 = 6 500 CDF.',
          },
          {
            id: 'l3',
            label: 'Rendu monnaie non vérifié',
            detail: 'Client paie 3 000 CDF sur billet de 5 000 CDF ; on lui rend 3 000 CDF par erreur',
            isAnomaly: true,
            diagnosticIfClicked: 'Erreur de monnaie ! 5 000 − 3 000 = 2 000 CDF à rendre, pas 3 000 CDF (perte immédiate de 1 000 CDF).',
          },
          {
            id: 'l4',
            label: 'Enveloppe Réapprovisionnement',
            detail: 'Billet isolé pour racheter les ardoises demain',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne séparation des enveloppes.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_p2',
    stageOrder: 5,
    cycle: 'primaire',
    wealthModule: {
      id: 'wealth_stage_p2',
      pillarTag: 'Primaire 2 · Coût Complet & Ventes Réelles',
      title: 'Additionner transport et pertes avant d’annoncer son bénéfice',
      coreConcept:
        'Beaucoup d’artisans croient gagner parce qu’ils ont des billets en main, en oubliant transport, emballage, électricité ou invendus. Le profit se mesure uniquement sur les pièces vendues.',
      capitalistRealityRule:
        'Vendre moins cher que son coût de revient complet appauvrit à chaque vente même si la file d’attente est longue.',
      concreteExample:
        '10 cahiers à 700 CDF + 1 000 CDF de taxi = 8 000 CDF soit 800 CDF/cahier. Vendre à 750 CDF fait perdre 50 CDF à chaque unité !',
      patronActionMission:
        'Calcule toujours (Achat + Frais directs) ÷ Quantité avant d’afficher ton prix.',
    },
    prepTraining: {
      id: 'prep_stage_p2',
      title: 'Pré-entraînement guidé · Prix de Revient & Aire (Palier 5)',
      warmupBrief:
        'Exerce-toi sur les coûts cachés de transport, la marge sur quantité vendue et les mesures géométriques simples.',
      drills: [
        {
          id: 'prep_p2_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi le transport payé pour rapporter la marchandise fait-il partie du prix de revient ?',
          options: [
            'Parce que sans payer ce transport, la marchandise n’arrive jamais au stand de vente',
            'Parce que le prix du transport est déjà déduit du tarif payé chez le grossiste local',
            'Parce qu’il doit être remboursé en espèces par chaque client à la fin de l’achat',
            'Parce qu’il remplace intégralement le loyer du stand dans le calcul de fin de mois',
          ],
          correctIndex: 0,
          hint: 'Toute dépense obligatoire pour amener le produit en rayon s’ajoute à son coût.',
          explanation: 'Oublier transport ou emballage surestime faussement la marge réelle.',
        },
        {
          id: 'prep_p2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Un lot de 12 jus coûte 10 800 CDF plus 1 200 CDF de glaçons/transport. Quel est le coût réel d’1 bouteille ?',
          options: ['900 CDF', '1 200 CDF', '1 000 CDF', '12 000 CDF'],
          correctIndex: 2,
          hint: 'Total = 10 800 + 1 200 = 12 000 CDF, puis divise par 12.',
          explanation: '12 000 ÷ 12 = 1 000 CDF par bouteille.',
        },
        {
          id: 'prep_p2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Tu as acheté 10 sacs et vendu seulement 6 sacs avec 500 CDF de gain chacun (les 4 autres restent intacts). Comment juges-tu ta journée ?',
          options: [
            'Tu comptes 3 000 CDF de bénéfice sur les 6 ventes et tu gardes 4 sacs en stock',
            'Tu considères les 4 sacs restants comme de l’argent volé',
            'Tu déclares que tout ton chiffre d’affaires est du bénéfice pur',
            'Tu donnes les 4 derniers sacs gratuitement sans raison',
          ],
          correctIndex: 0,
          hint: 'Les articles invendus intacts gardent une valeur de stock.',
          explanation: 'On mesure le bénéfice sur les articles sortis, tandis que le stock restant reste à l’actif.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p2',
        title: 'Inspecteur Atelier · Fiche Prix Atelier Couture',
        documentType: 'Contrôle coût unitaire',
        context: 'Clique sur la ligne qui détruit discrètement la marge :',
        lines: [
          {
            id: 'l1',
            label: 'Tissu + fils pour 10 trousses',
            detail: '15 000 CDF selon reçu du marché',
            isAnomaly: false,
            diagnosticIfClicked: 'Pièce d’achat justifiée (1 500 CDF/unité).',
          },
          {
            id: 'l2',
            label: 'Fermetures éclair & transport',
            detail: '5 000 CDF au total (= 500 CDF de plus par trousse)',
            isAnomaly: false,
            diagnosticIfClicked: 'Coût complet réel = 20 000 ÷ 10 = 2 000 CDF par trousse.',
          },
          {
            id: 'l3',
            label: 'Tarif promo affiché',
            detail: '1 800 CDF l’unité (« 300 CDF au-dessus du tissu seul ! »)',
            isAnomaly: true,
            diagnosticIfClicked: 'Piège classique repéré ! En oubliant les 500 CDF de fermetures/transport, le coût réel vaut 2 000 CDF : vendre à 1 800 CDF perd 200 CDF par trousse !',
          },
          {
            id: 'l4',
            label: 'Contrôle finition',
            detail: 'Coutures vérifiées avant mise en rayon',
            isAnomaly: false,
            diagnosticIfClicked: 'Bon contrôle qualité.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_p3',
    stageOrder: 6,
    cycle: 'primaire',
    wealthModule: {
      id: 'wealth_stage_p3',
      pillarTag: 'Primaire 3 · Effet Composé & Qualité',
      title: 'Réinvestir une fraction de chaque surplus dans un meilleur outil',
      coreConcept:
        'Un surplus dépensé s’évapore une seule fois ; un surplus réinvesti dans un outil ou un stock rapide rapporte mois après mois grâce à l’effet composé.',
      capitalistRealityRule:
        'L’écart entre stagnation et croissance vient de la part régulièrement réinvestie dans sa capacité productive.',
      concreteExample:
        'Consacrer 40 % de ses gains à une meilleure batterie solaire ou machine d’étiquetage double la vitesse de service des mois suivants.',
      patronActionMission:
        'Réserve systématiquement 30 % à 50 % de tout gain net au réinvestissement productif.',
    },
    prepTraining: {
      id: 'prep_stage_p3',
      title: 'Pré-entraînement guidé · Proportionnalité, Fractions & Budget (Palier 6)',
      warmupBrief:
        'Avant le TENAFEP et le passage au secondaire, sécurise pourcentages, règle de trois et contrôle à la réception.',
      drills: [
        {
          id: 'prep_p3_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi contrôler les marchandises livrées avant de signer « Reçu conforme » ?',
          options: [
            'Pour pouvoir faire remplacer ou déduire les pièces cassées avant paiement définitif',
            'Pour calculer le taux de TVA applicable sur la vente finale aux clients de l’école',
            'Pour choisir l’emplacement d’exposition des cartons dans la salle avant ouverture',
            'Pour permettre au livreur de modifier librement le prix convenu sur le devis initial',
          ],
          correctIndex: 0,
          hint: 'Une signature sans réserve rend les réclamations ultérieures difficiles.',
          explanation: 'Le contrôle physique à réception protège le capital de la coopérative.',
        },
        {
          id: 'prep_p3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Un kit d’étude coûte 60 000 CDF avant 15 % de remise de groupe. Quel prix net paie-t-on ?',
          options: ['9 000 CDF', '51 000 CDF', '69 000 CDF', '45 000 CDF'],
          correctIndex: 1,
          hint: '15 % de 60 000 = (60 000 × 15) ÷ 100 = 9 000 CDF.',
          explanation: '60 000 − 9 000 = 51 000 CDF net à payer.',
        },
        {
          id: 'prep_p3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un chauffeur met 3 heures à vitesse constante de 60 km/h. Quelle erreur piège en calcul de distance ?',
          options: [
            'Additionner 60 + 3 (= 63) au lieu de multiplier 60 × 3 (= 180 km)',
            'Multiplier la vitesse moyenne par la durée du trajet pour obtenir la distance',
            'Convertir la durée en heures cohérentes avec l’unité de vitesse en km/h',
            'Vérifier que la distance trouvée reste cohérente avec l’ordre de grandeur réel',
          ],
          correctIndex: 0,
          hint: 'Chaque heure ajoute 60 km : 60 + 60 + 60 = 60 × 3.',
          explanation: 'Distance = Vitesse × Temps (D = V × T).',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p3',
        title: 'Inspecteur Coopérative · Plan Budget Trimestriel',
        documentType: 'Budget scolaire chiffré',
        context: 'Clique sur la ligne budgétaire erronée ou imprudente :',
        lines: [
          {
            id: 'l1',
            label: 'Recette attendue',
            detail: '40 kits × 2 500 CDF = 100 000 CDF',
            isAnomaly: false,
            diagnosticIfClicked: 'Produit exact : 40 × 2 500 = 100 000 CDF.',
          },
          {
            id: 'l2',
            label: 'Réapprovisionnement direct',
            detail: '60 000 CDF prévus sur devis daté',
            isAnomaly: false,
            diagnosticIfClicked: 'Poste correctement documenté.',
          },
          {
            id: 'l3',
            label: 'Répartition des 40 000 CDF restants',
            detail: '100 % distribués en goûter le premier jour (0 CDF pour réinvestissement ni imprévus)',
            isAnomaly: true,
            diagnosticIfClicked: 'Faute de gestion ! Tout consommer immédiatement supprime le matelas d’urgence et empêche la croissance.',
          },
          {
            id: 'l4',
            label: 'Contrôle des reçus',
            detail: 'Double signature trésorier et délégué',
            isAnomaly: false,
            diagnosticIfClicked: 'Bon contrôle croisé.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_s1',
    stageOrder: 7,
    cycle: 'secondaire',
    wealthModule: {
      id: 'wealth_stage_s1',
      pillarTag: 'Secondaire 1 · Chiffre d’Affaires ≠ Bénéfice',
      title: 'Juger la solidité par le profit net et l’écart de caisse, pas par le bruit',
      coreConcept:
        'Encaisser beaucoup avec une marge minuscule laisse vulnérable au moindre imprévu ; bâtir une marge saine après charges fixes crée une vraie liberté financière.',
      capitalistRealityRule:
        'Le marché récompense le résultat net disponible et la rotation saine du stock, jamais l’apparence du volume.',
      concreteExample:
        'Un atelier facturant 3 M CDF avec 25 % de marge nette (750 000 CDF) crée plus de richesse qu’un négoce à 12 M CDF avec 4 % de marge (480 000 CDF).',
      patronActionMission:
        'Vérifie le taux de marge nette et les écarts d’inventaire avant de féliciter une hausse des ventes.',
    },
    prepTraining: {
      id: 'prep_stage_s1',
      title: 'Pré-entraînement guidé · Facture, Équations & Marges PME (Palier 7)',
      warmupBrief:
        'Exerce-toi à calculer une facture après remise, résoudre l’équilibre Offre = Demande et repérer la démarque inconnue.',
      drills: [
        {
          id: 'prep_s1_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il contrôler chaque mois l’écart entre stock théorique sur fiche et stock réel en rayon ?',
          options: [
            'Pour vérifier que le prix d’achat fournisseur est resté identique depuis l’année précédente',
            'Pour repérer aussitôt vols, erreurs de facturation ou casse qui détruisent discrètement la marge',
            'Pour calculer automatiquement le montant du loyer commercial dû au propriétaire chaque trimestre',
            'Pour remplacer intégralement le cahier de ventes quotidiennes par une simple estimation mensuelle',
          ],
          correctIndex: 1,
          hint: 'La démarque inconnue s’installe toujours là où personne ne compte.',
          explanation: 'L’inventaire régulier protège l’actif circulant de l’entreprise.',
        },
        {
          id: 'prep_s1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Ventes = 6 000 000 CDF, Coût des marchandises vendues = 3 900 000 CDF, Loyer & salaires = 1 300 000 CDF. Quel est le résultat net ?',
          options: ['2 100 000 CDF', '800 000 CDF', '1 300 000 CDF', '4 700 000 CDF'],
          correctIndex: 1,
          hint: '6 000 000 − 3 900 000 = 2 100 000 (marge brute), puis retranche 1 300 000.',
          explanation: '2 100 000 − 1 300 000 = 800 000 CDF de résultat net.',
        },
        {
          id: 'prep_s1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Sur un devis comportant une remise commerciale de 10 % et la TVA de 16 %, quelle faute de facture revient souvent ?',
          options: [
            'Appliquer la TVA sur le Brut avant d’avoir déduit la remise commerciale',
            'Multiplier le prix unitaire hors taxes par la quantité commandée sur la ligne',
            'Mentionner clairement le délai de livraison convenu entre les deux parties',
            'Calculer la remise commerciale sur le total TTC avant de retirer la TVA finale',
          ],
          correctIndex: 0,
          hint: 'La loi fiscale applique la TVA sur le Net Commercial.',
          explanation: 'Brut → − Remise = Net Commercial → + TVA 16 % = Net TTC.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s1',
        title: 'Inspecteur Bureau Commercial · Devis & Résultat',
        documentType: 'Note de synthèse mensuelle',
        context: 'Clique sur la ligne contenant une confusion grave de gestion :',
        lines: [
          {
            id: 'l1',
            label: 'Total facturé HT',
            detail: '5 000 000 CDF auprès de 40 clients',
            isAnomaly: false,
            diagnosticIfClicked: 'Chiffre d’affaires cohérent.',
          },
          {
            id: 'l2',
            label: 'Achats + Charges fixes',
            detail: '3 400 000 CDF d’achats + 1 000 000 CDF de charges fixes',
            isAnomaly: false,
            diagnosticIfClicked: 'Coûts totaux = 4 400 000 CDF (Résultat = 600 000 CDF).',
          },
          {
            id: 'l3',
            label: 'Prélèvement personnel du gérant',
            detail: 'Prélèvement de 3 000 000 CDF en pensant avoir gagné 5 000 000 CDF',
            isAnomaly: true,
            diagnosticIfClicked: 'Confusion fatale CA vs Bénéfice ! Le résultat réel est de 600 000 CDF : prélever 3 M CDF vide la trésorerie due aux fournisseurs.',
          },
          {
            id: 'l4',
            label: 'Inventaire physique rayon',
            detail: 'Écart zéro constaté le 30 du mois',
            isAnomaly: false,
            diagnosticIfClicked: 'Excellent suivi des stocks.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_s2',
    stageOrder: 8,
    cycle: 'secondaire',
    wealthModule: {
      id: 'wealth_stage_s2',
      pillarTag: 'Secondaire 2 · BFR, Rotation Stock & Preuve Écrite',
      title: 'Ne jamais immobiliser son cash en stock mort ni livrer sans bon signé',
      coreConcept:
        'Des articles empilés six mois en entrepôt bloquent la trésorerie ; une vente à crédit sans bon de commande ni acompte crée un impayé coûteux.',
      capitalistRealityRule:
        'Les accords sérieux vivent sur l’écrit daté, l’acompte encaissé et le bordereau de livraison contresigné.',
      concreteExample:
        'Exiger 40 % d’acompte et un accusé de réception signé ramène le risque de litige à presque zéro tout en réduisant le BFR.',
      patronActionMission:
        'Contrôle à la fois les pièces OHADA/TVA 16 % et le rythme de rotation de chaque ligne de stock.',
    },
    prepTraining: {
      id: 'prep_stage_s2',
      title: 'Pré-entraînement guidé · Journal SYSCOHADA, TVA 16 % & Seuil (Palier 8)',
      warmupBrief:
        'Maîtrise l’enregistrement Débit = Crédit, le calcul de TVA légale RDC (16 %) et le point mort.',
      drills: [
        {
          id: 'prep_s2_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il relancer ou liquider rapidement un stock qui ne tourne plus depuis 4 mois ?',
          options: [
            'Pour libérer la trésorerie gelée avant obsolescence et réinvestir dans les références qui se vendent vite',
            'Parce que la TVA applicable à un stock non vendu double légalement à la fin de chaque trimestre civil',
            'Pour éviter d’avoir à enregistrer les achats de marchandises correspondants dans le compte 601 en fin d’année',
            'Afin d’augmenter artificiellement les charges fixes mensuelles avant la clôture de l’exercice comptable',
          ],
          correctIndex: 0,
          hint: 'L’argent immobile ne produit aucun rendement.',
          explanation: 'Accélérer la rotation des stocks abaisse directement le Besoin en Fonds de Roulement (BFR).',
        },
        {
          id: 'prep_s2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Vente commerciale de 2 000 000 CDF HT avec TVA RDC légale à 16 %. Quel total TTC figure en bas de facture ?',
          options: ['2 032 000 CDF', '2 320 000 CDF', '1 680 000 CDF', '2 200 000 CDF'],
          correctIndex: 1,
          hint: 'TVA = 2 000 000 × 0,16 = 320 000 CDF.',
          explanation: '2 000 000 + 320 000 = 2 320 000 CDF TTC (les 320 000 sont collectés pour l’État).',
        },
        {
          id: 'prep_s2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un client demande une livraison à crédit de 4 000 000 CDF par simple appel téléphonique. Quel est le réflexe de gestion sûr ?',
          options: [
            'Livrer immédiatement sur simple accord oral afin de préserver la rapidité de la relation commerciale',
            'Exiger bon de commande officiel, NIF/RCCM, acompte convenu et bordereau de livraison signé à réception',
            'Enregistrer la vente promise directement au crédit du compte 601 avant toute expédition de marchandise',
            'Retarder l’émission de la facture définitive jusqu’à la fin de l’exercice fiscal après encaissement total',
          ],
          correctIndex: 1,
          hint: 'Pas de preuve signée = créance fragile devant un juge ou auditeur.',
          explanation: 'Toute créance 411 doit s’appuyer sur des pièces justificatives opposables.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s2',
        title: 'Inspecteur SYSCOHADA · Facture & Journal Atelier',
        documentType: 'Contrôle pièce commerciale',
        context: 'Clique sur la ligne non conforme aux règles fiscales ou comptables RDC :',
        lines: [
          {
            id: 'l1',
            label: 'En-tête fournisseur',
            detail: 'Raison sociale, RCCM, Id. Nat. et NIF inscrits',
            isAnomaly: false,
            diagnosticIfClicked: 'Mentions obligatoires présentes.',
          },
          {
            id: 'l2',
            label: 'Assiette Hors Taxes',
            detail: '50 rouleaux × 40 000 CDF = 2 000 000 CDF HT',
            isAnomaly: false,
            diagnosticIfClicked: 'Montant HT exact.',
          },
          {
            id: 'l3',
            label: 'TVA facturée et comptabilisée',
            detail: 'Taux appliqué à 18 % (360 000 CDF) et intégré comme produit d’exploitation dans le compte 701',
            isAnomaly: true,
            diagnosticIfClicked: 'Double erreur repérée ! En RDC la TVA normale est de 16 % (320 000 CDF, Ord.-loi 10/001) et s’enregistre au Crédit 443 (État, TVA facturée), jamais en produit 701 !',
          },
          {
            id: 'l4',
            label: 'Livraison contre décharge',
            detail: 'Bordereau signé et daté par le magasinier client',
            isAnomaly: false,
            diagnosticIfClicked: 'Preuve de livraison conforme.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_s3',
    stageOrder: 9,
    cycle: 'secondaire',
    wealthModule: {
      id: 'wealth_stage_s3',
      pillarTag: 'Secondaire 3 · Levier Sain vs Dette Toxique',
      title: 'Emprunter uniquement pour un actif dont le rendement bat le coût',
      coreConcept:
        'Financer des dépenses courantes par crédit coûteux appauvrit chaque jour ; emprunter pour une machine ou un stock sûr dont la marge nette dépasse largement le taux bancaire accélère la liberté économique.',
      capitalistRealityRule:
        'Une banque prête à bon taux à celui qui prouve sa trésorerie nette et provisionne ses impôts à l’avance.',
      concreteExample:
        'Emprunter à 18 %/an pour une presse produisant 45 %/an de retour net après impôt crée un levier positif ; emprunter pour un véhicule personnel de prestige détruit du capital.',
      patronActionMission:
        'Vérifie toujours l’impôt DGI minimum (1 % CA vs 30 % bénéfice) et l’impact BFR avant de signer un crédit.',
    },
    prepTraining: {
      id: 'prep_stage_s3',
      title: 'Pré-entraînement guidé · FRNG, TVA Nette & Impôt IBP (Palier 9)',
      warmupBrief:
        'Consolide tes calculs de TVA nette due, d’amortissement linéaire et d’arbitrage fiscal IBP.',
      drills: [
        {
          id: 'prep_s3_d1',
          phaseLabel: 'Guidé',
          question: 'Quelle dette appauvrit inévitablement un jeune entrepreneur ?',
          options: [
            'Un crédit à taux élevé utilisé pour consommer ou boucher un déficit sans marge',
            'Un délai fournisseur sans intérêt de 30 jours sur un produit très demandé',
            'Un crédit machine dont le flux mensuel couvre trois fois la mensualité',
            'Un acompte client versé sur commande ferme',
          ],
          correctIndex: 0,
          hint: 'Toute dette sans flux productif supérieur à son coût appauvrit.',
          explanation: 'Le levier exige un rendement de l’actif supérieur au coût de l’emprunt.',
        },
        {
          id: 'prep_s3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'TVA collectée (443) = 2 400 000 CDF ; TVA déductible sur achats conformes (445) = 1 760 000 CDF. Quelle TVA nette payer à la DGI ?',
          options: ['4 160 000 CDF', '640 000 CDF', '2 400 000 CDF', '1 760 000 CDF'],
          correctIndex: 1,
          hint: 'Soustrais la TVA récupérée sur achats de celle collectée sur ventes.',
          explanation: '2 400 000 − 1 760 000 = 640 000 CDF à déclarer et reverser.',
        },
        {
          id: 'prep_s3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Pourquoi faut-il isoler l’impôt prévisionnel (IBP/TVA) sur un sous-compte bancaire ?',
          options: [
            'Pour éviter de dépenser l’argent du Trésor public et subir des majorations DGI',
            'Parce que l’administration fiscale rémunère chaque mois les sommes mises de côté',
            'Pour diminuer automatiquement la base de calcul des cotisations sociales salariales',
            'Pour être dispensé légalement de réaliser l’inventaire physique de fin d’exercice',
          ],
          correctIndex: 0,
          hint: 'Confondre TVA encaissée et bénéfice libre mène aux pénalités.',
          explanation: 'Provisionner taxes et impôts sécurise la solvabilité face à l’administration.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s3',
        title: 'Inspecteur Diplôme d’État · Clôture Fiscale & Trésorerie',
        documentType: 'Note fiscale de fin d’exercice',
        context: 'Clique sur la ligne comportant une erreur fiscale grave :',
        lines: [
          {
            id: 'l1',
            label: 'Chiffre d’affaires annuel',
            detail: '120 000 000 CDF vérifiés sur balance',
            isAnomaly: false,
            diagnosticIfClicked: 'Assiette CA claire.',
          },
          {
            id: 'l2',
            label: 'Bénéfice fiscal déclaré',
            detail: '1 500 000 CDF (30 % = 450 000 CDF)',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul 30 % exact (450 000 CDF).',
          },
          {
            id: 'l3',
            label: 'Provision IBP inscrite au bilan',
            detail: '450 000 CDF en ignorant le minimum légal de 1 % du CA',
            isAnomaly: true,
            diagnosticIfClicked: 'Erreur DGI ! 1 % de 120 M = 1 200 000 CDF > 450 000 CDF. L’impôt minimum de 1 % s’applique.',
          },
          {
            id: 'l4',
            label: 'Amortissement matériel',
            detail: 'Dotation linéaire conforme enregistrée en 681',
            isAnomaly: false,
            diagnosticIfClicked: 'Écriture conforme.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_u0',
    stageOrder: 10,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_u0',
      pillarTag: 'Prépa AEHS · Optimisation, Élasticité & Droit',
      title: 'Éliminer les rentes fragiles par la précision mathématique et juridique',
      coreConcept:
        'Un décideur Prépa réunit trois forces : optimiser une quantité (P’(q) = 0), respecter la hiérarchie des normes (Kelsen/OHADA) et lire la structure d’un marché.',
      capitalistRealityRule:
        'Les décisions intuitives s’effondrent face aux chocs de prix ou de litiges ; la rigueur analytique protège chaque marge.',
      concreteExample:
        'Tester l’élasticité-prix avant une hausse de tarif évite de faire baisser le chiffre d’affaires global.',
      patronActionMission:
        'Ne propose jamais une décision tarifaire sans modèle d’élasticité ni vérification légale.',
    },
    prepTraining: {
      id: 'prep_stage_u0',
      title: 'Pré-entraînement guidé · Optimisation, Élasticité & Normes (Palier 10)',
      warmupBrief:
        'Exerce-toi sur dérivée P(q), élasticité-prix, hiérarchie juridique et formules analytiques.',
      drills: [
        {
          id: 'prep_u0_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il évaluer l’élasticité-prix avant de monter le prix d’un bien courant ?',
          options: [
            'Pour savoir si la fuite des clients annulera le gain unitaire du prix plus élevé',
            'Parce que le coefficient d’élasticité détermine le taux légal de TVA applicable',
            'Pour recalculer la durée d’amortissement linéaire des immobilisations de l’usine',
            'Afin d’estimer la marge brute sans avoir besoin de relever les coûts variables',
          ],
          correctIndex: 0,
          hint: 'Si |e| > 1, monter le prix fait chuter les ventes plus vite que le prix ne monte.',
          explanation: 'Connaître l’élasticité empêche de détruire son chiffre d’affaires.',
        },
        {
          id: 'prep_u0_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Pour P(q) = −2q² + 20q − 12, à quelle quantité q* le profit est-il maximal ?',
          options: ['q* = 10', 'q* = 5', 'q* = 4', 'q* = 8'],
          correctIndex: 1,
          hint: 'P’(q) = −4q + 20 = 0.',
          explanation: 'q* = 20 ÷ 4 = 5 (et P’’ = −4 < 0 confirme un maximum).',
        },
        {
          id: 'prep_u0_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Dans la pyramide de Kelsen, qu’advient-il d’un contrat privé contredisant une disposition d’ordre public OHADA ?',
          options: [
            'La clause contraire est réputée nulle et non écrite face à la norme supérieure impérative',
            'Le contrat privé prime automatiquement lorsqu’il est signé devant deux témoins majeurs',
            'La clause demeure valable tant qu’aucune sanction douanière n’est notifiée à la société',
            'La société signataire obtient une dérogation fiscale temporaire jusqu’au prochain bilan',
          ],
          correctIndex: 0,
          hint: 'La norme inférieure cède toujours devant la règle impérative supérieure.',
          explanation: 'Respecter la hiérarchie des normes évite des clauses nulles en cas de procès.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u0',
        title: 'Inspecteur Prépa · Dossier Stratégie & Contrôle',
        documentType: 'Note de calcul économique',
        context: 'Clique sur la ligne où le raisonnement analytique échoue :',
        lines: [
          {
            id: 'l1',
            label: 'Fonction de profit',
            detail: 'P(q) = −3q² + 30q − 15 clairement modélisée',
            isAnomaly: false,
            diagnosticIfClicked: 'Formule bien posée.',
          },
          {
            id: 'l2',
            label: 'Calcul d’optimum présenté',
            detail: 'P’(q) = −3q + 30 = 0 → q* = 10 (facteur 2 de dérivation oublié !)',
            isAnomaly: true,
            diagnosticIfClicked: 'Faute mathématique ! La dérivée de −3q² est −6q, pas −3q : q* vaut 30 ÷ 6 = 5, jamais 10 !',
          },
          {
            id: 'l3',
            label: 'Vérification juridique',
            detail: 'Statuts vérifiés conformes aux Actes Uniformes OHADA',
            isAnomaly: false,
            diagnosticIfClicked: 'Conformité respectée.',
          },
          {
            id: 'l4',
            label: 'Formule Excel SOMME.SI.ENS',
            detail: 'Agrégation exacte par ville et catégorie',
            isAnomaly: false,
            diagnosticIfClicked: 'Méthode automatisée fiable.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_u1',
    stageOrder: 11,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_u1',
      pillarTag: 'Licence 1 · Actifs, SIG & Séparation Patrimoniale',
      title: 'Protéger son patrimoine personnel via la société immatriculée au RCCM',
      coreConcept:
        'L’immatriculation au RCCM crée une personne morale distincte : on bâtit des comptes sociaux clairs (SIG), on utilise la base 360 explicite sans ambiguïté et on sépare caisse personnelle et sociale.',
      capitalistRealityRule:
        'La confusion des patrimoines (abuser des biens sociaux) détruit la protection juridique limitée des associés.',
      concreteExample:
        'Un gérant de SARL se verse une rémunération votée et documentée plutôt que de payer ses dépenses privées depuis le compte de la société.',
      patronActionMission:
        'Sépare toujours patrimoine social et privé et contrôle le passage du EBE à la trésorerie.',
    },
    prepTraining: {
      id: 'prep_stage_u1',
      title: 'Pré-entraînement guidé · SIG, Médiane & Base 360 (Palier 11)',
      warmupBrief:
        'Entraîne-toi sur les SIG OHADA, l’escompte en base 360 et l’interprétation statistique.',
      drills: [
        {
          id: 'prep_u1_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi les juges condamnent-ils la confusion entre compte bancaire personnel du gérant et compte de sa SARL ?',
          options: [
            'Elle constitue un abus de biens sociaux et peut étendre personnellement les dettes de la société au dirigeant',
            'Elle impose automatiquement l’ouverture d’un second compte bancaire dans chaque province où la société vend',
            'Elle empêche la mise à jour du registre RCCM et suspend la facturation électronique auprès des clients publics',
            'Elle annule l’excédent brut d’exploitation calculé dans les soldes intermédiaires de gestion de fin d’année',
          ],
          correctIndex: 0,
          hint: 'La personnalité morale protège uniquement si on la respecte comptablement.',
          explanation: 'Le patrimoine social distinct exige une comptabilité et une trésorerie étanches.',
        },
        {
          id: 'prep_u1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Placement de 6 000 000 CDF à 10 % l’an pendant 60 jours (base commerciale explicite 360 j). Quel intérêt produit-il ?',
          options: ['600 000 CDF', '100 000 CDF', '98 630 CDF', '300 000 CDF'],
          correctIndex: 1,
          hint: 'I = 6 000 000 × 0,10 × (60 / 360).',
          explanation: '600 000 × (1/6) = 100 000 CDF exactement en base 360.',
        },
        {
          id: 'prep_u1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Entre la moyenne et la médiane d’une grille de salaires contenant un dirigeant payé 40× les autres, que privilégier pour décrire le salaire médian ?',
          options: [
            'La médiane, car elle neutralise l’effet extrême du salaire le plus élevé',
            'Le produit des deux rémunérations extrêmes divisé par l’effectif total',
            'La moyenne arithmétique simple calculée sans exclure les valeurs extrêmes',
            'L’écart maximal entre la plus haute rémunération et le salaire d’entrée',
          ],
          correctIndex: 0,
          hint: 'La moyenne est tirée vers les valeurs extrêmes.',
          explanation: 'La médiane coupe la distribution ordonnée en deux moitiés égales.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u1',
        title: 'Inspecteur L1 · Fiche Création & Trésorerie SARL',
        documentType: 'Contrôle juridique & financier L1',
        context: 'Clique sur la ligne non conforme aux normes OHADA ou financières :',
        lines: [
          {
            id: 'l1',
            label: 'Statuts & RCCM',
            detail: 'Acte constitutif déposé et immatriculation RCCM obtenue avant ouverture compte',
            isAnomaly: false,
            diagnosticIfClicked: 'Création régulière.',
          },
          {
            id: 'l2',
            label: 'Calcul SIG (VA → EBE)',
            detail: 'VA 42 M − Personnel 15 M = EBE 27 M CDF',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul SIG exact.',
          },
          {
            id: 'l3',
            label: 'Dépenses privées sur compte société',
            detail: 'Paiement loyer villa privée du gérant depuis le compte 521 sans décision ni fiche de paie',
            isAnomaly: true,
            diagnosticIfClicked: 'Infraction majeure ! Mélanger patrimoine social et dépenses privées viole l’AUSCGIE OHADA (abus de biens sociaux).',
          },
          {
            id: 'l4',
            label: 'Escompte effet de commerce',
            detail: 'Base 360 jours explicitement stipulée au bordereau',
            isAnomaly: false,
            diagnosticIfClicked: 'Convention explicite claire.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_u2',
    stageOrder: 12,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_u2',
      pillarTag: 'Licence 2 · Création de Valeur Actualisée (VAN) & Conformité',
      title: 'Ne financer que les projets à VAN positive et aux flux vérifiés (LCB-FT)',
      coreConcept:
        'Un projet n’est enrichissant que si ses flux futurs actualisés dépassent la mise initiale (VAN > 0) et si chaque partenaire financier satisfait aux contrôles KYC/LCB-FT.',
      capitalistRealityRule:
        'L’argent sale ou le Payback court sans création de valeur actualisée détruisent tôt ou tard toute l’entreprise.',
      concreteExample:
        'Rejeter un équipement vite remboursé en 18 mois mais tombant en panne à 24 mois (VAN négative) au profit d’une ligne créant +35 % de VAN.',
      patronActionMission:
        'Calcule systématiquement VAN + sensibilité et exige la traçabilité LCB-FT de chaque partenaire.',
    },
    prepTraining: {
      id: 'prep_stage_u2',
      title: 'Pré-entraînement guidé · VAN, Coût Marginal & KYC (Palier 12)',
      warmupBrief:
        'Valide l’actualisation des flux futurs, la décision sous capacité oisive et les alertes anti-blanchiment.',
      drills: [
        {
          id: 'prep_u2_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi ne peut-on pas additionner directement 10 M CDF encaissés aujourd’hui et 10 M CDF attendus dans 3 ans ?',
          options: [
            'En raison de la valeur temporelle de l’argent : inflation, coût d’opportunité et risque imposent d’actualiser au taux k',
            'Parce que les normes comptables interdisent strictement d’estimer un flux financier au-delà d’un délai de vingt-quatre mois',
            'Parce que le taux de TVA applicable aux revenus commerciaux double automatiquement à compter de la troisième année civile',
            'Parce qu’un encaissement futur devient nul comptablement tant qu’il n’est pas couvert par une garantie bancaire souveraine',
          ],
          correctIndex: 0,
          hint: 'Un franc disponible aujourd’hui peut être investi immédiatement.',
          explanation: 'Actualiser par (1+k)^t ramène tous les flux sur une date commune T0.',
        },
        {
          id: 'prep_u2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'I0 = 12 M CDF ; Flux unique An 1 = 14,3 M CDF ; taux d’actualisation k = 10 %. Quelle est la VAN ?',
          options: ['+2 300 000 CDF', '+1 000 000 CDF', '+13 000 000 CDF', '−1 000 000 CDF'],
          correctIndex: 1,
          hint: '14,3 M ÷ 1,10 = 13,0 M ; puis retranche 12 M.',
          explanation: '13 000 000 − 12 000 000 = +1 000 000 CDF.',
        },
        {
          id: 'prep_u2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Quel indice déclenche immédiatement une vigilance renforcée LCB-FT en entreprise ?',
          options: [
            'Des dépôts en espèces morcelés juste sous le seuil légal par une société écran sans justification commerciale',
            'Un virement bancaire régulier lié à une facture conforme comportant TVA 16 % et numéro de bon de commande',
            'Le paiement mensuel des cotisations sociales CNSS effectué par ordre de virement depuis le compte principal',
            'La remise spontanée des statuts RCCM complets et de la pièce d’identité du gérant lors de l’entrée en relation',
          ],
          correctIndex: 0,
          hint: 'Le fractionnement artificiel (« smurfing ») vise à contourner les seuils de déclaration.',
          explanation: 'Tout fractionnement ou bénéficiaire opaque exige gel prudent et vérification KYC.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u2',
        title: 'Inspecteur L2 · Comité d’Investissement & Conformité',
        documentType: 'Note de sélection de projet',
        context: 'Clique sur la ligne fautive en finance d’entreprise ou conformité :',
        lines: [
          {
            id: 'l1',
            label: 'Critère VAN retenu',
            detail: 'Actualisation des flux futurs au coût du capital 12 %',
            isAnomaly: false,
            diagnosticIfClicked: 'Méthode financière orthodoxe.',
          },
          {
            id: 'l2',
            label: 'Décision sur sous-capacité usine',
            detail: 'Rejet d’une commande export à 14 000 CDF > Coût variable 10 000 CDF sous prétexte qu’elle est sous le coût complet',
            isAnomaly: true,
            diagnosticIfClicked: 'Erreur de contrôle de gestion ! À capacité oisive sans cannibalisation, chaque unité à 14 000 CDF ajoute +4 000 CDF de marge pour absorber les frais fixes.',
          },
          {
            id: 'l3',
            label: 'Déclaration paie CNSS / IPR',
            detail: 'Vérification des cotisations patronales ajoutées au coût employeur',
            isAnomaly: false,
            diagnosticIfClicked: 'Budgétisation salariale juste.',
          },
          {
            id: 'l4',
            label: 'Procédure KYC tiers',
            detail: 'Vérification bénéficiaire effectif avant virement',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne conformité.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_u3',
    stageOrder: 13,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_u3',
      pillarTag: 'Licence 3 · Contrôle Interne & Sincérité des Comptes',
      title: 'Prévenir la fraude et les illusions comptables par la séparation des tâches',
      coreConcept:
        'Sans séparation entre qui commande, qui reçoit le stock et qui paie, une organisation grandissante se fait piller de l’intérieur ; en groupe, la consolidation élimine les ventes artificielles entre filiales.',
      capitalistRealityRule:
        'Un audit crédible rend l’entreprise finançable auprès des investisseurs et protège les actionnaires contre l’illusion de profits internes.',
      concreteExample:
        'Tester le Cut-Off au 31/12 et éliminer 100 % des profits internes sur stocks non vendus hors du groupe.',
      patronActionMission:
        'Audite la séparation des pouvoirs, le cut-off et l’élimination intra-groupe avant de certifier tout bilan.',
    },
    prepTraining: {
      id: 'prep_stage_u3',
      title: 'Pré-entraînement guidé · Audit, Cut-Off & Consolidation (Palier 13)',
      warmupBrief:
        'Prépare ta soutenance L3 et les contrôles clés de commissariat aux comptes.',
      drills: [
        {
          id: 'prep_u3_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il séparer l’acheteur qui signe les bons de commande, le magasinier et le trésorier payeur ?',
          options: [
            'Pour rendre impossible qu’un seul individu crée un fournisseur fictif et détourne des fonds sans complice',
            'Parce que les Actes Uniformes OHADA interdisent d’enregistrer les achats et les paiements sur un même logiciel',
            'Pour accélérer le rapprochement bancaire en transférant la charge de vérification vers les fournisseurs externes',
            'Afin de réduire le nombre de factures justificatives à archiver dans le dossier de révision annuelle des comptes',
          ],
          correctIndex: 0,
          hint: 'Trois fonctions indépendantes s’auditent mutuellement en temps réel.',
          explanation: 'La séparation des fonctions incompatibles est le socle du contrôle interne.',
        },
        {
          id: 'prep_u3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Filiale A vend à Mère B pour 30 M CDF avec 6 M CDF de profit interne ; au 31/12, la moitié (50 %) du lot reste en stock dans B. Quel profit interne faut-il éliminer du stock consolidé ?',
          options: ['6 M CDF', '3 M CDF', '15 M CDF', '0 CDF'],
          correctIndex: 1,
          hint: 'Seule la fraction demeurée invendue dans le groupe (50 % de 6 M) porte un profit non réalisé.',
          explanation: '50 % × 6 M = 3 M CDF de profit interne latent à annuler du bilan consolidé.',
        },
        {
          id: 'prep_u3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Une facture est datée du 30 décembre N mais le transporteur atteste que la marchandise n’a quitté l’usine que le 3 janvier N+1. Quelle rectification demande l’auditeur ?',
          options: [
            'Maintenir le produit en N afin de respecter la date d’édition administrative de la facture client',
            'Exclure la vente de N (cut-off) car le transfert effectif intervient en N+1',
            'Provisionner la totalité de la TVA facturée deux fois sur les deux exercices successifs N et N+1',
            'Reclasser le montant de la vente en immobilisation corporelle jusqu’à la signature du transporteur',
          ],
          correctIndex: 1,
          hint: 'Cut-Off = rattacher chaque opération à l’exercice de livraison réelle.',
          explanation: 'Comptabiliser en N une livraison N+1 gonfle artificiellement les ventes de l’année close.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u3',
        title: 'Inspecteur Audit L3 · Clôture Groupe & Contrôle Interne',
        documentType: 'Feuille de travail d’audit',
        context: 'Clique sur la ligne révélant une anomalie majeure d’audit :',
        lines: [
          {
            id: 'l1',
            label: 'Circularisation banques & clients',
            detail: 'Confirmations directes obtenues auprès des tiers indépendants',
            isAnomaly: false,
            diagnosticIfClicked: 'Preuve externe solide.',
          },
          {
            id: 'l2',
            label: 'Contrôle des accès comptables',
            detail: 'Le chef comptable unique crée lui-même les fournisseurs, valide les factures et signe seul tous les virements bancaires',
            isAnomaly: true,
            diagnosticIfClicked: 'Alerte rouge Contrôle Interne ! Cumuler création tiers + ordonnancement + signature bancaire permet une fraude immédiate sans détection.',
          },
          {
            id: 'l3',
            label: 'Test de Cut-Off 31/12',
            detail: 'Revue des 10 derniers bons de livraison de N et 10 premiers de N+1',
            isAnomaly: false,
            diagnosticIfClicked: 'Procédure d’audit classique correcte.',
          },
          {
            id: 'l4',
            label: 'Élimination réciproque groupe',
            detail: 'Créances et dettes intra-groupe annulées au bilan consolidé',
            isAnomaly: false,
            diagnosticIfClicked: 'Traitement de consolidation conforme.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_m_prof',
    stageOrder: 14,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_m_prof',
      pillarTag: 'Master M1–M2 · Ingénierie Financière, PPP & IA Souveraine',
      title: 'Structurer l’effet de levier (EV/DSCR/WACC) sans détruire la résilience',
      coreConcept:
        'Au niveau Master, la création de valeur combine discipline de valorisation (EV vs Equity, FCFF sans intérêts), prudence Bâle III (CET1/RWA, EL), PPP bien alloués et IA toujours vérifiable par un humain.',
      capitalistRealityRule:
        'Un montage brillant sur tableur mais aveugle au DSCR minimum, aux garanties GAP ou au risque réglementaire se retourne contre ses promoteurs.',
      concreteExample:
        'Coupler clause de Garantie d’Actif et de Passif séquestrée sur une acquisition et table de sensibilité (WACC × g) sur la valeur terminale.',
      patronActionMission:
        'Vérifie toujours sensibilité DCF, DSCR >= 1,30× en PPP et supervision humaine sur tout modèle IA.',
    },
    prepTraining: {
      id: 'prep_stage_m_prof',
      title: 'Pré-entraînement guidé · M&A, DCF, Bâle III & IA Gouvernée (Palier 14)',
      warmupBrief:
        'Valide les mécanismes financiers Master avant le passage devant le Jury d’Ingénierie Financière & État.',
      drills: [
        {
          id: 'prep_m_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi soustrait-on toujours les investissements (Capex) mais JAMAIS les charges d’intérêts bancaires du Free Cash Flow to Firm (FCFF) ?',
          options: [
            'Parce que le FCFF rémunère tous les apporteurs de fonds et le coût de la dette est déjà pris en compte dans le WACC',
            'Parce que les intérêts bancaires représentent des écritures purement comptables sans aucune sortie de trésorerie réelle',
            'Afin de majorer mécaniquement la valeur terminale de l’entreprise lorsque l’endettement financier devient supérieur à 50 %',
            'Parce que les dépenses d’investissement sont toujours entièrement compensées par des subventions fiscales immédiates',
          ],
          correctIndex: 0,
          hint: 'Déduire les intérêts dans le flux ET dans le WACC compterait deux fois le coût de la dette.',
          explanation: 'FCFF est avant frais financiers car il est actualisé au coût moyen pondéré du capital (WACC).',
        },
        {
          id: 'prep_m_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'EV négociée = 850 M CDF, Dette financière brute = 240 M CDF, Trésorerie libre = 60 M CDF. Combien valent 100 % des actions (Equity Value) ?',
          options: ['550 M CDF', '670 M CDF', '1 030 M CDF', '610 M CDF'],
          correctIndex: 1,
          hint: 'Dette Nette = 240 − 60 = 180 M ; Equity = 850 − 180.',
          explanation: 'Equity Value = 850 − (240 − 60) = 670 M CDF.',
        },
        {
          id: 'prep_m_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Une banque veut automatiser par IA la décision définitive de refus de crédit ou sanction disciplinaire sans révision humaine. Quelle critique opposer ?',
          options: [
            'Violer l’exigence "Human-in-the-loop" expose à erreurs algorithmiques, biais et nullité faute de motif contrôlé par un décideur humain',
            'Un modèle automatisé consomme davantage de fonds propres réglementaires CET1 qu’un dossier instruit par un analyste crédit expérimenté',
            'La réglementation bancaire interdit tout traitement informatique des demandes de prêt et impose une décision entièrement manuscrite',
            'L’absence de validation humaine annule automatiquement le taux d’actualisation WACC retenu dans l’évaluation financière du portefeuille',
          ],
          correctIndex: 0,
          hint: 'Toute décision grave affectant personnes ou crédits majeurs exige un humain responsable en dernier ressort.',
          explanation: 'Gouvernance AEHS : l’IA aide au diagnostic, seul l’humain décide et motive.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m_prof',
        title: 'Inspecteur Comité M&A · Modèle DCF & PPP',
        documentType: 'Note de structuration Master',
        context: 'Clique sur la ligne modélisée de façon erronée ou dangereuse :',
        lines: [
          {
            id: 'l1',
            label: 'Passage EV -> Equity Value',
            detail: 'EV 600 M − (Dette 150 M − Cash 30 M) = Equity 480 M',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul correct : Dette nette = 120 M.',
          },
          {
            id: 'l2',
            label: 'Croissance perpétuelle Gordon (g)',
            detail: 'g fixé à 9,5 % avec un WACC de 10 % pour gonfler artificiellement la Valeur Terminale',
            isAnomaly: true,
            diagnosticIfClicked: 'Hypothèse irrecevable en DCF ! Un taux g > croissance long terme du PIB (9,5 % près d’un WACC 10 %) fait exploser artificiellement VT à plus de 90 % de la valeur.',
          },
          {
            id: 'l3',
            label: 'Clause Garantie Actif-Passif (GAP)',
            detail: 'Séquestre de 10 % sur 24 mois pour risques fiscaux antérieurs',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne protection de l’acquéreur.',
          },
          {
            id: 'l4',
            label: 'Couverture PPP (DSCR)',
            detail: 'DSCR plancher modélisé à 1,35× dans le scénario conservateur',
            isAnomaly: false,
            diagnosticIfClicked: 'Niveau prudent bancaire conforme.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_doc',
    stageOrder: 15,
    cycle: 'universite',
    wealthModule: {
      id: 'wealth_stage_doc',
      pillarTag: 'Doctorat Ph.D. · Preuve Causale & Institutions Souveraines',
      title: 'Distinguer corrélation opportuniste et vraie causalité pour guider l’État et l’entreprise',
      coreConcept:
        'Un savant refuse l’illusion statistique : il bâtit un contrefactuel robuste (IV, DID, RDD), conçoit des contrats résilients aux coûts de transaction (Williamson) et préserve la souveraineté monétaire contre la dominance fiscale.',
      capitalistRealityRule:
        'Des politiques publiques ou investissements industriels basés sur de fausses corrélations gaspillent milliards et décennies.',
      concreteExample:
        'Utiliser un protocole Double Différence pré-enregistré et vérifié sur tendances parallèles avant de généraliser un dispositif fiscal national.',
      patronActionMission:
        'Exige toujours pré-enregistrement, réfutabilité empirique et analyse coût-efficacité avant toute réforme.',
    },
    prepTraining: {
      id: 'prep_stage_doc',
      title: 'Pré-entraînement guidé · Économétrie Causale & Épistémologie (Palier 15)',
      warmupBrief:
        'Consolide tes réflexes doctoraux sur falsifiabilité, endogénéité, trilemme de Mundell et réponse aux évaluateurs.',
      drills: [
        {
          id: 'prep_doc_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi observe-t-on souvent une corrélation positive trompeuse entre effectifs policiers et nombre de délits enregistrés par ville ?',
          options: [
            'Causalité inverse et endogénéité : les autorités affectent justement davantage de policiers dans les zones déjà plus exposées',
            'Biais de survie statistique : les municipalités comptabilisent uniquement les quartiers résidentiels disposant d’un commissariat central',
            'Erreur d’arrondi systématique : la corrélation linéaire devient artificiellement positive dès que l’échantillon dépasse cinquante villes',
            'Autocorrélation fiscale : les budgets municipaux indexent automatiquement la déclaration des délits sur les recettes de TVA locales',
          ],
          correctIndex: 0,
          hint: 'L’affectation des ressources réagit au problème même que l’on étudie.',
          explanation: 'Sans variable instrumentale ni quasi-expérience, les MCO mélangent effet et causalité inverse.',
        },
        {
          id: 'prep_doc_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Un groupe bénéficiaire progresse de +14 % après réforme tandis qu’un groupe témoin équivalent (tendances parallèles) progresse de +9 %. Quel est l’estimateur DID net ?',
          options: ['+23 points', '+5 points de pourcentage', '+14 points', '−5 points'],
          correctIndex: 1,
          hint: 'Soustrais la tendance naturelle (+9 %) à l’évolution du groupe traité (+14 %).',
          explanation: '+14 % − +9 % = +5 points attribuables causalement à la réforme.',
        },
        {
          id: 'prep_doc_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Qu’appelle-t-on le "p-hacking" qui ruine la validité d’un article doctoral ?',
          options: [
            'Multiplier en secret les spécifications statistiques jusqu’à extraire un seul p < 0,05 favorable et cacher les autres essais',
            'Publier ouvertement l’intégralité des scripts de réplication et des tests de robustesse préalablement définis avant la collecte',
            'Vérifier formellement l’hypothèse des tendances parallèles pré-réforme avant d’interpréter l’estimateur en doubles différences',
            'Présenter les résultats négatifs ou non significatifs dans la section limites d’un article rédigé selon la structure IMRaD',
          ],
          correctIndex: 0,
          hint: 'Tester 20 combinaisons aléatoires produit presque sûrement un faux positif à 5 %.',
          explanation: 'Le pré-enregistrement et la transparence des spécifications protègent la vérité scientifique.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_doc',
        title: 'Inspecteur Collège Doctoral · Protocole Empirique',
        documentType: 'Revue critique pré-soutenance',
        context: 'Clique sur la faille méthodologique compromettant l’inférence causale :',
        lines: [
          {
            id: 'l1',
            label: 'Stratégie de réplication',
            detail: 'Code source et données pseudonymisées archivés dans un dépôt vérifiable',
            isAnomaly: false,
            diagnosticIfClicked: 'Meilleur standard scientifique.',
          },
          {
            id: 'l2',
            label: 'Selection post-hoc des résultats (HARKing)',
            detail: 'Suppression discrète de deux années pré-réforme qui cassaient les tendances parallèles et reformulation rétroactive de l’hypothèse',
            isAnomaly: true,
            diagnosticIfClicked: 'Faute épistémologique grave ! Manipuler la fenêtre temporelle pour forcer les tendances parallèles détruit la validité causale et constitue une fraude scientifique.',
          },
          {
            id: 'l3',
            label: 'Analyse coûts de transaction',
            detail: 'Intégration de la spécificité d’actifs dans les contrats de concession',
            isAnomaly: false,
            diagnosticIfClicked: 'Cadre théorique néo-institutionnel pertinent.',
          },
          {
            id: 'l4',
            label: 'Format IMRaD',
            detail: 'Structure claire avec limites et tests placebo publiés',
            isAnomaly: false,
            diagnosticIfClicked: 'Présentation rigoureuse.',
          },
        ],
      },
    },
  },
  {
    stageId: 'stage_pro',
    stageOrder: 16,
    cycle: 'carriere',
    wealthModule: {
      id: 'wealth_stage_pro',
      pillarTag: 'Haute Carrière · Capital Solvable, Crise & Gouvernance CA',
      title: 'Transformer vision et technique en institutions solvables et transmissibles',
      coreConcept:
        'Un dirigeant accompli pilote à la fois le court terme vital (cash 13 semaines, marges positives, éthique anti-corruption), la scalabilité saine (LTV/CAC >= 3×) et la transmission institutionnelle (CA indépendant, relève prête).',
      capitalistRealityRule:
        'Sans gouvernance du Conseil d’Administration, séparation patrimoniale et culture documentée, même le fondateur le plus brillant bâtit sur du sable.',
      concreteExample:
        'Installer dès l’entrée en poste le prévisionnel cash 13 semaines, valider l’économie unitaire LTV/CAC >= 3× et rattacher l’Audit Interne au Comité d’Audit du Conseil.',
      patronActionMission:
        'Décide avec le triptyque Cash 13 semaines + Unit Economics saines + Gouvernance irréprochable.',
    },
    prepTraining: {
      id: 'prep_stage_pro',
      title: 'Pré-entraînement guidé · Crise, LTV/CAC & Conseil d’Administration (Palier 16)',
      warmupBrief:
        'Vérifie tes réflexes de commandement sur unit economics, plan 100 jours, MESORE et éthique de direction.',
      drills: [
        {
          id: 'prep_pro_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi vendre un produit à perte variable ("marge négative pour gagner des clients") accélère-t-il la faillite lors d’une explosion de ventes ?',
          options: [
            'Plus le volume croît, plus chaque vente supplémentaire détruit du cash réel jusqu’à rupture de trésorerie',
            'Plus les ventes augmentent, plus la marge unitaire devient automatiquement positive grâce à la baisse de TVA',
            'La croissance rapide du volume supprime mécaniquement tout besoin en fonds de roulement dès le deuxième trimestre',
            'Les fournisseurs financent intégralement la perte variable unitaire dès que le chiffre d’affaires franchit le seuil',
          ],
          correctIndex: 0,
          hint: 'La croissance multiplie la marge unitaire, qu’elle soit positive ou négative.',
          explanation: 'On prouve toujours l’économie unitaire saine (LTV/CAC >= 3×) avant d’accélérer.',
        },
        {
          id: 'prep_pro_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Une PME B2B réalise 20 000 CDF de marge brute mensuelle pendant 18 mois pour un CAC de 90 000 CDF. Que vaut son ratio LTV / CAC ?',
          options: ['2,0×', '4,0×', '0,5×', '6,0×'],
          correctIndex: 1,
          hint: 'LTV = 20 000 × 18 = 360 000 CDF, puis divise par 90 000 CDF.',
          explanation: '360 000 ÷ 90 000 = 4,0× (seuil sain >= 3,0× largement dépassé).',
        },
        {
          id: 'prep_pro_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Quel principe garantit qu’une entreprise familiale ou groupe dirigé survivra au départ de son fondateur ?',
          options: [
            'Séparer caisse privée/sociale, documenter les procédures critiques (SOP), former la relève au mérite et doter le CA d’administrateurs indépendants',
            'Conserver l’ensemble des accès bancaires, contrats stratégiques et relations clés sous le contrôle exclusif du fondateur pour accélérer la décision',
            'Éviter la mise en place d’un comité d’audit indépendant afin de préserver la confidentialité des marges opérationnelles auprès des actionnaires',
            'Limiter strictement la délégation écrite des signatures pour obliger chaque responsable métier à soumettre les dépenses courantes au fondateur',
          ],
          correctIndex: 0,
          hint: 'Éliminer le "Bus Factor = 1" et séparer direction et contrôle créent la longévité.',
          explanation: 'La gouvernance institutionnelle transforme un succès individuel en maison durable.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_pro',
        title: 'Inspecteur Haut Conseil · Redressement & Gouvernance',
        documentType: 'Tableau de bord de commandement',
        context: 'Clique sur la décision exécutive qui met l’institution en danger immédiat :',
        lines: [
          {
            id: 'l1',
            label: 'Pilotage liquidité 13 semaines',
            detail: 'Prévision hebdomadaire des entrées/sorties de trésorerie par devise',
            isAnomaly: false,
            diagnosticIfClicked: 'Meilleure pratique de direction financière.',
          },
          {
            id: 'l2',
            label: 'Conflit d’intérêts non déclaré',
            detail: 'Signature directe d’un contrat sans appel d’offres avec une société appartenant au directeur exécutif sans vote ni déport au Conseil',
            isAnomaly: true,
            diagnosticIfClicked: 'Faute de gouvernance critique ! Une convention réglementée sans déclaration préalable, mise en concurrence ni déport détruit l’éthique et la valeur sociale.',
          },
          {
            id: 'l3',
            label: 'Rattachement Audit Interne',
            detail: 'Lien fonctionnel direct au Comité d’Audit du Conseil d’Administration',
            isAnomaly: false,
            diagnosticIfClicked: 'Indépendance respectée.',
          },
          {
            id: 'l4',
            label: 'Plan de succession documenté',
            detail: 'Binômage actif et SOP à jour sur tous les postes critiques',
            isAnomaly: false,
            diagnosticIfClicked: 'Continuité assurée.',
          },
        ],
      },
    },
  },
];

export function getStageWealthAndPrep(stageId: string): StageWealthAndPrepModule {
  return (
    WEALTH_MASTERY_TRACK.find((item) => item.stageId === stageId) || WEALTH_MASTERY_TRACK[0]
  );
}

export function isStagePrepCompleted(
  stageId: string,
  completedPrepTrainingIds: string[] = []
): boolean {
  const mod = getStageWealthAndPrep(stageId);
  return completedPrepTrainingIds.includes(mod.prepTraining.id);
}

/**
 * Évaluateur rigoureux par grille équilibrée de 6 critères (total exact = 100 points, seuil >= 75 %).
 * Inclut fond, chiffrage, conformité, risques, orthographe/syntaxe et présentation/structure Word.
 * Chaque note comporte une justification traçable adaptée à l'âge et au niveau de classe.
 */
export function evaluatePracticeDossier(
  submissionText: string,
  learnerAge: number,
  expectedKeywords: string[] = [],
  stageCategory?: string,
  explicitLevelLabel?: string
): DossierRubricEvaluation {
  const clean = submissionText.trim();
  const schema = getDossierRubricSchema(learnerAge, stageCategory);
  const { isEarlyChild, isChild, minWords, targetWords } = schema;
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const paragraphs = clean.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const sentences = clean.split(/[.!?…]+/).map((s) => s.trim()).filter(Boolean);
  const lower = clean.toLowerCase();

  // 1. Action & pertinence (20 pts)
  const hasActionKeywords = isEarlyChild
    ? /(tri|rang|compt|montr|regard|trouv|chois|mis|fait|j'ai|j’ai|couleur|forme)/i.test(clean)
    : /(étape|d'abord|d’abord|ensuite|puis|enfin|plan|action|décision|mettre en place|exiger|séparer|réinvestir|contrôler|vérifier|organiser|appliquer|conclu|solution)/i.test(
        clean
      ) ||
      expectedKeywords.some((kw) => kw.length >= 4 && lower.includes(kw.toLowerCase()));

  let actionScore = 4;
  let actionReason = 'Démarche trop brève ou imprécise pour évaluer un plan d’action.';
  if (wordCount >= minWords && hasActionKeywords) {
    actionScore = paragraphs.length >= 2 || wordCount >= Math.round(minWords * 1.4) ? 20 : 18;
    actionReason =
      actionScore === 20
        ? `Démarche claire et structurée (${wordCount} mots) avec étapes concrètes.`
        : `Bonne démarche concrète (${wordCount} mots) ; ajoutez une étape finale ou conclusion pour obtenir 20/20.`;
  } else if (wordCount >= minWords || hasActionKeywords) {
    actionScore = 12;
    actionReason = hasActionKeywords
      ? `Idées d’action présentes mais développement insuffisant (${wordCount} mots, minimum conseillé : ${minWords}).`
      : `Volume suffisant (${wordCount} mots) mais les étapes d’action concrètes restent implicites.`;
  }

  // 2. Quantitatif / Logique (20 pts)
  const quantMatches = isEarlyChild || isChild
    ? clean.match(/(\d+|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|rouge|bleu|vert|jaune|rond|carré|triangle|rectangle|grand|petit|plus|moins)/gi) || []
    : clean.match(/(\d+[\s.,]?\d*\s*(%|fc|cdf|usd|\$|€|mois|jours?|ans?)?|marge|co[uû]t|bfr|tva|ibp|flux|budget|prix|total|gain|ratio|calcul|roi|ebe|ca\b)/gi) || [];
  const uniqueQuant = new Set(quantMatches.map((m) => m.toLowerCase().trim())).size;

  let quantScore = 3;
  let quantReason = isEarlyChild || isChild
    ? 'Aucun chiffre, couleur ou forme clairement nommé.'
    : 'Absence d’éléments chiffrés, de calculs ou d’indicateurs économiques.';
  if (uniqueQuant >= 3) {
    quantScore = 20;
    quantReason = isEarlyChild || isChild
      ? `${uniqueQuant} repères concrets relevés (nombres, formes ou couleurs).`
      : `${uniqueQuant} éléments chiffrés ou indicateurs économiques relevés.`;
  } else if (uniqueQuant === 2) {
    quantScore = 16;
    quantReason = `2 repères identifiés ; ajoutez un 3e élément chiffré ou comparatif pour atteindre 20/20.`;
  } else if (uniqueQuant === 1) {
    quantScore = 11;
    quantReason = `1 seul repère chiffré/logique détecté : développez vos calculs ou exemples.`;
  }

  // 3. Conformité & Consigne (15 pts)
  const matchedKeywords = expectedKeywords.filter(
    (kw) => kw.length >= 3 && lower.includes(kw.toLowerCase())
  );
  const complianceMatches = isEarlyChild || isChild
    ? clean.match(/(objet|maison|classe|panier|table|bille|livre|cube|jouet|pomme|fleur|couleur|forme|chaussure|règle|propre|partag|ordre|vérifi)/gi) || []
    : clean.match(/(risque|conform|preuve|contrat|dgi|cnss|ohada|syscohada|vérifi|contr[oô]le|trésorerie|sécur|garant|loi|règle|audit|pénalit|facture|reçu|budget|fiscal|statut)/gi) || [];
  const complianceHits = new Set(complianceMatches.map((m) => m.toLowerCase())).size + matchedKeywords.length;

  let conformiteScore = 3;
  let conformiteReason = isEarlyChild
    ? 'La consigne n’est pas encore reliée à des objets précis.'
    : 'Références aux règles, justificatifs ou notions attendues manquantes.';
  if (complianceHits >= 3) {
    conformiteScore = 15;
    conformiteReason = isEarlyChild
      ? 'Consigne bien respectée avec des objets concrets cités.'
      : `Bon ancrage réglementaire et respect de la consigne (${complianceHits} repères relevés).`;
  } else if (complianceHits === 2) {
    conformiteScore = 12;
    conformiteReason = `Consigne majoritairement respectée ; précisez une règle ou preuve supplémentaire.`;
  } else if (complianceHits === 1) {
    conformiteScore = 8;
    conformiteReason = `Lien partiel avec la consigne ; citez explicitement les règles ou notions du cours.`;
  }

  // 4. Risque & Esprit critique (15 pts)
  const riskMatches = isEarlyChild
    ? clean.match(/(attention|prudent|douce|pas casser|pas perdre|ranger|compter encore|vérifi|deux fois|bien|propre|sûr)/gi) || []
    : clean.match(/(risque|erreur|piège|impayé|perte|retard|dette|rupture|fraude|pénalit|limiter|protég|évit|prévenir|vérifi|contr[oô]l|marge de sécurité|réserve|conséquence|alternative|limite)/gi) || [];
  const riskHits = new Set(riskMatches.map((m) => m.toLowerCase())).size;

  let risqueScore = 3;
  let risqueReason = isEarlyChild
    ? 'Ajoute comment tu fais attention pour ne pas te tromper ou perdre tes objets.'
    : 'Aucun risque, limite ou point de vigilance identifié.';
  if (riskHits >= 2 || (isEarlyChild && wordCount >= minWords && uniqueQuant >= 2)) {
    risqueScore = 15;
    risqueReason = isEarlyChild
      ? 'Bonne attention portée à la vérification et au soin.'
      : `Vigilance et gestion des risques bien identifiées (${Math.max(riskHits, 1)} point(s)).`;
  } else if (riskHits === 1) {
    risqueScore = 11;
    risqueReason = `1 point de vigilance repéré ; indiquez aussi comment prévenir ou contrôler ce risque.`;
  }

  // 5. Orthographe, grammaire & syntaxe (15 pts)
  const smsMatches = clean.match(/\b(bcp|pk|pck|slt|bjr|svp|stp|jsuis|j'suis|t'es|ct|c'etait|pcq|pr|avc|tt|prq|mrc|ds|ms|qd)\b/gi) || [];
  const repeatedChars = clean.match(/(.)\1{3,}/g) || [];
  const missingSpaceAfterPunct = clean.match(/[.,;:!?][A-Za-zÀ-ÖØ-öø-ÿ]/g) || [];
  const doubleSpaces = clean.match(/\s{3,}/g) || [];
  const startsWithCapital = /^[A-ZÀ-ÖØ-Þ0-9«"“-]/.test(clean);
  const endsWithPunct = /[.!?…»"”)]$/.test(clean);
  const longRunOn = sentences.some((s) => s.split(/\s+/).length > 48);

  let orthoPenalty = 0;
  const orthoNotes: string[] = [];

  if (smsMatches.length > 0) {
    orthoPenalty += Math.min(6, smsMatches.length * 2);
    orthoNotes.push(`abréviation(s) familière(s) détectée(s) (« ${smsMatches.slice(0, 2).join(' », « ')} »)`);
  }
  if (repeatedChars.length > 0) {
    orthoPenalty += 2;
    orthoNotes.push('répétition excessive de lettres');
  }
  if (missingSpaceAfterPunct.length > 0) {
    orthoPenalty += Math.min(3, missingSpaceAfterPunct.length);
    orthoNotes.push('espace manquant après la ponctuation');
  }
  if (doubleSpaces.length > 0) {
    orthoPenalty += 1;
    orthoNotes.push('espaces multiples');
  }
  if (!isEarlyChild && !startsWithCapital) {
    orthoPenalty += 1;
    orthoNotes.push('majuscule absente en début de texte');
  }
  if (!isEarlyChild && !endsWithPunct) {
    orthoPenalty += 1;
    orthoNotes.push('ponctuation finale absente');
  }
  if (!isEarlyChild && longRunOn) {
    orthoPenalty += 2;
    orthoNotes.push('phrase trop longue à découper');
  }
  if (!isEarlyChild && wordCount < 10) {
    orthoPenalty += 2;
    orthoNotes.push('trop peu de mots pour vérifier l’expression écrite');
  }

  // Soften slightly for Maternelle
  if (isEarlyChild) {
    orthoPenalty = Math.min(4, Math.floor(orthoPenalty * 0.6));
  }
  const orthographeScore = Math.max(4, Math.min(15, 15 - orthoPenalty));
  const orthographeReason =
    orthoNotes.length === 0
      ? isEarlyChild
        ? 'Expression claire et compréhensible pour le niveau maternelle.'
        : 'Phrases propres, ponctuées et sans faute de forme détectée (contrôle lexical de base).'
      : `Points à corriger : ${orthoNotes.join(', ')}.`;

  // 6. Présentation, structure & volume adapté à la classe (15 pts)
  const hasHeadingsOrBullets = /(^|\n)\s*(\d+[.)]|[-•*]|\b(I+|II+|III+|IV|V)[.)]|introduction|conclusion|recommandation)/i.test(clean);
  let presScore = 0;
  const presNotes: string[] = [];

  if (wordCount >= targetWords) {
    presScore += 8;
    presNotes.push(`volume complet (${wordCount} mots)`);
  } else if (wordCount >= minWords) {
    presScore += isEarlyChild ? 7 : 6;
    presNotes.push(`volume acceptable (${wordCount} mots, cible conseillée ≈ ${targetWords})`);
  } else if (wordCount >= Math.max(3, Math.floor(minWords * 0.6))) {
    presScore += 4;
    presNotes.push(`volume un peu court (${wordCount}/${minWords} mots min.)`);
  } else {
    presScore += 2;
    presNotes.push(`volume insuffisant (${wordCount}/${minWords} mots min.)`);
  }

  if (hasHeadingsOrBullets) {
    presScore += 7;
    presNotes.push('sections ou liste structurée');
  } else if (paragraphs.length >= 2) {
    presScore += 6;
    presNotes.push(`${paragraphs.length} paragraphes distincts`);
  } else if (sentences.length >= 2 || isEarlyChild) {
    presScore += isEarlyChild ? 6 : 4;
    presNotes.push(isEarlyChild ? 'présentation adaptée à la fiche' : 'bloc unique : ajoutez des paragraphes ou sous-titres');
  } else {
    presScore += 2;
    presNotes.push('une seule phrase sans mise en page');
  }
  const presentationScore = Math.max(3, Math.min(15, presScore));
  const presentationReason = presNotes.join(' · ') + '.';

  const criteria: RubricCriterionResult[] = [
    {
      key: 'action',
      label: schema.criteria[0].label,
      score: actionScore,
      maxScore: 20,
      met: actionScore >= 15,
      justification: actionReason,
    },
    {
      key: 'quantitatif',
      label: schema.criteria[1].label,
      score: quantScore,
      maxScore: 20,
      met: quantScore >= 15,
      justification: quantReason,
    },
    {
      key: 'conformite',
      label: schema.criteria[2].label,
      score: conformiteScore,
      maxScore: 15,
      met: conformiteScore >= 11,
      justification: conformiteReason,
    },
    {
      key: 'risque',
      label: schema.criteria[3].label,
      score: risqueScore,
      maxScore: 15,
      met: risqueScore >= 11,
      justification: risqueReason,
    },
    {
      key: 'orthographe',
      label: schema.criteria[4].label,
      score: orthographeScore,
      maxScore: 15,
      met: orthographeScore >= 11,
      justification: orthographeReason,
    },
    {
      key: 'presentation',
      label: schema.criteria[5].label,
      score: presentationScore,
      maxScore: 15,
      met: presentationScore >= 11,
      justification: presentationReason,
    },
  ];

  const thresholdPct = 75;
  const calc = buildRubricCalculationSummary(criteria, thresholdPct);
  const passed = calc.scorePct >= thresholdPct;
  const missingCriteria = criteria.filter((c) => !c.met).map((c) => c.label);
  const levelLabel = explicitLevelLabel || schema.levelLabel;

  const feedback = passed
    ? `Évaluation locale (${levelLabel}) : ${calc.totalScore}/${calc.totalMax} (${calc.scorePct}%). Le travail est validé car chaque critère atteint un niveau satisfaisant. Détail du calcul : ${calc.summary}.`
    : `Évaluation locale (${levelLabel}) : ${calc.totalScore}/${calc.totalMax} (${calc.scorePct}%, seuil requis ${thresholdPct}%). Points à renforcer : ${missingCriteria.join(', ')}.`;

  return {
    passed,
    scorePct: calc.scorePct,
    totalScore: calc.totalScore,
    totalMax: calc.totalMax,
    thresholdPct,
    levelLabel,
    gradingSource: 'local',
    calculationSummary: calc.summary,
    wordCount,
    rubricBreakdown: criteria,
    missingCriteria,
    feedback,
  };
}

