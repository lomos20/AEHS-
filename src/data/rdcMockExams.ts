export type RdcExamCode = 'ENAFEP' | 'TENAFEP' | 'EXETAT';

export interface RdcMockExamQuestion {
  id: string;
  subject: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
  explanation: string;
}

export interface RdcMockExamDefinition {
  code: RdcExamCode;
  title: string;
  subtitle: string;
  levelLabel: string;
  minStageOrder: number;
  targetStageIds: string[];
  durationMinutes: number;
  passingPercent: number;
  distinctionPercent: number;
  aiAssistanceAllowed: false;
  officialNotice: string;
  questions: RdcMockExamQuestion[];
}

export const RDC_MOCK_EXAMS: RdcMockExamDefinition[] = [
  {
    code: 'ENAFEP',
    title: 'ENAFEP · Examen National de Fin d’Études Primaires',
    subtitle: 'Épreuve blanche chronométrée — Français, Mathématiques & Culture Générale',
    levelLabel: 'Fin primaire (Paliers 5–6)',
    minStageOrder: 5,
    targetStageIds: ['stage_p2', 'stage_p3'],
    durationMinutes: 25,
    passingPercent: 50,
    distinctionPercent: 70,
    aiAssistanceAllowed: false,
    officialNotice:
      'Conditions réelles d’examen : aucune assistance IA n’est autorisée pendant le chronomètre. La correction complète est débloquée après soumission.',
    questions: [
      {
        id: 'enafep_q1',
        subject: 'Français',
        prompt: 'Dans la phrase « Les élèves lisent leurs cahiers avec attention », quel est le sujet du verbe « lisent » ?',
        options: ['leurs cahiers', 'Les élèves', 'avec attention', 'lisent'],
        correctIndex: 1,
        points: 2,
        explanation: 'Pour trouver le sujet, on pose la question « Qui est-ce qui lit ? » → Réponse : « Les élèves ».',
      },
      {
        id: 'enafep_q2',
        subject: 'Français',
        prompt: 'Quel est le pluriel correct du mot « journal » ?',
        options: ['journals', 'journaux', 'journales', 'journalx'],
        correctIndex: 1,
        points: 2,
        explanation: 'Les noms terminés par -al forment généralement leur pluriel en -aux (un journal → des journaux).',
      },
      {
        id: 'enafep_q3',
        subject: 'Mathématiques',
        prompt: 'Un cahier coûte 1 500 FC. Combien coûtent 4 cahiers identiques ?',
        options: ['4 500 FC', '5 000 FC', '6 000 FC', '6 500 FC'],
        correctIndex: 2,
        points: 2,
        explanation: '1 500 × 4 = 6 000 FC.',
      },
      {
        id: 'enafep_q4',
        subject: 'Mathématiques',
        prompt: 'Quel est le périmètre d’un rectangle de 8 m de long et 5 m de large ?',
        options: ['13 m', '26 m', '40 m', '20 m'],
        correctIndex: 1,
        points: 2,
        explanation: 'Périmètre du rectangle = 2 × (L + l) = 2 × (8 + 5) = 26 m.',
      },
      {
        id: 'enafep_q5',
        subject: 'Mathématiques',
        prompt: 'Combien vaut la fraction 3/4 exprimée en pourcentage ?',
        options: ['34 %', '60 %', '75 %', '80 %'],
        correctIndex: 2,
        points: 2,
        explanation: '3 ÷ 4 = 0,75, soit 75 %.',
      },
      {
        id: 'enafep_q6',
        subject: 'Culture Générale',
        prompt: 'Quel est le plus long fleuve de la République Démocratique du Congo ?',
        options: ['Fleuve Kasaï', 'Fleuve Congo', 'Rivière Ubangi', 'Fleuve Lualaba'],
        correctIndex: 1,
        points: 2,
        explanation: 'Le fleuve Congo traverse la RDC sur environ 4 700 km et constitue l’axe fluvial majeur du pays.',
      },
      {
        id: 'enafep_q7',
        subject: 'Sciences',
        prompt: 'Quel organe permet la respiration et l’échange d’oxygène chez l’être humain ?',
        options: ['Le cœur', 'Les poumons', 'L’estomac', 'Le foie'],
        correctIndex: 1,
        points: 2,
        explanation: 'Les poumons assurent les échanges gazeux (absorption d’O₂ et rejet de CO₂).',
      },
      {
        id: 'enafep_q8',
        subject: 'Civisme',
        prompt: 'Quelle est la devise officielle de la République Démocratique du Congo ?',
        options: [
          'Unité – Travail – Progrès',
          'Justice – Paix – Travail',
          'Paix – Solidarité – Avenir',
          'Liberté – Égalité – Travail',
        ],
        correctIndex: 1,
        points: 2,
        explanation: 'La devise constitutionnelle de la RDC est « Justice – Paix – Travail ».',
      },
    ],
  },
  {
    code: 'TENAFEP',
    title: 'TENAFEP · Test National de Fin d’Études Primaires',
    subtitle: 'Épreuve blanche chronométrée — Mathématiques, Langues & Éveil scientifique',
    levelLabel: '6e primaire (Palier 6)',
    minStageOrder: 6,
    targetStageIds: ['stage_p3'],
    durationMinutes: 30,
    passingPercent: 50,
    distinctionPercent: 70,
    aiAssistanceAllowed: false,
    officialNotice:
      'Test chronométré sans aide IA. Chaque réponse validée compte dans le barème officiel simulé avec correction détaillée en fin d’épreuve.',
    questions: [
      {
        id: 'tenafep_q1',
        subject: 'Mathématiques',
        prompt: 'Résoudre : 3/5 + 1/5 = ?',
        options: ['4/10', '4/5', '3/25', '1'],
        correctIndex: 1,
        points: 2,
        explanation: 'On additionne les numérateurs lorsque le dénominateur est identique : (3 + 1)/5 = 4/5.',
      },
      {
        id: 'tenafep_q2',
        subject: 'Mathématiques',
        prompt: 'Une voiture parcourt 180 km en 3 heures à vitesse constante. Quelle est sa vitesse moyenne ?',
        options: ['50 km/h', '60 km/h', '75 km/h', '90 km/h'],
        correctIndex: 1,
        points: 2,
        explanation: 'Vitesse = Distance ÷ Temps = 180 ÷ 3 = 60 km/h.',
      },
      {
        id: 'tenafep_q3',
        subject: 'Mathématiques',
        prompt: 'Quelle est l’aire d’un triangle de base 10 cm et de hauteur 6 cm ?',
        options: ['16 cm²', '30 cm²', '60 cm²', '32 cm²'],
        correctIndex: 1,
        points: 2,
        explanation: 'Aire du triangle = (base × hauteur) ÷ 2 = (10 × 6) ÷ 2 = 30 cm².',
      },
      {
        id: 'tenafep_q4',
        subject: 'Français',
        prompt: 'Choisissez la forme correcte du verbe « finir » au futur simple (nous).',
        options: ['nous finissions', 'nous finirons', 'nous avons fini', 'nous finirions'],
        correctIndex: 1,
        points: 2,
        explanation: 'Au futur simple, « finir » donne « nous finirons ».',
      },
      {
        id: 'tenafep_q5',
        subject: 'Français',
        prompt: 'Quel est le synonyme le plus proche du mot « courageux » ?',
        options: ['timide', 'brave', 'rapide', 'fatigué'],
        correctIndex: 1,
        points: 2,
        explanation: '« Brave » est un synonyme direct de « courageux ».',
      },
      {
        id: 'tenafep_q6',
        subject: 'Éveil scientifique',
        prompt: 'À quelle température l’eau pure bout-elle au niveau de la mer ?',
        options: ['0 °C', '50 °C', '100 °C', '120 °C'],
        correctIndex: 2,
        points: 2,
        explanation: 'À pression atmosphérique normale, l’eau pure bout à 100 °C.',
      },
      {
        id: 'tenafep_q7',
        subject: 'Géographie',
        prompt: 'Quelle est la capitale de la République Démocratique du Congo ?',
        options: ['Lubumbashi', 'Kinshasa', 'Goma', 'Kisangani'],
        correctIndex: 1,
        points: 2,
        explanation: 'Kinshasa est la capitale politique, administrative et économique de la RDC.',
      },
      {
        id: 'tenafep_q8',
        subject: 'Logique',
        prompt: 'Quelle est la suite logique : 2, 4, 8, 16, ... ?',
        options: ['20', '24', '32', '30'],
        correctIndex: 2,
        points: 2,
        explanation: 'Chaque terme est multiplié par 2 : 16 × 2 = 32.',
      },
    ],
  },
  {
    code: 'EXETAT',
    title: 'EXETAT · Examen d’État (Humanités RDC)',
    subtitle: 'Épreuve blanche chronométrée — Mathématiques, Économie/SYSCOHADA, Français & Sciences',
    levelLabel: 'Secondaire / Humanités (Paliers 8–10)',
    minStageOrder: 8,
    targetStageIds: ['stage_s2', 'stage_s3', 'stage_u0'],
    durationMinutes: 40,
    passingPercent: 50,
    distinctionPercent: 70,
    aiAssistanceAllowed: false,
    officialNotice:
      'Simulation officielle EXETAT sans assistance IA. Le chronomètre démarre immédiatement et la copie est évaluée à la soumission avec rapport PDF.',
    questions: [
      {
        id: 'exetat_q1',
        subject: 'Mathématiques',
        prompt: 'Quelle est la dérivée de f(x) = 3x² − 4x + 7 ?',
        options: ['6x − 4', '3x − 4', '6x + 7', 'x² − 4'],
        correctIndex: 0,
        points: 3,
        explanation: 'La dérivée de 3x² est 6x, celle de −4x est −4, et celle d’une constante est 0.',
      },
      {
        id: 'exetat_q2',
        subject: 'Mathématiques',
        prompt: 'Quelles sont les solutions réelles de l’équation x² − 5x + 6 = 0 ?',
        options: ['x = 1 et x = 6', 'x = 2 et x = 3', 'x = −2 et x = −3', 'x = 0 et x = 5'],
        correctIndex: 1,
        points: 3,
        explanation: 'x² − 5x + 6 = (x − 2)(x − 3) = 0, donc x = 2 ou x = 3.',
      },
      {
        id: 'exetat_q3',
        subject: 'Comptabilité SYSCOHADA',
        prompt: 'Dans le Plan Comptable Général SYSCOHADA Révisé, quelle classe regroupe les comptes de Trésorerie ?',
        options: ['Classe 3', 'Classe 4', 'Classe 5', 'Classe 6'],
        correctIndex: 2,
        points: 3,
        explanation: 'La Classe 5 enregistre les comptes de trésorerie (banques, caisse, placements court terme).',
      },
      {
        id: 'exetat_q4',
        subject: 'Économie',
        prompt: 'Si la demande d’un bien augmente tandis que l’offre reste inchangée à court terme, quel est l’effet attendu sur le prix d’équilibre ?',
        options: ['Le prix baisse', 'Le prix augmente', 'Le prix reste figé', 'L’offre devient nulle'],
        correctIndex: 1,
        points: 3,
        explanation: 'Selon la loi de l’offre et de la demande, un excédent de demande pousse le prix d’équilibre à la hausse.',
      },
      {
        id: 'exetat_q5',
        subject: 'Comptabilité SYSCOHADA',
        prompt: 'L’équation fondamentale du bilan s’écrit :',
        options: [
          'Actif = Produits − Charges',
          'Actif = Passif (Capitaux propres + Dettes)',
          'Charges = Passif + Trésorerie',
          'Résultat = Actif − Capitaux propres',
        ],
        correctIndex: 1,
        points: 3,
        explanation: 'Le bilan respecte toujours l’équilibre Emplois (Actif) = Ressources (Capitaux propres + Dettes).',
      },
      {
        id: 'exetat_q6',
        subject: 'Français & Argumentation',
        prompt: 'Dans une dissertation structurée, quel est le rôle principal de la problématique ?',
        options: [
          'Donner directement la conclusion finale',
          'Formuler la question centrale qui guide l’analyse',
          'Recopier intégralement l’énoncé',
          'Lister des citations sans lien',
        ],
        correctIndex: 1,
        points: 2,
        explanation: 'La problématique transforme le sujet en une interrogation directrice structurant tout le développement.',
      },
      {
        id: 'exetat_q7',
        subject: 'Physique',
        prompt: 'Quelle relation traduit la loi d’Ohm pour un conducteur ohmique ?',
        options: ['P = U / I', 'U = R × I', 'F = m × v', 'E = m × g × t'],
        correctIndex: 1,
        points: 2,
        explanation: 'La loi d’Ohm stipule que la tension U aux bornes d’une résistance R traversée par I vaut U = R × I.',
      },
      {
        id: 'exetat_q8',
        subject: 'Culture économique & RDC',
        prompt: 'Quel sigle désigne l’accord continental visant à supprimer progressivement les barrières douanières en Afrique ?',
        options: ['OHADA', 'ZLECAf', 'FMI', 'UNESCO'],
        correctIndex: 1,
        points: 2,
        explanation: 'La ZLECAf (Zone de Libre-Échange Continentale Africaine) encourage le commerce intra-africain.',
      },
    ],
  },
];

