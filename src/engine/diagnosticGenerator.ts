import type { AcademicStage } from '../data/curriculumData.ts';
import type { CognitiveProfile, LearningTrack } from '../types/virtualLife.ts';
import { PositionBag, hashSeed, mulberry32, placeCorrect, seededShuffle } from './seededRandom.ts';
import { TPL_MAT3_FRUITS, instantiateParametricTemplate } from './parametricTemplates.ts';

export type CognitiveAxisKey = keyof Omit<CognitiveProfile, 'lastSummary'>;
export type DiagnosticDifficulty = 1 | 2 | 3;

export interface DiagnosticQuestion {
  id: string;
  axis: CognitiveAxisKey;
  axisLabel: string;
  difficulty: DiagnosticDifficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source?: 'parametric' | 'course' | 'bank';
}

export interface DiagnosticBuildContext {
  stage: Pick<AcademicStage, 'id' | 'title' | 'category' | 'order' | 'courses'>;
  mode?: 'initial' | 'entry_promotion';
  learnerUid?: string;
  learnerName?: string;
  attemptCount?: number;
  virtualDay?: number;
  previousScore?: number;
  learningTrack?: LearningTrack;
  completedSessionsCount?: number;
}

export const DIAGNOSTIC_TARGET_COUNT = 15;
export const DIAGNOSTIC_PROMOTION_COUNT = 12;

export function getDiagnosticTargetCount(mode: 'initial' | 'entry_promotion' = 'initial'): number {
  return mode === 'entry_promotion' ? DIAGNOSTIC_PROMOTION_COUNT : DIAGNOSTIC_TARGET_COUNT;
}

export function buildDiagnosticSessionSeed(ctx: DiagnosticBuildContext): string {
  const uidPart = (ctx.learnerUid || '').trim() || 'anon';
  const namePart = (ctx.learnerName || '').trim().toLowerCase() || 'learner';
  const mode = ctx.mode || 'initial';
  const attempt = ctx.attemptCount ?? 0;
  const day = ctx.virtualDay ?? 1;
  const sessions = ctx.completedSessionsCount ?? 0;
  return `${uidPart}::${namePart}::${ctx.stage.id}::${ctx.stage.order}::${mode}::a${attempt}::d${day}::s${sessions}`;
}

export function computeInitialTargetDifficulty(ctx: DiagnosticBuildContext): DiagnosticDifficulty {
  const id = ctx.stage.id;
  if (ctx.stage.category === 'maternelle') {
    if (id === 'stage_m1') return 1;
    if (id === 'stage_m2') return ctx.learningTrack === 'accelere' ? 2 : 1;
    return ctx.learningTrack === 'renforce' ? 1 : 2;
  }
  if (typeof ctx.previousScore === 'number') {
    if (ctx.previousScore >= 80) return 3;
    if (ctx.previousScore < 50) return 1;
    return 2;
  }
  if (ctx.learningTrack === 'accelere') return 3;
  if (ctx.learningTrack === 'renforce') return 1;
  if (ctx.stage.order >= 9) return 3;
  if (ctx.stage.order <= 2) return 1;
  return 2;
}

function makeUniqueNumericOptions(correct: number, candidates: number[], suffix = ''): string[] {
  const vals: number[] = [correct];
  for (const c of candidates) {
    if (c >= 0 && !vals.includes(c)) {
      vals.push(c);
    }
    if (vals.length === 4) break;
  }
  let fallback = correct + 1;
  while (vals.length < 4) {
    if (!vals.includes(fallback)) vals.push(fallback);
    fallback += 1;
  }
  return vals.map((v) => `${v.toLocaleString('fr-FR')}${suffix}`);
}

