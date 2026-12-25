import type { ItemV2, OptionV2 } from './assessmentEngineV2.ts';
import { hashSeed, mulberry32 } from './seededRandom.ts';

export interface VarRangeSpec {
  min: number;
  max: number;
  step?: number;
}

export interface ParametricTemplate<TVars extends Record<string, number>, TRes> {
  id: string;
  levelId: string;
  subjectId: string;
  skillId: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  bloom: ItemV2['bloom'];
  preferredType: 'single' | 'numeric';
  vars: Record<keyof TVars, VarRangeSpec>;
  compute: (v: TVars) => TRes;
  accept: (v: TVars, r: TRes) => boolean;
  buildItem: (v: TVars, r: TRes, variantKey: string) => ItemV2;
}

function drawVars<TVars extends Record<string, number>>(
  specs: Record<keyof TVars, VarRangeSpec>,
  rnd: () => number
): TVars {
  const out: Record<string, number> = {};
  for (const [k, spec] of Object.entries(specs)) {
    const step = spec.step && spec.step > 0 ? spec.step : 1;
    const stepsCount = Math.max(1, Math.floor((spec.max - spec.min) / step) + 1);
    const chosenStep = Math.floor(rnd() * stepsCount);
    out[k] = spec.min + chosenStep * step;
  }
  return out as TVars;
}

export function instantiateParametricTemplate<TVars extends Record<string, number>, TRes>(
  tpl: ParametricTemplate<TVars, TRes>,
  seedInput: string
): ItemV2 {
  const baseSeed = hashSeed(`${tpl.id}::${seedInput}`);
  for (let attempt = 0; attempt < 40; attempt++) {
    const rnd = mulberry32(baseSeed ^ (attempt * 7919));
    const vars = drawVars(tpl.vars, rnd);
    const res = tpl.compute(vars);
    if (tpl.accept(vars, res)) {
      return tpl.buildItem(vars, res, `${baseSeed}_${attempt}`);
    }
  }
  // Fallback deterministic draw with min values
  const fallbackVars: Record<string, number> = {};
  for (const [k, spec] of Object.entries(tpl.vars)) {
    fallbackVars[k] = spec.min;
  }
  const typedVars = fallbackVars as TVars;
  return tpl.buildItem(typedVars, tpl.compute(typedVars), `${baseSeed}_fallback`);
}

// 1. Maternelle 3 : addition/soustraction concrète d'objets (sans lecture complexe)
export const TPL_MAT3_FRUITS: ParametricTemplate<
  { total: number; retires: number },
  { reste: number }
> = {
  id: 'tpl_mat3_fruits',
  levelId: 'stage_m3',
  subjectId: 'm3_counting',
  skillId: 'm3_sub_objets',
  difficulty: 2,
  bloom: 'apply',
  preferredType: 'single',
  vars: {
    total: { min: 4, max: 9, step: 1 },
    retires: { min: 1, max: 4, step: 1 },
  },
  compute: ({ total, retires }) => ({ reste: total - retires }),
  accept: ({ total, retires }, { reste }) =>
    total > retires &&
    reste >= 1 &&
    reste <= 8 &&
    new Set([reste, total + retires, reste + 1, retires]).size === 4,
  buildItem: ({ total, retires }, { reste }, vk) => {
    const opts: OptionV2[] = [
      { id: `${vk}_c`, text: `${reste} jetons`, correct: true },
      {
        id: `${vk}_d1`,
        text: `${total + retires} jetons`,
        correct: false,
        misconceptionId: 'MAT_QUANTITE_VS_TAILLE',
        feedback: 'Attention : on a retiré des jetons, on n’en a pas ajouté.',
      },
      {
        id: `${vk}_d2`,
        text: `${reste + 1} jetons`,
        correct: false,
        misconceptionId: 'MAT_QUANTITE_VS_TAILLE',
        feedback: 'Recompte lentement chaque jeton restant un par un.',
      },
      {
        id: `${vk}_d3`,
        text: `${retires} jetons`,
        correct: false,
        misconceptionId: 'MAT_INTRUS_TRI',
        feedback: `${retires} est le nombre de jetons retirés, pas ce qu’il reste.`,
      },
    ];
    return {
      id: `${tplPrefix('mat3')}_${vk}`,
      levelId: 'stage_m3',
      subjectId: 'm3_counting',
      skillId: 'm3_sub_objets',
      type: 'single',
      difficulty: 2,
      bloom: 'apply',
      stem: `Tu poses ${total} jetons sur la table. Tu en enlèves ${retires}. Combien reste-t-il ?`,
      options: opts,
      numeric: { answer: reste, tolerance: 0, toleranceMode: 'absolute', unit: 'jetons' },
      explanation: `En partant de ${total} jetons et en retirant ${retires}, il reste ${reste} jetons (${total} − ${retires} = ${reste}).`,
      status: 'published',
      tags: ['maternelle', 'calcul_concret', 'parametrique'],
      version: 1,
    };
  },
};

