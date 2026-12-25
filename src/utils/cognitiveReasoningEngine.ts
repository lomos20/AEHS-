/**
 * AEHS — Épreuve de Raisonnement et d'Aptitude Cognitive (Profil PROVISOIRE).
 * Strictement séparée de la maîtrise scolaire (aucun audit comptable, TVA ou OHADA ici).
 * Ne produit JAMAIS de score de QI ni de percentile tant que l'étalonnage psychométrique
 * sur données réelles anonymisées n'est pas validé.
 */

export type CognitiveFamily =
  | 'abstract_matrix'
  | 'numeric_sequence'
  | 'verbal_analogy'
  | 'spatial_rotation'
  | 'logical_deduction'
  | 'working_memory';

export interface CognitiveReasoningItem {
  id: string;
  family: CognitiveFamily;
  familyLabel: string;
  ageBand: 'maternelle' | 'primaire' | 'secondaire' | 'universite' | 'pro';
  difficulty: 1 | 2 | 3 | 4 | 5;
  prompt: string;
  ruleSummary: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  validationStatus: 'provisoire_a_etalonner';
}

export interface ProvisionalCognitiveProfile {
  status: 'provisoire';
  title: 'Profil de raisonnement AEHS (provisoire)';
  disclaimer: string;
  ageAtTesting: number;
  educationalStage: string;
  rawScorePct: number;
  byFamily: Record<CognitiveFamily, { correct: number; total: number; pct: number }>;
  strongestFamily: string;
  growthFamily: string;
  completedAtIso: string;
}

const FAMILY_LABELS: Record<CognitiveFamily, string> = {
  abstract_matrix: 'Matrices & raisonnement abstrait',
  numeric_sequence: 'Suites & raisonnement numérique',
  verbal_analogy: 'Analogies & raisonnement verbal',
  spatial_rotation: 'Raisonnement spatial',
  logical_deduction: 'Logique & déduction',
  working_memory: 'Mémoire de travail',
};

function seededPick(seed: number, mod: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return Math.floor((x - Math.floor(x)) * Math.max(1, mod));
}

function rotateOptions(
  correct: string,
  distractors: string[],
  seed: number
): { options: string[]; correctIndex: number } {
  const raw = [correct, ...distractors.slice(0, 3)];
  const shift = seededPick(seed, raw.length);
  const options = raw.map((_, i) => raw[(i + shift) % raw.length]);
  return { options, correctIndex: options.indexOf(correct) };
}

