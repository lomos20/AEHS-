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
    phaseBadge: 'Éveil Atelier · 1/16',
    projectTitle: 'Le Jardin des Boîtes : Couleurs, Formes & Premiers Comptages',
    realWorldObjective:
      'Observer les objets de la classe, distinguer leurs couleurs et formes simples, et compter doucement jusqu’à 3 sans en sauter.',
    workedExampleModel: {
      title: 'Modèle guidé : Préparer les boîtes du coin lecture',
      scenario:
        'Sur le tapis bleu, Maîtresse Solange dépose 2 anneaux jaunes lisses et 1 gros dé vert en bois.',
      walkthroughSteps: [
        'Étape 1 — J’observe avec mes yeux et mes mains : l’anneau est rond sans coin, le dé a des faces carrées.',
        'Étape 2 — Je trie par famille : les anneaux jaunes rejoignent le bac jaune, le dé vert va dans le bac vert.',
        'Étape 3 — Je compte en touchant du doigt : « 1 anneau, 2 anneaux » puis « 1 dé ».',
        'Étape 4 — Je prête avec sourire : « Voici un anneau pour toi, s’il te plaît ! Merci ! »',
      ],
      finalTakeaway: 'On regarde la couleur et la forme, puis on touche chaque objet une seule fois pour compter juste.',
    },
    steps: [
      {
        id: 'tp_m1_s1',
        stepNumber: 1,
        title: 'Reconnaître Quatre Couleurs de la Nature',
        instruction:
          'Observe les fiches posées sur la table et associe chaque image à sa famille : rouge, bleu, jaune ou vert.',
        hint: 'Le feuillage est vert, le ciel est bleu, le citron est jaune et la fraise est rouge.',
        exampleSnippet: 'Citron -> Jaune | Feuille fraîche -> Vert | Mer claire -> Bleu.',
        checkQuestion: 'Dans le jardin d’éveil, quelle couleur associe-t-on à une feuille d’arbre bien fraîche ?',
        checkOptions: ['Bleu', 'Vert', 'Jaune', 'Gris'],
        correctIndex: 1,
        detailedExplanation:
          'Une feuille saine et fraîche est verte. Relier chaque couleur à un repère familier aide à ne plus jamais hésiter.',
        memoryAnchor: 'Feuille = Vert · Citron = Jaune · Ciel = Bleu.',
      },
      {
        id: 'tp_m1_s2',
        stepNumber: 2,
        title: 'Comparer Rond Sans Coins et Carré Bien Posé',
        instruction:
          'Fais rouler doucement un anneau rond puis essaie avec un cube en bois : observe pourquoi l’un tourne et l’autre s’arrête.',
        hint: 'Le cube a des coins qui le posent à plat ; le rond glisse en continu.',
        exampleSnippet: 'La roue roule sur son bord lisse ; la brique reste stable sur ses faces plates.',
        checkQuestion: 'Lequel de ces objets du quotidien a des faces carrées et reste sage sans rouler tout seul ?',
        checkOptions: [
          'Une boule de pâte ronde',
          'Une balle de tennis',
          'Un cube de construction en bois',
          'Une roue de vélo',
        ],
        correctIndex: 2,
        detailedExplanation:
          'Le cube possède des faces plates et des coins droits : il ne roule pas comme une balle ou une roue.',
        memoryAnchor: 'Sans coin = ça roule ; Faces plates = ça tient droit.',
      },
      {
        id: 'tp_m1_s3',
        stepNumber: 3,
        title: 'Dénombrer de 1 à 3 en Pointant du Doigt',
        instruction:
          'Alignes 3 bouchons propres devant toi. Déplace chaque bouchon vers la droite au moment exact où tu dis « un », « deux », « trois ».',
        hint: 'Un seul geste du doigt pour un seul mot prononcé à voix haute.',
        exampleSnippet: 'Je glisse le 1er bouchon (« 1 »), le 2e (« 2 »), puis le dernier (« 3 »).',
        checkQuestion: 'Tu as déjà 1 bille dans ton gobelet et tu y déposes encore 2 billes. Combien de billes y a-t-il dedans ?',
        checkOptions: ['3 billes', '1 bille', '5 billes', '0 bille'],
        correctIndex: 0,
        detailedExplanation:
          'En partant de 1 bille et en ajoutant 2 billes de plus, on compte : 2, puis 3. Il y a donc 3 billes.',
        memoryAnchor: '1 + 2 = 3 objets bien comptés.',
      },
      {
        id: 'tp_m1_s4',
        stepNumber: 4,
        title: 'Parler Poliment et Prendre Soin des Boîtes',
        instruction:
          'Range chaque jouet dans sa boîte étiquetée dès la fin du jeu et remercie ton voisin qui t’aide.',
        hint: 'Dire « S’il te plaît » et « Merci » rend l’atelier joyeux pour tout le monde.',
        exampleSnippet: '« S’il te plaît, peux-tu me passer le bac vert ? Merci ! »',
        checkQuestion: 'Que faut-il faire quand la clochette annonce la fin de l’atelier des cubes ?',
        checkOptions: [
          'Laisser les cubes sous les chaises',
          'Cacher un cube dans sa poche',
          'Ranger calmement chaque pièce dans sa boîte en s’entraidant',
          'Courir en criant dans la salle',
        ],
        correctIndex: 2,
        detailedExplanation:
          'Ranger sa place ensemble garde le matériel complet et évite à quelqu’un de tomber.',
        memoryAnchor: 'Après l’atelier : on trie, on range, on dit merci.',
      },
    ],
    finalDeliverablePrompt:
      'Nomme trois objets autour de toi (leur couleur, leur forme ronde ou carrée, et combien tu en comptes jusqu’à 3).',
  },
  {
    stageId: 'stage_m2',
    stageOrder: 2,
    stageTitle: '2e Année Maternelle (Moyenne Section)',
    phaseBadge: 'Éveil Atelier · 2/16',
    projectTitle: 'Le Comptoir du Potager : Tailles, Rythmes & Partage jusqu’à 10',
    realWorldObjective:
      'Ordonner du plus court au plus long, compter sur ses dix doigts, prolonger un rythme alterné et partager équitablement.',
    workedExampleModel: {
      title: 'Modèle guidé : Ranger 6 carottes et 4 courgettes pour deux paniers',
      scenario:
        'Pour préparer deux paniers jumeaux, tu reçois 6 carottes de tailles différentes et 4 courgettes.',
      walkthroughSteps: [
        'Étape 1 — Je classe par grandeur : la plus petite carotte à gauche, la moyenne au milieu, la plus longue à droite.',
        'Étape 2 — Je vérifie le total sur mes doigts : 6 + 4 = 10 légumes en tout.',
        'Étape 3 — Je distribue « 1 à gauche, 1 à droite » : chaque panier reçoit 3 carottes et 2 courgettes.',
        'Étape 4 — Je reconnais les voyelles C (Céléri/Carotte — voyelle A/O/I) et O pour Ordonner.',
      ],
      finalTakeaway: 'Classer par taille puis partager « un pour toi, un pour moi » évite toute injustice.',
    },
    steps: [
      {
        id: 'tp_m2_s1',
        stepNumber: 1,
        title: 'Classer Petit, Moyen et Grand sur une Ligne',
        instruction: 'Pose 3 bâtonnets ou 3 flacons côte à côte sur la table plate du plus petit jusqu’au plus grand.',
        hint: 'Aligne toujours le bas des objets sur la même ligne droite pour ne pas être trompé.',
        exampleSnippet: 'Flacon court (gauche) → Flacon moyen (milieu) → Grand flacon (droite).',
        checkQuestion: 'Lorsque tu ranges trois tours de cubes de la plus petite à la plus grande, laquelle va tout à gauche ?',
        checkOptions: ['La plus haute tour', 'La tour moyenne', 'La plus petite tour', 'N’importe laquelle'],
        correctIndex: 2,
        detailedExplanation:
          'Dans l’ordre croissant (du plus petit au plus grand), on démarre tout à gauche par la plus petite tour.',
        memoryAnchor: 'Gauche = Petit → Milieu = Moyen → Droite = Grand.',
      },
      {
        id: 'tp_m2_s2',
        stepNumber: 2,
        title: 'Dénombrer de 1 à 10 sans Oublier de Nombre',
        instruction: 'Compte 9 cailloux peints en les touchant avec ton index l’un après l’autre.',
        hint: 'Une main ouverte fait 5 doigts ; complète avec 4 doigts de la seconde main pour arriver à 9.',
        exampleSnippet: '5 jetons + 4 jetons = 9 jetons bien alignés.',
        checkQuestion: 'Une main montre 5 doigts et l’autre montre 3 doigts. Combien de doigts comptes-tu en tout ?',
        checkOptions: ['7 doigts', '8 doigts', '9 doigts', '6 doigts'],
        correctIndex: 1,
        detailedExplanation:
          'En partant de 5 et en comptant 3 de plus (6, 7, 8), on obtient exactement 8 doigts.',
        memoryAnchor: '5 (une main) + 3 = 8.',
      },
      {
        id: 'tp_m2_s3',
        stepNumber: 3,
        title: 'Prolonger un Rythme Alterné AB-AB',
        instruction: 'Observe la file : Feuille, Caillou, Feuille, Caillou, Feuille... devine quel objet vient ensuite.',
        hint: 'Dis le rythme à voix haute comme une musique régulière : A, B, A, B, A...',
        exampleSnippet: 'Rouge, Vert, Rouge, Vert, Rouge → Vert.',
        checkQuestion: 'Quelle perle continue la suite : Étoile, Lune, Étoile, Lune, Étoile, [ ? ]',
        checkOptions: ['Étoile', 'Soleil', 'Nuage', 'Lune'],
        correctIndex: 3,
        detailedExplanation:
          'Les deux éléments alternent un sur deux : après « Étoile » vient toujours « Lune ».',
        memoryAnchor: 'Rythme 1-2-1-2 : jamais deux pareils d’affilée !',
      },
      {
        id: 'tp_m2_s4',
        stepNumber: 4,
        title: 'Partager en Parts Égales entre Deux Amis',
        instruction: 'Répartis 8 noix de palme ou jetons entre 2 bols en donnant 1 à tour de rôle.',
        hint: 'Lorsque tous les jetons sont placés, vérifie en comptant chaque bol.',
        exampleSnippet: '8 partagés entre 2 amis = 4 chacun (4 + 4 = 8).',
        checkQuestion: 'Si tu partages équitablement 8 images entre 2 camarades, combien chacun en reçoit-il ?',
        checkOptions: ['4 images chacun', '6 et 2 images', '3 images chacun', '8 images chacun'],
        correctIndex: 0,
        detailedExplanation:
          '4 + 4 = 8 : les deux paquets sont identiques, personne n’a plus que l’autre.',
        memoryAnchor: 'Partager juste = même quantité dans chaque bol.',
      },
    ],
    finalDeliverablePrompt:
      'Explique comment tu as rangé 3 objets du plus petit au plus grand et partagé 8 jetons entre 2 camarades.',
  },
  {
    stageId: 'stage_m3',
    stageOrder: 3,
    stageTitle: '3e Année Maternelle (Grande Section)',
    phaseBadge: 'Éveil Atelier · 3/16',
    projectTitle: 'Studio des Syllabes & Petit Kiosque de Jetons (jusqu’à 20)',
    realWorldObjective:
      'Frapper les syllabes orales des mots courants, calculer ajouts et retraits jusqu’à 20 et découvrir l’épargne dans une tirelire.',
    workedExampleModel: {
      title: 'Modèle guidé : Composer deux étiquettes et payer en jetons',
      scenario:
        'Tu possèdes 14 jetons. Tu fabriques l’étiquette « TO-MA-TE » et achètes 1 stylo (5 jetons) plus 1 règle (4 jetons).',
      walkthroughSteps: [
        'Étape 1 — Je frappe le mot « TO-MA-TE » dans mes mains : 3 syllabes.',
        'Étape 2 — J’additionne le coût : 5 jetons + 4 jetons = 9 jetons.',
        'Étape 3 — Je retire ce que je paie sur la frise : 14 − 9 = 5 jetons restants.',
        'Étape 4 — Je glisse 2 jetons dans ma tirelire d’épargne pour demain.',
      ],
      finalTakeaway: 'Frapper les syllabes prépare la lecture, et compter le reste après retrait évite toute erreur.',
    },
    steps: [
      {
        id: 'tp_m3_s1',
        stepNumber: 1,
        title: 'Frapper Chaque Syllabe Sans Compter les Lettres',
        instruction: 'Prononce lentement le mot « PA-PA-YE » en tapant une fois dans tes mains par son coupé.',
        hint: 'Ne compte pas toutes les lettres écrites : écoute seulement les morceaux chantés du mot.',
        exampleSnippet: 'BOU-GIE = 2 frappes | MA-NIOC = 2 frappes | TO-MA-TE = 3 frappes.',
        checkQuestion: 'Combien de syllabes frappes-tu quand tu prononces clairement le mot « BA-NA-NE » ?',
        checkOptions: ['2 syllabes', '6 syllabes', '3 syllabes', '1 syllabe'],
        correctIndex: 2,
        detailedExplanation:
          'On découpe oralement « ba – na – ne », soit exactement 3 frappes de mains.',
        memoryAnchor: '1 frappe = 1 syllabe entendue (pas chaque lettre).',
      },
      {
        id: 'tp_m3_s2',
        stepNumber: 2,
        title: 'Surcompter Après 10 jusqu’à 20',
        instruction: 'Forme un paquet de 10 bâtonnets liés, puis ajoute 6 bâtonnets isolés à côté.',
        hint: 'Ne recompte pas les 10 depuis 1 : dis « dix » et poursuis « onze, douze... »',
        exampleSnippet: '1 paquet de 10 + 4 isolés = 14.',
        checkQuestion: 'Tu as une boîte de 10 crayons plus 5 crayons posés à côté. Quel nombre obtiens-tu ?',
        checkOptions: ['15 crayons', '5 crayons', '50 crayons', '10 crayons'],
        correctIndex: 0,
        detailedExplanation:
          '10 + 5 = 15 : une dizaine et cinq unités.',
        memoryAnchor: '1 dizaine (10) + unités à droite = nombre de 11 à 19.',
      },
      {
        id: 'tp_m3_s3',
        stepNumber: 3,
        title: 'Trouver le Reste Après Retrait',
        instruction: 'Pose 12 jetons puis enlève 5 jetons mis de côté : compte ceux qui restent devant toi.',
        hint: 'Pour 12 − 5, recule de 5 pas sur la bande numérique ou enlève 2 puis encore 3.',
        exampleSnippet: '12 − 2 = 10, puis 10 − 3 = 7.',
        checkQuestion: 'Il y a 11 biscuits sur le plateau et 4 sont mangés. Combien en reste-t-il ?',
        checkOptions: ['15 biscuits', '8 biscuits', '6 biscuits', '7 biscuits'],
        correctIndex: 3,
        detailedExplanation:
          '11 − 4 = 7 biscuits (car 7 + 4 = 11).',
        memoryAnchor: 'Vérifie toujours une soustraction en additionnant dans l’autre sens : 7 + 4 = 11.',
      },
      {
        id: 'tp_m3_s4',
        stepNumber: 4,
        title: 'Découvrir la Tirelire & la Séparation des Jetons',
        instruction: 'Garde toujours quelques jetons dans ta boîte « réserve » avant d’échanger tout le reste.',
        hint: 'Sans réserve, on ne peut plus participer au jeu du lendemain.',
        exampleSnippet: 'Sur 7 jetons gagnés, 3 vont dans la tirelire et 4 restent pour jouer.',
        checkQuestion: 'Pourquoi un futur élève de primaire garde-t-il toujours des jetons en réserve dans sa tirelire ?',
        checkOptions: [
          'Pour ne rien perdre du tout jamais',
          'Pour avoir de quoi réaliser un projet ou besoin futur',
          'Pour cacher ses cahiers',
          'Pour oublier de compter',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Mettre de côté permet de préparer des projets plus grands au lieu de tout consommer d’un coup.',
        memoryAnchor: 'Réserve aujourd’hui = liberté demain.',
      },
    ],
    finalDeliverablePrompt:
      'Invente un petit dialogue d’échange avec 2 mots découpés en syllabes et un calcul simple jusqu’à 20.',
  },
  {
    stageId: 'stage_p1',
    stageOrder: 4,
    stageTitle: '1re & 2e Primaire — Degré Élémentaire',
    phaseBadge: 'Primaire Atelier · 4/16',
    projectTitle: 'La Librairie Scolaire : Additions à Retenue & Rendu de Monnaie CDF',
    realWorldObjective:
      'Poser des additions et soustractions exactes avec retenue, distinguer dizaines et unités et rendre la monnaie en CDF sans erreur.',
    workedExampleModel: {
      title: 'Modèle guidé : Servir un écolier avec un billet de 5 000 CDF',
      scenario:
        'Un camarade achète une ardoise à 1 800 CDF et une boîte de craies à 700 CDF, puis paie avec un billet de 5 000 CDF.',
      walkthroughSteps: [
        'Étape 1 — Total des achats : 1 800 + 700 = 2 500 CDF.',
        'Étape 2 — Monnaie à rendre : 5 000 − 2 500 = 2 500 CDF.',
        'Étape 3 — Vérification par l’addition inverse : 2 500 + 2 500 = 5 000 CDF.',
        'Étape 4 — Rédaction correcte : « Le libraire rend 2 500 CDF au client. »',
      ],
      finalTakeaway: 'Toujours aligner unités sous unités et contrôler la monnaie rendue par une addition inverse.',
    },
    steps: [
      {
        id: 'tp_p1_s1',
        stepNumber: 1,
        title: 'Lire & Décomposer Dizaines et Unités',
        instruction: 'Écris tout nombre en montrant ses paquets de 10 (dizaines) et ses chiffres restants (unités).',
        hint: 'Dans 63, le 6 est à gauche (6 dizaines = 60) et le 3 à droite (3 unités).',
        exampleSnippet: '63 = 60 + 3 | 2 400 CDF = 2 billets de 1 000 + 400 CDF.',
        checkQuestion: 'Dans le nombre 94, combien d’unités vaut exactement le chiffre 9 ?',
        checkOptions: ['9 unités', '90 unités (9 dizaines)', '40 unités', '900 unités'],
        correctIndex: 1,
        detailedExplanation:
          'Le chiffre des dizaines (9 à gauche) représente 9 paquets de 10, soit 90 unités.',
        memoryAnchor: 'Gauche (2e position) = Dizaines (×10) · Droite = Unités.',
      },
      {
        id: 'tp_p1_s2',
        stepNumber: 2,
        title: 'Poser une Addition avec Retenue sans Décaler',
        instruction: 'Aligne les unités à droite. Quand la somme dépasse 9, écris le chiffre des unités et reporte 1 dizaine en haut.',
        hint: 'Par exemple 28 + 37 : 8 + 7 = 15 → je pose 5 et je retiens 1 dizaine.',
        exampleSnippet: '28 + 37 = (8+7=15, retiens 1) → 1 + 2 + 3 = 6 → 65.',
        checkQuestion: 'Calcule 36 + 27 en posant l’addition avec retenue :',
        checkOptions: ['53', '64', '63', '513'],
        correctIndex: 2,
        detailedExplanation:
          '6 + 7 = 13 (je pose 3 et retiens 1) ; 1 + 3 + 2 = 6 dizaines -> 63.',
        memoryAnchor: 'Ne jamais écrire « 13 » en entier dans la colonne des unités : pose 3, retiens 1 !',
      },
      {
        id: 'tp_p1_s3',
        stepNumber: 3,
        title: 'Rendre la Monnaie et Contrôler à l’Envers',
        instruction: 'Soustrais le montant total du billet présenté, puis additionne achat + monnaie pour vérifier.',
        hint: 'Tu peux aussi compter par bonds depuis le prix jusqu’au billet.',
        exampleSnippet: 'Achat 3 300 CDF, billet 5 000 CDF -> +700 (4 000) +1 000 (5 000) = 1 700 CDF rendus.',
        checkQuestion: 'Tu achètes un livret à 1 400 CDF avec un billet de 2 000 CDF. Quelle monnaie reçois-tu ?',
        checkOptions: ['600 CDF', '1 600 CDF', '3 400 CDF', '400 CDF'],
        correctIndex: 0,
        detailedExplanation:
          '2 000 − 1 400 = 600 CDF. Contrôle : 1 400 + 600 = 2 000 CDF.',
        memoryAnchor: 'Prix payé + Monnaie rendue = Billet de départ.',
      },
      {
        id: 'tp_p1_s4',
        stepNumber: 4,
        title: 'Construire une Phrase Réponse Correcte et Complète',
        instruction: 'Commence par une majuscule, accorde le verbe et termine par le nombre suivi de son unité (CDF).',
        hint: 'Écrire uniquement « 600 » ne précise ni quoi ni combien.',
        exampleSnippet: '« La marchande remet 600 CDF de monnaie à l’écolier. »',
        checkQuestion: 'Quelle phrase réponse respecte toutes les règles de présentation de 2e Primaire ?',
        checkOptions: [
          '600',
          'Il rend 600 mètres.',
          'Il reste exactement 600 CDF dans la boîte.',
          'il reste beaucoup',
        ],
        correctIndex: 2,
        detailedExplanation:
          'Majuscule, sens complet, nombre exact, unité monétaire adaptée (CDF) et point final.',
        memoryAnchor: 'Majuscule + Sujet + Verbe + Nombre + Unité + Point.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige une courte fiche d’achat scolaire : 2 articles chiffrés en CDF, le total payé, le billet donné et le contrôle de la monnaie rendue.',
  },
  {
    stageId: 'stage_p2',
    stageOrder: 5,
    stageTitle: '3e & 4e Primaire — Degré Moyen',
    phaseBadge: 'Primaire Atelier · 5/16',
    projectTitle: 'Atelier Menuiserie & Couture : Coût Unitaire, Stock Vendu & Aire',
    realWorldObjective:
      'Calculer le coût réel d’un objet fabriqué ou acheté en lot, distinguer recette et marge sur les seuls articles vendus, et mesurer périmètre et aire.',
    workedExampleModel: {
      title: 'Modèle guidé : Fabrication de 10 trousses scolaires en tissu',
      scenario:
        'Un atelier achète un rouleau pour 10 trousses à 18 000 CDF plus 2 000 CDF de fermetures. On vend 7 trousses à 3 000 CDF l’unité.',
      walkthroughSteps: [
        'Étape 1 — Coût total du lot de 10 trousses : 18 000 + 2 000 = 20 000 CDF -> 2 000 CDF par trousse.',
        'Étape 2 — Recette sur les 7 trousses vendues : 7 × 3 000 = 21 000 CDF encaissés.',
        'Étape 3 — Bénéfice réel sur les 7 vendues : 7 × (3 000 − 2 000) = 7 000 CDF (les 3 invendues restent en stock !).',
        'Étape 4 — Phrase accordée au pluriel : « Les couturières préparent dix trousses solides. »',
      ],
      finalTakeaway: 'On ne compte jamais les invendus comme perdus : la marge se mesure uniquement sur les articles vendus.',
    },
    steps: [
      {
        id: 'tp_p2_s1',
        stepNumber: 1,
        title: 'Diviser pour Obtenir le Coût de Revient d’une Unité',
        instruction: 'Additionne le prix d’achat et les frais directs du lot, puis divise par la quantité fabriquée.',
        hint: 'Inclus toujours le transport ou les accessoires avant de diviser.',
        exampleSnippet: 'Carton 12 000 + Transport 3 000 = 15 000 CDF pour 10 unités → 1 500 CDF/unité.',
        checkQuestion: 'Un pack de 6 boîtes coûte 7 200 CDF avec 1 200 CDF de transport inclus en plus (total 8 400 CDF). Quel est le coût réel d’1 boîte ?',
        checkOptions: ['1 200 CDF', '1 400 CDF', '8 400 CDF', '1 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          'Coût total = 7 200 + 1 200 = 8 400 CDF. Par boîte : 8 400 ÷ 6 = 1 400 CDF.',
        memoryAnchor: 'Coût Unitaire = (Prix du lot + Frais directs) ÷ Nombre d’articles.',
      },
      {
        id: 'tp_p2_s2',
        stepNumber: 2,
        title: 'Calculer la Marge Sur les Seuls Articles Vendus',
        instruction: 'Multiplie la marge unitaire (Prix Vente − Coût Unitaire) uniquement par la quantité vendue.',
        hint: 'Les articles qui restent sur l’étagère ont encore une valeur de stock : ils ne sont pas perdus.',
        exampleSnippet: '10 achetés à 1 000, 6 vendus à 1 500 → Marge sur vendus = 6 × 500 = 3 000 CDF.',
        checkQuestion: 'Tu achètes 10 cahiers à 800 CDF/pièce et tu en vends 5 à 1 100 CDF/pièce. Quel bénéfice as-tu dégagé sur ces 5 ventes ?',
        checkOptions: ['5 500 CDF', '8 000 CDF', '1 500 CDF', '3 000 CDF'],
        correctIndex: 2,
        detailedExplanation:
          'Gain par cahier vendu = 1 100 − 800 = 300 CDF. Pour 5 cahiers vendus : 5 × 300 = 1 500 CDF (5 cahiers restent en stock).',
        memoryAnchor: 'Bénéfice sur ventes = Qté vendue × (PV − PA).',
      },
      {
        id: 'tp_p2_s3',
        stepNumber: 3,
        title: 'Mesurer Contour (Périmètre) vs Surface (Aire)',
        instruction: 'Trace le contour d’une table pour poser une bordure (m) ou mesure son plateau pour poser un tapis (m²).',
        hint: 'Le tour s’additionne (2×L + 2×l) ; la surface intérieure se multiplie (L × l).',
        exampleSnippet: 'Plateau 4 m × 2 m → Périmètre = 12 m ; Surface = 8 m².',
        checkQuestion: 'Un panneau rectangulaire mesure 5 m de long sur 3 m de large. Combien de mètres de ruban faut-il pour faire tout son tour (périmètre) ?',
        checkOptions: ['15 m', '8 m', '16 m', '10 m'],
        correctIndex: 2,
        detailedExplanation:
          'Périmètre = 2 × (5 + 3) = 16 m. (15 m² serait la surface intérieure).',
        memoryAnchor: 'Tour = Périmètre (2L + 2l) · Intérieur = Aire (L × l).',
      },
      {
        id: 'tp_p2_s4',
        stepNumber: 4,
        title: 'Accorder le Sujet et le Verbe au Pluriel',
        instruction: 'Identifie le sujet avant de conjuguer : si plusieurs personnes agissent, le verbe prend -nt.',
        hint: 'Remplace le sujet pluriel par « ils » ou « elles » dans ta tête.',
        exampleSnippet: '« Les apprentis mesurent les planches. » (-ent)',
        checkQuestion: 'Choisis la phrase sans aucune faute d’accord :',
        checkOptions: [
          'Les menuisiers vérifie chaque mesure.',
          'Les menuisiers vérifient chaque mesure.',
          'Les menuisier vérifient chaque mesure.',
          'Les menuisiers vérifies chaque mesure.',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Le nom « menuisiers » prend -s et le verbe conjugué avec « ils » prend -ent.',
        memoryAnchor: 'Nom pluriel → -s | Verbe pluriel → -ent.',
      },
    ],
    finalDeliverablePrompt:
      'Décris la fabrication ou l’achat d’un lot de 10 objets : frais totaux, coût unitaire, vente de 6 unités et bénéfice dégagé.',
  },
  {
    stageId: 'stage_p3',
    stageOrder: 6,
    stageTitle: '5e & 6e Primaire — Degré Terminal & TENAFEP',
    phaseBadge: 'Primaire Atelier · 6/16',
    projectTitle: 'Coopérative Solaire & Budget Équilibré (Fractions, Remises & Taux)',
    realWorldObjective:
      'Réussir les raisonnements du Certificat (TENAFEP) : pourcentages, règle de trois, conversions CDF/USD, fractions et plan d’épargne familial.',
    workedExampleModel: {
      title: 'Modèle guidé : Achat groupé de lampes solaires avec remise',
      scenario:
        'L’école commande un lot de lampes affiché 120 000 CDF avec 20 % de rabais fournisseur, puis répartit 3/8 de sa caisse de 80 000 CDF en réserve.',
      walkthroughSteps: [
        'Étape 1 — Rabais 20 % : (120 000 × 20) ÷ 100 = 24 000 CDF économisés.',
        'Étape 2 — Net à régler : 120 000 − 24 000 = 96 000 CDF.',
        'Étape 3 — Fraction 3/8 de 80 000 CDF : (80 000 ÷ 8) × 3 = 10 000 × 3 = 30 000 CDF mis en réserve.',
        'Étape 4 — Montant disponible après réserve : 80 000 − 30 000 = 50 000 CDF.',
      ],
      finalTakeaway: 'Toujours distinguer le montant de la remise du prix net à payer après déduction.',
    },
    steps: [
      {
        id: 'tp_p3_s1',
        stepNumber: 1,
        title: 'Calculer Prix Net Après Remise en Pourcentage',
        instruction: 'Calcule d’abord la valeur en CDF de la réduction, puis retranche-la du tarif affiché.',
        hint: '20 % = un cinquième (÷ 5) ; 10 % = un dixième (÷ 10).',
        exampleSnippet: 'Tarif 60 000 CDF, rabais 10 % (= 6 000) → Prix net = 54 000 CDF.',
        checkQuestion: 'Un panneau solaire portatif affiché à 50 000 CDF bénéficie d’une réduction de 20 %. Combien paie-t-on réellement ?',
        checkOptions: ['10 000 CDF', '40 000 CDF', '60 000 CDF', '30 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '20 % de 50 000 = 10 000 CDF de remise. Prix net payé = 50 000 − 10 000 = 40 000 CDF.',
        memoryAnchor: 'Prix Net = Prix Initial − Montant de la Remise.',
      },
      {
        id: 'tp_p3_s2',
        stepNumber: 2,
        title: 'Utiliser le Passage à l’Unité (Règle de Trois)',
        instruction: 'Divise d’abord pour trouver le prix ou poids d’une seule part, puis multiplie par le nombre cherché.',
        hint: 'Si 3 bouteilles font 6 000 CDF, 1 bouteille vaut 2 000 CDF.',
        exampleSnippet: '6 cahiers → 9 000 CDF | 1 cahier → 1 500 CDF | 10 cahiers → 15 000 CDF.',
        checkQuestion: 'Si 4 mètres de câble coûtent 10 000 CDF, combien coûtent 7 mètres au même tarif ?',
        checkOptions: ['14 000 CDF', '17 000 CDF', '17 500 CDF', '20 000 CDF'],
        correctIndex: 2,
        detailedExplanation:
          '1 mètre coûte 10 000 ÷ 4 = 2 500 CDF. Pour 7 mètres : 7 × 2 500 = 17 500 CDF.',
        memoryAnchor: 'Diviser pour trouver 1 unité, puis multiplier par la cible.',
      },
      {
        id: 'tp_p3_s3',
        stepNumber: 3,
        title: 'Appliquer une Fraction à un Montant Global',
        instruction: 'Partage le total selon le dénominateur (chiffre du bas), puis prends le nombre de parts du numérateur.',
        hint: 'Prendre 3/4, c’est couper en 4 parts égales et en garder 3.',
        exampleSnippet: '3/4 de 200 000 CDF = (200 000 ÷ 4) × 3 = 150 000 CDF.',
        checkQuestion: 'Sur une recette de 150 000 CDF, une coopérative réinvestit les 2/5. Combien cela fait-il ?',
        checkOptions: ['30 000 CDF', '60 000 CDF', '90 000 CDF', '50 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '1/5 de 150 000 = 30 000 CDF, donc 2/5 = 60 000 CDF réinvestis.',
        memoryAnchor: 'Total ÷ bas × haut.',
      },
      {
        id: 'tp_p3_s4',
        stepNumber: 4,
        title: 'Planifier Épargne & Réinvestissement Avant Plaisir',
        instruction: 'Alloue ton budget mensuel entre besoins essentiels, réserve d’imprévus et objectif productif.',
        hint: 'Tout dépenser sans réserve expose au blocage dès la première panne.',
        exampleSnippet: 'Sur 300 000 CDF : 210 000 besoins + 60 000 épargne + 30 000 imprévus.',
        checkQuestion: 'À quoi sert la ligne « Réserve pour imprévus » dans un budget sérieux ?',
        checkOptions: [
          'À financer des bonbons chaque matin',
          'À absorber une réparation ou urgence sans devoir s’endetter',
          'À effacer le montant des recettes',
          'À supprimer les dépenses d’électricité',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La réserve protège le budget contre les coups durs imprévus sans briser les projets en cours.',
        memoryAnchor: 'Équilibre sain = Besoins + Épargne + Matelas d’urgence.',
      },
    ],
    finalDeliverablePrompt:
      'Établis un budget équilibré de 500 000 CDF comportant au moins 4 postes chiffrés et une remise calculée de 15 % sur un équipement.',
  },
  {
    stageId: 'stage_s1',
    stageOrder: 7,
    stageTitle: 'Secondaire — Cycle d’Orientation (1re & 2e)',
    phaseBadge: 'Cycle d’Orientation · 7/16',
    projectTitle: 'Bureau Commercial : Équilibre Offre-Demande, Facture HT/TTC & Rédaction',
    realWorldObjective:
      'Résoudre une équation linéaire de marché, dresser une facture normalisée avec remise puis TVA 16 %, et rédiger une note professionnelle claire.',
    workedExampleModel: {
      title: 'Modèle guidé : Commande de 20 cartables avec remise 10 % et TVA 16 %',
      scenario:
        'Un atelier vend 20 cartables à 25 000 CDF HT pièce, accorde 10 % de remise commerciale et applique la TVA de 16 %.',
      walkthroughSteps: [
        'Étape 1 — Montant Brut HT : 20 × 25 000 = 500 000 CDF.',
        'Étape 2 — Remise 10 % : 50 000 CDF -> Net Commercial HT = 450 000 CDF.',
        'Étape 3 — TVA 16 % calculée sur le Net Commercial : 450 000 × 0,16 = 72 000 CDF.',
        'Étape 4 — Total Net à Payer TTC : 450 000 + 72 000 = 522 000 CDF.',
      ],
      finalTakeaway: 'On déduit toujours la remise commerciale AVANT d’appliquer les 16 % de TVA.',
    },
    steps: [
      {
        id: 'tp_s1_s1',
        stepNumber: 1,
        title: 'Calculer une Facture dans l’Ordre Exact (Brut → Net → TTC)',
        instruction: 'Déduis la remise du Brut pour obtenir le Net Commercial HT, puis ajoute 16 % de TVA.',
        hint: 'Ne calcule jamais 16 % sur le Brut avant la remise.',
        exampleSnippet: 'Brut 300 000 − 10% (30 000) = Net 270 000 + TVA 16% (43 200) = 313 200 CDF TTC.',
        checkQuestion: 'Un devis brut vaut 400 000 CDF HT avec 10 % de remise (soit Net Commercial = 360 000 CDF). Quelle base sert au calcul de la TVA 16 % ?',
        checkOptions: ['400 000 CDF', '360 000 CDF', '40 000 CDF', '440 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          'La TVA s’applique toujours sur le prix net réellement facturé (360 000 CDF), soit 57 600 CDF de TVA.',
        memoryAnchor: 'Brut − Remise = Net Commercial → × 1,16 = TTC.',
      },
      {
        id: 'tp_s1_s2',
        stepNumber: 2,
        title: 'Trouver le Prix d’Équilibre Offre = Demande',
        instruction: 'Pose Demande(P) = Offre(P), regroupe les P d’un côté en changeant le signe et résous.',
        hint: 'Si −4P change de côté, il devient +4P.',
        exampleSnippet: '180 − 4P = 20 + 4P → 160 = 8P → P = 20.',
        checkQuestion: 'Si la Demande vaut D = 150 − 3P et l’Offre vaut O = 30 + 2P, que vaut le prix d’équilibre P ?',
        checkOptions: ['P = 30', 'P = 24', 'P = 18', 'P = 120'],
        correctIndex: 1,
        detailedExplanation:
          '150 − 30 = 2P + 3P → 120 = 5P → P = 120 ÷ 5 = 24.',
        memoryAnchor: 'Transposer un terme = inverser son signe.',
      },
      {
        id: 'tp_s1_s3',
        stepNumber: 3,
        title: 'Identifier le Modèle Économique d’une Entreprise',
        instruction: 'Classe Commerce (achat-revente en l’état), Industrie (transformation) et Services (prestation intellectuelle/technique).',
        hint: 'Regarde si l’entreprise fabrique physiquement un objet neuf ou revend tel quel.',
        exampleSnippet: 'Clinique (Service) vs Menuiserie (Industrie/Artisanat) vs Quincaillerie (Commerce).',
        checkQuestion: 'Comment classe-t-on une briqueterie qui achète argile et sable pour cuire et vendre des briques ?',
        checkOptions: [
          'Entreprise purement financière',
          'Entreprise industrielle de transformation',
          'Négoce sans transformation',
          'Agence de voyages',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Elle transforme des matières premières en produits finis nouveaux (briques) : c’est une activité industrielle.',
        memoryAnchor: 'Commerce = sans transformation · Industrie = transformation matières · Service = expertise.',
      },
      {
        id: 'tp_s1_s4',
        stepNumber: 4,
        title: 'Structurer un Devis ou Courrier d’Entreprise',
        instruction: 'Indique émetteur, destinataire, date, objet précis, corps chiffré synthétique et formule courtoise.',
        hint: 'Un lecteur pressé doit comprendre l’objet dès la première ligne.',
        exampleSnippet: '« Objet : Offre commerciale pour livraison de 20 tables d’école ».',
        checkQuestion: 'Quelle qualité rend immédiatement crédible un courrier commercial adressé à un fournisseur ?',
        checkOptions: [
          'Des emojis et abréviations familières',
          'Une référence claire, un objet précis, des quantités chiffrées et une politesse sobre',
          'L’absence de date et de nom d’expéditeur',
          'Un bloc de trois pages sans aucun alinéa',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La clarté, l’exactitude des chiffres et la structure en paragraphes facilitent une réponse rapide.',
        memoryAnchor: 'Courrier pro = Date + Objet + Chiffres clairs + Politesse.',
      },
    ],
    finalDeliverablePrompt:
      'Établis un mini-devis commercial complet (Brut, remise 10 %, Net HT, TVA 16 %, TTC) accompagné d’un bref paragraphe de proposition.',
  },
  {
    stageId: 'stage_s2',
    stageOrder: 8,
    stageTitle: '3e & 4e Humanités — Choix d’Option & Tronc Pluridisciplinaire',
    phaseBadge: 'Humanités Atelier · 8/16',
    projectTitle: 'Comptabilité Atelier Textile : Journal SYSCOHADA & Point Mort',
    realWorldObjective:
      'Passer des écritures en partie double équilibrées, lire les classes du bilan SYSCOHADA et déterminer le seuil de rentabilité d’un atelier.',
    workedExampleModel: {
      title: 'Modèle guidé : Écriture d’achat à crédit & calcul du point mort',
      scenario:
        'Un atelier achète 1 000 000 CDF HT de tissu (+16 % TVA) à crédit (401). Ses charges fixes mensuelles sont de 2 400 000 CDF avec 40 % de marge sur coût variable.',
      walkthroughSteps: [
        'Étape 1 — Journal d’achat : Débit 601/602 = 1 000 000 + Débit 445 TVA récupérable = 160 000 | Crédit 401 Fournisseur = 1 160 000 CDF.',
        'Étape 2 — Contrôle Partie Double : Total Débit (1 160 000) = Total Crédit (1 160 000).',
        'Étape 3 — Seuil de Rentabilité : 2 400 000 ÷ 0,40 = 6 000 000 CDF de ventes minimales.',
        'Étape 4 — Conclusion : sous 6 M CDF mensuels, les charges fixes ne sont pas couvertes.',
      ],
      finalTakeaway: 'Chaque écriture vérifie Débit = Crédit et le point mort fixe l’objectif vital de chiffre d’affaires.',
    },
    steps: [
      {
        id: 'tp_s2_s1',
        stepNumber: 1,
        title: 'Comptabiliser Ventes et Achats en Partie Double',
        instruction: 'Distingue compte client (411, débité lors d’une créance) et compte fournisseur (401, crédité lors d’une dette).',
        hint: 'En vente : 411/521 au Débit ; 701/706 + 443 au Crédit.',
        exampleSnippet: 'Vente comptant banque : Débit 521 (TTC) / Crédit 701 (HT) + 443 (TVA).',
        checkQuestion: 'Lors d’un achat de marchandises à crédit de 2 000 000 CDF HT (+ TVA 16 %), quel compte est crédité de 2 320 000 CDF ?',
        checkOptions: ['411 Clients', '601 Achats', '401 Fournisseurs', '445 TVA récupérable'],
        correctIndex: 2,
        detailedExplanation:
          'L’entreprise doit 2 320 000 CDF TTC au fournisseur : la dette envers lui s’inscrit au Crédit du compte 401.',
        memoryAnchor: 'Créance client = 411 Débit · Dette fournisseur = 401 Crédit.',
      },
      {
        id: 'tp_s2_s2',
        stepNumber: 2,
        title: 'Calculer le Seuil de Rentabilité en Valeur',
        instruction: 'Divise les Charges Fixes annuelles ou mensuelles par le Taux de Marge sur Coût Variable.',
        hint: 'Taux MCV = (CA − Coûts Variables) ÷ CA.',
        exampleSnippet: 'CF = 4 500 000 CDF, Taux MCV = 30 % → Point mort = 4 500 000 ÷ 0,30 = 15 000 000 CDF.',
        checkQuestion: 'Avec 8 000 000 CDF de charges fixes et un taux de marge sur coût variable de 40 % (0,40), quel est le seuil de rentabilité ?',
        checkOptions: ['3 200 000 CDF', '20 000 000 CDF', '12 000 000 CDF', '32 000 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          'Seuil = 8 000 000 ÷ 0,40 = 20 000 000 CDF.',
        memoryAnchor: 'Seuil = Charges Fixes ÷ Taux MCV.',
      },
      {
        id: 'tp_s2_s3',
        stepNumber: 3,
        title: 'Classer les Postes du Bilan SYSCOHADA',
        instruction: 'Identifie Classe 1 (Ressources stables), Classe 2 (Immobilisations), Classe 3 (Stocks), Classe 4 (Tiers) et Classe 5 (Trésorerie).',
        hint: 'Un véhicule de livraison durable (plus d’1 an) va en Classe 2, jamais en charges Classe 6 !',
        exampleSnippet: 'Terrain = Classe 2 | Stock tissus = Classe 3 | Caisse & Banque = Classe 5.',
        checkQuestion: 'Dans quelle classe du bilan SYSCOHADA enregistre-t-on les marchandises en entrepôt destinées à la revente ?',
        checkOptions: ['Classe 1', 'Classe 3 — Stocks', 'Classe 7', 'Classe 2'],
        correctIndex: 1,
        detailedExplanation:
          'Tous les biens destinés à être revendus ou consommés dans le cycle d’exploitation relèvent de la Classe 3.',
        memoryAnchor: 'Classe 1 Financement long · Classe 2 Actif durable · Classe 3 Stocks · Classe 5 Cash.',
      },
      {
        id: 'tp_s2_s4',
        stepNumber: 4,
        title: 'Comparer Risque de Levier Opérationnel',
        instruction: 'Évalue l’impact d’une baisse de ventes sur une industrie à lourds coûts fixes face à un prestataire léger.',
        hint: 'Plus les coûts fixes sont hauts, plus le point mort demande un fort volume stable.',
        exampleSnippet: 'Atelier mécanisé : amortissements + loyer continuent même à 40 % de capacité.',
        checkQuestion: 'Pourquoi une baisse de 30 % des commandes frappe-t-elle plus violemment le résultat d’une cimenterie que d’une agence de courtage ?',
        checkOptions: [
          'La cimenterie supporte de massives charges fixes (fours, maintenance, énergie) rigides à court terme',
          'La cimenterie paie 50 % de TVA',
          'L’agence de courtage ne paie aucun impôt',
          'La cimenterie ne tient pas de bilan',
        ],
        correctIndex: 0,
        detailedExplanation:
          'Le levier opérationnel amplifie les pertes sous le seuil de rentabilité dès que la part des coûts fixes est élevée.',
        memoryAnchor: 'Forts coûts fixes = Fort risque si les volumes baissent.',
      },
    ],
    finalDeliverablePrompt:
      'Passe une écriture d’achat à crédit (HT + TVA 16 %) et compare l’impact des coûts fixes entre un négoce et une industrie.',
  },
  {
    stageId: 'stage_s3',
    stageOrder: 9,
    stageTitle: '5e & 6e Humanités — Préparation Diplôme d’État',
    phaseBadge: 'Diplôme d’État · 9/16',
    projectTitle: 'Entrepôt Portuaire : FRNG, BFR, Intérêts Composés & Amortissement',
    realWorldObjective:
      'Maîtriser les piliers de fin d’humanités : équilibre fonctionnel (FRNG − BFR = Trésorerie Nette), capitalisation composée, amortissement linéaire et fiscalité DGI.',
    workedExampleModel: {
      title: 'Modèle guidé : Bilan fonctionnel d’un entrepôt logistique',
      scenario:
        'Capitaux Permanents = 75 M CDF, Actif Immobilisé Net = 50 M CDF, Stocks + Créances = 38 M CDF, Dettes d’exploitation = 20 M CDF.',
      walkthroughSteps: [
        'Étape 1 — FRNG = 75 M − 50 M = +25 M CDF.',
        'Étape 2 — BFR = 38 M − 20 M = +18 M CDF.',
        'Étape 3 — Trésorerie Nette = FRNG − BFR = 25 M − 18 M = +7 M CDF.',
        'Étape 4 — Alerte : si les créances clients grimpent de 10 M, le BFR passe à 28 M et la Trésorerie chute à −3 M CDF !',
      ],
      finalTakeaway: 'Toujours vérifier TN = FRNG − BFR pour repérer si le cycle d’exploitation assèche la trésorerie.',
    },
    steps: [
      {
        id: 'tp_s3_s1',
        stepNumber: 1,
        title: 'Calculer FRNG, BFR et Trésorerie Nette Exacte',
        instruction: 'Détermine d’abord le FRNG (long terme) puis le BFR (exploitation), enfin calcule TN = FRNG − BFR.',
        hint: 'Attention au signe moins devant le BFR !',
        exampleSnippet: 'FRNG = 30 M, BFR = 34 M → TN = 30 − 34 = −4 M CDF.',
        checkQuestion: 'Un négoce affiche un FRNG de 24 000 000 CDF et un BFR de 29 000 000 CDF. Quelle est sa Trésorerie Nette ?',
        checkOptions: ['+5 000 000 CDF', '+53 000 000 CDF', '-5 000 000 CDF (Déficit)', '0 CDF'],
        correctIndex: 2,
        detailedExplanation:
          'TN = FRNG − BFR = 24 000 000 − 29 000 000 = −5 000 000 CDF : le fonds de roulement ne suffit pas à financer le BFR.',
        memoryAnchor: 'TN = FRNG − BFR (jamais + BFR).',
      },
      {
        id: 'tp_s3_s2',
        stepNumber: 2,
        title: 'Calculer l’Amortissement Linéaire Annuel',
        instruction: 'Divise la Base Amortissable par la durée d’utilité en années (ou applique le prorata temporis en jours/mois).',
        hint: 'Un bien de 20 M sur 5 ans s’amortit à 20 % par an (4 M/an).',
        exampleSnippet: 'Machine 15 000 000 CDF sur 3 ans → Dotation annuelle = 5 000 000 CDF (681 Débit / 28 Crédit).',
        checkQuestion: 'Un véhicule utilitaire de 25 000 000 CDF HT est amorti en linéaire sur 5 ans à partir du 1er janvier. Quelle est la dotation annuelle ?',
        checkOptions: ['2 500 000 CDF', '5 000 000 CDF', '10 000 000 CDF', '1 250 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '25 000 000 ÷ 5 = 5 000 000 CDF/an (taux 20 %).',
        memoryAnchor: 'Taux linéaire = 100 % ÷ Durée en années.',
      },
      {
        id: 'tp_s3_s3',
        stepNumber: 3,
        title: 'Appliquer les Intérêts Composés vs Simples',
        instruction: 'Élève (1 + i) à la puissance n pour obtenir la valeur acquise à intérêts composés.',
        hint: 'Les intérêts de l’année 1 génèrent à leur tour des intérêts l’année 2.',
        exampleSnippet: '10 000 000 × (1,10)² = 10 000 000 × 1,21 = 12 100 000 CDF.',
        checkQuestion: 'Un dépôt de 10 000 000 CDF placé à 10 % l’an à intérêts composés pendant 2 ans devient :',
        checkOptions: ['12 000 000 CDF', '12 100 000 CDF', '11 000 000 CDF', '10 200 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '10 000 000 × (1,10)² = 12 100 000 CDF (100 000 CDF de plus qu’en intérêts simples).',
        memoryAnchor: 'Cn = C0 × (1 + i)^n.',
      },
      {
        id: 'tp_s3_s4',
        stepNumber: 4,
        title: 'Arbitrer l’Impôt Minimum vs IBP 30 %',
        instruction: 'Compare 30 % du bénéfice fiscal et 1 % du chiffre d’affaires selon la règle DGI RDC.',
        hint: 'Retiens toujours le montant le plus élevé des deux.',
        exampleSnippet: 'CA 100 M, Bénéfice 2 M → 30 % = 0,6 M < 1 % CA = 1 M → Impôt dû = 1 M CDF.',
        checkQuestion: 'Une société réalise 80 000 000 CDF de CA et un résultat fiscal de 1 000 000 CDF. Avec IBP 30 % et minimum 1 % du CA, quel impôt paie-t-elle ?',
        checkOptions: ['300 000 CDF', '800 000 CDF', '24 000 000 CDF', '0 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '30 % × 1 M = 300 000 CDF, inférieur au plancher de 1 % × 80 M = 800 000 CDF. Le minimum s’applique.',
        memoryAnchor: 'IBP dû = MAX(30 % Bénéfice ; 1 % CA).',
      },
    ],
    finalDeliverablePrompt:
      'Calcule FRNG, BFR et Trésorerie Nette sur un cas chiffré personnel et propose deux actions pour améliorer le BFR.',
  },
  {
    stageId: 'stage_u0',
    stageOrder: 10,
    stageTitle: 'Prépa — Tronc Souverain Unifié AEHS',
    phaseBadge: 'Prépa Concours · 10/16',
    projectTitle: 'Dossier Concours : Optimisation P(q), Élasticité, Kelsen & Bilan Express',
    realWorldObjective:
      'Décloisonner maths d’optimisation, microéconomie, droit et bureautique analytique pour réussir les épreuves sélectives d’entrée universitaire.',
    workedExampleModel: {
      title: 'Modèle guidé : Croiser dérivée, élasticité-prix et droit des sociétés',
      scenario:
        'Un groupe analyse son profit P(q) = −2q² + 32q − 40, une élasticité-prix de −1,8 et le passage en SARL OHADA.',
      walkthroughSteps: [
        'Étape 1 — Dérivée : P’(q) = −4q + 32 = 0 → q* = 8 unités (P’’ = −4 < 0 → maximum).',
        'Étape 2 — Profit maximal : −2(64) + 32(8) − 40 = −128 + 256 − 40 = 88.',
        'Étape 3 — Élasticité −1,8 (|E| > 1) : demande élastique — augmenter le prix de 10 % fait chuter les quantités de 18 %, donc baisse la recette.',
        'Étape 4 — Choix juridique SARL : protège les biens personnels des associés à hauteur de leurs apports.',
      ],
      finalTakeaway: 'Un esprit Prépa vérifie à la fois l’optimum mathématique, le signe économique et la sécurité juridique.',
    },
    steps: [
      {
        id: 'tp_u0_s1',
        stepNumber: 1,
        title: 'Optimiser une Fonction de Profit par la Dérivée',
        instruction: 'Dérive P(q), résous P’(q) = 0 puis vérifie P’’(q) < 0 avant de calculer P(q*).',
        hint: 'La dérivée de −a·q² vaut −2a·q (ne pas oublier le facteur 2 !).',
        exampleSnippet: 'P(q) = −3q² + 36q − 20 → P’(q) = −6q + 36 = 0 → q* = 6 → P(6) = 88.',
        checkQuestion: 'Pour P(q) = −2q² + 24q − 10, quelle quantité q* maximise le profit ?',
        checkOptions: ['q* = 12', 'q* = 6', 'q* = 4', 'q* = 8'],
        correctIndex: 1,
        detailedExplanation:
          'P’(q) = −4q + 24 = 0 → q* = 24 ÷ 4 = 6. De plus P’’(q) = −4 < 0 confirme le maximum.',
        memoryAnchor: 'Dérivée de (−a·q²) = −2a·q.',
      },
      {
        id: 'tp_u0_s2',
        stepNumber: 2,
        title: 'Interpréter l’Élasticité-Prix pour Fixer le Prix',
        instruction: 'Distingue bien inélastique (|e| < 1) et bien élastique (|e| > 1) face à une hausse tarifaire.',
        hint: 'Si les clients fuient plus vite que le prix ne monte (|e| > 1), le chiffre d’affaires total baisse.',
        exampleSnippet: '|e| = 0,4 (inélastique) : +10 % prix → −4 % quantité → Recette monte.',
        checkQuestion: 'Si l’élasticité-prix d’un service vaut e = −2,2, quel effet produit une hausse de prix de 10 % sur le chiffre d’affaires ?',
        checkOptions: [
          'Le chiffre d’affaires augmente fortement',
          'Le volume chute de 22 % : le chiffre d’affaires total baisse nettement',
          'Le volume ne bouge pas',
          'Les charges fixes disparaissent',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Demande très élastique (|e| = 2,2 > 1) : la baisse des volumes l’emporte sur la hausse unitaire du prix.',
        memoryAnchor: '|e| > 1 : baisser le prix dope la recette · |e| < 1 : monter le prix dope la recette.',
      },
      {
        id: 'tp_u0_s3',
        stepNumber: 3,
        title: 'Respecter la Pyramide des Normes (Kelsen) & Raisonnement 3C',
        instruction: 'Place la Constitution au sommet, puis traités OHADA/lois, décrets et arrêtés — puis synthétise en style Clair, Concis, Complet.',
        hint: 'Une circulaire ministérielle ne peut jamais contredire un Acte Uniforme OHADA ou la loi.',
        exampleSnippet: 'Note Prépa 3C : Thèse en 1 phrase → 2 preuves chiffrées → Recommandation nette.',
        checkQuestion: 'Selon la hiérarchie des normes (Kelsen), que vaut une clause de règlement intérieur ou une note interne qui viole une loi impérative ?',
        checkOptions: [
          'Elle prime sur la Constitution',
          'Elle est juridiquement inopposable / nulle face à la norme supérieure',
          'Elle remplace l’Acte Uniforme OHADA',
          'Elle double les droits de douane',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Toute norme inférieure doit se conformer strictement à la norme supérieure.',
        memoryAnchor: 'Constitution > Traités/OHADA > Lois > Décrets/Arrêtés > Règlements.',
      },
      {
        id: 'tp_u0_s4',
        stepNumber: 4,
        title: 'Maîtriser les Formules Conditionnelles Excel (SOMME.SI.ENS)',
        instruction: 'Écris un contrôle automatisé multi-critères plutôt qu’une addition manuelle sujette aux oublis.',
        hint: 'Respecte l’ordre : plage_somme en premier dans SOMME.SI.ENS.',
        exampleSnippet: '=SOMME.SI.ENS(C2:C50; A2:A50; "Kinshasa"; B2:B50; ">100000")',
        checkQuestion: 'Quelle fonction Excel additionne automatiquement les factures d’une seule province dépassant 500 000 CDF ?',
        checkOptions: ['NBVAL', 'SOMME.SI.ENS', 'MOYENNE', 'AUJOURDHUI'],
        correctIndex: 1,
        detailedExplanation:
          'SOMME.SI.ENS applique simultanément plusieurs conditions (province ET seuil) sans erreur de tri manuel.',
        memoryAnchor: 'Multi-critères en somme -> SOMME.SI.ENS.',
      },
    ],
    finalDeliverablePrompt:
      'Résous et commente un mini-cas Prépa : optimum P(q), décision tarifaire selon élasticité et contrôle d’équilibre d’un extrait de bilan.',
  },
  {
    stageId: 'stage_u1',
    stageOrder: 11,
    stageTitle: '1re Licence (L1 / Bac 1) — Fondations Universitaires & OHADA',
    phaseBadge: 'Université L1 · 11/16',
    projectTitle: 'Cabinet Junior Kinshasa : SIG OHADA, Loi de Pareto, Base 360 & RCCM',
    realWorldObjective:
      'Produire des Soldes Intermédiaires de Gestion SYSCOHADA, distinguer moyenne vs médiane, calculer l’escompte en base 360 et sécuriser l’immatriculation d’une SARL.',
    workedExampleModel: {
      title: 'Modèle guidé : Synthèse financière et juridique de lancement L1',
      scenario:
        'Une PME récente affiche 40 M CDF de Valeur Ajoutée et 14 M CDF de charges de personnel ; elle escompte une traite de 6 M CDF à 12 % sur 60 jours (base 360).',
      walkthroughSteps: [
        'Étape 1 — EBE (Excédent Brut d’Exploitation) = VA − Charges Personnel = 40 M − 14 M = 26 M CDF.',
        'Étape 2 — Escompte commercial = 6 000 000 × 0,12 × (60 / 360) = 120 000 CDF.',
        'Étape 3 — Net escompté avant commission = 6 000 000 − 120 000 = 5 880 000 CDF.',
        'Étape 4 — Contrôle juridique OHADA : personnalité morale acquise dès immatriculation au RCCM.',
      ],
      finalTakeaway: 'Le L1 articule lecture des SIG, mathématiques financières précises et régularité OHADA dès le démarrage.',
    },
    steps: [
      {
        id: 'tp_u1_s1',
        stepNumber: 1,
        title: 'Calculer VA et EBE dans les Soldes Intermédiaires (SIG)',
        instruction: 'Relie Marge Commerciale + Production − Consommations externes = Valeur Ajoutée, puis déduis le personnel pour l’EBE.',
        hint: 'L’EBE mesure la richesse pure générée par l’exploitation avant amortissements, intérêts et impôts.',
        exampleSnippet: 'VA = 35 M CDF, Salaires & CNSS = 12 M CDF → EBE = 23 M CDF.',
        checkQuestion: 'Avec une Valeur Ajoutée de 50 000 000 CDF et des charges de personnel de 18 000 000 CDF (sans autres taxes d’exploitation), quel est l’EBE ?',
        checkOptions: ['68 000 000 CDF', '32 000 000 CDF', '18 000 000 CDF', '25 000 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          'EBE = Valeur Ajoutée − Charges de personnel = 50 000 000 − 18 000 000 = 32 000 000 CDF.',
        memoryAnchor: 'EBE = VA − Frais de personnel.',
      },
      {
        id: 'tp_u1_s2',
        stepNumber: 2,
        title: 'Calculer Escompte & Intérêts Simples en Base 360 Explicite',
        instruction: 'Applique I = C × t × n / 360 en vérifiant si l’énoncé précise la convention commerciale de 360 jours.',
        hint: '60 jours sur 360 = exactement 1/6 d’année.',
        exampleSnippet: '9 000 000 × 10 % × (90 / 360) = 225 000 CDF.',
        checkQuestion: 'Un effet de 12 000 000 CDF est escompté au taux de 12 % l’an pour 30 jours (base commerciale 360 j). Quel est le montant de l’escompte ?',
        checkOptions: ['1 440 000 CDF', '120 000 CDF', '360 000 CDF', '240 000 CDF'],
        correctIndex: 1,
        detailedExplanation:
          '12 000 000 × 0,12 × (30 / 360) = 1 440 000 / 12 = 120 000 CDF.',
        memoryAnchor: '30 j / 360 j = 1/12 d’année.',
      },
      {
        id: 'tp_u1_s3',
        stepNumber: 3,
        title: 'Choisir Médiane vs Moyenne sur Données Asymétriques',
        instruction: 'Inspecte la série salariale ou de ventes pour repérer si une valeur extrême tire artificiellement la moyenne vers le haut.',
        hint: 'Un seul salaire de 50 M parmi dix salaires de 1 M fait bondir la moyenne mais laisse la médiane à 1 M.',
        exampleSnippet: 'Série [1, 1, 1, 1, 46] → Moyenne = 10 ; Médiane = 1.',
        checkQuestion: 'Pour décrire le revenu typique d’un quartier où 9 ménages gagnent ~300 USD et 1 foyer gagne 50 000 USD, quel indicateur est le plus fidèle ?',
        checkOptions: ['La somme totale', 'La moyenne arithmétique', 'La médiane (qui résiste aux valeurs extrêmes)', 'L’étendue max − min'],
        correctIndex: 2,
        detailedExplanation:
          'La médiane (50e centile) reste insensible aux valeurs extrêmes (outliers).',
        memoryAnchor: 'Valeurs extrêmes -> Toujours regarder la Médiane.',
      },
      {
        id: 'tp_u1_s4',
        stepNumber: 4,
        title: 'Vérifier la Personnalité Morale OHADA & le Seuil d’Immatriculation',
        instruction: 'Contrôle statuts notariés/acte sous seing privé, dépôt au greffe/guichet unique et numéro RCCM avant signature.',
        hint: 'Avant l’inscription au RCCM, les fondateurs restent personnellement responsables des engagements pris.',
        exampleSnippet: 'Toujours vérifier l’extrait RCCM d’un nouveau partenaire B2B.',
        checkQuestion: 'Selon l’Acte Uniforme OHADA (AUSCGIE), à quel moment précis une société commerciale acquiert-elle la personnalité juridique distincte ?',
        checkOptions: [
          'Dès la première idée orale entre amis',
          'À compter de son immatriculation officielle au RCCM',
          'Seulement après son 5e bilan annuel',
          'Uniquement après ouverture d’un compte à l’étranger',
        ],
        correctIndex: 1,
        detailedExplanation:
          'L’immatriculation au RCCM confère la personnalité morale et sépare le patrimoine social de celui des associés.',
        memoryAnchor: 'Immatriculation RCCM = Acte de naissance juridique OHADA.',
      },
    ],
    finalDeliverablePrompt:
      'Calcule VA et EBE d’un compte de résultat simplifié, résous un escompte base 360 et explique pourquoi contrôler le RCCM avant contrat.',
  },
  {
    stageId: 'stage_u2',
    stageOrder: 12,
    stageTitle: '2e Licence (L2 / Bac 2) — Finance, Fiscalité & Décision Industrielle',
    phaseBadge: 'Université L2 · 12/16',
    projectTitle: 'Contrôleur de Gestion & Trésorier : VAN, Payback, Paie & Coûts Complets',
    realWorldObjective:
      'Évaluer la rentabilité d’un investissement (VAN vs Payback), réconcilier coûts complets vs variables, calculer la paie nette IPR/CNSS et prévenir les risques LCB-FT.',
    workedExampleModel: {
      title: 'Modèle guidé : Arbitrage d’une ligne d’embouteillage à 10 %',
      scenario:
        'Investissement I0 = 15 M CDF ; Flux An 1 = 8,8 M CDF, An 2 = 9,68 M CDF ; coût du capital k = 10 %.',
      walkthroughSteps: [
        'Étape 1 — Actualiser An 1 : 8 800 000 ÷ 1,10 = 8 000 000 CDF.',
        'Étape 2 — Actualiser An 2 : 9 680 000 ÷ (1,10)² (1,21) = 8 000 000 CDF.',
        'Étape 3 — Calculer VAN : (8 000 000 + 8 000 000) − 15 000 000 = +1 000 000 CDF (> 0 → Projet créateur de valeur).',
        'Étape 4 — Contrôle LCB-FT : exiger KYC et justificatif bancaire traçable des bailleurs.',
      ],
      finalTakeaway: 'On actualise chaque flux futur avant de le comparer au capital décaissé aujourd’hui.',
    },
    steps: [
      {
        id: 'tp_u2_s1',
        stepNumber: 1,
        title: 'Calculer une VAN et Éviter le Piège du Simple Payback',
        instruction: 'Actualise chaque flux CFt par (1 + k)^t puis retranche I0.',
        hint: 'Un projet à Payback rapide mais sans valeur après l’an 2 peut créer moins de valeur qu’un projet plus durable.',
        exampleSnippet: 'CF1 = 11 M, CF2 = 12,1 M, k = 10 %, I0 = 18 M → VA = 10 + 10 = 20 M → VAN = +2 M CDF.',
        checkQuestion: 'Projet : I0 = 18 M CDF, CF1 = 11 M CDF, CF2 = 12,1 M CDF, taux k = 10 %. Quelle est la VAN ?',
        checkOptions: ['+5 100 000 CDF', '+20 000 000 CDF', '0 CDF', '+2 000 000 CDF'],
        correctIndex: 3,
        detailedExplanation:
          'VA(An 1) = 11 M ÷ 1,10 = 10 M ; VA(An 2) = 12,1 M ÷ 1,21 = 10 M ; VAN = (10 M + 10 M) − 18 M = +2 000 000 CDF.',
        memoryAnchor: 'VAN = Σ CFt / (1+k)^t − I0.',
      },
      {
        id: 'tp_u2_s2',
        stepNumber: 2,
        title: 'Séparer Coût Variable Unitaire et Imputation Rationnelle',
        instruction: 'Calcule la Marge sur Coût Variable pour accepter ou non une commande spéciale sous capacité oisive.',
        hint: 'Si les machines tournent en sous-capacité et que les charges fixes sont déjà payées, toute commande au-dessus du coût variable ajoute de la marge.',
        exampleSnippet: 'Prix spécial 12 000 > Coût variable 9 000 (Coût complet 13 000) → Contribue +3 000 CDF/unité !',
        checkQuestion: 'Une usine dispose de capacité libre. Son coût complet est de 15 000 CDF dont 6 000 CDF de charges fixes et 9 000 CDF de coût variable. Un client export offre 11 500 CDF sans cannibaliser le marché local. Faut-il accepter ?',
        checkOptions: [
          'Non, car 11 500 < coût complet 15 000',
          'Oui, car 11 500 > 9 000 apporte +2 500 CDF de marge par unité pour couvrir les charges fixes',
          'Oui seulement si on double les charges fixes',
          'Non, car le coût variable est fixe',
        ],
        correctIndex: 1,
        detailedExplanation:
          'À capacité oisive, le coût pertinent marginal est le coût variable (9 000) : la vente à 11 500 dégage +2 500 CDF de contribution.',
        memoryAnchor: 'Commande ponctuelle sous capacité libre -> comparer au Coût Variable.',
      },
      {
        id: 'tp_u2_s3',
        stepNumber: 3,
        title: 'Vérifier les Retenues sur Paie (CNSS & IPR) en Conformité',
        instruction: 'Distingue cotisations salariales/patronales CNSS et barème progressif IPR avec plafond fiscal légal.',
        hint: 'Les cotisations patronales s’ajoutent au coût total employeur au-delà du salaire brut.',
        exampleSnippet: 'Salaire Brut → − CNSS quote-part salarié → Assiette IPR → Net à payer.',
        checkQuestion: 'Pourquoi le coût total d’un salarié pour l’entreprise dépasse-t-il son salaire brut affiché sur le contrat ?',
        checkOptions: [
          'Parce que l’entreprise verse aussi sa quote-part de cotisations patronales sociales (CNSS, INPP, ONEM)',
          'Parce que l’IPR s’ajoute au brut versé par l’employeur',
          'Parce que la TVA s’applique sur les salaires mensuels',
          'Parce que les congés doublent le brut chaque mois',
        ],
        correctIndex: 0,
        detailedExplanation:
          'L’employeur paie le Brut PLUS les charges patronales obligatoires (CNSS, INPP, ONEM selon loi en vigueur).',
        memoryAnchor: 'Coût employeur = Salaire Brut + Charges patronales légales.',
      },
      {
        id: 'tp_u2_s4',
        stepNumber: 4,
        title: 'Détecter les Signaux d’Alerte LCB-FT et Fractionnement Cash',
        instruction: 'Applique les vérifications KYC (identité, bénéficiaire effectif) et repère le fractionnement suspect d’espèces ("smurfing").',
        hint: 'Plusieurs dépôts juste sous le seuil légal en quelques heures pour un motif commercial flou déclenchent une alerte.',
        exampleSnippet: 'Client refusant d’identifier le bénéficiaire réel + virement triangulaire opaque = alerte conformité.',
        checkQuestion: 'Quel réflexe professionnel adopte un analyste financier face à un apport d’espèces fractionné refusant tout justificatif d’origine ?',
        checkOptions: [
          'Encaisser vite sans reçu pour gonfler le chiffre d’affaires',
          'Geler l’opération, documenter l’alerte auprès du responsable Conformité LCB-FT et exiger pièces KYC complètes',
          'Diviser encore la somme sur quatre comptes personnels',
          'Effacer le nom du client du registre',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La traçabilité KYC et le signalement interne protègent l’entreprise et ses dirigeants sur le plan pénal et bancaire.',
        memoryAnchor: 'Pas de KYC clair = Pas de transaction.',
      },
    ],
    finalDeliverablePrompt:
      'Calcule la VAN d’un équipement à 2 ans (taux 10 %), justifie une décision de prix marginal sous capacité libre et énonce 2 vérifications KYC.',
  },
  {
    stageId: 'stage_u3',
    stageOrder: 13,
    stageTitle: '3e Licence (L3 / Bac 3) — Audit, Consolidation & Mémoire',
    phaseBadge: 'Université L3 · 13/16',
    projectTitle: 'Mission Commissaire aux Comptes : Piste d’Audit, Cut-Off & Consolidé',
    realWorldObjective:
      'Exécuter une revue d’audit indépendante (circularisation, cut-off, fraude), éliminer les opérations intra-groupe en consolidation et défendre un mémoire L3.',
    workedExampleModel: {
      title: 'Modèle guidé : Anomalie de cut-off et élimination intra-groupe',
      scenario:
        'Filiale F vend pour 5 M CDF (marge 1,5 M) à sa Mère M le 29 décembre ; le stock reste invendu dans M au 31/12 et F livre un tiers le 2 janvier comptabilisé en N.',
      walkthroughSteps: [
        'Étape 1 — Cut-off : la livraison du 2 janvier N+1 doit être annulée des ventes N (Produit Constaté d’Avance ou extourne) car la livraison a lieu en N+1.',
        'Étape 2 — Consolidation : éliminer la vente interne 5 M (701/601) ET la marge interne de 1,5 M stockée chez M !',
        'Étape 3 — Séparation des tâches : vérifier que celui qui valide la facture n’est pas celui qui signe le chèque.',
        'Étape 4 — Mémoire L3 : prouver la recommandation à l’aide de 3 indicateurs chiffrés avant/après.',
      ],
      finalTakeaway: 'On ne gagne pas de profit consolidé en se vendant un stock à soi-même, et seul l’exercice de livraison comptabilise le revenu.',
    },
    steps: [
      {
        id: 'tp_u3_s1',
        stepNumber: 1,
        title: 'Séparer les Fonctions Incompatibles en Contrôle Interne',
        instruction: 'Vérifie que Autorisation d’achat, Réception physique/Stock et Règlement comptable sont tenus par des personnes distinctes.',
        hint: 'Cumuler commande + réception + paiement ouvre la voie aux factures fictives.',
        exampleSnippet: 'Magasinier signe bon d’entrée ; Comptable vérifie 3 pièces ; DAF paie.',
        checkQuestion: 'Pourquoi le contrôle interne interdit-il au même employé de créer un fournisseur dans le logiciel, certifier la livraison et valider le virement bancaire ?',
        checkOptions: [
          'Pour ralentir volontairement l’informatique',
          'Pour prévenir le détournement par création de fournisseurs fictifs sans contrôle croisé indépendant',
          'Parce que la loi OHADA interdit deux signatures sur les factures',
          'Pour réduire le nombre d’emplois dans la société',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La séparation stricte des tâches incompatibles (Autorisation / Garde / Enregistrement) empêche une fraude solitaire.',
        memoryAnchor: 'Contrôle interne = Autoriser ≠ Garder le stock ≠ Enregistrer/Payer.',
      },
      {
        id: 'tp_u3_s2',
        stepNumber: 2,
        title: 'Tester le Cut-Off et Circulariser les Tiers',
        instruction: 'Compare la date réelle du bordereau de livraison (BL) avec la date de comptabilisation autour du 31 décembre.',
        hint: 'Les derniers BL de N et premiers BL de N+1 révèlent les ventes artificiellement avancées.',
        exampleSnippet: 'Facture datée 30/12 mais BL signé le 04/01 → à rattacher à N+1 !',
        checkQuestion: 'Lors d’un audit de clôture au 31 décembre N, que révèle une facture de vente enregistrée le 30/12/N dont le bon de livraison est signé le 05/01/N+1 ?',
        checkOptions: [
          'Une excellente gestion des stocks',
          'Une violation du principe de séparation des exercices (Cut-Off) surestimant les ventes de N',
          'Une hausse légitime du FRNG',
          'Une erreur de calcul de TVA uniquement',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Le transfert de contrôle (livraison) intervient en N+1 : le produit doit être rattaché à l’exercice N+1.',
        memoryAnchor: 'Vente comptabilisée = Date de livraison réelle (Cut-Off).',
      },
      {
        id: 'tp_u3_s3',
        stepNumber: 3,
        title: 'Éliminer Marges Internes en Comptes Consolidés',
        instruction: 'Neutralise dettes/créances réciproques ET profits internes encore présents dans les stocks du groupe à la clôture.',
        hint: 'Tant que le produit n’est pas vendu à un tiers hors groupe, le profit interne est latent et doit être éliminé.',
        exampleSnippet: 'Stock acheté en interne 10 M (coût groupe réel 7 M) → éliminer 3 M de profit interne sur stock.',
        checkQuestion: 'Une filiale vend à sa maison mère une marchandise au prix de 20 M CDF (marge interne de 4 M CDF). Au 31 décembre, 100 % du lot reste en stock chez la mère. Que doit faire la consolidation ?',
        checkOptions: [
          'Doubler les 4 M dans le résultat consolidé',
          'Éliminer intégralement la vente interne (20 M) ET annuler la marge interne de 4 M sur la valeur du stock',
          'Laisser la marge de 4 M intacte dans le bilan consolidé',
          'Amortir le stock sur 10 ans',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Le groupe considéré comme une entité économique unique n’a encore rien vendu à l’extérieur.',
        memoryAnchor: 'En consolidé : zéro résultat sur soi-même tant que le stock reste interne.',
      },
      {
        id: 'tp_u3_s4',
        stepNumber: 4,
        title: 'Structurer Problématique, Preuve et Soutenance L3',
        instruction: 'Formule une problématique précise (Objet + Terrain + Période), choisis un indicateur mesurable et prépare un oral sobre.',
        hint: 'Remplace « Comment améliorer l’entreprise ? » par « Quel est l’effet du recouvrement à 15 j sur la TN de la PME X (2023-2025) ? ».',
        exampleSnippet: 'Plan soutenance 10 min : Problème (2m) → Méthode/Données (3m) → Preuves chiffrées (3m) → Limites & Plan (2m).',
        checkQuestion: 'Quelle caractéristique distingue une vraie problématique scientifique/professionnelle L3 d’un simple exposé général ?',
        checkOptions: [
          'Un titre très long sans aucun verbe',
          'Une question ciblée, mesurable empiriquement sur un terrain défini et conduisant à des recommandations testables',
          'L’absence totale de chiffres ou d’entretiens',
          'Une compilation de lois copiées sans analyse',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Un mémoire L3 résout une question précise par l’enquête empirique et le chiffrage vérifiable.',
        memoryAnchor: 'Problématique = Question précise + Terrain + Horizon + Critère mesurable.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige une mini-note d’audit L3 couvrant une anomalie de cut-off, une règle de séparation des tâches et la formulation de ta problématique de mémoire.',
  },
  {
    stageId: 'stage_m_prof',
    stageOrder: 14,
    stageTitle: 'Master Professionnel (M1–M2) — Ingénierie Financière, IA & État',
    phaseBadge: 'Master Exécutif · 14/16',
    projectTitle: 'Comité d’Investissement : Valorisation DCF/LBO, Bâle III, PPP & IA Gouvernée',
    realWorldObjective:
      'Structurer une acquisition (EV → Equity Value & GAP), modéliser FCFF et Valeur Terminale, évaluer un DSCR bancaire PPP et gouverner l’IA sans décision disciplinaire automatique.',
    workedExampleModel: {
      title: 'Modèle guidé : Acquisition M&A et financement sans recours',
      scenario:
        'Cible : EBITDA = 120 M CDF, multiple = 6×, dette brute = 200 M CDF, trésorerie libre = 50 M CDF. Un SPV associé dégage 39 M USD de CFADS pour 30 M USD de service dette.',
      walkthroughSteps: [
        'Étape 1 — EV = 6 × 120 M = 720 M CDF.',
        'Étape 2 — Dette Nette = 200 M − 50 M = 150 M CDF -> Equity Value = 720 M − 150 M = 570 M CDF.',
        'Étape 3 — Ratio DSCR du projet = 39 M / 30 M = 1,30× (couverture bancaire saine).',
        'Étape 4 — Gouvernance : clause GAP fiscale séquestrée + IA de scoring crédit strictement sous contrôle humain.',
      ],
      finalTakeaway: 'Toujours distinguer Valeur d’Entreprise (EV) et Prix des Actions (Equity), et tester DSCR & sensibilité WACC.',
    },
    steps: [
      {
        id: 'tp_m_s1',
        stepNumber: 1,
        title: 'Passer d’EV (Enterprise Value) à Equity Value',
        instruction: 'Calcule EV = Multiple × EBITDA puis retranche Dette Financière Brute et ajoute la Trésorerie libre.',
        hint: 'Attention : soustraire la Dette Nette (= Dette − Cash) revient à ajouter le cash au prix payé aux vendeurs !',
        exampleSnippet: 'EV = 500 M, Dette = 160 M, Cash = 40 M → Dette Nette = 120 M → Equity = 380 M.',
        checkQuestion: 'Si EV = 900 M CDF, Dette financière brute = 300 M CDF et Trésorerie excédentaire = 80 M CDF, que vaut l’Equity Value (100 % des titres) ?',
        checkOptions: ['520 M CDF', '680 M CDF', '1 120 M CDF', '600 M CDF'],
        correctIndex: 1,
        detailedExplanation:
          'Dette Nette = 300 − 80 = 220 M CDF -> Equity = 900 − 220 = 680 M CDF.',
        memoryAnchor: 'Equity Value = EV − Dette Financière Brute + Cash libre.',
      },
      {
        id: 'tp_m_s2',
        stepNumber: 2,
        title: 'Calculer FCFF et Valeur Terminale de Gordon-Shapiro',
        instruction: 'Calcule FCFF = EBIT(1−t) + D&A − Capex − ΔBFR, puis VT_n = FCF_n(1+g) / (WACC − g).',
        hint: 'N’inclus jamais les intérêts financiers dans le FCFF (déjà comptés dans le WACC !).',
        exampleSnippet: 'Flux terminal ajusté = 96 M, WACC = 11 %, g = 3 % → VT = 96 / 0,08 = 1 200 M.',
        checkQuestion: 'NOPAT = 100 M, Amortissements = 20 M, Capex = 35 M, BFR augmente de +15 M. Quel est le FCFF ?',
        checkOptions: ['100 M', '70 M', '135 M', '85 M'],
        correctIndex: 1,
        detailedExplanation:
          '100 + 20 − 35 − 15 = 70 M.',
        memoryAnchor: 'FCFF = NOPAT + Amort. − Capex − ΔBFR (jamais d’intérêts).',
      },
      {
        id: 'tp_m_s3',
        stepNumber: 3,
        title: 'Vérifier DSCR (PPP) et Pertes Attendues Bâle III',
        instruction: 'Calcule DSCR = CFADS ÷ Service de la Dette et Perte Attendue EL = PD × LGD × EAD.',
        hint: 'En financement sans recours, un DSCR minimum autour de 1,25×–1,35× protège les prêteurs.',
        exampleSnippet: 'EAD = 100 M, PD = 3 %, LGD = 50 % → EL = 100 × 0,03 × 0,50 = 1,5 M.',
        checkQuestion: 'Un crédit de 400 M USD présente PD = 4 % et LGD = 25 %. Quelle est la Perte Attendue (EL) ?',
        checkOptions: ['4 M USD', '16 M USD', '40 M USD', '1 M USD'],
        correctIndex: 0,
        detailedExplanation:
          'EL = 400 M × 0,04 × 0,25 = 4 M USD.',
        memoryAnchor: 'EL = EAD × PD × LGD · DSCR = CFADS / Service Dette.',
      },
      {
        id: 'tp_m_s4',
        stepNumber: 4,
        title: 'Déployer l’IA sous Contrôle Humain & Principes Arm’s Length',
        instruction: 'Impose anonymisation des données clients, Human-in-the-loop pour décisions critiques et prix de pleine concurrence intra-groupe.',
        hint: 'Un algorithme détecte des signaux ; seul l’humain responsable valide sanction, crédit majeur ou prix juste.',
        exampleSnippet: 'Cloisonnement API privée + revue humaine systématique + dossier prix de transfert comparables.',
        checkQuestion: 'Quelle exigence est non négociable lorsqu’une entreprise utilise l’IA sur des dossiers disciplinaires ou crédits critiques ?',
        checkOptions: [
          'Laisser l’algorithme sanctionner sans appel pour gagner du temps',
          'Maintenir une validation humaine motivée ("Human-in-the-loop"), des données protégées et un recours effectif',
          'Copier tous les contrats confidentiels sur des outils grand public non cloisonnés',
          'Facturer les filiales étrangères à coût nul',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Gouvernance des données et contrôle humain explicable protègent l’éthique et la conformité.',
        memoryAnchor: 'IA assiste · Humain décide · Données cloisonnées.',
      },
    ],
    finalDeliverablePrompt:
      'Présente un mémo d’investissement Master incluant EV → Equity Value, un calcul FCFF ou DSCR et deux règles de gouvernance IA/GAP.',
  },
  {
    stageId: 'stage_doc',
    stageOrder: 15,
    stageTitle: 'Doctorat (Ph.D.) — Recherche Fondamentale & Souveraineté',
    phaseBadge: 'Collège Doctoral · 15/16',
    projectTitle: 'Thèse & Policy Brief : Identification Causale, Institutions & Peer-Review',
    realWorldObjective:
      'Concevoir une recherche causale falsifiable (IV/DID/RDD), auditer coûts de transaction et trilemme monétaire, et défendre une contribution originale en jury.',
    workedExampleModel: {
      title: 'Modèle guidé : Stratégie Double Différence (DID) sur réforme fiscale',
      scenario:
        '14 communes adoptent le guichet fiscal numérique en 2025 face à 18 communes témoins comparables ; les chercheurs contrôlent les tendances parallèles 2021–2024.',
      walkthroughSteps: [
        'Étape 1 — Falsifiabilité & Pré-enregistrement : hypothèse déposée à l’avance interdisant tout p-hacking post-hoc.',
        'Étape 2 — Parallel Trends : vérification graphique pré-2025 prouvant trajectoires similaires avant la réforme.',
        'Étape 3 — Analyse coût-efficacité : comparaison du gain de recettes par franc investi dans la plateforme.',
        'Étape 4 — Publication IMRaD : scripts ouverts reproductibles et réponses chiffrées aux reviewers.',
      ],
      finalTakeaway: 'La crédibilité doctorale tient à la preuve du contrefactuel et à la transparence complète de réplication.',
    },
    steps: [
      {
        id: 'tp_doc_s1',
        stepNumber: 1,
        title: 'Formuler une Hypothèse Réfutable et Sans P-Hacking',
        instruction: 'Définis quelle observation empirique réfuterait ta thèse et pré-enregistre ton protocole statistique principal.',
        hint: 'Une théorie qui explique tout et son contraire n’est pas scientifique (Popper).',
        exampleSnippet: 'Dépôt préalable des régressions primaires et tests placebos sur OSF/AEA.',
        checkQuestion: 'Pourquoi le pré-enregistrement et l’archivage de scripts reproductibles renforcent-ils la crédibilité d’une thèse ?',
        checkOptions: [
          'Ils suppriment le besoin d’avoir un jury',
          'Ils empêchent le p-hacking et le HARKing et assurent que tout pair puisse reproduire les tableaux exacts',
          'Ils multiplient automatiquement le coefficient R²',
          'Ils dispensent de rédiger la discussion',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La reproductibilité et l’absence de sélection post-hoc des résultats fondent la science empirique moderne.',
        memoryAnchor: 'Science robuste = Pré-enregistrement + Réfutabilité + Réplication ouverte.',
      },
      {
        id: 'tp_doc_s2',
        stepNumber: 2,
        title: 'Sécuriser Variable Instrumentale (IV) ou Tendances Parallèles (DID)',
        instruction: 'Vérifie la restriction d’exclusion en IV et trace l’Event Study pré-réforme en Double Différence.',
        hint: 'Une corrélation brute ne prouve jamais la causalité face à la causalité inverse.',
        exampleSnippet: 'Villes avec plus d’inspecteurs déclarent plus de délits → ne pas inverser la cause sans instrument !',
        checkQuestion: 'Quelle hypothèse identifiante valide l’estimateur de Double Différence (DID) entre groupe traité et témoin ?',
        checkOptions: [
          'Les deux groupes ont exactement la même taille en habitants',
          'En l’absence d’intervention, les deux groupes auraient suivi des évolutions temporelles parallèles ("Parallel Trends")',
          'Aucune donnée n’existe avant l’intervention',
          'Le groupe témoin reçoit deux fois le traitement',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Des trajectoires pré-réforme parallèles justifient l’usage du témoin comme contrefactuel crédible.',
        memoryAnchor: 'DID valide = Tendances parallèles pré-traitement vérifiées.',
      },
      {
        id: 'tp_doc_s3',
        stepNumber: 3,
        title: 'Modéliser Coûts de Transaction, Courbe du Sourire & Trilemme Monétaire',
        instruction: 'Articule actif spécifique/hold-up (Williamson), capture de valeur aval sur minerais critiques et contrainte de Mundell.',
        hint: 'Sous dominance fiscale, la monétisation des déficits fait sauter l’ancre de prix et de change.',
        exampleSnippet: 'Passer du minerai brut au précurseur cathodique exige électricité fiable, logistique et contrats équilibrés.',
        checkQuestion: 'D’après le trilemme de Mundell, que sacrifie inévitablement un pays qui maintient taux de change fixe ET libre circulation des capitaux ?',
        checkOptions: [
          'Son budget d’éducation',
          'L’autonomie de sa politique monétaire domestique (taux d’intérêt)',
          'Ses droits de douane à l’import',
          'Le registre foncier',
        ],
        correctIndex: 1,
        detailedExplanation:
          'L’arbitrage financier libre force le taux domestique à suivre le taux d’ancrage externe pour tenir le change.',
        memoryAnchor: 'Trilemme de Mundell : 2 sommets maximum sur 3.',
      },
      {
        id: 'tp_doc_s4',
        stepNumber: 4,
        title: 'Répondre en Jury & Reviewers en Format IMRaD',
        instruction: 'Consacre l’essentiel de la soutenance à la méthode d’identification, aux résultats robustes et aux limites assumées.',
        hint: 'Réponds point par point aux rapporteurs avec des tests de robustesse supplémentaires plutôt qu’en niant toute critique.',
        exampleSnippet: '« Commentaire R2.1 → Test placebo ajouté en Annexe B3, résultat inchangé au seuil 1 %. »',
        checkQuestion: 'Face à une objection méthodologique en soutenance ou revue à comité de lecture, quelle réponse démontre la maturité doctorale ?',
        checkOptions: [
          'Affirmer que les données contraires ont été effacées',
          'Présenter le test de sensibilité ou spécification alternative montrant les bornes exactes où le résultat reste robuste',
          'Ignorer la question et relire l’introduction',
          'Citer un auteur sans lien avec le tableau',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Tester volontairement la fragilité de son propre résultat est le sceau du vrai chercheur.',
        memoryAnchor: 'Objection du jury -> Réponse par test de robustesse documenté.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige l’ossature de ta note doctorale : énigme causale, stratégie d’identification (IV/DID), hypothèse réfutable et portée institutionnelle.',
  },
  {
    stageId: 'stage_pro',
    stageOrder: 16,
    stageTitle: 'Haute Carrière, Entrepreneuriat & Gouvernance d’État',
    phaseBadge: 'Exécutif & Carrière · 16/16',
    projectTitle: 'Commandement Exécutif : Unit Economics, Plan 100 Jours & Gouvernance CA',
    realWorldObjective:
      'Déployer dès la prise de poste un pilotage cash à 13 semaines, arbitrer LTV/CAC >= 3×, restructurer avec crédibilité (MESORE/ZOPA) et garantir la gouvernance CA & déontologie publique.',
    workedExampleModel: {
      title: 'Modèle guidé : Plan 100 jours en redressement & gouvernance',
      scenario:
        'Un groupe vous nomme DG face à un découvert urgent ; une branche B2B affiche 18 000 CDF/mois de marge brute sur 15 mois pour 60 000 CDF de CAC.',
      walkthroughSteps: [
        'Étape 1 — Unit Economics : LTV = 18 000 × 15 = 270 000 CDF -> LTV / CAC = 270 000 / 60 000 = 4,5× (sain, >= 3×).',
        'Étape 2 — Semaine 1 (Tour de Contrôle Cash) : prévisionnel glissant 13 semaines, gel du non-vital et arrêt des gammes à marge variable négative.',
        'Étape 3 — Négociation banques : présenter preuves d’économies déjà engagées + flux réalistes adossés à sa MESORE.',
        'Étape 4 — Gouvernance : Comité d’Audit indépendant rattaché au CA et déport strict en cas de conflit d’intérêts.',
      ],
      finalTakeaway: 'Un dirigeant complet parle simultanément cash immédiat (13 semaines), unité économique (LTV/CAC) et intégrité institutionnelle.',
    },
    steps: [
      {
        id: 'tp_pro_s1',
        stepNumber: 1,
        title: 'Valider Unit Economics (LTV / CAC >= 3) & Tour de Contrôle Cash',
        instruction: 'Calcule LTV sur marge brute réelle vs CAC et déploie dès la semaine 1 un prévisionnel cash glissant 13 semaines.',
        hint: 'En crise de liquidité, une activité à marge variable négative accélère la rupture de caisse à chaque vente.',
        exampleSnippet: 'LTV marge brute = 240 000 CDF, CAC = 60 000 CDF → Ratio = 4,0× · Cash 13 semaines actif.',
        checkQuestion: 'Dans une entreprise traversant une tension sévère de liquidité, quel indicateur et outil priment dès les 7 premiers jours ?',
        checkOptions: [
          'Uniquement le nouveau design des cartes de visite',
          'Le suivi hebdomadaire du cash à 13 semaines, le recouvrement prioritaire et l’arrêt des produits à marge variable négative',
          'Accorder 180 jours de crédit gratuit supplémentaire',
          'Doubler les dépenses de réception',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Stopper l’hémorragie de liquidité achète le temps indispensable au rebond structurel.',
        memoryAnchor: 'Crise aiguë -> Cash 13 semaines + Triage marges négatives.',
      },
      {
        id: 'tp_pro_s2',
        stepNumber: 2,
        title: 'Préparer Sa MESORE (BATNA) et Paquet Multi-Critères en Négociation',
        instruction: 'Sécurise ton plan de repli concret avant de négocier puis élargis la table (délais, garanties, volumes) au-delà du seul prix.',
        hint: 'Négocier uniquement sur un chiffre unique crée une confrontation figée.',
        exampleSnippet: 'Concession prix −3 % contre engagement volume 3 ans et règlement à 15 jours.',
        checkQuestion: 'Qu’apporte concrètement une MESORE (BATNA) solide préparée avant une négociation critique ?',
        checkOptions: [
          'Elle empêche de rédiger un contrat écrit',
          'Elle fixe rationnellement votre point de réserve et empêche d’accepter un mauvais accord par pression',
          'Elle supprime les intérêts bancaires',
          'Elle évite de consulter le Conseil d’Administration',
        ],
        correctIndex: 1,
        detailedExplanation:
          'Connaître son alternative réelle donne calme, lucidité et levier sans bluff.',
        memoryAnchor: 'Pouvoir à la table = Qualité de votre MESORE / BATNA.',
      },
      {
        id: 'tp_pro_s3',
        stepNumber: 3,
        title: 'Arbitrer Private Equity (MoIC / TRI) et Contrats Publics (Déontologie)',
        instruction: 'Évalue la création de valeur opérationnelle (MoIC vs durée TRI) et applique la déclaration & le déport face à tout conflit d’intérêts.',
        hint: 'Obtenir 2,5× en 2 ans bat largement 2,5× en 10 ans grâce au TRI.',
        exampleSnippet: 'Investi 100 M → Sortie 300 M = MoIC 3,0× | Déport formel consigné au PV.',
        checkQuestion: 'Un haut dirigeant siège en commission et découvre qu’une entreprise candidate appartient à un membre de sa famille proche. Quelle est l’unique conduite intègre ?',
        checkOptions: [
          'Rester en séance sans voter à voix haute',
          'Déclarer immédiatement le lien, se déporter intégralement de l’instruction et de la décision, et l’inscrire au procès-verbal',
          'Demander à changer le nom commercial du soumissionnaire',
          'Accélérer l’attribution sans publicité',
        ],
        correctIndex: 1,
        detailedExplanation:
          'La transparence préalable et le retrait effectif protègent l’institution contre toute suspicion de partialité.',
        memoryAnchor: 'Conflit potentiel = Déclarer + Se déporter intégralement + Tracer au PV.',
      },
      {
        id: 'tp_pro_s4',
        stepNumber: 4,
        title: 'Installer Comité d’Audit Indépendant & Plan de Relève ("Bus Factor > 1")',
        instruction: 'Rattache l’Audit Interne au Comité d’Audit du CA, sépare caisse personnelle et sociale, et forme deux successeurs par poste critique.',
        hint: 'Une institution durable ne repose jamais dans la tête d’un seul individu irremplaçable.',
        exampleSnippet: 'SOP documentés + binômage + rattachement fonctionnel Audit Interne -> Comité d’Audit du CA.',
        checkQuestion: 'Pourquoi rattache-t-on l’Audit Interne au Comité d’Audit du Conseil d’Administration plutôt qu’au seul directeur exécutif ?',
        checkOptions: [
          'Pour supprimer l’inventaire annuel',
          'Pour garantir son indépendance d’évaluation y compris face aux décisions de la direction opérationnelle',
          'Pour augmenter le délai de paie',
          'Pour éviter de rédiger des procédures écrites',
        ],
        correctIndex: 1,
        detailedExplanation:
          'L’indépendance hiérarchique ou fonctionnelle de l’audit envers l’exécutif est le rempart du Conseil.',
        memoryAnchor: 'Institution durable = Audit indépendant au CA + Patrimoines séparés + Relève prête.',
      },
    ],
    finalDeliverablePrompt:
      'Rédige ton Plan de Commandement Exécutif (90–100 jours) : contrôle cash 13 semaines, métrique LTV/CAC ou MoIC visée, et 2 garde-fous de gouvernance CA.',
  },
];

export function getTutorialProjectForStage(stageId: string): TutorialProject {
  return (
    TUTORIAL_PROJECTS.find((p) => p.stageId === stageId) ||
    TUTORIAL_PROJECTS[0]
  );
}

