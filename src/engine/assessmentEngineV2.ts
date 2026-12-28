import { z } from 'zod';
import type {
  AcademicStage,
  Course,
  LessonExercise,
  LessonSession,
  QuizQuestion,
} from '../data/curriculumTypes.ts';
import { hashSeed, placeCorrect, PositionBag, seededShuffle } from './seededRandom.ts';
import { inferMisconceptionId } from './errorTaxonomy.ts';

export const ITEM_TYPES_V2 = [
  'single',
  'multi',
  'tf_just',
  'order',
  'match',
  'cloze',
  'numeric',
  'find_error',
  'case',
  'decision',
  'short_open',
  'speed',
] as const;

export type ItemTypeV2 = (typeof ITEM_TYPES_V2)[number];

export type BloomLevel =
  | 'remember'
  | 'understand'
  | 'apply'
  | 'analyze'
  | 'evaluate'
  | 'create';

export const OptionV2Schema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  correct: z.boolean(),
  misconceptionId: z.string().optional(),
  feedback: z.string().optional(),
});

export type OptionV2 = z.infer<typeof OptionV2Schema>;

export const NumericSpecSchema = z.object({
  answer: z.number(),
  tolerance: z.number().nonnegative(),
  toleranceMode: z.enum(['relative', 'absolute']).optional(),
  unit: z.string().optional(),
});

export type NumericSpec = z.infer<typeof NumericSpecSchema>;

export const MatchPairSchema = z.object({
  id: z.string().min(1),
  left: z.string().min(1),
  right: z.string().min(1),
});

export const ClozeBlankSchema = z.object({
  id: z.string().min(1),
  correctWord: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2),
});

export const DecisionBranchSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  isOptimal: z.boolean(),
  cashDelta: z.number(),
  reputationDelta: z.number(),
  complianceDelta: z.number(),
  feedback: z.string().min(1),
  misconceptionId: z.string().optional(),
});

export const ItemV2Schema = z.object({
  id: z.string().min(1),
  levelId: z.string().min(1),
  subjectId: z.string().min(1),
  skillId: z.string().min(1),
  type: z.enum(ITEM_TYPES_V2),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  bloom: z.enum(['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create']),
  stem: z.string().min(3),
  media: z
    .object({
      image: z.string().optional(),
      audio: z.string().optional(),
    })
    .optional(),
  options: z.array(OptionV2Schema).optional(),
  hideCorrectCountHint: z.boolean().optional(),
  tfJust: z
    .object({
      statementIsTrue: z.boolean(),
      justifications: z.array(OptionV2Schema).min(2),
    })
    .optional(),
  orderItems: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        correctPosition: z.number().int().nonnegative(),
      })
    )
    .optional(),
  matchPairs: z.array(MatchPairSchema).optional(),
  cloze: z
    .object({
      textWithPlaceholders: z.string().min(3),
      blanks: z.array(ClozeBlankSchema).min(1),
    })
    .optional(),
  numeric: NumericSpecSchema.optional(),
  findError: z
    .object({
      segments: z.array(
        z.object({
          id: z.string().min(1),
          text: z.string().min(1),
          isError: z.boolean(),
          misconceptionId: z.string().optional(),
        })
      ),
      correctionNote: z.string().min(5),
    })
    .optional(),
  decisionBranches: z.array(DecisionBranchSchema).optional(),
  shortOpenRubric: z
    .object({
      requiredKeywords: z.array(z.string()).min(1),
      minWords: z.number().int().positive(),
      modelAnswer: z.string().min(10),
    })
    .optional(),
  template: z
    .object({
      vars: z.record(z.string(), z.array(z.number())),
      compute: z.string(),
    })
    .optional(),
  explanation: z.string().min(10),
  source: z.string().optional(),
  status: z.enum(['draft', 'review', 'published']),
  needsReview: z.boolean().optional(),
  tags: z.array(z.string()),
  version: z.number().int().positive(),
});

export type ItemV2 = z.infer<typeof ItemV2Schema>;

export interface ScoreResponseV2 {
  selectedOptionId?: string;
  selectedOptionIds?: string[];
  tfAnswer?: boolean;
  tfJustificationId?: string;
  orderedIds?: string[];
  matchedPairs?: Record<string, string>; // leftId -> rightText
  clozeAnswers?: Record<string, string>; // blankId -> word
  numericRawInput?: string;
  selectedSegmentId?: string;
  selectedBranchId?: string;
  shortText?: string;
}