export function generatePureCognitiveBattery(params: {
  ageAtTesting: number;
  stageCategory: string;
  attemptSeed?: number;
}): CognitiveReasoningItem[] {
  const seedBase = (params.attemptSeed || 1) * 101 + params.ageAtTesting * 13;
  const ageBand: CognitiveReasoningItem['ageBand'] =
    params.ageAtTesting <= 5 || params.stageCategory === 'maternelle'
      ? 'maternelle'
      : params.ageAtTesting <= 11 || params.stageCategory === 'primaire'
      ? 'primaire'
      : params.ageAtTesting <= 17 || params.stageCategory === 'secondaire'
      ? 'secondaire'
      : params.stageCategory === 'carriere'
      ? 'pro'
      : 'universite';

  const items: CognitiveReasoningItem[] = [];

  // 1. Numeric Sequence (rule verified deterministically before building options)
  const step = ageBand === 'maternelle' ? 1 : ageBand === 'primaire' ? 2 + seededPick(seedBase, 3) : 3 + seededPick(seedBase, 4);
  const start = ageBand === 'maternelle' ? 1 : 2 + seededPick(seedBase + 7, 6);
  const isAlternating = ageBand === 'universite' || ageBand === 'pro';
  const seq = isAlternating
    ? [start, start * 2, start * 2 + step, (start * 2 + step) * 2]
    : [start, start + step, start + step * 2, start + step * 3];
  const ansNum = isAlternating ? seq[3] + step : seq[3] + step;
  const numOpts = rotateOptions(
    String(ansNum),
    [String(ansNum + step), String(Math.max(0, ansNum - 1)), String(ansNum + 2)],
    seedBase + 11
  );
  items.push({
    id: `cog_num_${seedBase}`,
    family: 'numeric_sequence',
    familyLabel: FAMILY_LABELS.numeric_sequence,
    ageBand,
    difficulty: isAlternating ? 4 : ageBand === 'maternelle' ? 1 : 2,
    prompt: `Quelle valeur complète logiquement la suite : ${seq.join(', ')}, ?`,
    ruleSummary: isAlternating ? `Alternance ×2 puis +${step}` : `Progression constante +${step}`,
    options: numOpts.options,
    correctIndex: numOpts.correctIndex,
    explanation: isAlternating
      ? `La règle alterne multiplication par 2 puis addition de ${step} : ${seq[3]} + ${step} = ${ansNum}.`
      : `Chaque terme augmente de ${step} : ${seq[3]} + ${step} = ${ansNum}.`,
    validationStatus: 'provisoire_a_etalonner',
  });

  // 2. Verbal Analogy
  const verbalPool =
    ageBand === 'maternelle'
      ? [
          { q: 'Pluie est à nuage ce que lumière est à…', a: 'Soleil', d: ['Chaussure', 'Cahier', 'Caillou'], e: 'Le nuage produit la pluie comme le soleil produit la lumière.' },
          { q: 'Oiseau est à ciel ce que poisson est à…', a: 'Eau', d: ['Arbre', 'Table', 'Route'], e: 'L’oiseau se déplace dans le ciel, le poisson dans l’eau.' },
        ]
      : ageBand === 'primaire'
      ? [
          { q: 'Chapitre est à livre ce que pièce est à…', a: 'Maison', d: ['Crayon', 'Rivière', 'Nuage'], e: 'Un livre est composé de chapitres, une maison de pièces.' },
          { q: 'Boussole est à direction ce que montre est à…', a: 'Temps', d: ['Couleur', 'Poids', 'Musique'], e: 'La boussole indique la direction, la montre mesure le temps.' },
        ]
      : [
          { q: 'Hypothèse est à expérience ce que diagnostic est à…', a: 'Observation vérifiée', d: ['Rumeur', 'Hasard', 'Publicité'], e: 'Une hypothèse oriente l’expérience comme un diagnostic repose sur l’observation vérifiée.' },
          { q: 'Prémisse est à conclusion ce que cause est à…', a: 'Conséquence', d: ['Coïncidence', 'Exception', 'Synonymie'], e: 'La prémisse mène logiquement à la conclusion comme la cause produit la conséquence.' },
        ];
  const vPick = verbalPool[seededPick(seedBase + 19, verbalPool.length)];
  const vOpts = rotateOptions(vPick.a, vPick.d, seedBase + 23);
  items.push({
    id: `cog_verb_${seedBase}`,
    family: 'verbal_analogy',
    familyLabel: FAMILY_LABELS.verbal_analogy,
    ageBand,
    difficulty: ageBand === 'maternelle' ? 1 : ageBand === 'primaire' ? 2 : 3,
    prompt: vPick.q,
    ruleSummary: 'Relation sémantique analogue (A:B :: C:D)',
    options: vOpts.options,
    correctIndex: vOpts.correctIndex,
    explanation: vPick.e,
    validationStatus: 'provisoire_a_etalonner',
  });

  // 3. Spatial Rotation
  const dirs = ['Nord', 'Est', 'Sud', 'Ouest'];
  const startIdx = seededPick(seedBase + 31, 4);
  const quarterTurns = ageBand === 'maternelle' ? 1 : 1 + seededPick(seedBase + 37, 3);
  const endDir = dirs[(startIdx + quarterTurns) % 4];
  const spOpts = rotateOptions(
    endDir,
    dirs.filter((d) => d !== endDir),
    seedBase + 41
  );
  items.push({
    id: `cog_spat_${seedBase}`,
    family: 'spatial_rotation',
    familyLabel: FAMILY_LABELS.spatial_rotation,
    ageBand,
    difficulty: ageBand === 'maternelle' ? 1 : Math.min(4, quarterTurns + 1) as 2 | 3 | 4,
    prompt: `Une flèche pointe vers le ${dirs[startIdx]}. Elle effectue ${quarterTurns} quart(s) de tour dans le sens des aiguilles d’une montre. Vers quelle direction pointe-t-elle ?`,
    ruleSummary: `Rotation horaire de ${quarterTurns * 90}°`,
    options: spOpts.options,
    correctIndex: spOpts.correctIndex,
    explanation: `Chaque quart de tour horaire avance d’une position dans (Nord → Est → Sud → Ouest) : résultat ${endDir}.`,
    validationStatus: 'provisoire_a_etalonner',
  });

  // 4. Logical Deduction (pure syllogism, NO school or accounting rule)
  const logPool =
    ageBand === 'maternelle' || ageBand === 'primaire'
      ? {
          prompt: 'Tous les manguiers du jardin ont des feuilles vertes. Cet arbre est un manguier du jardin. Que peut-on dire avec certitude ?',
          ans: 'Cet arbre a des feuilles vertes',
          dist: ['Cet arbre est bleu', 'Tous les arbres verts sont des manguiers', 'On ne peut pas savoir'],
          expl: 'Par déduction directe : appartenir au groupe entraîne la propriété du groupe.',
        }
      : {
          prompt: 'Si une affirmation A est vraie, alors B est vraie. On observe que B est fausse. Quelle conclusion est logiquement valide ?',
          ans: 'A est nécessairement fausse',
          dist: ['A est probablement vraie', 'B implique A', 'Aucune conclusion n’est possible'],
          expl: 'C’est le modus tollens : si (A ⇒ B) et ¬B, alors nécessairement ¬A.',
        };
  const lOpts = rotateOptions(logPool.ans, logPool.dist, seedBase + 47);
  items.push({
    id: `cog_log_${seedBase}`,
    family: 'logical_deduction',
    familyLabel: FAMILY_LABELS.logical_deduction,
    ageBand,
    difficulty: ageBand === 'maternelle' ? 1 : ageBand === 'primaire' ? 2 : 4,
    prompt: logPool.prompt,
    ruleSummary: 'Inférence déductive valide',
    options: lOpts.options,
    correctIndex: lOpts.correctIndex,
    explanation: logPool.expl,
    validationStatus: 'provisoire_a_etalonner',
  });

  // 5. Abstract Pattern / Matrix rule
  const shapes = ['▲', '●', '■', '◆'];
  const sA = shapes[seededPick(seedBase + 53, 4)];
  const sB = shapes[(seededPick(seedBase + 53, 4) + 1) % 4];
  const sC = shapes[(seededPick(seedBase + 53, 4) + 2) % 4];
  const matAns = `${sC} ${sA} ${sB}`;
  const matOpts = rotateOptions(
    matAns,
    [`${sA} ${sB} ${sC}`, `${sB} ${sC} ${sA}`, `${sA} ${sC} ${sB}`],
    seedBase + 59
  );
  items.push({
    id: `cog_mat_${seedBase}`,
    family: 'abstract_matrix',
    familyLabel: FAMILY_LABELS.abstract_matrix,
    ageBand,
    difficulty: 3,
    prompt: `Observez la permutation circulaire par ligne :\nLigne 1 : ${sA} ${sB} ${sC}\nLigne 2 : ${sB} ${sC} ${sA}\nLigne 3 : ?`,
    ruleSummary: 'Décalage circulaire gauche de 1 position à chaque ligne',
    options: matOpts.options,
    correctIndex: matOpts.correctIndex,
    explanation: `Chaque ligne décale les symboles d’un cran vers la gauche : la ligne 3 est « ${matAns} ».`,
    validationStatus: 'provisoire_a_etalonner',
  });

  // 6. Working Memory (reversed digit sequence)
  const memLen = ageBand === 'maternelle' ? 3 : ageBand === 'primaire' ? 4 : 5;
  const digits = Array.from({ length: memLen }, (_, i) => 1 + seededPick(seedBase + 61 + i * 7, 9));
  const reversed = [...digits].reverse().join('-');
  const swapped = [...digits].join('-');
  const almostRev = [...digits].reverse();
  if (almostRev.length >= 2) [almostRev[0], almostRev[1]] = [almostRev[1], almostRev[0]];
  const mOpts = rotateOptions(
    reversed,
    [swapped, almostRev.join('-'), digits.slice(1).reverse().concat(digits[0]).join('-')],
    seedBase + 71
  );
  items.push({
    id: `cog_mem_${seedBase}`,
    family: 'working_memory',
    familyLabel: FAMILY_LABELS.working_memory,
    ageBand,
    difficulty: ageBand === 'maternelle' ? 1 : ageBand === 'primaire' ? 2 : 3,
    prompt: `Retenez mentalement la séquence ${digits.join('-')} puis sélectionnez exactement son ordre INVERSÉ :`,
    ruleSummary: 'Manipulation mentale en ordre inverse',
    options: mOpts.options,
    correctIndex: mOpts.correctIndex,
    explanation: `En inversant ${digits.join('-')}, on obtient ${reversed}.`,
    validationStatus: 'provisoire_a_etalonner',
  });

  return items;
}

