export interface StageIntuitionQuestion {
  id: string;
  prompt: string;
  coreConcept: string;
  expectedKeywords: string[];
  sampleAnswer: string;
  hint: string;
  points: number; // Always sums to 100 across a stage's 5 questions (20 pts each)
}

export interface StageIntuitionQuestionBreakdown {
  questionId: string;
  answer: string;
  score: number; // out of question.points (20)
  maxScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
}

export interface StageIntuitionEvaluationResult {
  scorePct: number; // 0..100
  deterministicScorePct: number; // 0..100
  aiScorePct?: number; // 0..100 when optional AI enrichment ran
  hybridMode: 'deterministic_only' | 'hybrid_deterministic_ai';
  xpAwarded: number;
  impactLabel: string;
  impactSummary: string;
  unlocked: boolean;
  aiSummary?: string;
  breakdown: StageIntuitionQuestionBreakdown[];
}

export const STAGE_INTUITION_BANK: Record<string, StageIntuitionQuestion[]> = {
  stage_m1: [
    {
      id: 'm1_q1',
      prompt: 'Regarde deux paniers posés devant toi : pourquoi repère-t-on la papaye orangée et la feuille verte même de loin ?',
      coreConcept: 'Contraste visuel, lumière et couleurs',
      expectedKeywords: ['couleur', 'lumiere', 'orange', 'vert', 'voir', 'yeux', 'contraste', 'different', 'brille', 'clair'],
      sampleAnswer: 'Parce que nos yeux voient les couleurs différentes et que la lumière éclaire l’orange vif contre le vert.',
      hint: 'Pense à ce que tes yeux voient et à la différence de couleur.',
      points: 20,
    },
    {
      id: 'm1_q2',
      prompt: 'Si tu dois ranger des billes rondes et des cubes carrés dans deux boîtes, qu’est-ce qui t’aide à ne pas te tromper ?',
      coreConcept: 'Formes géométriques et classement',
      expectedKeywords: ['forme', 'rond', 'carre', 'bord', 'coin', 'roule', 'boite', 'trier', 'pareil', 'different'],
      sampleAnswer: 'On regarde la forme : la bille est ronde et roule, tandis que le cube a des coins carrés.',
      hint: 'Compare les bords et ce qui peut rouler.',
      points: 20,
    },
    {
      id: 'm1_q3',
      prompt: 'Tu as 2 mangues et maman t’en donne encore 1. Sans les compter sur tes doigts, que va-t-il se passer ?',
      coreConcept: 'Augmentation et addition intuitive',
      expectedKeywords: ['plus', 'trois', '3', 'augmente', 'grand', 'ajoute', 'beaucoup', 'ensemble', 'nombre'],
      sampleAnswer: 'Il y aura plus de mangues qu’avant : ensemble cela fait 3 mangues.',
      hint: 'Est-ce qu’il y en aura plus ou moins ?',
      points: 20,
    },
    {
      id: 'm1_q4',
      prompt: 'Pourquoi dit-on « bonjour » et « merci » quand on demande un jouet à un ami ?',
      coreConcept: 'Politesse, respect et vie en groupe',
      expectedKeywords: ['politesse', 'poli', 'respect', 'ami', 'gentil', 'partage', 'content', 'aimer', 'plaisir', 'groupe'],
      sampleAnswer: 'Pour montrer du respect, être gentil et donner envie à l’ami de partager avec nous.',
      hint: 'Comment se sent ton ami quand tu es poli ?',
      points: 20,
    },
    {
      id: 'm1_q5',
      prompt: 'Entre un grand bol plein d’eau et une petite cuillère, lequel peut contenir le plus de jus ?',
      coreConcept: 'Comparaison de quantités et contenances',
      expectedKeywords: ['bol', 'grand', 'plus', 'place', 'place', 'contient', 'beaucoup', 'taille', 'petit', 'jus'],
      sampleAnswer: 'Le grand bol, parce qu’il est plus large et a plus de place pour garder beaucoup de jus.',
      hint: 'Regarde la taille de chacun.',
      points: 20,
    },
  ],
  stage_m2: [
    {
      id: 'm2_q1',
      prompt: 'Pourquoi range-t-on les objets du plus petit au plus grand avant de construire une tour qui ne tombe pas ?',
      coreConcept: 'Ordre de grandeur et stabilité',
      expectedKeywords: ['base', 'solide', 'grand', 'petit', 'equilibre', 'tombe', 'stable', 'ordre', 'lourd', 'dessus'],
      sampleAnswer: 'Mettre le plus grand et le plus lourd en bas donne une base solide pour que la tour garde son équilibre.',
      hint: 'Que se passe-t-il si le gros bloc est tout en haut ?',
      points: 20,
    },
    {
      id: 'm2_q2',
      prompt: 'Quand tu écoutes un mot comme « MA-MAN », comment peux-tu deviner combien de morceaux (syllabes) il a ?',
      coreConcept: 'Segmentation phonologique',
      expectedKeywords: ['frappe', 'main', 'son', 'bouche', 'syllabe', 'morceau', 'ecoute', 'coupe', 'rythme', 'deux'],
      sampleAnswer: 'En frappant dans les mains à chaque son ouvert par la bouche, on entend deux syllabes : ma et man.',
      hint: 'Essaie de taper dans tes mains en le disant doucement.',
      points: 20,
    },
    {
      id: 'm2_q3',
      prompt: 'Si tu dois partager 4 biscuits également entre 2 enfants, comment faire pour que personne ne soit fâché ?',
      coreConcept: 'Partage équitable',
      expectedKeywords: ['deux', '2', 'meme', 'egal', 'chacun', 'partage', 'juste', 'moitie', 'donner', 'fache'],
      sampleAnswer: 'On donne un biscuit à chacun tour à tour pour que chaque enfant ait la même quantité : 2 biscuits.',
      hint: 'Combien chacun doit-il recevoir pour que ce soit juste ?',
      points: 20,
    },
    {
      id: 'm2_q4',
      prompt: 'Avant de manger un fruit cueilli dehors, pourquoi faut-il toujours se laver les mains ?',
      coreConcept: 'Hygiène et prévention santé',
      expectedKeywords: ['microbe', 'sale', 'propre', 'malade', 'eau', 'savon', 'sante', 'laver', 'ventre', 'proteger'],
      sampleAnswer: 'Pour enlever les saletés et les microbes invisibles avec de l’eau et du savon et ne pas tomber malade.',
      hint: 'Qu’est-ce qui est caché sur les mains sales ?',
      points: 20,
    },
    {
      id: 'm2_q5',
      prompt: 'Si une plante reste enfermée dans une armoire noire sans eau, que va-t-elle devenir ?',
      coreConcept: 'Besoins fondamentaux du vivant',
      expectedKeywords: ['fane', 'meurt', 'seche', 'soleil', 'lumiere', 'eau', 'vivre', 'pousser', 'besoin', 'grandir'],
      sampleAnswer: 'Elle va sécher et faner parce qu’elle a besoin de lumière et d’eau pour vivre et grandir.',
      hint: 'De quoi a besoin une plante pour rester verte ?',
      points: 20,
    },
  ],
  stage_m3: [
    {
      id: 'm3_q1',
      prompt: 'À quoi sert de connaître les lettres de l’alphabet avant d’entrer en primaire ?',
      coreConcept: 'Principe alphabétique et lecture',
      expectedKeywords: ['lire', 'ecrire', 'mot', 'son', 'histoire', 'comprendre', 'livre', 'phrase', 'lettre', 'signer'],
      sampleAnswer: 'Les lettres forment des sons et des mots pour apprendre à lire des livres et écrire nos idées.',
      hint: 'Que peux-tu faire quand tu sais assembler les lettres ?',
      points: 20,
    },
    {
      id: 'm3_q2',
      prompt: 'Tu as 5 cailloux et tu veux savoir combien il te faut pour arriver à 10. Comment le découvrir ?',
      coreConcept: 'Complément à 10',
      expectedKeywords: ['cinq', '5', 'compter', 'doigt', 'ajoute', 'manque', 'dix', '10', 'avance', 'suite'],
      sampleAnswer: 'On part de 5 et on compte ce qui manque jusqu’à 10 : il faut ajouter 5 cailloux.',
      hint: 'Utilise tes deux mains pour imaginer le 10.',
      points: 20,
    },
    {
      id: 'm3_q3',
      prompt: 'Pourquoi met-on une pièce dans une tirelire au lieu de tout dépenser immédiatement ?',
      coreConcept: 'Épargne et patience',
      expectedKeywords: ['garder', 'economise', 'epargne', 'plus tard', 'acheter', 'grand', 'besoin', 'attendre', 'argent', 'tirelire'],
      sampleAnswer: 'Pour garder l’argent, économiser et pouvoir acheter plus tard quelque chose de plus utile ou plus grand.',
      hint: 'Que permet d’avoir plus d’argent demain ?',
      points: 20,
    },
    {
      id: 'm3_q4',
      prompt: 'Comment sait-on qu’un moment se passe « avant », « pendant » ou « après » l’école ?',
      coreConcept: 'Repères temporels et chronologie',
      expectedKeywords: ['temps', 'ordre', 'matin', 'midi', 'soir', 'hier', 'demain', 'debut', 'fin', 'heure'],
      sampleAnswer: 'On suit l’ordre du temps dans la journée : le matin avant, puis pendant la classe, puis le soir après.',
      hint: 'Pense à la suite d’une journée du lever au coucher.',
      points: 20,
    },
    {
      id: 'm3_q5',
      prompt: 'Dans une rue avec des voitures, pourquoi doit-on regarder à gauche puis à droite avant de traverser ?',
      coreConcept: 'Sécurité et anticipation du danger',
      expectedKeywords: ['voiture', 'danger', 'accident', 'securite', 'voir', 'arrive', 'proteger', 'attention', 'traverse', 'route'],
      sampleAnswer: 'Pour vérifier qu’aucune voiture n’arrive et traverser en sécurité sans accident.',
      hint: 'D’où peut venir un danger sur la route ?',
      points: 20,
    },
  ],
  stage_p1: [
    {
      id: 'p1_q1',
      prompt: 'Pourquoi faut-il découper une phrase en mots et mettre un point à la fin quand on écrit ?',
      coreConcept: 'Clarté syntaxique et ponctuation',
      expectedKeywords: ['comprendre', 'sens', 'lire', 'pause', 'espace', 'fin', 'idee', 'claire', 'phrase', 'respirer'],
      sampleAnswer: 'Les espaces aident à reconnaître chaque mot et le point indique la fin d’une idée pour bien comprendre.',
      hint: 'Imagine un texte sans espace ni point.',
      points: 20,
    },
    {
      id: 'p1_q2',
      prompt: 'Si un cahier coûte 400 FC et que tu donnes 500 FC, pourquoi le vendeur doit-il te rendre 100 FC ?',
      coreConcept: 'Soustraction et monnaie',
      expectedKeywords: ['difference', 'monnaie', 'reste', '500', '400', '100', 'soustraction', 'trop', 'rendre', 'calcul'],
      sampleAnswer: 'Parce que 500 FC est plus grand que 400 FC ; la différence à rendre est 500 - 400 = 100 FC.',
      hint: 'Compare la somme donnée et le prix réel.',
      points: 20,
    },
    {
      id: 'p1_q3',
      prompt: 'Pourquoi doit-on respecter la valeur des dizaines et des unités en posant une addition ?',
      coreConcept: 'Numération positionnelle',
      expectedKeywords: ['colonne', 'aligner', 'dizaine', 'unite', 'ordre', 'erreur', 'place', 'valeur', 'retenue', 'juste'],
      sampleAnswer: 'Pour additionner les unités avec les unités et les dizaines avec les dizaines sans mélanger leur valeur.',
      hint: '1 dizaine vaut-elle la même chose qu’1 unité ?',
      points: 20,
    },
    {
      id: 'p1_q4',
      prompt: 'Qu’est-ce qui change entre un simple « désir » (un bonbon) et un « besoin » (de l’eau potable) ?',
      coreConcept: 'Distinction besoin vital vs désir',
      expectedKeywords: ['vivre', 'indispensable', 'vital', 'envie', 'sante', 'important', 'priorite', 'obligatoire', 'plaisir', 'survie'],
      sampleAnswer: 'Un besoin comme l’eau est indispensable pour vivre, alors qu’un désir fait juste plaisir mais peut attendre.',
      hint: 'Sans lequel des deux ne peut-on pas rester en bonne santé ?',
      points: 20,
    },
    {
      id: 'p1_q5',
      prompt: 'Comment vérifier si ta réponse à un petit problème de mathématiques est logique ?',
      coreConcept: 'Vérification et estimation',
      expectedKeywords: ['relire', 'verifier', 'inverse', 'calcul', 'question', 'logique', 'sens', 'erreur', 'ordre', 'recompter'],
      sampleAnswer: 'On relit la question, on refait le calcul dans l’autre sens et on vérifie que le nombre a du sens.',
      hint: 'Que faire juste après avoir trouvé un résultat ?',
      points: 20,
    },
  ],
  stage_p2: [
    {
      id: 'p2_q1',
      prompt: 'Pourquoi la multiplication (ex. 4 × 6) est-elle plus rapide que l’addition répétée (6 + 6 + 6 + 6) ?',
      coreConcept: 'Sens multiplicatif',
      expectedKeywords: ['groupe', 'egal', 'rapide', 'fois', 'meme', 'nombre', 'simplifie', 'calcul', 'repeter', 'table'],
      sampleAnswer: 'Parce qu’elle regroupe plusieurs fois le même nombre en un seul calcul rapide grâce aux tables.',
      hint: 'Que fais-tu quand le même paquet revient 4 fois ?',
      points: 20,
    },
    {
      id: 'p2_q2',
      prompt: 'À quoi sert de connaître le sujet et le verbe dans une phrase ?',
      coreConcept: 'Analyse grammaticale de base',
      expectedKeywords: ['action', 'qui', 'accord', 'sens', 'personne', 'conjugaison', 'temps', 'phrase', 'fait', 'verbe'],
      sampleAnswer: 'Le verbe dit l’action et le sujet dit qui la fait, ce qui permet de bien accorder la phrase.',
      hint: 'Quelles deux questions poses-tu pour comprendre une action ?',
      points: 20,
    },
    {
      id: 'p2_q3',
      prompt: 'Si une famille dépense tout son argent le premier jour de la semaine, quel problème risque-t-elle d’avoir ?',
      coreConcept: 'Planification budgétaire',
      expectedKeywords: ['manque', 'budget', 'reste', 'jour', 'imprevu', 'dette', 'prevoir', 'plan', 'argent', 'manger'],
      sampleAnswer: 'Elle va manquer d’argent pour les autres jours et pour les imprévus faute de budget planifié.',
      hint: 'Comment répartir une somme sur plusieurs jours ?',
      points: 20,
    },
    {
      id: 'p2_q4',
      prompt: 'Quand une figure géométrique a 4 côtés égaux et 4 angles droits, pourquoi ne suffit-il pas de dire « c’est un rectangle » ?',
      coreConcept: 'Précision géométrique',
      expectedKeywords: ['carre', 'precis', 'egaux', 'cote', 'angle', 'droit', 'propriete', 'figure', 'distinguer', 'definition'],
      sampleAnswer: 'C’est un carré : préciser que les 4 côtés sont égaux donne la définition exacte de la figure.',
      hint: 'Quel nom particulier porte un rectangle aux côtés égaux ?',
      points: 20,
    },
    {
      id: 'p2_q5',
      prompt: 'Pourquoi l’eau d’une rivière peut-elle monter après une forte pluie alors qu’il n’a pas plu près du pont ?',
      coreConcept: 'Cycle de l’eau et écoulement en amont',
      expectedKeywords: ['pluie', 'amont', 'coule', 'bassin', 'courant', 'montagne', 'riviere', 'rejoint', 'niveau', 'deplace'],
      sampleAnswer: 'Parce que l’eau tombée en amont coule et s’accumule vers l’aval, faisant monter le niveau sous le pont.',
      hint: 'D’où vient l’eau qui passe sous un pont ?',
      points: 20,
    },
  ],
  stage_p3: [
    {
      id: 'p3_q1',
      prompt: 'Pourquoi une fraction comme 1/2 est-elle égale à 2/4 même si les chiffres sont différents ?',
      coreConcept: 'Fractions équivalentes',
      expectedKeywords: ['part', 'proportion', 'moitie', 'meme', 'quantite', 'decoupe', 'multiplie', 'egal', 'tout', 'rapport'],
      sampleAnswer: 'Parce que les deux représentent exactement la moitié du même tout, simplement découpé en parts plus petites.',
      hint: 'Compare une demi-tarte et deux quarts de tarte.',
      points: 20,
    },
    {
      id: 'p3_q2',
      prompt: 'En vue de l’ENAFEP, pourquoi vaut-il mieux comprendre une règle de grammaire plutôt que de la réciter sans réfléchir ?',
      coreConcept: 'Transfert des apprentissages',
      expectedKeywords: ['appliquer', 'nouveau', 'exercice', 'piege', 'comprendre', 'phrase', 'adapter', 'erreur', 'regle', 'reussir'],
      sampleAnswer: 'Parce que comprendre la règle permet de l’appliquer à n’importe quelle nouvelle phrase et d’éviter les pièges.',
      hint: 'Que se passe-t-il si l’examen change l’exemple ?',
      points: 20,
    },
    {
      id: 'p3_q3',
      prompt: 'Un petit vendeur achète un sac de sucre à 30 000 FC et le revend à 36 000 FC. Quelle idée clé explique son gain ?',
      coreConcept: 'Bénéfice et marge brute',
      expectedKeywords: ['benefice', 'marge', 'difference', 'vente', 'achat', '6000', 'profit', 'gain', 'frais', 'cout'],
      sampleAnswer: 'Son gain vient de la différence entre le prix de vente et le coût d’achat : un bénéfice brut de 6 000 FC.',
      hint: 'Fais le lien entre prix d’achat et prix de vente.',
      points: 20,
    },
    {
      id: 'p3_q4',
      prompt: 'Comment repérer l’idée principale d’un texte long avant de répondre aux questions ?',
      coreConcept: 'Compréhension de lecture globale',
      expectedKeywords: ['titre', 'debut', 'fin', 'mot', 'cle', 'paragraphe', 'resume', 'theme', 'question', 'essentiel'],
      sampleAnswer: 'On observe le titre, le début et la conclusion, puis les mots clés répétés dans les paragraphes.',
      hint: 'Où l’auteur place-t-il souvent son message essentiel ?',
      points: 20,
    },
    {
      id: 'p3_q5',
      prompt: 'Pourquoi la règle de trois (proportionnalité) échoue-t-elle si les grandeurs ne sont pas proportionnelles ?',
      coreConcept: 'Condition de proportionnalité',
      expectedKeywords: ['rapport', 'proportionnel', 'constant', 'double', 'meme', 'variation', 'faux', 'coefficient', 'regle', 'logique'],
      sampleAnswer: 'Parce que la règle de trois suppose un rapport constant : quand l’une double, l’autre doit aussi doubler.',
      hint: 'L’âge d’une personne double-t-il toujours sa taille ?',
      points: 20,
    },
  ],
  stage_s1: [
    {
      id: 's1_q1',
      prompt: 'Au Cycle d’Orientation, pourquoi passe-t-on des exemples concrets aux lettres (algèbre) en mathématiques ?',
      coreConcept: 'Abstraction algébrique',
      expectedKeywords: ['generaliser', 'formule', 'inconnu', 'variable', 'cas', 'resoudre', 'nombre', 'relation', 'universel', 'modele'],
      sampleAnswer: 'Les lettres représentent une valeur inconnue ou variable et permettent d’écrire une formule valable pour tous les cas.',
      hint: 'Que permet de remplacer un chiffre précis par x ?',
      points: 20,
    },
    {
      id: 's1_q2',
      prompt: 'Qu’est-ce qui différencie un simple fait d’une opinion personnelle dans un débat ou une rédaction ?',
      coreConcept: 'Esprit critique et argumentation',
      expectedKeywords: ['preuve', 'verifiable', 'mesure', 'subjectif', 'avis', 'donnee', 'objectif', 'source', 'croire', 'vrai'],
      sampleAnswer: 'Un fait est vérifiable par des preuves ou données objectives, tandis qu’une opinion dépend du point de vue personnel.',
      hint: 'Peut-on vérifier les deux de la même manière ?',
      points: 20,
    },
    {
      id: 's1_q3',
      prompt: 'Pourquoi un commerçant doit-il noter ses ventes et dépenses chaque jour au lieu de se fier à sa mémoire ?',
      coreConcept: 'Traçabilité comptable élémentaire',
      expectedKeywords: ['trace', 'oubli', 'controle', 'erreur', 'perte', 'benefice', 'preuve', 'journal', 'argent', 'suivi'],
      sampleAnswer: 'Pour garder une trace fiable, éviter les oublis et pertes, et connaître exactement son bénéfice réel.',
      hint: 'La mémoire suffit-elle quand il y a 50 clients par jour ?',
      points: 20,
    },
    {
      id: 's1_q4',
      prompt: 'Dans un texte narratif ou informatif, quel rôle jouent les connecteurs logiques (donc, mais, car) ?',
      coreConcept: 'Cohérence textuelle',
      expectedKeywords: ['lien', 'cause', 'consequence', 'opposition', 'logique', 'fluide', 'structure', 'relier', 'idee', 'argumenter'],
      sampleAnswer: 'Ils relient les idées entre elles en indiquant une cause, une conséquence ou une opposition pour rendre le texte clair.',
      hint: 'Quelle différence de sens entre « car » et « mais » ?',
      points: 20,
    },
    {
      id: 's1_q5',
      prompt: 'Pourquoi doit-on convertir toutes les mesures dans la même unité avant de calculer une vitesse ou une aire ?',
      coreConcept: 'Homogénéité des unités',
      expectedKeywords: ['coherence', 'unite', 'erreur', 'km', 'metre', 'comparer', 'exact', 'faux', 'meme', 'conversion'],
      sampleAnswer: 'On ne peut additionner ou diviser que des grandeurs comparables dans la même unité pour éviter de graves erreurs.',
      hint: 'Peut-on additionner 2 mètres et 50 centimètres sans convertir ?',
      points: 20,
    },
  ],
  stage_s2: [
    {
      id: 's2_q1',
      prompt: 'Dans un bilan comptable, pourquoi l’Actif doit-il toujours être exactement égal au Passif ?',
      coreConcept: 'Équilibre patrimonial (Emplois = Ressources)',
      expectedKeywords: ['emploi', 'ressource', 'origine', 'equilibre', 'financement', 'dettes', 'capital', 'meme', 'partie double', 'actif'],
      sampleAnswer: 'Parce que chaque bien possédé (emploi à l’Actif) a nécessairement une origine de financement (ressource au Passif).',
      hint: 'D’où vient l’argent qui a servi à acheter chaque bien de l’entreprise ?',
      points: 20,
    },
    {
      id: 's2_q2',
      prompt: 'Comment distinguer une charge définitive (électricité) d’un investissement (achat d’une machine) ?',
      coreConcept: 'Charge vs Immobilisation',
      expectedKeywords: ['duree', 'annee', 'patrimoine', 'consomme', 'amortissement', 'long terme', 'immobilisation', 'charge', 'resultat', 'usage'],
      sampleAnswer: 'La charge est consommée sur l’exercice, alors que la machine est un actif durable qui sert plusieurs années.',
      hint: 'Combien de temps sert une machine par rapport à une facture mensuelle ?',
      points: 20,
    },
    {
      id: 's2_q3',
      prompt: 'Pourquoi la méthode scientifique exige-t-elle une hypothèse testable avant toute expérience ?',
      coreConcept: 'Démarche expérimentale',
      expectedKeywords: ['tester', 'verifier', 'preuve', 'experience', 'refuter', 'prediction', 'protocole', 'mesure', 'biais', 'objectif'],
      sampleAnswer: 'Une hypothèse testable permet de concevoir un protocole précis pour la confirmer ou la réfuter par des preuves.',
      hint: 'Que faire si une affirmation ne peut jamais être vérifiée ?',
      points: 20,
    },
    {
      id: 's2_q4',
      prompt: 'En quoi un pourcentage de variation est-il souvent plus informatif qu’un montant brut en francs ?',
      coreConcept: 'Taux de croissance relatif',
      expectedKeywords: ['proportion', 'comparer', 'base', 'echelle', 'evolution', 'relatif', 'taille', 'taux', 'initial', 'pourcentage'],
      sampleAnswer: 'Le pourcentage rapporte la variation à la base de départ, ce qui permet de comparer des entreprises de tailles différentes.',
      hint: '+100 000 FC a-t-il le même impact pour un kiosque et une grande usine ?',
      points: 20,
    },
    {
      id: 's2_q5',
      prompt: 'Dans une discussion économique, pourquoi le prix d’un produit change-t-il quand il devient rare ?',
      coreConcept: 'Offre et demande',
      expectedKeywords: ['offre', 'demande', 'rare', 'marche', 'monte', 'acheteur', 'quantite', 'penurie', 'equilibre', 'prix'],
      sampleAnswer: 'Quand l’offre baisse face à une demande stable ou forte, la rareté pousse les prix à la hausse sur le marché.',
      hint: 'Que se passe-t-il si 10 acheteurs veulent les 2 derniers sacs de maïs ?',
      points: 20,
    },
  ],
  stage_s3: [
    {
      id: 's3_q1',
      prompt: 'Pourquoi une entreprise rentable peut-elle malgré tout se retrouver en difficulté de trésorerie (EXETAT) ?',
      coreConcept: 'Décalage résultat vs trésorerie (BFR)',
      expectedKeywords: ['delai', 'client', 'creance', 'stock', 'cash', 'bfr', 'tresorerie', 'encaissement', 'paiement', 'liquidite'],
      sampleAnswer: 'Parce que des ventes à crédit et des stocks élevés immobilisent du cash avant l’encaissement effectif des clients.',
      hint: 'Avoir une facture signée signifie-t-il avoir l’argent en caisse aujourd’hui ?',
      points: 20,
    },
    {
      id: 's3_q2',
      prompt: 'À quoi sert la TVA collectée : constitue-t-elle un revenu propre de l’entreprise ?',
      coreConcept: 'Neutralité fiscale de la TVA',
      expectedKeywords: ['etat', 'impot', 'neutre', 'reverser', 'deductible', 'collectee', 'dette', 'intermediaire', 'fiscale', 'non'],
      sampleAnswer: 'Non, l’entreprise collecte la TVA pour le compte de l’État et reverse la différence entre TVA collectée et déductible.',
      hint: 'À qui appartient réellement la taxe ajoutée sur la facture ?',
      points: 20,
    },
    {
      id: 's3_q3',
      prompt: 'Pourquoi un contrat commercial écrit protège-t-il mieux les deux parties qu’un accord purement verbal ?',
      coreConcept: 'Sécurité juridique des obligations',
      expectedKeywords: ['preuve', 'obligation', 'litige', 'droit', 'clause', 'delai', 'prix', 'signature', 'juge', 'ohada'],
      sampleAnswer: 'L’écrit fixe les obligations, prix et délais avec force de preuve en cas de désaccord ou de litige.',
      hint: 'Que se passe-t-il en cas de conflit 6 mois plus tard ?',
      points: 20,
    },
    {
      id: 's3_q4',
      prompt: 'Dans l’épreuve de synthèse ou dissertation, quel est l’intérêt d’annoncer clairement son plan en introduction ?',
      coreConcept: 'Structuration rhétorique',
      expectedKeywords: ['lecteur', 'guider', 'coherence', 'argument', 'structure', 'clarte', 'partie', 'transition', 'logique', 'correcteur'],
      sampleAnswer: 'Il guide le lecteur, montre la cohérence du raisonnement et annonce comment chaque partie répond à la problématique.',
      hint: 'Pourquoi un correcteur apprécie-t-il une carte avant le voyage ?',
      points: 20,
    },
    {
      id: 's3_q5',
      prompt: 'Si une dérivée d’une fonction de coût est nulle en un point, qu’est-ce que cela indique intuitivement ?',
      coreConcept: 'Optimisation et extremum local',
      expectedKeywords: ['minimum', 'maximum', 'extremum', 'pente', 'nulle', 'variation', 'tangente', 'optimum', 'arret', 'sommet'],
      sampleAnswer: 'La pente devient horizontale : la fonction atteint un possible minimum ou maximum (optimum local).',
      hint: 'Imagine le sommet d’une colline ou le fond d’une vallée.',
      points: 20,
    },
  ],
  stage_u0: [
    {
      id: 'u0_q1',
      prompt: 'Pourquoi la prise de notes active (reformulation) dépasse-t-elle la recopie mot à mot à l’université ?',
      coreConcept: 'Encodage profond et métacognition',
      expectedKeywords: ['comprendre', 'reformuler', 'synthese', 'memoire', 'sens', 'structure', 'selection', 'actif', 'idee', 'lien'],
      sampleAnswer: 'Reformuler oblige le cerveau à sélectionner l’essentiel et à créer des liens, renforçant compréhension et mémoire.',
      hint: 'Que fait réellement ton cerveau quand tu recopies mécaniquement ?',
      points: 20,
    },
    {
      id: 'u0_q2',
      prompt: 'Qu’est-ce qui distingue une source académique fiable d’un simple message relayé sur les réseaux sociaux ?',
      coreConcept: 'Littératie informationnelle',
      expectedKeywords: ['auteur', 'preuve', 'reference', 'verification', 'pairs', 'donnee', 'methode', 'institution', 'date', 'source'],
      sampleAnswer: 'Une source fiable identifie son auteur, sa méthode, ses données vérifiables et ses références évaluées par les pairs.',
      hint: 'Quels critères vérifies-tu avant de citer un document dans un travail ?',
      points: 20,
    },
    {
      id: 'u0_q3',
      prompt: 'Pourquoi une moyenne arithmétique peut-elle être trompeuse lorsqu’il existe une valeur extrême ?',
      coreConcept: 'Robustesse statistique (moyenne vs médiane)',
      expectedKeywords: ['extreme', 'biais', 'mediane', 'repartition', 'ecart', 'fausser', 'dispersion', 'groupe', 'salaire', 'tire'],
      sampleAnswer: 'Une valeur très haute ou très basse tire la moyenne ; la médiane décrit mieux le niveau typique du groupe.',
      hint: 'Que devient la moyenne des salaires si un milliardaire entre dans la pièce ?',
      points: 20,
    },
    {
      id: 'u0_q4',
      prompt: 'En économie, pourquoi le coût d’opportunité est-il indispensable avant de choisir un projet ?',
      coreConcept: 'Arbitrage sous contrainte de ressources',
      expectedKeywords: ['renonce', 'alternative', 'choix', 'ressource', 'rare', 'meilleur', 'valeur', 'arbitrage', 'cout', 'temps'],
      sampleAnswer: 'Chaque choix implique de renoncer à une alternative ; évaluer ce sacrifice permet d’allouer les ressources efficacement.',
      hint: 'Que perds-tu en choisissant l’option A plutôt que l’option B ?',
      points: 20,
    },
    {
      id: 'u0_q5',
      prompt: 'Pourquoi la rigueur logique exige-t-elle de ne pas confondre corrélation et causalité ?',
      coreConcept: 'Inférence causale',
      expectedKeywords: ['cause', 'hasard', 'troisieme', 'facteur', 'lien', 'statistique', 'simultan', 'preuve', 'effet', 'confondre'],
      sampleAnswer: 'Deux phénomènes peuvent évoluer ensemble par hasard ou à cause d’un troisième facteur sans que l’un cause l’autre.',
      hint: 'Les ventes de glaces et les coups de soleil montent ensemble : lequel cause l’autre ?',
      points: 20,
    },
  ],
  stage_u1: [
    {
      id: 'u1_q1',
      prompt: 'Selon le principe SYSCOHADA de prudence, pourquoi enregistre-t-on une perte probable mais jamais un gain latent ?',
      coreConcept: 'Principe de prudence comptable',
      expectedKeywords: ['survaluer', 'risque', 'sincere', 'provision', 'prudence', 'patrimoine', 'realise', 'perte', 'gain', 'fiable'],
      sampleAnswer: 'Pour éviter de gonfler artificiellement les capitaux propres et offrir une image fidèle et prudente aux tiers.',
      hint: 'Quel risque y a-t-il à présenter une situation plus belle que la réalité ?',
      points: 20,
    },
    {
      id: 'u1_q2',
      prompt: 'Pourquoi la valeur d’un franc reçu aujourd’hui est-elle supérieure à un franc reçu dans un an ?',
      coreConcept: 'Valeur temporelle de l’argent',
      expectedKeywords: ['inflation', 'interet', 'risque', 'placer', 'investir', 'capitalisation', 'actualisation', 'temps', 'pouvoir', 'taux'],
      sampleAnswer: 'À cause de l’inflation, du risque et de la possibilité d’investir l’argent disponible aujourd’hui pour produire un intérêt.',
      hint: 'Que peux-tu faire d’un franc aujourd’hui que tu ne peux pas encore faire dans un an ?',
      points: 20,
    },
    {
      id: 'u1_q3',
      prompt: 'En droit des affaires OHADA, quel est le rôle principal de l’immatriculation au RCCM ?',
      coreConcept: 'Publicité légale et personnalité juridique',
      expectedKeywords: ['existence', 'legale', 'registre', 'credit', 'opposable', 'tiers', 'identite', 'commerce', 'rccm', 'transparence'],
      sampleAnswer: 'Elle atteste officiellement l’existence du commerçant ou de la société et rend ses actes opposables aux tiers.',
      hint: 'Comment un fournisseur vérifie-t-il qu’une société existe légalement ?',
      points: 20,
    },
    {
      id: 'u1_q4',
      prompt: 'Pourquoi calcule-t-on le seuil de rentabilité (point mort) avant de lancer un nouveau produit ?',
      coreConcept: 'Analyse Coût-Volume-Profit',
      expectedKeywords: ['fixe', 'variable', 'marge', 'couvrir', 'minimum', 'volume', 'benefice', 'perte', 'risque', 'equilibre'],
      sampleAnswer: 'Pour savoir quel volume minimal de ventes couvre les charges fixes avant de commencer à dégager un bénéfice.',
      hint: 'Combien d’unités vendre juste pour ne pas perdre d’argent ?',
      points: 20,
    },
    {
      id: 'u1_q5',
      prompt: 'Pourquoi une entreprise sépare-t-elle le patrimoine personnel du dirigeant de celui de la société ?',
      coreConcept: 'Personnalité morale et séparation patrimoniale',
      expectedKeywords: ['responsabilite', 'limite', 'patrimoine', 'creancier', 'risque', 'societe', 'dirigeant', 'abus', 'compte', 'ohada'],
      sampleAnswer: 'Pour protéger la lecture financière, limiter le risque des associés et respecter les droits des créanciers sociaux.',
      hint: 'Que se passe-t-il si le patron paie ses courses personnelles avec la caisse de la PME ?',
      points: 20,
    },
  ],
  stage_u2: [
    {
      id: 'u2_q1',
      prompt: 'Pourquoi le fonds de roulement (FR) doit-il idéalement couvrir le besoin en fonds de roulement (BFR) ?',
      coreConcept: 'Équilibre fonctionnel du bilan',
      expectedKeywords: ['tresorerie', 'long terme', 'cycle', 'exploitation', 'stable', 'ressource', 'liquidite', 'bfr', 'positif', 'financer'],
      sampleAnswer: 'Pour financer le cycle d’exploitation par des ressources stables et éviter une trésorerie nette structurellement négative.',
      hint: 'Quelle conséquence si FR < BFR durablement ?',
      points: 20,
    },
    {
      id: 'u2_q2',
      prompt: 'En comptabilité analytique, quelle erreur risque-t-on si on répartit les charges indirectes au hasard ?',
      coreConcept: 'Clés de répartition et coût de revient',
      expectedKeywords: ['cout', 'prix', 'marge', 'fausser', 'decision', 'produit', 'subvention', 'rentable', 'allocation', 'abc'],
      sampleAnswer: 'On fausse le coût de revient de chaque produit, risquant d’arrêter un produit rentable ou de vendre un autre à perte.',
      hint: 'Quel impact sur le prix de vente d’un produit mal évalué ?',
      points: 20,
    },
    {
      id: 'u2_q3',
      prompt: 'En gestion des ressources humaines, pourquoi un salaire compétitif ne suffit-il pas toujours à retenir les talents ?',
      coreConcept: 'Motivation intrinsèque et rétention',
      expectedKeywords: ['culture', 'reconnaissance', 'formation', 'evolution', 'climat', 'sens', 'equilibre', 'management', 'confiance', 'motivation'],
      sampleAnswer: 'La reconnaissance, les perspectives d’évolution, le sens du travail et la qualité du management pèsent autant que la paie.',
      hint: 'Quelles raisons poussent quelqu’un à quitter un emploi pourtant bien payé ?',
      points: 20,
    },
    {
      id: 'u2_q4',
      prompt: 'Pourquoi réalise-t-on une analyse de sensibilité sur un modèle financier avant d’emprunter ?',
      coreConcept: 'Gestion du risque et scénarios',
      expectedKeywords: ['scenario', 'pire', 'risque', 'taux', 'vente', 'robustesse', 'resistance', 'marge', 'choc', 'stress'],
      sampleAnswer: 'Pour tester la résistance du projet face à une baisse des ventes ou une hausse des taux avant de s’engager.',
      hint: 'Que faire si les ventes sont 20 % plus faibles que prévu ?',
      points: 20,
    },
    {
      id: 'u2_q5',
      prompt: 'Quelle différence fondamentale oppose une stratégie de différenciation à une stratégie de domination par les coûts ?',
      coreConcept: 'Stratégie concurrentielle (Porter)',
      expectedKeywords: ['valeur', 'qualite', 'marque', 'prix', 'volume', 'marge', 'cout', 'client', 'innovation', 'positionnement'],
      sampleAnswer: 'La différenciation justifie une prime de prix par une valeur unique ; la domination par les coûts gagne par le volume et l’efficience.',
      hint: 'Comment deux concurrents peuvent-ils réussir en visant des avantages opposés ?',
      points: 20,
    },
  ],
  stage_u3: [
    {
      id: 'u3_q1',
      prompt: 'Pourquoi l’audit interne doit-il être indépendant de la direction opérationnelle qu’il contrôle ?',
      coreConcept: 'Séparation des fonctions et gouvernance',
      expectedKeywords: ['conflit', 'interet', 'objectivite', 'fraude', 'controle', 'independant', 'fiabilite', 'gouvernance', 'biais', 'transparence'],
      sampleAnswer: 'Pour préserver l’objectivité, éviter les conflits d’intérêts et détecter les risques ou fraudes sans pression.',
      hint: 'Peut-on juger impartialement son propre travail ?',
      points: 20,
    },
    {
      id: 'u3_q2',
      prompt: 'Dans l’évaluation d’un investissement, pourquoi le couple VAN / TRI peut-il donner un classement différent ?',
      coreConcept: 'Critères DCF et réinvestissement',
      expectedKeywords: ['taille', 'flux', 'reinvestissement', 'taux', 'actualisation', 'echelle', 'projet', 'valeur', 'van', 'tri'],
      sampleAnswer: 'À cause des différences de taille des projets, du profil des flux et de l’hypothèse implicite de taux de réinvestissement.',
      hint: 'La VAN mesure un montant absolu, le TRI un taux relatif.',
      points: 20,
    },
    {
      id: 'u3_q3',
      prompt: 'Pourquoi une étude de marché sérieuse combine-t-elle données quantitatives et entretiens qualitatifs ?',
      coreConcept: 'Triangulation méthodologique',
      expectedKeywords: ['pourquoi', 'combien', 'comportement', 'chiffre', 'biais', 'besoin', 'validation', 'sample', 'profondeur', 'mixte'],
      sampleAnswer: 'Les chiffres mesurent le volume et les tendances tandis que le qualitatif explique les motivations et freins réels.',
      hint: 'Un sondage dit « combien », mais qu’est-ce qui dit « pourquoi » ?',
      points: 20,
    },
    {
      id: 'u3_q4',
      prompt: 'Quel risque opérationnel cache une entreprise qui dépend d’un seul client pour 80 % de son chiffre d’affaires ?',
      coreConcept: 'Risque de concentration',
      expectedKeywords: ['dependance', 'concentration', 'perte', 'negociation', 'faillite', 'diversifier', 'pouvoir', 'marge', 'client', 'risque'],
      sampleAnswer: 'Elle subit une forte dépendance, un faible pouvoir de négociation et un risque brutal de faillite si ce client part.',
      hint: 'Que se passe-t-il si ce client change de fournisseur demain ?',
      points: 20,
    },
    {
      id: 'u3_q5',
      prompt: 'En vue du mémoire de Licence 3, pourquoi la problématique doit-elle être formulée avant le terrain ?',
      coreConcept: 'Design de recherche',
      expectedKeywords: ['direction', 'fil', 'hypothese', 'questionnaire', 'dispersion', 'objectif', 'analyse', 'cadrer', 'pertinent', 'guide'],
      sampleAnswer: 'Elle cadre les hypothèses et guide le choix des données à collecter afin d’éviter la dispersion inutile.',
      hint: 'Comment savoir quelles questions poser sur le terrain sans question directrice ?',
      points: 20,
    },
  ],
  stage_m_prof: [
    {
      id: 'mp_q1',
      prompt: 'Pourquoi un plan de restructuration financière commence-t-il par sécuriser les liquidités à 90 jours ?',
      coreConcept: 'Gestion de crise et cash-flow',
      expectedKeywords: ['survie', 'cash', 'paiement', 'court terme', 'salaires', 'fournisseur', 'temps', 'negocier', 'defaut', 'liquidite'],
      sampleAnswer: 'Parce que la liquidité à court terme assure la continuité d’exploitation et achète le temps nécessaire pour renégocier.',
      hint: 'Peut-on déployer une stratégie à 5 ans si l’entreprise est à court de cash ce mois-ci ?',
      points: 20,
    },
    {
      id: 'mp_q2',
      prompt: 'En pilotage stratégique (Balanced Scorecard), pourquoi ne pas suivre uniquement des indicateurs financiers passés ?',
      coreConcept: 'Indicateurs avancés vs retardés',
      expectedKeywords: ['avance', 'retard', 'client', 'processus', 'innovation', 'future', 'performance', 'equipe', 'durable', 'apprentissage'],
      sampleAnswer: 'Les indicateurs financiers sont retardés ; suivre clients, processus et compétences permet d’anticiper la performance future.',
      hint: 'Conduire uniquement dans le rétroviseur suffit-il ?',
      points: 20,
    },
    {
      id: 'mp_q3',
      prompt: 'Pourquoi la gouvernance ESG et l’éthique fiscale créent-elles désormais de la valeur à long terme ?',
      coreConcept: 'Création de valeur durable et coût du capital',
      expectedKeywords: ['reputation', 'risque', 'financement', 'confiance', 'sanction', 'investisseur', 'client', 'durable', 'cout', 'ethique'],
      sampleAnswer: 'Elles réduisent les risques juridiques et réputationnels, renforcent la confiance et facilitent l’accès au financement.',
      hint: 'Comment réagissent banques et clients face à un scandale fiscal ?',
      points: 20,
    },
    {
      id: 'mp_q4',
      prompt: 'Lors d’une fusion-acquisition, pourquoi la majorité des échecs proviennent-ils de l’intégration post-deal ?',
      coreConcept: 'Synergies opérationnelles et culturelles',
      expectedKeywords: ['culture', 'talent', 'systeme', 'synergie', 'communication', 'gouvernance', 'depart', 'processus', 'execution', 'integration'],
      sampleAnswer: 'Des cultures incompatibles, la perte de talents clés et des systèmes mal alignés détruisent les synergies attendues.',
      hint: 'Signer le contrat garantit-il que deux équipes sauront travailler ensemble ?',
      points: 20,
    },
    {
      id: 'mp_q5',
      prompt: 'Comment arbitrer entre croissance rapide et rentabilité dans un marché africain en forte expansion ?',
      coreConcept: 'Allocation de capital et efficience',
      expectedKeywords: ['capital', 'marge', 'croissance', 'cash', 'cout', 'acquisition', 'retention', 'discipline', 'unit', 'equilibre'],
      sampleAnswer: 'En vérifiant la rentabilité unitaire (LTV/CAC), la tenue du cash et la capacité opérationnelle à absorber la croissance.',
      hint: 'Grandir vite en perdant sur chaque vente crée-t-il de la valeur ?',
      points: 20,
    },
  ],
  stage_doc: [
    {
      id: 'doc_q1',
      prompt: 'Quelle différence épistémologique sépare la contribution théorique d’une simple étude de cas descriptive ?',
      coreConcept: 'Généralisation analytique et apport doctoral',
      expectedKeywords: ['theorie', 'modele', 'concept', 'generaliser', 'cadre', 'mecanisme', 'nouveau', 'expliquer', 'litterature', 'validite'],
      sampleAnswer: 'Une thèse construit ou affine un modèle explicatif transférable qui fait avancer la littérature au-delà d’un cas isolé.',
      hint: 'Que doit retenir un chercheur travaillant sur un autre pays ?',
      points: 20,
    },
    {
      id: 'doc_q2',
      prompt: 'Pourquoi l’énoncé des limites méthodologiques renforce-t-il la crédibilité d’une recherche doctorale ?',
      coreConcept: 'Intégrité scientifique et falsifiabilité',
      expectedKeywords: ['transparence', 'rigoureux', 'biais', 'portee', 'replicabilite', 'confiance', 'honnetete', 'critique', 'limite', 'valide'],
      sampleAnswer: 'Il prouve la lucidité du chercheur, délimite la portée des conclusions et ouvre des pistes vérifiables pour la suite.',
      hint: 'Qu’attend un jury face à une conclusion prétendue parfaite ?',
      points: 20,
    },
    {
      id: 'doc_q3',
      prompt: 'Comment l’endogénéité peut-elle invalider une régression économétrique pourtant très significative (R² élevé) ?',
      coreConcept: 'Identification causale économétrique',
      expectedKeywords: ['causalite', 'inverse', 'omise', 'variable', 'biais', 'instrument', 'erreur', 'correlation', 'mesure', 'endogene'],
      sampleAnswer: 'Une causalité inverse ou variable omise corrélée au résidu biaise les coefficients et empêche toute interprétation causale.',
      hint: 'Un R² élevé garantit-il l’absence de biais d’estimation ?',
      points: 20,
    },
    {
      id: 'doc_q4',
      prompt: 'Pourquoi la réplicabilité et l’archivage des protocoles sont-ils cruciaux en recherche appliquée ?',
      coreConcept: 'Science ouverte et reproductibilité',
      expectedKeywords: ['verifier', 'reproduire', 'code', 'donnee', 'protocole', 'confiance', 'cumulatif', 'audit', 'erreur', 'science'],
      sampleAnswer: 'Ils permettent à la communauté de vérifier, reproduire et enrichir les résultats sans dépendre de la seule confiance.',
      hint: 'Un résultat non reproductible peut-il fonder une politique publique ?',
      points: 20,
    },
    {
      id: 'doc_q5',
      prompt: 'Comment traduire un résultat scientifique complexe en recommandation actionnable pour un décideur public ?',
      coreConcept: 'Transfert science-politique',
      expectedKeywords: ['decision', 'cout', 'impact', 'simple', 'priorite', 'indicateur', 'risque', 'mise en oeuvre', 'clair', 'option'],
      sampleAnswer: 'En synthétisant les effets mesurés, les coûts, les risques et des options priorisées avec des indicateurs de suivi.',
      hint: 'De quoi un ministre a-t-il besoin pour trancher en 5 minutes ?',
      points: 20,
    },
  ],
  stage_pro: [
    {
      id: 'pro_q1',
      prompt: 'En posture de dirigeant ou d’homme d’État, pourquoi la vision ne suffit-elle jamais sans exécution institutionnelle ?',
      coreConcept: 'Gouvernance et capacité d’exécution',
      expectedKeywords: ['institution', 'processus', 'responsabilite', 'mesure', 'ressource', 'equipe', 'resultat', 'suivi', 'execution', 'systeme'],
      sampleAnswer: 'Seules des institutions redevables, des ressources alignées et un suivi rigoureux transforment une vision en impact réel.',
      hint: 'Pourquoi de bons discours échouent-ils souvent sur le terrain ?',
      points: 20,
    },
    {
      id: 'pro_q2',
      prompt: 'Comment prévenir la dérive court-termiste lorsque les marchés ou la pression publique réclament des résultats immédiats ?',
      coreConcept: 'Leadership intergénérationnel et résilience',
      expectedKeywords: ['horizon', 'long terme', 'transparence', 'discipline', 'indicateur', 'patrimoine', 'dette', 'confiance', 'equilibre', 'vision'],
      sampleAnswer: 'Par un cadre de redevabilité transparent associant livrables intermédiaires et protection des équilibres de long terme.',
      hint: 'Comment équilibrer résultats visibles aujourd’hui et solidité dans 10 ans ?',
      points: 20,
    },
    {
      id: 'pro_q3',
      prompt: 'Pourquoi la diversification économique est-elle indispensable à la souveraineté financière d’un pays ou d’un groupe ?',
      coreConcept: 'Résilience macroéconomique',
      expectedKeywords: ['choc', 'dependance', 'matiere', 'valeur', 'industrie', 'resilience', 'stabilite', 'export', 'diversifier', 'risque'],
      sampleAnswer: 'Elle réduit l’exposition aux chocs externes, stabilise les recettes et crée davantage de valeur ajoutée et d’emplois.',
      hint: 'Que se passe-t-il si une seule matière première perd 40 % de sa valeur ?',
      points: 20,
    },
    {
      id: 'pro_q4',
      prompt: 'Quel rôle joue la transmission des compétences (mentorat, école, recherche) dans la pérennité d’une organisation ?',
      coreConcept: 'Capital humain et succession',
      expectedKeywords: ['releve', 'savoir', 'transmission', 'autonomie', 'talent', 'memoire', 'mentorat', 'continuite', 'culture', 'former'],
      sampleAnswer: 'Former la relève évite la dépendance à une seule personne, capitalise le savoir et assure la continuité de l’œuvre.',
      hint: 'Une institution qui s’arrête après le départ de son fondateur est-elle solide ?',
      points: 20,
    },
    {
      id: 'pro_q5',
      prompt: 'En arbitrage éthique complexe, quel critère ultime devrait guider une décision ayant des effets sur des milliers de vies ?',
      coreConcept: 'Éthique de responsabilité et intérêt général',
      expectedKeywords: ['interet', 'general', 'equite', 'dignite', 'transparence', 'redevabilite', 'impact', 'justice', 'ethique', 'proteger'],
      sampleAnswer: 'La primauté de l’intérêt général, de la dignité humaine et de l’équité, documentée par une évaluation transparente des impacts.',
      hint: 'Comment trancher quand gain économique et bien commun s’opposent ?',
      points: 20,
    },
  ],
};