export interface ScoringResultV2 {
  score: number; // 0..1
  isCorrect: boolean;
  detectedMisconceptionIds: string[];
  feedback: string;
}

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

/**
 * Parses numeric input supporting French & international formatting:
 * thin/narrow NBSP (\u202f), NBSP (\u00a0), space thousands separators,
 * decimal comma (12,5), and ambiguous comma separators (1,234 -> [1.234, 1234]).
 */
export function parseNumericCandidates(raw: string): { candidates: number[]; unit: string } {
  const base = raw
    .trim()
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/(\d)\s+(?=\d)/g, '$1');

  const unitMatch = base.match(/^(-?[\d.,]+)\s*(.*)$/);
  if (!unitMatch) {
    return { candidates: [], unit: '' };
  }

  const numToken = unitMatch[1];
  const unit = (unitMatch[2] || '').trim().toLowerCase();
  const candidates: number[] = [];

  const pushFinite = (s: string) => {
    const n = Number(s);
    if (Number.isFinite(n) && !candidates.includes(n)) {
      candidates.push(n);
    }
  };

  if (numToken.includes(',') && numToken.includes('.')) {
    // Whichever appears last is the decimal separator (e.g. 1.234,56 vs 1,234.56)
    if (numToken.lastIndexOf(',') > numToken.lastIndexOf('.')) {
      pushFinite(numToken.replace(/\./g, '').replace(',', '.'));
    } else {
      pushFinite(numToken.replace(/,/g, ''));
    }
  } else if (numToken.includes(',')) {
    const parts = numToken.split(',');
    if (parts.length === 2 && parts[1].length === 3 && /^-?\d{1,3}$/.test(parts[0])) {
      // Ambiguous: "1,234" could mean decimal 1.234 (FR) OR thousands 1234 (EN)
      pushFinite(`${parts[0]}.${parts[1]}`);
      pushFinite(`${parts[0]}${parts[1]}`);
    } else if (parts.length > 2 && parts.slice(1).every((p) => p.length === 3)) {
      // Multiple commas like "1,234,567" -> thousands separators
      pushFinite(parts.join(''));
    } else {
      // Standard French decimal comma: "12,5" or "12,50"
      pushFinite(numToken.replace(/,/g, '.'));
    }
  } else {
    pushFinite(numToken);
  }

  return { candidates, unit };
}

export function normalizeNumericInput(raw: string): { value: number | null; unit: string } {
  const { candidates, unit } = parseNumericCandidates(raw);
  return {
    value: candidates.length > 0 ? candidates[0] : null,
    unit,
  };
}

function normalizeUnit(u?: string): string {
  const lower = (u || '').trim().toLowerCase();
  if (lower === 'fc' || lower === 'cdf' || lower === 'francs' || lower === 'franc congolais') {
    return 'cdf';
  }
  if (lower === '$' || lower === 'usd' || lower === 'dollars') {
    return 'usd';
  }
  if (lower === '%' || lower === 'pourcent' || lower === 'pct') {
    return '%';
  }
  return lower;
}