function tplPrefix(code: string) {
  return `param_${code}`;
}

// 2. Primaire 4-5 : Commerçant au marché (bénéfice sur sacs vendus vs stock restant)
export const TPL_PRIM_MARKET_PROFIT: ParametricTemplate<
  { boughtBags: number; buyPrice: number; soldBags: number; sellPrice: number },
  { profit: number; revenue: number; naiveAllStock: number }
> = {
  id: 'tpl_prim_market_profit',
  levelId: 'stage_p2',
  subjectId: 'p2_maths',
  skillId: 'p2_benefice_stock',
  difficulty: 3,
  bloom: 'analyze',
  preferredType: 'single',
  vars: {
    boughtBags: { min: 6, max: 10, step: 1 },
    buyPrice: { min: 10000, max: 15000, step: 1000 },
    soldBags: { min: 4, max: 7, step: 1 },
    sellPrice: { min: 13000, max: 20000, step: 1000 },
  },
  compute: ({ boughtBags, buyPrice, soldBags, sellPrice }) => {
    const revenue = soldBags * sellPrice;
    const costSold = soldBags * buyPrice;
    const profit = revenue - costSold;
    const naiveAllStock = revenue - boughtBags * buyPrice;
    return { profit, revenue, naiveAllStock };
  },
  accept: ({ boughtBags, buyPrice, soldBags, sellPrice }, { profit, revenue, naiveAllStock }) =>
    boughtBags > soldBags &&
    sellPrice > buyPrice &&
    profit > 0 &&
    Math.abs(naiveAllStock) > 0 &&
    new Set([profit, revenue, Math.max(1000, Math.abs(naiveAllStock)), profit + soldBags * 1000]).size === 4,
  buildItem: (
    { boughtBags, buyPrice, soldBags, sellPrice },
    { profit, revenue, naiveAllStock },
    vk
  ) => {
    const rest = boughtBags - soldBags;
    const fmt = (n: number) => `${n.toLocaleString('fr-FR')} CDF`;
    const opts: OptionV2[] = [
      { id: `${vk}_c`, text: fmt(profit), correct: true },
      {
        id: `${vk}_d1`,
        text: fmt(revenue),
        correct: false,
        misconceptionId: 'PRIM_RECETTE_VS_BENEFICE',
        feedback: `${fmt(revenue)} est la recette encaissée, sans déduire le prix d’achat des ${soldBags} sacs.`,
      },
      {
        id: `${vk}_d2`,
        text: fmt(Math.max(1000, Math.abs(naiveAllStock))),
        correct: false,
        misconceptionId: 'PRIM_STOCK_RESTANT_OUBLIE',
        feedback: `Tu as soustrait le coût de tous les ${boughtBags} sacs alors que ${rest} sacs restent encore en stock.`,
      },
      {
        id: `${vk}_d3`,
        text: fmt(profit + soldBags * 1000),
        correct: false,
        misconceptionId: 'PRIM_RECETTE_VS_BENEFICE',
        feedback: 'Vérifie la marge unitaire : (Prix vente − Prix achat) × sacs vendus.',
      },
    ];
    return {
      id: `${tplPrefix('prim_market')}_${vk}`,
      levelId: 'stage_p2',
      subjectId: 'p2_maths',
      skillId: 'p2_benefice_stock',
      type: 'single',
      difficulty: 3,
      bloom: 'analyze',
      stem: `Un commerçant achète ${boughtBags} sacs de maïs à ${fmt(buyPrice)} le sac, puis en revend ${soldBags} à ${fmt(sellPrice)} le sac. Quel est son bénéfice sur les ${soldBags} sacs vendus ?`,
      options: opts,
      numeric: { answer: profit, tolerance: 0.005, toleranceMode: 'relative', unit: 'CDF' },
      explanation: `Marge par sac = ${fmt(sellPrice)} − ${fmt(buyPrice)} = ${fmt(sellPrice - buyPrice)}. Sur ${soldBags} sacs vendus, le bénéfice est ${fmt(profit)} (${rest} sacs restent en stock).`,
      status: 'published',
      tags: ['primaire', 'rdc', 'marche', 'parametrique'],
      version: 1,
    };
  },
};

