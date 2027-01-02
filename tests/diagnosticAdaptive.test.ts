import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  adaptDifficultyAfterAnswer,
  buildDeterministicDiagnosticSequence,
  buildDiagnosticPool,
  buildDiagnosticSessionSeed,
  computeDiagnosticSummary,
  pickNextAdaptiveQuestion,
} from '../src/engine/diagnosticGenerator.ts';
import { PositionBag } from '../src/engine/seededRandom.ts';
import type { AcademicStage } from '../src/data/curriculumData.ts';

function makeStage(
  id: string,
  title: string,
  category: AcademicStage['category'],
  order: number
): Pick<AcademicStage, 'id' | 'title' | 'category' | 'order' | 'courses'> {
  return {
    id,
    title,
    category,
    order,
    courses: [
      {
        id: `${id}_c1`,
        name: `Cours fondamental ${id}`,
        summary: 'Synthèse',
        icon: 'BookOpen',
        sessions: [],
        quizQuestions: [
          {
            question: `Question spécifique de ${title} : quelle méthode vérifier en premier ?`,
            options: [
              'Comprendre la règle et l’appliquer',
              'Deviner au hasard',
              'Ignorer l’énoncé',
              'Copier sans lire',
            ],
            correctIndex: 0,
            explanation: 'Comprendre avant d’appliquer garantit une maîtrise durable.',
          },
        ],
      } as unknown as AcademicStage['courses'][number],
    ],
  };
}