export function scoreItemV2(item: ItemV2, response: ScoreResponseV2): ScoringResultV2 {
  if (item.type === 'single' || item.type === 'speed' || item.type === 'case') {
    const opts = item.options || [];
    const chosen = opts.find((o) => o.id === response.selectedOptionId);
    if (!chosen) {
      return {
        score: 0,
        isCorrect: false,
        detectedMisconceptionIds: [],
        feedback: 'Aucune option sélectionnée.',
      };
    }
    if (chosen.correct) {
      return {
        score: 1,
        isCorrect: true,
        detectedMisconceptionIds: [],
        feedback: chosen.feedback || item.explanation,
      };
    }
    const misc = chosen.misconceptionId ? [chosen.misconceptionId] : [];
    return {
      score: 0,
      isCorrect: false,
      detectedMisconceptionIds: misc,
      feedback: chosen.feedback || item.explanation,
    };
  }

  if (item.type === 'multi') {
    const opts = item.options || [];
    const selectedSet = new Set(response.selectedOptionIds || []);
    const correctIds = new Set(opts.filter((o) => o.correct).map((o) => o.id));
    const numCorrect = Math.max(1, correctIds.size);

    let hits = 0;
    let falsePositives = 0;
    const miscs: string[] = [];

    for (const o of opts) {
      const picked = selectedSet.has(o.id);
      if (picked && o.correct) {
        hits++;
      } else if (picked && !o.correct) {
        falsePositives++;
        if (o.misconceptionId) miscs.push(o.misconceptionId);
      }
    }

    const score = clamp01((hits - falsePositives) / numCorrect);
    const isCorrect = hits === correctIds.size && falsePositives === 0;
    return {
      score: Math.round(score * 100) / 100,
      isCorrect,
      detectedMisconceptionIds: Array.from(new Set(miscs)),
      feedback: item.explanation,
    };
  }

  if (item.type === 'tf_just' && item.tfJust) {
    const truthCorrect = response.tfAnswer === item.tfJust.statementIsTrue;
    const chosenJust = item.tfJust.justifications.find(
      (j) => j.id === response.tfJustificationId
    );
    const justCorrect = Boolean(chosenJust?.correct);
    const score = truthCorrect && justCorrect ? 1 : truthCorrect ? 0.5 : 0;
    const miscs =
      !justCorrect && chosenJust?.misconceptionId ? [chosenJust.misconceptionId] : [];
    return {
      score,
      isCorrect: score === 1,
      detectedMisconceptionIds: miscs,
      feedback: chosenJust?.feedback || item.explanation,
    };
  }

  if (item.type === 'order' && item.orderItems) {
    const expected = [...item.orderItems]
      .sort((a, b) => a.correctPosition - b.correctPosition)
      .map((x) => x.id);
    const submitted = response.orderedIds || [];
    let matches = 0;
    for (let i = 0; i < expected.length; i++) {
      if (submitted[i] === expected[i]) matches++;
    }
    const score = expected.length > 0 ? Math.round((matches / expected.length) * 100) / 100 : 0;
    return {
      score,
      isCorrect: matches === expected.length,
      detectedMisconceptionIds: matches === expected.length ? [] : ['CONCEPT_CONFUSION_VOISINE'],
      feedback: item.explanation,
    };
  }

  if (item.type === 'match' && item.matchPairs) {
    const submitted = response.matchedPairs || {};
    let hits = 0;
    for (const pair of item.matchPairs) {
      if (submitted[pair.id] === pair.right) hits++;
    }
    const score =
      item.matchPairs.length > 0
        ? Math.round((hits / item.matchPairs.length) * 100) / 100
        : 0;
    return {
      score,
      isCorrect: hits === item.matchPairs.length,
      detectedMisconceptionIds:
        hits === item.matchPairs.length ? [] : ['CONCEPT_CONFUSION_VOISINE'],
      feedback: item.explanation,
    };
  }

  if (item.type === 'cloze' && item.cloze) {
    const submitted = response.clozeAnswers || {};
    let hits = 0;
    for (const blank of item.cloze.blanks) {
      if (
        (submitted[blank.id] || '').trim().toLowerCase() ===
        blank.correctWord.trim().toLowerCase()
      ) {
        hits++;
      }
    }
    const score =
      item.cloze.blanks.length > 0
        ? Math.round((hits / item.cloze.blanks.length) * 100) / 100
        : 0;
    return {
      score,
      isCorrect: hits === item.cloze.blanks.length,
      detectedMisconceptionIds:
        hits === item.cloze.blanks.length ? [] : ['CONCEPT_CONFUSION_VOISINE'],
      feedback: item.explanation,
    };
  }

  if (item.type === 'numeric' && item.numeric) {
    const parsed = parseNumericCandidates(response.numericRawInput || '');
    if (parsed.candidates.length === 0) {
      return {
        score: 0,
        isCorrect: false,
        detectedMisconceptionIds: ['CONCEPT_CONFUSION_VOISINE'],
        feedback: 'Saisie numérique non reconnue. Entre un nombre valide.',
      };
    }

    const expectedUnit = normalizeUnit(item.numeric.unit);
    const givenUnit = normalizeUnit(parsed.unit);
    if (expectedUnit && givenUnit && expectedUnit !== givenUnit) {
      return {
        score: 0,
        isCorrect: false,
        detectedMisconceptionIds: ['ANA_UNITE_OUBLIEE'],
        feedback: `Unité incohérente (${parsed.unit}). Unité attendue : ${item.numeric.unit}.`,
      };
    }

    const mode = item.numeric.toleranceMode || 'relative';
    const maxAllowed =
      mode === 'absolute'
        ? item.numeric.tolerance
        : Math.max(Math.abs(item.numeric.answer) * item.numeric.tolerance, 1e-6);

    const ok = parsed.candidates.some(
      (candidate) => Math.abs(candidate - item.numeric!.answer) <= maxAllowed
    );
    return {
      score: ok ? 1 : 0,
      isCorrect: ok,
      detectedMisconceptionIds: ok ? [] : ['CONCEPT_CONFUSION_VOISINE'],
      feedback: item.explanation,
    };
  }

  if (item.type === 'find_error' && item.findError) {
    const seg = item.findError.segments.find((s) => s.id === response.selectedSegmentId);
    const ok = Boolean(seg?.isError);
    return {
      score: ok ? 1 : 0,
      isCorrect: ok,
      detectedMisconceptionIds: ok
        ? []
        : [seg?.misconceptionId || 'CONCEPT_CONFUSION_VOISINE'],
      feedback: `${item.findError.correctionNote} ${item.explanation}`,
    };
  }

  if (item.type === 'decision' && item.decisionBranches) {
    const chosen = item.decisionBranches.find((b) => b.id === response.selectedBranchId);
    if (!chosen) {
      return {
        score: 0,
        isCorrect: false,
        detectedMisconceptionIds: [],
        feedback: item.explanation,
      };
    }
    return {
      score: chosen.isOptimal ? 1 : 0.4,
      isCorrect: chosen.isOptimal,
      detectedMisconceptionIds: chosen.misconceptionId ? [chosen.misconceptionId] : [],
      feedback: chosen.feedback,
    };
  }

  if (item.type === 'short_open' && item.shortOpenRubric) {
    const text = (response.shortText || '').trim();
    const words = text.split(/\s+/).filter(Boolean);
    const lower = text.toLowerCase();
    const hits = item.shortOpenRubric.requiredKeywords.filter((kw) =>
      lower.includes(kw.toLowerCase())
    ).length;
    const kwRatio = hits / Math.max(1, item.shortOpenRubric.requiredKeywords.length);
    const lenOk = words.length >= item.shortOpenRubric.minWords;
    const score = Math.round((lenOk ? kwRatio : kwRatio * 0.6) * 100) / 100;
    return {
      score,
      isCorrect: score >= 0.7,
      detectedMisconceptionIds: score >= 0.7 ? [] : ['CONCEPT_CONFUSION_VOISINE'],
      feedback: `${item.shortOpenRubric.modelAnswer} (${item.explanation})`,
    };
  }

  return {
    score: 0,
    isCorrect: false,
    detectedMisconceptionIds: [],
    feedback: item.explanation,
  };
}

