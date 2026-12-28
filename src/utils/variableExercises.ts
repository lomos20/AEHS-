import { AcademicStage, Course, LessonExercise, LessonSession } from '../data/curriculumTypes';
import { formatFrenchCount, pluralizeFrench } from './frenchGrammar';
import {
  instantiateParametricTemplate,
  TPL_L1_PROFIT_MAX,
  TPL_L1_SIMPLE_INTEREST_360,
  TPL_L1_TVA_INVOICE,
  TPL_MAT3_FRUITS,
  TPL_PRIM_MARKET_PROFIT,
} from '../engine/parametricTemplates';
import { ItemV2 } from '../engine/assessmentEngineV2';
import { PositionBag, placeCorrect } from '../engine/seededRandom';

export interface ParameterizedLessonExercise extends LessonExercise {
  expectedNumber?: number;
  unit?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextRand(state: { s: number }): number {
  state.s = (Math.imul(state.s, 1664525) + 1013904223) >>> 0;
  return state.s / 4294967296;
}

function randInt(state: { s: number }, min: number, max: number, step = 1): number {
  const count = Math.max(1, Math.floor((max - min) / step) + 1);
  return min + Math.floor(nextRand(state) * count) * step;
}

type UnitSpec = string | { singular: string; plural: string };

function formatVal(v: number, unit: UnitSpec): string {
  if (typeof unit === 'string') {
    return `${v.toLocaleString('fr-FR')} ${unit}`.trim();
  }
  return formatFrenchCount(v, unit.singular, unit.plural);
}

function buildUniqueOptions(
  correctVal: number,
  wrongCandidates: number[],
  unit: UnitSpec,
  state: { s: number }
): { options: string[]; correctIndex: number } {
  const usedValues = new Set<number>([correctVal]);
  const distractors: string[] = [];

  for (const w of wrongCandidates) {
    if (!usedValues.has(w) && distractors.length < 3) {
      usedValues.add(w);
      distractors.push(formatVal(w, unit));
    }
  }

  let offset = 1;
  while (distractors.length < 3) {
    const candidate = correctVal + offset * (offset % 2 === 0 ? 1 : -1);
    const safeCandidate = candidate < 0 ? correctVal + offset : candidate;
    if (!usedValues.has(safeCandidate)) {
      usedValues.add(safeCandidate);
      distractors.push(formatVal(safeCandidate, unit));
    }
    offset++;
  }

  const pos = Math.floor(nextRand(state) * 4);
  return placeCorrect(formatVal(correctVal, unit), distractors, pos, state.s);
}

function itemV2ToParameterized(
  item: ItemV2,
  seed: number,
  typeLabel: string,
  difficulty: LessonExercise['difficulty'],
  bag: PositionBag
): ParameterizedLessonExercise | null {
  const opts = item.options || [];
  const correctOpt = opts.find((o) => o.correct);
  if (!correctOpt || opts.length < 2) {
    console.warn(`[variableExercises] Discarded invalid parametric item "${item.id}": missing valid correct option.`);
    return null;
  }
  const distractors = opts.filter((o) => o.id !== correctOpt.id);
  const pos = bag.next(opts.length, seed);
  const placed = placeCorrect(correctOpt, distractors, pos, seed, (o) => o.text);
  return {
    id: `${item.id}_${seed}`,
    type: item.type === 'single' ? 'calcul' : 'analyse',
    typeLabel,
    difficulty,
    question: item.stem,
    contextPrompt: item.source ? `Référentiel Atelier : ${item.source}` : undefined,
    options: placed.options.map((o) => o.text),
    correctIndex: placed.correctIndex,
    expectedNumber: item.numeric?.answer,
    unit: item.numeric?.unit,
    explanation: item.explanation,
    corePrinciple: item.explanation,
    trapBreakdown:
      placed.options
        .filter((o) => !o.correct && o.feedback)
        .map((o) => o.feedback)
        .slice(0, 2)
        .join(' ') || 'Attention aux erreurs d’unité ou de convention.',
    memoryAnchor: `${correctOpt.text} (${item.skillId})`,
  };
}

const FINANCE_TAX_SIM_TYPES = new Set([
  'accounting',
  'finance',
  'tax',
  'math_fin',
  'entrepreneurship',
  'budget',
  'macro_policy',
]);

function buildDomainAlignedVariableExercises(params: {
  course: Course;
  session: LessonSession;
  stage: AcademicStage;
  rng: { s: number };
  seed: number;
  bag: PositionBag;
  count: number;
}): ParameterizedLessonExercise[] {
  const { course, session, stage, rng, seed, bag, count } = params;
  const out: ParameterizedLessonExercise[] = [];
  const topics = course.keyTopics.length > 0 ? course.keyTopics : [session.title];
  const topic = topics[rng.s % topics.length];
  const secondTopic = topics[(rng.s + 1) % topics.length];

  // 1) Reuse a valid quiz question variant from THIS course if available
  if (course.quizQuestions && course.quizQuestions.length > 0) {
    const validQuiz = course.quizQuestions.filter(
      (q) =>
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex < q.options.length
    );
    if (validQuiz.length > 0) {
      const q = validQuiz[(rng.s >>> 2) % validQuiz.length];
      const correct = q.options[q.correctIndex];
      const distractors = q.options.filter((_, idx) => idx !== q.correctIndex);
      const placed = placeCorrect(correct, distractors, bag.next(q.options.length, rng.s + 7), rng.s + 7);
      out.push({
        id: `var_dom_quiz_${course.id}_${session.id}_${seed}`,
        type: 'concept',
        typeLabel: `Application ${course.code} (${stage.title})`,
        difficulty: 'Approfondi',
        question: q.question,
        contextPrompt: `Unité ${course.name} — ${topic}.`,
        options: placed.options,
        correctIndex: placed.correctIndex,
        explanation: q.explanation,
        memoryAnchor: `${course.code} : ${correct.slice(0, 80)}`,
      });
    }
  }

  // 2) Derive a concrete content question from lessonBody / concreteExample
  const clip = (txt: string, max = 115) => {
    const clean = txt.replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max)}…` : clean;
  };
  const exampleText = clip(session.concreteExample || session.objective, 110);
  const domWrongs = [
    `Appliquer sans vérification une notion étrangère à « ${topic} »`,
    `Ignorer les hypothèses exposées dans « ${session.title} »`,
    `Confondre « ${topic} » avec un élément non documenté dans « ${course.name} »`,
  ];
  const placedEx = placeCorrect(exampleText, domWrongs, bag.next(4, rng.s + 13), rng.s + 13);
  out.push({
    id: `var_dom_ex_${course.id}_${session.id}_${seed}`,
    type: 'analyse',
    typeLabel: `Cas Concret : ${topic}`,
    difficulty: 'Approfondi',
    question: `Dans « ${course.name} » (${session.title}), quelle illustration correspond directement à « ${topic} » ?`,
    contextPrompt: `Objectif de la séance : ${clip(session.objective, 120)}`,
    options: placedEx.options,
    correctIndex: placedEx.correctIndex,
    explanation: `L’illustration retenue dans « ${session.title} » est : ${exampleText}.`,
    trapBreakdown: `Les autres choix s’écartent de « ${topic} » ou négligent les conditions de l’énoncé.`,
    memoryAnchor: `${topic} → ${clip(exampleText, 70)}`,
  });

  // 3) Subject-aligned Vrai/Faux style methodological statement
  const rawBody = (session.lessonBody || session.objective || '').replace(/\s+/g, ' ').trim();
  const keySentence = rawBody.split(/[.!?]/).map((s) => s.trim()).find((s) => s.length >= 25) || session.objective;
  const statementIsTrue = (rng.s & 1) === 0;
  const statement = statementIsTrue
    ? clip(keySentence, 125)
    : `Dans « ${course.name} », pour traiter « ${secondTopic} », il est inutile de vérifier les conditions et la méthode de la séance.`;
  const justOpts = statementIsTrue
    ? [
        { id: 'j_ok', text: `C’est conforme au cours « ${course.name} » : ${clip(session.checkExplanation || session.objective, 95)}`, correct: true },
        { id: 'j_w1', text: `Cette règle est réservée uniquement à une autre discipline hors programme.`, correct: false },
        { id: 'j_w2', text: `Elle contredit l’exemple concret étudié pendant « ${session.title} ».`, correct: false },
      ]
    : [
        { id: 'j_ok', text: `Faux : dans « ${course.name} », toute application rigoureuse vérifie les conditions et la méthode de « ${secondTopic} ».`, correct: true },
        { id: 'j_w1', text: `Vrai : on peut appliquer un résultat au hasard sans analyser l’énoncé.`, correct: false },
        { id: 'j_w2', text: `Vrai : aucune justification n’est demandée pour valider « ${session.title} ».`, correct: false },
      ];
  out.push({
    id: `var_dom_tf_${course.id}_${session.id}_${seed}`,
    type: 'piege',
    typeLabel: `Vrai / Faux Justifié · ${course.code}`,
    difficulty: 'Fondamental',
    question: `Vrai ou Faux : « ${statement} »`,
    contextPrompt: `Séance : ${session.title} (${course.name}).`,
    options: ['Vrai', 'Faux'],
    correctIndex: statementIsTrue ? 0 : 1,
    itemFormat: 'tf_just',
    tfJust: {
      statementIsTrue,
      justifications: justOpts,
    },
    explanation: statementIsTrue
      ? `L’affirmation est vraie. ${session.checkExplanation || session.objective}`
      : `L’affirmation est fausse : il faut toujours contrôler les conditions et la méthode de « ${secondTopic} ».`,
  });

  return out.slice(0, count);
}

export function generateVariableExercises(params: {
  course: Course;
  session: LessonSession;
  stage: AcademicStage;
  seed: number;
  difficultyTier?: string;
  count?: number;
}): ParameterizedLessonExercise[] {
  const { course, session, stage, seed, difficultyTier = 'Application', count = 3 } = params;
  const rng = { s: hashSeed(`${stage.id}:${course.id}:${session.id}:${seed}:${difficultyTier}`) };
  const bag = new PositionBag();
  const list: ParameterizedLessonExercise[] = [];

  // MATERNELLE 1 (2-3 ans): Atelier éveil sensoriel 1..3, formes, teintes, mots doux
  if (stage.id === 'stage_m1') {
    const objectThemes = [
      { sing: 'cube vert', plur: 'cubes verts', bare: { singular: 'cube', plural: 'cubes' } },
      { sing: 'mangue jaune', plur: 'mangues jaunes', bare: { singular: 'mangue', plural: 'mangues' } },
      { sing: 'perle bleue', plur: 'perles bleues', bare: { singular: 'perle', plural: 'perles' } },
      { sing: 'cerise rouge', plur: 'cerises rouges', bare: { singular: 'cerise', plural: 'cerises' } },
      { sing: 'clochette dorée', plur: 'clochettes dorées', bare: { singular: 'clochette', plural: 'clochettes' } },
    ];
    const objTheme = objectThemes[rng.s % objectThemes.length];
    const qty = randInt(rng, 1, 3);
    const o1 = buildUniqueOptions(qty, [qty === 1 ? 2 : 1, qty === 3 ? 2 : 3, 4], objTheme.bare, rng);
    list.push({
      id: `var_m1_count_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Atelier Sensoriel 1–3',
      difficulty: 'Fondamental',
      question: `Touche le panier qui contient exactement ${formatFrenchCount(qty, objTheme.sing, objTheme.plur)}.`,
      contextPrompt: 'Pointe chaque objet avec ton doigt sans te presser.',
      options: o1.options,
      correctIndex: o1.correctIndex,
      expectedNumber: qty,
      unit: pluralizeFrench(qty, objTheme.bare.singular, objTheme.bare.plural),
      explanation: `On compte un par un jusqu’à ${qty}.`,
      trapBreakdown: `Vérifie le nombre exact (${qty}) sans te laisser distraire par la taille.`,
      memoryAnchor: `Un doigt = un objet (1 à 3)`,
    });

    const colors = [
      { target: 'rouge', ex: 'une fraise bien mûre', wrongs: ['bleu', 'vert', 'jaune'] },
      { target: 'bleu', ex: 'un ciel sans nuage', wrongs: ['rouge', 'jaune', 'vert'] },
      { target: 'jaune', ex: 'un ananas mûr', wrongs: ['bleu', 'rouge', 'vert'] },
      { target: 'vert', ex: 'une feuille de manguier', wrongs: ['rouge', 'bleu', 'jaune'] },
      { target: 'orange', ex: 'une mandarine fraîche', wrongs: ['bleu', 'noir', 'gris'] },
    ];
    const col = colors[(rng.s >>> 3) % colors.length];
    const placedCol = placeCorrect(col.target, col.wrongs, bag.next(4, rng.s), rng.s);
    list.push({
      id: `var_m1_col_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Observation & Teintes',
      difficulty: 'Fondamental',
      question: `Choisis la boîte de la couleur de ${col.ex} :`,
      options: placedCol.options,
      correctIndex: placedCol.correctIndex,
      explanation: `La teinte associée à ${col.ex} est ${col.target}.`,
      memoryAnchor: `${col.ex} → ${col.target}`,
    });

    const sizes = [
      { q: 'Lequel de ces objets roule sans jamais se bloquer sur un coin ?', ans: 'La boule en bois', wrongs: ['Le livre fermé', 'La boîte carrée', 'La règle plate'] },
      { q: 'Quel trésor glisses-tu facilement dans une toute petite poche ?', ans: 'Le petit bouton lisse', wrongs: ['Le gros tambour', 'Le grand coussin', 'Le grand panier'] },
      { q: 'Que dis-tu doucement quand un camarade prête son jouet ?', ans: 'Merci beaucoup', wrongs: ['Laisse ça', 'Je pars', 'Rien'] },
    ];
    const sz = sizes[(rng.s >>> 6) % sizes.length];
    const placedSz = placeCorrect(sz.ans, sz.wrongs, bag.next(4, rng.s + 19), rng.s + 19);
    list.push({
      id: `var_m1_obs_${course.id}_${session.id}_${seed}`,
      type: 'analyse',
      typeLabel: 'Jeu du Quotidien',
      difficulty: 'Fondamental',
      question: sz.q,
      options: placedSz.options,
      correctIndex: placedSz.correctIndex,
      explanation: `Bonne observation : « ${sz.ans} ».`,
      memoryAnchor: sz.ans,
    });
    return list.slice(0, count);
  }

  // MATERNELLE 2 (4 ans): Comptage jusqu'à 10 et rythmes alternés
  if (stage.id === 'stage_m2') {
    const tokens = ['perles', 'graines', 'coquillages', 'jetons', 'boutons'];
    const token = tokens[rng.s % tokens.length];
    const start = randInt(rng, 2, 8);
    const missing = start + 1;
    const suiteOpts = buildUniqueOptions(missing, [start, start + 2, Math.max(1, start - 1)], token, rng);
    list.push({
      id: `var_m2_suite_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Chaîne Numérique 1–10',
      difficulty: 'Approfondi',
      question: `Complète la file des cartes (${token}) : ${start - 1} ; ${start} ; [ ? ] ; ${start + 2}.`,
      options: suiteOpts.options,
      correctIndex: suiteOpts.correctIndex,
      expectedNumber: missing,
      explanation: `Entre ${start} et ${start + 2}, le nombre qui suit est ${missing}.`,
      trapBreakdown: 'Avance un chiffre à la fois sans sauter.',
      memoryAnchor: `${start} → ${missing} → ${start + 2}`,
    });

    const patterns = [
      { seq: '🟡 🟩 🟡 🟩 🟡 [ ? ]', ans: '🟩 (carré vert)', wrongs: ['🟡 (cercle jaune)', '🔴 (rond rouge)', '🔵 (rond bleu)'] },
      { seq: '🌞 🌧️ 🌞 🌧️ 🌞 [ ? ]', ans: '🌧️ (nuage)', wrongs: ['🌞 (soleil)', '⭐ (étoile)', '🌈 (arc-en-ciel)'] },
      { seq: '🥭 🍍 🥭 🍍 🥭 [ ? ]', ans: '🍍 (ananas)', wrongs: ['🥭 (mangue)', '🍊 (orange)', '🍌 (banane)'] },
      { seq: '🥁 🪈 🥁 🪈 🥁 [ ? ]', ans: '🪈 (flûte)', wrongs: ['🥁 (tambour)', '🔔 (cloche)', '🎸 (guitare)'] },
    ];
    const pat = patterns[(rng.s >>> 4) % patterns.length];
    const pCol = placeCorrect(pat.ans, pat.wrongs, bag.next(4, rng.s + 1), rng.s + 1);
    list.push({
      id: `var_m2_pattern_${course.id}_${session.id}_${seed}`,
      type: 'analyse',
      typeLabel: 'Cadence ABAB',
      difficulty: 'Approfondi',
      question: `Lis le rythme et trouve l’image suivante : ${pat.seq}`,
      options: pCol.options,
      correctIndex: pCol.correctIndex,
      explanation: `Chaque paire alterne dans le même ordre sans jamais doubler.`,
      memoryAnchor: 'Alternance régulière un sur deux.',
    });
    return list.slice(0, count);
  }

  // MATERNELLE 3 (5 ans): Soustractions concrètes <= 20 + syllabes
  if (stage.id === 'stage_m3' || stage.category === 'maternelle') {
    const t3 = instantiateParametricTemplate(TPL_MAT3_FRUITS, `${course.id}_${session.id}_${seed}`);
    const mappedT3 = itemV2ToParameterized(t3, rng.s, 'Retrait Concret (≤ 20)', 'Approfondi', bag);
    if (mappedT3) list.push(mappedT3);

    const words = [
      { mot: 'pa-pa-ye', syl: 3 },
      { mot: 'sa-fou', syl: 2 },
      { mot: 'a-na-nas', syl: 3 },
      { mot: 'ca-cao', syl: 2 },
      { mot: 'pa-nier', syl: 2 },
      { mot: 'ta-bou-ret', syl: 3 },
      { mot: 'hi-ron-delle', syl: 3 },
      { mot: 'bi-bli-o-thèque', syl: 4 },
    ];
    const w = words[(rng.s >>> 3) % words.length];
    const sylOpts = buildUniqueOptions(w.syl, [w.syl + 1, w.mot.replace(/-/g, '').length, Math.max(1, w.syl - 1)], { singular: 'frappe', plural: 'frappes' }, rng);
    list.push({
      id: `var_m3_syl_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Frappe des Syllabes',
      difficulty: 'Fondamental',
      question: `Scande doucement le mot « ${w.mot} ». Combien de frappes entends-tu ?`,
      options: sylOpts.options,
      correctIndex: sylOpts.correctIndex,
      expectedNumber: w.syl,
      explanation: `On prononce ${w.mot} en ${w.syl} syllabes orales bien distinctes.`,
      trapBreakdown: 'Attention à ne pas compter toutes les lettres du mot.',
      memoryAnchor: `${w.mot} = ${w.syl} frappes`,
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 1-2: Monnaie CDF + Additions à retenue
  if (stage.id === 'stage_p1') {
    const items = ['un beignet chaud', 'une gomme blanche', 'un crayon vert', 'un compas simple', 'une mangue douce'];
    const shops = ['au kiosque', 'à la librairie', 'au papetier', 'au stand', 'au magasin'];
    const pick = (rng.s >>> 2) % items.length;
    const billet = randInt(rng, 2000, 6000, 1000);
    const prix = randInt(rng, 500, billet - 500, 500);
    const monnaie = billet - prix;
    const o1 = buildUniqueOptions(monnaie, [monnaie + 500, Math.max(500, monnaie - 500), billet + prix], 'CDF', rng);
    list.push({
      id: `var_p1_money_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Caisse & Monnaie CDF (6–7 ans)',
      difficulty: 'Approfondi',
      question: `Tu achètes ${items[pick]} à ${prix.toLocaleString('fr-FR')} CDF et tu remets ${billet.toLocaleString('fr-FR')} CDF ${shops[pick]}. Combien te rend-on ?`,
      options: o1.options,
      correctIndex: o1.correctIndex,
      expectedNumber: monnaie,
      unit: 'CDF',
      explanation: `${billet.toLocaleString('fr-FR')} − ${prix.toLocaleString('fr-FR')} = ${monnaie.toLocaleString('fr-FR')} CDF.`,
      memoryAnchor: 'Rendu = Billet remis − Prix',
    });

    const objects = ['ardoises', 'craies', 'billes', 'pages', 'jetons'];
    const obj = objects[(rng.s >>> 5) % objects.length];
    const a = randInt(rng, 19, 48);
    const b = randInt(rng, 13, 39);
    const sum = a + b;
    const o2 = buildUniqueOptions(sum, [sum - 10, sum + 10, a + b - 1], obj, rng);
    list.push({
      id: `var_p1_add_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Addition Posée avec Retenue (≤ 100)',
      difficulty: 'Approfondi',
      question: `La première caisse compte ${a} ${obj} et la seconde ${b} ${obj}. Quel est le total ?`,
      options: o2.options,
      correctIndex: o2.correctIndex,
      expectedNumber: sum,
      explanation: `Addition posée avec retenue : ${a} + ${b} = ${sum} ${obj}.`,
      trapBreakdown: 'Reporte toujours la dizaine dès que les unités atteignent 10.',
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 3-4: Marché RDC + Périmètre
  if (stage.id === 'stage_p2' || (stage.category === 'primaire' && stage.id !== 'stage_p3')) {
    const pMarket = instantiateParametricTemplate(TPL_PRIM_MARKET_PROFIT, `${course.id}_${session.id}_${seed}`);
    const mappedMarket = itemV2ToParameterized(pMarket, rng.s, 'Étalage Marché RDC (2 étapes)', 'Approfondi', bag);
    if (mappedMarket) list.push(mappedMarket);

    const places = ['cour de récréation', 'potager scolaire', 'terrain de sport', 'panneau d’affichage'];
    const place = places[(rng.s >>> 4) % places.length];
    const length = randInt(rng, 8, 16);
    const width = randInt(rng, 4, length - 1);
    const perim = 2 * (length + width);
    const oGeo = buildUniqueOptions(perim, [length * width, length + width, perim + 4], 'm', rng);
    list.push({
      id: `var_p2_geo_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Contour & Périmètre (8–9 ans)',
      difficulty: 'Approfondi',
      question: `Un ${place} rectangulaire mesure ${length} m sur ${width} m. Quelle longueur de corde entoure tout son périmètre ?`,
      options: oGeo.options,
      correctIndex: oGeo.correctIndex,
      expectedNumber: perim,
      unit: 'm',
      explanation: `Périmètre = 2 × (${length} + ${width}) = ${perim} m.`,
      trapBreakdown: 'Attention à ne pas multiplier longueur × largeur (qui mesure la surface).',
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 5-6 (TENAFEP)
  if (stage.id === 'stage_p3') {
    const bundles = ['une mallette de géométrie', 'un kit de manuels', 'une tenue sportive', 'un sac d’école'];
    const bundle = bundles[(rng.s >>> 2) % bundles.length];
    const base = randInt(rng, 20000, 80000, 10000);
    const pct = randInt(rng, 10, 25, 5);
    const disc = (base * pct) / 100;
    const net = base - disc;
    const oTen = buildUniqueOptions(net, [disc, base + disc, base - pct * 100], 'CDF', rng);
    list.push({
      id: `var_p3_pct_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Remise & Proportionnalité TENAFEP',
      difficulty: 'Excellence & Blocus',
      question: `En promotion de rentrée, ${bundle} passe de ${base.toLocaleString('fr-FR')} CDF à un rabais de ${pct} %. Quel prix net paie-t-on ?`,
      options: oTen.options,
      correctIndex: oTen.correctIndex,
      expectedNumber: net,
      unit: 'CDF',
      explanation: `Rabais = ${disc.toLocaleString('fr-FR')} CDF ; Net payé = ${net.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: `${disc.toLocaleString('fr-FR')} CDF correspond à la réduction seule.`,
    });

    const speed = randInt(rng, 45, 85, 5);
    const hours = randInt(rng, 2, 5, 1);
    const dist = speed * hours;
    const oDist = buildUniqueOptions(dist, [speed + hours, Math.round(speed / hours), dist + speed], 'km', rng);
    list.push({
      id: `var_p3_dist_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Vitesse & Parcours (TENAFEP)',
      difficulty: 'Approfondi',
      question: `Une navette parcourt l’axe routier à ${speed} km/h constants durant ${hours} heures. Quelle distance sépare le départ de l’arrivée ?`,
      options: oDist.options,
      correctIndex: oDist.correctIndex,
      expectedNumber: dist,
      unit: 'km',
      explanation: `Distance = ${speed} km/h × ${hours} h = ${dist} km.`,
      trapBreakdown: 'Multipliez la vitesse par le temps sans additionner.',
    });
    return list.slice(0, count);
  }

  // Strict subject alignment: only inject finance/tax/accounting parametric templates on matching courses
  const isFinanceTaxCourse = FINANCE_TAX_SIM_TYPES.has(course.simType);
  if (!isFinanceTaxCourse) {
    return buildDomainAlignedVariableExercises({
      course,
      session,
      stage,
      rng,
      seed,
      bag,
      count,
    });
  }

  // Universitaire & Exécutif (templates paramétrés)
  if (
    stage.id === 'stage_u1' ||
    stage.id === 'stage_u2' ||
    stage.id === 'stage_u3' ||
    stage.id === 'stage_m_prof' ||
    stage.id === 'stage_doc' ||
    stage.id === 'stage_pro' ||
    stage.category === 'universite'
  ) {
    const tplProfit = instantiateParametricTemplate(TPL_L1_PROFIT_MAX, `${course.id}_${session.id}_${seed}_p`);
    const tplFin = instantiateParametricTemplate(TPL_L1_SIMPLE_INTEREST_360, `${course.id}_${session.id}_${seed}_f`);
    const tplTva = instantiateParametricTemplate(TPL_L1_TVA_INVOICE, `${course.id}_${session.id}_${seed}_t`);
    const allTpl = [
      itemV2ToParameterized(tplProfit, rng.s + 1, 'Optimisation Marginale P(q)', 'Excellence & Blocus', bag),
      itemV2ToParameterized(tplFin, rng.s + 2, 'Calcul Financier (Base 360j)', 'Approfondi', bag),
      itemV2ToParameterized(tplTva, rng.s + 3, 'Facture & TVA 16 % RDC', 'Fondamental', bag),
    ].filter((x): x is ParameterizedLessonExercise => x !== null);
    if (allTpl.length === 0) return [];
    const rot = rng.s % allTpl.length;
    return [...allTpl.slice(rot), ...allTpl.slice(0, rot)].slice(0, count);
  }

  // Secondaire & Prépa (stage_s1..stage_u0) — finance/tax/econ/budget courses only
  const ht = randInt(rng, 200000, 950000, 50000);
  const tva = Math.round(ht * 0.16);
  const ttc = ht + tva;
  const tvaOpts = buildUniqueOptions(ttc, [ht + Math.round(ht * 0.18), tva, Math.round(ht / 1.16)], 'CDF', rng);
  list.push({
    id: `var_sec_tva_${course.id}_${session.id}_${seed}`,
    type: 'calcul',
    typeLabel: 'TVA 16 % RDC (Secondaire / Prépa)',
    difficulty: 'Approfondi',
    question: `Atelier « ${course.name} » : une prestation de services est facturée ${ht.toLocaleString('fr-FR')} CDF HT (TVA RDC 16 %). Quel total TTC règle le client ?`,
    options: tvaOpts.options,
    correctIndex: tvaOpts.correctIndex,
    expectedNumber: ttc,
    unit: 'CDF',
    explanation: `TVA = ${tva.toLocaleString('fr-FR')} CDF ; TTC = ${ht.toLocaleString('fr-FR')} + ${tva.toLocaleString('fr-FR')} = ${ttc.toLocaleString('fr-FR')} CDF.`,
  });

  const ca = randInt(rng, 50000000, 120000000, 10000000);
  const marginPct = ((rng.s >>> 3) % 2 === 0) ? 0.14 : 0.015;
  const beneficeFiscal = Math.round(ca * marginPct);
  const ibp30 = Math.round(beneficeFiscal * 0.3);
  const min1Pct = Math.round(ca * 0.01);
  const ibpDu = Math.max(ibp30, min1Pct);
  const ibpOpts = buildUniqueOptions(ibpDu, [ibpDu === ibp30 ? min1Pct : ibp30, Math.round(ca * 0.16), Math.round(beneficeFiscal * 0.1)], 'CDF', rng);
  list.push({
    id: `var_sec_ibp_${course.id}_${session.id}_${seed}`,
    type: 'piege',
    typeLabel: 'Règle Fiscale IBP (30 % vs Plancher 1 %)',
    difficulty: 'Approfondi',
    question: `CA annuel = ${(ca / 1e6).toFixed(0)} M CDF, résultat fiscal = ${beneficeFiscal.toLocaleString('fr-FR')} CDF. En appliquant IBP 30 % (min 1 % du CA), quel impôt DGI faut-il provisionner ?`,
    options: ibpOpts.options,
    correctIndex: ibpOpts.correctIndex,
    expectedNumber: ibpDu,
    unit: 'CDF',
    explanation: `MAX(30 % résultat = ${ibp30.toLocaleString('fr-FR')} ; 1 % CA = ${min1Pct.toLocaleString('fr-FR')}) = ${ibpDu.toLocaleString('fr-FR')} CDF.`,
  });

  const capital = randInt(rng, 6, 18, 4) * 1000000;
  const taux = randInt(rng, 8, 12, 2);
  const jours = randInt(rng, 60, 180, 30);
  const interet = Math.round((capital * (taux / 100) * jours) / 360);
  const finOpts = buildUniqueOptions(interet, [Math.round((capital * (taux / 100) * jours) / 365), Math.round(capital * (taux / 100)), interet + 15000], 'CDF', rng);
  list.push({
    id: `var_sec_fin_${course.id}_${session.id}_${seed}`,
    type: 'calcul',
    typeLabel: 'Intérêt Commercial (Base 360j)',
    difficulty: 'Excellence & Blocus',
    question: `Un billet à ordre de ${capital.toLocaleString('fr-FR')} CDF court à ${taux} % l’an sur ${jours} jours (base commerciale explicite 360 jours). Quel intérêt produit-il ?`,
    options: finOpts.options,
    correctIndex: finOpts.correctIndex,
    expectedNumber: interet,
    unit: 'CDF',
    explanation: `${capital.toLocaleString('fr-FR')} × ${taux}% × ${jours}/360 = ${interet.toLocaleString('fr-FR')} CDF.`,
  });

  const rot = (rng.s >>> 5) % list.length;
  return [...list.slice(rot), ...list.slice(0, rot)].slice(0, count);
}