// 3. L1 S1 Analyse : Maximisation de profit P(q) = -a q^2 + b q - c
export const TPL_L1_PROFIT_MAX: ParametricTemplate<
  { a: number; b: number; c: number },
  { q: number; profit: number }
> = {
  id: 'tpl_l1_profit_max',
  levelId: 'stage_u1',
  subjectId: 'u1_math_analysis',
  skillId: 'u1_ana_extremums',
  difficulty: 4,
  bloom: 'analyze',
  preferredType: 'single',
  vars: {
    a: { min: 1, max: 4, step: 1 },
    b: { min: 12, max: 40, step: 2 },
    c: { min: 5, max: 30, step: 5 },
  },
  compute: ({ a, b, c }) => {
    const q = b / (2 * a);
    const profit = -a * q * q + b * q - c;
    return { q, profit };
  },
  accept: ({ a, b }, { q, profit }) =>
    Number.isInteger(q) && q >= 3 && q <= 15 && profit > 10 && b / a !== q,
  buildItem: ({ a, b, c }, { q, profit }, vk) => {
    const qForgot2 = Math.round(b / a);
    const profitForgot2 = -a * qForgot2 * qForgot2 + b * qForgot2 - c;
    const profitForgotC = profit + c;
    const qHalf = Math.max(1, Math.round(q / 2));
    const profitHalf = -a * qHalf * qHalf + b * qHalf - c;

    const opts: OptionV2[] = [
      { id: `${vk}_c`, text: `q = ${q}, P = ${profit}`, correct: true },
      {
        id: `${vk}_d1`,
        text: `q = ${qForgot2}, P = ${profitForgot2}`,
        correct: false,
        misconceptionId: 'ANA_FACTEUR_DERIVEE',
        feedback: `Tu as oublié le facteur 2 en dérivant -${a}q² (sa dérivée vaut -${2 * a}q, pas -${a}q).`,
      },
      {
        id: `${vk}_d2`,
        text: `q = ${q}, P = ${profitForgotC}`,
        correct: false,
        misconceptionId: 'ANA_EXTREMUM_VALEUR',
        feedback: `q* = ${q} est juste, mais tu as oublié de soustraire le coût fixe c = ${c} dans P(q).`,
      },
      {
        id: `${vk}_d3`,
        text: `q = ${qHalf}, P = ${profitHalf}`,
        correct: false,
        misconceptionId: 'ANA_SIGNE_INVERSE',
        feedback: `Vérifie la résolution de P'(q) = -${2 * a}q + ${b} = 0.`,
      },
    ];

    return {
      id: `${tplPrefix('l1_ana')}_${vk}`,
      levelId: 'stage_u1',
      subjectId: 'u1_math_analysis',
      skillId: 'u1_ana_extremums',
      type: 'single',
      difficulty: 4,
      bloom: 'analyze',
      stem: `Le profit d’une PME est modélisé par P(q) = -${a}q² + ${b}q - ${c} (en milliers CDF). Quelle quantité q* maximise le profit et quel est ce profit maximal ?`,
      options: opts,
      numeric: { answer: profit, tolerance: 0.005, toleranceMode: 'relative' },
      explanation: `P'(q) = -${2 * a}q + ${b} = 0 donne q* = ${b}/${2 * a} = ${q}. P''(q) = -${2 * a} < 0 confirme un maximum : P(${q}) = -${a}(${q})² + ${b}(${q}) - ${c} = ${profit}.`,
      status: 'published',
      tags: ['l1_s1', 'analyse', 'derivee', 'parametrique'],
      version: 1,
    };
  },
};

