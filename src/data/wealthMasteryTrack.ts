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
      pillarTag: 'Maternelle 1 · Graine vs Bonbon',
      title: 'Ne pas manger sa dernière graine : protéger ce qui produit',
      coreConcept:
        'Dès 2 ans, l’esprit bâtisseur apprend une différence simple mais vitale : ce qui disparaît tout de suite (le bonbon mangé) contre ce qui reste et fabrique encore (la graine plantée, l’outil rangé).',
      capitalistRealityRule:
        'Dans la vie réelle, celui qui détruit ou gaspille ses outils reste dépendant des autres ; celui qui garde son outil intact peut créer demain.',
      concreteExample:
        'Si tu as 2 crayons : tu en utilises 1 pour dessiner et tu gardes le 2e intact dans la boîte. Tu ne casses pas la boîte qui protège les crayons.',
      patronActionMission:
        'Range d’abord ton outil de travail avant de jouer, et mets 1 objet de côté pour demain.',
    },
    prepTraining: {
      id: 'prep_stage_m1',
      title: 'Pré-entraînement guidé · Éveil & Réflexe Bâtisseur (Palier 1)',
      warmupBrief:
        'Avant ton stage d’éveil ou ton projet, entraîne-toi à reconnaître ce qui dure et ce qui disparaît, sans te précipiter.',
      drills: [
        {
          id: 'prep_m1_d1',
          phaseLabel: 'Guidé',
          question: 'Tu as 2 graines de maïs. Que fait le futur bâtisseur pour en avoir plus demain ?',
          options: [
            'Il plante 1 graine dans la terre et en garde 1',
            'Il jette les 2 graines par la fenêtre',
            'Il casse les graines avec une pierre',
            'Il oublie ses graines sous la pluie',
          ],
          correctIndex: 0,
          hint: 'Pense à ce qui pousse et donne plusieurs épis au lieu de disparaître.',
          explanation:
            'Planter et protéger une graine crée une nouvelle récolte : c’est le tout premier geste du capital productif.',
        },
        {
          id: 'prep_m1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu ranges 2 cubes bleus et 1 cube rouge dans ta boîte. Combien de cubes sont protégés ?',
          options: ['3 cubes', '1 cube', '5 cubes', '0 cube'],
          correctIndex: 0,
          hint: 'Compte 2 cubes puis ajoute encore 1 cube.',
          explanation: '2 + 1 = 3 cubes bien rangés et prêts pour la séance suivante.',
        },
        {
          id: 'prep_m1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Avant de montrer un geste ou un dessin au stage, que vérifies-tu d’abord ?',
          options: [
            'Que la lumière est bonne et l’objet propre face à moi',
            'Que le cahier est mouillé et déchiré',
            'Que personne ne peut voir la feuille',
            'Que les crayons sont perdus sous la table',
          ],
          correctIndex: 0,
          hint: 'Un bon travail doit toujours être clair, propre et visible.',
          explanation: 'Soigner la présentation de son travail crée la confiance dès le plus jeune âge.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m1',
        title: 'Inspecteur d’Atelier · La Boîte de Classe',
        documentType: 'Observation visuelle simple',
        context: 'Clique sur la ligne qui pose un problème dans la préparation de la table d’éveil :',
        lines: [
          {
            id: 'l1',
            label: 'Cahier de dessin',
            detail: 'Posé bien droit au milieu de la table',
            isAnomaly: false,
            diagnosticIfClicked: 'C’est correct : le cahier est bien placé et protégé.',
          },
          {
            id: 'l2',
            label: 'Boîte de 4 crayons',
            detail: 'Crayons laissés sans capuchon ni boîte par terre',
            isAnomaly: true,
            diagnosticIfClicked: 'Exact ! Des crayons par terre sans boîte se cassent et sèchent : on protège toujours ses outils.',
          },
          {
            id: 'l3',
            label: 'Éponge propre',
            detail: 'Rangée à côté du pot d’eau fermé',
            isAnomaly: false,
            diagnosticIfClicked: 'C’est correct : la table reste sèche et propre.',
          },
          {
            id: 'l4',
            label: 'Étiquette prénom',
            detail: 'Collée sur le coin du dossier',
            isAnomaly: false,
            diagnosticIfClicked: 'C’est correct : le dossier est identifié clairement.',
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
      pillarTag: 'Maternelle 2 · Ordre & Valeur d’usage',
      title: 'Produire un résultat utile avant de réclamer une récompense',
      coreConcept:
        'La valeur naît quand ton geste aide vraiment quelqu’un ou améliore un objet : ranger, réparer, compter juste sans erreur.',
      capitalistRealityRule:
        'Dans le monde réel, personne ne paie longtemps pour un travail bâclé : la fiabilité répétée crée ta réputation.',
      concreteExample:
        'Vérifier que les 5 images sont dans l’ordre avant de remettre ton plateau, c’est garantir la qualité de ce que tu livres.',
      patronActionMission:
        'Vérifie deux fois ton travail avant de dire « j’ai fini ».',
    },
    prepTraining: {
      id: 'prep_stage_m2',
      title: 'Pré-entraînement guidé · Observation & Fiabilité (Palier 2)',
      warmupBrief:
        'Avant ton stage d’observation du milieu, exerce-toi à vérifier l’ordre logique et le soin d’une consigne.',
      drills: [
        {
          id: 'prep_m2_d1',
          phaseLabel: 'Guidé',
          question: 'Un camarade te prête 3 billes et tu dois les rendre à la fin de l’atelier. Que fais-tu ?',
          options: [
            'Je garde les 3 billes en sécurité et je les rends toutes les 3',
            'Je perds une bille et je dis rien',
            'Je cache les billes dans le jardin',
            'Je casse une bille pour voir dedans',
          ],
          correctIndex: 0,
          hint: 'Rendre exactement ce qui a été confié bâtit la confiance.',
          explanation: 'Tenir sa parole sur de petits objets prépare la confiance des futurs partenaires.',
        },
        {
          id: 'prep_m2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Il faut 4 perles pour un bracelet. Tu en as déjà 2. Combien en manque-t-il ?',
          options: ['2 perles', '4 perles', '6 perles', '1 perle'],
          correctIndex: 0,
          hint: 'De 2 pour arriver à 4, combien ajoutes-tu ?',
          explanation: '2 + 2 = 4 perles : tu sais repérer exactement ce qu’il manque pour finir une commande.',
        },
        {
          id: 'prep_m2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Pourquoi faut-il vérifier son comptage avant de donner la réponse ?',
          options: [
            'Pour éviter une erreur qui ferait perdre confiance au groupe',
            'Pour perdre du temps exprès',
            'Pour oublier la consigne',
            'Parce que compter ne sert à rien',
          ],
          correctIndex: 0,
          hint: 'Un vrai bâtisseur vérifie ses chiffres avant de livrer.',
          explanation: 'L’autocontrôle distingue le travail sérieux du hasard.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m2',
        title: 'Inspecteur d’Atelier · Livraison de Plateau',
        documentType: 'Contrôle qualité maternelle',
        context: 'Clique sur la ligne où il manque quelque chose avant de rendre le plateau :',
        lines: [
          {
            id: 'l1',
            label: 'Commande demandée',
            detail: '4 jetons verts propres pour l’activité',
            isAnomaly: false,
            diagnosticIfClicked: 'La commande est claire : 4 jetons verts.',
          },
          {
            id: 'l2',
            label: 'Plateau préparé',
            detail: 'Contient seulement 3 jetons verts sur les 4 demandés',
            isAnomaly: true,
            diagnosticIfClicked: 'Bien vu ! Il manque 1 jeton pour honorer la commande complète (3 sur 4).',
          },
          {
            id: 'l3',
            label: 'Boîte de rangement',
            detail: 'Couvercle fermé et rangé sur l’étagère',
            isAnomaly: false,
            diagnosticIfClicked: 'C’est conforme : la boîte est bien rangée.',
          },
          {
            id: 'l4',
            label: 'Mains de l’élève',
            detail: 'Lavées et sèches avant de manipuler le cahier',
            isAnomaly: false,
            diagnosticIfClicked: 'C’est conforme : hygiène et soin respectés.',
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
      pillarTag: 'Maternelle 3 · Échange Honnête & Partage',
      title: 'Créer quelque chose que quelqu’un souhaite volontairement échanger',
      coreConcept:
        'Un échange juste rend les deux personnes contentes : chacun donne quelque chose qu’il a préparé avec soin contre quelque chose dont il a besoin.',
      capitalistRealityRule:
        'La richesse durable ne vient pas de prendre de force, mais de résoudre un besoin réel mieux que les autres.',
      concreteExample:
        'Si tu fabriques un marque-page propre et solide, un ami accepte volontiers de l’échanger contre 2 crayons de couleur.',
      patronActionMission:
        'Identifie ce que tu sais déjà faire proprement pour aider la classe.',
    },
    prepTraining: {
      id: 'prep_stage_m3',
      title: 'Pré-entraînement guidé · Tri Logique & Échange Juste (Palier 3)',
      warmupBrief:
        'Prépare ton stage pré-élémentaire en triant les éléments utiles et en vérifiant les échanges simples.',
      drills: [
        {
          id: 'prep_m3_d1',
          phaseLabel: 'Guidé',
          question: 'Qu’est-ce qui rend un échange juste entre deux camarades ?',
          options: [
            'Les deux comprennent ce qu’ils donnent et reçoivent librement',
            'L’un cache un objet cassé sous le papier',
            'On prend sans demander la permission',
            'On promet un dessin qu’on ne fait jamais',
          ],
          correctIndex: 0,
          hint: 'Un échange durable repose sur la transparence et le respect.',
          explanation: 'La transparence protège les échanges et fidélise tout partenaire.',
        },
        {
          id: 'prep_m3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu as 6 images. Tu en mets 2 dans un album et 2 dans une enveloppe. Combien reste-t-il sur la table ?',
          options: ['2 images', '4 images', '6 images', '0 image'],
          correctIndex: 0,
          hint: '6 moins 2 moins 2 = ?',
          explanation: '6 - 2 - 2 = 2 images restantes : tu sais suivre un petit stock sans perte.',
        },
        {
          id: 'prep_m3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Si tu dois trier 8 formes par couleur, quelle erreur éviter absolument ?',
          options: [
            'Mélanger deux couleurs dans le même panier sans relire la règle',
            'Compter chaque panier à la fin',
            'Poser les formes à plat',
            'Vérifier les bords de chaque pièce',
          ],
          correctIndex: 0,
          hint: 'Le contrôle final garantit le zéro défaut.',
          explanation: 'Un tri rigoureux évite les retours et erreurs de livraison.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m3',
        title: 'Inspecteur de Tri · Mini-Stock de Classe',
        documentType: 'Fiche de tri visuel',
        context: 'Clique sur la ligne qui contient une erreur de tri ou d’échange :',
        lines: [
          {
            id: 'l1',
            label: 'Panier Rouge',
            detail: '3 triangles rouges bien entiers',
            isAnomaly: false,
            diagnosticIfClicked: 'Correct : tous les objets sont rouges et intacts.',
          },
          {
            id: 'l2',
            label: 'Panier Bleu',
            detail: '2 ronds bleus + 1 carré jaune glissé dedans',
            isAnomaly: true,
            diagnosticIfClicked: 'Exact ! Un carré jaune s’est glissé dans le panier bleu : il faut corriger le tri avant validation.',
          },
          {
            id: 'l3',
            label: 'Total compté',
            detail: 'Vérifié à voix haute avant remise',
            isAnomaly: false,
            diagnosticIfClicked: 'Correct : la vérification finale est faite.',
          },
          {
            id: 'l4',
            label: 'Cahier d’éveil',
            detail: 'Fermé et rangé dans le cartable',
            isAnomaly: false,
            diagnosticIfClicked: 'Correct : matériel protégé.',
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
      pillarTag: 'Primaire 1 · Épargne de Réinvestissement',
      title: 'Séparer l’argent qui sert à travailler de la tirelire de plaisir',
      coreConcept:
        'Un futur patron ne mélange jamais tout dans une seule poche : une part rachète les fournitures (caisse de travail), une part sécurise les imprévus, et une petite part récompense l’effort.',
      capitalistRealityRule:
        'Celui qui dépense 100 % de ce qu’il gagne dès qu’il le reçoit redevient pauvre dès le lendemain matin.',
      concreteExample:
        'Sur 1 000 FC reçus après un service, tu bloques 600 FC pour racheter le matériel, 200 FC en réserve de sécurité et 200 FC pour toi.',
      patronActionMission:
        'Trace toujours deux colonnes sur ton brouillon : « Pour continuer à produire » et « Dépense personnelle ».',
    },
    prepTraining: {
      id: 'prep_stage_p1',
      title: 'Pré-entraînement guidé · Monnaie & Règles Civiques (Palier 4)',
      warmupBrief:
        'Avant d’aborder le stage d’observation civique, exerce-toi à rendre la monnaie exacte et à protéger une petite caisse.',
      drills: [
        {
          id: 'prep_p1_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi séparer la boîte « matériel de travail » de la tirelire personnelle ?',
          options: [
            'Pour pouvoir racheter du matériel demain sans tomber en panne de stock',
            'Pour cacher qu’on a travaillé',
            'Pour dépenser deux fois plus vite',
            'Pour oublier combien on a gagné',
          ],
          correctIndex: 0,
          hint: 'Sans argent de réapprovisionnement, l’activité s’arrête net.',
          explanation: 'La séparation des caisses est la règle n°1 de survie de tout entrepreneur.',
        },
        {
          id: 'prep_p1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Un cahier coûte 1 500 FC. Le client donne un billet de 2 000 FC. Combien lui rends-tu ?',
          options: ['500 FC', '1 500 FC', '3 500 FC', '250 FC'],
          correctIndex: 0,
          hint: 'Calcule 2 000 - 1 500.',
          explanation: '2 000 - 1 500 = 500 FC : rendre la monnaie exacte protège ta caisse et ton client.',
        },
        {
          id: 'prep_p1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Que dois-tu noter à chaque fois qu’un franc entre ou sort de la caisse de classe ?',
          options: [
            'La date, la somme et le motif exact sur le cahier de caisse',
            'Rien du tout, la mémoire suffit toujours',
            'Seulement les grosses sommes',
            'Un nombre au hasard le soir',
          ],
          correctIndex: 0,
          hint: 'Les écrits protègent contre les oublis et contestations.',
          explanation: 'Tout ce qui n’est pas écrit se perd ou crée des conflits.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p1',
        title: 'Inspecteur de Caisse · Carnet de Classe',
        documentType: 'Mini-journal de caisse',
        context: 'Clique sur la ligne qui provoque une erreur dans la caisse du jour :',
        lines: [
          {
            id: 'l1',
            label: 'Caisse du matin',
            detail: '5 000 FC comptés au départ',
            isAnomaly: false,
            diagnosticIfClicked: 'Point de départ exact.',
          },
          {
            id: 'l2',
            label: 'Vente de 2 stylos',
            detail: '+1 000 FC encaissés et notés',
            isAnomaly: false,
            diagnosticIfClicked: 'Correct : 5 000 + 1 000 = 6 000 FC.',
          },
          {
            id: 'l3',
            label: 'Achat bonbons personnels dans la caisse',
            detail: '-1 000 FC pris sans justificatif ni remplacement',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie détectée ! Prendre dans la caisse de travail pour des bonbons mélange les poches et détruit le capital.',
          },
          {
            id: 'l4',
            label: 'Comptage du soir',
            detail: 'Vérification pièce par pièce à 16h',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne pratique de contrôle.',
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
      pillarTag: 'Primaire 2 · Prix de Revient & Marge',
      title: 'Ne jamais vendre à perte : calculer tout ce qu’un produit a coûté',
      coreConcept:
        'Beaucoup croient gagner de l’argent parce qu’ils encaissent des billets, alors qu’ils oublient le transport, les pertes ou le sachet. Le vrai gain = Prix de vente − Tous les coûts.',
      capitalistRealityRule:
        'Dans un marché concurrentiel, brader son prix sans connaître son coût de revient mène droit à la faillite silencieuse.',
      concreteExample:
        'Si 10 jus achetés 500 FC pièce + 1 000 FC de transport coûtent 6 000 FC au total, chaque jus coûte 600 FC. Vendre à 550 FC fait perdre 50 FC par bouteille !',
      patronActionMission:
        'Avant de fixer un prix, additionne achat + transport + emballage + perte estimée.',
    },
    prepTraining: {
      id: 'prep_stage_p2',
      title: 'Pré-entraînement guidé · Mini-Coopérative & Prix de Revient (Palier 5)',
      warmupBrief:
        'Avant le stage de mini-coopérative, entraîne-toi à additionner tous les coûts cachés avant de fixer un prix.',
      drills: [
        {
          id: 'prep_p2_d1',
          phaseLabel: 'Guidé',
          question: 'Quel coût oublie-t-on souvent quand on calcule le coût réel d’un achat au marché ?',
          options: [
            'Le transport, les sachets et les produits abîmés',
            'La couleur de la porte du magasin',
            'Le prénom du chauffeur',
            'L’heure du lever du soleil',
          ],
          correctIndex: 0,
          hint: 'Tout frais payé pour amener et vendre le produit fait partie du coût de revient.',
          explanation: 'Le coût de revient inclut achat + transport + emballage + casse.',
        },
        {
          id: 'prep_p2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu achètes 10 cahiers à 400 FC chacun et tu paies 1 000 FC de transport. Quel est le coût de revient d’1 cahier ?',
          options: ['500 FC', '400 FC', '1 400 FC', '300 FC'],
          correctIndex: 0,
          hint: 'Total = (10 × 400) + 1 000 = 5 000 FC, puis divise par 10.',
          explanation: '5 000 FC ÷ 10 cahiers = 500 FC par cahier. Il faut vendre au-dessus de 500 FC pour dégager une marge.',
        },
        {
          id: 'prep_p2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un concurrent vend à 450 FC le même cahier qui te coûte 500 FC. Quelle réaction est intelligente ?',
          options: [
            'Ne pas vendre à perte ; ajouter de la valeur (étiquette, pack, qualité) ou trouver un meilleur fournisseur',
            'Vendre aussi à 450 FC pour perdre 50 FC à chaque vente',
            'Fermer le cahier de comptes pour ne pas voir la perte',
            'Donner les cahiers gratuitement toute la semaine',
          ],
          correctIndex: 0,
          hint: 'On ne suit jamais un concurrent qui vend sous le coût de revient.',
          explanation: 'Protéger sa marge unitaire évite de travailler à perte.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p2',
        title: 'Inspecteur Coopérative · Fiche de Prix',
        documentType: 'Calcul de coût de revient',
        context: 'Clique sur la ligne qui crée une perte cachée pour la mini-coopérative :',
        lines: [
          {
            id: 'l1',
            label: 'Achat 20 paquets de mouchoirs',
            detail: '20 × 300 FC = 6 000 FC',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul d’achat juste.',
          },
          {
            id: 'l2',
            label: 'Frais de taxi pour livraison',
            detail: '2 000 FC payés pour transporter le carton',
            isAnomaly: false,
            diagnosticIfClicked: 'Le coût total passe bien à 8 000 FC soit 400 FC/paquet.',
          },
          {
            id: 'l3',
            label: 'Prix de vente affiché',
            detail: '350 FC par paquet (« pour vendre plus vite »)',
            isAnomaly: true,
            diagnosticIfClicked: 'Piège repéré ! Chaque paquet coûte 400 FC (8 000 ÷ 20). Vendre à 350 FC fait perdre 50 FC par paquet vendu !',
          },
          {
            id: 'l4',
            label: 'Reçu fournisseur',
            detail: 'Numéroté et agrafé au cahier de la coopérative',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne conservation de pièce justificative.',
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
      title: 'Réinvestir le profit pour multiplier sa capacité sans tout dépenser',
      coreConcept:
        'Lorsqu’un profit est réinvesti dans un meilleur outil ou plus de stock rentable, le revenu suivant grandit vite. C’est la boucle de croissance composée.',
      capitalistRealityRule:
        'Dans un monde capitaliste, la différence entre celui qui stagne et celui qui bâtit vient de ce qu’il réinvestit au lieu de consommer.',
      concreteExample:
        'Avec 4 000 FC de bénéfice, acheter 1 matériel qui te permet de servir 2 fois plus vite te rapporte beaucoup plus dès le mois suivant.',
      patronActionMission:
        'Prévois dans tout budget d’atelier au moins 30 % du surplus réinvesti dans la capacité ou la qualité.',
    },
    prepTraining: {
      id: 'prep_stage_p3',
      title: 'Pré-entraînement guidé · Budget d’Atelier & Réinvestissement (Palier 6)',
      warmupBrief:
        'Avant le stage de budget et mesures, entraîne-toi à arbitrer entre dépense immédiate et réinvestissement rentable.',
      drills: [
        {
          id: 'prep_p3_d1',
          phaseLabel: 'Guidé',
          question: 'Quelle utilisation d’un bénéfice de 10 000 FC augmente ton revenu des mois suivants ?',
          options: [
            'Acheter un outil plus fiable qui double la production de qualité',
            'Tout dépenser en friandises le jour même',
            'Laisser des factures fournisseurs impayées',
            'Acheter des objets cassés sans utilité',
          ],
          correctIndex: 0,
          hint: 'Un actif productif génère de nouveaux revenus plusieurs fois.',
          explanation: 'Investir dans la productivité transforme un profit ponctuel en flux durable.',
        },
        {
          id: 'prep_p3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Tu as 12 000 FC de bénéfice net. Tu réinvestis 50 %, mets 25 % en réserve et prends 25 %. Combien réinvestis-tu ?',
          options: ['6 000 FC', '3 000 FC', '4 000 FC', '9 000 FC'],
          correctIndex: 0,
          hint: '50 % signifie exactement la moitié.',
          explanation: '50 % de 12 000 FC = 6 000 FC réinvestis, 3 000 FC en réserve, 3 000 FC disponibles.',
        },
        {
          id: 'prep_p3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un fournisseur livre 10 articles dont 2 sont abîmés. Que fais-tu avant de signer le bon ?',
          options: [
            'Je signale immédiatement les 2 articles abîmés par écrit avant de payer le solde',
            'Je signe « conforme » et je me plains la semaine suivante sans preuve',
            'Je vends les articles abîmés au prix fort',
            'Je jette le bon de livraison',
          ],
          correctIndex: 0,
          hint: 'La réserve écrite au moment de la réception protège ton budget.',
          explanation: 'Toujours contrôler physiquement avant de signer ou de décaisser.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_p3',
        title: 'Inspecteur d’Atelier · Budget Prévisionnel',
        documentType: 'Tableau de répartition',
        context: 'Clique sur la ligne dont le calcul ou la règle budgétaire est faux :',
        lines: [
          {
            id: 'l1',
            label: 'Recettes prévues',
            detail: '20 unités vendues × 1 000 FC = 20 000 FC',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul exact : 20 × 1 000 = 20 000 FC.',
          },
          {
            id: 'l2',
            label: 'Achats & Frais directs',
            detail: '12 000 FC justifiés par devis',
            isAnomaly: false,
            diagnosticIfClicked: 'Cohérent.',
          },
          {
            id: 'l3',
            label: 'Réserve de sécurité oubliée',
            detail: '0 FC prévu pour la casse alors que le transport est risqué',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie détectée ! Un budget sans marge de sécurité pour imprévus expose toute l’équipe à un arrêt brutal.',
          },
          {
            id: 'l4',
            label: 'Résultat net estimé',
            detail: '8 000 FC avant imprévus',
            isAnomaly: false,
            diagnosticIfClicked: 'Soustraction exacte (20 000 − 12 000).',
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
      title: 'Ne jamais confondre l’argent qui passe dans la caisse et la richesse créée',
      coreConcept:
        'Une boutique qui encaisse 10 000 000 FC par mois avec 9 950 000 FC de coûts gagne moins qu’un atelier discret qui encaisse 2 000 000 FC avec 40 % de marge nette.',
      capitalistRealityRule:
        'Le marché récompense le profit net disponible et la trésorerie réelle, pas le volume d’apparence ni le bruit.',
      concreteExample:
        'Compare deux vendeurs : A vend 5 000 000 FC avec 3 % de marge nette (150 000 FC) ; B vend 1 500 000 FC avec 25 % de marge nette (375 000 FC). B s’enrichit 2,5 fois plus vite !',
      patronActionMission:
        'Exige de connaître le pourcentage de marge nette sur chaque activité avant d’y consacrer ton temps.',
    },
    prepTraining: {
      id: 'prep_stage_s1',
      title: 'Pré-entraînement guidé · Observation PME & Marges (Palier 7)',
      warmupBrief:
        'Avant ton observation en PME, entraîne-toi à distinguer chiffre d’affaires, marge brute et charges fixes.',
      drills: [
        {
          id: 'prep_s1_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi une entreprise avec un énorme chiffre d’affaires peut-elle quand même s’appauvrir ?',
          options: [
            'Parce que ses charges d’achat, loyers, pertes et salaires dépassent ses recettes',
            'Parce qu’elle a trop de clients solvables',
            'Parce que ses factures sont archivées par date',
            'Parce qu’elle garde de la trésorerie en banque',
          ],
          correctIndex: 0,
          hint: 'Le chiffre d’affaires ne dit rien sans le total des coûts.',
          explanation: 'CA − Coûts totaux = Résultat réel. Vendre beaucoup à marge négative accélère la chute.',
        },
        {
          id: 'prep_s1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'CA = 4 000 000 FC. Coût des ventes = 2 600 000 FC. Loyers et salaires = 900 000 FC. Quel est le résultat net ?',
          options: ['500 000 FC', '1 400 000 FC', '1 700 000 FC', '3 100 000 FC'],
          correctIndex: 0,
          hint: '4 000 000 − 2 600 000 − 900 000 = ?',
          explanation: 'Marge brute = 1 400 000 FC, moins 900 000 FC de charges fixes = 500 000 FC de résultat net (12,5 %).',
        },
        {
          id: 'prep_s1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'En PME, que surveiller dès l’ouverture d’un atelier de vente ?',
          options: [
            'L’écart entre le stock théorique sur fiche et le stock physique sur étagère',
            'Uniquement la couleur des rideaux',
            'Le nombre de messages sur les réseaux sans ventes',
            'L’âge du bâtiment voisin',
          ],
          correctIndex: 0,
          hint: 'La démarque inconnue (vol, casse, erreur) ronge silencieusement la marge.',
          explanation: 'Le contrôle inventaire physique/théorique protège le capital circulant.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s1',
        title: 'Inspecteur PME · Compte d’Atelier Mensuel',
        documentType: 'Relevé d’activité PME',
        context: 'Clique sur la ligne qui révèle une faille de gestion ou de calcul :',
        lines: [
          {
            id: 'l1',
            label: 'Chiffre d’affaires déclaré',
            detail: '3 000 000 FC encaissés au comptoir',
            isAnomaly: false,
            diagnosticIfClicked: 'Montant cohérent.',
          },
          {
            id: 'l2',
            label: 'Coût d’achat marchandises',
            detail: '2 100 000 FC selon factures d’entrée',
            isAnomaly: false,
            diagnosticIfClicked: 'Marge commerciale brute = 900 000 FC.',
          },
          {
            id: 'l3',
            label: 'Résultat annoncé par le gérant',
            detail: '« J’ai gagné 3 000 000 FC ce mois-ci ! » (confond CA et bénéfice)',
            isAnomaly: true,
            diagnosticIfClicked: 'Erreur majeure repérée ! Le gérant confond Chiffre d’Affaires (3 000 000 FC) et Résultat après coûts (≤ 900 000 FC avant loyer/salaires).',
          },
          {
            id: 'l4',
            label: 'Inventaire physique fin de mois',
            detail: 'Contrôlé le 30 du mois à 18h',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne discipline d’inventaire.',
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
      pillarTag: 'Secondaire 2 · Contrats, Preuves & BFR',
      title: 'Ne jamais livrer sur simple parole et éviter le piège du stock dormant',
      coreConcept:
        'Un stock qui dort dans un dépôt immobilise ton argent ; une livraison sans bon signé ni acompte transforme ton capital en créance risquée.',
      capitalistRealityRule:
        'Dans la réalité des affaires, les beaux sourires ne paient pas une facture contestée : seul l’écrit signé (devis, bon de commande, bordereau de livraison) protège ton cash.',
      concreteExample:
        'Exiger 50 % d’acompte à la commande et un bordereau signé à la livraison réduit de moitié le risque d’impayé.',
      patronActionMission:
        'Vérifie systématiquement la rotation des stocks et exige la traçabilité écrite de chaque transaction.',
    },
    prepTraining: {
      id: 'prep_stage_s2',
      title: 'Pré-entraînement guidé · Facturation, TVA 16 % & Stocks (Palier 8)',
      warmupBrief:
        'Avant le stage commercial, maîtrise le calcul HT/TVA/TTC (16 % RDC) et la détection des anomalies sur facture.',
      drills: [
        {
          id: 'prep_s2_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi l’argent bloqué en stock invendu met-il l’entreprise en danger ?',
          options: [
            'Cet argent ne peut plus payer les salaires, fournisseurs ni nouveaux produits qui tournent vite',
            'Parce que les clients n’aiment pas les entrepôts propres',
            'Parce que le stock augmente automatiquement la trésorerie',
            'Parce que la TVA disparaît sur les vieux stocks',
          ],
          correctIndex: 0,
          hint: 'Stock dormant = trésorerie gelée + risque d’obsolescence.',
          explanation: 'Optimiser la rotation des stocks libère du cash vital.',
        },
        {
          id: 'prep_s2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Une prestation est facturée 500 000 FC HT avec TVA RDC à 16 %. Quel est le montant TTC ?',
          options: ['580 000 FC', '516 000 FC', '420 000 FC', '600 000 FC'],
          correctIndex: 0,
          hint: 'TVA = 500 000 × 0,16 = 80 000 FC.',
          explanation: '500 000 + 80 000 = 580 000 FC TTC. Note : les 80 000 FC appartiennent au Trésor (DGI), jamais à ta marge !',
        },
        {
          id: 'prep_s2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un client veut prendre à crédit pour 1 500 000 FC sans bon de commande ni acompte. Quelle posture protège l’entreprise ?',
          options: [
            'Exiger bon de commande signé, pièce d’identité/RCCM et acompte préalable avant livraison',
            'Livrer tout de suite sur promesse verbale',
            'Écrire le montant au crayon sur un bout de carton',
            'Ne pas émettre de facture pour aller plus vite',
          ],
          correctIndex: 0,
          hint: 'La rigueur contractuelle prévient 90 % des impayés.',
          explanation: 'Sans pièce signée, le recouvrement devient quasi impossible.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s2',
        title: 'Inspecteur Commercial · Facture Client RDC',
        documentType: 'Facture normalisée SYSCOHADA',
        context: 'Clique sur la ligne qui comporte une erreur mathématique ou fiscale :',
        lines: [
          {
            id: 'l1',
            label: 'Identification vendeur',
            detail: 'RCCM, Id. Nat. et NIF DGI mentionnés en en-tête',
            isAnomaly: false,
            diagnosticIfClicked: 'Mentions légales conformes.',
          },
          {
            id: 'l2',
            label: 'Base Hors Taxes (HT)',
            detail: '100 unités × 10 000 FC = 1 000 000 FC HT',
            isAnomaly: false,
            diagnosticIfClicked: 'Sous-total HT exact.',
          },
          {
            id: 'l3',
            label: 'TVA collectée (16 %) calculée sur facture',
            detail: '100 000 FC (calculée à 10 % au lieu de 16 %) · Total TTC : 1 100 000 FC',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie fiscale repérée ! En RDC, la TVA légale (Ord.-loi 10/001) est de 16 %, soit 160 000 FC (Total TTC = 1 160 000 FC). Sous-facturer à 10 % expose à un redressement DGI.',
          },
          {
            id: 'l4',
            label: 'Condition de règlement',
            detail: '50 % à la commande, 50 % à la livraison contre bordereau signé',
            isAnomaly: false,
            diagnosticIfClicked: 'Excellente protection du cash client.',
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
      pillarTag: 'Secondaire 3 · Dette Productive vs Dette Toxique',
      title: 'Ne jamais s’endetter pour consommer ; emprunter seulement si le rendement dépasse le coût',
      coreConcept:
        'Une dette à 24 % d’intérêt pour acheter un bien de luxe t’appauvrit chaque jour ; une dette maîtrisée pour financer un actif qui rapporte 45 % avec un cash-flow garanti accélère ta croissance.',
      capitalistRealityRule:
        'Les banquiers financent volontiers ceux qui prouvent leurs flux et n’en ont pas désespérément besoin ; ils pénalisent ceux qui empruntent pour boucher des pertes.',
      concreteExample:
        'Emprunter 2 000 000 FC à 18 %/an pour une machine qui génère 400 000 FC de marge nette mensuelle est productif. Emprunter pour un téléphone diminue ton patrimoine.',
      patronActionMission:
        'Exige toujours un plan de remboursement appuyé sur des encaissements déjà sécurisés + marge fiscale DGI intégrée.',
    },
    prepTraining: {
      id: 'prep_stage_s3',
      title: 'Pré-entraînement guidé · Rentabilité PME & Conformité DGI (Palier 9)',
      warmupBrief:
        'Avant ton stage d’immersion PME, vérifie ta maîtrise des déclarations TVA/IBP et de l’arbitrage crédit.',
      drills: [
        {
          id: 'prep_s3_d1',
          phaseLabel: 'Guidé',
          question: 'Quelle dette est dite « toxique » pour un jeune entrepreneur ?',
          options: [
            'Un crédit à taux élevé utilisé pour des dépenses personnelles ou pour couvrir des pertes sans modèle rentable',
            'Un crédit fournisseur sans intérêt de 30 jours sur stock très demandé',
            'Un crédit d’équipement dont le flux net couvre 3 fois la mensualité',
            'Une avance client sur contrat ferme',
          ],
          correctIndex: 0,
          hint: 'Une dette sans actif rentable en face détruit les capitaux propres.',
          explanation: 'La dette doit financer un rendement supérieur à son taux d’intérêt, jamais un train de vie.',
        },
        {
          id: 'prep_s3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'TVA collectée sur ventes = 1 600 000 FC. TVA déductible sur achats conformes = 1 120 000 FC. Quelle TVA nette reverser à la DGI ?',
          options: ['480 000 FC', '2 720 000 FC', '1 600 000 FC', '320 000 FC'],
          correctIndex: 0,
          hint: 'TVA nette à payer = TVA collectée − TVA déductible.',
          explanation: '1 600 000 − 1 120 000 = 480 000 FC à déclarer et reverser dans les délais légaux.',
        },
        {
          id: 'prep_s3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Pourquoi faut-il provisionner chaque mois l’impôt (IBP / impôt minimum) dans un compte à part ?',
          options: [
            'Pour éviter de croire que la trésorerie brute est libre et subir des pénalités DGI',
            'Parce que l’impôt est remboursé automatiquement chaque vendredi',
            'Pour augmenter artificiellement le salaire du gérant',
            'Pour éviter de tenir un bilan SYSCOHADA',
          ],
          correctIndex: 0,
          hint: 'Les pénalités et majorations fiscales détruisent rapidement une PME.',
          explanation: 'Provisionner la fiscalité évite les chocs de trésorerie lors des échéances DGI.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_s3',
        title: 'Inspecteur PME · Déclaration Fiscale & Crédit',
        documentType: 'Synthèse fiscale mensuelle',
        context: 'Clique sur la ligne qui expose la PME à un redressement DGI immédiat :',
        lines: [
          {
            id: 'l1',
            label: 'TVA collectée du mois',
            detail: '2 400 000 FC sur 15 000 000 FC HT de ventes',
            isAnomaly: false,
            diagnosticIfClicked: '15 000 000 × 16 % = 2 400 000 FC exact.',
          },
          {
            id: 'l2',
            label: 'TVA déductible réclamée',
            detail: '800 000 FC basés sur de simples tickets manuscrits sans NIF fournisseur',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie critique ! En fiscalité RDC, la TVA n’est déductible que sur facture régulière comportant le NIF du fournisseur et liée à l’exploitation.',
          },
          {
            id: 'l3',
            label: 'Cotisations CNSS salariés',
            detail: 'Calculées sur salaires bruts et déclarées à échéance',
            isAnomaly: false,
            diagnosticIfClicked: 'Conforme aux obligations sociales.',
          },
          {
            id: 'l4',
            label: 'Journal de banque',
            detail: 'Rapproché avec le relevé bancaire du mois',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne gouvernance financière.',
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
      pillarTag: 'Année Préparatoire · Systèmes & Pouvoir de Négociation',
      title: 'Construire un système reproductible au lieu de rester prisonnier d’un emploi déguisé',
      coreConcept:
        'Beaucoup de travailleurs indépendants s’épuisent parce que tout dépend de leur présence physique. Devenir son propre patron exige de documenter des procédures (SOP), un pipeline d’acquisition client et une délégation contrôlée.',
      capitalistRealityRule:
        'Si ton entreprise s’arrête dès que tu es malade 7 jours, tu ne possèdes pas une entreprise : tu possèdes un emploi pénible sans congés payés.',
      concreteExample:
        'Formaliser une fiche de contrôle qualité en 5 points + un tarif standardisé permet à un collaborateur formé de délivrer la même excellence sans toi.',
      patronActionMission:
        'Modélise toujours 3 variables avant d’agir : Coût d’acquisition client, Marge sur contribution, et Temps humain requis par unité.',
    },
    prepTraining: {
      id: 'prep_stage_u0',
      title: 'Pré-entraînement guidé · Étude de Marché & Cas Commercial (Palier 10)',
      warmupBrief:
        'Avant le stage d’Année Préparatoire, entraîne-toi à évaluer la taille réelle d’un marché solvable et le point mort.',
      drills: [
        {
          id: 'prep_u0_d1',
          phaseLabel: 'Guidé',
          question: 'Quelle différence sépare un véritable système entrepreneurial d’un auto-emploi fragile ?',
          options: [
            'Des processus écrits (SOP), des indicateurs suivis et une équipe capable de produire sans présence permanente du fondateur',
            'Un logo cher sur les cartes de visite',
            'Travailler 16 heures par jour sans aucun tableau de bord',
            'Refuser d’écrire les prix à l’avance',
          ],
          correctIndex: 0,
          hint: 'Un actif d’entreprise repose sur des processus reproductibles.',
          explanation: 'Standardiser et contrôler libère le dirigeant pour la stratégie et la croissance.',
        },
        {
          id: 'prep_u0_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Charges fixes mensuelles = 1 800 USD. Prix unitaire = 100 USD, coût variable unitaire = 40 USD. Combien d’unités faut-il vendre pour atteindre le point mort ?',
          options: ['30 unités', '18 unités', '45 unités', '60 unités'],
          correctIndex: 0,
          hint: 'Marge sur coût variable unitaire = 100 − 40 = 60 USD. Divise 1 800 par 60.',
          explanation: '1 800 ÷ (100 − 40) = 30 unités. En dessous de 30 ventes, l’activité perd de l’argent.',
        },
        {
          id: 'prep_u0_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Dans une étude de marché, quelle donnée est trompeuse ?',
          options: [
            'Compter toute la population d’une ville comme « clients prêts à payer » sans vérifier le pouvoir d’achat réel',
            'Tester l’offre auprès de 20 vrais acheteurs avec bon de commande',
            'Mesurer la fréquence de réachat et le prix acceptable',
            'Identifier les barrières réglementaires à l’entrée',
          ],
          correctIndex: 0,
          hint: 'Le marché adressable solvable (SOM) compte bien plus que les rêves théoriques.',
          explanation: 'Seul le client solvable ayant un besoin urgent achète réellement.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u0',
        title: 'Inspecteur Étude de Marché · Note de Lancement',
        documentType: 'Avant-projet commercial',
        context: 'Clique sur l’hypothèse dangereuse qui fausserait tout le business plan :',
        lines: [
          {
            id: 'l1',
            label: 'Cible B2B identifiée',
            detail: '120 PME logistiques à Kinshasa ayant déjà externalisé leur maintenance',
            isAnomaly: false,
            diagnosticIfClicked: 'Segment clair et mesurable.',
          },
          {
            id: 'l2',
            label: 'Hypothèse de part de marché mois 1',
            detail: '« On va capter 80 % du marché dès le 1er mois sans force commerciale ni budget prospection »',
            isAnomaly: true,
            diagnosticIfClicked: 'Biais d’optimisme fatal ! Sans force commerciale ni coût d’acquisition budgété, viser 80 % au mois 1 ruine les prévisions de trésorerie.',
          },
          {
            id: 'l3',
            label: 'Calcul du point mort',
            detail: 'Basé sur coûts fixes loyer + salaires + énergie divisés par MCV unitaire',
            isAnomaly: false,
            diagnosticIfClicked: 'Formule de seuil de rentabilité exacte.',
          },
          {
            id: 'l4',
            label: 'Test pilote',
            detail: '3 contrats pilotes signés avant investissement lourd',
            isAnomaly: false,
            diagnosticIfClicked: 'Approche prudente et validée par le terrain.',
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
      pillarTag: 'Licence 1 · Cash Conversion Cycle & BFR Négatif',
      title: 'Se faire financer sa croissance par ses clients et fournisseurs (BFR négatif)',
      coreConcept:
        'Les grands patrons comprennent que la croissance trop rapide tue les PME à BFR positif : plus vous vendez à crédit, plus votre banque se vide. L’architecture idéale encaisse comptant (ou par abonnement) et paie ses fournisseurs à 45–60 jours.',
      capitalistRealityRule:
        'La trésorerie est l’oxygène immédiat : une société rentable sur le papier mais à BFR non financé meurt d’asphyxie avant d’encaisser ses factures.',
      concreteExample:
        'Un distributeur qui encaisse à J+0, garde 10 jours de stock et négocie 45 jours fournisseur dispose de 35 jours de trésorerie gratuite pour financer son expansion.',
      patronActionMission:
        'Optimise toujours le cycle : Réduire délai client (DSO) + Accélérer rotation stock (DIO) + Négocier délai fournisseur (DPO).',
    },
    prepTraining: {
      id: 'prep_stage_u1',
      title: 'Pré-entraînement guidé · Assistant Comptable & Contrôle SYSCOHADA (Palier 11)',
      warmupBrief:
        'Avant le stage d’Assistant Comptable L1, entraîne-toi aux écritures SYSCOHADA, au rapprochement et à la détection d’erreurs comptables.',
      drills: [
        {
          id: 'prep_u1_d1',
          phaseLabel: 'Guidé',
          question: 'Dans le plan SYSCOHADA révisé, quel principe interdit d’enregistrer une charge personnelle du dirigeant en immobilisation (Classe 2) ?',
          options: [
            'Le principe d’entité et la séparation stricte du patrimoine de l’entreprise',
            'Le principe de hausse automatique des prix',
            'L’absence de bilan annuel',
            'La règle de trésorerie négative obligatoire',
          ],
          correctIndex: 0,
          hint: 'Le patrimoine social est juridiquement distinct de celui des associés.',
          explanation: 'Confusion de patrimoine = abus de biens sociaux et rejet fiscal DGI.',
        },
        {
          id: 'prep_u1_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Stocks = 4 000 000 FC, Créances clients = 3 500 000 FC, Dettes fournisseurs = 5 000 000 FC. Quel est le BFR ?',
          options: ['+2 500 000 FC', '-2 500 000 FC', '+12 500 000 FC', '+1 500 000 FC'],
          correctIndex: 0,
          hint: 'BFR = Stocks + Créances clients − Dettes fournisseurs.',
          explanation: '4 000 000 + 3 500 000 − 5 000 000 = +2 500 000 FC à financer par le FRNG ou la trésorerie.',
        },
        {
          id: 'prep_u1_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Lors d’un rapprochement bancaire, un chèque émis au fournisseur n’est pas encore débité par la banque. Où apparaît-il ?',
          options: [
            'En rapprochement comme chèque en circulation déduit du solde bancaire pour retrouver le solde comptable',
            'Comme un bénéfice supplémentaire en Classe 7',
            'Il doit être supprimé définitivement du journal de banque',
            'En capital social Classe 10',
          ],
          correctIndex: 0,
          hint: 'La comptabilité l’a déjà déduit ; la banque ne l’a pas encore compensé.',
          explanation: 'Le rapprochement explique les décalages temporaires sans jamais falsifier le journal.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u1',
        title: 'Inspecteur SYSCOHADA · Balance & Pièces Comptables',
        documentType: 'Extrait de grand-livre L1',
        context: 'Clique sur l’écriture comptable frauduleuse ou erronée selon le SYSCOHADA révisé :',
        lines: [
          {
            id: 'l1',
            label: 'Compte 411 Clients',
            detail: 'Débit 1 160 000 FC / Crédit 701 Ventes 1 000 000 + 4431 TVA facturée 160 000',
            isAnomaly: false,
            diagnosticIfClicked: 'Écriture de vente avec TVA 16 % parfaitement équilibrée (Débit = Crédit).',
          },
          {
            id: 'l2',
            label: 'Compte 245 Matériel de transport',
            detail: 'Facture d’un voyage touristique privé du gérant enregistrée en Immobilisation 245',
            isAnomaly: true,
            diagnosticIfClicked: 'Anomalie grave détectée ! Une dépense privée n’est ni un actif immobilisé (Classe 2) ni une charge déductible : risque fiscal DGI et abus de biens sociaux.',
          },
          {
            id: 'l3',
            label: 'Compte 521 Banque locale',
            detail: 'Rapproché au centime près avec l’état des chèques en circulation',
            isAnomaly: false,
            diagnosticIfClicked: 'Rapprochement bancaire conforme.',
          },
          {
            id: 'l4',
            label: 'Compte 661 Rémunérations personnel',
            detail: 'Adossé aux bulletins de paie et déclarations CNSS/IPR',
            isAnomaly: false,
            diagnosticIfClicked: 'Charge de personnel justifiée.',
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
      pillarTag: 'Licence 2 · Unit Economics, Pricing par la Valeur & OHADA',
      title: 'Fixer ses prix par la valeur créée et verrouiller la structure juridique (SARL / SAS)',
      coreConcept:
        'Vendre « coût + 10 % » plafonne votre richesse et attire la guerre des prix. Les dirigeants élites tarifent selon la valeur économique économisée ou générée pour le client (LTV / CAC ≥ 3) et isolent leur patrimoine personnel via une société OHADA (SARL/SAS).',
      capitalistRealityRule:
        'En entreprise individuelle sans séparation juridique, une seule faillite saisit vos biens personnels ; la société de capitaux + conformité comptable protège votre avenir.',
      concreteExample:
        'Si votre logiciel ou audit fait économiser 20 000 USD/an à une PME, facturer 4 000 USD (ROI 5x pour le client) est rationnel, même si votre coût interne n’est que de 600 USD.',
      patronActionMission:
        'Calcule toujours LTV / CAC, Payback Period (< 6 mois idéalement) et l’impôt IBP réel (30 % ou minimum 1 % du CA en RDC).',
    },
    prepTraining: {
      id: 'prep_stage_u2',
      title: 'Pré-entraînement guidé · Analyste Financier & Fiscalité IBP (Palier 12)',
      warmupBrief:
        'Avant le stage d’Analyste Financier L2, entraîne-toi aux équilibres FRNG/BFR, réintégrations fiscales IBP et ratios LTV/CAC.',
      drills: [
        {
          id: 'prep_u2_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi faut-il recalculer le résultat fiscal à partir du résultat comptable pour l’IBP ?',
          options: [
            'Certaines amendes, libéralités ou charges non justifiées sont non déductibles et doivent être réintégrées',
            'Parce que l’IBP s’applique toujours uniquement aux salaires des stagiaires',
            'Pour diviser le chiffre d’affaires par zéro',
            'Parce que les amortissements légaux sont interdits en OHADA',
          ],
          correctIndex: 0,
          hint: 'Résultat Fiscal = Résultat Comptable + Réintégrations − Déductions.',
          explanation: 'Oublier les réintégrations extra-comptables fausse la liasse fiscale et attire les redressements.',
        },
        {
          id: 'prep_u2_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Un client génère 1 800 USD de marge nette sur sa durée de vie (LTV), et coûte 450 USD à acquérir (CAC). Quel est le ratio LTV/CAC ?',
          options: ['4,0x (Sain ≥ 3x)', '0,25x (Déficitaire)', '1,5x (Fragile)', '10,0x'],
          correctIndex: 0,
          hint: 'Divise 1 800 par 450.',
          explanation: '1 800 ÷ 450 = 4,0x : un ratio ≥ 3x finance durablement la croissance commerciale.',
        },
        {
          id: 'prep_u2_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Si FRNG = 12 000 000 FC et BFR = 18 000 000 FC, quelle est la Trésorerie Nette ?',
          options: [
            '-6 000 000 FC (Déficit financé par découvert bancaire risqué)',
            '+30 000 000 FC (Excédent confortable)',
            '+6 000 000 FC',
            '0 FC',
          ],
          correctIndex: 0,
          hint: 'Trésorerie Nette = FRNG − BFR.',
          explanation: '12 M − 18 M = −6 M FC : l’entreprise dépend des crédits court terme et doit réduire son BFR ou renforcer ses capitaux stables.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u2',
        title: 'Inspecteur Financier · Tableau FRNG / BFR / IBP',
        documentType: 'Note d’analyse L2',
        context: 'Clique sur la ligne contenant une erreur d’analyse financière ou fiscale :',
        lines: [
          {
            id: 'l1',
            label: 'Fonds de Roulement (FRNG)',
            detail: 'Capitaux permanents 50M − Actif immobilisé net 35M = +15M FC',
            isAnomaly: false,
            diagnosticIfClicked: 'Calcul correct : excédent de ressources stables de 15M FC.',
          },
          {
            id: 'l2',
            label: 'Charge d’amende fiscale DGI',
            detail: 'Amende de 2 000 000 FC déduite comme charge fiscale normale sans réintégration IBP',
            isAnomaly: true,
            diagnosticIfClicked: 'Erreur fiscale détectée ! Les amendes et pénalités fiscales ne sont pas déductibles de l’IBP et doivent obligatoirement être réintégrées.',
          },
          {
            id: 'l3',
            label: 'Capacité d’Autofinancement (CAF)',
            detail: 'Résultat net + Dotations aux amortissements et provisions nettes',
            isAnomaly: false,
            diagnosticIfClicked: 'Formule additive exacte de la CAF.',
          },
          {
            id: 'l4',
            label: 'Statut juridique SARL OHADA',
            detail: 'Responsabilité des associés limitée au montant de leurs apports',
            isAnomaly: false,
            diagnosticIfClicked: 'Conforme à l’Acte Uniforme OHADA (AUSCGIE).',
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
      pillarTag: 'Licence 3 · Appels d’Offres, Audit & Contrôle Interne',
      title: 'Gagner de gros contrats institutionnels sans jamais perdre le contrôle interne',
      coreConcept:
        'Pour accéder aux grands marchés B2B, ONG ou publics, le prix ne suffit plus : les acheteurs exigent conformité fiscale, audit interne, séparation des tâches (qui commande ≠ qui réceptionne ≠ qui paie) et capacité d’exécution garantie.',
      capitalistRealityRule:
        'Quand une entreprise grandit sans séparation des tâches, la fraude interne et les erreurs de caisse la dévorent de l’intérieur.',
      concreteExample:
        'Séparer l’acheteur, le magasinier qui réceptionne et le comptable qui paie élimine la majorité des factures fictives.',
      patronActionMission:
        'Audite chaque circuit critique (Achats-Fournisseurs, Ventes-Clients, Trésorerie, Paie) et prépare des dossiers d’appel d’offres irréprochables.',
    },
    prepTraining: {
      id: 'prep_stage_u3',
      title: 'Pré-entraînement guidé · Auditeur Junior & Gouvernance (Palier 13)',
      warmupBrief:
        'Avant le stage d’Audit L3, exerce-toi à repérer les failles de contrôle interne, les fraudes sur achats et les ponts SYSCOHADA ↔ IFRS.',
      drills: [
        {
          id: 'prep_u3_d1',
          phaseLabel: 'Guidé',
          question: 'Quel cumul de fonctions viole la règle d’or du contrôle interne ?',
          options: [
            'La même personne crée les fournisseurs, signe les réceptions et exécute les virements bancaires',
            'Un auditeur indépendant compare les bons de commande aux relevés bancaires',
            'La direction approuve le budget annuel avant l’exercice',
            'Le magasinier tient un registre d’entrée séparé du service achats',
          ],
          correctIndex: 0,
          hint: 'La séparation des fonctions autorisation / enregistrement / garde / paiement est impérative.',
          explanation: 'Le cumul total permet de créer des fournisseurs écrans et de détourner des fonds sans alerte.',
        },
        {
          id: 'prep_u3_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'EBITDA = 120 000 USD, Amortissements = 30 000 USD, Intérêts = 10 000 USD, IBP 30 %. Quel est le Résultat Net ?',
          options: ['56 000 USD', '84 000 USD', '63 000 USD', '80 000 USD'],
          correctIndex: 0,
          hint: 'EBIT = 120k − 30k = 90k ; Résultat avant impôt = 90k − 10k = 80k ; Net = 80k × (1 − 0,30).',
          explanation: '80 000 × 70 % = 56 000 USD de résultat net.',
        },
        {
          id: 'prep_u3_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'En analyse QoE (Quality of Earnings) pour un investisseur international, que faut-il retraiter de l’EBITDA ?',
          options: [
            'Les gains exceptionnels non récurrents (ex : vente d’un terrain) pour isoler le vrai cash-flow récurrent',
            'Les salaires du personnel de production permanent',
            'Les loyers mensuels des agences actives',
            'Les achats de matières premières réguliers',
          ],
          correctIndex: 0,
          hint: 'Un résultat exceptionnel unique ne se répète pas l’année suivante.',
          explanation: 'Les grands auditeurs internationaux valorisent uniquement l’EBITDA normatif récurrent.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_u3',
        title: 'Inspecteur Audit · Dossier Achats & Trésorerie',
        documentType: 'Mémo d’audit opérationnel L3',
        context: 'Clique sur la faille critique de contrôle interne à signaler en comité d’audit :',
        lines: [
          {
            id: 'l1',
            label: 'Procédure d’appel d’offres',
            detail: '3 devis comparatifs obligatoires au-dessus de 2 000 USD',
            isAnomaly: false,
            diagnosticIfClicked: 'Bonne pratique de mise en concurrence.',
          },
          {
            id: 'l2',
            label: 'Validation de paiement fournisseur',
            detail: 'Le responsable des achats crée seul les nouveaux fournisseurs et valide seul les virements sans bon de réception',
            isAnomaly: true,
            diagnosticIfClicked: 'Faille critique de contrôle interne ! Aucun rapprochement tripartite (Commande + Réception + Facture) et cumul autorisation/paiement.',
          },
          {
            id: 'l3',
            label: 'Inventaire tournant',
            detail: 'Comptage mensuel inopiné par un auditeur externe au dépôt',
            isAnomaly: false,
            diagnosticIfClicked: 'Contrôle physique robuste.',
          },
          {
            id: 'l4',
            label: 'Dossier fiscal',
            detail: 'Attestation de situation fiscale à jour et déclarations CNSS archivées',
            isAnomaly: false,
            diagnosticIfClicked: 'Conformité conforme aux standards de marché.',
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
      pillarTag: 'Master Pro · Term Sheets, Dilution, Vesting & Pactes d’Associés',
      title: 'Lever des capitaux sans se faire expulser ni spolier de son propre empire',
      coreConcept:
        'Beaucoup de fondateurs signent des pactes d’associés ou Term Sheets sans comprendre la valorisation pre-money/post-money, la liquidation préférentielle (1x non-participating vs participating), les clauses anti-dilution ou le vesting sur 4 ans.',
      capitalistRealityRule:
        'Dans la haute finance, ce que vous signez à la page 4 d’un pacte décide qui contrôle le conseil d’administration et qui touche l’argent en cas de vente.',
      concreteExample:
        'Si vous levez 200 000 USD pour 20 % (post-money 1 000 000 USD) avec une préférence de liquidation 2x participative, l’investisseur récupère 400 000 USD en priorité avant de prendre encore 20 % du reste !',
      patronActionMission:
        'Simule toujours la table de capitalisation (Cap Table) à 3 scénarios de sortie avant toute signature.',
    },
    prepTraining: {
      id: 'prep_stage_m_prof',
      title: 'Pré-entraînement guidé · Direction Financière & Ingénierie du Capital (Palier 14)',
      warmupBrief:
        'Avant le stage de Direction Financière (Master Pro), entraîne-toi aux calculs de dilution, WACC, VAN/TRI et pièges de Term Sheet.',
      drills: [
        {
          id: 'prep_mp_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi impose-t-on un « Vesting » (4 ans avec 1 an de cliff) entre cofondateurs ?',
          options: [
            'Pour éviter qu’un cofondateur qui quitte le projet au bout de 3 mois conserve 50 % des actions à vie',
            'Pour augmenter les impôts sur les salaires',
            'Pour supprimer les droits de vote du PDG actif',
            'Pour bloquer les ventes B2B',
          ],
          correctIndex: 0,
          hint: 'L’équité se mérite dans le temps par l’exécution réelle.',
          explanation: 'Le vesting protège les fondateurs qui restent et bâtissent réellement l’entreprise.',
        },
        {
          id: 'prep_mp_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Valorisation pre-money = 800 000 USD. Un investisseur injecte 200 000 USD. Quelle part détient-il après l’opération ?',
          options: ['20 %', '25 %', '16 %', '33 %'],
          correctIndex: 0,
          hint: 'Post-money = Pre-money + Apport = 800k + 200k = 1 000k. Part = 200k ÷ 1 000k.',
          explanation: '200 000 ÷ 1 000 000 = 20 % post-money (et non 25 % sur la pre-money !).',
        },
        {
          id: 'prep_mp_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Quelle clause de Term Sheet peut faire perdre au fondateur presque tout son gain lors d’une vente modeste ?',
          options: [
            'Une liquidation préférentielle multiple (ex : 3x) cumulée à un droit de veto total sur le budget',
            'Une clause de confidentialité réciproque standard',
            'Un rapport trimestriel des indicateurs financiers',
            'Un audit annuel certifié par commissaire aux comptes',
          ],
          correctIndex: 0,
          hint: 'Les multiples de liquidation préférentielle siphonnent le produit de cession avant les actions ordinaires.',
          explanation: 'Privilégier une clause standard « 1x non-participating » aligne les intérêts de tous.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_m_prof',
        title: 'Inspecteur M&A · Term Sheet d’Investissement',
        documentType: 'Extrait de Term Sheet',
        context: 'Clique sur la clause toxique qui piègerait le fondateur lors de la levée de fonds :',
        lines: [
          {
            id: 'l1',
            label: 'Valorisation Pre-Money',
            detail: '2 000 000 USD appuyée sur DCF et multiples d’EBITDA normatif',
            isAnomaly: false,
            diagnosticIfClicked: 'Méthode de valorisation cohérente.',
          },
          {
            id: 'l2',
            label: 'Clause de Liquidation & Dilution',
            detail: 'Liquidation préférentielle 3x Participative + clause Full-Ratchet illimitée sans plafond',
            isAnomaly: true,
            diagnosticIfClicked: 'Clause prédatrice repérée ! Le 3x participatif + Full-Ratchet dilue massivement le fondateur au moindre tour futur et capte l’essentiel de la valeur à la sortie.',
          },
          {
            id: 'l3',
            label: 'Calendrier de Vesting',
            detail: '4 ans linéaire avec cliff de 12 mois pour les fondateurs actifs',
            isAnomaly: false,
            diagnosticIfClicked: 'Standard international équilibré.',
          },
          {
            id: 'l4',
            label: 'Gouvernance',
            detail: 'Reporting mensuel cash/EBITDA et audit annuel conforme',
            isAnomaly: false,
            diagnosticIfClicked: 'Transparence saine pour les actionnaires.',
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
      pillarTag: 'Doctorat · Holdings, SPV & Protection Patrimoniale OHADA',
      title: 'Séparer l’exploitation risquée des actifs stratégiques (Holding & SPV)',
      coreConcept:
        'Au plus haut niveau, un groupe ne loge jamais ses brevets, marques, immeubles et participations dans la même société opérationnelle qui signe des contrats risqués : une Holding de tête détient les actifs stratégiques et pilote des filiales / SPV dédiées.',
      capitalistRealityRule:
        'Si un litige client ou un choc sectoriel frappe une filiale opérationnelle isolée, la Holding et les autres filiales saines survivent sans contamination totale.',
      concreteExample:
        'Holding AEHS Groupe (100 % propriété intellectuelle & immeubles) facture des redevances documentées au prix de pleine concurrence (Arm’s Length) à ses filiales spécialisées.',
      patronActionMission:
        'Justifie chaque flux intra-groupe par une substance économique réelle et une convention réglementée documentée (anti-prix de transfert abusif).',
    },
    prepTraining: {
      id: 'prep_stage_doc',
      title: 'Pré-entraînement guidé · Recherche, Holdings & Risques Systémiques (Palier 15)',
      warmupBrief:
        'Avant le stage doctoral, valide ta maîtrise des prix de transfert, de l’économétrie appliquée et des montages SPV.',
      drills: [
        {
          id: 'prep_doc_d1',
          phaseLabel: 'Guidé',
          question: 'Pourquoi les administrations fiscales redressent-elles certains flux entre une Holding et sa filiale ?',
          options: [
            'En cas de facturation fictive sans substance ni justification au prix de pleine concurrence (transfert abusif de bénéfices)',
            'Dès que la holding possède un commissaire aux comptes',
            'Parce que les filiales tiennent une comptabilité SYSCOHADA',
            'Parce que le capital est entièrement libéré',
          ],
          correctIndex: 0,
          hint: 'Toute convention intra-groupe doit refléter un service réel et un tarif de marché.',
          explanation: 'La substance économique et le principe de pleine concurrence (OCDE / DGI) sont non négociables.',
        },
        {
          id: 'prep_doc_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Une Holding emprunte à 8 % pour acquérir une cible dont le ROCE après impôt est de 14 %. Quel est l’effet financier sur le ROE si D/E = 1 ?',
          options: [
            'Effet de levier positif (+6 pts ajoutés au ROE avant risques)',
            'Effet de massue immédiat (−6 pts)',
            'Aucun impact sur le rendement des fonds propres',
            'Baisse mécanique de l’EBITDA',
          ],
          correctIndex: 0,
          hint: 'ROE = ROCE + (ROCE − Coût dette après IS) × (D / E).',
          explanation: '14 % + (14 % − 8 %) × 1 = 20 %. Tant que ROCE > coût de dette, le levier augmente le ROE — mais amplifie aussi le risque en cas de récession.',
        },
        {
          id: 'prep_doc_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'En modélisation économétrique décisionnelle, que prouve un R² élevé accompagné de variables colinéaires et non stationnaires ?',
          options: [
            'Une régression fallacieuse (spurious regression) inutilisable pour décider d’un investissement réel',
            'Une causalité absolue garantie à 100 %',
            'L’absence totale d’erreurs de prévision futures',
            'La validation juridique OHADA du projet',
          ],
          correctIndex: 0,
          hint: 'Corrélation sur séries tendancielles ≠ causalité.',
          explanation: 'Toujours tester la stationnarité, la multicolinéarité (VIF) et la validation hors échantillon.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_doc',
        title: 'Inspecteur Groupe · Structure Holding & Prix de Transfert',
        documentType: 'Dossier de structuration de groupe',
        context: 'Clique sur la disposition juridique/fiscale qui déclenchera un redressement lourd :',
        lines: [
          {
            id: 'l1',
            label: 'Cantonnement des risques par SPV',
            detail: 'Projet minier/énergie isolé dans une filiale dédiée avec financement sans recours sur la Holding',
            isAnomaly: false,
            diagnosticIfClicked: 'Structuration Project Finance prudente et conforme.',
          },
          {
            id: 'l2',
            label: 'Redevance de marque intra-groupe',
            detail: '25 % du chiffre d’affaires de la filiale transférés vers une société écran sans employés ni preuve de service',
            isAnomaly: true,
            diagnosticIfClicked: 'Risque majeur détecté ! Abus de droit et prix de transfert fictif : redressement IBP, majorations fiscales et sanctions LCB-FT assurés.',
          },
          {
            id: 'l3',
            label: 'Conventions réglementées',
            detail: 'Approuvées en Conseil d’Administration et mentionnées dans le rapport spécial du CAC',
            isAnomaly: false,
            diagnosticIfClicked: 'Gouvernance conforme à l’AUSCGIE OHADA.',
          },
          {
            id: 'l4',
            label: 'Consolidation comptable',
            detail: 'Élimination des créances, dettes et marges internes dans les comptes consolidés',
            isAnomaly: false,
            diagnosticIfClicked: 'Technique de consolidation exacte.',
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
      pillarTag: 'Vie Professionnelle · Souveraineté Économique & Haute Direction',
      title: 'Allier création de valeur mondiale, résilience anti-crise et transmission d’actifs',
      coreConcept:
        'Au sommet, l’excellence consiste à piloter sous incertitude (inflation, change USD/CDF, taux directeurs, géopolitique ZLECAf), à former une relève dirigeante autonome et à bâtir des institutions productives qui survivent à leur fondateur.',
      capitalistRealityRule:
        'Dans l’économie réelle mondiale, l’immunité durable vient d’actifs indispensables, d’une conformité irréprochable, d’une trésorerie souveraine et d’un leadership capable d’attirer les meilleurs talents.',
      concreteExample:
        'Indexation dynamique des contrats en devises, couverture partielle de trésorerie, gouvernance par comités (Audit, Risques, Rémunération) et planification successorale claire.',
      patronActionMission:
        'Pilote des décisions à 3 horizons : survie cash à 90 jours, compétitivité opérationnelle à 12 mois, actifs stratégiques à 5 ans.',
    },
    prepTraining: {
      id: 'prep_stage_pro',
      title: 'Pré-entraînement guidé · Haute Direction, Crise & Assessment Mondial (Palier 16)',
      warmupBrief:
        'Avant la soutenance ou le stage de Haute Gouvernance, valide tes réflexes sur la gestion de crise, le taux de change et la conformité internationale.',
      drills: [
        {
          id: 'prep_pro_d1',
          phaseLabel: 'Guidé',
          question: 'En crise de dépréciation monétaire rapide, quelle erreur détruit une entreprise en quelques semaines ?',
          options: [
            'Maintenir ses prix figés en monnaie locale alors que le réapprovisionnement se paie en devises',
            'Accélérer le recouvrement des créances et négocier des clauses d’indexation transparentes',
            'Réduire les stocks dormants à faible rotation',
            'Établir un plan de trésorerie hebdomadaire glissant à 13 semaines',
          ],
          correctIndex: 0,
          hint: 'Ne pas répercuter ou couvrir le coût de remplacement décapitalise l’entreprise à chaque vente.',
          explanation: 'En contexte inflationniste, on pilote sur le coût de remplacement, pas sur le coût historique.',
        },
        {
          id: 'prep_pro_d2',
          phaseLabel: 'Calcul & Logique',
          question: 'Marge opérationnelle de 1 200 000 USD, dettes nettes = 3 000 000 USD, EBITDA = 1 500 000 USD. Quel est le levier Net Debt / EBITDA ?',
          options: ['2,0x (Zone maîtrisée)', '4,5x (Surendettement critique)', '0,5x', '1,2x'],
          correctIndex: 0,
          hint: 'Divise 3 000 000 par 1 500 000.',
          explanation: 'Net Debt / EBITDA = 2,0x : ratio confortable respectant les covenants bancaires internationaux (< 3,0x).',
        },
        {
          id: 'prep_pro_d3',
          phaseLabel: 'Vigilance Réelle',
          question: 'Un partenaire étranger propose un contrat majeur à condition de verser une commission occulte sur un compte privé sans justificatif. Décision du dirigeant ?',
          options: [
            'Refus catégorique : tolérance zéro LCB-FT/anti-corruption, exigence de traçabilité contractuelle intégrale',
            'Accepter en maquillant la somme en « frais de déplacement »',
            'Payer en espèces hors bilan pour ne laisser aucune trace',
            'Faire payer par un stagiaire',
          ],
          correctIndex: 0,
          hint: 'Une seule entorse LCB-FT ruine définitivement l’accès bancaire et les marchés internationaux.',
          explanation: 'L’intégrité documentée ouvre les financements institutionnels et protège pénalement les dirigeants.',
        },
      ],
      anomalyDossier: {
        id: 'anom_stage_pro',
        title: 'Inspecteur Board · Comité Exécutif & Conformité Mondiale',
        documentType: 'Rapport de crise Direction Générale',
        context: 'Clique sur la décision exécutive qui mettrait l’entreprise en péril juridique ou de liquidité :',
        lines: [
          {
            id: 'l1',
            label: 'Trésorerie hebdomadaire 13 semaines',
            detail: 'Suivi glissant des encaissements et décaissements par devise (USD/CDF)',
            isAnomaly: false,
            diagnosticIfClicked: 'Meilleur standard international de pilotage cash.',
          },
          {
            id: 'l2',
            label: 'Décision d’expansion non couverte',
            detail: 'Versement d’un acompte de 80 % de la trésorerie à un intermédiaire non vérifié sans garantie bancaire ni contrat signé',
            isAnomaly: true,
            diagnosticIfClicked: 'Risque existentiel repéré ! Exposer 80 % de la liquidité sans KYC/due diligence ni garantie bancaire de restitution condamne l’entreprise en cas de défaut.',
          },
          {
            id: 'l3',
            label: 'Comité d’Audit & Risques',
            detail: 'Revue trimestrielle des covenants bancaires et risques DGI/CNSS',
            isAnomaly: false,
            diagnosticIfClicked: 'Gouvernance de niveau mondial.',
          },
          {
            id: 'l4',
            label: 'Plan de succession',
            detail: 'Délégation documentée et formation de directeurs adjoints autonomes',
            isAnomaly: false,
            diagnosticIfClicked: 'Pérennité assurée.',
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