export function buildProvisionalCognitiveProfile(params: {
  ageAtTesting: number;
  educationalStage: string;
  items: CognitiveReasoningItem[];
  selectedAnswers: Record<number, number>;
}): ProvisionalCognitiveProfile {
  const byFamily: ProvisionalCognitiveProfile['byFamily'] = {
    abstract_matrix: { correct: 0, total: 0, pct: 0 },
    numeric_sequence: { correct: 0, total: 0, pct: 0 },
    verbal_analogy: { correct: 0, total: 0, pct: 0 },
    spatial_rotation: { correct: 0, total: 0, pct: 0 },
    logical_deduction: { correct: 0, total: 0, pct: 0 },
    working_memory: { correct: 0, total: 0, pct: 0 },
  };
  let totalOk = 0;

  params.items.forEach((it, idx) => {
    byFamily[it.family].total += 1;
    if (params.selectedAnswers[idx] === it.correctIndex) {
      byFamily[it.family].correct += 1;
      totalOk += 1;
    }
  });

  (Object.keys(byFamily) as CognitiveFamily[]).forEach((f) => {
    const b = byFamily[f];
    b.pct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0;
  });

  const sorted = (Object.keys(byFamily) as CognitiveFamily[])
    .filter((f) => byFamily[f].total > 0)
    .sort((a, b) => byFamily[b].pct - byFamily[a].pct);

  return {
    status: 'provisoire',
    title: 'Profil de raisonnement AEHS (provisoire)',
    disclaimer:
      'Profil indicatif provisoire : aucun score de QI ni percentile officiel n’est attribué avant étalonnage psychométrique sur données réelles anonymisées.',
    ageAtTesting: params.ageAtTesting,
    educationalStage: params.educationalStage,
    rawScorePct: params.items.length > 0 ? Math.round((totalOk / params.items.length) * 100) : 0,
    byFamily,
    strongestFamily: FAMILY_LABELS[sorted[0] || 'logical_deduction'],
    growthFamily: FAMILY_LABELS[sorted[sorted.length - 1] || 'working_memory'],
    completedAtIso: new Date().toISOString(),
  };
}