export interface RenderedMcqOptions {
  options: OptionV2[];
  correctIndices: number[];
  shownOptionIds: string[];
}

/**
 * Renders options for `single`/`multi`/`speed`/`case` items with deterministic
 * per-attempt seeding and balanced `PositionBag` placement for single-choice.
 * If `frozenOptionIds` is supplied and matches the item's option IDs, preserves
 * that exact order without re-shuffling or mutating the bag.
 */
export function renderItemOptions(
  item: Pick<ItemV2, 'id' | 'type' | 'options'>,
  learnerId: string,
  attemptSeed: string | number,
  bag: PositionBag,
  frozenOptionIds?: string[]
): RenderedMcqOptions {
  const opts = item.options || [];

  if (frozenOptionIds && frozenOptionIds.length === opts.length) {
    const byId = new Map(opts.map((o) => [o.id, o]));
    const ordered = frozenOptionIds
      .map((id) => byId.get(id))
      .filter((o): o is OptionV2 => Boolean(o));
    if (ordered.length === opts.length) {
      const correctIndices: number[] = [];
      ordered.forEach((o, idx) => {
        if (o.correct) correctIndices.push(idx);
      });
      return {
        options: ordered,
        correctIndices,
        shownOptionIds: ordered.map((o) => o.id),
      };
    }
  }

  const seed = hashSeed(`${learnerId}::${item.id}::${attemptSeed}`);
  const correctOpts = opts.filter((o) => o.correct);

  if (item.type !== 'multi' && correctOpts.length === 1) {
    const correct = correctOpts[0];
    const distractors = opts.filter((o) => o.id !== correct.id);
    const targetPos = bag.next(opts.length, seed);
    const placed = placeCorrect(correct, distractors, targetPos, seed, (o) => o.text);
    return {
      options: placed.options,
      correctIndices: [placed.correctIndex],
      shownOptionIds: placed.options.map((o) => o.id),
    };
  }

  const shuffled = seededShuffle(opts, seed);
  const correctIndices: number[] = [];
  shuffled.forEach((o, idx) => {
    if (o.correct) correctIndices.push(idx);
  });
  return {
    options: shuffled,
    correctIndices,
    shownOptionIds: shuffled.map((o) => o.id),
  };
}

