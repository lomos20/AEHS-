import test from 'node:test';
import assert from 'node:assert/strict';
import { ACADEMIC_STAGES } from '../src/data/curriculumData.ts';
import {
  deduplicateExercises,
  generateDetailedExerciseSuite,
  normalizeOptionText,
} from '../src/utils/exerciseBankGenerator.ts';
import { generateVariableExercises } from '../src/utils/variableExercises.ts';
import {
  parseNumericCandidates,
  renderItemOptions,
  scoreItemV2,
  shuffleLessonExerciseWithBag,
  shuffleQuizQuestionWithBag,
  type ItemV2,
} from '../src/engine/assessmentEngineV2.ts';
import { PositionBag } from '../src/engine/seededRandom.ts';
import { normalizeGradeText, tryDeterministicManualGrade } from '../server/services/sharedUtils.ts';
import type { LessonExercise } from '../src/data/curriculumTypes.ts';

const NON_BUSINESS_SIM_TYPES = new Set([
  'general',
  'reading',
  'law_case',
  'math_analysis',
  'survey_stats',
  'bureau_excel',
  'thesis_defense',
]);

test('All 16 stages, courses, sessions & batchSeeds 0..2 satisfy structural, uniqueness, tf_just & alignment invariants', () => {
  assert.equal(ACADEMIC_STAGES.length, 16, 'Expected exactly 16 academic stages');

  for (const stage of ACADEMIC_STAGES) {
    for (const course of stage.courses) {
      for (const session of course.sessions) {
        for (const seed of [0, 1, 2]) {
          const suite = generateDetailedExerciseSuite(course, session, stage, seed, stage.courses, []);
          assert.equal(
            suite.length,
            6,
            `[${stage.id}/${course.id}/${session.id}/seed=${seed}] expected 6 items, got ${suite.length}`
          );

          let tfCount = 0;
          for (const ex of suite) {
            assert.ok(Array.isArray(ex.options) && ex.options.length >= 2, `Missing options on ${ex.id}`);
            assert.ok(
              Number.isInteger(ex.correctIndex) &&
                ex.correctIndex >= 0 &&
                ex.correctIndex < ex.options.length,
              `Out-of-bounds correctIndex=${ex.correctIndex} on ${ex.id}`
            );

            // Zero duplicate normalized options
            const seenOpts = new Set<string>();
            for (const opt of ex.options) {
              const norm = normalizeOptionText(opt);
              assert.ok(norm.length > 0, `Empty option text on ${ex.id}`);
              assert.ok(
                !seenOpts.has(norm),
                `Duplicate normalized option "${opt}" on ${ex.id} (${stage.id}/${course.id}/${session.id})`
              );
              seenOpts.add(norm);
            }

            // No uncompleted peer session exercises when completedSessionIds is []
            assert.ok(
              !ex.id.includes('_peer_'),
              `Uncompleted peer exercise ${ex.id} leaked without completedSessionIds`
            );

            // No meta-questions
            assert.ok(
              !/quelle comp[eé]tence pr[eé]cise travailles-tu/i.test(ex.question),
              `Meta-question found in ${ex.id}: ${ex.question}`
            );

            // Valid tf_just structure
            if (ex.itemFormat === 'tf_just') {
              tfCount++;
              assert.deepEqual(ex.options, ['Vrai', 'Faux'], `tf_just options must be ['Vrai','Faux'] on ${ex.id}`);
              assert.ok(ex.tfJust, `Missing tfJust payload on ${ex.id}`);
              assert.equal(
                ex.correctIndex,
                ex.tfJust!.statementIsTrue ? 0 : 1,
                `tf_just correctIndex mismatch on ${ex.id}`
              );
              assert.ok(
                ex.tfJust!.justifications.length >= 2,
                `tf_just needs >= 2 justifications on ${ex.id}`
              );
              const correctJusts = ex.tfJust!.justifications.filter((j) => j.correct);
              assert.equal(
                correctJusts.length,
                1,
                `tf_just must have exactly 1 correct justification on ${ex.id}`
              );
            }

            // Subject alignment for non-business courses
            if (
              stage.category !== 'maternelle' &&
              stage.category !== 'primaire' &&
              NON_BUSINESS_SIM_TYPES.has(course.simType)
            ) {
              const combined = `${ex.question} ${ex.options.join(' ')}`.toLowerCase();
              assert.ok(
                !combined.includes('mobile money') && !combined.includes('chambres froides') && !combined.includes('tva rdc 16'),
                `Off-subject finance/ops scenario leaked into ${stage.id}/${course.id} (${course.simType}): ${ex.question}`
              );
            }
          }

          assert.ok(
            tfCount >= 1,
            `[${stage.id}/${course.id}/${session.id}/seed=${seed}] expected >= 1 tf_just exercise`
          );

          // Also verify variableExercises never leaks finance/TVA/IBP/360j into non-business courses
          if (
            stage.category !== 'maternelle' &&
            stage.category !== 'primaire' &&
            NON_BUSINESS_SIM_TYPES.has(course.simType)
          ) {
            const vars = generateVariableExercises({ course, session, stage, seed, count: 3 });
            for (const v of vars) {
              const txt = `${v.question} ${v.options.join(' ')}`.toLowerCase();
              assert.ok(
                !txt.includes('tva rdc 16') && !txt.includes('ibp 30') && !txt.includes('base commerciale explicite 360'),
                `Variable finance exercise leaked into ${stage.id}/${course.id} (${course.simType}): ${v.question}`
              );
            }
          }
        }
      }
    }
  }
});