export interface RdcMockExamEvaluation {
  examCode: RdcExamCode;
  scorePoints: number;
  maxPoints: number;
  percentage: number;
  passed: boolean;
  mention: string;
  durationUsedSeconds: number;
  corrections: Array<{
    questionId: string;
    subject: string;
    prompt: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    pointsEarned: number;
    maxPoints: number;
    explanation: string;
  }>;
}

export function evaluateRdcMockExam(
  exam: RdcMockExamDefinition,
  answers: Record<string, number>,
  durationUsedSeconds: number
): RdcMockExamEvaluation {
  let scorePoints = 0;
  let maxPoints = 0;

  const corrections = exam.questions.map((q) => {
    const selectedIndex = typeof answers[q.id] === 'number' ? answers[q.id] : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    const pointsEarned = isCorrect ? q.points : 0;
    scorePoints += pointsEarned;
    maxPoints += q.points;
    return {
      questionId: q.id,
      subject: q.subject,
      prompt: q.prompt,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      pointsEarned,
      maxPoints: q.points,
      explanation: q.explanation,
    };
  });

  const percentage = maxPoints > 0 ? Math.round((scorePoints / maxPoints) * 100) : 0;
  const passed = percentage >= exam.passingPercent;
  const mention =
    percentage >= 85
      ? 'Grande Distinction'
      : percentage >= exam.distinctionPercent
      ? 'Distinction'
      : percentage >= exam.passingPercent
      ? 'Satisfaction (Admis)'
      : 'À consolider';

  return {
    examCode: exam.code,
    scorePoints,
    maxPoints,
    percentage,
    passed,
    mention,
    durationUsedSeconds: Math.max(1, Math.round(durationUsedSeconds)),
    corrections,
  };
}