function formatCdf(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} CDF`;
}

function makeUniqueCdfOptions(correct: number, candidates: number[], allowNegative = false): string[] {
  const vals: number[] = [Math.round(correct)];
  for (const c of candidates) {
    const rounded = Math.round(c);
    if ((allowNegative || rounded >= 0) && !vals.includes(rounded)) {
      vals.push(rounded);
    }
    if (vals.length === 4) break;
  }
  let step = Math.max(100000, Math.round(Math.abs(correct) * 0.25) || 100000);
  while (vals.length < 4) {
    const alt = Math.round(correct) + step;
    if (!vals.includes(alt)) vals.push(alt);
    step += 100000;
  }
  return vals.map(formatCdf);
}

function buildMaternelleParametricQuestions(seedStr: string, stageId: string): DiagnosticQuestion[] {
  const rng = mulberry32(hashSeed(`mat_param::${seedStr}`));
  const items: DiagnosticQuestion[] = [];

  const objectsPool = [
    { singular: 'pomme rouge', plural: 'pommes rouges', verb: 'donne' },
    { singular: 'mangue sucrée', plural: 'mangues sucrées', verb: 'offre' },
    { singular: 'orange', plural: 'oranges', verb: 'ajoute' },
    { singular: 'bille bleue', plural: 'billes bleues', verb: 'donne' },
    { singular: 'crayon de couleur', plural: 'crayons de couleur', verb: 'prête' },
    { singular: 'banane jaune', plural: 'bananes jaunes', verb: 'apporte' },
    { singular: 'cube en bois', plural: 'cubes en bois', verb: 'donne' },
    { singular: 'fleur', plural: 'fleurs', verb: 'apporte' },
  ];
  const pickObj = () => objectsPool[Math.floor(rng() * objectsPool.length)];

  // 1. Concrete addition (tier 1)
  const obj1 = pickObj();
  const maxA = stageId === 'stage_m1' ? 3 : 5;
  const a1 = 1 + Math.floor(rng() * maxA);
  const b1 = 1 + Math.floor(rng() * (stageId === 'stage_m1' ? 2 : 3));
  const sum1 = a1 + b1;
  items.push({
    id: `dm_p_add_${a1}_${b1}`,
    axis: 'logique',
    axisLabel: 'Logique & Nombres',
    difficulty: sum1 <= 4 ? 1 : 2,
    prompt: `Si tu as ${a1} ${a1 > 1 ? obj1.plural : obj1.singular} et qu’on t’en ${obj1.verb} ${b1} autre${b1 > 1 ? 's' : ''}, combien en as-tu maintenant ?`,
    options: makeUniqueNumericOptions(sum1, [sum1 + 1, Math.max(1, sum1 - 1), a1, b1 + 2]),
    correctIndex: 0,
    explanation: `${a1} + ${b1} = ${sum1}. Compter un par un donne ${sum1}.`,
    source: 'parametric',
  });

  // 2. Number sequence (tier 1-2)
  const start = 1 + Math.floor(rng() * (stageId === 'stage_m1' ? 3 : 6));
  const next = start + 3;
  items.push({
    id: `dm_p_seq_${start}`,
    axis: 'logique',
    axisLabel: 'Suite simple',
    difficulty: start <= 3 ? 1 : 2,
    prompt: `Complète la suite des nombres : ${start}, ${start + 1}, ${start + 2}, ... ?`,
    options: makeUniqueNumericOptions(next, [next + 1, start, Math.max(0, start - 1), next + 2]),
    correctIndex: 0,
    explanation: `On avance de 1 à chaque fois : après ${start + 2} vient ${next}.`,
    source: 'parametric',
  });

  // 3. Reuse parametric template TPL_MAT3_FRUITS (tier 2)
  const tplItem = instantiateParametricTemplate(TPL_MAT3_FRUITS, seedStr);
  const tplOptions = tplItem.options || [];
  const tplCorrectIdx = tplOptions.findIndex((o) => o.correct);
  if (tplCorrectIdx >= 0 && tplOptions.length >= 4) {
    items.push({
      id: `dm_p_tpl_${tplItem.id}`,
      axis: 'logique',
      axisLabel: 'Calcul concret',
      difficulty: stageId === 'stage_m1' ? 2 : 3,
      prompt: tplItem.stem,
      options: tplOptions.slice(0, 4).map((o) => o.text),
      correctIndex: tplCorrectIdx,
      explanation: tplItem.explanation,
      source: 'parametric',
    });
  }

  // 4. Concrete sharing / comparison (tier 2-3)
  const obj2 = pickObj();
  const baseQty = 2 + Math.floor(rng() * 3); // 2..4
  const doubleQty = baseQty * 2;
  items.push({
    id: `dm_p_share_${doubleQty}`,
    axis: 'leadership',
    axisLabel: 'Partage équitable',
    difficulty: 3,
    prompt: `Tu partages ${doubleQty} ${obj2.plural} de façon égale entre 2 amis. Combien chacun reçoit-il ?`,
    options: makeUniqueNumericOptions(baseQty, [doubleQty, baseQty + 1, Math.max(1, baseQty - 1), baseQty + 2]),
    correctIndex: 0,
    explanation: `Partager ${doubleQty} en 2 parts égales donne ${baseQty} pour chaque ami.`,
    source: 'parametric',
  });

  // 5. Counting back / subtraction (tier 2)
  const obj3 = pickObj();
  const startQty = 3 + Math.floor(rng() * 4);
  const eaten = 1 + Math.floor(rng() * 2);
  const left = startQty - eaten;
  items.push({
    id: `dm_p_sub_${startQty}_${eaten}`,
    axis: 'memoire',
    axisLabel: 'Compter & Retenir',
    difficulty: 2,
    prompt: `Il y a ${startQty} ${obj3.plural} dans le panier. On en retire ${eaten}. Combien en reste-t-il ?`,
    options: makeUniqueNumericOptions(left, [startQty + eaten, left + 1, startQty, Math.max(0, left - 1)]),
    correctIndex: 0,
    explanation: `${startQty} − ${eaten} = ${left}.`,
    source: 'parametric',
  });

  return items;
}

function buildPrimaireParametricQuestions(seedStr: string): DiagnosticQuestion[] {
  const rng = mulberry32(hashSeed(`prim_param::${seedStr}`));
  const items: DiagnosticQuestion[] = [];

  // 1. Multiplication
  const mA = 4 + Math.floor(rng() * 6);
  const mB = 4 + Math.floor(rng() * 6);
  const prod = mA * mB;
  items.push({
    id: `dp_p_mul_${mA}_${mB}`,
    axis: 'logique',
    axisLabel: 'Calcul',
    difficulty: mA >= 7 && mB >= 7 ? 3 : 2,
    prompt: `Combien font ${mA} × ${mB} ?`,
    options: makeUniqueNumericOptions(prod, [prod + mA, Math.max(1, prod - mB), prod + 4, (mA - 1) * mB]),
    correctIndex: 0,
    explanation: `${mA} × ${mB} = ${prod}.`,
    source: 'parametric',
  });

  // 2. CDF change calculation
  const billChoices = [5000, 10000, 20000];
  const bill = billChoices[Math.floor(rng() * billChoices.length)];
  const priceSteps = Math.floor(bill / 1000) - 2;
  const price = (1 + Math.floor(rng() * Math.max(2, priceSteps))) * 1000 + (rng() > 0.5 ? 200 : 500);
  const change = bill - price;
  items.push({
    id: `dp_p_monnaie_${bill}_${price}`,
    axis: 'capaciteFinanciere',
    axisLabel: 'Monnaie (CDF)',
    difficulty: bill >= 10000 ? 2 : 1,
    prompt: `Tu paies un cahier de ${formatCdf(price)} avec un billet de ${formatCdf(bill)}. Combien te rend-on ?`,
    options: makeUniqueCdfOptions(change, [change + 500, change - 1000, change + 1000, change + 200]),
    correctIndex: 0,
    explanation: `${formatCdf(bill)} − ${formatCdf(price)} = ${formatCdf(change)}.`,
    source: 'parametric',
  });

  // 3. Savings over days
  const daily = (2 + Math.floor(rng() * 7)) * 100;
  const days = 4 + Math.floor(rng() * 5);
  const saved = daily * days;
  items.push({
    id: `dp_p_save_${daily}_${days}`,
    axis: 'capaciteEntrepreneuriale',
    axisLabel: 'Épargne',
    difficulty: days >= 7 ? 3 : 2,
    prompt: `Si tu épargnes ${formatCdf(daily)} chaque jour pendant ${days} jours, combien auras-tu économisé ?`,
    options: makeUniqueCdfOptions(saved, [saved + daily, saved - daily, daily + days * 100, saved + 500]),
    correctIndex: 0,
    explanation: `${days} × ${formatCdf(daily)} = ${formatCdf(saved)}.`,
    source: 'parametric',
  });

  // 4. Half / fraction
  const halfBase = (15 + Math.floor(rng() * 45)) * 2;
  const half = halfBase / 2;
  items.push({
    id: `dp_p_half_${halfBase}`,
    axis: 'logique',
    axisLabel: 'Fraction',
    difficulty: halfBase >= 100 ? 2 : 1,
    prompt: `La moitié de ${halfBase} est égale à :`,
    options: makeUniqueNumericOptions(half, [Math.max(1, half - 10), half + 10, halfBase * 2, half + 5]),
    correctIndex: 0,
    explanation: `${halfBase} ÷ 2 = ${half}.`,
    source: 'parametric',
  });

  // 5. Minutes in hours
  const hours = 2 + Math.floor(rng() * 4);
  const mins = hours * 60;
  items.push({
    id: `dp_p_time_${hours}`,
    axis: 'memoire',
    axisLabel: 'Temps & Mesures',
    difficulty: hours >= 4 ? 3 : 2,
    prompt: `Combien de minutes y a-t-il dans ${hours} heures ?`,
    options: makeUniqueNumericOptions(mins, [mins - 60, mins + 60, mins - 30, hours * 100], ' min'),
    correctIndex: 0,
    explanation: `${hours} × 60 = ${mins} minutes.`,
    source: 'parametric',
  });

  return items;
}

function buildAdvancedParametricQuestions(seedStr: string): DiagnosticQuestion[] {
  const rng = mulberry32(hashSeed(`adv_param::${seedStr}`));
  const items: DiagnosticQuestion[] = [];

  // 1. TVA 16% RDC
  const ht = (5 + Math.floor(rng() * 20)) * 100000;
  const ttc = Math.round(ht * 1.16);
  items.push({
    id: `du_p_tva_${ht}`,
    axis: 'capaciteFinanciere',
    axisLabel: 'Fiscalité RDC (TVA)',
    difficulty: 2,
    prompt: `Une facture Hors Taxes s’élève à ${formatCdf(ht)}. Avec la TVA légale de 16 % en RDC, quel est le montant TTC ?`,
    options: [
      formatCdf(ttc),
      formatCdf(Math.round(ht * 1.18)),
      formatCdf(Math.round(ht * 0.84)),
      formatCdf(Math.round(ht * 1.016)),
    ],
    correctIndex: 0,
    explanation: `${formatCdf(ht)} × 1,16 = ${formatCdf(ttc)}.`,
    source: 'parametric',
  });

  // 2. Variable margin rate
  const priceK = 20 + Math.floor(rng() * 30); // 20..49k
  const marginPctPool = [25, 40, 50, 60];
  const marginPct = marginPctPool[Math.floor(rng() * marginPctPool.length)];
  const pv = priceK * 1000;
  const cv = Math.round(pv * (1 - marginPct / 100));
  const unitMargin = pv - cv;
  const otherPcts = [20, 30, 35, 45, 55, 65, 70, 75].filter((p) => p !== marginPct);
  const chosenWrong = seededShuffle(otherPcts, hashSeed(`${seedStr}::mcv`)).slice(0, 3);
  items.push({
    id: `du_p_mcv_${pv}_${cv}`,
    axis: 'logique',
    axisLabel: 'Analyse de Données',
    difficulty: 3,
    prompt: `Un produit est vendu ${formatCdf(pv)} avec un coût variable unitaire de ${formatCdf(cv)}. Quel est son taux de marge sur coût variable ?`,
    options: [`${marginPct} %`, ...chosenWrong.map((p) => `${p} %`)],
    correctIndex: 0,
    explanation: `Marge unitaire = ${formatCdf(unitMargin)} ; ${formatCdf(unitMargin)} ÷ ${formatCdf(pv)} = ${marginPct} %.`,
    source: 'parametric',
  });

  // 3. Compound interest
  const capPool = [5000, 10000, 20000];
  const cap = capPool[Math.floor(rng() * capPool.length)];
  const ratePool = [10, 20];
  const rate = ratePool[Math.floor(rng() * ratePool.length)];
  const factor = 1 + rate / 100;
  const finalVal = Math.round(cap * factor * factor);
  const simpleVal = Math.round(cap * (1 + (2 * rate) / 100));
  items.push({
    id: `du_p_ic_${cap}_${rate}`,
    axis: 'logique',
    axisLabel: 'Mathématiques Financières',
    difficulty: 3,
    prompt: `Un capital de ${cap.toLocaleString('fr-FR')} USD placé à ${rate} % d’intérêt composé annuel vaut après 2 ans :`,
    options: [
      `${finalVal.toLocaleString('fr-FR')} USD`,
      `${simpleVal.toLocaleString('fr-FR')} USD`,
      `${Math.round(cap * factor).toLocaleString('fr-FR')} USD`,
      `${Math.round(finalVal + cap * 0.1).toLocaleString('fr-FR')} USD`,
    ],
    correctIndex: 0,
    explanation: `${cap.toLocaleString('fr-FR')} × (${factor.toFixed(2).replace('.', ',')})² = ${finalVal.toLocaleString('fr-FR')} USD.`,
    source: 'parametric',
  });

  // 4. Net Treasury (FRNG - BFR)
  const frng = (12 + Math.floor(rng() * 15)) * 100000;
  const bfr = (6 + Math.floor(rng() * 12)) * 100000;
  const tn = frng - bfr;
  items.push({
    id: `du_p_tn_${frng}_${bfr}`,
    axis: 'capaciteFinanciere',
    axisLabel: 'Trésorerie',
    difficulty: 2,
    prompt: `Une PME affiche un FRNG de ${formatCdf(frng)} et un BFR de ${formatCdf(bfr)}. Quelle est sa Trésorerie Nette ?`,
    options: makeUniqueCdfOptions(
      tn,
      [frng + bfr, bfr - frng, tn + 300000, Math.round(frng / 2)],
      true
    ),
    correctIndex: 0,
    explanation: `TN = FRNG − BFR = ${formatCdf(frng)} − ${formatCdf(bfr)} = ${formatCdf(tn)}.`,
    source: 'parametric',
  });

  return items;
}

function buildStaticBankForCategory(category: AcademicStage['category']): DiagnosticQuestion[] {
  if (category === 'maternelle') {
    return [
      { id: 'dm_b1', axis: 'memoire', axisLabel: 'Observation', difficulty: 1, prompt: 'Quelle forme n’a aucun coin et roule facilement comme un ballon ?', options: ['Le rond (cercle)', 'Le carré', 'Le triangle', 'Le cube'], correctIndex: 0, explanation: 'Le rond est tout lisse sans aucun coin.' },
      { id: 'dm_b2', axis: 'communication', axisLabel: 'Langage & Politesse', difficulty: 1, prompt: 'Que dit-on poliment quand on arrive le matin en classe ?', options: ['Bonjour !', 'Au revoir !', 'Rien du tout', 'Bonne nuit !'], correctIndex: 0, explanation: 'On dit « Bonjour » avec le sourire.' },
      { id: 'dm_b3', axis: 'creativite', axisLabel: 'Couleurs', difficulty: 1, prompt: 'De quelle couleur est généralement une banane bien mûre ?', options: ['Jaune', 'Bleue', 'Noire', 'Grise'], correctIndex: 0, explanation: 'La banane mûre est jaune.' },
      { id: 'dm_b4', axis: 'leadership', axisLabel: 'Vivre ensemble', difficulty: 1, prompt: 'Si un ami n’a plus de crayon, quelle est la meilleure attitude ?', options: ['Partager ou prêter un crayon', 'Cacher tous les crayons', 'Crier fort', 'Partir'], correctIndex: 0, explanation: 'Le partage et l’entraide construisent la classe.' },
      { id: 'dm_b5', axis: 'logique', axisLabel: 'Comparaison', difficulty: 1, prompt: 'Lequel de ces animaux est le plus grand ?', options: ['Un éléphant', 'Une fourmi', 'Un poussin', 'Une abeille'], correctIndex: 0, explanation: 'L’éléphant est beaucoup plus grand.' },
      { id: 'dm_b6', axis: 'memoire', axisLabel: 'Motricité', difficulty: 1, prompt: 'Combien de doigts as-tu sur une seule main ?', options: ['5', '3', '10', '2'], correctIndex: 0, explanation: 'Une main compte 5 doigts.' },
      { id: 'dm_b7', axis: 'capaciteFinanciere', axisLabel: 'Soin des objets', difficulty: 2, prompt: 'Pourquoi range-t-on ses jouets dans le bac après avoir joué ?', options: ['Pour ne rien abîmer ni perdre', 'Pour les cacher sous la chaise', 'Pour ne plus jamais jouer', 'Pour faire du bruit'], correctIndex: 0, explanation: 'Ranger ses jouets protège nos affaires pour le lendemain.' },
      { id: 'dm_b8', axis: 'communication', axisLabel: 'Écoute', difficulty: 1, prompt: 'Que fait-on quand la maîtresse explique une histoire ?', options: ['On écoute attentivement', 'On court partout', 'On tape sur la table', 'On se bouche les oreilles'], correctIndex: 0, explanation: 'Bien écouter aide à retenir.' },
      { id: 'dm_b9', axis: 'creativite', axisLabel: 'Tri & Rangement', difficulty: 2, prompt: 'Si tu dois ranger des billes rouges et bleues séparément, comment fais-tu ?', options: ['Les rouges ensemble et les bleues ensemble', 'Toutes dans la poche', 'On les mélange exprès', 'On les cache'], correctIndex: 0, explanation: 'Trier consiste à regrouper ce qui se ressemble.' },
      { id: 'dm_b10', axis: 'capaciteEntrepreneuriale', axisLabel: 'Initiative', difficulty: 2, prompt: 'Pour grandir, de quoi une petite plante en classe a-t-elle besoin ?', options: ['D’eau et de lumière', 'De cailloux seulement', 'De peinture', 'De savon'], correctIndex: 0, explanation: 'Une plante grandit avec de l’eau et de la lumière.' },
      { id: 'dm_b11', axis: 'memoire', axisLabel: 'Hygiène', difficulty: 1, prompt: 'Quand doit-on se laver les mains au savon ?', options: ['Avant de manger', 'Jamais', 'Seulement le dimanche', 'En dormant'], correctIndex: 0, explanation: 'Se laver les mains avant de manger protège la santé.' },
      { id: 'dm_b12', axis: 'leadership', axisLabel: 'Confiance', difficulty: 2, prompt: 'Si tu n’arrives pas tout de suite à faire un puzzle, que fais-tu ?', options: ['J’essaie calmement encore une fois', 'Je déchire le puzzle', 'Je pleure sans essayer', 'J’abandonne pour toujours'], correctIndex: 0, explanation: 'Persévérer calmement fait grandir le cerveau.' },
      { id: 'dm_b13', axis: 'capaciteFinanciere', axisLabel: 'Économie d’eau', difficulty: 2, prompt: 'Après s’être lavé les mains, que fait-on avec le robinet ?', options: ['On le ferme bien', 'On le laisse couler longtemps', 'On l’arrache', 'On joue avec l’eau par terre'], correctIndex: 0, explanation: 'Fermer le robinet évite le gaspillage.' },
      { id: 'dm_b14', axis: 'communication', axisLabel: 'Politesse', difficulty: 1, prompt: 'Que dit-on quand quelqu’un te rend un service ?', options: ['Merci !', 'Pousse-toi !', 'Non !', 'Au revoir !'], correctIndex: 0, explanation: 'Dire « Merci » montre notre respect et notre reconnaissance.' },
      { id: 'dm_b15', axis: 'creativite', axisLabel: 'Rythme & Formes', difficulty: 3, prompt: 'Dans la suite : rond, carré, rond, carré, ... quelle forme vient ensuite ?', options: ['Un rond', 'Un triangle', 'Un nuage', 'Une étoile'], correctIndex: 0, explanation: 'La suite alterne rond puis carré : après carré vient rond.' },
      { id: 'dm_b16', axis: 'logique', axisLabel: 'Contraires', difficulty: 2, prompt: 'Quel est le contraire de « grand » ?', options: ['Petit', 'Fort', 'Rapide', 'Jaune'], correctIndex: 0, explanation: '« Petit » est le contraire de « grand ».' },
      { id: 'dm_b17', axis: 'capaciteEntrepreneuriale', axisLabel: 'Organisation', difficulty: 3, prompt: 'Avant d’aller à l’école le matin, quelle habitude aide à ne rien oublier ?', options: ['Préparer son sac calmement à l’avance', 'Laisser ses cahiers par terre', 'Courir sans regarder', 'Tout mélanger'], correctIndex: 0, explanation: 'Préparer son sac aide à être prêt et calme.' },
      { id: 'dm_b18', axis: 'memoire', axisLabel: 'Temps', difficulty: 2, prompt: 'Quand brille le soleil haut dans le ciel ?', options: ['Pendant la journée', 'En pleine nuit', 'Sous la table', 'Dans la valise'], correctIndex: 0, explanation: 'Le soleil brille pendant la journée.' },
      { id: 'dm_b19', axis: 'leadership', axisLabel: 'Respect', difficulty: 2, prompt: 'Que fait-on si on bouscule un camarade sans faire exprès ?', options: ['On dit « Pardon » et on l’aide', 'On rit fort', 'On s’enfuit', 'On crie'], correctIndex: 0, explanation: 'Demander pardon garde la paix dans la classe.' },
      { id: 'dm_b20', axis: 'creativite', axisLabel: 'Observation nature', difficulty: 3, prompt: 'Quel animal donne du lait et fait « meuh » ?', options: ['La vache', 'Le poisson', 'L’oiseau', 'Le serpent'], correctIndex: 0, explanation: 'La vache donne du lait.' },
      { id: 'dm_b21', axis: 'communication', axisLabel: 'Sons & Mots', difficulty: 3, prompt: 'Quel mot commence par le même son que « Maman » ?', options: ['Mangue', 'Ballon', 'Table', 'Soleil'], correctIndex: 0, explanation: '« Maman » et « Mangue » commencent par le son /m/.' },
      { id: 'dm_b22', axis: 'capaciteFinanciere', axisLabel: 'Choix simple', difficulty: 3, prompt: 'Si tu n’as qu’une petite boîte à goûter, que mets-tu dedans ?', options: ['Ce que tu vas vraiment manger', 'Des cailloux lourds', 'Des jouets cassés', 'Du papier froissé'], correctIndex: 0, explanation: 'Choisir ce qui est utile évite le gaspillage.' },
    ];
  }

  if (category === 'primaire') {
    return [
      { id: 'dp_b1', axis: 'communication', axisLabel: 'Grammaire', difficulty: 1, prompt: 'Dans « Les élèves étudient sérieusement », quel est le verbe conjugué ?', options: ['étudient', 'élèves', 'sérieusement', 'Les'], correctIndex: 0, explanation: '« étudient » est le verbe étudier au présent.' },
      { id: 'dp_b2', axis: 'memoire', axisLabel: 'Géométrie', difficulty: 1, prompt: 'Combien de côtés égaux possède un carré ?', options: ['4', '2', '3', '6'], correctIndex: 0, explanation: 'Un carré a 4 côtés égaux et 4 angles droits.' },
      { id: 'dp_b3', axis: 'leadership', axisLabel: 'Civisme', difficulty: 1, prompt: 'En groupe de travail, le rôle d’un bon chef d’équipe est de :', options: ['Écouter chacun et répartir les tâches justement', 'Faire tout tout seul sans écouter', 'Accuser les autres', 'Ne rien faire'], correctIndex: 0, explanation: 'Un bon leader coordonne et écoute.' },
      { id: 'dp_b4', axis: 'creativite', axisLabel: 'Sciences', difficulty: 2, prompt: 'Quel organe pompe le sang dans tout le corps humain ?', options: ['Le cœur', 'L’estomac', 'Le poumon', 'Le rein'], correctIndex: 0, explanation: 'Le cœur assure la circulation du sang.' },
      { id: 'dp_b5', axis: 'memoire', axisLabel: 'Mesures', difficulty: 1, prompt: 'Combien y a-t-il de centimètres dans 1 mètre ?', options: ['100 cm', '10 cm', '1 000 cm', '50 cm'], correctIndex: 0, explanation: '1 m = 100 cm.' },
      { id: 'dp_b6', axis: 'communication', axisLabel: 'Orthographe', difficulty: 2, prompt: 'Quelle phrase est correctement écrite ?', options: ['Ils ont fini leur devoir.', 'Ils on fini leur devoir.', 'Ils sont fini leur devoir.', 'Ils ont finit leur devoir.'], correctIndex: 0, explanation: '« ont » (verbe avoir) et participe passé « fini ».' },
      { id: 'dp_b7', axis: 'capaciteFinanciere', axisLabel: 'Budget', difficulty: 2, prompt: 'Si une dépense est plus grande que l’argent disponible, la caisse devient :', options: ['En déficit', 'Infinie', 'Doublée', 'Gratuite'], correctIndex: 0, explanation: 'Dépenser plus que ce qu’on possède crée un déficit.' },
      { id: 'dp_b8', axis: 'creativite', axisLabel: 'Méthode AEHS', difficulty: 2, prompt: 'Pourquoi doit-on expliquer ce qu’on a appris avec ses propres mots ?', options: ['Pour prouver qu’on a vraiment compris', 'Pour perdre du temps', 'Pour copier le voisin', 'C’est inutile'], correctIndex: 0, explanation: 'Reformuler ancre la connaissance dans le cerveau.' },
      { id: 'dp_b9', axis: 'capaciteEntrepreneuriale', axisLabel: 'Qualité', difficulty: 2, prompt: 'Un petit vendeur de jus fidélise ses clients grâce à :', options: ['La propreté, l’honnêteté et un bon accueil', 'Des prix cachés', 'Des produits périmés', 'L’impolitesse'], correctIndex: 0, explanation: 'Qualité et confiance sont la base de tout commerce.' },
      { id: 'dp_b10', axis: 'leadership', axisLabel: 'Persévérance', difficulty: 1, prompt: 'Que faire après une erreur dans un exercice ?', options: ['Lire la correction pour comprendre la cause', 'Fermer le cahier définitivement', 'Accuser le stylo', 'Cacher la feuille'], correctIndex: 0, explanation: 'Chaque erreur comprise devient un progrès.' },
      { id: 'dp_b11', axis: 'logique', axisLabel: 'Périmètre', difficulty: 3, prompt: 'Quel est le périmètre d’un carré dont chaque côté mesure 6 cm ?', options: ['24 cm', '12 cm', '36 cm', '18 cm'], correctIndex: 0, explanation: 'Périmètre du carré = 4 × 6 cm = 24 cm.' },
      { id: 'dp_b12', axis: 'capaciteEntrepreneuriale', axisLabel: 'Prix & Bénéfice', difficulty: 3, prompt: 'Tu achètes une mangue à 500 CDF et la revends à 800 CDF. Quel est ton bénéfice ?', options: ['300 CDF', '1 300 CDF', '500 CDF', '200 CDF'], correctIndex: 0, explanation: 'Bénéfice = Prix de vente − Coût d’achat = 800 − 500 = 300 CDF.' },
      { id: 'dp_b13', axis: 'communication', axisLabel: 'Vocabulaire', difficulty: 3, prompt: 'Quel est le synonyme le plus proche du mot « courageux » ?', options: ['Brave', 'Paresseux', 'Inquiet', 'Timide'], correctIndex: 0, explanation: '« Brave » signifie courageux.' },
      { id: 'dp_b14', axis: 'creativite', axisLabel: 'Écologie', difficulty: 2, prompt: 'Quel geste protège le mieux la cour de l’école ?', options: ['Jeter les emballages dans la poubelle', 'Tout laisser par terre', 'Casser les branches', 'Gaspiller l’eau'], correctIndex: 0, explanation: 'Une cour propre protège la santé de tous.' },
      { id: 'dp_b15', axis: 'memoire', axisLabel: 'Géographie RDC', difficulty: 3, prompt: 'Quelle est la capitale de la République Démocratique du Congo ?', options: ['Kinshasa', 'Lubumbashi', 'Goma', 'Kisangani'], correctIndex: 0, explanation: 'Kinshasa est la capitale de la RDC.' },
      { id: 'dp_b16', axis: 'leadership', axisLabel: 'Honnêteté', difficulty: 3, prompt: 'Tu trouves un stylo appartenant à un camarade dans la cour. Que fais-tu ?', options: ['Le rendre à son propriétaire ou à l’enseignant', 'Le garder en secret', 'Le casser', 'Le revendre'], correctIndex: 0, explanation: 'L’honnêteté bâtit la confiance.' },
    ];
  }

  return [
    { id: 'du_b1', axis: 'capaciteFinanciere', axisLabel: 'Comptabilité SYSCOHADA', difficulty: 1, prompt: 'Quelle équation traduit l’équilibre fondamental du Bilan SYSCOHADA ?', options: ['Actif = Passif (Capitaux Propres + Dettes)', 'Actif = Produits − Charges', 'Ventes = Bénéfice + TVA', 'Trésorerie = Chiffre d’Affaires'], correctIndex: 0, explanation: 'Tout emploi (Actif) est financé par une ressource (Passif).' },
    { id: 'du_b2', axis: 'logique', axisLabel: 'Trésorerie', difficulty: 2, prompt: 'Comment calcule-t-on la Trésorerie Nette (TN) à partir du FRNG et du BFR ?', options: ['TN = FRNG − BFR', 'TN = FRNG + BFR', 'TN = BFR ÷ FRNG', 'TN = Chiffre d’Affaires − TVA'], correctIndex: 0, explanation: 'TN = FRNG − BFR : le FRNG doit couvrir le BFR pour dégager un excédent de cash.' },
    { id: 'du_b3', axis: 'capaciteEntrepreneuriale', axisLabel: 'Rentabilité', difficulty: 2, prompt: 'Le Seuil de Rentabilité (Point Mort) est atteint lorsque :', options: ['La Marge sur Coût Variable couvre exactement les Charges Fixes', 'Les ventes égalent zéro', 'Les dettes dépassent le capital', 'On embauche 10 personnes'], correctIndex: 0, explanation: 'À ce niveau exact, le Résultat Net est nul (0 perte, 0 profit).' },
    { id: 'du_b4', axis: 'leadership', axisLabel: 'Droit OHADA', difficulty: 2, prompt: 'Dans une SARL conforme à l’Acte Uniforme OHADA, la responsabilité des associés est en principe :', options: ['Limitée au montant de leurs apports', 'Illimitée sur tous leurs biens personnels', 'Interdite aux nationaux', 'Nulle même en cas de fraude du gérant'], correctIndex: 0, explanation: 'La SARL protège le patrimoine privé des associés, sauf faute de gestion ou fraude.' },
    { id: 'du_b5', axis: 'communication', axisLabel: 'Communication Pro', difficulty: 1, prompt: 'Dans une note de synthèse à un Directeur Général, quelle structure est la plus efficace ?', options: ['Conclusion & recommandation chiffrée en tête, puis arguments et preuves', 'Raconter son histoire personnelle sur 4 pages sans chiffres', 'Écrire uniquement des abréviations internes', 'Omettre les risques'], correctIndex: 0, explanation: 'La méthode pyramidale (BLUF) va droit à la décision.' },
    { id: 'du_b6', axis: 'memoire', axisLabel: 'Méthode AEHS', difficulty: 1, prompt: 'Quelle différence existe entre Chiffre d’Affaires (Ventes) et Cash disponible en banque ?', options: ['Les ventes à crédit sont du CA mais pas encore du cash encaissé', 'Aucune, ils sont toujours strictement identiques', 'Le cash est toujours supérieur au CA', 'La TVA appartient définitivement au bénéfice'], correctIndex: 0, explanation: 'Vendre à crédit augmente le CA sans faire entrer immédiatement le cash.' },
    { id: 'du_b7', axis: 'capaciteEntrepreneuriale', axisLabel: 'Gestion Commerciale', difficulty: 3, prompt: 'Dans un modèle économique sain, quel ratio entre Valeur Vie Client (LTV) et Coût d’Acquisition (CAC) est visé ?', options: ['LTV / CAC ≥ 3', 'LTV / CAC < 0,5', 'CAC = 10 × LTV', 'LTV = 0'], correctIndex: 0, explanation: 'Un client doit rapporter au moins 3 fois ce qu’il coûte à acquérir.' },
    { id: 'du_b8', axis: 'leadership', axisLabel: 'Éthique & Gouvernance', difficulty: 1, prompt: 'Un directeur financier découvre une facture fictive destinée à réduire l’impôt DGI. Que doit-il faire ?', options: ['Refuser l’écriture frauduleuse et alerter la direction/audit', 'L’enregistrer discrètement', 'Doubler le montant', 'Effacer les traces'], correctIndex: 0, explanation: 'L’intégrité comptable protège l’entreprise contre le redressement et les sanctions pénales.' },
    { id: 'du_b9', axis: 'creativite', axisLabel: 'Stratégie PME', difficulty: 2, prompt: 'Pourquoi une entreprise de BTP exige-t-elle une avance de démarrage avant de lancer un chantier ?', options: ['Pour financer les matériaux et éviter la rupture de trésorerie', 'Pour payer des dividendes le premier jour', 'Parce que la comptabilité l’interdit sinon', 'Pour augmenter ses impôts'], correctIndex: 0, explanation: 'L’avance client réduit le besoin de financement initial.' },
    { id: 'du_b10', axis: 'communication', axisLabel: 'Négociation', difficulty: 2, prompt: 'Lors d’un audit ou entretien, quel argument convainc le mieux un jury ou recruteur ?', options: ['Un résultat quantifié, une preuve légale/normative et un plan d’action', 'Des promesses vagues sans chiffres', 'Critiquer ses anciens collègues', 'Lire une fiche sans la comprendre'], correctIndex: 0, explanation: 'Preuves chiffrées + rigueur + impact convainquent immédiatement.' },
    { id: 'du_b11', axis: 'memoire', axisLabel: 'Fiscalité IBP', difficulty: 3, prompt: 'En RDC, si 30 % du bénéfice fiscal est inférieur à 1 % du Chiffre d’Affaires, combien paie une société à la DGI ?', options: ['Le minimum forfaitaire de 1 % du CA', '0 CDF', '50 % du capital social', 'Uniquement les frais bancaires'], correctIndex: 0, explanation: 'L’impôt minimum est égal à 1 % du CA réalisé.' },
    { id: 'du_b12', axis: 'creativite', axisLabel: 'Amélioration Continue', difficulty: 3, prompt: 'Si vos ventes augmentent de 30 % mais votre Trésorerie baisse fortement, quelle est la cause la plus fréquente ?', options: ['Explosion du BFR (clients impayés ou stocks excessifs)', 'Trop d’argent en caisse', 'Baisse des impôts', 'Suppression des charges fixes'], correctIndex: 0, explanation: 'C’est le piège de la croissance mal financée (crise de BFR).' },
    { id: 'du_b13', axis: 'capaciteFinanciere', axisLabel: 'Comptabilité SYSCOHADA', difficulty: 3, prompt: 'Dans quelle classe du plan comptable OHADA enregistre-t-on les comptes de clients (411) et fournisseurs (401) ?', options: ['Classe 4 (Comptes de tiers)', 'Classe 1 (Ressources durables)', 'Classe 6 (Charges)', 'Classe 7 (Produits)'], correctIndex: 0, explanation: 'La Classe 4 regroupe les créances et dettes vis-à-vis des tiers.' },
    { id: 'du_b14', axis: 'leadership', axisLabel: 'Gouvernance OHADA', difficulty: 3, prompt: 'Quel principe interdit au gérant de payer ses dépenses familiales directement avec la caisse de la SARL ?', options: ['Séparation des patrimoines (interdiction de l’abus de biens sociaux)', 'Principe d’amortissement linéaire', 'Règle des intérêts composés', 'Loi de l’offre et de la demande'], correctIndex: 0, explanation: 'Le patrimoine social est strictement distinct du patrimoine privé des dirigeants.' },
    { id: 'du_b15', axis: 'creativite', axisLabel: 'Gestion des risques', difficulty: 2, prompt: 'Face à un client important qui paie systématiquement en retard, quelle mesure est la plus prudente ?', options: ['Instaurer des acomptes et un suivi de relance formel', 'Supprimer toute facturation', 'Augmenter gratuitement sa limite de crédit', 'Ignorer les échéances'], correctIndex: 0, explanation: 'Les acomptes et relances protègent la trésorerie sans casser la relation.' },
    { id: 'du_b16', axis: 'communication', axisLabel: 'Méthode AEHS', difficulty: 3, prompt: 'Quel signe prouve réellement qu’un apprenant maîtrise une méthode comptable ou financière ?', options: ['Savoir l’appliquer et la justifier sur un cas nouveau', 'Réciter mot pour mot un paragraphe sans comprendre', 'Cliquer vite sur les QCM', 'Avoir seulement lu un résumé'], correctIndex: 0, explanation: 'Le transfert sur un cas inédit prouve une maîtrise durable.' },
  ];
}

function buildStageSpecificCourseQuestions(
  stage: DiagnosticBuildContext['stage'],
  seedStr: string
): DiagnosticQuestion[] {
  const axes: Array<{ axis: CognitiveAxisKey; label: string }> = [
    { axis: 'logique', label: 'Logique du niveau' },
    { axis: 'capaciteFinanciere', label: 'Maîtrise appliquée' },
    { axis: 'communication', label: 'Expression & méthode' },
    { axis: 'capaciteEntrepreneuriale', label: 'Initiative & décision' },
    { axis: 'creativite', label: 'Analyse des notions' },
    { axis: 'memoire', label: 'Rappel des notions' },
    { axis: 'leadership', label: 'Jugement & posture' },
  ];
  const collected: DiagnosticQuestion[] = [];
  const usedPrompts = new Set<string>();
  const shuffledCourses = seededShuffle(stage.courses || [], hashSeed(`courses::${seedStr}`));

  for (const course of shuffledCourses) {
    if (collected.length >= 6) break;
    const candidates = (course.quizQuestions || []).filter(
      (q) =>
        q.options &&
        q.options.length >= 4 &&
        !usedPrompts.has(q.question.trim().toLowerCase())
    );
    if (candidates.length === 0) continue;
    const pickIdx = hashSeed(`${seedStr}::${course.id}`) % candidates.length;
    const candidateQ = candidates[pickIdx];
    usedPrompts.add(candidateQ.question.trim().toLowerCase());
    const ax = axes[collected.length % axes.length];
    const opts = candidateQ.options.slice(0, 4);
    collected.push({
      id: `stageq_${stage.id}_${course.id}_${pickIdx}`,
      axis: ax.axis,
      axisLabel: `${ax.label} · ${course.name.slice(0, 24)}`,
      difficulty: 2,
      prompt: candidateQ.question,
      options: opts,
      correctIndex: Math.min(Math.max(0, candidateQ.correctIndex), opts.length - 1),
      explanation: candidateQ.explanation || `Notion clé de ${course.name} (${stage.title}).`,
      source: 'course',
    });
  }
  return collected;
}

/**
 * Places MCQ options using a balanced PositionBag seeded uniquely per user, stage, attempt and question.
 */
export function shuffleDiagnosticQuestionOptions(
  question: DiagnosticQuestion,
  bag: PositionBag,
  seedStr: string,
  slotIndex: number
): DiagnosticQuestion {
  const safeIdx = Math.max(0, Math.min(question.correctIndex, question.options.length - 1));
  const correct = question.options[safeIdx];
  const distractors = question.options.filter((_, idx) => idx !== safeIdx);
  const seed = hashSeed(`${seedStr}::${question.id}::${slotIndex}`);
  const pos = bag.next(question.options.length, seed);
  const placed = placeCorrect(correct, distractors, pos, seed + 19);
  return {
    ...question,
    options: placed.options,
    correctIndex: placed.correctIndex,
  };
}

/**
 * Builds the full level-specific, user-seeded candidate pool (parametric + stage course questions + bank).
 */
export function buildDiagnosticPool(ctx: DiagnosticBuildContext): DiagnosticQuestion[] {
  const seedStr = buildDiagnosticSessionSeed(ctx);
  const mode = ctx.mode || 'initial';

  const parametric =
    ctx.stage.category === 'maternelle'
      ? buildMaternelleParametricQuestions(seedStr, ctx.stage.id)
      : ctx.stage.category === 'primaire'
      ? buildPrimaireParametricQuestions(seedStr)
      : buildAdvancedParametricQuestions(seedStr);

  const courseQuestions = buildStageSpecificCourseQuestions(ctx.stage, seedStr);
  const bankQuestions = buildStaticBankForCategory(ctx.stage.category);

  const seenPrompts = new Set<string>();
  const deduped: DiagnosticQuestion[] = [];
  const pushUnique = (list: DiagnosticQuestion[]) => {
    for (const q of list) {
      const key = q.prompt.trim().toLowerCase();
      if (!seenPrompts.has(key)) {
        seenPrompts.add(key);
        deduped.push(q);
      }
    }
  };

  if (mode === 'entry_promotion') {
    pushUnique(courseQuestions);
    pushUnique(parametric);
    pushUnique(bankQuestions);
  } else {
    pushUnique(parametric);
    // Mix up to 3 real course questions from the learner's active stage
    pushUnique(courseQuestions.slice(0, 3));
    pushUnique(bankQuestions);
  }

  return seededShuffle(deduped, hashSeed(`pool::${seedStr}`));
}

/**
 * Picks the next best unseen question adapting both difficulty and under-tested cognitive axis.
 */
export function pickNextAdaptiveQuestion(
  pool: readonly DiagnosticQuestion[],
  usedIds: ReadonlySet<string>,
  targetDifficulty: DiagnosticDifficulty,
  axisCounts: Partial<Record<CognitiveAxisKey, number>>,
  seedStr: string,
  slotIndex: number,
  bag: PositionBag
): DiagnosticQuestion | null {
  const remaining = pool.filter((q) => !usedIds.has(q.id));
  if (remaining.length === 0) return null;

  const rnd = mulberry32(hashSeed(`pick::${seedStr}::${slotIndex}::${targetDifficulty}`));

  let best: DiagnosticQuestion = remaining[0];
  let bestScore = -Infinity;

  for (const q of remaining) {
    const diffGap = Math.abs(q.difficulty - targetDifficulty);
    const axisCount = axisCounts[q.axis] ?? 0;
    // Prefer exact target difficulty, under-tested axis, parametric variety, plus seeded tie-breaker
    const sourceBonus = q.source === 'parametric' ? 1.4 : q.source === 'course' ? 1.1 : 0;
    const score =
      (3 - diffGap) * 4 +
      Math.max(0, 3 - axisCount) * 2.5 +
      sourceBonus +
      rnd() * 1.5;

    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }

  return shuffleDiagnosticQuestionOptions(best, bag, seedStr, slotIndex);
}

/**
 * Adjusts target difficulty based on the learner's answer and current streak.
 */
export function adaptDifficultyAfterAnswer(
  currentDifficulty: DiagnosticDifficulty,
  wasCorrect: boolean,
  consecutiveCorrect: number
): DiagnosticDifficulty {
  if (wasCorrect) {
    if (consecutiveCorrect >= 2 || currentDifficulty === 1) {
      return Math.min(3, currentDifficulty + 1) as DiagnosticDifficulty;
    }
    return currentDifficulty;
  }
  return Math.max(1, currentDifficulty - 1) as DiagnosticDifficulty;
}

/**
 * Convenience deterministic generator returning a full balanced diagnostic sequence (for tests/previews).
 */
export function buildDeterministicDiagnosticSequence(ctx: DiagnosticBuildContext): DiagnosticQuestion[] {
  const seedStr = buildDiagnosticSessionSeed(ctx);
  const pool = buildDiagnosticPool(ctx);
  const total = Math.min(getDiagnosticTargetCount(ctx.mode), pool.length);
  const bag = new PositionBag();
  const usedIds = new Set<string>();
  const axisCounts: Partial<Record<CognitiveAxisKey, number>> = {};
  const targetDiff = computeInitialTargetDifficulty(ctx);
  const seq: DiagnosticQuestion[] = [];

  for (let i = 0; i < total; i++) {
    const picked = pickNextAdaptiveQuestion(pool, usedIds, targetDiff, axisCounts, seedStr, i, bag);
    if (!picked) break;
    usedIds.add(picked.id);
    axisCounts[picked.axis] = (axisCounts[picked.axis] ?? 0) + 1;
    seq.push(picked);
  }
  return seq;
}

export function computeDiagnosticSummary(
  questions: readonly DiagnosticQuestion[],
  answers: Readonly<Record<number, number>>
): {
  scorePct: number;
  correctCount: number;
  totalCount: number;
  recommendedTrack: LearningTrack;
  cognitiveProfile: CognitiveProfile;
} {
  let correctCount = 0;
  const axisTotals: Record<CognitiveAxisKey, { ok: number; total: number }> = {
    memoire: { ok: 0, total: 0 },
    logique: { ok: 0, total: 0 },
    communication: { ok: 0, total: 0 },
    leadership: { ok: 0, total: 0 },
    creativite: { ok: 0, total: 0 },
    capaciteFinanciere: { ok: 0, total: 0 },
    capaciteEntrepreneuriale: { ok: 0, total: 0 },
  };

  questions.forEach((item, i) => {
    axisTotals[item.axis].total += 1;
    if (answers[i] === item.correctIndex) {
      correctCount += 1;
      axisTotals[item.axis].ok += 1;
    }
  });

  const totalCount = Math.max(1, questions.length);
  const scorePct = Math.round((correctCount / totalCount) * 100);
  const recommendedTrack: LearningTrack =
    scorePct >= 80 ? 'accelere' : scorePct < 50 ? 'renforce' : 'standard';

  const toScore = (a: { ok: number; total: number }) =>
    a.total === 0 ? 55 : Math.min(98, Math.max(30, Math.round(35 + (a.ok / a.total) * 60)));

  const cognitiveProfile: CognitiveProfile = {
    memoire: toScore(axisTotals.memoire),
    logique: toScore(axisTotals.logique),
    communication: toScore(axisTotals.communication),
    leadership: toScore(axisTotals.leadership),
    creativite: toScore(axisTotals.creativite),
    capaciteFinanciere: toScore(axisTotals.capaciteFinanciere),
    capaciteEntrepreneuriale: toScore(axisTotals.capaciteEntrepreneuriale),
    lastSummary: `Diagnostic adaptatif validé (${correctCount}/${questions.length} · ${scorePct}%) — Parcours recommandé : ${
      recommendedTrack === 'accelere'
        ? 'Accéléré & Excellence'
        : recommendedTrack === 'renforce'
        ? 'Renforcé & Guidé'
        : 'Standard Équilibré'
    }.`,
  };

  return { scorePct, correctCount, totalCount: questions.length, recommendedTrack, cognitiveProfile };
}