describe('Adaptive Initial Diagnostic Generator', () => {
  it('produces distinct sequences and/or option orders for User A vs User B at the same level', () => {
    const m1 = makeStage('stage_m1', '1re Année Maternelle', 'maternelle', 1);
    const seqA = buildDeterministicDiagnosticSequence({
      stage: m1,
      learnerUid: 'uid_alice',
      learnerName: 'Alice',
      attemptCount: 0,
      virtualDay: 1,
    });
    const seqB = buildDeterministicDiagnosticSequence({
      stage: m1,
      learnerUid: 'uid_bob',
      learnerName: 'Bob',
      attemptCount: 0,
      virtualDay: 1,
    });

    assert.equal(seqA.length, 15);
    assert.equal(seqB.length, 15);

    const sigA = seqA.map((q) => `${q.id}:${q.prompt}:${q.correctIndex}`).join('|');
    const sigB = seqB.map((q) => `${q.id}:${q.prompt}:${q.correctIndex}`).join('|');
    assert.notEqual(sigA, sigB, 'Deux utilisateurs ne doivent jamais recevoir exactement le même test');

    const firstPromptsDiffer = seqA[0].prompt !== seqB[0].prompt || seqA[0].correctIndex !== seqB[0].correctIndex;
    const orderDiffers = seqA.some((q, i) => q.id !== seqB[i].id || q.prompt !== seqB[i].prompt);
    assert.ok(firstPromptsDiffer || orderDiffers, 'La séquence ou les variantes doivent différer');
  });

  it('produces different sequences across attempts and days for the same user', () => {
    const m1 = makeStage('stage_m1', '1re Année Maternelle', 'maternelle', 1);
    const attempt0 = buildDeterministicDiagnosticSequence({
      stage: m1,
      learnerUid: 'uid_j',
      learnerName: 'Joïs',
      attemptCount: 0,
      virtualDay: 1,
    });
    const attempt1 = buildDeterministicDiagnosticSequence({
      stage: m1,
      learnerUid: 'uid_j',
      learnerName: 'Joïs',
      attemptCount: 1,
      virtualDay: 5,
    });
    const ids0 = attempt0.map((q) => q.id).join(',');
    const ids1 = attempt1.map((q) => q.id).join(',');
    assert.notEqual(ids0, ids1);
  });

  it('adapts content cleanly across maternelle, primaire, and universite levels', () => {
    const m1 = makeStage('stage_m1', '1re Année Maternelle', 'maternelle', 1);
    const p2 = makeStage('stage_p2', '4e–5e Primaire', 'primaire', 5);
    const u1 = makeStage('stage_u1', 'Licence 1', 'universite', 10);

    const seqM = buildDeterministicDiagnosticSequence({ stage: m1, learnerUid: 'u1', learnerName: 'Test' });
    const seqP = buildDeterministicDiagnosticSequence({ stage: p2, learnerUid: 'u1', learnerName: 'Test' });
    const seqU = buildDeterministicDiagnosticSequence({ stage: u1, learnerUid: 'u1', learnerName: 'Test' });

    assert.equal(seqM.length, 15);
    assert.equal(seqP.length, 15);
    assert.equal(seqU.length, 15);

    assert.ok(seqP.some((q) => q.prompt.includes('CDF')));
    assert.ok(seqU.some((q) => /SYSCOHADA|OHADA|TVA|FRNG|BFR|DGI/.test(q.prompt)));
    assert.ok(seqM.every((q) => !/SYSCOHADA|OHADA|IBP/.test(q.prompt)));
  });

  it('maintains unique options and valid correctIndex across 40 distinct seeds', () => {
    const stages = [
      makeStage('stage_m1', '1re Année Maternelle', 'maternelle', 1),
      makeStage('stage_p2', 'Primaire', 'primaire', 5),
      makeStage('stage_u1', 'Licence 1', 'universite', 10),
    ];
    for (const st of stages) {
      for (let i = 0; i < 40; i++) {
        const seq = buildDeterministicDiagnosticSequence({
          stage: st,
          learnerUid: `seed_user_${i}`,
          learnerName: `User${i}`,
          attemptCount: i % 3,
          virtualDay: 1 + i,
        });
        for (const q of seq) {
          assert.equal(q.options.length, 4, `4 options attendues sur ${q.id}`);
          assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
          assert.equal(
            new Set(q.options.map((o) => o.trim().toLowerCase())).size,
            4,
            `Options dupliquées sur ${q.id}: ${JSON.stringify(q.options)}`
          );
        }
      }
    }
  });

  it('adapts difficulty dynamically after answers and avoids repeating questions', () => {
    assert.equal(adaptDifficultyAfterAnswer(1, true, 1), 2);
    assert.equal(adaptDifficultyAfterAnswer(2, true, 1), 2);
    assert.equal(adaptDifficultyAfterAnswer(2, true, 2), 3);
    assert.equal(adaptDifficultyAfterAnswer(3, false, 0), 2);
    assert.equal(adaptDifficultyAfterAnswer(1, false, 0), 1);

    const ctx = {
      stage: makeStage('stage_m2', '2e Maternelle', 'maternelle', 2),
      learnerUid: 'adaptive_uid',
      learnerName: 'Ada',
    };
    const pool = buildDiagnosticPool(ctx);
    const seedStr = buildDiagnosticSessionSeed(ctx);
    const bag = new PositionBag();
    const used = new Set<string>();
    const axisCounts: Record<string, number> = {};

    let diff: 1 | 2 | 3 = 1;
    for (let i = 0; i < 15; i++) {
      const next = pickNextAdaptiveQuestion(pool, used, diff, axisCounts, seedStr, i, bag);
      assert.ok(next, `Question manquante au slot ${i}`);
      assert.ok(!used.has(next.id), `Question dupliquée: ${next.id}`);
      used.add(next.id);
      axisCounts[next.axis] = (axisCounts[next.axis] ?? 0) + 1;
      diff = adaptDifficultyAfterAnswer(diff, i % 2 === 0, i % 3);
    }
    assert.equal(used.size, 15);
  });

  it('computes summary tracks correctly and keeps mandatory modal free of skip buttons and backdrop-blur', () => {
    const m1 = makeStage('stage_m1', '1re Maternelle', 'maternelle', 1);
    const seq = buildDeterministicDiagnosticSequence({ stage: m1, learnerUid: 'sum_uid', learnerName: 'Sum' });
    const allRight: Record<number, number> = {};
    const allWrong: Record<number, number> = {};
    seq.forEach((q, i) => {
      allRight[i] = q.correctIndex;
      allWrong[i] = (q.correctIndex + 1) % q.options.length;
    });
    assert.equal(computeDiagnosticSummary(seq, allRight).recommendedTrack, 'accelere');
    assert.equal(computeDiagnosticSummary(seq, allWrong).recommendedTrack, 'renforce');

    const modalSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/InitialDiagnosticModal.tsx'),
      'utf8'
    );
    assert.doesNotMatch(modalSrc, /Passer pour l’instant/);
    assert.doesNotMatch(modalSrc, /Passer ce test/);
    assert.doesNotMatch(modalSrc, /backdrop-blur/);
    assert.match(modalSrc, /!isMandatory && onSkip/);
    assert.match(modalSrc, /PositionBag/);
    assert.match(modalSrc, /placeCorrect/);
    assert.match(modalSrc, /e\.key === 'Escape'/);
  });
});
