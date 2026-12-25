export interface TutorialProjectStep {
  id: string;
  stepNumber: number;
  title: string;
  instruction: string;
  hint: string;
  exampleSnippet: string;
  checkQuestion: string;
  checkOptions: string[];
  correctIndex: number;
  detailedExplanation: string;
  memoryAnchor: string;
}

export interface TutorialProject {
  stageId: string;
  stageOrder: number;
  stageTitle: string;
  phaseBadge: string;
  projectTitle: string;
  realWorldObjective: string;
  workedExampleModel: {
    title: string;
    scenario: string;
    walkthroughSteps: string[];
    finalTakeaway: string;
  };
  steps: TutorialProjectStep[];
  finalDeliverablePrompt: string;
}

export const TUTORIAL_PROJECTS: TutorialProject[] = [
  {
    stageId: 'stage_m1',
    stageOrder: 1,
    stageTitle: '1re Année Maternelle (Petite Section)',
    phaseBadge: 'Éveil Maternelle · 1/16',
    projectTitle: 'Mon Petit Panier des Couleurs, Formes & Premiers Chiffres',
    realWorldObjective:
      'Apprendre à observer, nommer, trier et compter de 1 à 5 objets du quotidien comme un petit explorateur ordonné.',
    workedExampleModel: {
      title: 'Exemple Modèle : Le Tri du Panier de Fruits',
      scenario:
        'Sur la table de la classe, Maîtresse Clarisse pose 2 tomates rouges bien rondes et 1 cube en bois bleu.',
      walkthroughSteps: [
        'Étape 1 — Je regarde avec attention : les tomates sont rouges et rondes ; le cube est bleu et a des coins.',
        'Étape 2 — Je sépare les familles : je mets les tomates ensemble dans le panier rouge, et le cube dans la boîte bleue.',
        'Étape 3 — Je compte en touchant du doigt : « 1 tomate, 2 tomates » = 2 objets dans le panier rouge.',
        'Étape 4 — Je partage poliment : je donne 1 tomate à mon camarade et j’en garde 1 pour moi.',
      ],
      finalTakeaway: 'Trier puis compter un par un permet de ne jamais se mélanger ni oublier un objet.',
    },
    steps: [
      {
        id: 'tp_m1_s1',
        stepNumber: 1,
        title: 'Observer & Nommer les Couleurs Vives',
        instruction:
          'Regarde autour de toi ou sur les cartes de la classe : associe chaque objet à sa couleur exacte (rouge, jaune, bleu, vert).',
        hint: 'Pense aux fruits et à la nature : la tomate mûre est rouge, la banane est jaune, la feuille est verte.',
        exampleSnippet: 'Tomate -> Rouge | Banane mûre -> Jaune | Ciel clair -> Bleu.',
        checkQuestion: 'Quelle couleur correspond à une banane bien mûre dans ton panier ?',
        checkOptions: ['Jaune', 'Bleu', 'Gris', 'Noir'],
        correctIndex: 0,
        detailedExplanation:
          'La banane mûre a une couleur jaune vive et lumineuse. Associer une couleur à un objet réel aide ton cerveau à la retenir pour toujours.',
        memoryAnchor: 'Banane = Soleil = Jaune ; Tomate = Cœur = Rouge.',
      },
      {
        id: 'tp_m1_s2',
        stepNumber: 2,
        title: 'Distinguer le Rond qui Roule et le Carré avec Coins',
        instruction:
          'Passe ton doigt tout autour d’une balle ronde, puis tout autour d’un cube carré pour sentir la différence.',
        hint: 'Un rond n’a aucun coin qui pique ; un carré a 4 coins et 4 côtés bien droits.',
        exampleSnippet: 'La balle roule sur la table car elle est ronde. Le cube reste sage sur sa face plate.',
        checkQuestion: 'Pourquoi la balle roule-t-elle facilement quand tu la pousses doucement ?',
        checkOptions: [
          'Parce qu’elle est ronde et n’a aucun coin pour la bloquer',
          'Parce qu’elle a 4 coins pointus',
          'Parce qu’elle est faite en papier plat',
          'Parce qu’elle est carrée',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Une forme ronde (cercle ou boule) a un bord tout lisse sans aucun angle : rien ne l’arrête quand elle tourne.',
        memoryAnchor: 'Le Rond roule sans fin, le Carré a 4 coins et reste bien posé.',
      },
      {
        id: 'tp_m1_s3',
        stepNumber: 3,
        title: 'Compter 1 à 3 Objets en Déplaçant du Doigt',
        instruction:
          'Pose 3 cubes devant toi. Déplace chaque cube d’un côté à l’autre en disant le chiffre exactement quand ton doigt le touche.',
        hint: 'Ne récite pas trop vite comme une chanson : 1 geste = 1 mot !',
        exampleSnippet: 'Je bouge le 1er cube (« un »), puis le 2e (« deux »), puis le 3e (« trois »).',
        checkQuestion: 'Tu as 2 billes dans ta main et Maîtresse Clarisse t’en donne 1 autre. Combien en as-tu maintenant ?',
        checkOptions: ['3 billes', '1 bille', '5 billes', '0 bille'],
        correctIndex: 0,
        detailedExplanation:
          'Tu avais déjà 2 billes. En ajoutant 1 bille de plus, tu avances d’un chiffre : 1, 2... et 3 !',
        memoryAnchor: '2 doigts levés + 1 doigt levé = 3 doigts levés.',
      },
      {
        id: 'tp_m1_s4',
        stepNumber: 4,
        title: 'Politesse, Partage & Rangement du Panier',
        instruction:
          'Après avoir joué, range chaque objet dans la bonne boîte et dis « Merci » quand un ami t’aide.',
        hint: 'Le travail d’équipe commence par ranger sa place et parler gentiment.',
        exampleSnippet: '« S’il te plaît, passe-moi le cube rouge. Merci beaucoup ! »',
        checkQuestion: 'À la fin de l’atelier des cubes, quel est le bon réflexe d’élève modèle ?',
        checkOptions: [
          'Ranger chaque couleur et forme dans sa boîte en remerciant ses amis',
          'Laisser tous les jouets par terre pour que quelqu’un glisse',
          'Cacher les cubes dans son sac',
          'Crier très fort dans la classe',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Ranger chaque famille dans sa boîte garde la classe propre, évite de perdre les pièces et montre le respect envers les autres.',
        memoryAnchor: 'Chaque chose a sa maison, chaque ami mérite un « Merci ».',
      },
    ],
    finalDeliverablePrompt:
      'Explique avec tes mots quels 3 objets de ta maison ou de ta classe tu as triés et comptés (leur couleur, leur forme et combien ils sont).',
  },
  {
    stageId: 'stage_m2',
    stageOrder: 2,
    stageTitle: '2e Année Maternelle (Moyenne Section)',
    phaseBadge: 'Éveil Maternelle · 2/16',
    projectTitle: 'La Petite Épicerie d’Éveil (Compter jusqu’à 10 & Trier par Taille)',
    realWorldObjective:
      'Structurer une petite table de jeu où l’enfant classe les articles du plus petit au plus grand, compte jusqu’à 10 et partage équitablement.',
    workedExampleModel: {
      title: 'Exemple Modèle : Le Rayon de 6 Mangues & 4 Oranges',
      scenario:
        'Dans la petite épicerie de classe, tu reçois 6 mangues et 4 oranges de tailles différentes.',
      walkthroughSteps: [
        'Étape 1 — Je classe par taille : je place la plus petite mangue à gauche, la moyenne au milieu et la plus grosse à droite.',
        'Étape 2 — Je vérifie la quantité : 6 mangues + 4 oranges = 10 fruits en tout sur l’étagère.',
        'Étape 3 — Je prépare deux assiettes égales pour 2 amis : chacun reçoit 3 mangues et 2 oranges.',
        'Étape 4 — Je reconnais les lettres M (Mangue) et O (Orange) sur les étiquettes.',
      ],
      finalTakeaway: 'Trier par taille et partager en parts égales prépare l’esprit aux mathématiques et au commerce.',
    },
    steps: [
      {
        id: 'tp_m2_s1',
        stepNumber: 1,
        title: 'Comparer Petit, Moyen et Grand',
        instruction: 'Aligne 3 bouteilles ou 3 fruits du plus petit au plus grand sans inverser l’ordre.',
        hint: 'Mets les objets côte à côte sur une table bien plate pour comparer leur hauteur.',
        exampleSnippet: 'Petit gobelet (gauche) → Gobelet moyen (milieu) → Grand gobelet (droite).',
        checkQuestion: 'Si tu alignes trois bâtons du plus petit au plus grand, où places-tu le bâton le plus long ?',
        checkOptions: ['Tout à la fin (à droite)', 'Au tout début', 'Caché sous la table', 'Au milieu'],
        correctIndex: 0,
        detailedExplanation:
          'Dans l’ordre croissant (du plus petit au plus grand), on commence par le plus court et on termine par le plus grand à la fin.',
        memoryAnchor: 'Petit → Moyen → Grand : on monte comme un escalier !',
      },
      {
        id: 'tp_m2_s2',
        stepNumber: 2,
        title: 'Dénombrer de 1 à 10 sans Sauter de Nombre',
        instruction: 'Compte 8 crayons posés en ligne droite en pointant chacun du doigt.',
        hint: 'Après 5, il y a 6, 7, 8, 9, 10 (comme les 5 doigts d’une main puis la deuxième main).',
        exampleSnippet: '5 doigts d’une main + 3 doigts de l’autre main = 8 crayons.',
        checkQuestion: 'Tu as 5 crayons sur la table et tu ajoutes 3 crayons. Combien en as-tu au total ?',
        checkOptions: ['8 crayons', '6 crayons', '10 crayons', '2 crayons'],
        correctIndex: 0,
        detailedExplanation:
          'On part de 5 et on avance de 3 pas : 6 (1er), 7 (2e), 8 (3e). Tu as donc exactement 8 crayons.',
        memoryAnchor: 'Une main complète (5) + 3 doigts = 8.',
      },
      {
        id: 'tp_m2_s3',
        stepNumber: 3,
        title: 'Partager Équitablement entre 2 Amis',
        instruction: 'Prends 6 jetons et donne un jeton à gauche, un jeton à droite, jusqu’à ce qu’il n’en reste plus.',
        hint: 'La distribution 1 pour toi, 1 pour moi garantit que personne n’est lésé.',
        exampleSnippet: '6 jetons partagés entre 2 enfants = 3 jetons chacun.',
        checkQuestion: 'Si tu partages 6 bonbons de façon juste entre 2 enfants, combien chacun reçoit-il ?',
        checkOptions: ['3 bonbons chacun', '5 et 1 bonbon', '2 bonbons chacun', '6 bonbons chacun'],
        correctIndex: 0,
        detailedExplanation:
          '3 + 3 = 6. Quand chaque enfant reçoit 3 bonbons, les deux parts sont parfaitement égales.',
        memoryAnchor: 'Partage juste = même nombre des deux côtés (3 et 3 = 6).',
      },
      {
        id: 'tp_m2_s4',
        stepNumber: 4,
        title: 'Étiqueter avec les Premières Voyelles (A, E, I, O, U)',
        instruction: 'Observe les lettres majuscules sur les paniers : A pour Ananas, O pour Orange.',
        hint: 'Écoute le premier son du mot pour trouver la voyelle qui commence.',
        exampleSnippet: 'O-range commence par O ; A-nanas commence par A.',
        checkQuestion: 'Par quelle voyelle commence le mot « Ananas » ?',
        checkOptions: ['La lettre A', 'La lettre U', 'La lettre I', 'La lettre O'],
        correctIndex: 0,
        detailedExplanation:
          'Quand on prononce « A-na-nas », la bouche s’ouvre grand sur le son « A ».',
        memoryAnchor: 'A comme Ananas, O comme Orange, I comme Image.',
      },
    ],
    finalDeliverablePrompt:
      'Décris ton jeu de petite épicerie : quels objets as-tu rangés du plus petit au plus grand et comment as-tu partagé 6 ou 8 objets avec un camarade ?',
  },
  {
    stageId: 'stage_m3',
    stageOrder: 3,
    stageTitle: '3e Année Maternelle (Grande Section)',
    phaseBadge: 'Éveil Maternelle · 3/16',
    projectTitle: 'Mon Premier Marché des Lettres, Syllabes & Pièces de Jeu',
    realWorldObjective:
      'Assembler des syllabes simples, additionner ou retirer de petites quantités jusqu’à 20 et comprendre la notion d’échange juste.',
    workedExampleModel: {
      title: 'Exemple Modèle : L’Échange au Petit Marché de Classe',
      scenario:
        'Tu as 10 jetons-monnaie et tu veux acheter un petit cahier « MA-MA » qui coûte 4 jetons et un crayon qui coûte 3 jetons.',
      walkthroughSteps: [
        'Étape 1 — Je lis les syllabes simples : M + A = MA, M + A = MA → « MAMA ».',
        'Étape 2 — J’additionne le prix total : 4 jetons + 3 jetons = 7 jetons à payer.',
        'Étape 3 — Je calcule ce qu’il me reste : j’avais 10 jetons, j’en donne 7, il m’en reste 3.',
        'Étape 4 — Je mets 1 jeton dans ma petite tirelire « Épargne » pour demain.',
      ],
      finalTakeaway: 'Lire des syllabes et compter ce qui reste après un échange prépare directement à l’école primaire.',
    },
    steps: [
      {
        id: 'tp_m3_s1',
        stepNumber: 1,
        title: 'Fusionner Consonne + Voyelle en Syllabe',
        instruction: 'Accroche le son d’une consonne (M, P, B, L) avec une voyelle (A, E, I, O, U) pour lire la syllabe.',
        hint: 'Dis le premier son doucement sans t’arrêter jusqu’à la voyelle : Mmmm + A = MA.',
        exampleSnippet: 'P + A = PA | L + A = LA | B + O = BO.',
        checkQuestion: 'Si tu colles la lettre « P » et la lettre « A », quelle syllabe obtiens-tu ?',
        checkOptions: ['PA', 'AP', 'PI', 'PO'],
        correctIndex: 0,
        detailedExplanation:
          'En lisant de gauche à droite, on prononce d’abord le P puis le A : cela forme exactement la syllabe « PA » (comme dans PAPA).',
        memoryAnchor: 'Gauche → Droite : P + A = PA, M + A = MA.',
      },
      {
        id: 'tp_m3_s2',
        stepNumber: 2,
        title: 'Additionner Deux Petits Prix (jusqu’à 20)',
        instruction: 'Additions deux achats en gardant le plus grand nombre dans ta tête et en ajoutant le second.',
        hint: 'Pour 6 + 4, garde 6 dans ta tête et compte 4 doigts : 7, 8, 9, 10.',
        exampleSnippet: '6 jetons (gomme) + 4 jetons (crayon) = 10 jetons.',
        checkQuestion: 'Un livre d’images coûte 8 jetons et une règle coûte 4 jetons. Combien dois-tu payer en tout ?',
        checkOptions: ['12 jetons', '4 jetons', '10 jetons', '15 jetons'],
        correctIndex: 0,
        detailedExplanation:
          'On part de 8 et on ajoute 4 : 9, 10, 11, 12. Le coût total est de 12 jetons.',
        memoryAnchor: '8 + 2 = 10, et il reste encore 2 à ajouter → 12 !',
      },
      {
        id: 'tp_m3_s3',
        stepNumber: 3,
        title: 'Retirer pour Trouver Ce Qui Reste (Soustraction)',
        instruction: 'Quand tu donnes des jetons pour payer, compte ce qu’il reste dans ta main.',
        hint: 'Tu peux barrer ou cacher les jetons déjà donnés et compter seulement ceux qui restent.',
        exampleSnippet: 'J’ai 10 jetons, j’en donne 3 → il reste 7 jetons.',
        checkQuestion: 'Tu as 10 jetons et tu achètes un fruit à 6 jetons. Combien de jetons reste-t-il dans ta poche ?',
        checkOptions: ['4 jetons', '16 jetons', '6 jetons', '2 jetons'],
        correctIndex: 0,
        detailedExplanation:
          'On retire 6 de 10 (10 - 6). Comme 6 + 4 = 10, il reste exactement 4 jetons.',
        memoryAnchor: 'Complément à 10 : 6 et 4 font toujours 10.',
      },
      {
        id: 'tp_m3_s4',
        stepNumber: 4,
        title: 'Comprendre la Tirelire : Garder Avant de Tout Dépenser',
        instruction: 'Décide de mettre au moins 1 ou 2 jetons de côté avant d’acheter une friandise.',
        hint: 'L’argent gardé dans la tirelire permet d’acheter quelque chose de plus utile plus tard.',
        exampleSnippet: 'Sur 4 jetons restants, j’en mets 2 dans la tirelire et je garde 2 pour demain.',
        checkQuestion: 'Pourquoi met-on une pièce dans la tirelire au lieu de tout dépenser tout de suite ?',
        checkOptions: [
          'Pour économiser et pouvoir acheter quelque chose d’important plus tard',
          'Pour jeter les pièces',
          'Parce que les pièces disparaissent si on ne les cache pas',
          'Pour ne jamais savoir compter',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Épargner signifie garder une partie de ce qu’on a aujourd’hui pour construire un projet plus grand demain.',
        memoryAnchor: 'Tirelire aujourd’hui = Grand projet réussi demain.',
      },
    ],
    finalDeliverablePrompt:
      'Invente une petite histoire de marché avec 2 objets que tu achètes, le calcul de la somme totale et ce que tu mets dans ta tirelire.',
  },
  {
    stageId: 'stage_p1',
    stageOrder: 4,
    stageTitle: '1re & 2e Primaire — Degré Élémentaire',
    phaseBadge: 'Fondamentaux Primaire · 4/16',
    projectTitle: 'Mon Carnet de Caisse d’Écolier (Unités, Dizaines & Rendu de Monnaie)',
    realWorldObjective:
      'Maîtriser les additions et soustractions avec retenue, la valeur des billets en CDF et la vérification exacte de la monnaie rendue.',
    workedExampleModel: {
      title: 'Exemple Modèle : Achat de Fournitures Scolaires au Marché',
      scenario:
        'Maman te remet un billet de 5 000 CDF pour acheter 2 cahiers à 1 200 CDF pièce et 1 stylo à 500 CDF.',
      walkthroughSteps: [
        'Étape 1 — Calcul du prix des 2 cahiers : 1 200 CDF + 1 200 CDF = 2 400 CDF.',
        'Étape 2 — Total des achats avec le stylo : 2 400 CDF + 500 CDF = 2 900 CDF.',
        'Étape 3 — Monnaie à recevoir sur 5 000 CDF : 5 000 - 2 900 = 2 100 CDF.',
        'Étape 4 — Contrôle par addition inverse : 2 900 + 2 100 = 5 000 CDF. Aucune erreur !',
      ],
      finalTakeaway: 'Toujours additionner le montant payé et la monnaie rendue : on doit retrouver exactement le billet de départ.',
    },
    steps: [
      {
        id: 'tp_p1_s1',
        stepNumber: 1,
        title: 'Décomposer en Dizaines et Unités',
        instruction: 'Sépare tout nombre à deux ou trois chiffres en paquets de 100, paquets de 10 et unités.',
        hint: 'Dans 47, le 4 vaut 40 (4 dizaines) et le 7 vaut 7 unités.',
        exampleSnippet: '1 500 CDF = 1 billet de 1 000 + 1 billet de 500.',
        checkQuestion: 'Dans le nombre 84, que représente exactement le chiffre 8 ?',
        checkOptions: ['8 dizaines, soit 80 unités', '8 unités simples', '800 unités', '4 dizaines'],
        correctIndex: 0,
        detailedExplanation:
          'Dans notre système décimal, le chiffre de gauche dans un nombre à 2 chiffres indique les dizaines : 8 dizaines = 80.',
        memoryAnchor: 'Gauche = Dizaines (×10) | Droite = Unités (×1).',
      },
      {
        id: 'tp_p1_s2',
        stepNumber: 2,
        title: 'Totaliser Plusieurs Articles Avant de Payer',
        instruction: 'Pose en colonne les prix en alignant bien les unités sous les unités avant d’additionner.',
        hint: 'Ne commence jamais à payer sans avoir calculé la somme totale de ton panier.',
        exampleSnippet: '1 500 + 800 + 200 = 2 500 CDF.',
        checkQuestion: 'Tu achètes un cahier à 1 300 CDF et une boîte de crayons à 1 700 CDF. Quel est le total à payer ?',
        checkOptions: ['3 000 CDF', '2 000 CDF', '2 900 CDF', '4 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          '1 300 + 1 700 : 300 + 700 = 1 000, plus 1 000 + 1 000 = 3 000 CDF exactement.',
        memoryAnchor: '300 + 700 forment 1 000 complet : la retenue monte à gauche.',
      },
      {
        id: 'tp_p1_s3',
        stepNumber: 3,
        title: 'Calculer & Vérifier la Monnaie Rendue',
        instruction: 'Soustrais le prix total du billet donné, puis vérifie en faisant le chemin inverse.',
        hint: 'Prix payé + Monnaie rendue doit toujours égaler le billet remis.',
        exampleSnippet: 'Billet 5 000 - Achat 3 200 = 1 800 CDF rendus. Check : 3 200 + 1 800 = 5 000.',
        checkQuestion: 'Tu donnes un billet de 5 000 CDF pour payer un achat de 3 400 CDF. Combien doit-on te rendre ?',
        checkOptions: ['1 600 CDF', '2 600 CDF', '1 400 CDF', '2 400 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'Pour aller de 3 400 à 4 000 il manque 600, puis de 4 000 à 5 000 il manque 1 000. Total rendu = 1 600 CDF.',
        memoryAnchor: 'Compter par sauts : 3 400 (+600) → 4 000 (+1 000) → 5 000 = 1 600 !',
      },
      {
        id: 'tp_p1_s4',
        stepNumber: 4,
        title: 'Rédiger une Phrase Réponse Complète avec Unité',
        instruction: 'Écris toujours une phrase correcte (Sujet + Verbe + Chiffre + Unité CDF).',
        hint: 'Un nombre tout seul sans « CDF » ne veut pas dire s’il s’agit de francs, de cahiers ou de kilomètres !',
        exampleSnippet: '« Le marchand doit me rendre 1 600 CDF. »',
        checkQuestion: 'Laquelle de ces réponses respecte la règle de rigueur du degré élémentaire ?',
        checkOptions: [
          '« Il reste 1 600 CDF dans la caisse après l’achat. »',
          '« 1600 »',
          '« Beaucoup d’argent »',
          '« 1 600 mètres »',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Une réponse rigoureuse contient toujours le verbe accordé, la valeur exacte et l’unité monétaire (CDF).',
        memoryAnchor: 'Phrase complète = Sujet + Verbe + Nombre + Unité.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige ton petit carnet de caisse de la semaine : 3 dépenses scolaires avec leurs prix en CDF, le total dépensé, et l’argent qui reste dans ton enveloppe.',
  },
  {
    stageId: 'stage_p2',
    stageOrder: 5,
    stageTitle: '3e & 4e Primaire — Degré Moyen',
    phaseBadge: 'Fondamentaux Primaire · 5/16',
    projectTitle: 'Mini-Kiosque de Classe : Prix de Revient, Vente & Bénéfice Brut',
    realWorldObjective:
      'Utiliser la multiplication et la division pour calculer le prix d’achat d’un lot, le prix de vente total et le bénéfice réel dégagé.',
    workedExampleModel: {
      title: 'Exemple Modèle : Vente de Jus Frais à la Récréation',
      scenario:
        'Une classe achète 1 pack de 12 bouteilles d’eau pour 9 600 CDF et revend chaque bouteille à 1 000 CDF.',
      walkthroughSteps: [
        'Étape 1 — Coût unitaire d’achat : 9 600 ÷ 12 = 800 CDF par bouteille.',
        'Étape 2 — Recette totale des ventes : 12 × 1 000 = 12 000 CDF encaissés.',
        'Étape 3 — Bénéfice brut réalisé : 12 000 - 9 600 = 2 400 CDF (soit 200 CDF par bouteille).',
        'Étape 4 — Contrôle orthographique : « Les élèves ont vendu douze bouteilles. »',
      ],
      finalTakeaway: 'Ce qu’on encaisse (Recette) n’est pas le Bénéfice : il faut toujours retirer le coût d’achat.',
    },
    steps: [
      {
        id: 'tp_p2_s1',
        stepNumber: 1,
        title: 'Calculer le Prix Unitaire par Division',
        instruction: 'Divise le prix total du carton par le nombre exact d’articles qu’il contient.',
        hint: 'Prix d’un article = Prix du lot ÷ Quantité.',
        exampleSnippet: '10 cahiers coûtent 15 000 CDF → 1 cahier coûte 15 000 ÷ 10 = 1 500 CDF.',
        checkQuestion: 'Un carton de 8 stylos coûte 4 000 CDF. Quel est le coût d’un seul stylo ?',
        checkOptions: ['500 CDF', '3 200 CDF', '400 CDF', '800 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'On partage 4 000 CDF en 8 parts égales : 40 ÷ 8 = 5, donc 4 000 ÷ 8 = 500 CDF par stylo.',
        memoryAnchor: 'Du lot vers l’unité → Division ; de l’unité vers le lot → Multiplication.',
      },
      {
        id: 'tp_p2_s2',
        stepNumber: 2,
        title: 'Distinguer Chiffre d’Affaires (Recette) et Bénéfice',
        instruction: 'Calcule d’abord tout l’argent reçu, puis soustrais tout l’argent payé pour acheter la marchandise.',
        hint: 'Bénéfice = Recette des ventes - Coût d’achat.',
        exampleSnippet: 'Ventes 18 000 CDF - Achat 13 500 CDF = Bénéfice 4 500 CDF.',
        checkQuestion: 'Tu achètes des cahiers pour 20 000 CDF et tu les revends tous pour 26 500 CDF. Quel est ton bénéfice ?',
        checkOptions: ['6 500 CDF', '26 500 CDF', '46 500 CDF', '20 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          '26 500 CDF est seulement la recette (l’argent qui entre). En retirant le prix d’achat de 20 000 CDF, le vrai gain est de 6 500 CDF.',
        memoryAnchor: 'Recette = tout ce qui entre ; Bénéfice = ce qui reste après avoir payé le fournisseur.',
      },
      {
        id: 'tp_p2_s3',
        stepNumber: 3,
        title: 'Mesurer Périmètre & Surface du Stand de Vente',
        instruction: 'Pour installer une nappe sur une table rectangulaire, calcule le périmètre et la surface.',
        hint: 'Périmètre = 2 × (Longueur + Largeur) ; Aire = Longueur × Largeur.',
        exampleSnippet: 'Table de 2 m sur 1 m → Périmètre = 6 m ; Aire = 2 m².',
        checkQuestion: 'Une table mesure 3 m de long et 2 m de large. Quelle est sa surface (aire) ?',
        checkOptions: ['6 m²', '5 m²', '10 m²', '12 m²'],
        correctIndex: 0,
        detailedExplanation:
          'L’aire d’un rectangle est Longueur × Largeur = 3 m × 2 m = 6 m². (Ne pas confondre avec le périmètre qui vaut 10 m).',
        memoryAnchor: 'Aire = Multiplier (m²) ; Périmètre = Faire le tour en additionnant (m).',
      },
      {
        id: 'tp_p2_s4',
        stepNumber: 4,
        title: 'Écrire un Petit Rapport Sans Faute d’Accord',
        instruction: 'Vérifie l’accord du sujet pluriel avec le verbe (« Ils vendent », « Elles ont calculé »).',
        hint: 'Pose la question « Qui est-ce qui ? » devant le verbe pour trouver le sujet.',
        exampleSnippet: '« Les marchands comptent leurs recettes. » (sujet pluriel → -ent).',
        checkQuestion: 'Quelle phrase est correctement orthographiée au présent ?',
        checkOptions: [
          'Les élèves préparent le bilan du kiosque.',
          'Les élèves prépare le bilan du kiosque.',
          'Les élèves prépares le bilan du kiosque.',
          'Les élève préparent le bilan du kiosque.',
        ],
        correctIndex: 0,
        detailedExplanation:
          '« Les élèves » est au pluriel (3e personne du pluriel = ils) : le nom prend un -s et le verbe du 1er groupe prend -ent.',
        memoryAnchor: 'Nom pluriel → -s | Verbe pluriel → -nt (jamais -s pour un verbe !).',
      },
    ],
    finalDeliverablePrompt:
      'Présente le mini-bilan de ton kiosque imaginé : article choisi, coût d’achat de 10 unités, prix de revente, calcul du bénéfice et usage prévu du gain.',
  },
  {
    stageId: 'stage_p3',
    stageOrder: 6,
    stageTitle: '5e & 6e Primaire — Degré Terminal & CEP',
    phaseBadge: 'Fondamentaux Primaire · 6/16',
    projectTitle: 'Budget Familial & Coopérative Scolaire (Pourcentages, Fractions & Règle de Trois)',
    realWorldObjective:
      'Préparer le Certificat d’Études Primaires (CEP) en résolvant des problèmes concrets de remises en %, de partage proportionnel et de budget équilibré.',
    workedExampleModel: {
      title: 'Exemple Modèle : Budget d’une Coopérative avec Remise de 15 %',
      scenario:
        'La coopérative commande du matériel affiché à 80 000 CDF mais obtient une remise de 15 %. Elle épargne ensuite 1/4 de son reste de caisse de 40 000 CDF.',
      walkthroughSteps: [
        'Étape 1 — Calcul de la remise (15 %) : (80 000 × 15) ÷ 100 = 12 000 CDF d’économie.',
        'Étape 2 — Prix net payé : 80 000 - 12 000 = 68 000 CDF.',
        'Étape 3 — Épargne d’1/4 de 40 000 CDF : 40 000 ÷ 4 = 10 000 CDF mis en réserve.',
        'Étape 4 — Solde disponible après réserve : 40 000 - 10 000 = 30 000 CDF.',
      ],
      finalTakeaway: 'Maîtriser la règle de trois et les pourcentages évite de se tromper sur les remises, taxes et budgets.',
    },
    steps: [
      {
        id: 'tp_p3_s1',
        stepNumber: 1,
        title: 'Calculer un Pourcentage de Remise ou de Taxe',
        instruction: 'Pour trouver X % d’un montant, multiplie le montant par X puis divise par 100.',
        hint: '10 % = diviser par 10 ; 20 % = le double de 10 %.',
        exampleSnippet: '20 % de 50 000 CDF = (50 000 × 20) ÷ 100 = 10 000 CDF.',
        checkQuestion: 'Un sac coûte 40 000 CDF et bénéficie d’une réduction de 25 %. Quel est le nouveau prix à payer ?',
        checkOptions: ['30 000 CDF', '10 000 CDF', '35 000 CDF', '50 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          '25 % d’un nombre, c’est son quart (÷ 4). 40 000 ÷ 4 = 10 000 CDF de réduction. On soustrait la remise : 40 000 - 10 000 = 30 000 CDF.',
        memoryAnchor: '25 % = 1/4 | 50 % = la moitié | 10 % = diviser par 10.',
      },
      {
        id: 'tp_p3_s2',
        stepNumber: 2,
        title: 'Appliquer la Règle de Trois (Proportionnalité)',
        instruction: 'Passe d’abord par la valeur pour 1 unité, puis multiplie par la quantité demandée.',
        hint: 'Si 4 cahiers coûtent 6 000 CDF, trouve d’abord le prix d’1 cahier avant de chercher pour 7 cahiers.',
        exampleSnippet: '4 → 6 000 CDF | 1 → 1 500 CDF | 7 → 7 × 1 500 = 10 500 CDF.',
        checkQuestion: 'Si 5 kg de riz coûtent 15 000 CDF, combien coûtent 8 kg au même tarif ?',
        checkOptions: ['24 000 CDF', '18 000 CDF', '20 000 CDF', '30 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'Prix d’1 kg = 15 000 ÷ 5 = 3 000 CDF. Pour 8 kg : 8 × 3 000 = 24 000 CDF.',
        memoryAnchor: 'Passage à l’unité : Je divise pour trouver 1, puis je multiplie pour trouver N.',
      },
      {
        id: 'tp_p3_s3',
        stepNumber: 3,
        title: 'Traduire une Fraction en Part Concrète',
        instruction: 'Pour prendre les 3/5 d’une somme, divise par le dénominateur (5) puis multiplie par le numérateur (3).',
        hint: 'Le chiffre du bas (dénominateur) dit en combien de parts on coupe ; le chiffre du haut dit combien de parts on prend.',
        exampleSnippet: '3/5 de 100 000 CDF = (100 000 ÷ 5) × 3 = 20 000 × 3 = 60 000 CDF.',
        checkQuestion: 'Une famille gagne 300 000 CDF et consacre 2/3 à l’alimentation et au loyer. Quelle somme cela représente-t-il ?',
        checkOptions: ['200 000 CDF', '100 000 CDF', '150 000 CDF', '250 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          '1/3 de 300 000 CDF = 100 000 CDF. Donc 2/3 = 2 × 100 000 = 200 000 CDF.',
        memoryAnchor: 'Je coupe par le bas (÷ dénominateur), je prends par le haut (× numérateur).',
      },
      {
        id: 'tp_p3_s4',
        stepNumber: 4,
        title: 'Équilibrer Recettes, Dépenses & Épargne de Sécurité',
        instruction: 'Vérifie que Total Dépenses + Épargne = Revenu Mensuel (zéro déficit).',
        hint: 'Un budget sain prévoit toujours l’épargne en premier, avant les dépenses de loisir.',
        exampleSnippet: 'Revenu 250 000 = Besoins fixes (175 000) + Épargne (45 000) + Imprévus (30 000).',
        checkQuestion: 'Pourquoi faut-il garder une ligne « Imprévus » dans un budget mensuel ?',
        checkOptions: [
          'Pour absorber un choc (maladie, réparation) sans tomber dans les dettes',
          'Pour perdre de l’argent exprès',
          'Parce que la calculatrice l’exige',
          'Pour ne jamais payer ses factures',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Sans réserve pour imprévus, la moindre dépense urgente oblige à emprunter cher ou à sacrifier des besoins essentiels.',
        memoryAnchor: 'Budget équilibré = Besoins + Épargne + Matelas d’imprévus.',
      },
    ],
    finalDeliverablePrompt:
      'Construis un mini-budget mensuel sur une base de 400 000 CDF avec au moins 4 postes de dépenses chiffrés en % et en CDF, plus une ligne d’épargne.',
  },
  {
    stageId: 'stage_s1',
    stageOrder: 7,
    stageTitle: 'Secondaire — Cycle d’Orientation (1re & 2e)',
    phaseBadge: 'Cycle d’Orientation · 7/16',
    projectTitle: 'Dossier d’Initiation Économique & Commerciale (Offre, Demande & Facture)',
    realWorldObjective:
      'Relier les mathématiques (équations simples, graphiques), le français administratif et les premières écritures commerciales (facture avec TVA).',
    workedExampleModel: {
      title: 'Exemple Modèle : Établissement d’une Facture Commerciale Propre',
      scenario:
        'Un atelier vend 15 chaises de bureau à 40 000 CDF HT l’unité avec une remise commerciale de 10 % et une TVA de 16 %.',
      walkthroughSteps: [
        'Étape 1 — Montant Brut HT : 15 × 40 000 = 600 000 CDF.',
        'Étape 2 — Remise commerciale (10 %) : 600 000 × 10 % = 60 000 CDF → Net Commercial HT = 540 000 CDF.',
        'Étape 3 — TVA facturée (16 % sur le Net Commercial) : 540 000 × 0,16 = 86 400 CDF.',
        'Étape 4 — Net à Payer TTC : 540 000 + 86 400 = 626 400 CDF.',
      ],
      finalTakeaway: 'La TVA se calcule toujours sur le Net Commercial (après remise), jamais sur le brut avant remise !',
    },
    steps: [
      {
        id: 'tp_s1_s1',
        stepNumber: 1,
        title: 'Chaîne de Calcul d’une Facture (Brut → Net → TTC)',
        instruction: 'Respecte l’ordre strict : Brut → - Remise = Net Commercial → + TVA 16 % = Net TTC.',
        hint: 'Attention au piège : on n’applique jamais la TVA avant d’avoir déduit la remise commerciale !',
        exampleSnippet: 'Brut 100 000 - 10% (10 000) = Net 90 000 + TVA 16% (14 400) = 104 400 TTC.',
        checkQuestion: 'Sur une vente brute de 200 000 CDF avec 5 % de remise, sur quelle base calcule-t-on la TVA de 16 % ?',
        checkOptions: [
          'Sur le Net Commercial de 190 000 CDF',
          'Sur le Brut de 200 000 CDF',
          'Sur la remise de 10 000 CDF',
          'Sur 210 000 CDF',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Remise = 5 % × 200 000 = 10 000 CDF. Net Commercial = 200 000 - 10 000 = 190 000 CDF. Selon la loi fiscale, la TVA s’applique toujours sur le prix réellement facturé après remise.',
        memoryAnchor: 'Toujours : Brut → Remise → Net Commercial → TVA 16 % → TTC.',
      },
      {
        id: 'tp_s1_s2',
        stepNumber: 2,
        title: 'Résoudre une Équation d’Équilibre Offre = Demande',
        instruction: 'Trouve le prix d’équilibre P tel que la quantité demandée égale la quantité offerte.',
        hint: 'Regroupe tous les termes en P d’un côté de l’égalité et les nombres de l’autre côté.',
        exampleSnippet: 'Si 100 - 2P = 20 + 2P → 80 = 4P → P = 20.',
        checkQuestion: 'Si la Demande vaut D = 120 - 3P et l’Offre vaut O = 20 + 2P, quel est le prix d’équilibre P ?',
        checkOptions: ['P = 20', 'P = 100', 'P = 24', 'P = 14'],
        correctIndex: 0,
        detailedExplanation:
          '120 - 3P = 20 + 2P → 120 - 20 = 2P + 3P → 100 = 5P → P = 100 ÷ 5 = 20.',
        memoryAnchor: 'Changer de côté = changer de signe (-3P devient +3P à droite).',
      },
      {
        id: 'tp_s1_s3',
        stepNumber: 3,
        title: 'Différencier Entreprise Commerciale, Industrielle & de Services',
        instruction: 'Identifie l’activité principale de 3 sociétés réelles pour savoir comment elles gagnent de l’argent.',
        hint: 'Commerce = achète et revend sans transformer ; Industrie = transforme des matières ; Service = vend une expertise.',
        exampleSnippet: 'Supermarché (Commerce) vs Boulangerie/Usine (Industrie) vs Cabinet d’audit (Service).',
        checkQuestion: 'Quelle est la caractéristique principale d’une entreprise commerciale pure ?',
        checkOptions: [
          'Elle achète des marchandises pour les revendre en l’état sans transformation industrielle',
          'Elle fabrique obligatoirement des machines lourdes',
          'Elle ne tient aucune comptabilité de stocks',
          'Elle ne facture jamais de clients',
        ],
        correctIndex: 0,
        detailedExplanation:
          'L’entreprise commerciale crée de la valeur par le stockage, l’approvisionnement et la distribution de produits achetés en l’état (comptes 601/701).',
        memoryAnchor: 'Commerce = Négoce (Compte 31 Stocks de marchandises) ; Industrie = Transformation.',
      },
      {
        id: 'tp_s1_s4',
        stepNumber: 4,
        title: 'Rédiger un Courrier Commercial Professionnel',
        instruction: 'Structure une lettre de devis ou de réclamation : En-tête, Objet clair, Corps factuel, Formule de politesse.',
        hint: 'Évite les formules familières ; utilise « Objet : Demande de facture proforma ».',
        exampleSnippet: '« Madame, Monsieur, Suite à notre entretien, veuillez trouver ci-joint notre offre chiffrée... »',
        checkQuestion: 'Quel élément doit obligatoirement figurer en haut d’une lettre professionnelle avant le texte ?',
        checkOptions: [
          'L’Objet clair et concis du courrier avec la date et les coordonnées',
          'Un dessin décoratif sans texte',
          'Uniquement le prénom de l’ami',
          'Des abréviations SMS',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Dans une entreprise, le destinataire doit savoir en 3 secondes de quel dossier il s’agit grâce à l’Objet et aux références.',
        memoryAnchor: 'Lettre pro = Émetteur + Destinataire + Date + Objet + Corps structuré + Signature.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige une mini-facture complète pour un produit de ton choix (quantité, PU, remise 10%, TVA 16%, Total TTC) accompagnée de 3 phrases de présentation commerciale.',
  },
  {
    stageId: 'stage_s2',
    stageOrder: 8,
    stageTitle: '3e & 4e Humanités — Choix d’Option & Tronc Pluridisciplinaire',
    phaseBadge: 'Humanités & Options · 8/16',
    projectTitle: 'Journal Comptable SYSCOHADA & Diagnostic de Rentabilité Multi-Secteurs',
    realWorldObjective:
      'Passer des écritures comptables équilibrées (Débit = Crédit), calculer le seuil de rentabilité et comparer la structure financière d’un commerce et d’une industrie.',
    workedExampleModel: {
      title: 'Exemple Modèle : Écriture de Vente à Crédit & Seuil de Rentabilité',
      scenario:
        'Une société vend des marchandises pour 1 000 000 CDF HT (+ TVA 16 %) à crédit à un client. Ses charges fixes mensuelles sont de 3 000 000 CDF avec un taux de marge sur coût variable de 30 %.',
      walkthroughSteps: [
        'Étape 1 — Écriture au Journal : Débit 411 Client = 1 160 000 CDF | Crédit 701 Ventes = 1 000 000 CDF + Crédit 443 TVA facturée = 160 000 CDF.',
        'Étape 2 — Équilibre vérifié : Total Débit (1 160 000) = Total Crédit (1 160 000).',
        'Étape 3 — Seuil de rentabilité : Charges Fixes ÷ Taux MCV = 3 000 000 ÷ 0,30 = 10 000 000 CDF.',
        'Étape 4 — Interprétation : en dessous de 10 M CDF de ventes, la société est en perte !',
      ],
      finalTakeaway: 'Chaque écriture doit respecter Débit = Crédit, et le Seuil de Rentabilité indique le minimum vital à vendre.',
    },
    steps: [
      {
        id: 'tp_s2_s1',
        stepNumber: 1,
        title: 'Enregistrer une Vente ou un Achat au Journal SYSCOHADA',
        instruction: 'Identifie le compte de Flux (6/7), le compte de TVA (443/445) et le compte de Tiers ou Trésorerie (401/411/521).',
        hint: 'Un client qui doit payer plus tard se met au Débit du compte 411 ; une vente se met toujours au Crédit du compte 701/706.',
        exampleSnippet: 'Débit 411 Clients (TTC) / Crédit 701 Ventes (HT) + Crédit 443 TVA facturée.',
        checkQuestion: 'Lors d’une vente de marchandises à crédit de 500 000 CDF HT (TVA 16 % = 80 000 CDF), quel compte est débité pour 580 000 CDF ?',
        checkOptions: ['411 Clients', '401 Fournisseurs', '701 Ventes de marchandises', '601 Achats'],
        correctIndex: 0,
        detailedExplanation:
          'Le client reçoit la marchandise et nous doit le montant TTC (580 000 CDF). L’emploi (créance) s’inscrit au Débit du compte 411 Clients.',
        memoryAnchor: 'Client qui nous doit = 411 au Débit | Fournisseur à qui on doit = 401 au Crédit.',
      },
      {
        id: 'tp_s2_s2',
        stepNumber: 2,
        title: 'Calculer le Seuil de Rentabilité (Point Mort)',
        instruction: 'Divise les Charges Fixes Totales par le Taux de Marge sur Coût Variable.',
        hint: 'Taux MCV = (Prix de Vente - Coût Variable) ÷ Prix de Vente.',
        exampleSnippet: 'CF = 4 000 000 CDF, Taux MCV = 40 % → Seuil = 4 000 000 ÷ 0,40 = 10 000 000 CDF.',
        checkQuestion: 'Une PME a 6 000 000 CDF de charges fixes et un taux de marge sur coût variable de 25 % (0,25). Quel est son seuil de rentabilité ?',
        checkOptions: ['24 000 000 CDF', '1 500 000 CDF', '12 000 000 CDF', '18 000 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'Seuil de Rentabilité = Charges Fixes / Taux MCV = 6 000 000 / 0,25 = 6 000 000 × 4 = 24 000 000 CDF.',
        memoryAnchor: 'Diviser par 0,25 (25 %) revient exactement à multiplier par 4 !',
      },
      {
        id: 'tp_s2_s3',
        stepNumber: 3,
        title: 'Lire les 5 Grandes Masses du Bilan',
        instruction: 'Distingue Actif Immobilisé (Classe 2), Actif Circulant (3-4), Trésorerie-Actif (5) et Ressources Stables (Classe 1).',
        hint: 'L’Actif montre ce que l’entreprise possède (emplois) ; le Passif montre d’où vient l’argent (ressources).',
        exampleSnippet: 'Un camion = Classe 2 (Actif immobilisé) | Un emprunt à 5 ans = Classe 1 (Ressource stable).',
        checkQuestion: 'Dans quelle classe du bilan SYSCOHADA enregistre-t-on un emprunt bancaire à rembourser sur 4 ans ?',
        checkOptions: [
          'Classe 1 — Comptes de ressources durables (Passif stable)',
          'Classe 5 — Trésorerie',
          'Classe 3 — Stocks',
          'Classe 6 — Charges',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Un emprunt supérieur à 1 an est une ressource financière stable mise à disposition durablement : il appartient à la Classe 1 (compte 16).',
        memoryAnchor: 'Classe 1 = Financement long terme (Capital + Dettes > 1 an) ; Classe 2 = Équipements durables.',
      },
      {
        id: 'tp_s2_s4',
        stepNumber: 4,
        title: 'Comparer Commerce vs Industrie sur le Poids des Coûts Fixes',
        instruction: 'Explique pourquoi une usine craint davantage une baisse de volume qu’un simple commerçant.',
        hint: 'Pense aux loyers d’usine, machines amorties et salaires permanents qui restent identiques même si l’usine tourne au ralenti.',
        exampleSnippet: 'Industrie = gros coûts fixes (amortissements machines) → effet de levier opérationnel fort.',
        checkQuestion: 'Pourquoi le seuil de rentabilité est-il généralement plus élevé dans une usine industrielle que dans un cabinet de conseil ?',
        checkOptions: [
          'Parce que l’usine supporte d’importantes charges fixes (machines, énergie, maintenance) avant même de vendre sa 1re unité',
          'Parce que l’usine ne paie jamais ses matières premières',
          'Parce que le cabinet de conseil n’a aucun salaire',
          'Parce que la TVA est de 50 % dans l’industrie',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Plus les charges fixes sont lourdes, plus le volume de ventes nécessaire pour simplement couvrir ces coûts fixes (le point mort) augmente.',
        memoryAnchor: 'Gros coûts fixes = Point mort élevé = Il faut impérativement du volume.',
      },
    ],
    finalDeliverablePrompt:
      'Compare deux entreprises testées (ex. Commerce vs Industrie) sur 3 points : nature des stocks, niveau des coûts fixes et risque principal de trésorerie.',
  },
  {
    stageId: 'stage_s3',
    stageOrder: 9,
    stageTitle: '5e & 6e Humanités — Préparation Diplôme d’État',
    phaseBadge: 'Diplôme d’État · 9/16',
    projectTitle: 'Dossier Complet d’Équilibre Financier (FRNG, BFR, Trésorerie & Mathématiques Financières)',
    realWorldObjective:
      'Maîtriser les épreuves majeures de fin de cycle secondaire : bilan fonctionnel, intérêts composés, escompte et amortissements.',
    workedExampleModel: {
      title: 'Exemple Modèle : Calcul Complet FRNG, BFR et Trésorerie Nette',
      scenario:
        'Au bilan : Capitaux Permanents = 50 M CDF, Actif Immobilisé Net = 35 M CDF, Stocks + Créances = 28 M CDF, Dettes Fournisseurs & Fiscales = 18 M CDF.',
      walkthroughSteps: [
        'Étape 1 — FRNG = Capitaux Permanents - Actif Immobilisé = 50 M - 35 M = +15 M CDF.',
        'Étape 2 — BFR = Actif Circulant d’exploitation - Passif Circulant d’exploitation = 28 M - 18 M = +10 M CDF.',
        'Étape 3 — Trésorerie Nette (TN) = FRNG - BFR = 15 M - 10 M = +5 M CDF (excédent sain).',
        'Étape 4 — Contrôle d’alerte : si le BFR montait à 18 M CDF, TN deviendrait négative (-3 M CDF) malgré un FRNG positif !',
      ],
      finalTakeaway: 'TN = FRNG - BFR est l’équation d’or de toute entreprise : c’est l’équilibre entre financement long et besoin court terme.',
    },
    steps: [
      {
        id: 'tp_s3_s1',
        stepNumber: 1,
        title: 'Calculer FRNG, BFR et Trésorerie Nette sans Erreur de Signe',
        instruction: 'Pose toujours les 3 formules dans l’ordre : FRNG → BFR → TN = FRNG - BFR.',
        hint: 'Attention au signe : TN = FRNG - BFR (ce n’est pas FRNG + BFR !).',
        exampleSnippet: 'FRNG = 20 M, BFR = 24 M → TN = 20 - 24 = -4 M (découvert bancaire !).',
        checkQuestion: 'Une société a un FRNG de 18 000 000 CDF et un BFR de 21 000 000 CDF. Quelle est sa Trésorerie Nette ?',
        checkOptions: ['-3 000 000 CDF (Déficit de trésorerie)', '+3 000 000 CDF', '+39 000 000 CDF', '0 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'TN = FRNG - BFR = 18 000 000 - 21 000 000 = -3 000 000 CDF. Le fonds de roulement ne suffit pas à financer tout le BFR : l’entreprise doit recourir à un découvert bancaire.',
        memoryAnchor: 'FRNG = Coussin long terme ; BFR = Trou d’argent court terme ; TN = Coussin - Trou.',
      },
      {
        id: 'tp_s3_s2',
        stepNumber: 2,
        title: 'Calculer un Intérêt Composé vs un Intérêt Simple',
        instruction: 'Pour un placement à intérêts composés sur n années, applique Cn = C0 × (1 + i)^n.',
        hint: 'À intérêts composés, les intérêts de l’année 1 produisent eux-mêmes des intérêts en année 2.',
        exampleSnippet: '10 000 000 à 10 % pendant 2 ans → 10 M × (1,10)² = 10 M × 1,21 = 12 100 000 CDF.',
        checkQuestion: 'Un capital de 1 000 000 CDF est placé à 10 % par an à intérêts composés pendant 2 ans. Quelle est sa valeur acquise ?',
        checkOptions: ['1 210 000 CDF', '1 200 000 CDF', '1 100 000 CDF', '1 300 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'Année 1 : 1 000 000 + 10 % = 1 100 000. Année 2 : 1 100 000 + 10 % de 1 100 000 (110 000) = 1 210 000 CDF. (1 200 000 serait le piège de l’intérêt simple !).',
        memoryAnchor: 'Intérêts composés = Intérêts sur les intérêts → facteur (1 + i)^n.',
      },
      {
        id: 'tp_s3_s3',
        stepNumber: 3,
        title: 'Calculer une Dotation aux Amortissements Linéaires',
        instruction: 'Divise la Valeur d’Origine (VO) par la durée d’utilité en années (ou applique le taux = 100 / n).',
        hint: 'Si un matériel est acheté en cours d’année, pense au prorata temporis en mois ou jours !',
        exampleSnippet: 'Machine 20 000 000 CDF amortie sur 5 ans (taux 20 %) → Annuité = 4 000 000 CDF/an.',
        checkQuestion: 'Un véhicule utilitaire de 30 000 000 CDF est amorti en linéaire sur 5 ans dès le 1er janvier. Quelle est l’annuité annuelle ?',
        checkOptions: ['6 000 000 CDF', '5 000 000 CDF', '10 000 000 CDF', '3 000 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'Amortissement linéaire = VO / durée = 30 000 000 / 5 = 6 000 000 CDF par an (taux linéaire de 20 %).',
        memoryAnchor: 'Amortissement = Constater l’usure comptable sans sortir de cash !',
      },
      {
        id: 'tp_s3_s4',
        stepNumber: 4,
        title: 'Raisonner sur l’Impôt sur les Bénéfices (IBP 30 % vs Minimum 1 %)',
        instruction: 'Calcule 30 % du résultat fiscal positif, et compare au minimum forfaitaire de 1 % du Chiffre d’Affaires.',
        hint: 'En RDC, même en cas de déficit ou de très faible bénéfice, l’entreprise paie au moins 1 % de son CA.',
        exampleSnippet: 'CA = 100 M, Bénéfice = 2 M → 30%×2M = 600 000 vs Min 1%×100M = 1 000 000 → On paie 1 000 000 !',
        checkQuestion: 'Une société réalise 100 000 000 CDF de CA et seulement 2 000 000 CDF de résultat fiscal. Quel impôt minimum paie-t-elle en RDC ?',
        checkOptions: [
          '1 000 000 CDF (1 % du chiffre d’affaires)',
          '600 000 CDF',
          '0 CDF',
          '30 000 000 CDF',
        ],
        correctIndex: 0,
        detailedExplanation:
          '30 % de 2 000 000 = 600 000 CDF, ce qui est inférieur au plancher légal de 1 % du CA (1 000 000 CDF). C’est donc le minimum de 1 000 000 CDF qui s’applique.',
        memoryAnchor: 'IBP = Max(30 % du Résultat Fiscal ; 1 % du Chiffre d’Affaires).',
      },
    ],
    finalDeliverablePrompt:
      'Résous et commente un cas complet : Capitaux permanents 60M, Actif immo 42M, Stocks+Créances 25M, Dettes CT 15M. Calcule FRNG, BFR, TN et propose 2 actions si les créances doublaient.',
  },
  {
    stageId: 'stage_u0',
    stageOrder: 10,
    stageTitle: 'Année Préparatoire — Entrepreneuriat & Sciences Commerciales',
    phaseBadge: 'Préparatoire · 10/16',
    projectTitle: 'Business Model Canvas, Étude de Marché & Plan de Financement Initial',
    realWorldObjective:
      'Construire un projet économique chiffré de A à Z en comparant plusieurs modèles d’affaires (négoce, services, tech ou agro-industrie).',
    workedExampleModel: {
      title: 'Exemple Modèle : Dimensionnement d’une Micro-Unité de Transformation',
      scenario:
        'Besoin matériel : 8 M CDF, Stock initial : 3 M CDF, Trésorerie de démarrage : 2 M CDF. Apport fondateur : 7 M CDF, Crédit bancaire : 6 M CDF.',
      walkthroughSteps: [
        'Étape 1 — Total des Besoins durables & démarrage : 8 + 3 + 2 = 13 M CDF.',
        'Étape 2 — Total des Ressources réunies : 7 + 6 = 13 M CDF (plan de financement équilibré).',
        'Étape 3 — Ratio d’autonomie financière : Fonds propres / Total = 7 / 13 = 53,8 % (> 30 % exigé par les banques).',
        'Étape 4 — Valeur ajoutée du produit : prix client 5 000 CDF - intrants 2 800 CDF = 2 200 CDF par unité.',
      ],
      finalTakeaway: 'Un projet crédible prouve que ses ressources couvrent 100 % des besoins initiaux avant le 1er jour.',
    },
    steps: [
      {
        id: 'tp_u0_s1',
        stepNumber: 1,
        title: 'Valider la Proposition de Valeur & le Segment Client',
        instruction: 'Formule précisément quel problème urgent tu résous, pour quel client solvable et à quel prix.',
        hint: '« Tout le monde » n’est pas un segment client : cible un acheteur précis et mesurable.',
        exampleSnippet: 'Cible : 150 cantines scolaires et PME de Gombe cherchant des repas livrés avant 12h.',
        checkQuestion: 'Quel énoncé décrit une véritable proposition de valeur vérifiable ?',
        checkOptions: [
          'Réduire de 30 % les pannes de stocks des pharmacies via une livraison en moins de 4h',
          'Vendre plein de bonnes choses à tout le monde',
          'Faire le meilleur produit du monde sans prix défini',
          'Copier exactement le voisin sans aucune amélioration',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Une vraie proposition de valeur identifie un client précis (pharmacies), un problème concret (ruptures de stock) et un bénéfice mesurable (livraison < 4h).',
        memoryAnchor: 'Qui ? Quel problème coûteux ? Quelle solution mesurable ?',
      },
      {
        id: 'tp_u0_s2',
        stepNumber: 2,
        title: 'Équilibrer le Plan de Financement Initial (Emplois = Ressources)',
        instruction: 'Additionne immobilisations + stock de départ + trésorerie de sécurité, puis trouve les sources de financement.',
        hint: 'N’oublie jamais de budgéter 2 à 3 mois de loyers et salaires dans la trésorerie de départ !',
        exampleSnippet: 'Emplois = 15 M CDF → Apport 9 M (60%) + Prêt 6 M (40%).',
        checkQuestion: 'Pourquoi les projets qui oublient le BFR de démarrage font-ils souvent faillite dès le 3e mois ?',
        checkOptions: [
          'Ils ont acheté les machines mais n’ont plus aucun cash pour payer les premiers stocks, loyers et salaires avant d’encaisser les clients',
          'Parce qu’ils ont trop de clients qui paient d’avance',
          'Parce que les machines coûtent toujours zéro franc',
          'Parce que le bénéfice comptable est toujours trop élevé',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Entre l’achat des intrants et le paiement effectif des premiers clients, il existe un décalage qui assèche la caisse si le BFR initial n’a pas été financé.',
        memoryAnchor: 'Démarrer sans trésorerie de sécurité = Décoller sans carburant de réserve.',
      },
      {
        id: 'tp_u0_s3',
        stepNumber: 3,
        title: 'Calculer l’Élasticité Prix & Stratégie de Prix',
        instruction: 'Compare la stratégie d’écrémage (marge forte, petit volume) et de pénétration (prix accessible, grand volume).',
        hint: 'Un prix se fixe selon : Coût de revient + Valeur perçue + Prix de la concurrence.',
        exampleSnippet: 'Coût 12 000 CDF ; Concurrent 18 000 CDF → Prix cible 16 500 CDF (marge 37,5 % sur coût).',
        checkQuestion: 'Si un produit coûte 10 000 CDF à produire/acheter et est vendu 15 000 CDF, quel est le taux de marque (marge / prix de vente) ?',
        checkOptions: ['33,3 %', '50 %', '15 %', '66,7 %'],
        correctIndex: 0,
        detailedExplanation:
          'Marge = 15 000 - 10 000 = 5 000 CDF. Taux de marque = Marge ÷ Prix de Vente = 5 000 ÷ 15 000 = 1/3 = 33,3 %. (50 % serait le taux de marge sur le coût !).',
        memoryAnchor: 'Taux de MARQUE = Marge / Prix Vente | Taux de MARGE = Marge / Coût Achat.',
      },
      {
        id: 'tp_u0_s4',
        stepNumber: 4,
        title: 'Choisir Entre Carrière Salarié Expert ou Création d’Entreprise',
        instruction: 'Analyse les compétences communes attendues par un employeur et par un fondateur : rigueur, rentabilité et résolution de problèmes.',
        hint: 'En testant plusieurs secteurs (Commerce, Banque, Industrie, Tech), tu découvres où tes compétences créent le plus de valeur.',
        exampleSnippet: 'Savoir lire un P&L et réduire un coût sert autant à un DAF salarié qu’à un PDG fondateur.',
        checkQuestion: 'Pourquoi un futur diplômé doit-il s’entraîner sur plusieurs secteurs d’entreprise différents avant de terminer ses études ?',
        checkOptions: [
          'Pour savoir s’adapter rapidement quel que soit l’employeur ou le secteur qui le recrutera après ses études',
          'Pour ne jamais apprendre la comptabilité générale',
          'Pour refuser toute offre d’emploi dans les services',
          'Parce qu’une seule entreprise interdit de travailler',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Le marché du travail offre des débouchés variés (banque, audit, industrie, télécoms, secteur public). Maîtriser les mécanismes propres à chaque secteur multiplie votre employabilité.',
        memoryAnchor: 'Polyvalence sectorielle = Passeport emploi garanti dans toute économie.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige la fiche synthétique d’un projet de ton choix : client cible, 3 besoins de financement initial, prix unitaire, coût variable unitaire et secteur idéal.',
  },
  {
    stageId: 'stage_u1',
    stageOrder: 11,
    stageTitle: 'Licence 1 (L1) — Sciences Commerciales, Financières & EGPME',
    phaseBadge: 'Université L1 · 11/16',
    projectTitle: 'Chaîne Comptable SYSCOHADA Révisé : Du Journal aux États Financiers (SIG)',
    realWorldObjective:
      'Tenir une comptabilité complète conforme à l’Acte Uniforme OHADA et calculer la cascade des Soldes Intermédiaires de Gestion (Marge Brute, VA, EBE, Résultat Net).',
    workedExampleModel: {
      title: 'Exemple Modèle : Calcul de la Valeur Ajoutée (VA) et de l’EBE',
      scenario:
        'Ventes de marchandises = 40 M, Achats consommés = 22 M, Services extérieurs = 6 M, Impôts & taxes = 1 M, Charges de personnel = 5 M.',
      walkthroughSteps: [
        'Étape 1 — Marge Commerciale : 40 M - 22 M = 18 M CDF.',
        'Étape 2 — Valeur Ajoutée (VA) : 18 M - 6 M (services extérieurs) = 12 M CDF.',
        'Étape 3 — Excédent Brut d’Exploitation (EBE) : 12 M - 1 M (impôts) - 5 M (salaires) = 6 M CDF.',
        'Étape 4 — Signification : l’EBE (6 M) mesure le cash potentiel généré par l’exploitation pure, avant amortissements et intérêts.',
      ],
      finalTakeaway: 'L’EBE est l’indicateur roi des banquiers : il révèle si le cœur du métier dégage de l’argent.',
    },
    steps: [
      {
        id: 'tp_u1_s1',
        stepNumber: 1,
        title: 'Enregistrer la TVA Facturée (443) vs TVA Récupérable (445) & TVA Due (444)',
        instruction: 'Calcule la TVA nette à verser à la DGI en fin de mois : TVA Collectée - TVA Déductible.',
        hint: 'L’entreprise n’est qu’un collecteur gratuit pour l’État : la TVA n’est ni une charge ni un produit !',
        exampleSnippet: 'TVA collectée (443) = 1 600 000 ; TVA déductible (445) = 960 000 → TVA due (444) = 640 000 CDF.',
        checkQuestion: 'Si une société collecte 3 200 000 CDF de TVA sur ses ventes et paie 2 000 000 CDF de TVA déductible sur ses achats, combien reverse-t-elle à l’État ?',
        checkOptions: ['1 200 000 CDF', '5 200 000 CDF', '3 200 000 CDF', '2 000 000 CDF'],
        correctIndex: 0,
        detailedExplanation:
          'TVA nette à payer (compte 4441) = TVA collectée (3 200 000) - TVA déductible (2 000 000) = 1 200 000 CDF.',
        memoryAnchor: 'TVA nette = TVA encaissée des clients − TVA payée aux fournisseurs.',
      },
      {
        id: 'tp_u1_s2',
        stepNumber: 2,
        title: 'Calculer la Valeur Ajoutée et l’EBE (Cascade des SIG)',
        instruction: 'Pars du Chiffre d’Affaires, soustrais les consommations intermédiaires pour la VA, puis les salaires et impôts d’exploitation pour l’EBE.',
        hint: 'Attention : les dotations aux amortissements et les intérêts bancaires interviennent APRÈS l’EBE !',
        exampleSnippet: 'VA = Production/Marge - Consommations intermédiaires ; EBE = VA - Salaires - Impôts exploit.',
        checkQuestion: 'Parmi les amortissements, les achats, les salaires et les services extérieurs, lequel n’est PAS encore déduit lorsqu’on calcule l’Excédent Brut d’Exploitation (EBE) ?',
        checkOptions: [
          'Les dotations aux amortissements (681) et les intérêts d’emprunt (671)',
          'Les achats de marchandises (601)',
          'Les salaires du personnel (661)',
          'Les loyers et services extérieurs (62/63)',
        ],
        correctIndex: 0,
        detailedExplanation:
          'L’EBE est « Brut » précisément parce qu’il se situe avant la prise en compte des dotations aux amortissements, des charges financières et des impôts sur le résultat.',
        memoryAnchor: 'EBE = Cash d’exploitation pur = Avant Amortissements, Intérêts et IBP.',
      },
      {
        id: 'tp_u1_s3',
        stepNumber: 3,
        title: 'Établir un Rapprochement Bancaire (Compte 521 vs Relevé)',
        instruction: 'Explique tout écart entre le solde comptable 521 et l’extrait bancaire par les opérations en transit ou frais non saisis.',
        hint: 'Un chèque remis à un fournisseur pas encore encaissé à la banque doit être soustrait côté relevé bancaire.',
        exampleSnippet: 'Solde banque 10 M - Chèque émis non débité 1,5 M = Solde rapproché 8,5 M.',
        checkQuestion: 'Sur le relevé de la banque figurent 75 000 CDF d’agios bancaires inconnus de notre comptabilité. Que doit faire le comptable ?',
        checkOptions: [
          'Enregistrer une écriture de frais bancaires (Débit 631 / Crédit 521) pour mettre le compte 521 à jour',
          'Modifier le relevé PDF de la banque',
          'Ignorer les 75 000 CDF jusqu’à l’année prochaine',
          'Passer les 75 000 CDF en chiffre d’affaires',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Les agios déjà prélevés par la banque sont réels : il faut régulariser notre journal en débitant le compte 631 (Frais bancaires) par le crédit du 521 (Banque).',
        memoryAnchor: 'Agios sur relevé = Écriture de régularisation 631 au Débit / 521 au Crédit.',
      },
      {
        id: 'tp_u1_s4',
        stepNumber: 4,
        title: 'Préparer un Tableau d’Analyse Multi-Comptes (Droit OHADA & Paie)',
        instruction: 'Vérifie la retenue CNSS salariale (5 %) et l’imputation comptable des salaires en classe 66.',
        hint: 'Le salaire brut s’enregistre au débit du 661, et les retenues salariales vont au crédit des organismes sociaux (431 CNSS) et fiscaux (447 État IPR).',
        exampleSnippet: 'Brut 1 000 000 → Net salarié versé par 422, CNSS créditée au 431.',
        checkQuestion: 'Quel compte SYSCOHADA enregistre la rémunération due au personnel avant paiement ?',
        checkOptions: ['422 Personnel, rémunérations dues', '411 Clients', '571 Caisse', '701 Ventes'],
        correctIndex: 0,
        detailedExplanation:
          'Le compte 422 reçoit au crédit le salaire net à payer au salarié, puis est soldé lors du virement bancaire (Débit 422 / Crédit 521).',
        memoryAnchor: '422 = Dette envers les salariés | 431 = CNSS | 447 = Impôts sur salaires.',
      },
    ],
    finalDeliverablePrompt:
      'Calcule la Marge, la VA et l’EBE pour une société de ton choix (CA 60M, Achats 32M, Services ext. 8M, Salaires 9M, Impôts exploit. 2M) et explique si sa rentabilité brute est saine.',
  },
  {
    stageId: 'stage_u2',
    stageOrder: 12,
    stageTitle: 'Licence 2 (L2) — Sciences Commerciales, Financières & EGPME',
    phaseBadge: 'Université L2 · 12/16',
    projectTitle: 'Contrôle de Gestion, Choix d’Investissement (VAN / TRI) & Recherche Opérationnelle',
    realWorldObjective:
      'Arbitrer un projet d’investissement grâce aux flux actualisés (VAN, Délai de Récupération), analyser les écarts budgétaires et optimiser une contrainte de production.',
    workedExampleModel: {
      title: 'Exemple Modèle : Évaluation d’un Projet par la VAN à 10 %',
      scenario:
        'Investissement I0 = 10 000 000 CDF. Cash-flows attendus : An 1 = 6 000 000 CDF, An 2 = 6 600 000 CDF. Taux d’actualisation k = 10 %.',
      walkthroughSteps: [
        'Étape 1 — Actualisation An 1 : 6 000 000 ÷ (1,10)^1 = 5 454 545 CDF.',
        'Étape 2 — Actualisation An 2 : 6 600 000 ÷ (1,10)^2 = 6 600 000 ÷ 1,21 = 5 454 545 CDF.',
        'Étape 3 — Somme des flux actualisés : 5 454 545 + 5 454 545 = 10 909 090 CDF.',
        'Étape 4 — VAN = 10 909 090 - 10 000 000 = +909 090 CDF (> 0 → Projet créateur de valeur !).',
      ],
      finalTakeaway: '1 franc demain vaut moins qu’1 franc aujourd’hui : on actualise toujours avant de comparer à I0.',
    },
    steps: [
      {
        id: 'tp_u2_s1',
        stepNumber: 1,
        title: 'Calculer la Capacité d’Autofinancement (CAF) & les Cash-Flows',
        instruction: 'Ajoute les dotations aux amortissements au Résultat Net pour retrouver le vrai flux de trésorerie potentiel.',
        hint: 'L’amortissement a baissé le bénéfice comptable sans sortir d’argent de la banque : on le réintègre !',
        exampleSnippet: 'Résultat Net = 5 M + Dotations Amortissements = 3 M → CAF = 8 M CDF.',
        checkQuestion: 'Si le Résultat Net est de 12 M CDF et que les dotations aux amortissements valent 4 M CDF (sans cessions), combien vaut la CAF ?',
        checkOptions: ['16 M CDF', '8 M CDF', '12 M CDF', '48 M CDF'],
        correctIndex: 0,
        detailedExplanation:
          'CAF (méthode additive) = Résultat Net + Dotations aux amortissements et provisions = 12 + 4 = 16 M CDF.',
        memoryAnchor: 'CAF = Résultat Net + Charges calculées non décaissées (Amortissements).',
      },
      {
        id: 'tp_u2_s2',
        stepNumber: 2,
        title: 'Décider avec la Valeur Actuelle Nette (VAN)',
        instruction: 'Actualise chaque cash-flow futur par (1 + k)^t puis soustrais l’investissement initial I0.',
        hint: 'Un projet est acceptable financièrement dès que VAN > 0 (et à coût d’actualisation réaliste).',
        exampleSnippet: 'Flux actualisés 24 M - Investissement 20 M = VAN +4 M CDF (Valider le projet).',
        checkQuestion: 'Que signifie exactement une VAN de -1 500 000 CDF au taux exigé de 12 % ?',
        checkOptions: [
          'Le projet rapporte moins que les 12 % exigés et détruit de la valeur financière : il faut le rejeter ou le renégocier',
          'Le projet est un immense succès garanti',
          'Il faut doubler le montant investi sans rien changer',
          'Le TRI est forcément supérieur à 25 %',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Lorsque la VAN < 0, les flux futurs actualisés ne suffisent même pas à rembourser l’investissement initial au taux de rendement exigé (k).',
        memoryAnchor: 'VAN > 0 → On crée de la richesse | VAN < 0 → On en détruit.',
      },
      {
        id: 'tp_u2_s3',
        stepNumber: 3,
        title: 'Décomposer un Écart sur Coût (Écart Prix vs Écart Quantité)',
        instruction: 'En contrôle de gestion, identifie si un dépassement de budget vient d’un fournisseur trop cher ou d’un gaspillage matière.',
        hint: 'Écart Global = Coût Réel - Coût Prévu. Séparer Prix et Volume évite d’accuser la mauvaise équipe !',
        exampleSnippet: 'Achat payé plus cher (Achats responsable) vs Trop de matière gaspillée (Production responsable).',
        checkQuestion: 'Une usine consomme 1 200 kg de farine au lieu des 1 000 kg prévus au standard (même prix unitaire). De quel écart s’agit-il ?',
        checkOptions: [
          'Un écart défavorable sur quantité (gaspillage ou rendement atelier dégradé)',
          'Un écart favorable sur prix',
          'Un produit financier exceptionnel',
          'Une erreur de TVA',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Puisque le prix unitaire est identique mais que la quantité consommée dépasse la norme (+200 kg), c’est un écart défavorable sur quantité imputable à l’efficacité de production.',
        memoryAnchor: 'Contrôle de gestion = Chercher la CAUSE (Prix ou Quantité) avant de sanctionner.',
      },
      {
        id: 'tp_u2_s4',
        stepNumber: 4,
        title: 'Optimiser sous Contrainte en Recherche Opérationnelle',
        instruction: 'Alloue une ressource rare (heures machine ou budget) au produit qui offre la meilleure marge par unité de facteur rare.',
        hint: 'Ne regarde pas seulement la marge par produit, mais la marge par heure machine consommée !',
        exampleSnippet: 'Produit A : 10 000 CDF en 2h (= 5 000/h) vs Produit B : 8 000 CDF en 1h (= 8 000/h) → Priorité B !',
        checkQuestion: 'Un atelier n’a que 100 heures machine libres. Produit X donne 6 000 CDF de marge pour 2h ; Produit Y donne 5 000 CDF pour 1h. Lequel privilégier en premier ?',
        checkOptions: [
          'Le Produit Y (5 000 CDF/heure contre seulement 3 000 CDF/heure pour X)',
          'Le Produit X car 6 000 > 5 000',
          'Produire à moitié les deux au hasard',
          'Fermer la machine pour économiser l’électricité',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Avec un goulot d’étranglement de 100 heures, Produit Y rapporte 100 × 5 000 = 500 000 CDF alors que Produit X ne rapporte que (100÷2) × 6 000 = 300 000 CDF !',
        memoryAnchor: 'Face à un goulot rare → Maximiser la marge par unité de facteur rare.',
      },
    ],
    finalDeliverablePrompt:
      'Calcule la CAF puis la VAN sur 2 ans d’un projet de 12 M CDF générant 7 M CDF par an (taux 10 %), et recommande s’il faut l’accepter.',
  },
  {
    stageId: 'stage_u3',
    stageOrder: 13,
    stageTitle: 'Licence 3 (L3) — Stratégie, Audit, Marchés & Mémoire',
    phaseBadge: 'Université L3 · 13/16',
    projectTitle: 'Audit Interne, Unit Economics (LTV/CAC) & Stratégie d’Expansion ZLECAf',
    realWorldObjective:
      'Rédiger un diagnostic d’audit rigoureux, piloter la rentabilité unitaire d’un modèle scalable et structurer un mémoire de fin de premier cycle.',
    workedExampleModel: {
      title: 'Exemple Modèle : Audit du Ratio LTV / CAC & Gouvernance',
      scenario:
        'Une société B2B dépense 120 000 CDF pour acquérir un client (CAC) qui génère 35 000 CDF de marge nette par mois pendant 12 mois en moyenne (LTV).',
      walkthroughSteps: [
        'Étape 1 — Calcul de la Valeur Vie Client (LTV marge) : 35 000 × 12 = 420 000 CDF.',
        'Étape 2 — Ratio LTV / CAC : 420 000 ÷ 120 000 = 3,5 (supérieur au seuil sain de 3,0).',
        'Étape 3 — Payback CAC (délai de récupération) : 120 000 ÷ 35 000 = 3,4 mois.',
        'Étape 4 — Point d’audit interne : séparation stricte entre celui qui valide la facture et celui qui signe le paiement.',
      ],
      finalTakeaway: 'Un modèle est sain quand LTV ≥ 3 × CAC et que le contrôle interne sépare autorisation, enregistrement et paiement.',
    },
    steps: [
      {
        id: 'tp_u3_s1',
        stepNumber: 1,
        title: 'Appliquer la Séparation des Fonctions en Audit Interne',
        instruction: 'Vérifie qu’aucun employé ne cumule à lui seul la commande, la réception, la comptabilisation et le paiement.',
        hint: 'La fraude prospère dès qu’une seule personne contrôle toute la chaîne de transaction.',
        exampleSnippet: 'Achats passe commande → Magasin réceptionne → Comptabilité saisit → Trésorerie paie.',
        checkQuestion: 'Pourquoi l’auditeur exige-t-il que la personne qui signe les chèques ne soit pas celle qui enregistre les factures fournisseurs ?',
        checkOptions: [
          'Pour empêcher qu’un employé crée une fausse facture fournisseur et se paie lui-même sans détection',
          'Pour ralentir volontairement tous les paiements',
          'Parce que deux stylos coûtent moins cher',
          'Pour supprimer la comptabilité auxiliaire',
        ],
        correctIndex: 0,
        detailedExplanation:
          'La séparation des tâches incompatibles (engagement, garde des actifs, enregistrement, paiement) est le pilier numéro 1 du contrôle interne anti-fraude.',
        memoryAnchor: 'Qui commande ≠ Qui reçoit ≠ Qui comptabilise ≠ Qui paie.',
      },
      {
        id: 'tp_u3_s2',
        stepNumber: 2,
        title: 'Piloter les Unit Economics (LTV, CAC & Payback)',
        instruction: 'Calcule si chaque nouveau client acheté par le marketing rapporte au moins 3 fois son coût d’acquisition.',
        hint: 'Attention : utilise toujours la MARGE brute générée par le client pour la LTV, jamais le simple chiffre d’affaires !',
        exampleSnippet: 'CAC = 150 000 CDF ; LTV marge = 600 000 CDF → Ratio = 4,0x (croissance rentable).',
        checkQuestion: 'Une startup acquiert des clients à 200 000 CDF (CAC) mais chacun ne rapporte que 220 000 CDF de marge totale sur sa durée de vie (LTV). Quel est le diagnostic ?',
        checkOptions: [
          'Modèle fragile (ratio 1,1x < 3x) : le moindre frais fixe ou impayé rend l’entreprise déficitaire',
          'Excellente santé financière permettant d’embaucher massivement',
          'Il suffit d’emprunter 1 milliard pour corriger le ratio',
          'La LTV doit toujours être inférieure au CAC',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Avec LTV/CAC = 1,1, il ne reste que 10 % de marge après acquisition pour payer les salaires, loyers et impôts. Le standard sain exige LTV ≥ 3 × CAC.',
        memoryAnchor: 'Seuil d’or : LTV (en marge) ≥ 3 × CAC.',
      },
      {
        id: 'tp_u3_s3',
        stepNumber: 3,
        title: 'Sécuriser l’Export ZLECAf par Incoterms & Crédit Documentaire',
        instruction: 'Choisis l’Incoterm et le moyen de paiement adaptés pour éviter le risque de non-paiement à l’international.',
        hint: 'Le Crédit Documentaire (Crédoc irrévocable et confirmé) garantit le paiement via les banques dès présentation des documents conformes.',
        exampleSnippet: 'Exportateur → Remise connaissement & certificat d’origine ZLECAf à la banque → Paiement sécurisé.',
        checkQuestion: 'Quel instrument bancaire protège le mieux un exportateur contre le défaut de paiement d’un acheteur étranger inconnu ?',
        checkOptions: [
          'Le Crédit Documentaire irrévocable et confirmé (L/C)',
          'Un simple chèque personnel sans provision',
          'Une promesse orale par téléphone',
          'L’envoi de la marchandise avant tout accord écrit',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Avec une Lettre de Crédit irrévocable et confirmée, la banque de l’importateur (confirmée par une banque locale) s’engage à payer dès remise des documents d’expédition conformes.',
        memoryAnchor: 'Commerce international sûr = Incoterm clair + Crédoc irrévocable confirmé.',
      },
      {
        id: 'tp_u3_s4',
        stepNumber: 4,
        title: 'Structurer un Mémoire de L3 selon la Méthode IMRAD',
        instruction: 'Organise la démonstration scientifique : Introduction/Problématique, Méthodologie, Résultats chiffrés, Analyse & Discussion.',
        hint: 'Une problématique n’est pas un thème vague : c’est une question précise à laquelle des données réelles permettent de répondre.',
        exampleSnippet: '« Dans quelle mesure le crédit fournisseur réduit-il le BFR des PME de négoce à Kinshasa ? »',
        checkQuestion: 'Quelle partie d’un mémoire répond directement au « Comment ai-je collecté et vérifié mes données ? »',
        checkOptions: ['La Méthodologie', 'Les remerciements', 'La page de garde', 'La bibliographie seule'],
        correctIndex: 0,
        detailedExplanation:
          'La section Méthodologie justifie l’échantillon, la période étudiée, les formules économétriques/financières et permet à un jury de vérifier la rigueur scientifique.',
        memoryAnchor: 'IMRAD = Introduction (Pourquoi) → Méthode (Comment) → Résultats (Combien) → Discussion (Quoi décider).',
      },
    ],
    finalDeliverablePrompt:
      'Formule une problématique de mémoire L3 appliquée à l’un des 7 secteurs testés dans le simulateur, avec 2 hypothèses testables et l’indicateur clé de vérification.',
  },
  {
    stageId: 'stage_m_prof',
    stageOrder: 14,
    stageTitle: 'Master — Ingénierie Financière, IA & Politiques Publiques',
    phaseBadge: 'Master Élite · 14/16',
    projectTitle: 'Ingénierie LBO/DCF, Effet de Levier, WACC & Gouvernance Budgétaire',
    realWorldObjective:
      'Modéliser le Coût Moyen Pondéré du Capital (WACC), maîtriser le risque de l’effet de massue et structurer un financement de projet ou PPP.',
    workedExampleModel: {
      title: 'Exemple Modèle : WACC & Arbitrage Effet de Levier vs Effet de Massue',
      scenario:
        'Actif économique rentabilité (ROA) = 14 %. Dette = 40 % à un taux de 9 % (IBP 30 %, donc coût après impôt = 6,3 %). Fonds propres = 60 % exigeant 16 %.',
      walkthroughSteps: [
        'Étape 1 — Calcul du WACC : (60 % × 16 %) + (40 % × 9 % × (1 - 0,30)) = 9,60 % + 2,52 % = 12,12 %.',
        'Étape 2 — Comparaison ROA vs Coût de la dette : 14 % > 9 % → Effet de levier positif ! La dette augmente le ROE des actionnaires.',
        'Étape 3 — Stress test : si le ROA chute à 6 % (< 9 %), l’effet de levier s’inverse en effet de massue qui détruit les fonds propres !',
        'Étape 4 — Free Cash Flow (FCFF) : EBIT(1-t) + Amortissements - CAPEX - ΔBFR.',
      ],
      finalTakeaway: 'La dette enrichit quand ROA > coût de la dette, mais ruine très vite dès que l’activité se retourne.',
    },
    steps: [
      {
        id: 'tp_m_s1',
        stepNumber: 1,
        title: 'Distinguer Effet de Levier Positif et Effet de Massue',
        instruction: 'Compare toujours la rentabilité économique (Re = EBIT / Actif Éco) au taux d’intérêt de la dette (i).',
        hint: 'Si Re > i, s’endetter augmente le ROE ; si Re < i, s’endetter écrase le ROE.',
        exampleSnippet: 'Re = 18 %, i = 10 % → Écart +8 % amplifié par le ratio D/CP !',
        checkQuestion: 'Une société a une rentabilité économique de 7 % mais emprunte à la banque à 14 % d’intérêt. Quel effet subit-elle ?',
        checkOptions: [
          'Un effet de massue : la dette coûte plus cher que ce que rapporte l’activité et détruit la rentabilité des fonds propres',
          'Un effet de levier positif très rentable',
          'Une annulation automatique de sa dette',
          'Une hausse de la TVA déductible',
        ],
        correctIndex: 0,
        detailedExplanation:
          'ROE = Re + (Re - i) × (D/CP). Ici (Re - i) = 7 % - 14 % = -7 % : plus la société s’endette, plus son ROE s’effondre en territoire négatif.',
        memoryAnchor: 'Re > i = Levier d’or | Re < i = Effet de massue mortel.',
      },
      {
        id: 'tp_m_s2',
        stepNumber: 2,
        title: 'Calculer le WACC avec Bouclier Fiscal de la Dette',
        instruction: 'Pondère le coût des fonds propres et le coût de la dette NET d’impôt par leurs poids dans la valeur totale.',
        hint: 'Les intérêts étant déductibles fiscalement, la dette coûte en réalité i × (1 - taux IBP).',
        exampleSnippet: 'CP 50% à 15% + Dette 50% à 10%×(1-0,30) = 7,5% + 3,5% = 11,0%.',
        checkQuestion: 'Pourquoi multiplie-t-on le coût de la dette par (1 - Taux d’IBP) dans la formule du WACC ?',
        checkOptions: [
          'Parce que les intérêts d’emprunt sont déductibles du résultat imposable et réduisent l’impôt IBP payé (bouclier fiscal)',
          'Parce que la banque offre 30 % de remise sur le capital',
          'Parce que les dividendes sont déductibles d’impôt',
          'Pour gonfler artificiellement le taux d’actualisation',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Payer 100 CDF d’intérêts réduit le bénéfice imposable de 100 CDF et économise 30 CDF d’impôt IBP (au taux de 30 %) : le coût réel net n’est donc que de 70 CDF.',
        memoryAnchor: 'Intérêts déductibles = Économie d’impôt = Coût net × (1 - t).',
      },
      {
        id: 'tp_m_s3',
        stepNumber: 3,
        title: 'Construire le Free Cash Flow to the Firm (FCFF)',
        instruction: 'Calcule le flux disponible pour tous les bailleurs (dette + actionnaires) après investissements et variation du BFR.',
        hint: 'N’oublie jamais de retrancher le CAPEX (investissements de maintien) et l’augmentation du BFR !',
        exampleSnippet: 'NOPAT 20 M + Amort 5 M - CAPEX 7 M - ΔBFR 2 M = FCFF 16 M CDF.',
        checkQuestion: 'Lorsqu’une entreprise double son BFR (stocks + créances) pour croître, quel est l’impact sur son Free Cash Flow de l’année ?',
        checkOptions: [
          'La hausse du BFR consomme du cash et diminue le Free Cash Flow disponible',
          'Cela augmente automatiquement le cash en banque',
          'Cela n’a aucun effet sur le cash',
          'Cela supprime les impôts à payer',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Dans FCFF = NOPAT + Amort - CAPEX - ΔBFR, une augmentation positive du BFR (ΔBFR > 0) est une sortie de trésorerie qui réduit le Free Cash Flow.',
        memoryAnchor: '+BFR = Cash immobilisé dehors = -FCFF.',
      },
      {
        id: 'tp_m_s4',
        stepNumber: 4,
        title: 'Structurer un PPP / SPV & Éviter la Double Imposition / BEPS',
        instruction: 'Organise l’allocation des risques dans un Partenariat Public-Privé selon la règle : chaque risque va à celui qui le maîtrise le mieux.',
        hint: 'Risque de construction/délai → Privé ; Risque d’expropriation/permis souverains → Public.',
        exampleSnippet: 'SPV dédié + Cascade de paiements (Cash Waterfall) : O&M → Dette senior → Réserve → Dividendes.',
        checkQuestion: 'Dans l’ordre de priorité de la cascade de paiements (Cash Waterfall) d’un projet financé par SPV, qu’est-ce qui est payé EN DERNIER ?',
        checkOptions: [
          'Les dividendes aux actionnaires (après coûts d’exploitation et service de la dette senior)',
          'Les fournisseurs d’électricité de l’usine',
          'Les intérêts aux banques seniors',
          'Les salaires des opérateurs',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Pour sécuriser les prêteurs d’un SPV, le Cash Waterfall paie d’abord l’exploitation (O&M), puis les créanciers seniors et comptes de réserve, et enfin les dividendes.',
        memoryAnchor: 'Waterfall SPV : Exploiter → Rembourser Dette → Réserves → Rémunérer Actionnaires.',
      },
    ],
    finalDeliverablePrompt:
      'Calcule le WACC d’une cible (60 % CP à 16 %, 40 % Dette à 12 %, IBP 30 %) puis rédige 5 lignes d’arbitrage : à quel taux de rentabilité économique (ROA) l’acquisition devient-elle destructrice de valeur ?',
  },
  {
    stageId: 'stage_doc',
    stageOrder: 15,
    stageTitle: 'Doctorat (Ph.D.) — Haut Savant, Souveraineté & Thèse Suprême',
    phaseBadge: 'Doctorat Ph.D. · 15/16',
    projectTitle: 'Architecture Scientifique, Inférence Causale & Souveraineté Économique',
    realWorldObjective:
      'Produire une recherche originale rigoureuse : distinguer corrélation et causalité, modéliser la stabilité macro-financière et concevoir des institutions inclusives.',
    workedExampleModel: {
      title: 'Exemple Modèle : Lutter contre l’Endogénéité & Crédibilité Monétaire',
      scenario:
        'Une étude observe que les provinces ayant plus de banques ont un PIB plus élevé. Un doctorant teste si c’est l’accès au crédit qui cause la croissance ou l’inverse (causalité inverse).',
      walkthroughSteps: [
        'Étape 1 — Diagnostic d’endogénéité : les banques s’installent là où il y a déjà de la richesse → simple corrélation MCO biaisée.',
        'Étape 2 — Stratégie d’identification : utiliser une variable instrumentale (IV) ou une expérience naturelle (Difference-in-Differences).',
        'Étape 3 — Boucle macroéconomique (Minsky) : en phase d’euphorie, le crédit spéculatif crée un risque systémique.',
        'Étape 4 — Architecture institutionnelle : banque centrale crédible + règle budgétaire contra-cyclique.',
      ],
      finalTakeaway: 'La rigueur scientifique exige de prouver la causalité réelle avant de prescrire une politique nationale.',
    },
    steps: [
      {
        id: 'tp_doc_s1',
        stepNumber: 1,
        title: 'Distinguer Corrélation & Causalité (Biais d’Endogénéité)',
        instruction: 'Identifie les 3 sources de biais dans une régression simple : variable omise, causalité inverse et erreur de mesure.',
        hint: 'Ce n’est pas parce que deux courbes montent ensemble que A cause B !',
        exampleSnippet: 'Variable Z (infrastructure électrique) explique à la fois plus d’usines et plus d’écoles.',
        checkQuestion: 'Pourquoi une régression MCO simple surestime-t-elle souvent l’effet causal d’une politique publique ciblant les régions déjà dynamiques ?',
        checkOptions: [
          'À cause du biais de sélection / endogénéité : ces régions auraient crû plus vite même sans le programme',
          'Parce que la moyenne arithmétique est toujours nulle',
          'Parce que R² vaut toujours 1,00',
          'Parce que l’inflation annule toutes les données',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Si le traitement n’est pas indépendant des caractéristiques inobservées des bénéficiaires, l’estimateur MCO confond l’effet du programme et l’avantage initial.',
        memoryAnchor: 'Corrélation ≠ Causalité → Chercher le contrefactuel (IV, DiD, RDD).',
      },
      {
        id: 'tp_doc_s2',
        stepNumber: 2,
        title: 'Modéliser l’Instabilité Financière de Minsky & la Règle de Taylor',
        instruction: 'Analyse le basculement du financement couvert (Hedge) vers le financement spéculatif puis Ponzi.',
        hint: 'En régime Ponzi, l’emprunteur doit s’endetter encore plus juste pour payer les intérêts !',
        exampleSnippet: 'Stabilité prolongée → Baisse de prudence → Explosion du levier → Crise de liquidité.',
        checkQuestion: 'Selon Hyman Minsky, quelle situation caractérise un agent en financement « Ponzi » ?',
        checkOptions: [
          'Ses flux de trésorerie ne couvrent même pas les intérêts dus : il doit emprunter ou vendre ses actifs pour survivre',
          'Ses flux remboursent à la fois le capital et les intérêts avec marge',
          'Il n’a aucune dette au bilan',
          'Il détient uniquement des bons du Trésor sans risque',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Contrairement à l’emprunteur « Hedge » (couvert), l’emprunteur Ponzi dépend entièrement d’une hausse perpétuelle du prix des actifs ou de nouveaux prêts.',
        memoryAnchor: 'Hedge (sain) → Spéculatif (intérêts seuls) → Ponzi (dette croissante pour intérêts).',
      },
      {
        id: 'tp_doc_s3',
        stepNumber: 3,
        title: 'Concevoir des Institutions Inclusives vs Extractives',
        instruction: 'Applique la théorie des coûts de transaction et des droits de propriété à l’industrialisation locale.',
        hint: 'Sans sécurité juridique des contrats ni concurrence loyale, l’épargne fuit au lieu de s’investir en usines.',
        exampleSnippet: 'Droits clairs + Justice commerciale rapide + Infrastructures → Baisse des coûts de transaction.',
        checkQuestion: 'Quel est l’impact économique majeur d’une institution dite « extractive » sur l’investissement productif ?',
        checkOptions: [
          'Elle décourage l’innovation et l’investissement privé de long terme en captant les rentes au profit d’une minorité',
          'Elle garantit l’égalité absolue devant les appels d’offres',
          'Elle élimine tous les coûts de transaction juridiques',
          'Elle augmente la productivité totale des facteurs',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Lorsque les règles protègent des monopoles rentiers et rendent les droits de propriété incertains, les entrepreneurs préfèrent le négoce court terme à l’industrie durable.',
        memoryAnchor: 'Institutions inclusives = Règles stables pour tous = Industrialisation.',
      },
      {
        id: 'tp_doc_s4',
        stepNumber: 4,
        title: 'Défendre une Thèse face au Jury Suprême (Tests de Robustesse)',
        instruction: 'Anticipe les objections des rapporteurs avec des tests de sensibilité et de falsification.',
        hint: 'Répondre honnêtement aux limites de son propre modèle renforce la crédibilité scientifique devant un jury.',
        exampleSnippet: 'Test placebo sur période pré-réforme + changement de spécification des erreurs types.',
        checkQuestion: 'Face à une critique majeure d’un rapporteur sur un biais potentiel de vos données, quelle est la meilleure posture doctorale ?',
        checkOptions: [
          'Reconnaître rigoureusement la limite, présenter un test de robustesse alternatif et borner l’amplitude du biais possible',
          'Refuser de répondre et accuser le jury',
          'Supprimer discrètement les données gênantes sans le mentionner',
          'Affirmer que la théorie remplace toute vérification empirique',
        ],
        correctIndex: 0,
        detailedExplanation:
          'L’intégrité scientifique (Revise & Resubmit) consiste à tester la robustesse de ses conclusions sous des hypothèses alternatives plutôt que de dissimuler une limite.',
        memoryAnchor: 'Rigueur doctorale = Transparence + Tests de robustesse + Réponse mesurée.',
      },
    ],
    finalDeliverablePrompt:
      'Esquisse l’architecture de ta Thèse / Note Souveraine : Question causale centrale, méthode d’identification retenue, variable clé mesurée et 2 réformes institutionnelles chiffrées.',
  },
  {
    stageId: 'stage_pro',
    stageOrder: 16,
    stageTitle: 'Vie Professionnelle — Salarié Cadre, Entrepreneur PDG & Homme d’État',
    phaseBadge: 'Exécutif & Carrière · 16/16',
    projectTitle: 'Plan de Déploiement Multi-Entreprises (Salarié · Fondateur · Dirigeant Public)',
    realWorldObjective:
      'Transformer l’ensemble du cursus en résultats mesurables dès les 90 premiers jours en poste dans n’importe quelle organisation (entreprise privée, banque, industrie, cabinet ou État).',
    workedExampleModel: {
      title: 'Exemple Modèle : Plan 90 Jours d’un Nouveau Cadre Financier ou Dirigeant',
      scenario:
        'Vous rejoignez une organisation (distribution, banque, industrie ou agence publique) dont la marge s’érode et où la trésorerie manque de visibilité.',
      walkthroughSteps: [
        'Jours 1–30 (Diagnostic) : auditer les flux de cash réels, le BFR, la conformité fiscale/sociale et les 20 % de clients/produits générant 80 % de la marge.',
        'Jours 31–60 (Stabilisation) : instaurer un tableau de trésorerie hebdomadaire à 13 semaines, recouvrement des créances échues et coupe des gaspillages.',
        'Jours 61–90 (Croissance) : renégocier les contrats clés, former l’équipe et présenter au Conseil un plan ROI chiffré.',
      ],
      finalTakeaway: 'Un diplômé polyvalent s’adapte à n’importe quel employeur en parlant le langage universel du cash, du risque et de l’impact.',
    },
    steps: [
      {
        id: 'tp_pro_s1',
        stepNumber: 1,
        title: 'Audit Express des 30 Premiers Jours dans une Nouvelle Entreprise',
        instruction: 'Sache quelles 4 pièces demander dès le 1er jour dans n’importe quel secteur : Balance âgée, Plan de cash 13 semaines, Grand livre TVA/DGI et Contrats clés.',
        hint: 'Ne lance jamais une réforme coûteuse avant d’avoir mesuré la réalité exacte du cash et des engagements.',
        exampleSnippet: 'Diagnostic Commerce ≠ Banque ≠ Industrie : on vérifie d’abord le moteur de cash propre au secteur.',
        checkQuestion: 'Lors de votre prise de fonction comme DAF dans une entreprise inconnue, quel outil mettez-vous en place dès la 1re semaine pour éviter toute surprise de liquidité ?',
        checkOptions: [
          'Un plan de trésorerie glissant à 13 semaines rapproché des relevés bancaires réels',
          'Une refonte complète du logo de l’entreprise',
          'Un emprunt bancaire massif sans analyse du BFR',
          'L’arrêt immédiat de toute facturation pendant 2 mois',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Le prévisionnel de trésorerie glissant à 13 semaines donne la visibilité opérationnelle immédiate sur les encaissements attendus et décaissements critiques (salaires, impôts, fournisseurs).',
        memoryAnchor: 'Jours 1–30 : Visibilité Cash (13 semaines) + Conformité DGI/CNSS + Top 20% Marges.',
      },
      {
        id: 'tp_pro_s2',
        stepNumber: 2,
        title: 'Adapter Son Diagnostic au Secteur de l’Employeur',
        instruction: 'Identifie l’indicateur critique n°1 selon l’entreprise qui te recrute : BFR (Négoce), NPL/Liquidité (Banque), Seuil/Rendement (Industrie), Churn/LTV (Tech), Redevabilité (Public).',
        hint: 'Utilise le simulateur multi-entreprises pour t’entraîner sur au moins 3 secteurs différents !',
        exampleSnippet: 'En Banque : taux de défaut (NPL) ; en SaaS : churn & LTV/CAC ; en Négoce : rotation stocks.',
        checkQuestion: 'Si vous êtes recruté comme analyste dans une banque commerciale, quel indicateur devient votre priorité absolue de surveillance ?',
        checkOptions: [
          'Le taux de créances douteuses (impayés) et le ratio de liquidité réglementaire',
          'Le nombre de palettes en entrepôt de supermarché',
          'Le coût du ciment par mètre carré',
          'Le taux de clic sur une bannière musicale',
        ],
        correctIndex: 0,
        detailedExplanation:
          'La santé d’une banque dépend de la qualité de son portefeuille de crédits (taux d’impayés maîtrisé) et de sa capacité à honorer les retraits des déposants.',
        memoryAnchor: 'Chaque secteur a son KPI vital : s’adapter à l’employeur, c’est parler son KPI dès l’entretien.',
      },
      {
        id: 'tp_pro_s3',
        stepNumber: 3,
        title: 'Négocier Son Contrat, Ses Objectifs & Sa Rémunération par la Valeur',
        instruction: 'Chiffre l’impact financier ou organisationnel que ton poste apporte à l’entreprise avant de négocier.',
        hint: 'Un employeur finance facilement un salaire quand le candidat démontre un retour sur investissement mesurable.',
        exampleSnippet: '« En automatisant le recouvrement client, je peux libérer 15 M CDF de trésorerie dès le trimestre 1. »',
        checkQuestion: 'Quel argument convainc le mieux un directeur général lors d’un entretien d’embauche ou d’évaluation ?',
        checkOptions: [
          'Démontrer par des cas chiffrés comment vos compétences réduisent les risques, abaissent les coûts ou augmentent les encaissements',
          'Dire simplement que vous avez besoin d’argent pour vos vacances',
          'Critiquer l’ensemble de vos anciens collègues',
          'Refuser d’expliquer vos réalisations passées',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Les recruteurs achètent des solutions chiffrées à leurs problèmes (gain de marge, conformité fiscale, vitesse d’exécution, sécurité de trésorerie).',
        memoryAnchor: 'Votre CV prouve la méthode ; votre entretien chiffre la valeur créée.',
      },
      {
        id: 'tp_pro_s4',
        stepNumber: 4,
        title: 'Exercer un Leadership Éthique, Juridique & Durable',
        instruction: 'Concilie performance financière à court terme, conformité fiscale/sociale stricte et réputation durable.',
        hint: 'La fraude ou l’impasse fiscale donne parfois un gain artificiel sur 3 mois puis détruit l’entreprise ou la carrière sur 10 ans.',
        exampleSnippet: 'Conformité DGI + Respect CNSS + Transparence Conseil = Croissance finançable par les banques.',
        checkQuestion: 'Pourquoi la conformité fiscale (DGI) et sociale (CNSS) constitue-t-elle un avantage stratégique et pas seulement une contrainte ?',
        checkOptions: [
          'Elle protège contre les pénalités ruineuses et rend l’entreprise éligible aux crédits bancaires et grands appels d’offres',
          'Elle sert uniquement à remplir des classeurs vides',
          'Elle empêche de facturer les clients',
          'Elle dispense d’avoir une comptabilité',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Aucune grande banque, aucun grand groupe international ni aucun marché public n’accepte de travailler avec une société non conforme fiscalement et socialement.',
        memoryAnchor: 'Conformité = Accès aux grands contrats + Crédit bancaire moins cher.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige ton Plan de Carrière & Déploiement 90 Jours : indique 2 secteurs d’entreprises que tu as testés, le poste visé dans chacun et les 3 actions chiffrées que tu y mènerais dès ton arrivée.',
  },
];

export function getTutorialProjectForStage(stageId: string): TutorialProject {
  return (
    TUTORIAL_PROJECTS.find((p) => p.stageId === stageId) ||
    TUTORIAL_PROJECTS[0]
  );
}
