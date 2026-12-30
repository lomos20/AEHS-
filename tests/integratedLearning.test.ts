import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_ROLE_MATRIX,
  assertTutorJuryIndependence,
  ROLE_ROUTING_PRIORITIES,
} from '../server/aiOrchestrator.ts';
import {
  AEHS_ACADEMIC_CALENDAR_CYCLES,
  AEHS_ACCREDITATION_TIERS,
  AEHS_AUDIT_REPORT_SNAPSHOT,
  AEHS_CONSTITUTION_ARTICLES,
  AEHS_INITIAL_AI_AGENTS,
  AEHS_QUALITY_MANDATES,
} from '../src/data/aehsInstitution.ts';
import { MASTER_TRAINING_PILLARS } from '../src/data/masterTrainingCatalog.ts';
import {
  AdaptiveAssessmentEngine,
  UnifiedRewardEngine,
} from '../src/engine/integratedLearningEngine.ts';
import {
  getDefaultFormationProgress,
  getTierAccessStatus,
  mergeFormationProgress,
} from '../src/utils/formationProgression.ts';
import { buildBalancedOptions, computeLongestOptionBiasPct } from '../src/utils/mcqFairness.ts';
import { SIMULATOR_AUTO_MISSIONS } from '../src/components/simulators/SimulatorAutoGrader.tsx';
import {
  EDTECH_CORPORATE_BENCHMARKS,
  IN_PERSON_AND_DIPLOMA_NOTE,
  SASU_LEGAL_CHECKLIST,
  SASU_OBJECT_SOCIAL_DRAFT,
  SASU_REVENUE_AND_EXPENSE_FLOWS,
  SPONSOR_INDEPENDENCE_CLAUSE,
} from '../src/data/sasuLaunchData.ts';
import { WEALTH_MASTERY_TRACK } from '../src/data/wealthMasteryTrack.ts';