// 4. L1 S2 Maths Financières : Intérêts simples base 360 explicite
export const TPL_L1_SIMPLE_INTEREST_360: ParametricTemplate<
  { capitalM: number; ratePct: number; days: number },
  { interest: number; wrong365: number; wrongFullYear: number; wrongYearsDirect: number }
> = {
  id: 'tpl_l1_simple_interest_360',
  levelId: 'stage_u1',
  subjectId: 'u1_math_fin',
  skillId: 'u1_fin_interet_simple',
  difficulty: 4,
  bloom: 'apply',
  preferredType: 'single',
  vars: {
    capitalM: { min: 1, max: 6, step: 1 }, // en millions CDF
    ratePct: { min: 6, max: 18, step: 3 },
    days: { min: 30, max: 180, step: 30 },
  },
  compute: ({ capitalM, ratePct, days }) => {
    const C = capitalM * 1_000_000;
    const t = ratePct / 100;
    const interest = Math.round((C * t * days) / 360);
    const wrong365 = Math.round((C * t * days) / 365);
    const wrongFullYear = Math.round(C * t);
    const wrongYearsDirect = Math.round(C * t * Math.max(2, Math.round(days / 30)));
    return { interest, wrong365, wrongFullYear, wrongYearsDirect };
  },
  accept: ({ days }, { interest, wrong365, wrongFullYear }) =>
    interest > 0 && interest !== wrong365 && interest !== wrongFullYear && days < 360,
  buildItem: (
    { capitalM, ratePct, days },
    { interest, wrong365, wrongFullYear, wrongYearsDirect },
    vk
  ) => {
    const C = capitalM * 1_000_000;
    const fmt = (n: number) => `${n.toLocaleString('fr-FR')} CDF`;
    const opts: OptionV2[] = [
      { id: `${vk}_c`, text: fmt(interest), correct: true },
      {
        id: `${vk}_d1`,
        text: fmt(wrong365),
        correct: false,
        misconceptionId: 'FIN_BASE_360',
        feedback: 'Tu as divisé par 365 alors que l’énoncé précise la convention commerciale de 360 jours.',
      },
      {
        id: `${vk}_d2`,
        text: fmt(wrongFullYear),
        correct: false,
        misconceptionId: 'FIN_JOURS_ANNEES',
        feedback: `${fmt(wrongFullYear)} correspond à une année complète (360 jours), pas à ${days} jours.`,
      },
      {
        id: `${vk}_d3`,
        text: fmt(wrongYearsDirect),
        correct: false,
        misconceptionId: 'FIN_JOURS_ANNEES',
        feedback: 'Les jours doivent être rapportés à 360 (fraction d’année), pas comptés comme des années entières.',
      },
    ];
    return {
      id: `${tplPrefix('l1_fin')}_${vk}`,
      levelId: 'stage_u1',
      subjectId: 'u1_math_fin',
      skillId: 'u1_fin_interet_simple',
      type: 'single',
      difficulty: 4,
      bloom: 'apply',
      stem: `Un placement de ${fmt(C)} à ${ratePct} % l’an en intérêts simples dure ${days} jours (convention explicite : année commerciale de 360 jours). Quel est l’intérêt exact ?`,
      options: opts,
      numeric: { answer: interest, tolerance: 0.005, toleranceMode: 'relative', unit: 'CDF' },
      explanation: `En base 360 explicite : I = C × t × n / 360 = ${C.toLocaleString('fr-FR')} × ${ratePct / 100} × ${days} / 360 = ${fmt(interest)}.`,
      source: 'Formule conventionnelle d’intérêts simples (base 360 explicitement énoncée)',
      status: 'published',
      tags: ['l1_s2', 'maths_financieres', 'parametrique'],
      version: 1,
    };
  },
};

