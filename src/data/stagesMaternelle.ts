import { AcademicStage } from './curriculumTypes';

const IMG_MATERNELLE = '/images/stage_maternelle_blocks_1796920858752.jpg';

export const STAGES_MATERNELLE: AcademicStage[] = [
  {
    id: 'stage_m1',
    order: 1,
    title: '1re Année Maternelle (Petite Section)',
    subtitle: 'Couleurs, formes, compter jusqu’à 5, hygiène, espace et premiers partages',
    category: 'maternelle',
    ageLabel: '2 ans (Départ)',
    nextAge: 3,
    years: '2 ans · Petite Section',
    image: IMG_MATERNELLE,
    teacherTitle: 'Maîtresse Clarisse · Jardin d’Éveil AEHS',
    totalHours: 24,
    description:
      'Tout commence ici, tout doucement, à l’âge virtuel de départ de 2 ans (indépendant de votre âge réel). On apprend par l’observation, le langage, l’ordre et le jeu : couleurs, nombres jusqu’à 5, hygiène, repères dans l’espace, nature et partage.',
    milestoneTitle: 'Carnet d’Éveil — 1re Maternelle',
    courses: [
      {
        id: 'm1_couleurs',
        name: 'Découvrir les Couleurs & les Formes',
        code: 'MAT1-01',
        totalHours: 4,
        skillDomain: 'langage',
        description: 'Observer les couleurs du quotidien (rouge, bleu, jaune, vert) et reconnaître le rond et le carré.',
        simType: 'sensory',
        keyTopics: ['Couleurs primaires', 'Rond et Carré', 'Observation'],
        sessions: [
          {
            id: 'm1_c1_s1',
            title: 'Séance 1 : Les couleurs autour de moi',
            durationHours: 1.5,
            objective: 'Nommer 4 couleurs simples dans la classe et à la maison.',
            lessonBody:
              'Le soleil est jaune comme une banane mûre. Le ciel du matin est bleu. L’herbe du jardin est verte et une tomate bien fraîche est rouge. En regardant autour de toi, chaque objet porte une jolie couleur qui aide à le reconnaître.',
            concreteExample:
              'Dans ton panier du matin, tu as une banane jaune et une pomme rouge. Tu peux montrer la couleur rouge avec ton doigt.',
            checkQuestion: 'De quelle couleur est généralement une banane bien mûre ?',
            checkOptions: ['Jaune', 'Bleue', 'Noire', 'Grise'],
            correctIndex: 0,
            checkExplanation: 'Bravo ! Une banane mûre est jaune, comme le soleil.',
          },
          {
            id: 'm1_c1_s2',
            title: 'Séance 2 : Le rond et le carré',
            durationHours: 1.5,
            objective: 'Distinguer une balle ronde d’un cube carré.',
            lessonBody:
              'Un ballon n’a pas de coins : il roule tout seul quand on le pousse, c’est un rond. Un cube en bois a quatre côtés bien droits : il reste posé sur la table sans rouler, c’est un carré.',
            concreteExample:
              'Une roue de vélo est ronde pour pouvoir tourner. Une boîte de biscuits a souvent une face carrée pour bien se ranger.',
            checkQuestion: 'Quelle forme roule facilement sur le sol sans s’arrêter ?',
            checkOptions: ['Le rond', 'Le carré', 'Le triangle', 'La brique'],
            correctIndex: 0,
            checkExplanation: 'Exactement ! Le rond n’a pas de coin et roule tout doucement.',
          },
          {
            id: 'm1_c1_s3',
            title: 'Séance 3 : Ranger par couleur et par forme',
            durationHours: 1,
            objective: 'Mettre ensemble les objets qui se ressemblent.',
            lessonBody:
              'Avant de rentrer à la maison, on range les jouets : les cubes rouges dans le panier rouge, et les balles bleues dans le panier bleu. Trier aide à retrouver ses jouets très vite.',
            concreteExample:
              'Si tu as 2 cubes bleus et 1 balle jaune, tu mets les deux cubes ensemble parce qu’ils ont la même forme et la même couleur.',
            checkQuestion: 'Pourquoi range-t-on les jouets qui se ressemblent ensemble ?',
            checkOptions: [
              'Pour garder la salle propre et tout retrouver facilement',
              'Pour casser les jouets',
              'Pour ne plus jamais jouer',
              'Pour faire du bruit',
            ],
            correctIndex: 0,
            checkExplanation: 'Très bien ! Ranger par famille rend la vie douce et ordonnée.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel objet a la forme d’un rond ?',
            options: ['Un ballon de football', 'Une porte rectangulaire', 'Un livre fermé', 'Une règle plate'],
            correctIndex: 0,
            explanation: 'Le ballon est rond et n’a aucun coin.',
          },
        ],
      },
      {
        id: 'm1_compter',
        name: 'Compter Doucement de 1 à 5',
        code: 'MAT1-02',
        totalHours: 4,
        skillDomain: 'logique',
        description: 'Utiliser ses doigts pour compter 1, 2, 3, 4 et 5 objets concrets sans se tromper.',
        simType: 'counting',
        keyTopics: ['Doigts de la main', 'Quantités 1 à 5', 'Un de plus'],
        sessions: [
          {
            id: 'm1_c2_s1',
            title: 'Séance 1 : Un, deux, trois sur mes doigts',
            durationHours: 1.5,
            objective: 'Associer le mot un, deux, trois à des objets réels.',
            lessonBody:
              'Lève un doigt : c’est 1, comme ton nez. Lève deux doigts : c’est 2, comme tes deux yeux ou tes deux chaussures. Lève trois doigts : c’est 3, comme trois petites billes posées devant toi.',
            concreteExample:
              'Maman pose 2 biscuits dans ton assiette : un pour la main gauche, un pour la main droite. Tu as 2 biscuits.',
            checkQuestion: 'Combien de chaussures portes-tu aux deux pieds ?',
            checkOptions: ['2 chaussures', '5 chaussures', '1 chaussure', '4 chaussures'],
            correctIndex: 0,
            checkExplanation: 'Oui ! Tu as deux pieds, donc tu portes 2 chaussures.',
          },
          {
            id: 'm1_c2_s2',
            title: 'Séance 2 : Quatre et cinq — toute la main',
            durationHours: 1.5,
            objective: 'Compter jusqu’à 5 objets alignés.',
            lessonBody:
              'Quand tu ouvres toute une main, compte chaque doigt doucement : 1, 2, 3, 4, 5 ! Une main complète porte cinq doigts.',
            concreteExample:
              'Sur la table, il y a 4 pommes. Si on en ajoute 1 encore, on arrive à 5 pommes.',
            checkQuestion: 'Combien de doigts y a-t-il sur une seule main ?',
            checkOptions: ['5 doigts', '2 doigts', '3 doigts', '1 doigt'],
            correctIndex: 0,
            checkExplanation: 'Bravo ! Une main complète compte 5 doigts.',
          },
          {
            id: 'm1_c2_s3',
            title: 'Séance 3 : Où y en a-t-il le plus ?',
            durationHours: 1,
            objective: 'Comparer deux petits groupes d’objets.',
            lessonBody:
              'Si Léo a 1 bonbon et Awa a 4 bonbons, Awa a plus de bonbons que Léo. On peut voir la différence rien qu’en regardant les deux petits tas.',
            concreteExample:
              'Dans une boîte il y a 5 crayons, dans l’autre il y a 2 crayons. La boîte de 5 crayons est plus remplie.',
            checkQuestion: 'Si tu as 3 billes et qu’on t’en donne 1 autre, combien en as-tu ?',
            checkOptions: ['4 billes', '2 billes', '1 bille', '5 billes'],
            correctIndex: 0,
            checkExplanation: '3 billes plus 1 bille font 4 billes.',
          },
        ],
        quizQuestions: [
          {
            question: 'Si tu as 2 mangues et que tu en manges 1 au goûter, combien reste-t-il ?',
            options: ['1 mangue', '3 mangues', '5 mangues', '4 mangues'],
            correctIndex: 0,
            explanation: 'Tu avais 2 mangues, tu en manges 1, il en reste 1.',
          },
        ],
      },
      {
        id: 'm1_vivre',
        name: 'Mots Doux, Politesse & Partage',
        code: 'MAT1-03',
        totalHours: 4,
        skillDomain: 'social',
        description: 'Apprendre les mots magiques (Bonjour, Merci, S’il te plaît) et prêter un jouet avec joie.',
        simType: 'general',
        keyTopics: ['Bonjour & Merci', 'Partage du goûter', 'Écoute'],
        sessions: [
          {
            id: 'm1_c3_s1',
            title: 'Séance 1 : Dire bonjour et merci avec le sourire',
            durationHours: 1.5,
            objective: 'Utiliser les formules de politesse simples chaque matin.',
            lessonBody:
              'Le matin quand on arrive en classe, on regarde la maîtresse et les amis en disant Bonjour. Quand quelqu’un nous prête un crayon ou nous donne un fruit, on répond gentiment Merci.',
            concreteExample:
              'Ton camarade te tend un ballon qui avait roulé loin. Tu lui dis Merci et vous jouez ensemble.',
            checkQuestion: 'Que dit-on quand un ami nous donne un morceau de gâteau ?',
            checkOptions: ['Merci beaucoup', 'Rien du tout', 'Donne-moi tout', 'Au revoir'],
            correctIndex: 0,
            checkExplanation: 'Dire Merci montre que l’on est content et poli.',
          },
          {
            id: 'm1_c3_s2',
            title: 'Séance 2 : Prêter un jouet à tour de rôle',
            durationHours: 1.5,
            objective: 'Comprendre que prêter ne veut pas dire perdre son jouet.',
            lessonBody:
              'Si tu as 2 petites voitures et que ton ami n’en a pas, tu peux lui prêter une voiture pour jouer sur le tapis. Après le jeu, chacun reprend ses affaires.',
            concreteExample:
              'Jouer à deux avec 2 voitures est beaucoup plus amusant que de jouer tout seul dans un coin.',
            checkQuestion: 'Si ton ami aimerait jouer avec l’un de tes deux camions, que peux-tu faire ?',
            checkOptions: [
              'Lui prêter un camion pour jouer ensemble',
              'Cacher tous les camions',
              'Crier très fort',
              'Jeter le camion par terre',
            ],
            correctIndex: 0,
            checkExplanation: 'Partager un jouet permet de se faire des amis et de bien s’amuser.',
          },
          {
            id: 'm1_c3_s3',
            title: 'Séance 3 : Écouter une petite histoire calme',
            durationHours: 1,
            objective: 'Rester attentif et répondre à une question simple.',
            lessonBody:
              'La petite tortue marche lentement mais elle arrive toujours au bout du chemin. Écouter calmement les histoires aide à apprendre de nouveaux mots chaque jour.',
            concreteExample:
              'Quand la maîtresse lit un album d’images, chacun regarde et lève la main doucement pour parler.',
            checkQuestion: 'Pourquoi la petite tortue de l’histoire réussit-elle son voyage ?',
            checkOptions: [
              'Parce qu’elle avance doucement sans s’arrêter',
              'Parce qu’elle reste couchée toute la journée',
              'Parce qu’elle oublie le chemin',
              'Parce qu’elle court dans le mauvais sens',
            ],
            correctIndex: 0,
            checkExplanation: 'Avancer pas à pas avec patience permet d’arriver très loin !',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel mot magique dit-on quand on arrive à l’école le matin ?',
            options: ['Bonjour', 'Bonne nuit', 'Pardon', 'Au revoir'],
            correctIndex: 0,
            explanation: 'Le matin, on salue tout le monde en disant Bonjour.',
          },
        ],
      },
      {
        id: 'm1_corps_hygiene',
        name: 'Mon Corps, Propreté & Petites Habitudes Saines',
        code: 'MAT1-04',
        totalHours: 4,
        skillDomain: 'social',
        description: 'Nommer les parties du visage et des mains, se laver les mains avant le goûter et garder ses habits propres.',
        simType: 'general',
        keyTopics: ['Lavage des mains', 'Parties du corps', 'Propreté'],
        sessions: [
          {
            id: 'm1_c4_s1',
            title: 'Séance 1 : Se laver les mains avec de l’eau et du savon',
            durationHours: 2,
            objective: 'Adopter le réflexe du lavage des mains avant de manger et après les jeux.',
            lessonBody:
              'Quand on joue dans la cour ou avec la pâte à modeler, de minuscules poussières invisibles se posent sur les doigts. L’eau propre et le savon font mousser et chassent toutes les saletés avant de toucher le pain ou les fruits.',
            concreteExample:
              'Avant d’ouvrir sa boîte à goûter, toute la classe frotte ses paumes avec du savon pendant 20 secondes puis rince à l’eau claire.',
            checkQuestion: 'Que faut-il toujours faire juste avant de manger son goûter ?',
            checkOptions: [
              'Se laver les mains avec de l’eau et du savon',
              'Toucher le sol de la cour',
              'Essuyer ses mains sur son cahier',
              'Manger sans regarder ses mains',
            ],
            correctIndex: 0,
            checkExplanation: 'Des mains propres protègent le ventre et gardent en bonne santé.',
          },
          {
            id: 'm1_c4_s2',
            title: 'Séance 2 : Prendre soin de mes yeux, mes oreilles et mes dents',
            durationHours: 2,
            objective: 'Connaître le rôle simple de nos sens et de la propreté du matin.',
            lessonBody:
              'Mes yeux regardent les belles images, mes oreilles écoutent la maîtresse et les chants, mon nez sent les fleurs et ma bouche sourit et parle doucement. Le matin et le soir, une petite brosse douce garde mes dents blanches.',
            concreteExample:
              'On ne met jamais de petits cailloux ni dans le nez ni dans les oreilles.',
            checkQuestion: 'Avec quelle partie du corps écoute-t-on une jolie chanson ?',
            checkOptions: ['Les oreilles', 'Les genoux', 'Les coudes', 'Les talons'],
            correctIndex: 0,
            checkExplanation: 'Nos deux oreilles permettent d’entendre les voix et la musique.',
          },
        ],
        quizQuestions: [
          {
            question: 'À quoi sert le savon quand on se lave les mains ?',
            options: [
              'À enlever les saletés invisibles et rester en bonne santé',
              'À salir la serviette',
              'À manger plus vite',
              'À colorier les doigts',
            ],
            correctIndex: 0,
            explanation: 'Le savon nettoie vraiment la peau avant les repas.',
          },
        ],
      },
      {
        id: 'm1_nature_animaux',
        name: 'Observer la Nature, l’Eau & les Animaux',
        code: 'MAT1-05',
        totalHours: 4,
        skillDomain: 'langage',
        description: 'Reconnaître le soleil, la pluie, les plantes, les animaux familiers et leurs cris.',
        simType: 'sensory',
        keyTopics: ['Animaux familiers', 'Eau et soleil', 'Respect du vivant'],
        sessions: [
          {
            id: 'm1_c5_s1',
            title: 'Séance 1 : Qui vit dans la cour et dans la nature ?',
            durationHours: 2,
            objective: 'Nommer 5 animaux courants et imiter ou identifier leurs cris.',
            lessonBody:
              'L’oiseau a des ailes et vole vers les branches. Le poisson nage dans l’eau claire de la rivière. Le chat marche doucement sur ses pattes et dit miaou. Chaque animal a sa maison et sa façon de bouger.',
            concreteExample:
              'La poule picore des grains dans la cour ; elle donne des œufs.',
            checkQuestion: 'Où vit le poisson pour respirer et nager sans danger ?',
            checkOptions: ['Dans l’eau', 'En haut d’un arbre', 'Dans un tiroir', 'Sur un toit'],
            correctIndex: 0,
            checkExplanation: 'Le poisson vit dans l’eau des rivières, des lacs ou des mers.',
          },
          {
            id: 'm1_c5_s2',
            title: 'Séance 2 : L’eau et le soleil font grandir les fleurs',
            durationHours: 2,
            objective: 'Comprendre qu’une plante a besoin d’eau et de lumière.',
            lessonBody:
              'Une petite graine plantée dans la terre ne peut pas boire toute seule : quand la pluie tombe ou qu’on l’arrose doucement, elle sort une petite feuille verte et cherche la lumière du soleil.',
            concreteExample:
              'On arrose la fleur de la classe avec un petit arrosoir sans arracher ses feuilles.',
            checkQuestion: 'De quoi a besoin une jeune plante dans un pot pour ne pas sécher ?',
            checkOptions: [
              'Un peu d’eau régulière et la lumière du soleil',
              'De rester enfermée dans le noir sans eau',
              'De sable sec uniquement',
              'Qu’on marche dessus',
            ],
            correctIndex: 0,
            checkExplanation: 'L’eau et la lumière nourrissent la plante pour qu’elle pousse.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel animal possède des ailes pour voler dans le ciel ?',
            options: ['L’oiseau', 'La tortue', 'Le poisson', 'La vache'],
            correctIndex: 0,
            explanation: 'Les oiseaux volent grâce à leurs ailes couvertes de plumes.',
          },
        ],
      },
      {
        id: 'm1_motricite_espace',
        name: 'Se Repérer dans l’Espace (Haut, Bas, Dedans, Dehors)',
        code: 'MAT1-06',
        totalHours: 4,
        skillDomain: 'logique',
        description: 'Comprendre dessus/dessous, dedans/dehors, devant/derrière pour mieux s’orienter et ranger.',
        simType: 'general',
        keyTopics: ['Dessus / Dessous', 'Dedans / Dehors', 'Devant / Derrière'],
        sessions: [
          {
            id: 'm1_c6_s1',
            title: 'Séance 1 : Dessus, dessous, dedans et dehors',
            durationHours: 2,
            objective: 'Placer un objet au bon endroit selon la consigne.',
            lessonBody:
              'Quand tu poses ton cahier SUR la table, il est dessus. Quand le ballon roule SOUS la chaise, il est dessous. Quand les crayons dorment DANS la trousse, ils sont dedans.',
            concreteExample:
              'La casquette est posée SUR la tête ; les chaussettes sont DANS les chaussures.',
            checkQuestion: 'Où sont rangés les crayons quand tu fermes ta trousse ?',
            checkOptions: ['Dedans', 'Sur le toit', 'Sous l’armoire', 'Dehors dans la rue'],
            correctIndex: 0,
            checkExplanation: 'Les crayons sont bien rangés dedans, à l’intérieur de la trousse.',
          },
          {
            id: 'm1_c6_s2',
            title: 'Séance 2 : Devant, derrière et en rang calme',
            durationHours: 2,
            objective: 'Suivre son tour dans une petite file sans pousser.',
            lessonBody:
              'Dans un petit train de camarades, celui qui marche au début est DEVANT, et celui qui suit juste après est DERRIÈRE. Attendre son tour calmement permet à tout le monde d’avancer vite et en sécurité.',
            concreteExample:
              'Au robinet pour se laver les mains, chacun reste à sa place dans la file.',
            checkQuestion: 'Si Marie marche juste avant toi dans le rang, où es-tu par rapport à Marie ?',
            checkOptions: ['Derrière Marie', 'Sous Marie', 'Sur la tête de Marie', 'Loin dehors'],
            correctIndex: 0,
            checkExplanation: 'Tu suis Marie : tu es donc juste derrière elle.',
          },
        ],
        quizQuestions: [
          {
            question: 'Le chat dort sous la table. Où faut-il regarder pour le voir ?',
            options: ['En dessous de la table, près du sol', 'Tout en haut sur le plafond', 'Dans la casserole', 'Dans le ciel'],
            correctIndex: 0,
            explanation: 'Sous la table veut dire en dessous du plateau de la table.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_m1',
      title: 'Atelier du Petit Coin Cuisine & Jouets',
      location: 'Salle d’éveil · 1re Maternelle',
      description: 'Une mise en scène douce pour compter jusqu’à 5, reconnaître les couleurs et partager.',
      situation:
        'Tu es au coin jeux avec ton camarade Kofi. Sur la table, il y a 4 cubes rouges et 2 cubes bleus. Kofi n’a aucun cube et aimerait construire une petite tour avec toi.',
      tasks: [
        'Compter combien il y a de cubes rouges.',
        'Séparer les cubes rouges des cubes bleus.',
        'Donner 2 cubes à Kofi pour qu’il construise lui aussi.',
      ],
      reflectionPrompt: 'Raconte en une petite phrase simple ce que tu fais avec Kofi et les cubes :',
    },
    passageExamQuestions: [
      {
        question: 'Combien de doigts lèves-tu quand tu comptes 3 ?',
        options: ['3 doigts', '1 doigt', '5 doigts', '2 doigts'],
        correctIndex: 0,
        explanation: 'On compte 1, 2, 3 : cela fait trois doigts levés.',
      },
      {
        question: 'Si tu as 2 pommes et que tu en partages 1 avec ton ami, combien t’en reste-t-il ?',
        options: ['1 pomme', '2 pommes', '4 pommes', '0 pomme'],
        correctIndex: 0,
        explanation: 'En donnant 1 pomme sur 2, chacun a 1 pomme.',
      },
      {
        question: 'Que dis-tu quand quelqu’un te prête un crayon de couleur ?',
        options: ['Merci !', 'Non !', 'Au revoir !', 'Dors bien !'],
        correctIndex: 0,
        explanation: 'On dit toujours Merci quand on reçoit quelque chose.',
      },
      {
        question: 'Que fais-tu juste avant de toucher ton repas ?',
        options: [
          'Je me lave les mains avec de l’eau et du savon',
          'Je touche mes chaussures',
          'Je saute dans la poussière',
          'Je ferme les yeux',
        ],
        correctIndex: 0,
        explanation: 'Des mains propres gardent en pleine santé.',
      },
    ],
  },
  {
    id: 'stage_m2',
    order: 2,
    title: '2e Année Maternelle (Moyenne Section)',
    subtitle: 'Compter jusqu’à 10, alphabet, tri logique, temps de la journée et petit jeu du troc',
    category: 'maternelle',
    ageLabel: '4 ans',
    nextAge: 5,
    years: '4 ans · Moyenne Section',
    image: IMG_MATERNELLE,
    teacherTitle: 'Maîtresse Clarisse · Moyenne Section AEHS',
    totalHours: 30,
    description:
      'À 4 ans, ta curiosité grandit : nombres jusqu’à 10, voyelles, tri logique, repères temporels (matin/midi/soir), éveil nature, graphisme et jeu du troc honnête.',
    milestoneTitle: 'Brevet de Progression — 2e Maternelle',
    courses: [
      {
        id: 'm2_compter10',
        name: 'Compter jusqu’à 10 & Comparer les Tailles',
        code: 'MAT2-01',
        totalHours: 6,
        skillDomain: 'logique',
        description: 'Compter de 1 à 10 sur ses deux mains et distinguer grand/petit, lourd/léger.',
        simType: 'counting',
        keyTopics: ['Nombres 1 à 10', 'Grand vs Petit', 'Ordre des nombres'],
        sessions: [
          {
            id: 'm2_c1_s1',
            title: 'Séance 1 : De 6 à 10 avec les deux mains',
            durationHours: 2,
            objective: 'Compter sans sauter de chiffre de 1 jusqu’à 10.',
            lessonBody:
              'Une main a 5 doigts. En ouvrant la deuxième main, on continue : 6, 7, 8, 9, 10 ! Tes deux mains ensemble comptent dix doigts.',
            concreteExample:
              'Si tu poses 5 billes à gauche et 2 billes à droite, tu comptes 5, 6, 7 billes en tout.',
            checkQuestion: 'Combien de doigts as-tu sur tes deux mains réunies ?',
            checkOptions: ['10 doigts', '5 doigts', '8 doigts', '4 doigts'],
            correctIndex: 0,
            checkExplanation: '5 + 5 = 10 doigts sur les deux mains.',
          },
          {
            id: 'm2_c1_s2',
            title: 'Séance 2 : Plus grand, plus petit, plus lourd',
            durationHours: 2,
            objective: 'Comparer deux objets selon leur taille ou leur poids.',
            lessonBody:
              'Une girafe est plus grande qu’un chat. Une pierre est plus lourde qu’une plume. Savoir comparer aide à choisir ce qui convient le mieux.',
            concreteExample:
              'Pour porter de l’eau, le grand seau contient plus d’eau que le petit gobelet.',
            checkQuestion: 'Entre une pastèque et une fraise, laquelle est la plus lourde ?',
            checkOptions: ['La pastèque', 'La fraise', 'Elles pèsent pareil', 'Aucune des deux'],
            correctIndex: 0,
            checkExplanation: 'La pastèque est beaucoup plus grosse et plus lourde que la fraise.',
          },
          {
            id: 'm2_c1_s3',
            title: 'Séance 3 : Compléter une petite suite',
            durationHours: 2,
            objective: 'Trouver le chiffre qui vient juste après.',
            lessonBody:
              'Les nombres se suivent toujours dans le même ordre comme les marches d’un escalier : 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.',
            concreteExample:
              'Quand on compte 6, 7, 8, la marche suivante est toujours 9.',
            checkQuestion: 'Quel nombre vient juste après 7 ?',
            checkOptions: ['8', '5', '10', '6'],
            correctIndex: 0,
            checkExplanation: 'Après 7 vient 8 !',
          },
        ],
        quizQuestions: [
          {
            question: 'Tu as 6 perles et tu en trouves 2 autres. Combien as-tu de perles ?',
            options: ['8 perles', '4 perles', '10 perles', '6 perles'],
            correctIndex: 0,
            explanation: '6, puis 7, puis 8 perles.',
          },
        ],
      },
      {
        id: 'm2_lettres',
        name: 'L’Alphabet & les Premiers Sons',
        code: 'MAT2-02',
        totalHours: 5,
        skillDomain: 'langage',
        description: 'Reconnaître les voyelles (A, E, I, O, U) et la première lettre de son prénom.',
        simType: 'reading',
        keyTopics: ['Voyelles A E I O U', 'Mon prénom', 'Petites phrases'],
        sessions: [
          {
            id: 'm2_c2_s1',
            title: 'Séance 1 : Les 5 voyelles qui chantent',
            durationHours: 2,
            objective: 'Reconnaître et prononcer A, E, I, O, U.',
            lessonBody:
              'Certaines lettres chantent toutes seules : A comme Avion, E comme Éléphant, I comme Île, O comme Orange, U comme Usine. On les appelle les voyelles.',
            concreteExample: 'Dans le mot MAMAN, on entend deux fois le son A.',
            checkQuestion: 'Par quelle voyelle commence le mot Orange ?',
            checkOptions: ['O', 'I', 'U', 'E'],
            correctIndex: 0,
            checkExplanation: 'Orange commence par la lettre O.',
          },
          {
            id: 'm2_c2_s2',
            title: 'Séance 2 : Reconnaître l’initiale de mon prénom',
            durationHours: 1.5,
            objective: 'Repérer la majuscule de son prénom et de mots simples.',
            lessonBody:
              'Chaque enfant porte un prénom unique. La toute première lettre s’écrit en grand : c’est l’initiale.',
            concreteExample:
              'Pour JOSHMAN, la première lettre est J. Pour PAPA, la première lettre est P.',
            checkQuestion: 'Quelle est la première lettre du mot PAPA ?',
            checkOptions: ['P', 'A', 'M', 'B'],
            correctIndex: 0,
            checkExplanation: 'PAPA commence par la lettre P.',
          },
          {
            id: 'm2_c2_s3',
            title: 'Séance 3 : Raconter une petite image',
            durationHours: 1.5,
            objective: 'Faire une phrase complète.',
            lessonBody:
              'Au lieu de dire juste chien, on apprend à faire une jolie phrase : Le petit chien court dans le jardin.',
            concreteExample: 'Quand on explique bien ce que l’on voit, tout le monde nous comprend.',
            checkQuestion: 'Laquelle est une phrase complète ?',
            checkOptions: [
              'Maman prépare un bon repas',
              'Banane rouge',
              'Trois quatre',
              'Table chaise',
            ],
            correctIndex: 0,
            checkExplanation: 'Maman prépare un bon repas raconte une action claire.',
          },
        ],
        quizQuestions: [
          {
            question: 'Parmi les lettres A, T, B et K, laquelle est une voyelle ?',
            options: ['A', 'T', 'B', 'K'],
            correctIndex: 0,
            explanation: 'Les voyelles sont A, E, I, O, U, Y.',
          },
        ],
      },
      {
        id: 'm2_troc',
        name: 'Le Petit Jeu du Troc entre Amis',
        code: 'MAT2-03',
        totalHours: 5,
        skillDomain: 'economie',
        description: 'Comprendre simplement l’échange direct : je te donne ce que j’ai en plus, tu me donnes ce que tu veux partager.',
        simType: 'general',
        keyTopics: ['Échange juste', 'Besoin de chacun', 'Accord'],
        sessions: [
          {
            id: 'm2_c3_s1',
            title: 'Séance 1 : Échanger deux goûters',
            durationHours: 2,
            objective: 'Découvrir pourquoi on échange avec un camarade.',
            lessonBody:
              'Paul a deux mandarines mais voudrait une banane. Sarah a deux bananes mais préfère une mandarine. S’ils échangent un fruit chacun, tous les deux sont heureux ! C’est le troc.',
            concreteExample:
              'Personne ne perd dans un bon échange : chacun repart avec ce qu’il préfère.',
            checkQuestion: 'Dans un échange entre Paul et Sarah, quand l’échange est-il réussi ?',
            checkOptions: [
              'Quand les deux enfants sont contents de ce qu’ils reçoivent',
              'Quand un enfant prend tout sans rien donner',
              'Quand on jette les fruits',
              'Quand ils se disputent',
            ],
            correctIndex: 0,
            checkExplanation: 'Un échange réussi rend les deux personnes satisfaites.',
          },
          {
            id: 'm2_c3_s2',
            title: 'Séance 2 : Prendre soin de ce qu’on échange',
            durationHours: 1.5,
            objective: 'Vérifier qu’un objet échangé est propre et en bon état.',
            lessonBody:
              'Quand on échange une bille ou un autocollant avec un ami, on ne donne pas quelque chose de cassé. On reste honnête et gentil.',
            concreteExample:
              'Donner une belle image propre montre que l’on respecte son camarade.',
            checkQuestion: 'Que faut-il vérifier avant d’échanger un jouet avec un ami ?',
            checkOptions: [
              'Que le jouet est propre et en bon état',
              'Que le jouet est cassé',
              'Que personne ne regarde',
              'Rien du tout',
            ],
            correctIndex: 0,
            checkExplanation: 'Être honnête dans les échanges donne confiance aux autres.',
          },
          {
            id: 'm2_c3_s3',
            title: 'Séance 3 : Garder ou échanger ?',
            durationHours: 1.5,
            objective: 'Choisir librement d’échanger ou de garder.',
            lessonBody:
              'On n’est jamais obligé d’échanger son jouet préféré. On échange seulement quand les deux amis sont d’accord.',
            concreteExample:
              'Si tu as 3 billes identiques, tu peux en échanger 1 contre un crayon bleu.',
            checkQuestion: 'Es-tu obligé d’échanger ton jouet préféré si tu ne veux pas ?',
            checkOptions: [
              'Non, on échange seulement quand les deux sont d’accord',
              'Oui, toujours',
              'Seulement la nuit',
              'Oui même en pleurant',
            ],
            correctIndex: 0,
            checkExplanation: 'Tout échange repose sur l’accord libre des deux amis.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’est-ce que le troc ?',
            options: [
              'Échanger directement un objet ou un fruit contre un autre avec un ami',
              'Dormir à la récréation',
              'Casser un crayon',
              'Perdre son sac',
            ],
            correctIndex: 0,
            explanation: 'Le troc est l’échange direct d’un bien contre un autre sans argent.',
          },
        ],
      },
      {
        id: 'm2_tri_logique',
        name: 'Classer, Ordonner & Trouver l’Intrus',
        code: 'MAT2-04',
        totalHours: 4,
        skillDomain: 'logique',
        description: 'Éveiller l’esprit logique en repérant les rythmes réguliers et l’objet différent dans une famille.',
        simType: 'sensory',
        keyTopics: ['Trouver l’intrus', 'Algorithme simple (ABAB)', 'Familles d’objets'],
        sessions: [
          {
            id: 'm2_c4_s1',
            title: 'Séance 1 : Trouver l’intrus dans un groupe',
            durationHours: 2,
            objective: 'Justifier pourquoi un élément n’appartient pas à la même famille.',
            lessonBody:
              'Dans une assiette où il y a une banane, une mangue, une orange et une chaussure, la chaussure est l’intrus parce qu’on ne la mange pas : ce n’est pas un fruit !',
            concreteExample:
              'Crayon, stylo, gomme, ballon -> Le ballon est l’intrus car les trois autres servent à écrire ou effacer.',
            checkQuestion: 'Parmi : chat, chien, lapin, casserole — lequel est l’intrus ?',
            checkOptions: ['La casserole', 'Le chat', 'Le chien', 'Le lapin'],
            correctIndex: 0,
            checkExplanation: 'La casserole est un ustensile de cuisine, alors que les trois autres sont des animaux.',
          },
          {
            id: 'm2_c4_s2',
            title: 'Séance 2 : Continuer une suite qui se répète (AB-AB)',
            durationHours: 2,
            objective: 'Observer une alternance de deux éléments et deviner le suivant.',
            lessonBody:
              'Quand on enfile des perles : rouge, bleu, rouge, bleu, rouge… on devine facilement que la perle qui vient après est bleue ! C’est le tout premier jeu de logique mathématique.',
            concreteExample:
              'Clap de main, saut, clap de main, saut… le geste suivant est un clap de main.',
            checkQuestion: 'Dans la suite : Rond, Carré, Rond, Carré, Rond… quelle forme vient ensuite ?',
            checkOptions: ['Carré', 'Triangle', 'Étoile', 'Ligne'],
            correctIndex: 0,
            checkExplanation: 'Rond et Carré alternent un par un : après Rond vient Carré.',
          },
        ],
        quizQuestions: [
          {
            question: 'Dans la suite : Jaune, Vert, Jaune, Vert, quelle couleur suit ?',
            options: ['Jaune', 'Rouge', 'Noir', 'Bleu'],
            correctIndex: 0,
            explanation: 'La suite alterne Jaune puis Vert, donc après Vert revient Jaune.',
          },
        ],
      },
      {
        id: 'm2_temps_routines',
        name: 'Matin, Midi, Soir : Les Moments de ma Journée',
        code: 'MAT2-05',
        totalHours: 4,
        skillDomain: 'social',
        description: 'Se situer dans le temps (matin, midi, soir, hier, aujourd’hui, demain) et respecter des routines.',
        simType: 'general',
        keyTopics: ['Matin / Midi / Soir', 'Avant et Après', 'Discipline douce'],
        sessions: [
          {
            id: 'm2_c5_s1',
            title: 'Séance 1 : Le soleil se lève le matin et se couche le soir',
            durationHours: 2,
            objective: 'Relier chaque activité habituelle au bon moment de la journée.',
            lessonBody:
              'Le matin, on se réveille, on se lave et on va à l’école. À midi, le soleil brille haut et on prend le déjeuner. Le soir, la nuit arrive doucement et on va dormir pour recharger son énergie.',
            concreteExample:
              'Le pyjama se met le soir pour dormir, et l’uniforme ou les habits du jour le matin.',
            checkQuestion: 'À quel moment de la journée voit-on la lune et les étoiles dans le ciel ?',
            checkOptions: ['La nuit', 'À midi pile', 'Pendant la récréation du matin', 'Avant le déjeuner'],
            correctIndex: 0,
            checkExplanation: 'La lune et les étoiles éclairent le ciel pendant la nuit.',
          },
          {
            id: 'm2_c5_s2',
            title: 'Séance 2 : Faire les choses dans le bon ordre',
            durationHours: 2,
            objective: 'Comprendre avant et après dans une suite logique.',
            lessonBody:
              'On met d’abord ses chaussettes, puis ses chaussures : on ne peut pas faire l’inverse ! De même, on épluche la banane avant de la manger.',
            concreteExample:
              'Avant de sortir jouer, on range d’abord ses cubes dans le panier.',
            checkQuestion: 'Que faut-il faire AVANT d’enfiler ses chaussures ?',
            checkOptions: [
              'Mettre ses chaussettes propres',
              'Marcher dans la boue pieds nus',
              'Attacher les lacets des chaussures vides',
              'Dormir dans le lit',
            ],
            correctIndex: 0,
            checkExplanation: 'Les chaussettes vont à l’intérieur des chaussures, donc on les met avant.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel repas prend-on quand on se réveille le matin ?',
            options: ['Le petit-déjeuner', 'Le dîner de nuit', 'Le goûter de 16 heures', 'Aucun repas'],
            correctIndex: 0,
            explanation: 'Le premier repas de la journée s’appelle le petit-déjeuner.',
          },
        ],
      },
      {
        id: 'm2_plantes_eau',
        name: 'L’Eau, les Plantes & le Jardin de l’École',
        code: 'MAT2-06',
        totalHours: 3,
        skillDomain: 'langage',
        description: 'Découvrir comment pousse une graine, les parties d’une plante et l’importance de ne pas gaspiller l’eau.',
        simType: 'sensory',
        keyTopics: ['Graines et racines', 'Économiser l’eau', 'Fruits et légumes'],
        sessions: [
          {
            id: 'm2_c6_s1',
            title: 'Séance 1 : De la petite graine à la tige verte',
            durationHours: 1.5,
            objective: 'Identifier racine, tige et feuilles.',
            lessonBody:
              'Sous la terre, les racines boivent l’eau comme des petites pailles. Au-dessus, la tige porte les feuilles vertes vers le soleil. Avec de la patience, la plante donne des fleurs puis des fruits.',
            concreteExample:
              'Un haricot posé dans du coton humide laisse sortir une petite racine blanche en quelques jours.',
            checkQuestion: 'À quoi servent les racines cachées sous la terre ?',
            checkOptions: [
              'À tenir la plante droite et boire l’eau de la terre',
              'À faire du bruit la nuit',
              'À voler dans les nuages',
              'À colorier la table',
            ],
            correctIndex: 0,
            checkExplanation: 'Les racines fixent la plante et aspirent l’eau et les nutriments.',
          },
          {
            id: 'm2_c6_s2',
            title: 'Séance 2 : Fermer le robinet pour économiser l’eau',
            durationHours: 1.5,
            objective: 'Respecter l’eau potable au quotidien.',
            lessonBody:
              'L’eau propre est précieuse pour boire, cuisiner, se laver et arroser les jardins. Dès qu’on a fini de rincer ses mains, on referme bien le robinet sans le laisser couler pour rien.',
            concreteExample:
              'Utiliser un gobelet pour se brosser les dents évite de gaspiller des litres d’eau.',
            checkQuestion: 'Que fais-tu dès que tu as fini de te laver les mains au robinet ?',
            checkOptions: [
              'Je ferme bien le robinet tout de suite',
              'Je laisse l’eau couler toute l’après-midi',
              'J’arrose les murs',
              'Je pars en courant',
            ],
            correctIndex: 0,
            checkExplanation: 'Refermer le robinet économise l’eau précieuse pour tout le monde.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quelle partie de la plante pousse sous la terre ?',
            options: ['Les racines', 'Les nuages', 'Les fleurs', 'Les oiseaux'],
            correctIndex: 0,
            explanation: 'Les racines restent dans le sol pour nourrir la plante.',
          },
        ],
      },
      {
        id: 'm2_graphisme',
        name: 'Tracer Lignes, Ronds & Ponts avec Assurance',
        code: 'MAT2-07',
        totalHours: 3,
        skillDomain: 'langage',
        description: 'Préparer la main à l’écriture : tenir le crayon correctement et tracer lignes droites, vagues et boucles.',
        simType: 'general',
        keyTopics: ['Tenue du crayon', 'Lignes et vagues', 'Préparation écriture'],
        sessions: [
          {
            id: 'm2_c7_s1',
            title: 'Séance 1 : Tenir le crayon avec trois doigts souples',
            durationHours: 1.5,
            objective: 'Prendre une bonne posture pour tracer sans se fatiguer.',
            lessonBody:
              'Pour tracer joliment, on pince le crayon doucement entre le pouce et l’index, et il repose sur le doigt du milieu. Le dos reste droit et le cahier bien à plat sur la table.',
            concreteExample:
              'Tracer des traits verticaux comme la pluie qui tombe du haut vers le bas.',
            checkQuestion: 'Comment doivent tomber les traits de pluie sur la feuille ?',
            checkOptions: ['De haut en bas bien droits', 'En sortant du cahier sur la table', 'En cassant la mine', 'Dans le noir'],
            correctIndex: 0,
            checkExplanation: 'On trace les traits verticaux doucement de haut en bas.',
          },
          {
            id: 'm2_c7_s2',
            title: 'Séance 2 : Tracer de gauche à droite pour lire et écrire',
            durationHours: 1.5,
            objective: 'Suivre le sens naturel de la lecture et de l’écriture.',
            lessonBody:
              'Dans nos livres et nos cahiers, la main voyage toujours de la gauche vers la droite. Tracer des vagues ou des ponts de gauche à droite prépare parfaitement à écrire les lettres en Grande Section.',
            concreteExample:
              'Tracer le chemin d’une voiture de la maison à gauche jusqu’à l’école à droite.',
            checkQuestion: 'Dans quel sens lit-on et trace-t-on les lignes dans un cahier de français ?',
            checkOptions: ['De la gauche vers la droite', 'En tournant le cahier à l’envers', 'Du bas vers le plafond', 'En zigzaguant au hasard'],
            correctIndex: 0,
            checkExplanation: 'On écrit et on lit toujours de gauche à droite.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi s’exerce-t-on à tracer des ronds et des vagues en 2e Maternelle ?',
            options: [
              'Pour assouplir la main avant d’écrire des lettres et des chiffres',
              'Pour user tous ses crayons',
              'Pour déchirer les feuilles',
              'Pour oublier l’alphabet',
            ],
            correctIndex: 0,
            explanation: 'Le graphisme prépare la précision du geste d’écriture.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_m2',
      title: 'Atelier du Petit Marché de Troc',
      location: 'Cour de récréation · 2e Maternelle',
      description: 'Compter jusqu’à 10 et faire un échange honnête avec des camarades.',
      situation:
        'Tu as 4 autocollants d’animaux et 2 craies. Ton amie Mina a 3 belles billes mais elle aimerait 2 autocollants pour son cahier.',
      tasks: [
        'Compter combien d’autocollants il te restera si tu en donnes 2 à Mina.',
        'Choisir avec Mina combien de billes elle te donne en échange.',
        'Dire merci après l’échange.',
      ],
      reflectionPrompt: 'Explique avec tes mots comment tu fais cet échange avec Mina :',
    },
    passageExamQuestions: [
      {
        question: 'Combien font 5 doigts d’une main + 3 doigts de l’autre main ?',
        options: ['8 doigts', '5 doigts', '3 doigts', '10 doigts'],
        correctIndex: 0,
        explanation: '5, puis 6, 7, 8 : cela fait 8 doigts.',
      },
      {
        question: 'Quelle lettre est au début du mot AMI ?',
        options: ['A', 'M', 'I', 'O'],
        correctIndex: 0,
        explanation: 'AMI commence par la voyelle A.',
      },
      {
        question: 'Dans le jeu du troc, que fait-on ?',
        options: [
          'On échange un objet contre un autre en restant honnête',
          'On prend sans rien donner',
          'On cache tout sous la table',
          'On ne parle à personne',
        ],
        correctIndex: 0,
        explanation: 'Le troc est un échange juste entre deux personnes.',
      },
      {
        question: 'Parmi : pomme, banane, mangue, chaise — quel est l’intrus ?',
        options: ['La chaise', 'La pomme', 'La banane', 'La mangue'],
        correctIndex: 0,
        explanation: 'La chaise n’est pas un fruit.',
      },
    ],
  },
  {
    id: 'stage_m3',
    order: 3,
    title: '3e Année Maternelle (Grande Section)',
    subtitle: 'Compter jusqu’à 20, premières syllabes, géométrie, sciences et découvrir la monnaie',
    category: 'maternelle',
    ageLabel: '5 ans',
    nextAge: 6,
    years: '5 ans · Grande Section',
    image: IMG_MATERNELLE,
    teacherTitle: 'Maîtresse Clarisse · Grande Section AEHS',
    totalHours: 38,
    description:
      'Dernière année avant l’école primaire ! À 5 ans, tu comptes jusqu’à 20, lis les premières syllabes, découvres la géométrie simple, les expériences de la matière, le civisme et le rôle de la monnaie.',
    milestoneTitle: 'Diplôme de Fin de Maternelle',
    courses: [
      {
        id: 'm3_compter20',
        name: 'Compter jusqu’à 20 & Petits Ajouts',
        code: 'MAT3-01',
        totalHours: 7,
        skillDomain: 'logique',
        description: 'Maîtriser les nombres de 1 à 20 et faire de petites additions et retraits avec des jetons.',
        simType: 'counting',
        keyTopics: ['Nombres jusqu’à 20', 'Ajouter (+)', 'Enlever (-)'],
        sessions: [
          {
            id: 'm3_c1_s1',
            title: 'Séance 1 : De 11 à 20 pas à pas',
            durationHours: 2.5,
            objective: 'Compter de 10 à 20 sans hésiter.',
            lessonBody:
              'Après 10, on continue : 11, 12, 13, 14, 15, 16, 17, 18, 19, 20 ! C’est comme avoir deux paquets de 10 jetons.',
            concreteExample:
              '10 bâtonnets attachés ensemble + 4 bâtonnets à côté font 14 bâtonnets.',
            checkQuestion: 'Combien font un paquet de 10 bonbons et 2 bonbons à côté ?',
            checkOptions: ['12 bonbons', '8 bonbons', '20 bonbons', '10 bonbons'],
            correctIndex: 0,
            checkExplanation: '10 plus 2 font 12.',
          },
          {
            id: 'm3_c1_s2',
            title: 'Séance 2 : Ajouter deux petits groupes',
            durationHours: 2.5,
            objective: 'Additionner deux nombres jusqu’à 10.',
            lessonBody:
              'Quand on met ensemble deux groupes d’objets, le total grandit. On utilise le signe plus (+) qui veut dire et encore.',
            concreteExample: '3 billes bleues + 2 billes vertes = 5 billes en tout.',
            checkQuestion: 'Si tu as 4 crayons et qu’on t’en donne 3, combien en as-tu maintenant ?',
            checkOptions: ['7 crayons', '1 crayon', '6 crayons', '8 crayons'],
            correctIndex: 0,
            checkExplanation: '4 + 3 = 7 crayons.',
          },
          {
            id: 'm3_c1_s3',
            title: 'Séance 3 : Enlever quand on donne ou mange',
            durationHours: 2,
            objective: 'Faire une petite soustraction concrète.',
            lessonBody:
              'Quand on retire des objets d’un groupe, il en reste moins. On utilise le signe moins (-) qui veut dire en moins.',
            concreteExample:
              'Tu avais 6 gâteaux et tu en as partagé 2. Il t’en reste 4 gâteaux.',
            checkQuestion: 'Il y a 8 oiseaux sur une branche, 3 s’envolent. Combien en reste-t-il ?',
            checkOptions: ['5 oiseaux', '11 oiseaux', '3 oiseaux', '6 oiseaux'],
            correctIndex: 0,
            checkExplanation: '8 - 3 = 5 oiseaux restants.',
          },
        ],
        quizQuestions: [
          {
            question: 'Combien font 5 + 4 ?',
            options: ['9', '7', '10', '6'],
            correctIndex: 0,
            explanation: '5 plus 4 font 9.',
          },
        ],
      },
      {
        id: 'm3_syllabes',
        name: 'Mes Premières Syllabes & Petits Mots',
        code: 'MAT3-02',
        totalHours: 7,
        skillDomain: 'langage',
        description: 'Marier une consonne et une voyelle (MA, PA, BA) pour lire ses premiers mots.',
        simType: 'reading',
        keyTopics: ['Syllabes simples', 'Mots courts', 'Écriture'],
        sessions: [
          {
            id: 'm3_c2_s1',
            title: 'Séance 1 : Marier les lettres (MA, PA, BA, LA)',
            durationHours: 2.5,
            objective: 'Lire des syllabes simples à deux lettres.',
            lessonBody:
              'Quand la lettre M donne la main à la lettre A, cela fait le son MA. Quand P donne la main à O, cela fait PO.',
            concreteExample: 'MA + MA = MAMA. PA + PA = PAPA. BO + BO = BOBO.',
            checkQuestion: 'Que lit-on quand B donne la main à A ?',
            checkOptions: ['BA', 'AB', 'BI', 'BO'],
            correctIndex: 0,
            checkExplanation: 'B suivi de A se lit BA.',
          },
          {
            id: 'm3_c2_s2',
            title: 'Séance 2 : Lire un mot de deux syllabes',
            durationHours: 2.5,
            objective: 'Assembler deux syllabes pour comprendre un mot.',
            lessonBody:
              'En collant deux syllabes l’une après l’autre, on lit déjà de vrais mots : BO-BO, DO-DO, TO-MA-TE, BA-NA-NE.',
            concreteExample: 'Sur une étiquette au marché, tu peux déjà reconnaître BA-NA-NE.',
            checkQuestion: 'Quel mot obtient-on avec les syllabes DO et DO ?',
            checkOptions: ['DODO', 'BABA', 'MAMA', 'LALA'],
            correctIndex: 0,
            checkExplanation: 'DO + DO = DODO !',
          },
          {
            id: 'm3_c2_s3',
            title: 'Séance 3 : Comprendre une petite consigne écrite',
            durationHours: 2,
            objective: 'Lire deux mots simples et agir.',
            lessonBody:
              'Savoir lire permet de comprendre les pancartes de l’école, le nom de son cahier et les petites histoires illustrées.',
            concreteExample:
              'Quand tu vois ton prénom écrit sur une étiquette, tu sais que c’est ta place.',
            checkQuestion: 'À quoi sert de savoir lire avant d’entrer à l’école primaire ?',
            checkOptions: [
              'À comprendre les livres, les cahiers et les panneaux autour de soi',
              'À oublier comment parler',
              'À fermer les yeux',
              'À ne rien faire',
            ],
            correctIndex: 0,
            checkExplanation: 'La lecture ouvre la porte de tous les livres et du primaire.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quelles syllabes forment le mot PAPA ?',
            options: ['PA + PA', 'MA + MA', 'PI + PI', 'PO + PA'],
            correctIndex: 0,
            explanation: 'PA suivi de PA forme le mot PAPA.',
          },
        ],
      },
      {
        id: 'm3_monnaie',
        name: 'À quoi sert la Monnaie au Quotidien ?',
        code: 'MAT3-03',
        totalHours: 6,
        skillDomain: 'economie',
        description: 'Comprendre pourquoi on utilise des pièces et billets pour acheter du pain.',
        simType: 'pocket_money',
        keyTopics: ['Pourquoi l’argent existe', 'Acheter du pain', 'Choisir un goûter'],
        sessions: [
          {
            id: 'm3_c3_s1',
            title: 'Séance 1 : Du troc aux pièces de monnaie',
            durationHours: 2,
            objective: 'Comprendre pourquoi le boulanger accepte la monnaie.',
            lessonBody:
              'Avant, on échangeait des objets. Mais si le boulanger n’a pas besoin de tes billes, comment acheter du pain ? On utilise donc la monnaie que tout le monde accepte.',
            concreteExample:
              'Avec de la monnaie, maman achète du pain chez le boulanger, puis le boulanger utilise ce même argent pour acheter du sucre.',
            checkQuestion: 'Pourquoi le vendeur de pain accepte-t-il l’argent ?',
            checkOptions: [
              'Parce qu’il pourra l’utiliser ensuite pour acheter autre chose',
              'Parce qu’il le mange',
              'Parce qu’il le jette',
              'Parce qu’il n’aime pas le pain',
            ],
            correctIndex: 0,
            checkExplanation: 'La monnaie permet à chacun d’acheter ce dont il a besoin facilement.',
          },
          {
            id: 'm3_c3_s2',
            title: 'Séance 2 : L’argent vient du travail',
            durationHours: 2,
            objective: 'Comprendre que les parents gagnent leur revenu en travaillant.',
            lessonBody:
              'Pour gagner de l’argent, les parents travaillent : ils fabriquent, vendent, soignent ou enseignent. C’est pour cela qu’on respecte les affaires achetées.',
            concreteExample: 'Finir son repas et prendre soin de son cartable aide toute la famille.',
            checkQuestion: 'D’où vient l’argent qui sert à acheter la nourriture et les cahiers ?',
            checkOptions: [
              'Du travail des adultes',
              'Il tombe du ciel quand il pleut',
              'On le trouve sous les feuilles',
              'On l’invente en jouant',
            ],
            correctIndex: 0,
            checkExplanation: 'L’argent se gagne grâce au travail utile.',
          },
          {
            id: 'm3_c3_s3',
            title: 'Séance 3 : Choisir un seul achat raisonnable',
            durationHours: 2,
            objective: 'Apprendre à choisir quand on ne peut pas tout prendre.',
            lessonBody:
              'Dans une boutique, il y a beaucoup de choses. Quand on a une petite somme pour un goûter, on choisit un article que l’on aime vraiment.',
            concreteExample:
              'Tu peux choisir entre une brioche ou un jus de fruit si ton porte-monnaie est petit.',
            checkQuestion: 'Que fais-tu si tu as assez pour un seul goûter dans le magasin ?',
            checkOptions: [
              'Je choisis calmement un seul goûter',
              'Je prends dix boîtes et je pars en courant',
              'Je pleure par terre',
              'Je casse l’étagère',
            ],
            correctIndex: 0,
            checkExplanation: 'Savoir choisir calmement est une grande qualité !',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi a-t-on inventé la monnaie après le troc ?',
            options: [
              'Pour pouvoir acheter facilement ce dont on a besoin chez n’importe quel vendeur',
              'Pour ne plus travailler',
              'Pour jouer aux billes',
              'Pour cacher les jouets',
            ],
            correctIndex: 0,
            explanation: 'La monnaie simplifie tous les échanges.',
          },
        ],
      },
      {
        id: 'm3_geometrie_eveil',
        name: 'Triangle, Rectangle, Cube & Constructions',
        code: 'MAT3-04',
        totalHours: 4,
        skillDomain: 'logique',
        description: 'Compter les côtés et sommets des figures simples et bâtir des modèles équilibrés.',
        simType: 'sensory',
        keyTopics: ['Triangle (3 côtés)', 'Rectangle (4 côtés)', 'Cube en 3D'],
        sessions: [
          {
            id: 'm3_c4_s1',
            title: 'Séance 1 : Le triangle (3 pointes) et le rectangle (porte)',
            durationHours: 2,
            objective: 'Distinguer triangle, carré et rectangle.',
            lessonBody:
              'Le triangle a exactement 3 côtés et 3 sommets pointus comme le toit d’une maison. Le carré a 4 côtés égaux. Le rectangle a aussi 4 côtés, mais deux grands côtés et deux petits côtés, comme une porte ou un cahier.',
            concreteExample:
              'Un panneau de signalisation triangulaire a 3 sommets ; une feuille A4 est un rectangle.',
            checkQuestion: 'Combien de côtés possède un triangle ?',
            checkOptions: ['3 côtés', '4 côtés', '5 côtés', '2 côtés'],
            correctIndex: 0,
            checkExplanation: 'Tri-angle signifie 3 angles et 3 côtés.',
          },
          {
            id: 'm3_c4_s2',
            title: 'Séance 2 : Solides qui roulent ou qui s’empilent',
            durationHours: 2,
            objective: 'Différencier sphère (balle) et cube (dé à jouer).',
            lessonBody:
              'Si on essaie d’empiler deux ballons ronds l’un sur l’autre, celui du haut glisse ! Avec des cubes plats sur toutes leurs faces, on peut construire une haute tour solide.',
            concreteExample:
              'Une boîte à chaussures a des faces plates qui tiennent bien sur une étagère.',
            checkQuestion: 'Pourquoi utilise-t-on des briques ou des cubes plats pour bâtir un mur ?',
            checkOptions: [
              'Parce que leurs faces plates restent stables les unes sur les autres',
              'Parce qu’ils roulent tout seuls',
              'Parce qu’ils fondent au soleil',
              'Parce qu’ils n’ont aucun coin',
            ],
            correctIndex: 0,
            checkExplanation: 'Les faces planes assurent l’équilibre d’une construction.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quelle figure a 4 côtés : deux longs et deux plus courts ?',
            options: ['Le rectangle', 'Le rond', 'Le triangle', 'Le point'],
            correctIndex: 0,
            explanation: 'Le rectangle a deux paires de côtés de longueurs différentes.',
          },
        ],
      },
      {
        id: 'm3_civisme_securite',
        name: 'Sécurité, Respect & Vie en Groupe',
        code: 'MAT3-05',
        totalHours: 4,
        skillDomain: 'social',
        description: 'Connaître les règles simples de sécurité (route, maison) et respecter les camarades.',
        simType: 'general',
        keyTopics: ['Traverser prudemment', 'Respect mutuel', 'Règles de classe'],
        sessions: [
          {
            id: 'm3_c5_s1',
            title: 'Séance 1 : Traverser la rue avec un adulte et regarder des deux côtés',
            durationHours: 2,
            objective: 'Acquérir les premiers réflexes de prudence routière.',
            lessonBody:
              'Une voiture ou une moto roule très vite : on ne traverse jamais la route tout seul en courant. On tient la main d’un adulte, on regarde à gauche, puis à droite, puis encore à gauche avant de passer sur le passage piéton.',
            concreteExample:
              'Si le ballon roule sur la chaussée, on s’arrête au bord du trottoir et on appelle un adulte.',
            checkQuestion: 'Que fais-tu si ton ballon roule sur la route où passent les voitures ?',
            checkOptions: [
              'Je m’arrête au bord et je demande l’aide d’un adulte',
              'Je cours sans regarder sur la route',
              'Je ferme les yeux en marchant',
              'Je m’assoie au milieu de la rue',
            ],
            correctIndex: 0,
            checkExplanation: 'La vie et la sécurité passent toujours avant un jouet.',
          },
          {
            id: 'm3_c5_s2',
            title: 'Séance 2 : Écouter sans moquerie et aider un nouvel élève',
            durationHours: 2,
            objective: 'Cultiver l’empathie et l’esprit d’équipe dès la maternelle.',
            lessonBody:
              'Quand un camarade fait une erreur en répondant, personne ne rit de lui : tout le monde apprend pas à pas. Si un enfant tombe ou arrive pour la première fois, on l’aide avec gentillesse.',
            concreteExample:
              'Montrer où est le porte-manteau à un nouvel élève le met tout de suite en confiance.',
            checkQuestion: 'Si un camarade se trompe en comptant devant la classe, comment réagir ?',
            checkOptions: [
              'L’encourager gentiment pour qu’il essaie encore',
              'Se moquer de lui fort',
              'Cacher son cahier',
              'Refuser de jouer avec lui',
            ],
            correctIndex: 0,
            checkExplanation: 'On progresse tous plus vite dans une classe bienveillante.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pour traverser une rue en sécurité à 5 ans, il faut :',
            options: [
              'Tenir la main d’un adulte et regarder bien des deux côtés',
              'Courir très vite seul',
              'Regarder uniquement ses chaussures',
              'Pousser ses amis',
            ],
            correctIndex: 0,
            explanation: 'La prudence avec un adulte protège toujours les enfants.',
          },
        ],
      },
      {
        id: 'm3_sciences_sensorielles',
        name: 'Flotte ou Coule ? Chaud, Froid & Cinq Sens',
        code: 'MAT3-06',
        totalHours: 4,
        skillDomain: 'logique',
        description: 'Initier l’esprit scientifique par des expériences simples : flotter, couler, fondre, cinq sens.',
        simType: 'sensory',
        keyTopics: ['Flotte ou coule', 'Cinq sens', 'Glace et eau'],
        sessions: [
          {
            id: 'm3_c6_s1',
            title: 'Séance 1 : Qu’est-ce qui flotte et qu’est-ce qui coule ?',
            durationHours: 2,
            objective: 'Prédire puis observer le comportement des objets dans l’eau.',
            lessonBody:
              'Dans une bassine d’eau, un petit morceau de bois ou un bouchon en plastique reste en haut : il flotte. Une grosse pierre ou une clé en métal descend tout au fond : elle coule.',
            concreteExample:
              'Un grand bateau flotte parce que sa forme creuse contient beaucoup d’air.',
            checkQuestion: 'Si tu déposes doucement un caillou lourd dans un seau d’eau, que fait-il ?',
            checkOptions: ['Il coule tout au fond', 'Il vole dans les airs', 'Il disparaît en sucre', 'Il rebondit vers le soleil'],
            correctIndex: 0,
            checkExplanation: 'La pierre est plus dense que l’eau et coule au fond.',
          },
          {
            id: 'm3_c6_s2',
            title: 'Séance 2 : Les 5 sens pour explorer le monde',
            durationHours: 2,
            objective: 'Associer vue, ouïe, odorat, goût et toucher.',
            lessonBody:
              'Nos 5 sens travaillent ensemble comme de petits chercheurs : les yeux voient les couleurs, les oreilles entendent, le nez sent les parfums, la langue goûte (sucré/salé) et la peau touche (doux/rugueux).',
            concreteExample:
              'Avec les mains, je sais si une étoffe est douce ou si une pierre est froide.',
            checkQuestion: 'Quel sens te permet de reconnaître si un citron est acide ou si une mangue est sucrée ?',
            checkOptions: ['Le goût (avec la langue)', 'L’ouïe', 'La vue seule', 'Les cheveux'],
            correctIndex: 0,
            checkExplanation: 'La langue détecte le sucré, le salé, l’acide et l’amer.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’arrive-t-il à un glaçon si on le pose au soleil ?',
            options: [
              'Il fond et redevient de l’eau liquide',
              'Il devient une pierre dure',
              'Il grandit comme un arbre',
              'Il reste gelé pour toujours',
            ],
            correctIndex: 0,
            explanation: 'La chaleur fait fondre la glace en eau liquide.',
          },
        ],
      },
      {
        id: 'm3_raconter_ecouter',
        name: 'Écouter, Mémoriser & Raconter une Histoire',
        code: 'MAT3-07',
        totalHours: 3,
        skillDomain: 'langage',
        description: 'Mémoriser une courte comptine et raconter 3 images dans le bon ordre chronologique.',
        simType: 'reading',
        keyTopics: ['Vocabulaire riche', 'Ordre d’une histoire', 'Mémoire auditive'],
        sessions: [
          {
            id: 'm3_c7_s1',
            title: 'Séance 1 : Retrouver le début, le milieu et la fin en images',
            durationHours: 1.5,
            objective: 'Mettre 3 images d’action dans l’ordre logique.',
            lessonBody:
              'Image 1 : le garçon a un œuf entier. Image 2 : il casse l’œuf dans le bol. Image 3 : le bon gâteau sort du four. On ne peut jamais sortir le gâteau avant d’avoir préparé la pâte !',
            concreteExample:
              'Raconter sa matinée avec "D’abord… Ensuite… Enfin…" rend l’explication très claire.',
            checkQuestion: 'Quelle image vient en PREMIER pour faire un jus d’orange ?',
            checkOptions: [
              'Couper l’orange fraîche',
              'Boire le verre vide',
              'Laver le verre utilisé à la fin',
              'Ranger la cuisine après le goûter',
            ],
            correctIndex: 0,
            checkExplanation: 'On commence toujours par préparer et presser le fruit.',
          },
          {
            id: 'm3_c7_s2',
            title: 'Séance 2 : Expliquer pourquoi avec "Parce que"',
            durationHours: 1.5,
            objective: 'Formuler sa toute première explication causale.',
            lessonBody:
              'Un grand curieux ne dit pas seulement ce qui arrive, il explique pourquoi avec le mot magique PARCE QUE : "Je mets mon parapluie PARCE QU’il pleut."',
            concreteExample:
              '"Je range mes cahiers dans le sac PARCE QUE demain matin c’est jour d’école."',
            checkQuestion: 'Laquelle de ces phrases explique clairement une cause ?',
            checkOptions: [
              'Je bois de l’eau fraîche parce que j’ai beaucoup couru',
              'Eau bleue table',
              'Demain crayon',
              'Courir manger dormir',
            ],
            correctIndex: 0,
            checkExplanation: 'Le mot "parce que" relie l’action à sa raison.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel petit mot aide à expliquer la raison d’une chose ?',
            options: ['Parce que', 'Chaise', 'Bille', 'Jaune'],
            correctIndex: 0,
            explanation: '« Parce que » introduit une explication claire.',
          },
        ],
      },
      {
        id: 'm3_ecologie_epargne',
        name: 'Prendre Soin des Objets & Commencer ma Tirelire',
        code: 'MAT3-08',
        totalHours: 3,
        skillDomain: 'economie',
        description: 'Réparer ou ranger au lieu de casser, et comprendre pourquoi on garde quelques pièces de côté.',
        simType: 'pocket_money',
        keyTopics: ['Soins des biens', 'Première tirelire', 'Ne pas gaspiller'],
        sessions: [
          {
            id: 'm3_c8_s1',
            title: 'Séance 1 : Éviter le gaspillage à la maison et en classe',
            durationHours: 1.5,
            objective: 'Comprendre la valeur des cahiers, de la nourriture et de la lumière.',
            lessonBody:
              'On ne jette pas un morceau de pain qu’on peut finir ou garder proprement. Quand on sort d’une pièce claire où il n’y a plus personne, on éteint la lampe. Prendre soin des choses évite aux parents de payer deux fois.',
            concreteExample:
              'Remettre le capuchon sur le feutre l’empêche de sécher pendant des mois.',
            checkQuestion: 'Pourquoi remet-on toujours le bouchon sur son stylo feutre après avoir dessiné ?',
            checkOptions: [
              'Pour qu’il ne sèche pas et dure longtemps',
              'Pour qu’il ne fonctionne plus',
              'Pour salir la table',
              'Pour le perdre',
            ],
            correctIndex: 0,
            checkExplanation: 'Prendre soin de son matériel montre de la maturité.',
          },
          {
            id: 'm3_c8_s2',
            title: 'Séance 2 : Pourquoi garder une pièce dans une boîte (tirelire) ?',
            durationHours: 1.5,
            objective: 'Découvrir la patience pour un objectif choisi.',
            lessonBody:
              'Si tu dépenses tout de suite chaque petite pièce en bonbons, le soir il n’y a plus rien. Si tu glisses une pièce dans ta tirelire et une autre encore le lendemain, bientôt tu pourras t’offrir un beau livre illustré !',
            concreteExample:
              '1 pièce aujourd’hui + 1 pièce demain + 1 pièce vendredi = une belle réserve qui grandit.',
            checkQuestion: 'Que gagne l’enfant qui met régulièrement une pièce dans sa tirelire ?',
            checkOptions: [
              'Il rassemble assez pour s’acheter un plus bel objet plus tard',
              'Il perd toutes ses pièces',
              'Sa tirelire devient vide toute seule',
              'Il oublie comment compter',
            ],
            correctIndex: 0,
            checkExplanation: 'Épargner petit à petit permet de réaliser de plus beaux projets.',
          },
        ],
        quizQuestions: [
          {
            question: 'Que fait-on de la lumière quand tout le monde sort d’une salle ?',
            options: ['On l’éteint pour ne pas gaspiller l’électricité', 'On laisse tout allumé toute la nuit', 'On casse l’interrupteur', 'On ouvre le robinet'],
            correctIndex: 0,
            explanation: 'Économiser l’électricité et les affaires est un geste intelligent.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_m3',
      title: 'Atelier de la Petite Boulangerie de Classe',
      location: 'Grande Section · Maternelle',
      description: 'Compter jusqu’à 20, lire des étiquettes simples et acheter un petit pain.',
      situation:
        'Tu entres dans la petite boulangerie de la classe. Une étiquette affiche PAIN : 5 jetons et LAIT : 3 jetons. Tu as 10 jetons dans ta poche.',
      tasks: [
        'Lire le mot PAIN sur l’étiquette.',
        'Compter 5 jetons pour payer le pain.',
        'Calculer combien de jetons il te reste sur tes 10 jetons.',
      ],
      reflectionPrompt: 'Combien de jetons as-tu payés et combien t’en reste-t-il ?',
    },
    passageExamQuestions: [
      {
        question: 'Combien font 6 billes + 4 billes ?',
        options: ['10 billes', '8 billes', '12 billes', '2 billes'],
        correctIndex: 0,
        explanation: '6 + 4 = 10 billes.',
      },
      {
        question: 'Quel mot forment les syllabes BA + NA + NE ?',
        options: ['BANANE', 'TOMATE', 'SALADE', 'CAROTTE'],
        correctIndex: 0,
        explanation: 'BA-NA-NE forme le mot BANANE.',
      },
      {
        question: 'D’où vient l’argent que gagnent les parents ?',
        options: ['De leur travail', 'Des nuages', 'Des arbres', 'Des cailloux'],
        correctIndex: 0,
        explanation: 'Les adultes gagnent de l’argent en travaillant.',
      },
      {
        question: 'Combien de côtés a exactement un triangle ?',
        options: ['3 côtés', '4 côtés', '6 côtés', '1 côté'],
        correctIndex: 0,
        explanation: 'Un triangle possède 3 côtés et 3 sommets.',
      },
    ],
  },
];
