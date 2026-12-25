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
import { PositionBag } from '../engine/seededRandom';
import { placeCorrect } from '../engine/seededRandom';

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
  const placed = placeCorrect(formatVal(correctVal, unit), distractors, pos, state.s);
  return placed;
}

function itemV2ToParameterized(
  item: ItemV2,
  seed: number,
  typeLabel: string,
  difficulty: LessonExercise['difficulty'],
  bag: PositionBag
): ParameterizedLessonExercise {
  const opts = item.options || [];
  const correctOpt = opts.find((o) => o.correct) || opts[0];
  const distractors = opts.filter((o) => o.id !== correctOpt?.id);
  const pos = bag.next(opts.length || 4, seed);
  const placed = placeCorrect(correctOpt, distractors, pos, seed, (o) => o.text);
  return {
    id: `${item.id}_${seed}`,
    type: item.type === 'single' ? 'calcul' : 'analyse',
    typeLabel,
    difficulty,
    question: item.stem,
    contextPrompt: item.source ? `Référentiel : ${item.source}` : undefined,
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
        .join(' ') || 'Attention aux erreurs de convention ou d’unité.',
    memoryAnchor: `${correctOpt?.text || ''} (${item.skillId})`,
  };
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

  // MATERNELLE 1 (2-3 ans): Éveil sensoriel 1..3 objets, tailles gros/petit, couleurs primaires
  if (stage.id === 'stage_m1') {
    const objectThemes = [
      { sing: 'ballon rouge', plur: 'ballons rouges', bare: { singular: 'ballon', plural: 'ballons' } },
      { sing: 'pomme mûre', plur: 'pommes mûres', bare: { singular: 'pomme', plural: 'pommes' } },
      { sing: 'étoile jaune', plur: 'étoiles jaunes', bare: { singular: 'étoile', plural: 'étoiles' } },
      { sing: 'cube bleu', plur: 'cubes bleus', bare: { singular: 'cube', plural: 'cubes' } },
      { sing: 'fleur orange', plur: 'fleurs orange', bare: { singular: 'fleur', plural: 'fleurs' } },
    ];
    const objTheme = objectThemes[rng.s % objectThemes.length];
    const qty = randInt(rng, 1, 3);
    const o1 = buildUniqueOptions(qty, [qty === 1 ? 2 : 1, qty === 3 ? 2 : 3, 4], objTheme.bare, rng);
    list.push({
      id: `var_m1_count_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Éveil Sensoriel 1–3 Objets',
      difficulty: 'Fondamental',
      question: `Montre du doigt la boîte qui contient exactement ${formatFrenchCount(qty, objTheme.sing, objTheme.plur)}.`,
      contextPrompt: 'Écoute la consigne sans te presser.',
      options: o1.options,
      correctIndex: o1.correctIndex,
      expectedNumber: qty,
      unit: pluralizeFrench(qty, objTheme.bare.singular, objTheme.bare.plural),
      explanation: `On compte un par un avec le doigt jusqu’à ${qty}.`,
      trapBreakdown: `Ne confonds pas la grosseur de l’objet avec le nombre exact (${qty}).`,
      memoryAnchor: `Pointer ${qty} objet(s) un par un`,
    });

    const colors = [
      { target: 'rouge', ex: 'une tomate mûre', wrongs: ['bleu', 'vert', 'jaune'] },
      { target: 'bleu', ex: 'le ciel clair', wrongs: ['rouge', 'jaune', 'vert'] },
      { target: 'jaune', ex: 'une banane mûre', wrongs: ['bleu', 'rouge', 'vert'] },
      { target: 'vert', ex: 'une feuille fraîche', wrongs: ['rouge', 'bleu', 'jaune'] },
      { target: 'orange', ex: 'une carotte', wrongs: ['bleu', 'noir', 'gris'] },
    ];
    const col = colors[(rng.s >>> 3) % colors.length];
    const placedCol = placeCorrect(col.target, col.wrongs, bag.next(4, rng.s), rng.s);
    list.push({
      id: `var_m1_col_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Couleurs & Observation',
      difficulty: 'Fondamental',
      question: `Touche le panier de la couleur de ${col.ex} :`,
      options: placedCol.options,
      correctIndex: placedCol.correctIndex,
      explanation: `La couleur qui correspond à ${col.ex} est ${col.target}.`,
      memoryAnchor: `${col.ex} = ${col.target}`,
    });

    const sizes = [
      { q: 'Quel objet roule facilement sans avoir de coins ?', ans: 'Le ballon rond', wrongs: ['Le cube carré', 'La boîte droite', 'Le livre plat'] },
      { q: 'Quel objet peut-on ranger dans le tout petit panier ?', ans: 'La petite perle', wrongs: ['Le gros ballon', 'La grande chaise', 'Le cartable plein'] },
      { q: 'Que dit-on quand un ami partage son jouet ?', ans: 'Merci', wrongs: ['Pousse-toi', 'Rien du tout', 'Non'] },
    ];
    const sz = sizes[(rng.s >>> 6) % sizes.length];
    const placedSz = placeCorrect(sz.ans, sz.wrongs, bag.next(4, rng.s + 19), rng.s + 19);
    list.push({
      id: `var_m1_obs_${course.id}_${session.id}_${seed}`,
      type: 'analyse',
      typeLabel: 'Découverte du Quotidien',
      difficulty: 'Fondamental',
      question: sz.q,
      options: placedSz.options,
      correctIndex: placedSz.correctIndex,
      explanation: `La bonne réponse est « ${sz.ans} ».`,
      memoryAnchor: sz.ans,
    });
    return list.slice(0, count);
  }

  // MATERNELLE 2 (4 ans): Suites logiques ABAB, comptage jusqu'à 10, latéralité
  if (stage.id === 'stage_m2') {
    const tokens = ['jetons', 'billes', 'cailloux', 'fleurs', 'étoiles'];
    const token = tokens[rng.s % tokens.length];
    const start = randInt(rng, 2, 8);
    const missing = start + 1;
    const suiteOpts = buildUniqueOptions(missing, [start, start + 2, Math.max(1, start - 1)], token, rng);
    list.push({
      id: `var_m2_suite_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Comptage 1–10 & Ordre',
      difficulty: 'Approfondi',
      question: `Compte pour compléter la file des cartes : ${start - 1} ; ${start} ; [ ? ] ; ${start + 2} (${token}).`,
      options: suiteOpts.options,
      correctIndex: suiteOpts.correctIndex,
      expectedNumber: missing,
      explanation: `Après ${start} vient toujours ${missing} avant d’arriver à ${start + 2}.`,
      trapBreakdown: 'Attention à ne pas sauter une carte en comptant.',
      memoryAnchor: `${start} → ${missing} → ${start + 2}`,
    });

    const patterns = [
      { seq: '🔴 🔵 🔴 🔵 🔴 [ ? ]', ans: '🔵 (rond bleu)', wrongs: ['🔴 (rond rouge)', '🟡 (étoile jaune)', '🟩 (carré vert)'] },
      { seq: '⭐ 🌙 ⭐ 🌙 ⭐ [ ? ]', ans: '🌙 (lune)', wrongs: ['⭐ (étoile)', '☀️ (soleil)', '🔵 (rond)'] },
      { seq: '🍎 🍌 🍎 🍌 🍎 [ ? ]', ans: '🍌 (banane)', wrongs: ['🍎 (pomme)', '🍊 (orange)', '🍇 (raisin)'] },
      { seq: '🔺 🟩 🔺 🟩 🔺 [ ? ]', ans: '🟩 (carré vert)', wrongs: ['🔺 (triangle)', '🔵 (rond bleu)', '🟡 (cercle jaune)'] },
    ];
    const pat = patterns[(rng.s >>> 4) % patterns.length];
    const pCol = placeCorrect(pat.ans, pat.wrongs, bag.next(4, rng.s + 1), rng.s + 1);
    list.push({
      id: `var_m2_pattern_${course.id}_${session.id}_${seed}`,
      type: 'analyse',
      typeLabel: 'Suite Logique ABAB',
      difficulty: 'Approfondi',
      question: `Observe l’alternance : ${pat.seq}. Quelle image continue la suite ?`,
      options: pCol.options,
      correctIndex: pCol.correctIndex,
      explanation: `Dans une suite alternée, les deux symboles reviennent tour à tour.`,
      memoryAnchor: 'Observer la règle qui alterne 1 sur 2.',
    });
    return list.slice(0, count);
  }

  // MATERNELLE 3 (5 ans): Syllabes, nombres jusqu'à 20, retraits concrets (TPL_MAT3_FRUITS)
  if (stage.id === 'stage_m3' || stage.category === 'maternelle') {
    const t3 = instantiateParametricTemplate(TPL_MAT3_FRUITS, `${course.id}_${session.id}_${seed}`);
    list.push(itemV2ToParameterized(t3, rng.s, 'Opération Concrète (≤ 20)', 'Approfondi', bag));

    const words = [
      { mot: 'ba-na-ne', syl: 3 },
      { mot: 'ma-nioc', syl: 2 },
      { mot: 'to-ma-te', syl: 3 },
      { mot: 'pa-pa-ye', syl: 3 },
      { mot: 'man-gue', syl: 2 },
      { mot: 'ca-hier', syl: 2 },
      { mot: 'pa-pi-llon', syl: 3 },
      { mot: 'or-di-na-teur', syl: 4 },
    ];
    const w = words[(rng.s >>> 3) % words.length];
    const sylOpts = buildUniqueOptions(w.syl, [w.syl + 1, w.mot.replace(/-/g, '').length, Math.max(1, w.syl - 1)], { singular: 'frappe', plural: 'frappes' }, rng);
    list.push({
      id: `var_m3_syl_${course.id}_${session.id}_${seed}`,
      type: 'concept',
      typeLabel: 'Conscience Phonologique (Syllabes)',
      difficulty: 'Fondamental',
      question: `Écoute le mot « ${w.mot} ». Combien de frappes de mains fais-tu pour ses syllabes ?`,
      options: sylOpts.options,
      correctIndex: sylOpts.correctIndex,
      expectedNumber: w.syl,
      explanation: `On prononce ${w.mot} en ${w.syl} morceaux (syllabes), sans compter chaque lettre isolée.`,
      trapBreakdown: 'Erreur fréquente : compter les lettres du mot au lieu des syllabes frappées.',
      memoryAnchor: `${w.mot} = ${w.syl} syllabes`,
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 1-2 (stage_p1): additions/soustractions <= 100 avec retenue + monnaie CDF simple
  if (stage.id === 'stage_p1') {
    const items = ['un pain', 'un stylo bleu', 'un cahier quadrillé', 'une règle plate', 'un jus naturel'];
    const shops = ['au boulanger', 'au papetier', 'au libraire', 'à la boutique', 'au kiosque'];
    const pick = (rng.s >>> 2) % items.length;
    const billet = randInt(rng, 2000, 5000, 1000);
    const prix = randInt(rng, 500, billet - 500, 500);
    const monnaie = billet - prix;
    const o1 = buildUniqueOptions(monnaie, [monnaie + 500, Math.max(500, monnaie - 500), billet + prix], 'CDF', rng);
    list.push({
      id: `var_p1_money_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Rendu de Monnaie CDF (6–7 ans)',
      difficulty: 'Approfondi',
      question: `${items[pick].charAt(0).toUpperCase() + items[pick].slice(1)} coûte ${prix.toLocaleString('fr-FR')} CDF. Tu donnes ${billet.toLocaleString('fr-FR')} CDF ${shops[pick]}. Combien te rend-on ?`,
      options: o1.options,
      correctIndex: o1.correctIndex,
      expectedNumber: monnaie,
      unit: 'CDF',
      explanation: `${billet.toLocaleString('fr-FR')} − ${prix.toLocaleString('fr-FR')} = ${monnaie.toLocaleString('fr-FR')} CDF.`,
      memoryAnchor: 'Monnaie = Billet − Prix',
    });

    const objects = ['cahiers', 'billes', 'crayons', 'gommes', 'images'];
    const obj = objects[(rng.s >>> 5) % objects.length];
    const a = randInt(rng, 18, 49);
    const b = randInt(rng, 14, 38);
    const sum = a + b;
    const o2 = buildUniqueOptions(sum, [sum - 10, sum + 10, a + b - 1], obj, rng);
    list.push({
      id: `var_p1_add_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Addition avec Retenue (≤ 100)',
      difficulty: 'Approfondi',
      question: `Tu comptes ${a} ${obj} dans la première boîte et ${b} ${obj} dans la seconde. Combien de ${obj} y a-t-il en tout ?`,
      options: o2.options,
      correctIndex: o2.correctIndex,
      expectedNumber: sum,
      explanation: `Unités puis dizaines avec retenue : ${a} + ${b} = ${sum}.`,
      trapBreakdown: 'N’oublie pas la retenue quand la somme des unités dépasse 9.',
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 3-4 (stage_p2): marché bénéfice sur sacs vendus (TPL_PRIM_MARKET_PROFIT) + périmètre
  if (stage.id === 'stage_p2' || (stage.category === 'primaire' && stage.id !== 'stage_p3')) {
    const pMarket = instantiateParametricTemplate(TPL_PRIM_MARKET_PROFIT, `${course.id}_${session.id}_${seed}`);
    list.push(itemV2ToParameterized(pMarket, rng.s, 'Problème Marché RDC (2 étapes)', 'Approfondi', bag));

    const places = ['jardin scolaire', 'terrain de jeu', 'potager familial', 'tableau de classe'];
    const place = places[(rng.s >>> 4) % places.length];
    const length = randInt(rng, 7, 15);
    const width = randInt(rng, 4, length - 1);
    const perim = 2 * (length + width);
    const oGeo = buildUniqueOptions(perim, [length * width, length + width, perim + 2], 'm', rng);
    list.push({
      id: `var_p2_geo_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Périmètre & Mesures (8–9 ans)',
      difficulty: 'Approfondi',
      question: `Un ${place} rectangulaire mesure ${length} m de long et ${width} m de large. Quel est son périmètre ?`,
      options: oGeo.options,
      correctIndex: oGeo.correctIndex,
      expectedNumber: perim,
      unit: 'm',
      explanation: `Périmètre = 2 × (${length} + ${width}) = ${perim} m.`,
      trapBreakdown: 'Ne confonds pas périmètre (tour) et surface (L × l).',
    });
    return list.slice(0, count);
  }

  // PRIMAIRE 5-6 (stage_p3): Proportionnalité, pourcentages, vitesse/distance, TENAFEP
  if (stage.id === 'stage_p3') {
    const bundles = ['un lot scolaire', 'un uniforme complet', 'un cartable équipé', 'un kit de dessin'];
    const bundle = bundles[(rng.s >>> 2) % bundles.length];
    const base = randInt(rng, 20000, 80000, 10000);
    const pct = randInt(rng, 10, 25, 5);
    const disc = (base * pct) / 100;
    const net = base - disc;
    const oTen = buildUniqueOptions(net, [disc, base + disc, base - pct * 100], 'CDF', rng);
    list.push({
      id: `var_p3_pct_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Proportionnalité & Remise TENAFEP',
      difficulty: 'Excellence & Blocus',
      question: `Pour la rentrée, ${bundle} affiché à ${base.toLocaleString('fr-FR')} CDF bénéficie d’une remise de ${pct} %. Quel prix net paie la famille ?`,
      options: oTen.options,
      correctIndex: oTen.correctIndex,
      expectedNumber: net,
      unit: 'CDF',
      explanation: `Remise = ${pct} % de ${base.toLocaleString('fr-FR')} = ${disc.toLocaleString('fr-FR')} CDF. Net = ${net.toLocaleString('fr-FR')} CDF.`,
      trapBreakdown: `${disc.toLocaleString('fr-FR')} CDF est seulement la remise, pas le prix final !`,
    });

    const speed = randInt(rng, 40, 80, 10);
    const hours = randInt(rng, 2, 5, 1);
    const dist = speed * hours;
    const oDist = buildUniqueOptions(dist, [speed + hours, Math.round(speed / hours), dist + speed], 'km', rng);
    list.push({
      id: `var_p3_dist_${course.id}_${session.id}_${seed}`,
      type: 'calcul',
      typeLabel: 'Vitesse, Temps & Distance (TENAFEP)',
      difficulty: 'Approfondi',
      question: `Un bus roule régulièrement à ${speed} km/h pendant ${hours} heures sans arrêt. Quelle distance parcourt-il ?`,
      options: oDist.options,
      correctIndex: oDist.correctIndex,
      expectedNumber: dist,
      unit: 'km',
      explanation: `Distance = Vitesse × Temps = ${speed} × ${hours} = ${dist} km.`,
      trapBreakdown: 'Il faut multiplier la vitesse par la durée (et non additionner les deux nombres).',
    });
    return list.slice(0, count);
  }

  // L1 (stage_u1) et supérieurs: templates paramétrés Analyse / Maths Fin / TVA SYSCOHADA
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
      itemV2ToParameterized(tplProfit, rng.s + 1, 'Analyse Paramétrée P(q)', 'Excellence & Blocus', bag),
      itemV2ToParameterized(tplFin, rng.s + 2, 'Maths Financières (Base 360 explicite)', 'Approfondi', bag),
      itemV2ToParameterized(tplTva, rng.s + 3, 'Facturation TVA 16 % RDC', 'Fondamental', bag),
    ];
    const rot = rng.s % allTpl.length;
    return [...allTpl.slice(rot), ...allTpl.slice(0, rot)].slice(0, count);
  }

  // Cycle d'Orientation & Humanités (stage_s1, stage_s2, stage_s3, stage_u0): TVA + FRNG + IBP
  const ht = randInt(rng, 150000, 900000, 50000);
  const tva = Math.round(ht * 0.16);
  const ttc = ht + tva;
  const tvaOpts = buildUniqueOptions(ttc, [ht + Math.round(ht * 0.18), tva, Math.round(ht / 1.16)], 'CDF', rng);
  list.push({
    id: `var_sec_tva_${course.id}_${session.id}_${seed}`,
    type: 'calcul',
    typeLabel: 'TVA 16 % RDC (Humanités / Prépa)',
    difficulty: 'Approfondi',
    question: `Dans « ${course.name} », une facture commerciale s’élève à ${ht.toLocaleString('fr-FR')} CDF HT (TVA RDC 16 %). Quel est le montant TTC ?`,
    options: tvaOpts.options,
    correctIndex: tvaOpts.correctIndex,
    expectedNumber: ttc,
    unit: 'CDF',
    explanation: `TVA = 16 % de ${ht.toLocaleString('fr-FR')} = ${tva.toLocaleString('fr-FR')} CDF ; TTC = ${ttc.toLocaleString('fr-FR')} CDF.`,
  });

  const ca = randInt(rng, 40000000, 100000000, 10000000);
  const marginPct = ((rng.s >>> 3) % 2 === 0) ? 0.12 : 0.015;
  const beneficeFiscal = Math.round(ca * marginPct);
  const ibp30 = Math.round(beneficeFiscal * 0.3);
  const min1Pct = Math.round(ca * 0.01);
  const ibpDu = Math.max(ibp30, min1Pct);
  const ibpOpts = buildUniqueOptions(ibpDu, [ibpDu === ibp30 ? min1Pct : ibp30, Math.round(ca * 0.16), Math.round(beneficeFiscal * 0.1)], 'CDF', rng);
  list.push({
    id: `var_sec_ibp_${course.id}_${session.id}_${seed}`,
    type: 'piege',
    typeLabel: 'Arbitrage Fiscal IBP (30 % vs 1 % CA)',
    difficulty: 'Approfondi',
    question: `CA annuel = ${(ca / 1e6).toFixed(0)} M CDF, bénéfice fiscal = ${beneficeFiscal.toLocaleString('fr-FR')} CDF. Avec IBP 30 % (min 1 % CA), quel impôt DGI est dû ?`,
    options: ibpOpts.options,
    correctIndex: ibpOpts.correctIndex,
    expectedNumber: ibpDu,
    unit: 'CDF',
    explanation: `MAX(30 % bénéfice = ${ibp30.toLocaleString('fr-FR')} ; 1 % CA = ${min1Pct.toLocaleString('fr-FR')}) = ${ibpDu.toLocaleString('fr-FR')} CDF.`,
  });

  const capital = randInt(rng, 5, 15, 5) * 1000000;
  const taux = randInt(rng, 8, 12, 2);
  const jours = randInt(rng, 60, 180, 30);
  const interet = Math.round((capital * (taux / 100) * jours) / 360);
  const finOpts = buildUniqueOptions(interet, [Math.round((capital * (taux / 100) * jours) / 365), Math.round(capital * (taux / 100)), interet + 10000], 'CDF', rng);
  list.push({
    id: `var_sec_fin_${course.id}_${session.id}_${seed}`,
    type: 'calcul',
    typeLabel: 'Base 360j vs 365j',
    difficulty: 'Excellence & Blocus',
    question: `Placement de ${capital.toLocaleString('fr-FR')} CDF à ${taux} % l’an pendant ${jours} jours (convention explicite 360 jours). Quel est l’intérêt simple ?`,
    options: finOpts.options,
    correctIndex: finOpts.correctIndex,
    expectedNumber: interet,
    unit: 'CDF',
    explanation: `${capital.toLocaleString('fr-FR')} × ${taux}% × ${jours}/360 = ${interet.toLocaleString('fr-FR')} CDF.`,
  });

  const rot = (rng.s >>> 5) % list.length;
  return [...list.slice(rot), ...list.slice(0, rot)].slice(0, count);
}
