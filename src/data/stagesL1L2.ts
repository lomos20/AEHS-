import { AcademicStage, Course } from './curriculumTypes';

const IMG_UNIVERSITE = '/images/stage_universite_campus_1796920859652.jpg';

const L1_COURSES: Course[] = [
  // ================= L1 SEMESTRE 1 (8 cours) =================
  {
    id: 'l1_bureautique',
    name: 'Bureautique & Modélisation Excel d’Entreprise',
    code: 'L1-S1-BUR',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Tableurs financiers automatisés (RECHERCHEV/XLOOKUP, TCD), rapports de direction et mise en forme professionnelle.',
    simType: 'bureau_excel',
    keyTopics: ['Formules SI / SOMME.SI', 'Tableaux Croisés Dynamiques', 'Automatisation rapport'],
    practiceScenario: {
      roleTitle: 'Assistant Contrôle de Gestion — Tableau de Ventes',
      companyContext:
        'Dans votre classeur Excel, la plage B2:B10 contient les régions ("Kinshasa", "Lubumbashi") et C2:C10 les montants vendus. Vous voulez automatiser le total des ventes de Kinshasa sans filtrer à la main.',
      taskPrompt: 'Quelle formule dynamique calcule automatiquement la somme conditionnelle ?',
      inputType: 'choice',
      inputLabel: 'Formule Excel professionnelle',
      options: [
        '=SOMME.SI(B2:B10; "Kinshasa"; C2:C10)',
        '=SOMME(B2:C10)',
        '=MOYENNE(C2:C10)',
        '=NB(B2:B10)',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'SOMME.SI(plage_critère; critère; plage_somme) additionne uniquement les lignes répondant au critère "Kinshasa".',
    },
    sessions: [
      {
        id: 'l1_bur_s1',
        title: 'Séance 1 : Tableurs dynamiques, références absolues ($) et fonctions logiques',
        durationHours: 6,
        objective: 'Construire un modèle financier sans erreur de recopie.',
        lessonBody:
          'En entreprise, recopier une formule de taux de TVA ou de change sans verrouiller la cellule source ($B$1) détruit tout le tableau. Maîtriser $ ligne/colonne, SI(), SOMME.SI.ENS() et RECHERCHEX() transforme un classeur en outil de pilotage fiable.',
        concreteExample:
          'Calculer automatiquement les primes de 150 vendeurs avec =SI(C2>=1000000; C2*0,05; 0).',
        checkQuestion: 'Dans Excel, à quoi sert le signe $ dans la référence $B$2 ?',
        checkOptions: [
          'À figer la cellule B2 lors de la recopie vers le bas ou la droite',
          'À convertir automatiquement le montant en dollars américains',
          'À effacer la formule après calcul',
          'À protéger la feuille par mot de passe',
        ],
        correctIndex: 0,
        checkExplanation: 'La référence absolue $B$2 reste fixe quelle que soit la direction de recopie.',
      },
      {
        id: 'l1_bur_s2',
        title: 'Séance 2 : Tableaux Croisés Dynamiques (TCD) & Rapports Direction',
        durationHours: 6,
        objective: 'Synthétiser 50 000 lignes de ventes en 30 secondes pour le PDG.',
        lessonBody:
          'Un Tableau Croisé Dynamique regroupe instantanément un grand journal de ventes par mois, produit, région et marge sans altérer la base de données brute.',
        concreteExample:
          'Glisser "Produit" en lignes, "Trimestre" en colonnes et "Marge nette" en valeurs révèle immédiatement les 20 % d’articles qui génèrent 80 % du profit.',
        checkQuestion: 'Quel outil synthétise instantanément des milliers de transactions par catégorie sans modifier les données sources ?',
        checkOptions: [
          'Le Tableau Croisé Dynamique (TCD)',
          'La police en gras',
          'Le correcteur orthographique',
          'L’impression recto seul',
        ],
        correctIndex: 0,
        checkExplanation: 'Le TCD est l’outil roi d’analyse rapide dans les tableurs d’entreprise.',
      },
    ],
    quizQuestions: [
      {
        question: 'Pour compter uniquement les factures payées ("Payée") dans D2:D50, on utilise :',
        options: ['=NB.SI(D2:D50; "Payée")', '=SOMME(D2:D50)', '=MAX(D2:D50)', '=AUJOURDHUI()'],
        correctIndex: 0,
        explanation: 'NB.SI compte les cellules respectant un critère texte ou numérique.',
      },
    ],
  },
  {
    id: 'l1_analyse',
    name: 'Mathématiques Analyse',
    code: 'L1-S1-ANA',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Fonctions réelles, limites, dérivées et optimisation marginale des coûts et profits d’entreprise.',
    simType: 'math_analysis',
    keyTopics: ['Dérivées & Extremums', 'Coût marginal', 'Élasticité continue'],
    practiceScenario: {
      roleTitle: 'Analyste Quantitatif — Optimisation de Production',
      companyContext:
        'Le profit mensuel (en millions CDF) d’une usine en fonction de la quantité q (en milliers d’unités) est modélisé par P(q) = -2q² + 24q - 10.',
      taskPrompt: 'Pour quelle quantité q (en milliers d’unités) le profit P(q) atteint-il son maximum (dérivée P’(q) = 0) ?',
      inputType: 'number',
      inputLabel: 'Quantité optimale q',
      unit: 'milliers',
      expectedNumber: 6,
      tolerance: 0.1,
      stepByStepHint:
        'Calculez la dérivée P’(q) = -4q + 24. Posez P’(q) = 0 => 4q = 24 => q = 6.',
    },
    sessions: [
      {
        id: 'l1_ana_s1',
        title: 'Séance 1 : Dérivation et vitesse de variation en économie',
        durationHours: 6,
        objective: 'Relier la dérivée f’(x) au coût marginal et à la recette marginale.',
        lessonBody:
          'En gestion, la dérivée du Coût Total C(q) est le Coût Marginal Cm(q) = C’(q) : combien coûte la dernière unité produite. C’est l’outil mathématique exact pour décider s’il faut augmenter ou freiner la production.',
        concreteExample:
          'Si C(q) = q² + 10q + 50, alors C’(q) = 2q + 10. Pour q = 20, produire une unité de plus coûte environ 50.',
        checkQuestion: 'Quelle est la dérivée de f(q) = -3q² + 18q + 5 ?',
        checkOptions: ['f’(q) = -6q + 18', 'f’(q) = -3q + 18', 'f’(q) = 6q + 5', 'f’(q) = -6q²'],
        correctIndex: 0,
        checkExplanation: 'La dérivée de aq² est 2aq, donc -6q + 18.',
      },
      {
        id: 'l1_ana_s2',
        title: 'Séance 2 : Recherche d’extremums et maximisation du profit',
        durationHours: 6,
        objective: 'Trouver le point exact où Recette marginale = Coût marginal.',
        lessonBody:
          'Le profit P(q) = R(q) - C(q) est maximal là où sa dérivée s’annule (P’(q) = 0, soit R’(q) = C’(q)) et sa dérivée seconde est négative (P’’(q) < 0).',
        concreteExample:
          'Si P’(q) = -4q + 24 = 0, alors q = 6 maximise le profit puisque P’’(q) = -4 < 0.',
        checkQuestion: 'Une fonction concave P(q) atteint son maximum lorsque :',
        checkOptions: [
          'P’(q) = 0 et P’’(q) < 0',
          'P’(q) > 0 indéfiniment',
          'P(q) = 0',
          'q = 0 toujours',
        ],
        correctIndex: 0,
        checkExplanation: 'Annulation de la dérivée première et dérivée seconde négative garantissent un maximum local.',
      },
    ],
    quizQuestions: [
      {
        question: 'Si C(q) = 0,5q² + 4q + 100, quel est le coût marginal pour q = 10 ?',
        options: ['14', '54', '104', '10'],
        correctIndex: 0,
        explanation: 'C’(q) = q + 4 -> C’(10) = 10 + 4 = 14.',
      },
    ],
  },
  {
    id: 'l1_algebre',
    name: 'Mathématiques Algèbre',
    code: 'L1-S1-ALG',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Matrices, déterminants, systèmes d’équations linéaires et modèles d’allocation de ressources.',
    simType: 'math_analysis',
    keyTopics: ['Calcul matriciel', 'Systèmes linéaires', 'Déterminant 2×2'],
    practiceScenario: {
      roleTitle: 'Planificateur — Allocation Multi-Atelier',
      companyContext:
        'Deux produits A et B utilisent deux ressources : 2x + y = 14 heures d’usinage et x + y = 9 heures de finition (avec x = unités de A, y = unités de B).',
      taskPrompt: 'Résolvez le système pour trouver la quantité exacte x du produit A.',
      inputType: 'number',
      inputLabel: 'Quantité x du produit A',
      unit: 'unités',
      expectedNumber: 5,
      tolerance: 0.1,
      stepByStepHint:
        'Soustrayez la 2e équation de la 1re : (2x + y) - (x + y) = 14 - 9 => x = 5 (et y = 4).',
    },
    sessions: [
      {
        id: 'l1_alg_s1',
        title: 'Séance 1 : Matrices et tableaux entrée-sortie (Léontief)',
        durationHours: 6,
        objective: 'Organiser les flux multi-produits sous forme matricielle.',
        lessonBody:
          'Une matrice m×n rassemble en lignes et colonnes des coefficients techniques de production ou des prix de revient. Le produit matriciel A×X calcule instantanément les besoins en matières de 10 usines simultanément.',
        concreteExample:
          'Si une usine fabrique 3 modèles utilisant chacun 4 composants, une matrice 3×4 multiplie les quantités commandées pour donner le besoin exact d’achat.',
        checkQuestion: 'Pour multiplier une matrice A de taille (2×3) par une matrice B, B doit avoir :',
        checkOptions: ['3 lignes (taille 3×p)', '2 colonnes obligatoirement', 'Taille 5×5', 'Uniquement des zéros'],
        correctIndex: 0,
        checkExplanation: 'Le nombre de colonnes de A (3) doit égaler le nombre de lignes de B (3).',
      },
      {
        id: 'l1_alg_s2',
        title: 'Séance 2 : Déterminants et résolution de systèmes linéaires',
        durationHours: 6,
        objective: 'Savoir quand un système économique possède une solution unique.',
        lessonBody:
          'Un système carré A·X = B admet une solution unique si et seulement si le déterminant det(A) ≠ 0 (la matrice est inversible). Pour 2×2 [[a,b],[c,d]], det = ad - bc.',
        concreteExample:
          'Pour [[2,1],[1,1]], det = 2×1 - 1×1 = 1 ≠ 0 : le plan de production possède une solution unique.',
        checkQuestion: 'Quel est le déterminant de la matrice [[4, 2], [3, 5]] ?',
        checkOptions: ['14', '26', '2', '20'],
        correctIndex: 0,
        checkExplanation: 'det = (4 × 5) - (2 × 3) = 20 - 6 = 14.',
      },
    ],
    quizQuestions: [
      {
        question: 'Si det(A) = 0 pour une matrice carrée, le système A·X = B :',
        options: [
          'N’admet pas de solution unique (soit aucune, soit une infinité)',
          'Possède toujours exactement une solution',
          'A toujours X = 0',
          'Est forcément faux',
        ],
        correctIndex: 0,
        explanation: 'L’inversibilité exige det(A) ≠ 0.',
      },
    ],
  },
  {
    id: 'l1_droit_civil',
    name: 'Droit Civil et Constitutionnel',
    code: 'L1-S1-DRC',
    totalHours: 10,
    semester: 1,
    skillDomain: 'social',
    description: 'Personnalité juridique, obligations civiles, séparation des pouvoirs et Constitution.',
    simType: 'law_case',
    keyTopics: ['Personnes & Biens', 'Responsabilité civile', 'Séparation des pouvoirs'],
    practiceScenario: {
      roleTitle: 'Juriste Junior — Direction Juridique',
      companyContext:
        'Un véhicule de livraison de votre société endommage involontairement la vitrine d’un commerçant lors d’une manœuvre de votre chauffeur en mission.',
      taskPrompt: 'Sur quel fondement du droit civil l’entreprise doit-elle indemniser la victime ?',
      inputType: 'choice',
      inputLabel: 'Qualification juridique',
      options: [
        'La responsabilité civile du commettant du fait de son préposé (réparation intégrale du préjudice)',
        'Le droit constitutionnel parlementaire',
        'Aucune responsabilité car le dommage n’était pas intentionnel',
        'La dissolution immédiate de la société',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'En droit civil des obligations, tout fait causant dommage à autrui oblige à réparation, et l’employeur répond civilement des fautes commises par ses préposés en fonction.',
    },
    sessions: [
      {
        id: 'l1_drc_s1',
        title: 'Séance 1 : Personnes physiques/morales, patrimoine et responsabilité civile',
        durationHours: 5,
        objective: 'Distinguer responsabilité contractuelle et délictuelle.',
        lessonBody:
          'Le Droit Civil régit la personnalité juridique, la propriété et les obligations. Qui cause un préjudice par faute, négligence ou via ses préposés doit réparer (dommages-intérêts), indépendamment de toute infraction pénale.',
        concreteExample:
          'Faute + Dommage + Lien de causalité = obligation civile de réparation.',
        checkQuestion: 'Les 3 éléments cumulatifs de la responsabilité civile pour faute sont :',
        checkOptions: [
          'Une faute, un dommage certain et un lien de causalité entre les deux',
          'Une plainte sur les réseaux, une rumeur et une amende',
          'Un contrat de travail uniquement',
          'Un capital social élevé',
        ],
        correctIndex: 0,
        checkExplanation: 'Faute, préjudice et lien de causalité constituent le socle de la responsabilité civile.',
      },
      {
        id: 'l1_drc_s2',
        title: 'Séance 2 : Constitution, Hiérarchie des normes & État de Droit',
        durationHours: 5,
        objective: 'Maîtriser la séparation des pouvoirs (Exécutif, Législatif, Judiciaire).',
        lessonBody:
          'La Constitution est la norme suprême au sommet de la pyramide de Kelsen : aucune loi ou décret ne peut la violer. La séparation des pouvoirs empêche l’arbitraire et protège les libertés et les droits économiques des citoyens.',
        concreteExample:
          'Un règlement ministériel contraire à une loi ou à la Constitution peut être annulé par le juge compétent.',
        checkQuestion: 'Dans la hiérarchie des normes d’un État de droit, quelle règle prime sur toutes les autres lois internes ?',
        checkOptions: ['La Constitution', 'Un arrêté communal', 'Une note de service interne', 'Un règlement intérieur'],
        correctIndex: 0,
        checkExplanation: 'La Constitution est la loi fondamentale suprême.',
      },
    ],
    quizQuestions: [
      {
        question: 'Quel pouvoir a pour mission constitutionnelle de voter les lois et contrôler le gouvernement ?',
        options: ['Le Pouvoir Législatif (Parlement)', 'Le Pouvoir Judiciaire seul', 'La Chambre de commerce', 'Le Conseil d’administration'],
        correctIndex: 0,
        explanation: 'Le Parlement légifère et contrôle l’action exécutive.',
      },
    ],
  },
  {
    id: 'l1_tcoe',
    name: 'TCOE (Technique de Communication Orale et Écrite)',
    code: 'L1-S1-TCO',
    totalHours: 10,
    semester: 1,
    skillDomain: 'langage',
    description: 'Notes de synthèse administratives, prise de parole d’autorité, écoute active et communication de crise.',
    simType: 'reading',
    keyTopics: ['Note de synthèse', 'Art oratoire', 'Compte rendu exécutif'],
    practiceScenario: {
      roleTitle: 'Attaché de Direction — Communication Exécutive',
      companyContext:
        'Un client stratégique menace de résilier son contrat suite à un retard de livraison de 48 heures. Vous devez lui écrire une réponse professionnelle.',
      taskPrompt: 'Quelle structure TCOE restaure immédiatement la confiance ?',
      inputType: 'choice',
      inputLabel: 'Stratégie de communication',
      options: [
        'Accuser réception avec faits précis, assumer la responsabilité sans détour et annoncer la solution datée + geste compensatoire',
        'Blâmer le client et nier le retard',
        'Ne jamais répondre en espérant qu’il oublie',
        'Envoyer un long texte de 4 pages sans date de livraison',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'La communication professionnelle efficace est factuelle, responsable, orientée solution et respecte les délais annoncés.',
    },
    sessions: [
      {
        id: 'l1_tco_s1',
        title: 'Séance 1 : Rédiger une note de synthèse et un courrier d’affaires',
        durationHours: 5,
        objective: 'Aller à l’essentiel en 1 page structurée pour un décideur.',
        lessonBody:
          'Un dirigeant lit d’abord l’Objet, le Constat chiffré, les Options d’action et la Recommandation finale. La règle des 3C (Clair, Concis, Courtois) élimine tout verbiage inutile.',
        concreteExample:
          'Remplacer 20 lignes d’excuses vagues par : "Objet : Livraison n°412 — Expédition confirmée demain 10h00 via transporteur express."',
        checkQuestion: 'Quel défaut nuit le plus à une note destinée à un directeur général ?',
        checkOptions: [
          'L’absence de conclusion décisionnelle claire après de longs paragraphes flous',
          'Une structure claire avec objet et chiffres précis',
          'Des phrases courtes et courtoises',
          'Des recommandations datées',
        ],
        correctIndex: 0,
        checkExplanation: 'Un décideur attend une synthèse actionnable immédiatement.',
      },
      {
        id: 'l1_tco_s2',
        title: 'Séance 2 : Éloquence, posture physique et gestion des objections',
        durationHours: 5,
        objective: 'Convaincre devant une assemblée sans lire ses notes.',
        lessonBody:
          'À l’oral, 3 piliers portent votre message : la maîtrise du souffle et du débit (pauses stratégiques), le regard circulaire adressé à tout l’auditoire, et la méthode "Accueillir — Reformuler — Répondre par la preuve" face aux questions difficiles.',
        concreteExample:
          'Silence d’une seconde avant un chiffre clé capte instantanément toute la salle.',
        checkQuestion: 'Face à une question critique en public, la méthode professionnelle consiste à :',
        checkOptions: [
          'Écouter jusqu’au bout, reformuler brièvement et répondre avec faits et sérénité',
          'S’énerver contre l’intervenant',
          'Parler de plus en plus vite sans écouter',
          'Quitter la salle',
        ],
        correctIndex: 0,
        checkExplanation: 'Le sang-froid et la reformulation prouvent votre maîtrise.',
      },
    ],
    quizQuestions: [
      {
        question: 'La règle des 3C en rédaction professionnelle signifie :',
        options: ['Clair, Concis, Courtois', 'Compliqué, Caché, Confus', 'Court, Cinglant, Critique', 'Circulaire, Copié, Coloré'],
        correctIndex: 0,
        explanation: 'Clarté, concision et courtoisie maximisent l’impact d’un écrit.',
      },
    ],
  },
  {
    id: 'l1_anglais',
    name: 'Anglais Professionnel I',
    code: 'L1-S1-ANG',
    totalHours: 10,
    semester: 1,
    skillDomain: 'langage',
    description: 'Vocabulaire fondamental de l’entreprise, présentation personnelle, emails professionnels et lecture de rapports.',
    simType: 'reading',
    keyTopics: ['Company vocabulary', 'Formal emails', 'Financial terms'],
    practiceScenario: {
      roleTitle: 'Junior Officer — International Desk',
      companyContext:
        'Un partenaire anglophone vous demande par email de lui envoyer le relevé de chiffre d’affaires et le bilan avant vendredi.',
      taskPrompt: 'Quelle traduction correspond exactement à "Chiffre d’affaires" et "Bilan" en anglais financier ?',
      inputType: 'choice',
      inputLabel: 'Terminologie anglaise correcte',
      options: [
        'Revenue (or Turnover) & Balance Sheet',
        'Number of business & White paper',
        'Salary & Shopping list',
        'Tax rate & Invoice book',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'En anglais des affaires : Chiffre d’affaires = Revenue / Turnover ; Bilan = Balance Sheet ; Compte de résultat = Income Statement.',
    },
    sessions: [
      {
        id: 'l1_ang_s1',
        title: 'Séance 1 : Essential Business & Financial Vocabulary',
        durationHours: 5,
        objective: 'Maîtriser 30 termes clés d’entreprise en anglais.',
        lessonBody:
          'Dans l’économie mondiale, lire un rapport en anglais est indispensable : Assets (Actif), Liabilities (Passif/Dettes), Equity (Fonds propres), Cash Flow (Flux de trésorerie), Profit Margin (Marge bénéficiaire), Supplier (Fournisseur).',
        concreteExample:
          '"Our company increased revenue by 18% while reducing operating costs."',
        checkQuestion: 'Que signifie "Liabilities" sur un Balance Sheet ?',
        checkOptions: ['Les dettes et engagements (Passif)', 'Les ventes au comptant', 'Les immobilisations', 'Les clients fidèles'],
        correctIndex: 0,
        checkExplanation: 'Assets = Actif, Liabilities = Dettes/Passif exigible, Equity = Capitaux propres.',
      },
      {
        id: 'l1_ang_s2',
        title: 'Séance 2 : Writing Clear Business Emails & Introductions',
        durationHours: 5,
        objective: 'Rédiger un email formel et répondre poliment à un partenaire.',
        lessonBody:
          'Formules standard : "Dear Mr./Ms...", "Please find attached the requested report...", "Should you require further details...", "Best regards". Jamais d’abréviations familières dans un premier contact officiel.',
        concreteExample:
          '"Please find attached our Q1 financial summary for your review."',
        checkQuestion: 'Quelle formule convient le mieux pour annoncer une pièce jointe dans un email formel ?',
        checkOptions: [
          'Please find attached...',
          'Look at the file bro...',
          'Here is maybe something...',
          'Check it fast...',
        ],
        correctIndex: 0,
        checkExplanation: '"Please find attached..." est la norme professionnelle universelle.',
      },
    ],
    quizQuestions: [
      {
        question: 'Comment dit-on "Flux de trésorerie" en anglais financier ?',
        options: ['Cash Flow', 'Money Box', 'Bank Paper', 'Price List'],
        correctIndex: 0,
        explanation: 'Cash Flow désigne les flux d’encaissements et décaissements.',
      },
    ],
  },
  {
    id: 'l1_educit',
    name: 'Éducit (Éducation à la Citoyenneté & Éthique)',
    code: 'L1-S1-EDU',
    totalHours: 10,
    semester: 1,
    skillDomain: 'social',
    description: 'Civisme fiscal, intégrité dans les affaires et les institutions, lutte contre la corruption et bien commun.',
    simType: 'law_case',
    keyTopics: ['Intégrité publique & privée', 'Civisme fiscal', 'Responsabilité sociétale'],
    practiceScenario: {
      roleTitle: 'Responsable Conformité — Appel d’Offres',
      companyContext:
        'Un agent vous propose discrètement de remporter un marché public contre une commission occulte de 10 % versée sur un compte privé.',
      taskPrompt: 'Quelle est la seule réponse éthique et juridiquement sûre ?',
      inputType: 'choice',
      inputLabel: 'Décision d’éthique citoyenne',
      options: [
        'Refuser catégoriquement tout pot-de-vin, documenter le refus et concourir uniquement sur la qualité technique et le prix transparent',
        'Accepter en cachant la facture dans les frais de transport',
        'Négocier pour réduire le pot-de-vin à 5 %',
        'Payer en espèces sans reçu',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'La corruption détruit la concurrence loyale, expose l’entreprise aux poursuites pénales et ruine les infrastructures publiques.',
    },
    sessions: [
      {
        id: 'l1_edu_s1',
        title: 'Séance 1 : Éthique des affaires, intégrité et bien commun',
        durationHours: 5,
        objective: 'Comprendre que l’éthique est un avantage compétitif durable.',
        lessonBody:
          'Une société bâtie sur la corruption finit par ruiner ses routes, ses hôpitaux et la confiance des investisseurs. Un entrepreneur ou politicien intègre gagne la confiance à long terme des partenaires sérieux et des citoyens.',
        concreteExample:
          'Les entreprises dotées d’une charte anti-corruption vérifiée accèdent aux financements internationaux à taux préférentiels.',
        checkQuestion: 'Pourquoi le civisme fiscal honnête profite-t-il aussi aux entrepreneurs honnêtes ?',
        checkOptions: [
          'Il assure une concurrence loyale et finance les infrastructures nécessaires aux entreprises',
          'Il favorise uniquement le marché noir',
          'Il supprime l’électricité publique',
          'Il bloque l’accès aux banques',
        ],
        correctIndex: 0,
        checkExplanation: 'Des règles égales pour tous et des services publics fonctionnels protègent les bâtisseurs.',
      },
      {
        id: 'l1_edu_s2',
        title: 'Séance 2 : Droits, devoirs citoyens et gouvernance transparente',
        durationHours: 5,
        objective: 'Articuler exigence morale personnelle et responsabilité collective.',
        lessonBody:
          'La citoyenneté active unit le respect de la loi, le paiement juste de sa contribution, la participation informée à la vie publique et la défense de l’intérêt général.',
        concreteExample:
          'Respecter le contrat de travail et les normes environnementales renforce la légitimité sociale de l’entreprise.',
        checkQuestion: 'La Responsabilité Sociétale des Entreprises (RSE) consiste à :',
        checkOptions: [
          'Intégrer l’impact social, éthique et environnemental au cœur du modèle économique',
          'Éviter toute déclaration fiscale',
          'Ignorer la sécurité des travailleurs',
          'Polluer sans contrainte',
        ],
        correctIndex: 0,
        checkExplanation: 'La RSE relie performance économique, justice sociale et respect environnemental.',
      },
    ],
    quizQuestions: [
      {
        question: 'Quel pilier protège durablement la réputation d’un futur dirigeant ou homme d’État ?',
        options: [
          'La cohérence entre ses actes, la transparence financière et le respect de la loi',
          'L’opacité totale des comptes',
          'Le mépris des contrats',
          'Les promesses sans suivi',
        ],
        correctIndex: 0,
        explanation: 'La confiance publique et économique repose sur l’intégrité vérifiable.',
      },
    ],
  },
  {
    id: 'l1_statistique',
    name: 'Statistique Descriptive',
    code: 'L1-S1-STA',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Moyenne, médiane, mode, écart-type, indices des prix et lecture critique de distributions.',
    simType: 'survey_stats',
    keyTopics: ['Moyenne vs Médiane', 'Variance & Écart-type', 'Indices économiques'],
    practiceScenario: {
      roleTitle: 'Analyste Données — Enquête Salariale',
      companyContext:
        'Dans une petite équipe de 5 personnes, les salaires mensuels (en USD) sont : 300 ; 350 ; 400 ; 450 ; 3 500.',
      taskPrompt: 'Quel est le salaire MÉDIAN exact de cette équipe (beaucoup plus représentatif que la moyenne) ?',
      inputType: 'number',
      inputLabel: 'Salaire médian (USD)',
      unit: 'USD',
      expectedNumber: 400,
      tolerance: 1,
      stepByStepHint:
        'Rangez la série dans l’ordre croissant : [300, 350, 400, 450, 3500]. La valeur centrale (3e sur 5) est 400 USD (alors que la moyenne vaut 1000 !).',
    },
    sessions: [
      {
        id: 'l1_sta_s1',
        title: 'Séance 1 : Indicateurs de tendance centrale — Moyenne, Médiane et Mode',
        durationHours: 6,
        objective: 'Choisir le bon indicateur face aux valeurs extrêmes.',
        lessonBody:
          'La moyenne arithmétique est très sensible aux valeurs extrêmes (un seul très haut revenu tire la moyenne vers le haut). La médiane partage la population ordonnée en deux moitiés égales (50 % en dessous, 50 % au-dessus).',
        concreteExample:
          'Pour analyser le pouvoir d’achat d’une ville, la médiane révèle la réalité du citoyen typique mieux que la moyenne.',
        checkQuestion: 'Dans la série ordonnée [10, 12, 14, 18, 96], quelle est la médiane ?',
        checkOptions: ['14', '30', '18', '12'],
        correctIndex: 0,
        checkExplanation: '14 est la valeur centrale (2 valeurs avant, 2 valeurs après).',
      },
      {
        id: 'l1_sta_s2',
        title: 'Séance 2 : Dispersion (Variance, Écart-type) et Indices',
        durationHours: 6,
        objective: 'Mesurer la régularité ou la volatilité des ventes.',
        lessonBody:
          'Deux produits peuvent avoir la même moyenne de vente de 100 unités/mois, mais l’un varie entre 95 et 105 (faible écart-type, prévisible) et l’autre entre 10 et 190 (fort écart-type, risque élevé de rupture ou surstock).',
        concreteExample:
          'Plus l’écart-type d’un stock est élevé, plus le stock de sécurité nécessaire augmente.',
        checkQuestion: 'Un écart-type proche de zéro sur des délais de livraison signifie que :',
        checkOptions: [
          'Les livraisons sont très régulières et regroupées autour de la moyenne',
          'Les retards sont totalement imprévisibles',
          'Aucune livraison n’a eu lieu',
          'La moyenne est nulle',
        ],
        correctIndex: 0,
        checkExplanation: 'Un faible écart-type indique une faible dispersion et une grande régularité.',
      },
    ],
    quizQuestions: [
      {
        question: 'Quel indicateur reste stable lorsqu’une valeur aberrante très élevée est ajoutée à la série ?',
        options: ['La médiane', 'La moyenne arithmétique', 'L’étendue (max - min)', 'La somme totale'],
        correctIndex: 0,
        explanation: 'La médiane est robuste face aux valeurs extrêmes.',
      },
    ],
  },

  // ================= L1 SEMESTRE 2 (7 cours) =================
  {
    id: 'l1_math_fin',
    name: 'Mathématiques Financières',
    code: 'L1-S2-MFI',
    totalHours: 14,
    semester: 2,
    skillDomain: 'logique',
    description: 'Intérêts simples et composés, actualisation, escompte commercial et tableau d’amortissement d’emprunt.',
    simType: 'math_fin',
    keyTopics: ['Intérêts simples vs composés', 'Actualisation', 'Annuités constantes'],
    practiceScenario: {
      roleTitle: 'Chargé de Financement — Trésorerie Entreprise',
      companyContext:
        'Vous placez 5 000 000 CDF à intérêts simples au taux annuel de 12 % pendant exactement 90 jours (année commerciale de 360 jours).',
      taskPrompt: 'Calculez le montant exact des intérêts simples gagnés (en CDF).',
      inputType: 'number',
      inputLabel: 'Intérêts simples (CDF)',
      unit: 'CDF',
      expectedNumber: 150000,
      tolerance: 100,
      stepByStepHint:
        'Formule : I = C × t × n / 360 = 5 000 000 × 0,12 × (90 / 360) = 5 000 000 × 0,12 × 0,25 = 150 000 CDF.',
    },
    sessions: [
      {
        id: 'l1_mfi_s1',
        title: 'Séance 1 : Intérêts simples, escompte et coût réel d’un découvert',
        durationHours: 7,
        objective: 'Calculer I = C·t·n/360 avec convention explicite de décompte de jours (360 vs 365).',
        lessonBody:
          'Les opérations inférieures à 1 an utilisent I = (C × t × jours) / 360 uniquement si t est un taux annuel cohérent avec la convention commerciale explicitement énoncée de 360 jours (sinon comparer avec l’année civile exacte de 365 jours). Ne jamais appliquer une base 360 sans l’énoncer clairement.',
        concreteExample:
          'Escompter une traite de 2 000 000 CDF à 9 %/an sur 60 jours coûte 30 000 CDF en base 360 explicite, contre 29 589 CDF en base 365.',
        checkQuestion: 'Quel est l’intérêt simple produit par 4 000 000 CDF à 6 % par an pendant 180 jours (base 360j) ?',
        checkOptions: ['120 000 CDF', '240 000 CDF', '60 000 CDF', '400 000 CDF'],
        correctIndex: 0,
        checkExplanation: '4 000 000 × 0,06 × (180/360) = 240 000 × 0,5 = 120 000 CDF.',
      },
      {
        id: 'l1_mfi_s2',
        title: 'Séance 2 : Capitalisation composée et valeur actuelle',
        durationHours: 7,
        objective: 'Comparer des sommes perçues à des dates différentes via C0 = Cn / (1+i)^n.',
        lessonBody:
          'Un franc reçu aujourd’hui vaut plus qu’un franc reçu dans 3 ans, car il peut être investi entre-temps. Actualiser ramène tout flux futur à sa valeur d’aujourd’hui : VA = Flux / (1 + i)^n.',
        concreteExample:
          'Recevoir 1 210 000 CDF dans 2 ans au taux de 10 % équivaut exactement à 1 210 000 / 1,10² = 1 000 000 CDF aujourd’hui.',
        checkQuestion: 'Quelle est la valeur actuelle aujourd’hui d’une somme de 1 100 000 CDF encaissée dans 1 an au taux d’actualisation de 10 % ?',
        checkOptions: ['1 000 000 CDF', '1 210 000 CDF', '990 000 CDF', '1 100 000 CDF'],
        correctIndex: 0,
        checkExplanation: '1 100 000 / 1,10 = 1 000 000 CDF.',
      },
    ],
    quizQuestions: [
      {
        question: 'Capital = 1 000 000 CDF, taux composé = 10 %/an, durée = 3 ans. Capital acquis =',
        options: ['1 331 000 CDF', '1 300 000 CDF', '1 210 000 CDF', '1 400 000 CDF'],
        correctIndex: 0,
        explanation: '1 000 000 × (1,10)³ = 1 331 000 CDF.',
      },
    ],
  },
  {
    id: 'l1_management',
    name: 'Management Général',
    code: 'L1-S2-MGT',
    totalHours: 12,
    semester: 2,
    skillDomain: 'social',
    description: 'Processus PODC (Planifier, Organiser, Diriger, Contrôler), styles de leadership et délégation efficace.',
    simType: 'entrepreneurship',
    keyTopics: ['PODC de Fayol', 'Objectifs SMART', 'Styles de leadership'],
    practiceScenario: {
      roleTitle: 'Manager Opérationnel — Service Client',
      companyContext:
        'Vous voulez fixer un objectif annuel à votre équipe commerciale. Un collègue propose : "Faites mieux que l’an dernier avec plus de sérieux".',
      taskPrompt: 'Quelle reformulation respecte strictement la méthode SMART ?',
      inputType: 'choice',
      inputLabel: 'Objectif managérial SMART',
      options: [
        'Augmenter le chiffre d’affaires encaissé de +15 % d’ici le 31 décembre en ouvrant 40 nouveaux comptes PME vérifiés',
        'Travailler très dur cette année pour plaire au directeur',
        'Multiplier les réunions sans indicateur chiffré',
        'Promettre d’être numéro 1 mondial dès demain matin',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Un objectif SMART est Spécifique, Mesurable (+15 %, 40 comptes), Atteignable, Réaliste et Temporellement défini (31 décembre).',
    },
    sessions: [
      {
        id: 'l1_mgt_s1',
        title: 'Séance 1 : Planifier, Organiser, Diriger et Contrôler (PODC)',
        durationHours: 6,
        objective: 'Maîtriser le cycle complet de direction de toute organisation.',
        lessonBody:
          'Henri Fayol et le management moderne articulent 4 fonctions continues : Planifier (objectifs et ressources), Organiser (rôles clairs sans chevauchement), Diriger (motiver et aligner), Contrôler (mesurer les écarts et corriger vite).',
        concreteExample:
          'Sans contrôle des écarts mensuels, même le meilleur plan annuel dérive silencieusement.',
        checkQuestion: 'Dans le cycle PODC, comparer les réalisations chiffrées aux prévisions pour ajuster l’action correspond à :',
        checkOptions: ['Contrôler', 'Uniquement rêver', 'Dissoudre l’équipe', 'Recruter sans fiche de poste'],
        correctIndex: 0,
        checkExplanation: 'Le contrôle mesure la performance réelle pour corriger les dérives.',
      },
      {
        id: 'l1_mgt_s2',
        title: 'Séance 2 : Objectifs SMART & Leadership situationnel',
        durationHours: 6,
        objective: 'Adapter son management à l’autonomie de chaque collaborateur.',
        lessonBody:
          'Un collaborateur débutant motivé a besoin d’un encadrement directif clair (procédures précises). Un expert autonome s’épanouit dans la délégation par objectifs SMART avec suivi périodique.',
        concreteExample:
          'Déléguer sans définir l’objectif mesurable ni l’échéance n’est pas manager, c’est abandonner la tâche.',
        checkQuestion: 'Que signifie la lettre T dans un objectif SMART ?',
        checkOptions: ['Temporellement défini (avec une échéance précise)', 'Totalement secret', 'Théorique', 'Tolérance zéro'],
        correctIndex: 0,
        checkExplanation: 'T = Temporellement défini (délai daté).',
      },
    ],
    quizQuestions: [
      {
        question: 'Les 4 fonctions cardinales du management selon Fayol (modernisées) sont :',
        options: [
          'Planifier, Organiser, Diriger, Contrôler',
          'Parler, Ouvrir, Dormir, Cacher',
          'Vendre, Dépenser, Emprunter, Fermer',
          'Imprimer, Classer, Signer, Archiver',
        ],
        correctIndex: 0,
        explanation: 'PODC structure l’action de tout dirigeant.',
      },
    ],
  },
  {
    id: 'l1_docom',
    name: 'Docom (Documents Commerciaux & Négoce)',
    code: 'L1-S2-DOC',
    totalHours: 10,
    semester: 2,
    skillDomain: 'economie',
    description: 'Chaîne documentaire : proforma, bon de commande, bon de livraison, facture doit/avoir et effets de commerce.',
    simType: 'accounting',
    keyTopics: ['Facture Doit vs Avoir', 'Proforma vs Commande', 'Lettre de change & Chèque'],
    practiceScenario: {
      roleTitle: 'Gestionnaire Commercial — Facturation',
      companyContext:
        'Un client a reçu votre facture de 2 000 000 CDF mais vous retourne 250 000 CDF de marchandise défectueuse. Vous ne devez JAMAIS détruire la facture originale.',
      taskPrompt: 'Quel document officiel devez-vous émettre pour réduire légalement sa créance de 250 000 CDF ?',
      inputType: 'choice',
      inputLabel: 'Document commercial requis',
      options: [
        'Une Facture d’Avoir (Note de Crédit) de 250 000 CDF référençant la facture initiale',
        'Une nouvelle Facture Proforma non datée',
        'Un simple message effaçant la facture initiale',
        'Un bon de commande client',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'En comptabilité et fiscalité, une facture validée ne s’efface jamais : tout retour ou rabais ultérieur donne lieu à une Facture d’Avoir.',
    },
    sessions: [
      {
        id: 'l1_doc_s1',
        title: 'Séance 1 : De la Proforma au Bon de Livraison puis à la Facture Doit',
        durationHours: 5,
        objective: 'Éviter toute confusion entre devis/proforma et pièce comptable définitive.',
        lessonBody:
          '1) Facture Proforma = simple offre de prix sans écriture comptable. 2) Bon de Commande = engagement ferme de l’acheteur. 3) Bon de Livraison signé = preuve de transfert physique. 4) Facture Doit = pièce juridique et fiscale créant la créance.',
        concreteExample:
          'Exiger toujours le Bon de Livraison contre-signé par le client évite toute contestation ultérieure de réception.',
        checkQuestion: 'Laquelle de ces pièces ne doit JAMAIS être comptabilisée en chiffre d’affaires définitif ?',
        checkOptions: ['La Facture Proforma (simple offre)', 'La Facture Doit validée', 'Le ticket de caisse fiscalisé', 'La facture de prestation rendue'],
        correctIndex: 0,
        checkExplanation: 'La proforma est une proposition commerciale préalable à la vente réelle.',
      },
      {
        id: 'l1_doc_s2',
        title: 'Séance 2 : Facture d’Avoir, Lettre de Change et Billet à Ordre',
        durationHours: 5,
        objective: 'Gérer retours, remises et paiements à terme sécurisés.',
        lessonBody:
          'La Facture d’Avoir corrige à la baisse une facture Doit (retour, rabais). La Lettre de Change (traite tirée par le vendeur et acceptée par l’acheteur) et le Billet à Ordre matérialisent un crédit commercial mobilisable en banque par escompte.',
        concreteExample:
          'Faire accepter une lettre de change à 60 jours permet à la PME de l’escompter dès le lendemain si besoin de liquidités.',
        checkQuestion: 'Qui émet (tire) une Lettre de Change ?',
        checkOptions: ['Le créancier (vendeur) sur son débiteur (acheteur)', 'Toujours la banque seule', 'Le transporteur routier', 'Le service des impôts'],
        correctIndex: 0,
        checkExplanation: 'Le tireur est le vendeur/créancier qui donne ordre au tiré (acheteur) de payer à l’échéance.',
      },
    ],
    quizQuestions: [
      {
        question: 'Quel document atteste juridiquement que la marchandise a bien été remise au client ?',
        options: ['Le Bon de Livraison signé par le destinataire', 'La Facture Proforma', 'Le catalogue publicitaire', 'La carte de visite'],
        correctIndex: 0,
        explanation: 'Le BL signé prouve la livraison effective.',
      },
    ],
  },
  {
    id: 'l1_micro',
    name: 'Microéconomie',
    code: 'L1-S2-MIC',
    totalHours: 12,
    semester: 2,
    skillDomain: 'economie',
    description: 'Choix du consommateur, élasticité-prix de la demande, rendements décroissants et structures de marché.',
    simType: 'macro_policy',
    keyTopics: ['Élasticité-prix', 'Maximisation du profit', 'Concurrence vs Monopole'],
    practiceScenario: {
      roleTitle: 'Responsable Tarification (Pricing)',
      companyContext:
        'Lorsque vous augmentez le prix d’un jus local de +10 %, la quantité demandée chute de -25 %. (Élasticité-prix = -2,5, demande très élastique).',
      taskPrompt: 'Que fait votre Chiffre d’Affaires total après cette hausse de prix ?',
      inputType: 'choice',
      inputLabel: 'Impact sur les recettes',
      options: [
        'Le Chiffre d’Affaires baisse fortement (1,10 × 0,75 = 0,825, soit -17,5 %)',
        'Le Chiffre d’Affaires augmente de +35 %',
        'Le Chiffre d’Affaires reste identique',
        'Les clients achètent davantage quand c’est plus cher',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Quand la demande est élastique (|ε| > 1), augmenter le prix fait baisser les ventes en pourcentage plus vite que la hausse du prix : le CA chute.',
    },
    sessions: [
      {
        id: 'l1_mic_s1',
        title: 'Séance 1 : Élasticité-prix et stratégie tarifaire',
        durationHours: 6,
        objective: 'Savoir quand une baisse de prix augmente les recettes totales.',
        lessonBody:
          'L’élasticité-prix mesure la sensibilité des acheteurs : ε = (% variation Quantité) / (% variation Prix). Si |ε| > 1 (nombreux substituts), baisser légèrement les prix augmente les volumes et les recettes ; si |ε| < 1 (bien de première nécessité sans substitut), la demande varie peu.',
        concreteExample:
          'Pour un service de transport abondant, une hausse tarifaire mal calibrée détourne vite les clients vers la concurrence.',
        checkQuestion: 'Un bien présente une élasticité-prix de -0,2. Si son prix augmente de 10 %, la quantité demandée diminue de :',
        checkOptions: ['2 %', '20 %', '10 %', '50 %'],
        correctIndex: 0,
        checkExplanation: 'ΔQ/Q = ε × ΔP/P = -0,2 × 10 % = -2 %.',
      },
      {
        id: 'l1_mic_s2',
        title: 'Séance 2 : Concurrence pure, Monopole et Oligopole',
        durationHours: 6,
        objective: 'Adapter la stratégie aux structures réelles du marché.',
        lessonBody:
          'En concurrence parfaite, l’entreprise est "price taker" (subit le prix du marché) et ne gagne que par sa productivité. En concurrence monopolistique (marque forte, qualité), elle retrouve un pouvoir de prix grâce à la différenciation.',
        concreteExample:
          'Transformer du café générique en café de spécialité emballé fait sortir du piège de la pure guerre des prix.',
        checkQuestion: 'Pourquoi les entreprises innovantes cherchent-elles à se différencier ?',
        checkOptions: [
          'Pour réduire la substituabilité directe et défendre leurs marges',
          'Pour baisser la qualité volontairement',
          'Pour vendre sans clients',
          'Pour supprimer la comptabilité financière',
        ],
        correctIndex: 0,
        checkExplanation: 'La différenciation crée de la valeur perçue unique.',
      },
    ],
    quizQuestions: [
      {
        question: 'Si une hausse de prix de 10 % entraîne une baisse de quantité de 4 %, la demande est dite :',
        options: ['Inélastique (|ε| = 0,4 < 1)', 'Parfaitement élastique', 'Infinie', 'Nulle'],
        correctIndex: 0,
        explanation: '|ε| < 1 signifie une faible sensibilité immédiate au prix.',
      },
    ],
  },
  {
    id: 'l1_compta_fin',
    name: 'Comptabilité Financière (SYSCOHADA)',
    code: 'L1-S2-CPT',
    totalHours: 16,
    semester: 2,
    skillDomain: 'economie',
    description: 'Écritures courantes SYSCOHADA révisé, amortissements linéaires, provisions clients et clôture des états financiers.',
    simType: 'accounting',
    keyTopics: ['Journal SYSCOHADA', 'Amortissements', 'États financiers'],
    practiceScenario: {
      roleTitle: 'Comptable Financier — Clôture Annuelle',
      companyContext:
        'L’entreprise achète le 1er janvier un véhicule utilitaire de 20 000 000 CDF HT amortissable en linéaire sur 5 ans sans valeur résiduelle.',
      taskPrompt: 'Quel montant de dotation aux amortissements enregistrez-vous chaque année (en CDF) ?',
      inputType: 'number',
      inputLabel: 'Dotation annuelle (CDF)',
      unit: 'CDF',
      expectedNumber: 4000000,
      tolerance: 100,
      stepByStepHint:
        'Amortissement linéaire annuel = Valeur d’origine (20 000 000) / Durée d’utilité (5 ans) = 4 000 000 CDF par an (taux = 20 %).',
    },
    sessions: [
      {
        id: 'l1_cpt_s1',
        title: 'Séance 1 : Opérations d’exploitation avec TVA et remises',
        durationHours: 8,
        objective: 'Comptabiliser factures avec RRR et TVA récupérable/collectée.',
        lessonBody:
          'Les rabais, remises et ristournes (RRR) portés sur la facture initiale s’imputent directement : on enregistre le Net Commercial en 601/701, jamais les RRR séparément. La TVA est neutre pour l’entreprise assujettie (compte 445 récupérable / 443 facturée).',
        concreteExample:
          'Vente brute 1 000 000 CDF, remise 10 % => Net commercial = 900 000 CDF comptabilisé en 701 + TVA 16 % (144 000) en 4431 => Total client 411 = 1 044 000 CDF.',
        checkQuestion: 'Sur une facture de vente initiale, une remise de 5 % se comptabilise :',
        checkOptions: [
          'En déduisant directement pour n’enregistrer que le Net Commercial en 701',
          'Comme une charge de salaire',
          'Au capital social',
          'Comme une immobilisation',
        ],
        correctIndex: 0,
        checkExplanation: 'Les réductions commerciales sur facture ne s’enregistrent pas à part en SYSCOHADA.',
      },
      {
        id: 'l1_cpt_s2',
        title: 'Séance 2 : Travaux d’inventaire — Amortissements & Dépréciations',
        durationHours: 8,
        objective: 'Constater l’usure des équipements et les créances douteuses par prudence.',
        lessonBody:
          'L’amortissement répartit le coût d’une immobilisation sur sa durée d’utilité (Débit 681 / Crédit 28..). Il constitue une charge calculée non décaissée qui préserve la capacité d’autofinancement pour renouveler l’outil de production.',
        concreteExample:
          'Un ordinateur de 1 500 000 CDF sur 3 ans génère 500 000 CDF de dotation annuelle.',
        checkQuestion: 'Pourquoi l’amortissement comptable protège-t-il l’entreprise contre la distribution fictive de capital ?',
        checkOptions: [
          'Il constate l’usure réelle en charge et réduit le bénéfice distribuable pour préparer le renouvellement',
          'Il augmente artificiellement le cash en banque',
          'Il supprime toutes les dettes',
          'Il double les ventes',
        ],
        correctIndex: 0,
        checkExplanation: 'L’amortissement retient les ressources nécessaires au remplacement des actifs usés.',
      },
    ],
    quizQuestions: [
      {
        question: 'Machine acquise 12 000 000 CDF le 1er janvier, durée linéaire 4 ans. Quelle est sa Valeur Nette Comptable (VNC) fin année 1 ?',
        options: ['9 000 000 CDF', '3 000 000 CDF', '12 000 000 CDF', '6 000 000 CDF'],
        correctIndex: 0,
        explanation: 'Dotation an 1 = 3 000 000 ; VNC = 12 000 000 - 3 000 000 = 9 000 000 CDF.',
      },
    ],
  },
  {
    id: 'l1_marketing',
    name: 'Gestion Marketing',
    code: 'L1-S2-MKT',
    totalHours: 12,
    semester: 2,
    skillDomain: 'economie',
    description: 'Segmentation-Ciblage-Positionnement (SCP), Mix Marketing 4P/7P, coût d’acquisition client (CAC) et fidélisation.',
    simType: 'marketing',
    keyTopics: ['SCP & Mix 4P', 'CAC vs LTV', 'Étude de marché'],
    practiceScenario: {
      roleTitle: 'Chef de Produit — Lancement Commercial',
      companyContext:
        'Votre campagne publicitaire coûte 2 000 000 CDF et vous rapporte 100 nouveaux clients. Chaque client vous génère en moyenne 60 000 CDF de marge sur sa durée de vie (LTV).',
      taskPrompt: 'Calculez le Coût d’Acquisition Client (CAC) en CDF.',
      inputType: 'number',
      inputLabel: 'CAC par client (CDF)',
      unit: 'CDF',
      expectedNumber: 20000,
      tolerance: 10,
      stepByStepHint:
        'CAC = Budget d’acquisition total (2 000 000) / Nombre de nouveaux clients acquis (100) = 20 000 CDF (ici LTV/CAC = 3, modèle sain !).',
    },
    sessions: [
      {
        id: 'l1_mkt_s1',
        title: 'Séance 1 : Segmentation, Ciblage, Positionnement & Mix 4P',
        durationHours: 6,
        objective: 'Aligner Produit, Prix, Distribution (Place) et Communication (Promotion).',
        lessonBody:
          'Vendre à "tout le monde" revient souvent à ne toucher personne. On segmente le marché par besoins réels, on choisit une cible rentable, on ancre un positionnement clair et on coordonne Produit, Prix, Place et Promotion.',
        concreteExample:
          'Un produit premium vendu dans un emballage fragile et un canal bas de gamme crée une incohérence fatale du Mix.',
        checkQuestion: 'Le positionnement marketing désigne :',
        checkOptions: [
          'La place distinctive et crédible que votre offre occupe dans l’esprit du client cible face aux concurrents',
          'L’adresse postale du dépôt',
          'Le numéro de série du carton',
          'La couleur de la facture',
        ],
        correctIndex: 0,
        checkExplanation: 'Le positionnement forge la perception de valeur par le client.',
      },
      {
        id: 'l1_mkt_s2',
        title: 'Séance 2 : Unit Economics — CAC, LTV et Fidélisation',
        durationHours: 6,
        objective: 'Mesurer la rentabilité réelle de chaque campagne commerciale.',
        lessonBody:
          'Acquérir un nouveau client coûte souvent 5 fois plus cher que de fidéliser un client satisfait. Une entreprise pérenne vérifie toujours que la Lifetime Value (LTV) vaut au moins 3× le Coût d’Acquisition Client (CAC).',
        concreteExample:
          'Si LTV = 60 000 CDF et CAC = 20 000 CDF, le ratio LTV/CAC = 3 : chaque campagne est rentable.',
        checkQuestion: 'Si votre CAC vaut 50 000 CDF et que la marge totale générée par un client (LTV) n’est que de 35 000 CDF :',
        checkOptions: [
          'Vous perdez de l’argent à chaque nouveau client tant que vous n’améliorez pas rétention ou ciblage',
          'Votre marketing est déjà très rentable',
          'Il faut doubler les dépenses publicitaires immédiatement',
          'Le CAC n’a aucun lien avec le profit',
        ],
        correctIndex: 0,
        checkExplanation: 'Lorsque CAC > LTV, la croissance détruit du cash.',
      },
    ],
    quizQuestions: [
      {
        question: 'Campagne de 1 500 000 CDF attirant 50 clients. Quel est le CAC ?',
        options: ['30 000 CDF', '50 000 CDF', '75 000 CDF', '15 000 CDF'],
        correctIndex: 0,
        explanation: '1 500 000 / 50 = 30 000 CDF.',
      },
    ],
  },
  {
    id: 'l1_macro',
    name: 'Macroéconomie',
    code: 'L1-S2-MAC',
    totalHours: 12,
    semester: 2,
    skillDomain: 'social',
    description: 'Circuit économique national, PIB réel vs nominal, chômage, inflation, politiques budgétaire et monétaire.',
    simType: 'macro_policy',
    keyTopics: ['PIB réel vs nominal', 'Circuit économique', 'Politique monétaire & budgétaire'],
    practiceScenario: {
      roleTitle: 'Macroéconomiste Junior — Bureau de Conjoncture',
      companyContext:
        'En 1 an, le PIB en francs courants (nominal) d’un pays augmente de +12 %, mais l’indice général des prix (inflation) a augmenté de +10 %.',
      taskPrompt: 'Quelle est approximativement la croissance ÉCONOMIQUE RÉELLE (en volume) ?',
      inputType: 'number',
      inputLabel: 'Croissance réelle approximative (%)',
      unit: '%',
      expectedNumber: 2,
      tolerance: 0.3,
      stepByStepHint:
        'Croissance réelle ≈ Croissance nominale (12 %) - Inflation (10 %) = +2 % de richesse physique réellement produite en plus.',
    },
    sessions: [
      {
        id: 'l1_mac_s1',
        title: 'Séance 1 : PIB nominal vs réel & Équilibre Emplois-Ressources',
        durationHours: 6,
        objective: 'Lire l’équation Y = C + I + G + (X - M).',
        lessonBody:
          'Le PIB mesure la production finale sur le territoire. Y = Consommation des ménages (C) + Investissement productif (I) + Dépenses publiques (G) + Solde extérieur (Exportations X - Importations M). Seul le PIB réel (corrigé de l’inflation) reflète l’amélioration du niveau de vie.',
        concreteExample:
          'Un déficit commercial massif (M >> X) draine les devises du pays et fragilise le taux de change si l’investissement productif ne prend pas le relais.',
        checkQuestion: 'Dans Y = C + I + G + (X - M), que représente (X - M) ?',
        checkOptions: ['La balance commerciale (Exportations nettes)', 'Les salaires nets', 'Les impôts locaux', 'L’épargne bancaire'],
        correctIndex: 0,
        checkExplanation: 'X - M mesure l’excédent ou le déficit des échanges extérieurs.',
      },
      {
        id: 'l1_mac_s2',
        title: 'Séance 2 : Chômage, Inflation et Multiplicateur Keynésien',
        durationHours: 6,
        objective: 'Comprendre comment la dépense productive ou l’épargne orientée influence la croissance.',
        lessonBody:
          'Un investissement productif déclenche une chaîne de revenus : salaires versés aux ouvriers -> consommation locale -> nouvelles commandes aux PME. Mais si l’économie bute sur des pénuries d’énergie ou de main-d’œuvre qualifiée, stimuler la demande sans lever ces blocages crée surtout de l’inflation.',
        concreteExample:
          'Investir dans l’énergie électrique et la formation lève les goulets d’étranglement de l’offre.',
        checkQuestion: 'Pourquoi distinguer croissance nominale et croissance réelle ?',
        checkOptions: [
          'La croissance nominale peut être gonflée artificiellement par la hausse des prix (inflation)',
          'La croissance réelle ignore les biens produits',
          'Elles sont toujours identiques chaque année',
          'La croissance nominale exclut les entreprises',
        ],
        correctIndex: 0,
        checkExplanation: 'Corriger de l’inflation isole l’augmentation réelle des quantités produites.',
      },
    ],
    quizQuestions: [
      {
        question: 'Si le PIB nominal croît de +8 % mais que l’inflation est de +9 %, l’économie en volume :',
        options: ['Recule légèrement (environ -1 % réel)', 'A doublé', 'Croît de +17 %', 'Reste inchangée à +8 %'],
        correctIndex: 0,
        explanation: '8 % - 9 % = -1 % de variation réelle.',
      },
    ],
  },
];

const L2_COURSES: Course[] = [
  // ================= L2 SEMESTRE 1 (9 cours) =================
  {
    id: 'l2_compta_soc',
    name: 'Comptabilité des Sociétés',
    code: 'L2-S1-CSO',
    totalHours: 14,
    semester: 1,
    skillDomain: 'economie',
    description: 'Constitution SARL/SA OHADA, valeur nominale, apports numéraire/nature, libération fractionnée et affectation du résultat.',
    simType: 'accounting',
    keyTopics: ['Valeur nominale', 'Libération du capital', 'Réserve légale OHADA'],
    practiceScenario: {
      roleTitle: 'Expert-Comptable Junior — Constitution & Affectation SARL',
      companyContext:
        'Une société au capital de 10 000 000 CDF (réserve légale actuelle = 800 000 CDF) réalise un bénéfice net de 4 000 000 CDF sans report antérieur déficitaire. La dotation à la réserve légale est de 10 % du bénéfice jusqu’au plafond de 20 % du capital.',
      taskPrompt: 'Quel montant (en CDF) affectez-vous obligatoirement à la Réserve Légale cette année ?',
      inputType: 'number',
      inputLabel: 'Dotation Réserve Légale (CDF)',
      unit: 'CDF',
      expectedNumber: 400000,
      tolerance: 10,
      stepByStepHint:
        'Plafond légal = 20 % × 10 000 000 = 2 000 000 CDF. Comme la réserve est à 800 000 CDF, on prélève 10 % × 4 000 000 = 400 000 CDF (nouvelle réserve = 1 200 000 < 2 000 000).',
    },
    sessions: [
      {
        id: 'l2_cso_s1',
        title: 'Séance 1 : Valeur Nominale, Souscription et Libération des Apports',
        durationHours: 7,
        objective: 'Comptabiliser la naissance d’une société commerciale OHADA.',
        lessonBody:
          'Capital social = Nombre de titres × Valeur Nominale. En SA, les apports en numéraire doivent être libérés d’au moins le quart (1/4) à la souscription, le reste sous 3 ans maximum. Les apports en nature doivent être évalués (Commissaire aux apports si seuil dépassé) et libérés intégralement dès la constitution.',
        concreteExample:
          '1 000 actions de valeur nominale 10 000 CDF = 10 000 000 CDF de capital social.',
        checkQuestion: 'Lors d’une augmentation de capital au-dessus de la valeur nominale, la différence entre prix d’émission et valeur nominale s’inscrit en :',
        checkOptions: ['Prime d’émission (1051)', 'Charge d’intérêt', 'Dettes fiscales', 'Stock de marchandises'],
        correctIndex: 0,
        checkExplanation: 'La prime d’émission protège l’équité entre anciens et nouveaux actionnaires.',
      },
      {
        id: 'l2_cso_s2',
        title: 'Séance 2 : Répartition des bénéfices & Réserve légale OHADA',
        durationHours: 7,
        objective: 'Calculer réserve légale (10 % jusqu’à 20 % du capital), dividendes et report à nouveau.',
        lessonBody:
          'L’Acte Uniforme OHADA impose de prélever au moins 10 % du bénéfice diminué des pertes antérieures pour la Réserve Légale, jusqu’à ce qu’elle atteigne 1/5 (20 %) du capital social. Le solde devient distribuable selon les statuts.',
        concreteExample:
          'Avec un bénéfice de 5 000 000 CDF, si le plafond n’est pas atteint, 500 000 CDF vont en Réserve Légale avant tout dividende.',
        checkQuestion: 'À quel seuil la dotation annuelle obligatoire à la Réserve Légale OHADA cesse-t-elle d’être exigée ?',
        checkOptions: ['Lorsque la réserve légale atteint 20 % du capital social', 'Dès le premier mois', 'À 100 % du chiffre d’affaires', 'Jamais'],
        correctIndex: 0,
        checkExplanation: 'Le plafond légal OHADA est fixé à 20 % du capital social.',
      },
    ],
    quizQuestions: [
      {
        question: 'Capital = 500 actions × 20 000 CDF de valeur nominale. Quel est le capital social total ?',
        options: ['10 000 000 CDF', '500 000 CDF', '2 000 000 CDF', '20 000 000 CDF'],
        correctIndex: 0,
        explanation: '500 × 20 000 = 10 000 000 CDF.',
      },
    ],
  },
  {
    id: 'l2_analyse_fin',
    name: 'Analyse Financière',
    code: 'L2-S1-AFN',
    totalHours: 14,
    semester: 1,
    skillDomain: 'economie',
    description: 'Bilan fonctionnel, Fonds de Roulement (FR), Besoin en Fonds de Roulement (BFR), Trésorerie Nette et SIG.',
    simType: 'finance',
    keyTopics: ['FR = Ressources stables - Actif immo', 'BFR = AC - PC', 'Trésorerie Nette = FR - BFR'],
    practiceScenario: {
      roleTitle: 'Analyste Crédit — Banque Commerciale',
      companyContext:
        'Une PME présente : Capitaux permanents = 25 000 000 CDF, Actif immobilisé net = 18 000 000 CDF, Actif circulant d’exploitation = 14 000 000 CDF, Dettes circulantes d’exploitation = 9 000 000 CDF.',
      taskPrompt: 'Calculez la Trésorerie Nette (TN = FR - BFR) en CDF.',
      inputType: 'number',
      inputLabel: 'Trésorerie Nette (CDF)',
      unit: 'CDF',
      expectedNumber: 2000000,
      tolerance: 100,
      stepByStepHint:
        'FR = 25 000 000 - 18 000 000 = 7 000 000. BFR = 14 000 000 - 9 000 000 = 5 000 000. Donc TN = FR - BFR = 7 000 000 - 5 000 000 = +2 000 000 CDF.',
    },
    sessions: [
      {
        id: 'l2_afn_s1',
        title: 'Séance 1 : Équilibre financier — FR, BFR et Trésorerie Nette',
        durationHours: 7,
        objective: 'Diagnostiquer la solvabilité structurelle en 3 équations.',
        lessonBody:
          'FR = Ressources stables - Actif immobilisé (marge de sécurité à long terme). BFR = Stocks + Créances clients - Dettes fournisseurs (besoin de cash du cycle quotidien). TN = FR - BFR : si BFR > FR, la trésorerie devient négative (découvert bancaire permanent).',
        concreteExample:
          'Une croissance trop rapide des ventes gonfle le BFR (stocks et créances) : sans hausse du FR, l’entreprise manque de trésorerie ("crise de croissance").',
        checkQuestion: 'Si FR = 6 M CDF et BFR = 8 M CDF, quelle est la Trésorerie Nette ?',
        checkOptions: ['-2 M CDF (trésorerie négative / découvert)', '+14 M CDF', '+2 M CDF', '0 CDF'],
        correctIndex: 0,
        checkExplanation: 'TN = 6 - 8 = -2 M CDF.',
      },
      {
        id: 'l2_afn_s2',
        title: 'Séance 2 : Soldes Intermédiaires de Gestion (SIG) & CAF',
        durationHours: 7,
        objective: 'Mesurer la capacité d’autofinancement réelle générée par l’activité.',
        lessonBody:
          'Les SIG décomposent la performance : Marge commerciale -> Valeur Ajoutée -> Excédent Brut d’Exploitation (EBE) -> Résultat d’exploitation -> Résultat Net. La CAF ajoute au résultat net les dotations aux amortissements et provisions pour mesurer le cash potentiel généré.',
        concreteExample:
          'Un EBE élevé mais un Résultat Net faible révèle soit des frais financiers excessifs (trop de dette), soit des amortissements lourds.',
        checkQuestion: 'L’Excédent Brut d’Exploitation (EBE) mesure la performance :',
        checkOptions: [
          'Purement opérationnelle avant amortissements, intérêts financiers et impôts sur le bénéfice',
          'Uniquement après dividendes',
          'Uniquement des cessions d’immeubles',
          'De la caisse personnelle du gérant',
        ],
        correctIndex: 0,
        checkExplanation: 'L’EBE (proche de l’EBITDA) reflète la rentabilité brute de l’exploitation.',
      },
    ],
    quizQuestions: [
      {
        question: 'FR = 12 M, BFR = 9 M. Quelle est la Trésorerie Nette ?',
        options: ['+3 M', '-3 M', '21 M', '9 M'],
        correctIndex: 0,
        explanation: 'TN = FR - BFR = 12 - 9 = +3 M.',
      },
    ],
  },
  {
    id: 'l2_gestion_fin',
    name: 'Gestion Financière',
    code: 'L2-S1-GFN',
    totalHours: 14,
    semester: 1,
    skillDomain: 'economie',
    description: 'Décision d’investissement (VAN, TRI, Indice de Profitabilité), coût moyen pondéré du capital (CMPC/WACC) et structure financière.',
    simType: 'finance',
    keyTopics: ['VAN & TRI', 'Indice de Profitabilité', 'Coût du capital'],
    practiceScenario: {
      roleTitle: 'Directeur Financier Adjoint — Comité CAPEX',
      companyContext:
        'Un projet d’investissement coûte I0 = 10 000 000 CDF aujourd’hui. Il génère deux flux nets actualisés de 6 000 000 CDF (an 1) et 6 500 000 CDF (an 2) (la somme de ces flux actualisés vaut déjà 12 500 000 CDF).',
      taskPrompt: 'Calculez la Valeur Actuelle Nette (VAN) du projet en CDF.',
      inputType: 'number',
      inputLabel: 'VAN du projet (CDF)',
      unit: 'CDF',
      expectedNumber: 2500000,
      tolerance: 100,
      stepByStepHint:
        'VAN = Somme des flux actualisés (12 500 000) - Investissement initial I0 (10 000 000) = +2 500 000 CDF (> 0, donc rentable !).',
    },
    sessions: [
      {
        id: 'l2_gfn_s1',
        title: 'Séance 1 : VAN, TRI et Délai de Récupération Actualisé',
        durationHours: 7,
        objective: 'Sélectionner les projets créateurs de valeur pour l’entreprise.',
        lessonBody:
          'Un projet est acceptable si sa VAN > 0 (les flux actualisés dépassent le coût initial) et si son Taux de Rentabilité Interne (TRI) excède le coût du capital (CMPC). L’Indice de Profitabilité IP = 1 + (VAN / I0) aide lorsque le budget est rationné.',
        concreteExample:
          'Si CMPC = 12 % et TRI = 19 %, le projet dégage 7 points de marge financière au-dessus du coût des ressources.',
        checkQuestion: 'Que signifie une VAN exactement égale à 0 CDF ?',
        checkOptions: [
          'Le projet rémunère exactement les apporteurs de capitaux au taux exigé sans surplus supplémentaire',
          'L’entreprise a zéro chiffre d’affaires',
          'Le projet fait perdre 100 % du capital',
          'Le projet dure zéro jour',
        ],
        correctIndex: 0,
        checkExplanation: 'À VAN = 0, le TRI égale exactement le taux d’actualisation exigé.',
      },
      {
        id: 'l2_gfn_s2',
        title: 'Séance 2 : Coût du Capital (CMPC) et Bouclier Fiscal de la Dette',
        durationHours: 7,
        objective: 'Combiner fonds propres et dette sans exposer la firme à la faillite.',
        lessonBody:
          'Les intérêts d’emprunt étant déductibles fiscalement, le coût réel de la dette vaut rd × (1 - taux IBP). Toutefois, trop de dette augmente le risque de défaut et fait monter le coût exigé par les actionnaires et les banques.',
        concreteExample:
          'Une dette à 10 % avec un impôt IBP à 30 % coûte réellement 10 % × 0,70 = 7 % après économie fiscale.',
        checkQuestion: 'Pourquoi la dette bancaire coûte-t-elle souvent moins cher que les fonds propres ?',
        checkOptions: [
          'Risque prioritaire moindre pour le prêteur et déductibilité fiscale des intérêts',
          'Parce que la dette ne se rembourse jamais',
          'Parce que les actionnaires refusent tout dividende',
          'Parce que la banque ignore le bilan',
        ],
        correctIndex: 0,
        checkExplanation: 'Priorité de remboursement + bouclier fiscal réduisent le coût après impôt de la dette.',
      },
    ],
    quizQuestions: [
      {
        question: 'I0 = 20 M, somme des flux actualisés = 26 M. Quel est l’Indice de Profitabilité (IP) ?',
        options: ['1,30', '0,77', '6,00', '2,30'],
        correctIndex: 0,
        explanation: 'IP = 26 M / 20 M = 1,30.',
      },
    ],
  },
  {
    id: 'l2_grh',
    name: 'Gestion des Ressources Humaines (GRH)',
    code: 'L2-S1-GRH',
    totalHours: 12,
    semester: 1,
    skillDomain: 'social',
    description: 'Recrutement structuré, GPEC, politique salariale, évaluation des performances et prévention du turnover.',
    simType: 'hr_payroll',
    keyTopics: ['GPEC & Fiche de poste', 'Coût du turnover', 'Rémunération & Motivation'],
    practiceScenario: {
      roleTitle: 'Directeur RH — PME Services (40 employés)',
      companyContext:
        'Sur un effectif moyen de 40 salariés, 8 personnes ont démissionné ou quitté l’entreprise durant l’année. Chaque départ coûte environ 1 500 000 CDF en recrutement et perte de productivité.',
      taskPrompt: 'Calculez le taux de rotation du personnel (turnover annuel en %).',
      inputType: 'number',
      inputLabel: 'Taux de turnover (%)',
      unit: '%',
      expectedNumber: 20,
      tolerance: 0.5,
      stepByStepHint:
        'Taux de turnover = (Nombre de départs / Effectif moyen) × 100 = (8 / 40) × 100 = 20 %.',
    },
    sessions: [
      {
        id: 'l2_grh_s1',
        title: 'Séance 1 : Recrutement objectif, Onboarding et GPEC',
        durationHours: 6,
        objective: 'Recruter sur les compétences réelles plutôt que sur les affinités.',
        lessonBody:
          'La Gestion Prévisionnelle des Emplois et des Compétences (GPEC) anticipe les métiers de demain. Un recrutement d’élite repose sur une fiche de poste précise, un test pratique concret et une intégration (onboarding) structurée sur 90 jours.',
        concreteExample:
          'Un test pratique de 20 minutes sur cas réel prédit la performance 3 fois mieux qu’un simple entretien non structuré.',
        checkQuestion: 'Quel outil évite de recruter à l’aveugle lors d’une ouverture de poste ?',
        checkOptions: [
          'Une grille d’évaluation standardisée couplée à une mise en situation pratique',
          'Le choix par amitié sans entretien',
          'Ignorer les compétences requises',
          'Recruter sans contrat écrit',
        ],
        correctIndex: 0,
        checkExplanation: 'L’objectivation réduit les erreurs de recrutement coûteuses.',
      },
      {
        id: 'l2_grh_s2',
        title: 'Séance 2 : Rémunération globale, rétention et climat social',
        durationHours: 6,
        objective: 'Calculer la masse salariale et réduire l’absentéisme/turnover.',
        lessonBody:
          'La rétention ne dépend pas uniquement du salaire fixe : équité interne, perspectives de formation, reconnaissance du mérite et climat de respect expliquent plus de la moitié de l’engagement durable.',
        concreteExample:
          'Un plan de formation interne réduit souvent le turnover de 30 % en fidélisant les talents clés.',
        checkQuestion: 'Quel effet direct a un taux de turnover annuel excessif (ex. 35 %) sur la rentabilité ?',
        checkOptions: [
          'Explosion des coûts cachés de recrutement, formation et baisse de qualité client',
          'Économie automatique sans perte de compétence',
          'Hausse immédiate de la fidélité client',
          'Suppression des cotisations sociales',
        ],
        correctIndex: 0,
        checkExplanation: 'Le départ des talents formés coûte cher en productivité et savoir-faire.',
      },
    ],
    quizQuestions: [
      {
        question: 'Effectif = 50, départs annuels = 5. Quel est le taux de turnover ?',
        options: ['10 %', '25 %', '5 %', '20 %'],
        correctIndex: 0,
        explanation: '5 / 50 = 10 %.',
      },
    ],
  },
  {
    id: 'l2_production',
    name: 'Gestion de Production & Qualité',
    code: 'L2-S1-PRD',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Capacité productive, goulets d’étranglement (TOC), stocks (EOQ), Lean Management et Taux de Rendement Synthétique (TRS).',
    simType: 'production_ro',
    keyTopics: ['TRS & Goulets', 'Lean / Zéro gaspillage', 'Modèle de Wilson (Stocks)'],
    practiceScenario: {
      roleTitle: 'Responsable Production — Usine d’Embouteillage',
      companyContext:
        'Une ligne fonctionne 8 heures par jour (480 min) à une cadence théorique de 50 bouteilles/minute. En réalité, suite à des arrêts et micro-pannes, elle produit 18 000 bouteilles conformes sur la journée.',
      taskPrompt: 'Calculez le Taux de Rendement Synthétique (TRS) global en %.',
      inputType: 'number',
      inputLabel: 'TRS global (%)',
      unit: '%',
      expectedNumber: 75,
      tolerance: 1,
      stepByStepHint:
        'Capacité théorique totale = 480 min × 50 = 24 000 bouteilles. TRS = (Production conforme 18 000 / 24 000) × 100 = 75 %.',
    },
    sessions: [
      {
        id: 'l2_prd_s1',
        title: 'Séance 1 : Goulets d’étranglement & Taux de Rendement Synthétique',
        durationHours: 6,
        objective: 'Identifier la contrainte qui limite toute la chaîne de valeur.',
        lessonBody:
          'Selon la Théorie des Contraintes (Goldratt), améliorer un poste non-goulet ne crée aucun débit supplémentaire : toute la capacité de l’usine égale celle du poste le plus lent (goulet). Le TRS = Disponibilité × Performance × Qualité.',
        concreteExample:
          'Si le poste d’emballage traite 40 colis/h alors que la fabrication sort 80 colis/h, accélérer la fabrication ne fait qu’entasser du stock devant l’emballage.',
        checkQuestion: 'Pour augmenter le débit final d’une ligne de production, où faut-il agir en premier ?',
        checkOptions: [
          'Sur le poste goulet d’étranglement qui limite tout le flux',
          'Sur la machine la plus rapide qui attend déjà',
          'En supprimant les contrôles qualité',
          'En doublant la taille du parking',
        ],
        correctIndex: 0,
        checkExplanation: 'Toute heure perdue sur un goulet est une heure perdue pour toute l’usine.',
      },
      {
        id: 'l2_prd_s2',
        title: 'Séance 2 : Lean Management, 7 gaspillages et Qualité Totale',
        durationHours: 6,
        objective: 'Éliminer surproduction, attentes, défauts et stocks excessifs.',
        lessonBody:
          'Le Lean élimine les activités sans valeur ajoutée pour le client (rebuts, déplacements inutiles, surstocks qui immobilisent du BFR). La qualité se construit à la source par des contrôles préventifs.',
        concreteExample:
          'Réduire le taux de rebut de 6 % à 1 % augmente directement la marge sans acheter aucune nouvelle machine.',
        checkQuestion: 'Produire très au-delà des commandes clients sans débouché immédiat crée principalement :',
        checkOptions: [
          'Un gaspillage de trésorerie immobilisée en stock (surproduction)',
          'Une baisse automatique du BFR',
          'Une hausse du cash disponible',
          'Une élimination des loyers d’entrepôt',
        ],
        correctIndex: 0,
        checkExplanation: 'La surproduction mobilise matières, énergie et espace sans vente assurée.',
      },
    ],
    quizQuestions: [
      {
        question: 'Capacité théorique = 1 000 pièces/jour ; pièces bonnes produites = 850. Quel est le TRS ?',
        options: ['85 %', '15 %', '70 %', '95 %'],
        correctIndex: 0,
        explanation: '850 / 1 000 = 85 %.',
      },
    ],
  },
  {
    id: 'l2_enquete',
    name: 'Technique d’Enquête & Méthodologie',
    code: 'L2-S1-ENQ',
    totalHours: 10,
    semester: 1,
    skillDomain: 'langage',
    description: 'Plan d’échantillonnage, biais de questionnaire, entretien qualitatif et dépouillement terrain fiable.',
    simType: 'survey_stats',
    keyTopics: ['Échantillonnage représentatif', 'Questionnaire sans biais', 'Triangulation terrain'],
    practiceScenario: {
      roleTitle: 'Chef de Mission Terrain — Étude Consommateurs',
      companyContext:
        'Un client veut mesurer l’opinion nationale sur un produit, mais le stagiaire propose d’interroger uniquement 50 personnes à l’entrée d’un seul supermarché chic.',
      taskPrompt: 'Quel biais méthodologique grave invalide cette enquête ?',
      inputType: 'choice',
      inputLabel: 'Diagnostic méthodologique',
      options: [
        'Un biais de sélection massif : l’échantillon n’est ni aléatoire ni représentatif de la population cible',
        'Le questionnaire est écrit en noir et blanc',
        'Les enquêteurs portent un badge',
        'Il manque une question sur le signe astrologique',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Interroger un seul lieu aisé exclut toute la diversité géographique et sociale : les résultats ne peuvent pas être généralisés.',
    },
    sessions: [
      {
        id: 'l2_enq_s1',
        title: 'Séance 1 : Échantillonnage probabiliste, quotas et biais d’enquête',
        durationHours: 5,
        objective: 'Construire un échantillon fidèle avec budget maîtrisé.',
        lessonBody:
          'Un sondage vaut par la qualité de sa base de sondage, pas seulement par sa taille. Échantillon aléatoire stratifié ou méthode des quotas (âge, sexe, zone, revenu) évitent de confondre un groupe particulier avec tout le pays.',
        concreteExample:
          'Stratifier entre zones urbaines et périurbaines assure la représentativité d’une étude de distribution.',
        checkQuestion: 'Que produit une question formulée ainsi : "Ne trouvez-vous pas que notre service est génial ?"',
        checkOptions: [
          'Un biais de formulation orientée (question suggestive qui fausse les réponses)',
          'Des données statistiques parfaitement neutres',
          'Une réduction automatique de la marge d’erreur',
          'Une preuve causale irréfutable',
        ],
        correctIndex: 0,
        checkExplanation: 'Les questions doivent toujours rester neutres et équilibrées.',
      },
      {
        id: 'l2_enq_s2',
        title: 'Séance 2 : Dépouillement croisé et rapport décisionnel',
        durationHours: 5,
        objective: 'Passer des fiches d’enquête aux décisions marketing ou politiques.',
        lessonBody:
          'Le tri à plat donne les pourcentages globaux ; le tri croisé révèle les différences entre segments (ex. fréquence d’achat selon le niveau de revenu) pour cibler l’action.',
        concreteExample:
          'Découvrir via tri croisé que 72 % des abandons viennent du délai de livraison oriente immédiatement les investissements.',
        checkQuestion: 'Quel outil permet de vérifier si l’adoption d’un produit varie selon la tranche d’âge ?',
        checkOptions: ['Le tableau croisé (tri croisé)', 'Le tri alphabétique des noms', 'Une citation littéraire', 'La suppression des questions fermées'],
        correctIndex: 0,
        checkExplanation: 'Le tri croisé met en relation deux variables pour révéler les profils.',
      },
    ],
    quizQuestions: [
      {
        question: 'Pour réduire le biais de désirabilité sociale sur un sujet sensible, on privilégie :',
        options: [
          'L’anonymat garanti et des questions factuelles neutres',
          'La diffusion publique du nom de chaque répondant',
          'Des menaces de sanction',
          'Une seule question orientée',
        ],
        correctIndex: 0,
        explanation: 'L’anonymat et la neutralité favorisent des réponses sincères.',
      },
    ],
  },
  {
    id: 'l2_fiscal',
    name: 'Droit Fiscal',
    code: 'L2-S1-FIS',
    totalHours: 14,
    semester: 1,
    skillDomain: 'economie',
    description: 'Impôt sur les Bénéfices et Profits (IBP), TVA à 16 %, retenues IPR, charges déductibles et conformité DGI.',
    simType: 'tax',
    keyTopics: ['IBP & Résultat fiscal', 'TVA collectée vs déductible', 'Charges non déductibles'],
    practiceScenario: {
      roleTitle: 'Fiscaliste Junior — Déclaration Mensuelle TVA',
      companyContext:
        'Ce mois-ci, votre entreprise assujettie a vendu 10 000 000 CDF HT (TVA collectée 16 % = 1 600 000 CDF) et acheté à des fournisseurs réguliers 4 000 000 CDF HT (TVA déductible 16 % = 640 000 CDF).',
      taskPrompt: 'Quel montant exact de TVA nette devez-vous reverser au Trésor Public (DGI) ?',
      inputType: 'number',
      inputLabel: 'TVA nette à payer (CDF)',
      unit: 'CDF',
      expectedNumber: 960000,
      tolerance: 100,
      stepByStepHint:
        'TVA nette à payer = TVA collectée sur ventes (1 600 000) - TVA déductible sur achats conformes (640 000) = 960 000 CDF.',
    },
    sessions: [
      {
        id: 'l2_fis_s1',
        title: 'Séance 1 : Mécanisme de la TVA (16 %) et Facturation normalisée',
        durationHours: 7,
        objective: 'Ne jamais confondre la TVA encaissée avec du chiffre d’affaires propre.',
        lessonBody:
          'La TVA est un impôt indirect supporté par le consommateur final. L’entreprise collecte 16 % sur ses ventes, déduit la TVA payée sur ses achats professionnels justifiés par des factures conformes, et reverse uniquement la différence chaque mois.',
        concreteExample:
          'Considérer la TVA collectée comme de l’argent libre à dépenser crée de graves dettes fiscales lors de l’échéance mensuelle.',
        checkQuestion: 'Si votre TVA déductible du mois dépasse votre TVA collectée, vous constatez :',
        checkOptions: [
          'Un crédit de TVA reportable sur les déclarations suivantes',
          'Une amende automatique pour vente insuffisante',
          'Un bénéfice imposable à 100 %',
          'La perte du RCCM',
        ],
        correctIndex: 0,
        checkExplanation: 'L’excédent de TVA payée constitue un crédit de TVA reportable.',
      },
      {
        id: 'l2_fis_s2',
        title: 'Séance 2 : IBP — Passage du Résultat Comptable au Résultat Fiscal',
        durationHours: 7,
        objective: 'Identifier les réintégrations fiscales (amendes, dépenses somptuaires, sans pièce).',
        lessonBody:
          'Résultat Fiscal = Résultat Comptable + Réintégrations (charges non déductibles : amendes pénales, dépenses personnelles du gérant, dons hors plafond) - Déductions. L’IBP s’applique sur ce résultat fiscal (avec minimum légal selon le chiffre d’affaires en cas de déficit).',
        concreteExample:
          'Résultat comptable = 10 000 000 CDF, amende routière comptabilisée = 500 000 CDF -> Réintégration -> Base imposable = 10 500 000 CDF.',
        checkQuestion: 'Une dépense privée de vacances du dirigeant passée en charge comptable doit fiscalement être :',
        checkOptions: [
          'Réintégrée au résultat fiscal (non déductible)',
          'Déduite deux fois',
          'Transformée en crédit de TVA',
          'Exonérée d’IBP à vie',
        ],
        correctIndex: 0,
        checkExplanation: 'Seules les charges engagées dans l’intérêt direct de l’exploitation et justifiées sont déductibles.',
      },
    ],
    quizQuestions: [
      {
        question: 'TVA facturée sur ventes = 3 200 000 CDF ; TVA déductible sur achats = 1 200 000 CDF. Montant à reverser ?',
        options: ['2 000 000 CDF', '4 400 000 CDF', '3 200 000 CDF', '1 200 000 CDF'],
        correctIndex: 0,
        explanation: '3 200 000 - 1 200 000 = 2 000 000 CDF.',
      },
    ],
  },
  {
    id: 'l2_stats2',
    name: 'Statistiques 2 (Inférentielles)',
    code: 'L2-S1-ST2',
    totalHours: 12,
    semester: 1,
    skillDomain: 'logique',
    description: 'Lois de probabilité (Normale, Binomiale), intervalles de confiance, tests d’hypothèses (p-value) et régression linéaire.',
    simType: 'survey_stats',
    keyTopics: ['Loi Normale & Intervalle de confiance', 'Tests H0 / H1 & p-value', 'Régression linéaire'],
    practiceScenario: {
      roleTitle: 'Data Analyst — Contrôle Qualité & Tests A/B',
      companyContext:
        'Un test compare deux pages de vente : H0 affirme qu’il n’y a aucune différence. Votre test statistique retourne une p-value = 0,012 au seuil alpha = 5 % (0,05).',
      taskPrompt: 'Quelle décision statistique rigoureuse prenez-vous face à H0 ?',
      inputType: 'choice',
      inputLabel: 'Conclusion du test',
      options: [
        'Rejeter H0 : la différence observée est statistiquement significative au seuil de 5 % (p < 0,05)',
        'Accepter H0 car 0,012 est supérieur à 0,05',
        'Annuler les ventes de l’entreprise',
        'Dire que la statistique prouve 100 % de certitude absolue',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Règle d’or : si p-value < alpha (ici 0,012 < 0,05), on rejette l’hypothèse nulle H0 : le résultat n’est probablement pas dû au hasard seul.',
    },
    sessions: [
      {
        id: 'l2_st2_s1',
        title: 'Séance 1 : Loi Normale & Intervalles de Confiance à 95 %',
        durationHours: 6,
        objective: 'Estimer un paramètre national à partir d’un échantillon maîtrisé.',
        lessonBody:
          'Par le théorème central limite, la moyenne d’échantillon suit approximativement une loi Normale. Avec un niveau de confiance de 95 %, on encadre la vraie valeur de la population par : moyenne ± 1,96 × (écart-type / √n).',
        concreteExample:
          'Pour diviser par 2 la marge d’erreur d’une enquête, il faut multiplier la taille n de l’échantillon par 4 (car √4 = 2).',
        checkQuestion: 'Comment évolue la largeur de l’intervalle de confiance lorsque la taille de l’échantillon n augmente fortement ?',
        checkOptions: [
          'Elle rétrécit : l’estimation devient plus précise',
          'Elle devient infinie',
          'Elle ne change jamais',
          'Elle devient négative',
        ],
        correctIndex: 0,
        checkExplanation: 'La marge d’erreur décroît en 1/√n.',
      },
      {
        id: 'l2_st2_s2',
        title: 'Séance 2 : Tests d’hypothèses (H0/H1) et Régression linéaire simple',
        durationHours: 6,
        objective: 'Mesurer l’impact chiffré d’une variable sur les ventes (Y = aX + b).',
        lessonBody:
          'Un test d’hypothèse oppose H0 (statu quo / absence d’effet) à H1 (effet réel). Au seuil de 5 %, si p-value < 0,05, on rejette H0. La régression linéaire estime la pente a reliant budget publicitaire X et ventes Y.',
        concreteExample:
          'Si Ventes = 2,5 × BudgetPub + 5 000 000 (R² = 0,84), chaque franc investi explique fortement une hausse de 2,5 francs de ventes.',
        checkQuestion: 'Dans une régression, un coefficient de détermination R² = 0,88 signifie :',
        checkOptions: [
          'Que le modèle linéaire explique 88 % de la variance observée de Y',
          'Que 88 % des données sont fausses',
          'Que l’erreur vaut 88 %',
          'Que le modèle est inutilisable',
        ],
        correctIndex: 0,
        checkExplanation: 'R² proche de 1 indique un fort pouvoir explicatif du modèle.',
      },
    ],
    quizQuestions: [
      {
        question: 'Pour réduire la marge d’erreur de moitié sur un sondage, il faut multiplier le nombre de sondés par :',
        options: ['4', '2', '10', '0,5'],
        correctIndex: 0,
        explanation: 'Marge ∝ 1/√n => √4 = 2.',
      },
    ],
  },
  {
    id: 'l2_droit_com',
    name: 'Droit Commercial (OHADA)',
    code: 'L2-S1-DCO',
    totalHours: 12,
    semester: 1,
    skillDomain: 'social',
    description: 'Actes de commerce, fonds de commerce (clientèle, enseigne, droit au bail), bail professionnel et sûretés.',
    simType: 'law_case',
    keyTopics: ['Fonds de commerce', 'Bail à usage professionnel', 'Sûretés & Nantissement'],
    practiceScenario: {
      roleTitle: 'Juriste d’Affaires — Négociation de Bail Commercial',
      companyContext:
        'Votre pharmacie loue un local commercial depuis 4 ans et respecte tous ses loyers. Le propriétaire veut vous expulser demain sans motif ni indemnité pour installer le commerce de son neveu.',
      taskPrompt: 'Quelle protection du Droit Commercial OHADA protège votre activité et votre clientèle ?',
      inputType: 'choice',
      inputLabel: 'Protection du bail professionnel',
      options: [
        'Le droit au renouvellement du bail professionnel (après 2 ans d’exploitation) ou indemnité d’éviction équitable',
        'Aucune protection, le preneur doit quitter dans l’heure',
        'La confiscation automatique des stocks par le bailleur',
        'La transformation automatique en société anonyme',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'L’Acte Uniforme OHADA portant Droit Commercial Général accorde au locataire ayant exploité pendant au moins 2 ans un droit au renouvellement (ou indemnité d’éviction).',
    },
    sessions: [
      {
        id: 'l2_dco_s1',
        title: 'Séance 1 : Fonds de commerce & Clientèle',
        durationHours: 6,
        objective: 'Évaluer et protéger les actifs incorporels d’un commerce.',
        lessonBody:
          'Le fonds de commerce regroupe les éléments nécessaires pour attirer et retenir la clientèle : clientèle et achalandage (élément essentiel), nom commercial, enseigne, droit au bail, licences et matériel. Il peut être vendu ou donné en garantie (nantissement).',
        concreteExample:
          'Céder un fonds de commerce sans sa clientèle ni son emplacement clé n’est qu’une simple vente de meubles d’occasion.',
        checkQuestion: 'Quel élément est considéré comme l’âme indispensable sans laquelle il n’existe pas de fonds de commerce ?',
        checkOptions: ['La clientèle', 'Uniquement un véhicule de tourisme', 'Les dettes fiscales', 'Le stock périmé'],
        correctIndex: 0,
        checkExplanation: 'Pas de clientèle = pas de fonds de commerce.',
      },
      {
        id: 'l2_dco_s2',
        title: 'Séance 2 : Bail à usage professionnel & Nantissement bancaire',
        durationHours: 6,
        objective: 'Sécuriser son local commercial et mobiliser du crédit.',
        lessonBody:
          'En droit OHADA, après 2 années d’exploitation conforme, le locataire acquiert le droit au renouvellement de son bail professionnel. Ce droit stabilise la valeur du commerce et permet de nantir le fonds pour obtenir des crédits bancaires.',
        concreteExample:
          'Le bailleur qui refuse le renouvellement sans motif légitime doit verser une indemnité d’éviction réparant la perte de clientèle.',
        checkQuestion: 'Au bout de combien d’années d’exploitation conforme le preneur OHADA acquiert-il le droit au renouvellement du bail professionnel ?',
        checkOptions: ['2 ans', '20 ans', '1 semaine', 'Jamais'],
        correctIndex: 0,
        checkExplanation: 'L’AUDCG fixe ce délai protecteur à 2 années.',
      },
    ],
    quizQuestions: [
      {
        question: 'Donner son fonds de commerce en garantie d’un prêt bancaire sans perdre la possession de son magasin s’appelle :',
        options: ['Le nantissement du fonds de commerce', 'La faillite immédiate', 'La donation gratuite', 'La résiliation du bail'],
        correctIndex: 0,
        explanation: 'Le nantissement est une sûreté sans dépossession inscrite au RCCM.',
      },
    ],
  },

  // ================= L2 SEMESTRE 2 (7 cours) =================
  {
    id: 'l2_compta_gest',
    name: 'Comptabilité de Gestion',
    code: 'L2-S2-CGE',
    totalHours: 14,
    semester: 2,
    skillDomain: 'economie',
    description: 'Coûts complets, imputation rationnelle, coûts partiels (direct costing), seuil de rentabilité et méthode ABC.',
    simType: 'accounting',
    keyTopics: ['Seuil de rentabilité', 'Marge sur coût variable', 'Méthode ABC'],
    practiceScenario: {
      roleTitle: 'Contrôleur de Gestion — Calcul de Point Mort',
      companyContext:
        'Une ligne de production vend 10 000 CDF par unité, avec 6 000 CDF de coût variable unitaire. Les charges fixes annuelles s’élèvent à 24 000 000 CDF.',
      taskPrompt: 'Calculez le Seuil de Rentabilité en chiffre d’affaires (en CDF).',
      inputType: 'number',
      inputLabel: 'Seuil de Rentabilité CA (CDF)',
      unit: 'CDF',
      expectedNumber: 60000000,
      tolerance: 1000,
      stepByStepHint:
        'Taux de marge sur coût variable = (10 000 - 6 000) / 10 000 = 40 % (0,40). SR (en CA) = Charges fixes (24 000 000) / 0,40 = 60 000 000 CDF (soit 6 000 unités).',
    },
    sessions: [
      {
        id: 'l2_cge_s1',
        title: 'Séance 1 : Marge sur Coût Variable & Seuil de Rentabilité',
        durationHours: 7,
        objective: 'Calculer le point mort en valeur, en volume et en date exacte.',
        lessonBody:
          'Contrairement à la comptabilité financière orientée vers l’extérieur, la comptabilité de gestion éclaire les décisions internes : quel produit rapporte vraiment ? À quel chiffre d’affaires couvre-t-on toutes les charges fixes ? SR = Charges fixes / Taux de MCV.',
        concreteExample:
          'Un produit avec faible marge unitaire peut être gardé s’il contribue positivement à absorber des frais fixes d’usine.',
        checkQuestion: 'Si le taux de marge sur coût variable est de 25 % et les charges fixes de 10 000 000 CDF, le seuil de rentabilité vaut :',
        checkOptions: ['40 000 000 CDF', '2 500 000 CDF', '25 000 000 CDF', '12 500 000 CDF'],
        correctIndex: 0,
        checkExplanation: '10 000 000 / 0,25 = 40 000 000 CDF.',
      },
      {
        id: 'l2_cge_s2',
        title: 'Séance 2 : Coûts complets vs Méthode ABC (Activity-Based Costing)',
        durationHours: 7,
        objective: 'Éviter les subventions croisées qui faussent les prix.',
        lessonBody:
          'Répartir les frais généraux au prorata des heures de main-d’œuvre pénalise les produits simples fabriqués en grande série et sous-estime le coût réel des petites commandes complexes. La méthode ABC impute les charges indirectes selon les vrais inducteurs d’activité (nombre de réglages, livraisons, factures).',
        concreteExample:
          'Facturer 15 petites commandes urgentes consomme 15 fois plus de temps administratif qu’une grosse commande unique.',
        checkQuestion: 'Quel avantage majeur offre la méthode ABC par rapport à une répartition uniforme des frais indirects ?',
        checkOptions: [
          'Elle reflète la consommation réelle d’activités (réglages, logistique) par chaque produit ou client',
          'Elle supprime toutes les charges fixes',
          'Elle interdit les ventes en gros',
          'Elle évite d’utiliser les coûts d’achat',
        ],
        correctIndex: 0,
        checkExplanation: 'ABC révèle la vraie rentabilité par client et par gamme.',
      },
    ],
    quizQuestions: [
      {
        question: 'Prix = 5 000 CDF, coût variable = 3 000 CDF, charges fixes = 8 000 000 CDF. Combien d’unités au point mort ?',
        options: ['4 000 unités', '1 600 unités', '2 667 unités', '8 000 unités'],
        correctIndex: 0,
        explanation: '8 000 000 / (5 000 - 3 000) = 4 000 unités.',
      },
    ],
  },
  {
    id: 'l2_projet',
    name: 'Gestion de Projet',
    code: 'L2-S2-PRJ',
    totalHours: 12,
    semester: 2,
    skillDomain: 'logique',
    description: 'Découpage WBS, diagramme de Gantt, méthode du chemin critique (PERT/CPM), suivi budgétaire EVM et risques.',
    simType: 'project_gantt',
    keyTopics: ['WBS & Gantt', 'Chemin critique (PERT)', 'Gestion des risques'],
    practiceScenario: {
      roleTitle: 'Chef de Projet — Construction d’Entrepôt',
      companyContext:
        'Un projet comporte : Tâche A (Fondations : 4 semaines), puis deux branches parallèles : B1 (Murs & Toiture : 6 sem) et B2 (Commande transformateur : 3 sem), suivies de C (Mise en service : 2 sem) qui attend B1 ET B2.',
      taskPrompt: 'Quelle est la durée minimale totale du projet sur le chemin critique (en semaines) ?',
      inputType: 'number',
      inputLabel: 'Durée chemin critique (semaines)',
      unit: 'semaines',
      expectedNumber: 12,
      tolerance: 0.1,
      stepByStepHint:
        'Branche 1 (A + B1 + C) = 4 + 6 + 2 = 12 semaines. Branche 2 (A + B2 + C) = 4 + 3 + 2 = 9 semaines. Le chemin le plus long (critique) impose 12 semaines !',
    },
    sessions: [
      {
        id: 'l2_prj_s1',
        title: 'Séance 1 : WBS, Gantt et Chemin Critique (PERT/CPM)',
        durationHours: 6,
        objective: 'Identifier les tâches à marge nulle qui dictent la date de livraison.',
        lessonBody:
          'On découpe tout projet en lots livrables (WBS), on ordonnance les dépendances, puis on calcule le chemin critique (la séquence la plus longue sans marge libre). Tout retard sur le chemin critique retarde la livraison finale ; les autres tâches disposent d’une marge.',
        concreteExample:
          'Dans notre entrepôt, la tâche B2 dispose de 3 semaines de marge, tandis que B1 est critique.',
        checkQuestion: 'Une tâche appartenant au chemin critique a une marge totale égale à :',
        checkOptions: ['Zéro (tout retard sur elle retarde la fin du projet)', 'Infinie', 'Toujours 30 jours', 'Négative par défaut'],
        correctIndex: 0,
        checkExplanation: 'Par définition, le chemin critique présente une marge nulle.',
      },
      {
        id: 'l2_prj_s2',
        title: 'Séance 2 : Triangle Coût-Délai-Qualité & Gestion des Risques',
        durationHours: 6,
        objective: 'Piloter les aléas avant qu’ils ne bloquent le chantier.',
        lessonBody:
          'Chaque projet équilibre Périmètre/Qualité, Délais et Coûts. Un registre des risques évalue Probabilité × Gravité et prépare à l’avance des plans de mitigation (fournisseur de secours, provision pour imprévus).',
        concreteExample:
          'Identifier dès le jour 1 un risque de retard douanier permet de lancer la commande critique en avance.',
        checkQuestion: 'Si le client ajoute des fonctionnalités majeures à mi-parcours sans rallonger ni budget ni délai :',
        checkOptions: [
          'La qualité technique ou la faisabilité globale est directement menacée (dérive de périmètre)',
          'Le projet se termine 2 fois plus vite sans effort',
          'Les coûts baissent automatiquement',
          'Le chemin critique disparaît',
        ],
        correctIndex: 0,
        checkExplanation: 'Le triangle Qualité-Coût-Délai impose un arbitrage transparent face à tout ajout.',
      },
    ],
    quizQuestions: [
      {
        question: 'Si une tâche hors chemin critique dispose d’une marge libre de 4 jours et prend 2 jours de retard :',
        options: [
          'La date finale du projet reste intacte',
          'Tout le projet prend 6 jours de retard',
          'Le projet échoue immédiatement',
          'Le budget double automatiquement',
        ],
        correctIndex: 0,
        explanation: 'Le retard reste inférieur à la marge disponible.',
      },
    ],
  },
  {
    id: 'l2_droit_travail',
    name: 'Droit du Travail',
    code: 'L2-S2-DTR',
    totalHours: 10,
    semester: 2,
    skillDomain: 'social',
    description: 'Contrat CDI/CDD, période d’essai, durée légale, rupture motivée, sécurité sociale et dialogue social.',
    simType: 'hr_payroll',
    keyTopics: ['CDD vs CDI', 'Licenciement motivé', 'Hygiène & Sécurité sociale'],
    practiceScenario: {
      roleTitle: 'Directeur Juridique & RH',
      companyContext:
        'Un salarié en CDI commet une première erreur bénigne non intentionnelle. Un chef d’équipe veut le renvoyer sur-le-champ sans préavis ni indemnité ni entretien.',
      taskPrompt: 'Que risque juridiquement l’entreprise devant le Tribunal du Travail ?',
      inputType: 'choice',
      inputLabel: 'Analyse juridique sociale',
      options: [
        'Condamnation pour licenciement abusif (sans motif valable ni procédure légale) avec dommages-intérêts élevés',
        'Aucune conséquence, tout salarié peut être chassé sans motif ni préavis',
        'L’entreprise reçoit une prime fiscale',
        'Le salarié doit payer le loyer des bureaux',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Le licenciement sans préavis exige une faute lourde caractérisée et une procédure disciplinaire respectant le droit de la défense.',
    },
    sessions: [
      {
        id: 'l2_dtr_s1',
        title: 'Séance 1 : Formation du contrat — CDI, CDD et Lien de Subordination',
        durationHours: 5,
        objective: 'Qualifier un contrat de travail face à une prestation indépendante.',
        lessonBody:
          'Trois critères définissent le contrat de travail : prestation de travail, rémunération, et lien de subordination juridique (horaires, ordres, contrôle disciplinaire). Le CDI est le contrat de droit commun pour les emplois permanents ; le CDD est strictement encadré dans sa durée et ses renouvellements.',
        concreteExample:
          'Enchaîner des CDD illimités sur un poste permanent expose à une requalification judiciaire en CDI.',
        checkQuestion: 'Quel critère distingue principalement le salarié du prestataire indépendant ?',
        checkOptions: [
          'Le lien de subordination juridique (direction, ordres, contrôle disciplinaire)',
          'Le port d’une montre',
          'La possession d’une voiture',
          'Le paiement en billets neufs',
        ],
        correctIndex: 0,
        checkExplanation: 'La subordination juridique caractérise le salariat.',
      },
      {
        id: 'l2_dtr_s2',
        title: 'Séance 2 : Rupture du contrat, préavis, sécurité sociale & prévention des litiges',
        durationHours: 5,
        objective: 'Sécuriser les procédures disciplinaires et la protection sociale.',
        lessonBody:
          'Tout licenciement doit reposer sur un motif réel et sérieux (ou faute lourde prouvée) et respecter convocation écrite, droit d’explication, préavis et remise du certificat de travail + solde de tout compte.',
        concreteExample:
          'Tenir un dossier disciplinaire écrit (avertissements motivés) protège la justice envers le salarié comme la sécurité juridique de l’employeur.',
        checkQuestion: 'Lors d’un départ d’un salarié, quel document l’employeur doit-il obligatoirement remettre ?',
        checkOptions: [
          'Le certificat de travail et le décompte final (solde de tout compte)',
          'Uniquement une poignée de main',
          'Les statuts notariés de la société',
          'Le mot de passe du serveur comptable',
        ],
        correctIndex: 0,
        checkExplanation: 'Certificat de travail et solde de tout compte sont des obligations légales impératives.',
      },
    ],
    quizQuestions: [
      {
        question: 'Les 3 éléments constitutifs du contrat de travail sont :',
        options: [
          'Prestation de travail, rémunération et lien de subordination',
          'Capital social, dividende et bilan',
          'Facture proforma, TVA et RCCM',
          'Brevet, enseigne et bail commercial',
        ],
        correctIndex: 0,
        explanation: 'C’est la définition universelle du contrat de travail.',
      },
    ],
  },
  {
    id: 'l2_droit_admin',
    name: 'Droit Administratif',
    code: 'L2-S2-DAD',
    totalHours: 10,
    semester: 2,
    skillDomain: 'social',
    description: 'Actes administratifs unilatéraux, service public, marchés publics transparents et recours pour excès de pouvoir.',
    simType: 'law_case',
    keyTopics: ['Service public', 'Marchés publics', 'Recours administratif'],
    practiceScenario: {
      roleTitle: 'Directeur Soumissions — Entreprise candidate aux Marchés Publics',
      companyContext:
        'Un ministère attribue un grand marché de fournitures de gré à gré sans appel d’offres ni urgence impérieuse légale, écartant votre entreprise qui remplissait tous les critères.',
      taskPrompt: 'Quel principe fondamental des marchés publics est violé et quel recours s’ouvre ?',
      inputType: 'choice',
      inputLabel: 'Droit administratif appliqué',
      options: [
        'Violation de la mise en concurrence et égalité de traitement : recours administratif puis contentieux d’annulation pour excès de pouvoir',
        'Aucun recours n’existe jamais contre une décision administrative',
        'Il faut saisir uniquement le code de la route',
        'L’administration peut attribuer librement sans règle ni publication',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Les marchés publics obéissent à la liberté d’accès, égalité de traitement des candidats et transparence des procédures.',
    },
    sessions: [
      {
        id: 'l2_dad_s1',
        title: 'Séance 1 : Principe de légalité, Service public et Actes administratifs',
        durationHours: 5,
        objective: 'Comprendre les prérogatives et limites juridiques de l’Administration.',
        lessonBody:
          'L’Administration agit pour l’intérêt général via des services publics régis par les lois de Rolland : Continuité, Égalité, Mutabilité (adaptation). Ses décisions unilatérales restent soumises au principe de légalité et au contrôle du juge administratif.',
        concreteExample:
          'Une autorisation retirée arbitrairement sans base légale peut être attaquée par un recours pour excès de pouvoir.',
        checkQuestion: 'Quelles sont les 3 grandes lois fondamentales du Service Public ?',
        checkOptions: [
          'Continuité, Égalité devant le service et Mutabilité (adaptation)',
          'Secret, Profit maximum et Privilège',
          'Hasard, Lenteur et Monopole privé',
          'Taxe, Amende et Saisie',
        ],
        correctIndex: 0,
        checkExplanation: 'Continuité, Égalité, Mutabilité forment les "lois de Rolland".',
      },
      {
        id: 'l2_dad_s2',
        title: 'Séance 2 : Passation des Marchés Publics & Partenariats Public-Privé',
        durationHours: 5,
        objective: 'Répondre en conformité absolue aux appels d’offres publics.',
        lessonBody:
          'Remporter un marché public exige régularité fiscale, attestation sociale, capacité technique et offre économiquement la plus avantageuse. Connaître les délais de recours protège les entreprises sérieuses.',
        concreteExample:
          'Toujours vérifier le dossier d’appel d’offres (DAO) ligne par ligne : une pièce fiscale périmée entraîne le rejet automatique.',
        checkQuestion: 'Quel principe garantit à toute PME qualifiée le droit de concourir à un marché public ?',
        checkOptions: [
          'La liberté d’accès, la transparence et l’égalité de traitement des candidats',
          'Le choix secret sans avis public',
          'L’exclusion des nouvelles entreprises',
          'L’absence de cahier des charges',
        ],
        correctIndex: 0,
        checkExplanation: 'Transparence et mise en concurrence garantissent la meilleure utilisation de l’argent public.',
      },
    ],
    quizQuestions: [
      {
        question: 'Quel recours permet à un citoyen ou une entreprise de demander l’annulation d’une décision administrative illégale ?',
        options: [
          'Le recours pour excès de pouvoir (après recours préalable si requis)',
          'La rupture du contrat de bail',
          'L’amortissement dégressif',
          'Le billet à ordre',
        ],
        correctIndex: 0,
        explanation: 'Le juge administratif contrôle la légalité des actes administratifs.',
      },
    ],
  },
  {
    id: 'l2_entrepreneuriat',
    name: 'Entrepreneuriat (EGPME)',
    code: 'L2-S2-ENT',
    totalHours: 14,
    semester: 2,
    skillDomain: 'economie',
    description: 'Business Model Canvas, plan d’affaires bancable, validation client (MVP), gestion de trésorerie startup et levée de fonds.',
    simType: 'entrepreneurship',
    keyTopics: ['Business Model Canvas', 'MVP & Validation marché', 'Plan d’affaires bancable'],
    practiceScenario: {
      roleTitle: 'Fondateur EGPME — Pitch Investisseur & Banque',
      companyContext:
        'Votre startup consomme 2 500 000 CDF par mois net en charges d’exploitation au-dessus de ses encaissements actuels ("Burn rate") et dispose de 20 000 000 CDF en banque.',
      taskPrompt: 'De combien de mois de survie ("Runway") disposez-vous avant d’être à court de trésorerie ?',
      inputType: 'number',
      inputLabel: 'Runway (mois)',
      unit: 'mois',
      expectedNumber: 8,
      tolerance: 0.2,
      stepByStepHint:
        'Runway = Trésorerie disponible (20 000 000) / Consommation mensuelle nette (2 500 000) = 8 mois.',
    },
    sessions: [
      {
        id: 'l2_ent_s1',
        title: 'Séance 1 : De l’Idée au Business Model Canvas validé sur le terrain',
        durationHours: 7,
        objective: 'Tester l’appétit réel des clients payants avant d’investir lourdement.',
        lessonBody:
          'L’erreur fatale de 70 % des créateurs est de construire pendant 1 an dans le secret sans avoir vendu un seul prototype. Le Produit Minimum Viable (MVP) teste la proposition de valeur contre de vraies précommandes ou paiements réels dès le premier mois.',
        concreteExample:
          'Obtenir 10 lettres d’intention ou acomptes clients vaut plus que 50 pages de suppositions.',
        checkQuestion: 'Pourquoi lancer un Produit Minimum Viable (MVP) très tôt auprès de vrais clients ?',
        checkOptions: [
          'Pour valider la demande réelle et corriger l’offre à moindre coût avant le passage à l’échelle',
          'Pour éviter d’avoir des clients',
          'Pour dépenser tout le capital dans un siège luxueux',
          'Pour supprimer la comptabilité',
        ],
        correctIndex: 0,
        checkExplanation: 'Le MVP réduit le risque financier en validant l’usage et le paiement.',
      },
      {
        id: 'l2_ent_s2',
        title: 'Séance 2 : Plan d’Affaires Bancable, Runway & Dilution',
        durationHours: 7,
        objective: 'Convaincre banquiers ou investisseurs avec des chiffres réalistes.',
        lessonBody:
          'Un Business Plan bancable expose : problème résolu, taille de marché réaliste, avantage compétitif, compte de résultat prévisionnel sur 3 ans, plan de trésorerie mensuel de la 1re année (critique !) et garanties ou traction prouvée.',
        concreteExample:
          'Céder 20 % des parts pour obtenir le capital qui multiplie par 5 la valeur de l’entreprise enrichit le fondateur (80 % d’un grand gâteau > 100 % d’un gâteau minuscule).',
        checkQuestion: 'Quel tableau intéresse en priorité une banque qui examine votre demande de crédit PME ?',
        checkOptions: [
          'Le plan de trésorerie mensuel démontrant la capacité à rembourser les échéances à date fixe',
          'Uniquement les photos de l’équipe',
          'Un slogan publicitaire sans chiffres',
          'Uniquement les ventes espérées dans 15 ans',
        ],
        correctIndex: 0,
        checkExplanation: 'La banque prête sur la capacité prouvée de remboursement et la solidité de la trésorerie.',
      },
    ],
    quizQuestions: [
      {
        question: 'Cash en banque = 15 000 000 CDF ; burn rate net = 3 000 000 CDF/mois. Quel est le Runway ?',
        options: ['5 mois', '12 mois', '3 mois', '15 mois'],
        correctIndex: 0,
        explanation: '15 M / 3 M = 5 mois.',
      },
    ],
  },
  {
    id: 'l2_anglais_aff',
    name: 'Anglais des Affaires',
    code: 'L2-S2-ANG',
    totalHours: 10,
    semester: 2,
    skillDomain: 'langage',
    description: 'Négociation commerciale internationale, présentation de pitch deck, clauses contractuelles et réunions en anglais.',
    simType: 'reading',
    keyTopics: ['Negotiation phrases', 'Pitching investors', 'Contract clauses'],
    practiceScenario: {
      roleTitle: 'Export & Partnership Manager',
      companyContext:
        'En visioconférence avec des investisseurs à Londres/Nairobi, vous voulez annoncer votre seuil de rentabilité et votre marge nette en termes financiers exacts.',
      taskPrompt: 'Comment traduit-on exactement "Seuil de rentabilité" et "Fonds de roulement" en anglais des affaires ?',
      inputType: 'choice',
      inputLabel: 'Business English exact',
      options: [
        'Break-even Point & Working Capital',
        'Money Wall & Rolling Fund',
        'Start Line & Pocket Bag',
        'Profit End & Fixed Desk',
      ],
      expectedOptionIndex: 0,
      stepByStepHint:
        'Break-even point = Seuil de rentabilité ; Working Capital = Fonds de roulement ; Net Working Capital Requirement = BFR.',
    },
    sessions: [
      {
        id: 'l2_ang2_s1',
        title: 'Séance 1 : Negotiating Terms, Prices & Contracts in English',
        durationHours: 5,
        objective: 'Négocier fermement tout en préservant la relation partenaire.',
        lessonBody:
          'Formules clés de négociation : "We can agree to a 5% discount provided that payment is made upon delivery", "Let us explore a mutually beneficial solution", "Subject to board approval".',
        concreteExample:
          'Conditionner toujours une concession de prix à une contrepartie (volume minimum ou délai de paiement plus court).',
        checkQuestion: 'Que signifie la clause "Provided that payment is received within 15 days" ?',
        checkOptions: [
          'À condition que le paiement soit reçu sous 15 jours',
          'Le paiement n’est jamais exigé',
          'Livraison après 15 ans',
          'Remise automatique sans paiement',
        ],
        correctIndex: 0,
        checkExplanation: '"Provided that" introduit une condition juridique contraignante.',
      },
      {
        id: 'l2_ang2_s2',
        title: 'Séance 2 : Delivering an Executive Pitch & Handling Q&A',
        durationHours: 5,
        objective: 'Présenter un projet chiffré en 2 minutes devant un jury international.',
        lessonBody:
          'Structure claire : "We solve [problem] for [market] with [traction/metrics]. Our gross margin stands at 42%, and we are raising capital to scale regionally."',
        concreteExample:
          'Conclure un pitch par une demande précise : montant recherché, usage des fonds et horizon de rentabilité.',
        checkQuestion: 'Dans un pitch en anglais, "Our gross margin stands at 42%" indique :',
        checkOptions: ['Notre marge brute s’établit à 42 %', 'Nos dettes ont augmenté de 42 %', 'Nous avons 42 employés', 'Nos prix baissent de 42 %'],
        correctIndex: 0,
        checkExplanation: 'Gross margin = Marge brute.',
      },
    ],
    quizQuestions: [
      {
        question: 'Que désigne "Return on Investment (ROI)" ?',
        options: ['Le retour sur investissement', 'Le retour de marchandise défectueuse', 'La retenue sur salaire', 'Le registre du commerce'],
        correctIndex: 0,
        explanation: 'ROI mesure le rendement d’un investissement par rapport à son coût.',
      },
    ],
  },
  {
    id: 'l2_ro',
    name: 'Recherche Opérationnelle (R.O.)',
    code: 'L2-S2-ROP',
    totalHours: 14,
    semester: 2,
    skillDomain: 'logique',
    description: 'Programmation linéaire (méthode graphique et Simplexe), optimisation des profits sous contraintes, transport et graphes.',
    simType: 'production_ro',
    keyTopics: ['Programmation linéaire', 'Contraintes & Simplexe', 'Optimisation transport'],
    practiceScenario: {
      roleTitle: 'Ingénieur Décisionnel — Optimisation d’Usine',
      companyContext:
        'Vous fabriquez des chaises (marge 30 USD, 2h d’atelier) et des tables (marge 50 USD, 4h d’atelier). Vous disposez de 40 heures d’atelier maximum et devez produire au moins 0 de chaque (x >= 0, y >= 0, avec une demande max de 12 chaises : x <= 12).',
      taskPrompt: 'Pour maximiser la marge totale Z = 30x + 50y sous 2x + 4y <= 40 et x <= 12, quelle marge maximale Z (en USD) obtenez-vous au sommet optimal (x=12, y=4) ?',
      inputType: 'number',
      inputLabel: 'Marge maximale Z (USD)',
      unit: 'USD',
      expectedNumber: 560,
      tolerance: 1,
      stepByStepHint:
        'La chaise rapporte 30/2 = 15 USD/heure d’atelier, contre 50/4 = 12,5 USD/heure pour la table ! On sature d’abord x=12 chaises (24h), puis les 16h restantes donnent y=4 tables -> Z = 30(12) + 50(4) = 360 + 200 = 560 USD.',
    },
    sessions: [
      {
        id: 'l2_ro_s1',
        title: 'Séance 1 : Programmation Linéaire & Sommets du Polyèdre des Contraintes',
        durationHours: 7,
        objective: 'Formuler fonction objectif (Max Z) et contraintes techniques.',
        lessonBody:
          'La Recherche Opérationnelle résout mathématiquement l’allocation optimale de ressources limitées (heures, budget, camions). Le théorème fondamental montre que l’optimum d’un programme linéaire se trouve toujours sur un des sommets de la zone admissible.',
        concreteExample:
          'Comparer la marge par ressource rare (heure machine) oriente immédiatement vers les sommets gagnants avant même d’itérer le Simplexe.',
        checkQuestion: 'Dans un programme linéaire, où se situe toujours la solution optimale (lorsqu’elle est bornée) ?',
        checkOptions: [
          'Sur l’un des sommets (points extrêmes) du domaine des contraintes admissibles',
          'Toujours à l’origine (0, 0) même pour maximiser',
          'À l’extérieur des contraintes',
          'Uniquement au centre géométrique',
        ],
        correctIndex: 0,
        checkExplanation: 'C’est le théorème fondamental de la programmation linéaire (Dantzig / Simplexe).',
      },
      {
        id: 'l2_ro_s2',
        title: 'Séance 2 : Problèmes de Transport, Plus Court Chemin & Décision en Entreprise',
        durationHours: 7,
        objective: 'Minimiser les coûts logistiques entre entrepôts et points de vente.',
        lessonBody:
          'De l’algorithme de Dijkstra (plus court chemin routier) au problème du transport (minimiser les kilomètres × tonnes entre 3 usines et 8 dépôts), la R.O. génère des millions d’économies logistiques chaque année.',
        concreteExample:
          'Affecter chaque dépôt à l’usine optimisant le coût marginal global plutôt que le seul tarif unitaire apparent.',
        checkQuestion: 'L’algorithme du Simplexe progresse :',
        checkOptions: [
          'De sommet admissible en sommet adjacent en améliorant strictement la fonction objectif à chaque pivot',
          'Par tirage au sort aléatoire',
          'En ignorant les contraintes de capacité',
          'En divisant les ventes par zéro',
        ],
        correctIndex: 0,
        checkExplanation: 'Le Simplexe pivote le long des arêtes jusqu’à ce qu’aucun coût marginal réduit ne soit améliorable.',
      },
    ],
    quizQuestions: [
      {
        question: 'Maximiser Z = 40x + 30y sous x + y <= 10, x >= 0, y >= 0. Quelle est la valeur maximale de Z ?',
        options: ['400 (en x=10, y=0)', '300 (en x=0, y=10)', '350', '700'],
        correctIndex: 0,
        explanation: 'x rapporte 40 par unité contre 30 pour y : saturer x=10 donne Z = 400.',
      },
    ],
  },
];

export const STAGES_L1_L2: AcademicStage[] = [
  {
    id: 'stage_u1',
    order: 11,
    title: 'Licence 1 (L1) — Sciences Commerciales, Financières & EGPME',
    subtitle: 'Programme intégral L1 (Semestre 1 & Semestre 2 — 15 cours) avec pratique réelle d’entreprise',
    category: 'universite',
    ageLabel: '19 ans',
    nextAge: 20,
    years: '19 ans · Licence 1 (L1) AEHS',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Collège L1 · Sciences Commerciales & EGPME',
    totalHours: 176,
    iqTimerSeconds: 45,
    description:
      'Première année universitaire complète : maîtrisez les 8 cours fondamentaux du Semestre 1 (Bureautique, Analyse, Algèbre, Droit Civil & Constitutionnel, TCOE, Anglais, Éducit, Statistique) et les 7 cours du Semestre 2 (Math Financière, Management, Docom, Microéconomie, Comptabilité Financière, Marketing, Macroéconomie) par la pratique réelle.',
    milestoneTitle: 'Attestation de Passage L1 — Sciences Commerciales & EGPME',
    courses: L1_COURSES,
    workshop: {
      id: 'ws_u1',
      typeLabel: 'Stage d’Observation L1 en Entreprise',
      title: 'Immersion Polyvalente en Entreprise : Bureautique, Facturation & Gestion',
      location: 'Entreprise Partenaire · Service Commercial & Comptable',
      description: 'Relier vos 15 cours de L1 dans une mission réelle d’observation et de pratique.',
      situation:
        'Vous effectuez votre stage L1 dans une PME commerciale. Le gérant vous demande d’automatiser son tableau Excel des ventes, vérifier la conformité d’une Facture d’Avoir et calculer les intérêts d’un placement de trésorerie à 90 jours.',
      tasks: [
        'Proposer la formule Excel conditionnelle (=SOMME.SI) adaptée.',
        'Justifier l’émission d’une Facture d’Avoir pour un retour client.',
        'Calculer l’intérêt simple d’un placement de 2 000 000 CDF à 12 % sur 90 jours.',
      ],
      reflectionPrompt: 'Rédigez votre rapport de stage d’observation L1 :',
    },
    passageExamQuestions: [
      {
        question: 'Un placement de 10 000 000 CDF à intérêts simples de 9 %/an pendant 120 jours (base 360j) rapporte :',
        options: ['300 000 CDF', '900 000 CDF', '150 000 CDF', '450 000 CDF'],
        correctIndex: 0,
        explanation: '10 000 000 × 0,09 × (120/360) = 300 000 CDF.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Si le profit P(q) = -2q² + 32q - 20, pour quelle quantité q le profit est-il maximal ?',
        options: ['q = 8', 'q = 16', 'q = 4', 'q = 32'],
        correctIndex: 0,
        explanation: 'P’(q) = -4q + 32 = 0 => q = 8.',
        difficulty: 'avance',
      },
      {
        question: 'Lorsqu’un bien a une élasticité-prix de -2,0, une baisse de prix de 10 % provoque une hausse des quantités de :',
        options: ['+20 %', '+5 %', '+2 %', '+10 %'],
        correctIndex: 0,
        explanation: '(-2,0) × (-10 %) = +20 %.',
        difficulty: 'intermediaire',
      },
      {
        question: 'En comptabilité SYSCOHADA, pour corriger à la baisse une facture déjà comptabilisée suite à un retour client, on émet :',
        options: ['Une Facture d’Avoir', 'Une Facture Proforma', 'Un bon de livraison seul', 'Une réévaluation du capital'],
        correctIndex: 0,
        explanation: 'La facture d’avoir constate légalement le retour ou la réduction accordée.',
        difficulty: 'base',
      },
      {
        question: 'Dans la série ordonnée [200, 250, 300, 350, 4 900], la valeur centrale insensible à 4 900 est :',
        options: ['La médiane = 300', 'La moyenne = 1 200', 'L’étendue = 4 700', 'Le total = 6 000'],
        correctIndex: 0,
        explanation: 'La médiane (300) reflète fidèlement le centre de la distribution.',
        difficulty: 'base',
      },
    ],
  },
  {
    id: 'stage_u2',
    order: 12,
    title: 'Licence 2 (L2) — Sciences Commerciales, Financières & EGPME',
    subtitle: 'Programme L2 [Proposition / À valider avec le programme officiel] (S1 & S2 — 16 cours) · Cœur métier d’entreprise',
    category: 'universite',
    ageLabel: '20 ans',
    nextAge: 21,
    years: '20 ans · Licence 2 (L2) AEHS',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Collège L2 · Hautes Études Commerciales & EGPME',
    totalHours: 198,
    iqTimerSeconds: 45,
    description:
      '[Proposition / À valider] Année charnière de maîtrise professionnelle : les 9 cours du Semestre 1 (Compta Sociétés, Analyse Financière, Gestion Financière, GRH, Production, Enquête, Droit Fiscal RDC [source : référentiel à valider], Stats 2, Droit Commercial OHADA) et les 7 cours du Semestre 2 (Compta Gestion, Projet, Droit Travail, Droit Admin, Entrepreneuriat, Business English, R.O.) pratiqués sur cas réels.',
    milestoneTitle: 'Attestation Supérieure L2 — Maîtrise Gestion & EGPME',
    courses: L2_COURSES,
    workshop: {
      id: 'ws_u2',
      typeLabel: 'Stage Pratique L2 en Direction d’Entreprise',
      title: 'Diagnostic Global de Direction L2 (Finance, Fiscalité, GRH & R.O.)',
      location: 'Direction Financière & Opérationnelle · Entreprise Pilote',
      description: 'Piloter une mission transversale mobilisant tous les piliers de L2.',
      situation:
        'Une PME vous confie son diagnostic L2 : FR = 14 M, BFR = 11 M ; TVA collectée = 4,8 M, TVA déductible = 3,1 M ; projet d’investissement de 15 M avec VAN = +3,6 M ; et une ligne de production ayant 20 % de turnover annuel.',
      tasks: [
        'Calculer la Trésorerie Nette (FR - BFR) et la TVA nette à reverser à la DGI.',
        'Décider de valider ou non l’investissement (VAN > 0) et calculer son Indice de Profitabilité.',
        'Proposer deux mesures GRH/Droit du Travail pour réduire le turnover sans licenciement abusif.',
      ],
      reflectionPrompt: 'Soumettez votre rapport de stage pratique L2 :',
    },
    passageExamQuestions: [
      {
        question: 'Une PME a Ressources Stables = 40 M, Actif Immobilisé = 28 M, Actif Circulant = 18 M, Passif Circulant = 10 M. Sa Trésorerie Nette vaut :',
        options: ['+4 M', '+20 M', '-4 M', '+8 M'],
        correctIndex: 0,
        explanation: 'FR = 40 - 28 = 12 M ; BFR = 18 - 10 = 8 M ; TN = 12 - 8 = +4 M.',
        difficulty: 'avance',
      },
      {
        question: 'Charges fixes = 18 000 000 CDF, Prix = 12 000 CDF, Coût variable = 7 200 CDF. Seuil de rentabilité en CA ?',
        options: ['45 000 000 CDF', '36 000 000 CDF', '25 000 000 CDF', '60 000 000 CDF'],
        correctIndex: 0,
        explanation: 'Taux MCV = (12 000 - 7 200)/12 000 = 40 % ; SR = 18 M / 0,40 = 45 000 000 CDF.',
        difficulty: 'avance',
      },
      {
        question: 'Un test statistique donne une p-value = 0,024 au seuil alpha = 5 %. Quelle est la conclusion ?',
        options: [
          'Rejeter H0 : résultat statistiquement significatif',
          'Accepter H0 car 0,024 > 0,05',
          'Doubler l’échantillon sans raison',
          'Annuler la régression',
        ],
        correctIndex: 0,
        explanation: '0,024 < 0,05 entraîne le rejet de H0.',
        difficulty: 'intermediaire',
      },
      {
        question: 'En R.O., si Produit X rapporte 60 USD en 3h (20 USD/h) et Produit Y rapporte 75 USD en 5h (15 USD/h) avec 30h max (X <= 8), combien produire pour maximiser la marge ?',
        options: [
          'X = 8 et Y = 1 (car 8×3 = 24h, il reste 6h pour Y => marge 480 + 75 = 555 USD)',
          'X = 0 et Y = 6 (marge 450 USD)',
          'X = 10 et Y = 0 (impossible car X <= 8)',
          'X = 2 et Y = 4',
        ],
        correctIndex: 0,
        explanation: 'On sature d’abord le produit à plus forte marge par heure rare (X=8 => 24h), puis Y avec les 6h restantes (1 unité).',
        difficulty: 'avance',
      },
      {
        question: 'En Droit Fiscal, la TVA nette à reverser est égale à :',
        options: [
          'TVA collectée sur ventes moins TVA déductible sur achats conformes',
          'TVA collectée plus chiffre d’affaires HT',
          '16 % du capital social',
          'Uniquement les amendes de retard',
        ],
        correctIndex: 0,
        explanation: 'La TVA est neutre : on reverse l’écart entre TVA facturée et TVA récupérable.',
        difficulty: 'base',
      },
    ],
  },
];