describe('AEHS Integrated Learning & Institutional Architecture', () => {
  it('enforces Tutor vs Jury provider independence (OpenAI tutor vs OpenRouter jury)', () => {
    const tutorPrimary = ROLE_ROUTING_PRIORITIES.pedagogy_synthesis[0];
    const writtenJuryPrimary = ROLE_ROUTING_PRIORITIES.independent_jury[0];
    const oralJuryPrimary = ROLE_ROUTING_PRIORITIES.live_oral_jury[0];

    assert.equal(tutorPrimary, 'openai');
    assert.equal(writtenJuryPrimary, 'openrouter');
    assert.equal(oralJuryPrimary, 'openrouter');
    assert.equal(assertTutorJuryIndependence(tutorPrimary, writtenJuryPrimary).independent, true);
    assert.equal(assertTutorJuryIndependence(tutorPrimary, oralJuryPrimary).independent, true);
    assert.equal(assertTutorJuryIndependence('gemini', 'gemini').independent, false);
    assert.equal(AI_ROLE_MATRIX.openrouter.primaryTaskRoles.includes('live_oral_jury'), true);
  });

  it('detects longest-option MCQ bias and shuffles deterministically', () => {
    const biased = AdaptiveAssessmentEngine.auditLongestOptionBias([
      { options: ['Oui', 'Non', 'Une réponse beaucoup plus détaillée et juste'], correctIndex: 2 },
      { options: ['A', 'La bonne réponse très longue ici aussi', 'B'], correctIndex: 1 },
    ]);
    assert.equal(biased.flagged, true);
    assert.equal(biased.longestIsCorrectPct, 100);

    const balanced = AdaptiveAssessmentEngine.auditLongestOptionBias([
      { options: ['Option A1234', 'Option B1234', 'Option C1234'], correctIndex: 0 },
      { options: ['Option A1234', 'Option B1234', 'Option C1234'], correctIndex: 2 },
    ]);
    assert.equal(balanced.flagged, false);
    assert.equal(balanced.longestIsCorrectPct, 0);

    const order1 = AdaptiveAssessmentEngine.buildBalancedMcqOrder(4, 'q-demo-42');
    const order2 = AdaptiveAssessmentEngine.buildBalancedMcqOrder(4, 'q-demo-42');
    assert.deepEqual(order1, order2);
    assert.deepEqual([...order1].sort(), [0, 1, 2, 3]);
  });

  it('merges formation progress monotonically without data loss', () => {
    const local = {
      ...getDefaultFormationProgress(),
      completedTierIds: ['F01-A', 'F01-B'],
      tierCompletedAt: { 'F01-A': 2000, 'F01-B': 3000 },
      studySecondsByTier: { 'F01-A': 120, 'F01-B': 90 },
      deliverableNotes: { 'F01-A': 'Rapport complet rédigé sur Word avec styles' },
    };
    const server = {
      ...getDefaultFormationProgress(),
      completedTierIds: ['F01-A', 'F02-A'],
      tierCompletedAt: { 'F01-A': 1500, 'F02-A': 2500 },
      studySecondsByTier: { 'F01-A': 180, 'F02-A': 60 },
      deliverableNotes: { 'F01-A': 'Court', 'F02-A': 'Bilan SYSCOHADA vérifié' },
      lastSyncedAtIso: '2026-12-30T09:00:00.000Z',
    };
    const merged = mergeFormationProgress(local, server);
    assert.deepEqual(merged.completedTierIds.sort(), ['F01-A', 'F01-B', 'F02-A']);
    assert.equal(merged.tierCompletedAt['F01-A'], 1500);
    assert.equal(merged.studySecondsByTier['F01-A'], 180);
    assert.equal(merged.studySecondsByTier['F01-B'], 90);
    assert.equal(merged.deliverableNotes['F01-A'], 'Rapport complet rédigé sur Word avec styles');
    assert.equal(merged.deliverableNotes['F02-A'], 'Bilan SYSCOHADA vérifié');
    assert.equal(merged.syncStatus, 'synced');
  });

  it('enforces 0 AC freeze, idempotency, and blocks passive screen-time rewards', () => {
    const passive = UnifiedRewardEngine.evaluateEvent({
      eventType: 'passive_view',
      refId: 'course-1',
    });
    assert.equal(passive.allowed, false);
    assert.equal(passive.xpAmount, 0);
    assert.equal(passive.acAmount, 0);

    const first = UnifiedRewardEngine.evaluateEvent({
      eventType: 'tier_completed',
      refId: 'F01-A',
    });
    assert.equal(first.allowed, true);
    assert.equal(first.xpAmount, 120);
    assert.equal(first.acAmount, 0);

    const duplicate = UnifiedRewardEngine.evaluateEvent({
      eventType: 'tier_completed',
      refId: 'F01-A',
      existingKeys: [first.idempotencyKey],
    });
    assert.equal(duplicate.allowed, false);
    assert.equal(duplicate.xpAmount, 0);
  });

  it('preserves institutional invariants: 20 articles, 5 accreditation tiers, 3 quality mandates, unique AI agents', () => {
    assert.equal(AEHS_CONSTITUTION_ARTICLES.length, 20);
    assert.equal(AEHS_ACCREDITATION_TIERS.length, 5);
    assert.equal(AEHS_QUALITY_MANDATES.length, 3);
    assert.ok(AEHS_AUDIT_REPORT_SNAPSHOT.some((r) => r.bankId === 'course_quizzes' && r.longestCorrectPct === 70.3));
    const uniqueIds = new Set(AEHS_INITIAL_AI_AGENTS.map((a) => a.id));
    assert.equal(uniqueIds.size, AEHS_INITIAL_AI_AGENTS.length);
  });

  it('keeps the short consolidation cooldown active while never locking by a 9-month civil school year', () => {
    const pillar = MASTER_TRAINING_PILLARS[0];
    const firstTier = pillar.tiers[0];
    const secondTier = pillar.tiers[1];
    const now = Date.now();
    const minStage = Math.max(firstTier.minStageOrder, secondTier.minStageOrder);

    const withProof = {
      ...getDefaultFormationProgress(),
      completedTierIds: [firstTier.id],
      tierCompletedAt: { [firstTier.id]: now },
      deliverableNotes: {
        [firstTier.id]: 'Document structuré avec styles, sommaire automatique et mise en page vérifiée.',
      },
    };
    // Short consolidation cooldown must still be enforced right after completion
    const cooldownStatus = getTierAccessStatus(pillar, 1, minStage, withProof, now + 1000, false);
    assert.equal(cooldownStatus.status, 'locked_cooldown');
    assert.equal(cooldownStatus.allowed, false);

    // After the short consolidation window (minutes, not months), next tier unlocks cleanly
    const afterCooldownMs = now + secondTier.unlockCooldownMinutes * 60 * 1000 + 1000;
    const unlockedStatus = getTierAccessStatus(pillar, 1, minStage, withProof, afterCooldownMs, false);
    assert.equal(unlockedStatus.status, 'unlocked');
    assert.equal(unlockedStatus.allowed, true);

    for (const cycle of AEHS_ACADEMIC_CALENDAR_CYCLES) {
      assert.ok(cycle.fastTrackRule.length > 20);
      assert.ok(cycle.periods.every((p) => p.windowHint.toLowerCase().includes('sans date')));
    }
  });

  it('provides deterministic MCQ shuffling and auto-graders for all 10 virtual simulators', () => {
    const balanced = buildBalancedOptions(['A', 'B', 'C', 'D'], 'seed-123');
    assert.equal(balanced.length, 4);
    assert.deepEqual(
      balanced.map((b) => b.originalIndex).sort(),
      [0, 1, 2, 3]
    );
    assert.equal(
      computeLongestOptionBiasPct([
        { options: ['1111', '2222'], correctIndex: 0 },
        { options: ['1111', '2222'], correctIndex: 1 },
      ]),
      0
    );

    const toolIds = Object.keys(SIMULATOR_AUTO_MISSIONS);
    assert.equal(toolIds.length, 10);

    // Excel auto-grader validates real formulas
    const excelRules = SIMULATOR_AUTO_MISSIONS.excel.rules;
    const excelSample = '=SOMME(B2:B10) et =SI(C2>=100;"Validé";"Revoir")';
    assert.ok(excelRules.every((r) => r.check(excelSample)));

    // Sage auto-grader validates balanced Debit = Credit SYSCOHADA entry
    const sageRules = SIMULATOR_AUTO_MISSIONS.sage_erp.rules;
    const sageSample = 'Débit 411 Client 150000 · Crédit 701 Ventes 150000';
    assert.ok(sageRules.every((r) => r.check(sageSample)));
  });

  it('validates SASU (OHADA/RDC) launch data and rebalanced wealthMasteryTrack MCQ bias <= 35%', () => {
    assert.ok(SASU_OBJECT_SOCIAL_DRAFT.includes('EdTech'));
    assert.ok(SASU_OBJECT_SOCIAL_DRAFT.includes('sponsoring'));
    assert.equal(SASU_REVENUE_AND_EXPENSE_FLOWS.length, 6);
    assert.equal(EDTECH_CORPORATE_BENCHMARKS.length, 4);
    assert.ok(SASU_LEGAL_CHECKLIST.length >= 6);
    assert.ok(SPONSOR_INDEPENDENCE_CLAUSE.includes('indépendance'));
    assert.ok(IN_PERSON_AND_DIPLOMA_NOTE.includes('EPST/ESU'));

    const allDrills = WEALTH_MASTERY_TRACK.flatMap((stage) =>
      stage.prepTraining.drills.map((d) => ({
        options: d.options,
        correctIndex: d.correctIndex,
      }))
    );
    assert.equal(allDrills.length, 48);
    const biasPct = computeLongestOptionBiasPct(allDrills);
    assert.ok(biasPct <= 35, `Expected wealthMasteryTrack bias <= 35%, got ${biasPct}%`);
    assert.ok(AEHS_AUDIT_REPORT_SNAPSHOT.some((r) => r.bankId === 'wealth_mastery_drills' && r.status === 'sain'));
  });
});