export function getStageIntuitionQuestions(stageId: string): StageIntuitionQuestion[] {
  return STAGE_INTUITION_BANK[stageId] || STAGE_INTUITION_BANK.stage_m1;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function evaluateStageIntuitionDeterministic(
  questions: StageIntuitionQuestion[],
  answers: Record<string, string>
): StageIntuitionEvaluationResult {
  const breakdown: StageIntuitionQuestionBreakdown[] = questions.map((q) => {
    const rawAnswer = (answers[q.id] || '').trim();
    const norm = normalizeText(rawAnswer);
    const words = norm ? norm.split(' ').filter((w) => w.length >= 2) : [];

    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];
    const seenStems = new Set<string>();

    for (const kw of q.expectedKeywords) {
      const nkw = normalizeText(kw);
      if (!nkw || seenStems.has(nkw)) continue;
      seenStems.add(nkw);
      const hit =
        norm.includes(nkw) ||
        (nkw.length >= 5 && words.some((w) => w.startsWith(nkw.slice(0, 5))));
      if (hit) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    // Effort & structure component (up to 6 pts) + Concept/Keyword precision (up to 14 pts) = 20 pts
    let effortPts = 0;
    if (rawAnswer.length >= 8 && words.length >= 2) effortPts = 3;
    if (rawAnswer.length >= 22 && words.length >= 5) effortPts = 5;
    if (rawAnswer.length >= 45 && words.length >= 8) effortPts = 6;

    // Matching 1 keyword gives meaningful credit, 2-3 keywords reaches near full concept credit
    const matchCount = matchedKeywords.length;
    let conceptPts = 0;
    if (matchCount === 1) conceptPts = 6;
    else if (matchCount === 2) conceptPts = 10;
    else if (matchCount === 3) conceptPts = 12;
    else if (matchCount >= 4) conceptPts = 14;

    // Very short single-word lucky guess capped modestly
    const rawScore = words.length === 0 ? 0 : Math.min(q.points, effortPts + conceptPts);

    let feedback = '';
    if (words.length === 0) {
      feedback = 'Aucune réponse saisie. Formulez votre intuition en une phrase simple.';
    } else if (rawScore >= 16) {
      feedback = `Excellente intuition sur « ${q.coreConcept} ». Votre raisonnement mobilise les notions clés.`;
    } else if (rawScore >= 10) {
      feedback = `Bonne piste sur « ${q.coreConcept} ». Précisez encore le lien avec : ${missingKeywords
        .slice(0, 2)
        .join(', ')}.`;
    } else {
      feedback = `Intuition enregistrée mais trop brève ou partielle pour « ${q.coreConcept} ». Relisez l’indice : ${q.hint}`;
    }

    return {
      questionId: q.id,
      answer: rawAnswer,
      score: rawScore,
      maxScore: q.points,
      matchedKeywords,
      missingKeywords: missingKeywords.slice(0, 3),
      feedback,
    };
  });

  const totalScore = breakdown.reduce((sum, item) => sum + item.score, 0);
  const totalMax = Math.max(1, breakdown.reduce((sum, item) => sum + item.maxScore, 0));
  const scorePct = Math.round((totalScore / totalMax) * 100);
  const allAnswered = questions.every((q) => (answers[q.id] || '').trim().length >= 5);

  const unlocked = allAnswered && scorePct >= 25;
  const xpAwarded = !unlocked
    ? 0
    : scorePct >= 80
    ? 60
    : scorePct >= 60
    ? 40
    : scorePct >= 40
    ? 25
    : 15;

  const impactLabel = !unlocked
    ? 'Palier encore verrouillé'
    : scorePct >= 80
    ? 'Maîtrise intuitive élevée'
    : scorePct >= 60
    ? 'Bonne base intuitive'
    : scorePct >= 40
    ? 'Bases à consolider'
    : 'Accès ouvert avec accompagnement';

  const impactSummary = !unlocked
    ? 'Répondez aux 5 questions avec une vraie phrase pour atteindre au moins 25 % et débloquer ce palier.'
    : scorePct >= 80
    ? `Palier débloqué avec bonus maximal : +${xpAwarded} XP (0 AC tant que le gel pré-monétisation est actif) et repères clés acquis.`
    : scorePct >= 60
    ? `Palier débloqué : +${xpAwarded} XP. Vos acquis initiaux vous permettent d’aborder les cours sereinement.`
    : scorePct >= 40
    ? `Palier débloqué : +${xpAwarded} XP. Lisez bien les pistes de consolidation avant le premier cours.`
    : `Palier débloqué (effort validé) : +${xpAwarded} XP. Revenez sur vos notes après le premier chapitre pour renforcer ces bases.`;

  return {
    scorePct,
    deterministicScorePct: scorePct,
    hybridMode: 'deterministic_only',
    xpAwarded,
    impactLabel,
    impactSummary,
    unlocked,
    breakdown,
  };
}

/**
 * Hybrid non-AI-exclusive scoring:
 * 70% deterministic rubric + 30% optional AI qualitative assessment.
 * Guarantees the AI alone can NEVER dictate or block the learner's score.
 */
export function combineHybridIntuitionScore(
  deterministic: StageIntuitionEvaluationResult,
  aiScorePct: number | undefined,
  aiSummary?: string
): StageIntuitionEvaluationResult {
  if (typeof aiScorePct !== 'number' || Number.isNaN(aiScorePct)) {
    return deterministic;
  }
  const boundedAi = Math.max(0, Math.min(100, Math.round(aiScorePct)));
  const combined = Math.round(deterministic.deterministicScorePct * 0.7 + boundedAi * 0.3);
  const allAnswered = deterministic.breakdown.every((b) => b.answer.trim().length >= 5);
  const unlocked = allAnswered && combined >= 25;
  const xpAwarded = !unlocked
    ? 0
    : combined >= 80
    ? 60
    : combined >= 60
    ? 40
    : combined >= 40
    ? 25
    : 15;

  const impactLabel = !unlocked
    ? 'Palier encore verrouillé'
    : combined >= 80
    ? 'Maîtrise intuitive élevée (hybride)'
    : combined >= 60
    ? 'Bonne base intuitive (hybride)'
    : combined >= 40
    ? 'Bases à consolider (hybride)'
    : 'Accès ouvert avec accompagnement';

  const impactSummary = !unlocked
    ? 'Score hybride insuffisant (< 25 %). Enrichissez vos réponses et validez à nouveau.'
    : `Palier débloqué ! Note hybride : ${combined}% (70 % grille déterministe : ${deterministic.deterministicScorePct}% + 30 % analyse pédagogique : ${boundedAi}%). Impact : +${xpAwarded} XP (0 AC — gel pré-monétisation).`;

  return {
    ...deterministic,
    scorePct: combined,
    aiScorePct: boundedAi,
    hybridMode: 'hybrid_deterministic_ai',
    xpAwarded,
    unlocked,
    impactLabel,
    impactSummary,
    aiSummary,
  };
}