export function mapStageCategoryToBloom(category: AcademicStage['category']): BloomLevel {
  if (category === 'maternelle') return 'remember';
  if (category === 'primaire') return 'apply';
  if (category === 'secondaire') return 'analyze';
  if (category === 'universite') return 'evaluate';
  return 'create';
}

export function lessonExerciseToItemV2(
  ex: LessonExercise,
  stage: AcademicStage,
  course: Course,
  session: LessonSession,
  learnerId: string,
  attemptSeed: string | number,
  bag: PositionBag
): { item: ItemV2; rendered: RenderedMcqOptions } {
  const optionsV2: OptionV2[] = ex.options.map((text, idx) => {
    const isCorrect = idx === ex.correctIndex;
    return {
      id: `${ex.id}_opt_${idx}`,
      text,
      correct: isCorrect,
      misconceptionId: isCorrect ? undefined : inferMisconceptionId(course.simType, text),
      feedback: isCorrect ? ex.explanation : ex.trapBreakdown || ex.explanation,
    };
  });

  const item: ItemV2 = {
    id: ex.id,
    levelId: stage.id,
    subjectId: course.id,
    skillId: `${course.id}_${session.id}`,
    type: 'single',
    difficulty:
      ex.difficulty === 'Excellence & Blocus'
        ? 4
        : ex.difficulty === 'Approfondi'
        ? 3
        : 2,
    bloom: mapStageCategoryToBloom(stage.category),
    stem: ex.question,
    options: optionsV2,
    explanation: ex.explanation || session.checkExplanation,
    status: 'published',
    tags: [course.simType, ex.type],
    version: 1,
  };

  const rendered = renderItemOptions(item, learnerId, attemptSeed, bag);
  return { item, rendered };
}

export function shuffleQuizQuestionWithBag(
  q: QuizQuestion,
  questionId: string,
  learnerId: string,
  attemptSeed: string | number,
  bag: PositionBag
): QuizQuestion {
  if (!Array.isArray(q.options) || q.options.length < 2) {
    throw new Error(`[shuffleQuizQuestionWithBag] Question "${questionId}" has fewer than 2 options.`);
  }
  if (
    !Number.isInteger(q.correctIndex) ||
    q.correctIndex < 0 ||
    q.correctIndex >= q.options.length
  ) {
    throw new Error(
      `[shuffleQuizQuestionWithBag] Invalid correctIndex=${q.correctIndex} for question "${questionId}" (${q.options.length} options).`
    );
  }
  const opts = q.options.map((text, idx) => ({
    id: `${questionId}_o${idx}`,
    text,
    correct: idx === q.correctIndex,
  }));
  const seed = hashSeed(`${learnerId}::${questionId}::${attemptSeed}`);
  const correct = opts[q.correctIndex];
  const distractors = opts.filter((o) => o.id !== correct.id);
  const pos = bag.next(opts.length, seed);
  const placed = placeCorrect(correct, distractors, pos, seed, (o) => o.text);
  return {
    ...q,
    options: placed.options.map((o) => o.text),
    correctIndex: placed.correctIndex,
  };
}

export function shuffleLessonExerciseWithBag(
  ex: LessonExercise,
  learnerId: string,
  attemptSeed: string | number,
  bag: PositionBag
): LessonExercise {
  if (!Array.isArray(ex.options) || ex.options.length < 2) {
    throw new Error(`[shuffleLessonExerciseWithBag] Exercise "${ex.id}" has fewer than 2 options.`);
  }
  if (
    !Number.isInteger(ex.correctIndex) ||
    ex.correctIndex < 0 ||
    ex.correctIndex >= ex.options.length
  ) {
    throw new Error(
      `[shuffleLessonExerciseWithBag] Invalid correctIndex=${ex.correctIndex} for exercise "${ex.id}" (${ex.options.length} options).`
    );
  }
  const opts = ex.options.map((text, idx) => ({
    id: `${ex.id}_o${idx}`,
    text,
    correct: idx === ex.correctIndex,
  }));
  const seed = hashSeed(`${learnerId}::${ex.id}::${attemptSeed}`);
  const correct = opts[ex.correctIndex];
  const distractors = opts.filter((o) => o.id !== correct.id);
  const pos = bag.next(opts.length, seed);
  const placed = placeCorrect(correct, distractors, pos, seed, (o) => o.text);
  return {
    ...ex,
    options: placed.options.map((o) => o.text),
    correctIndex: placed.correctIndex,
  };
}