test('deduplicateExercises preserves distinct True/False items sharing ["Vrai", "Faux"]', () => {
  const tf1: LessonExercise = {
    id: 'tf_1',
    type: 'piege',
    typeLabel: 'Vrai/Faux',
    difficulty: 'Fondamental',
    question: 'Vrai ou Faux : La Terre tourne autour du Soleil.',
    options: ['Vrai', 'Faux'],
    correctIndex: 0,
    itemFormat: 'tf_just',
    explanation: 'Vrai.',
  };
  const tf2: LessonExercise = {
    id: 'tf_2',
    type: 'piege',
    typeLabel: 'Vrai/Faux',
    difficulty: 'Fondamental',
    question: 'Vrai ou Faux : 2 + 2 = 5.',
    options: ['Vrai', 'Faux'],
    correctIndex: 1,
    itemFormat: 'tf_just',
    explanation: 'Faux.',
  };
  const res = deduplicateExercises([tf1, tf2]);
  assert.equal(res.length, 2, 'Both distinct Vrai/Faux items must survive deduplication');
});

test('renderItemOptions is deterministic and frozenOptionIds prevents re-shuffle across mutated bags', () => {
  const item: Pick<ItemV2, 'id' | 'type' | 'options'> = {
    id: 'det_item_1',
    type: 'single',
    options: [
      { id: 'a', text: 'Alpha', correct: true },
      { id: 'b', text: 'Beta', correct: false },
      { id: 'c', text: 'Gamma', correct: false },
      { id: 'd', text: 'Delta', correct: false },
    ],
  };

  const r1 = renderItemOptions(item, 'learner_1', 'seed_42', new PositionBag());
  const r2 = renderItemOptions(item, 'learner_1', 'seed_42', new PositionBag());
  assert.deepEqual(r1.shownOptionIds, r2.shownOptionIds);

  // Even with a mutated bag (already consumed 3 positions) and a recreated item object, frozenOptionIds locks order
  const dirtyBag = new PositionBag();
  dirtyBag.next(4, 11);
  dirtyBag.next(4, 22);
  dirtyBag.next(4, 33);
  const recreated = { ...item, options: item.options!.map((o) => ({ ...o })) };
  const rFrozen = renderItemOptions(recreated, 'learner_1', 'seed_42', dirtyBag, r1.shownOptionIds);
  assert.deepEqual(rFrozen.shownOptionIds, r1.shownOptionIds);
});

test('Numeric parsing handles thin NBSP, NBSP, decimal comma, and ambiguous thousands separator', () => {
  assert.deepEqual(parseNumericCandidates('1\u202f234').candidates, [1234]);
  assert.deepEqual(parseNumericCandidates('1\u00a0234').candidates, [1234]);
  assert.deepEqual(parseNumericCandidates('1 234').candidates, [1234]);
  assert.deepEqual(parseNumericCandidates('12,5').candidates, [12.5]);
  assert.ok(parseNumericCandidates('1,234').candidates.includes(1234));
  assert.ok(parseNumericCandidates('1,234').candidates.includes(1.234));

  const item1234: ItemV2 = {
    id: 'num_1234',
    levelId: 'stage_u1',
    subjectId: 'math',
    skillId: 'calc',
    type: 'numeric',
    difficulty: 2,
    bloom: 'apply',
    stem: 'Calculer 1234',
    numeric: { answer: 1234, tolerance: 0, toleranceMode: 'absolute' },
    explanation: '1234.',
    status: 'published',
    tags: ['math'],
    version: 1,
  };
  assert.equal(scoreItemV2(item1234, { numericRawInput: '1,234' }).isCorrect, true);
  assert.equal(scoreItemV2(item1234, { numericRawInput: '1\u202f234' }).isCorrect, true);

  const itemDec: ItemV2 = {
    ...item1234,
    id: 'num_dec',
    numeric: { answer: 1.234, tolerance: 0.001, toleranceMode: 'absolute' },
  };
  assert.equal(scoreItemV2(itemDec, { numericRawInput: '1,234' }).isCorrect, true);
});

test('normalizeGradeText strips leading French articles and supports alternativeAnswers', () => {
  assert.equal(normalizeGradeText('La papaye'), 'papaye');
  assert.equal(normalizeGradeText("L'intérêt"), 'interet');
  assert.equal(normalizeGradeText('un bilan'), 'bilan');

  const graded = tryDeterministicManualGrade({
    stageOrder: 1,
    stageCategory: 'maternelle',
    stageTitle: '1re Maternelle',
    learnerName: 'Aline',
    learnerInput: 'la couleur orange',
    expectedAnswer: 'orange',
    alternativeAnswers: ['couleur orange'],
    rubric: { label: 'Maternelle', passThreshold: 70 },
  });
  assert.ok(graded && graded.passed && graded.scorePct === 100);
});

test('Shuffle helpers reject out-of-bounds correctIndex instead of silently defaulting to opts[0]', () => {
  assert.throws(() =>
    shuffleQuizQuestionWithBag(
      { question: 'Test?', options: ['A', 'B'], correctIndex: 5, explanation: 'Bad.' },
      'q_bad',
      'u1',
      0,
      new PositionBag()
    )
  );
  assert.throws(() =>
    shuffleLessonExerciseWithBag(
      {
        id: 'ex_bad',
        type: 'concept',
        typeLabel: 'Test',
        difficulty: 'Fondamental',
        question: 'Test?',
        options: ['A', 'B'],
        correctIndex: -1,
        explanation: 'Bad.',
      },
      'u1',
      0,
      new PositionBag()
    )
  );
});