// 5. L1 S2 SYSCOHADA & Docom : TVA 16 % RDC sur facture HT -> TTC
export const TPL_L1_TVA_INVOICE: ParametricTemplate<
  { qty: number; unitPriceK: number },
  { ht: number; tva: number; ttc: number }
> = {
  id: 'tpl_l1_tva_invoice',
  levelId: 'stage_u1',
  subjectId: 'u1_syscohada',
  skillId: 'u1_sys_tva_facture',
  difficulty: 3,
  bloom: 'apply',
  preferredType: 'numeric',
  vars: {
    qty: { min: 10, max: 50, step: 5 },
    unitPriceK: { min: 20, max: 100, step: 10 },
  },
  compute: ({ qty, unitPriceK }) => {
    const ht = qty * unitPriceK * 1000;
    const tva = Math.round(ht * 0.16);
    const ttc = ht + tva;
    return { ht, tva, ttc };
  },
  accept: (_, { ht, tva }) => ht > 0 && Number.isInteger(tva),
  buildItem: ({ qty, unitPriceK }, { ht, tva, ttc }, vk) => {
    const unitPrice = unitPriceK * 1000;
    const fmt = (n: number) => `${n.toLocaleString('fr-FR')} CDF`;
    const opts: OptionV2[] = [
      { id: `${vk}_c`, text: fmt(ttc), correct: true },
      {
        id: `${vk}_d1`,
        text: fmt(ht),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_OUBLIEE',
        feedback: `${fmt(ht)} est le montant Hors Taxes (HT) : tu as oublié d’ajouter les 16 % de TVA.`,
      },
      {
        id: `${vk}_d2`,
        text: fmt(Math.round(ht * 1.1)),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_OUBLIEE',
        feedback: 'Le taux légal standard de TVA en RDC (Ord.-loi 10/001) est de 16 %, pas 10 %.',
      },
      {
        id: `${vk}_d3`,
        text: fmt(ttc + tva),
        correct: false,
        misconceptionId: 'SYSCOHADA_TVA_DOUBLE',
        feedback: 'La TVA a été additionnée deux fois.',
      },
    ];
    return {
      id: `${tplPrefix('l1_tva')}_${vk}`,
      levelId: 'stage_u1',
      subjectId: 'u1_syscohada',
      skillId: 'u1_sys_tva_facture',
      type: 'single',
      difficulty: 3,
      bloom: 'apply',
      stem: `Une quincaillerie à Kinshasa vend ${qty} articles à ${fmt(unitPrice)} HT l’unité (TVA RDC 16 %). Quel est le montant TTC dû par le client ?`,
      options: opts,
      numeric: { answer: ttc, tolerance: 0.005, toleranceMode: 'relative', unit: 'CDF' },
      explanation: `HT = ${qty} × ${fmt(unitPrice)} = ${fmt(ht)}. TVA (16 %) = ${fmt(tva)}. Net à payer TTC = ${fmt(ttc)}.`,
      source: 'RDC Ord.-loi 10/001 (TVA 16%) & SYSCOHADA révisé (à valider)',
      status: 'review',
      needsReview: true,
      tags: ['l1_s2', 'syscohada', 'tva', 'parametrique'],
      version: 1,
    };
  },
};

export const PARAMETRIC_TEMPLATES = [
  TPL_MAT3_FRUITS,
  TPL_PRIM_MARKET_PROFIT,
  TPL_L1_PROFIT_MAX,
  TPL_L1_SIMPLE_INTEREST_360,
  TPL_L1_TVA_INVOICE,
] as const;

export function generateParametricItemsForLevel(
  levelId: string,
  seedKey: string,
  count = 3
): ItemV2[] {
  const matched = PARAMETRIC_TEMPLATES.filter((t) => t.levelId === levelId);
  const pool = matched.length > 0 ? matched : [TPL_PRIM_MARKET_PROFIT];
  const items: ItemV2[] = [];
  for (let i = 0; i < count; i++) {
    const tpl = pool[i % pool.length] as ParametricTemplate<Record<string, number>, unknown>;
    items.push(instantiateParametricTemplate(tpl, `${seedKey}_${i}`));
  }
  return items;
}
