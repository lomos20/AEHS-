export type QpucPhase = '9_points_gagnants' | '4_a_la_suite' | 'face_a_face';

export interface QpucQuestion {
  id: string;
  phase: QpucPhase;
  domain: 'RDC & Afrique' | 'Sciences & Logique' | 'Économie & OHADA' | 'Culture & Langage';
  difficultyPoints: 1 | 2 | 3 | 4;
  clues?: string[]; // Progressive clues used in Face à Face
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QPUC_QUESTIONS: QpucQuestion[] = [
  // --- PHASE 1 : 9 POINTS GAGNANTS ---
  {
    id: 'qpuc_9_1',
    phase: '9_points_gagnants',
    domain: 'RDC & Afrique',
    difficultyPoints: 1,
    prompt: 'Quelle ville est la capitale administrative et économique de la République démocratique du Congo ?',
    options: ['Lubumbashi', 'Kinshasa', 'Goma', 'Kisangani'],
    correctIndex: 1,
    explanation: 'Kinshasa, située sur la rive sud du fleuve Congo, est la capitale de la RDC.',
  },
  {
    id: 'qpuc_9_2',
    phase: '9_points_gagnants',
    domain: 'Économie & OHADA',
    difficultyPoints: 2,
    prompt: 'En comptabilité SYSCOHADA, quel état financier présente le patrimoine à une date donnée (Actif = Passif) ?',
    options: ['Le compte de résultat', 'Le tableau des flux', 'Le bilan', 'Le journal auxiliaire'],
    correctIndex: 2,
    explanation: 'Le bilan reflète la situation patrimoniale de l’entreprise à la clôture : Emplois (Actif) = Ressources (Passif).',
  },
  {
    id: 'qpuc_9_3',
    phase: '9_points_gagnants',
    domain: 'Sciences & Logique',
    difficultyPoints: 2,
    prompt: 'Si un train parcourt 120 km en 2 heures à vitesse constante, quelle est sa vitesse moyenne ?',
    options: ['40 km/h', '50 km/h', '60 km/h', '80 km/h'],
    correctIndex: 2,
    explanation: 'Vitesse = Distance / Temps = 120 km / 2 h = 60 km/h.',
  },
  {
    id: 'qpuc_9_4',
    phase: '9_points_gagnants',
    domain: 'Culture & Langage',
    difficultyPoints: 1,
    prompt: 'Combien de syllabes prononce-t-on naturellement dans le mot « république » ?',
    options: ['2', '3', '4', '5'],
    correctIndex: 1,
    explanation: 'Ré-pu-blique compte 3 syllabes orales (4 en versification avec le e muet).',
  },
  {
    id: 'qpuc_9_5',
    phase: '9_points_gagnants',
    domain: 'Économie & OHADA',
    difficultyPoints: 3,
    prompt: 'Comment appelle-t-on la différence entre la TVA collectée sur ventes et la TVA déductible sur achats ?',
    options: ['L’impôt sur le revenu', 'La TVA nette à payer (ou crédit)', 'La marge commerciale', 'Le fonds de roulement'],
    correctIndex: 1,
    explanation: 'Lorsque la TVA collectée dépasse la TVA déductible, la différence est reversée à l’État au titre de la TVA nette due.',
  },
  {
    id: 'qpuc_9_6',
    phase: '9_points_gagnants',
    domain: 'RDC & Afrique',
    difficultyPoints: 2,
    prompt: 'Quel grand fleuve traverse la RDC et possède l’un des plus forts potentiels hydroélectriques mondiaux (Inga) ?',
    options: ['Le Nil', 'Le Niger', 'Le fleuve Congo', 'Le Zambèze'],
    correctIndex: 2,
    explanation: 'Le fleuve Congo alimente le site hydroélectrique d’Inga dans le Kongo Central.',
  },
  {
    id: 'qpuc_9_7',
    phase: '9_points_gagnants',
    domain: 'Sciences & Logique',
    difficultyPoints: 3,
    prompt: 'Un article à 20 000 FC subit une remise de 15 %. Quel est son nouveau prix ?',
    options: ['16 500 FC', '17 000 FC', '17 500 FC', '18 500 FC'],
    correctIndex: 1,
    explanation: '15 % de 20 000 FC = 3 000 FC. Nouveau prix : 20 000 - 3 000 = 17 000 FC.',
  },

  // --- PHASE 2 : 4 À LA SUITE ---
  {
    id: 'qpuc_4_1',
    phase: '4_a_la_suite',
    domain: 'Économie & OHADA',
    difficultyPoints: 1,
    prompt: 'Quel sigle désigne le registre public d’immatriculation des sociétés dans l’espace OHADA ?',
    options: ['RCCM', 'DGI', 'TVA', 'BFR'],
    correctIndex: 0,
    explanation: 'RCCM signifie Registre du Commerce et du Crédit Mobilier.',
  },
  {
    id: 'qpuc_4_2',
    phase: '4_a_la_suite',
    domain: 'Sciences & Logique',
    difficultyPoints: 1,
    prompt: 'Quel est le résultat exact de 9 × 7 - 3 ?',
    options: ['56', '60', '63', '66'],
    correctIndex: 1,
    explanation: '9 × 7 = 63, puis 63 - 3 = 60.',
  },
  {
    id: 'qpuc_4_3',
    phase: '4_a_la_suite',
    domain: 'RDC & Afrique',
    difficultyPoints: 1,
    prompt: 'Quelle langue nationale congolaise est majoritairement parlée à Kinshasa et le long du fleuve vers Mbandaka ?',
    options: ['Tshiluba', 'Lingala', 'Kikongo', 'Kiswahili'],
    correctIndex: 1,
    explanation: 'Le lingala est largement parlé à Kinshasa et dans le nord-ouest de la RDC.',
  },
  {
    id: 'qpuc_4_4',
    phase: '4_a_la_suite',
    domain: 'Culture & Langage',
    difficultyPoints: 1,
    prompt: 'Quel est le synonyme le plus proche du mot « rigueur » dans un travail académique ?',
    options: ['Improvisation', 'Exactitude', 'Hésitation', 'Lenteur'],
    correctIndex: 1,
    explanation: 'La rigueur implique exactitude, méthode et précision.',
  },
  {
    id: 'qpuc_4_5',
    phase: '4_a_la_suite',
    domain: 'Économie & OHADA',
    difficultyPoints: 1,
    prompt: 'Que mesure principalement le BFR (Besoin en Fonds de Roulement) ?',
    options: ['Le cash à décaler dans le cycle d’exploitation', 'Le prix du loyer annuel', 'Le taux d’intérêt bancaire', 'La valeur des impôts différés'],
    correctIndex: 0,
    explanation: 'BFR = Stocks + Créances clients - Dettes fournisseurs (besoin de financement lié au cycle courant).',
  },

  // --- PHASE 3 : FACE À FACE (indices progressifs 4 -> 3 -> 2 -> 1 pts) ---
  {
    id: 'qpuc_f_1',
    phase: 'face_a_face',
    domain: 'Économie & OHADA',
    difficultyPoints: 4,
    clues: [
      '4 pts · Je suis un principe fondamental inscrit dans le droit comptable SYSCOHADA.',
      '3 pts · J’oblige une entreprise à comptabiliser toute perte probable dès qu’elle est connue.',
      '2 pts · En revanche, j’interdis d’enregistrer un gain tant qu’il n’est pas réellement réalisé.',
      '1 pt · Mon nom évoque la sagesse et la précaution face au risque.',
    ],
    prompt: 'De quel principe comptable s’agit-il ?',
    options: ['Principe de continuité', 'Principe de prudence', 'Principe de spécialisation', 'Principe d’intangibilité'],
    correctIndex: 1,
    explanation: 'Le principe de prudence évite de surévaluer les actifs et bénéfices en anticipant les pertes probables.',
  },
  {
    id: 'qpuc_f_2',
    phase: 'face_a_face',
    domain: 'RDC & Afrique',
    difficultyPoints: 4,
    clues: [
      '4 pts · Je suis un examen national majeur organisé en République démocratique du Congo.',
      '3 pts · Je sanctionne la fin des études secondaires humanités (6e des humanités).',
      '2 pts · Ma réussite ouvre l’accès officiel à l’enseignement supérieur et universitaire.',
      '1 pt · Mon sigle commence par EX et se termine par TAT.',
    ],
    prompt: 'Quel est cet examen officiel ?',
    options: ['ENAFEP', 'TENASOSP', 'EXETAT', 'BEPC'],
    correctIndex: 2,
    explanation: 'L’EXETAT (Examen d’État) valide la fin des études secondaires en RDC.',
  },
  {
    id: 'qpuc_f_3',
    phase: 'face_a_face',
    domain: 'Sciences & Logique',
    difficultyPoints: 4,
    clues: [
      '4 pts · Je suis une grandeur statistique centrale très utilisée en économie.',
      '3 pts · Je sépare exactement un groupe de données classées en deux moitiés égales.',
      '2 pts · Contrairement à la moyenne, je résiste très bien aux valeurs extrêmes.',
      '1 pt · Mon nom commence par « mé » et indique la position du milieu.',
    ],
    prompt: 'Quelle est cette mesure statistique ?',
    options: ['La variance', 'La médiane', 'L’écart-type', 'L’amplitude'],
    correctIndex: 1,
    explanation: 'La médiane est la valeur centrale d’une série ordonnée : 50 % au-dessous, 50 % au-dessus.',
  },
];

export const QPUC_PHASES_ORDER: Array<{
  id: QpucPhase;
  title: string;
  subtitle: string;
}> = [
  {
    id: '9_points_gagnants',
    title: 'Manche 1 · 9 Points Gagnants',
    subtitle: 'Questions de 1 à 3 points — atteignez 9 points pour passer en finale.',
  },
  {
    id: '4_a_la_suite',
    title: 'Manche 2 · 4 à la Suite',
    subtitle: 'Enchaînez les bonnes réponses pour maximiser votre série.',
  },
  {
    id: 'face_a_face',
    title: 'Manche 3 · Face à Face',
    subtitle: 'Indices progressifs (4 → 3 → 2 → 1 pt) : buzzez dès que vous savez !',
  },
];
