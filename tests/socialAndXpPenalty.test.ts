import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyXpPenalty,
  computeExamFailurePenalty,
  evaluateDailyXpDecay,
  XP_PENALTY_RULES,
} from '../src/engine/xpPenaltyEngine.ts';
import { buildNonFullDeadlinePolicy } from '../server/routes/socialRoutes.ts';
import type { VirtualLifeState } from '../src/types/virtualLife.ts';

function makeLife(overrides: Partial<VirtualLifeState> = {}): VirtualLifeState {
  return {
    learnerName: 'Test Apprenant',
    bio: '',
    photoUrl: '',
    headline: '',
    location: 'Kinshasa',
    linkedinUrl: '',
    themePreference: 'light',
    startingAge: 2,
    age: 2,
    schoolYear: 1,
    virtualDay: 20,
    dailyEnergy: 100,
    currentStageId: 'stage_m1',
    chosenOption: 'commerciale_egpme',
    careerTrack: '',
    unlockedStageIds: ['stage_m1'],
    completedSessionIds: [],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    passedJuryStageIds: [],
    skills: { langage: 60, logique: 60, economie: 60, social: 60 },
    memoryReviews: [],
    enterprise: {} as VirtualLifeState['enterprise'],
    leaderboardOptIn: true,
    eloquencePassedModes: [],
    lastWeeklyQuizAt: 0,
    weeklyQuizzesCompleted: 0,
    weeklyQuizHistory: [],
    xpPoints: 100,
    journal: [],
    ...overrides,
  };
}

test('XP penalty engine exposes transparent rules and never drops XP below 0', () => {
  assert.ok(XP_PENALTY_RULES.length >= 6);
  const lowLife = makeLife({ xpPoints: 10 });
  const res = applyXpPenalty(lowLife, 'integrity_violation', 'Test plafond 0');
  assert.equal(res.nextLife.xpPoints, 0);
  assert.equal(res.event?.amountXp, 10);
  assert.equal(res.nextLife.xpPenaltyLog?.length, 1);
});

test('Daily XP decay deducts for inactivity >= 3 days unless justified pause is active', () => {
  const inactiveLife = makeLife({
    xpPoints: 200,
    activeDateKeys: ['2026-12-01'],
  });
  const res = evaluateDailyXpDecay(inactiveLife, '2026-12-06');
  assert.equal(res.events.length, 1);
  assert.equal(res.events[0].reasonCode, 'inactivity_streak');
  assert.equal(res.events[0].amountXp, 45); // (5 - 2) * 15
  assert.equal(res.nextLife.xpPoints, 155);

  const pausedLife = makeLife({
    xpPoints: 200,
    activeDateKeys: ['2026-12-01'],
    justifiedPause: {
      active: true,
      reason: 'sante',
      note: 'Repos médical',
      startedAtIso: '2026-12-01T00:00:00.000Z',
      untilIso: '',
    },
  });
  const pausedRes = evaluateDailyXpDecay(pausedLife, '2026-12-06');
  assert.equal(pausedRes.events.length, 0);
  assert.equal(pausedRes.nextLife.xpPoints, 200);
});

test('Exam failure penalty maps severe and moderate thresholds cleanly', () => {
  assert.deepEqual(computeExamFailurePenalty(42), { code: 'exam_failure_severe', amountXp: 25 });
  assert.deepEqual(computeExamFailurePenalty(58), { code: 'exam_failure_moderate', amountXp: 10 });
  assert.equal(computeExamFailurePenalty(75), null);
});

test('Non-100% competition deadline policy clearly explains start reason and next step', () => {
  const waiting = buildNonFullDeadlinePolicy(2, 15, new Date(Date.now() + 3600000).toISOString());
  assert.equal(waiting.status, 'waiting_quorum');
  assert.match(waiting.whyStarts, /seuil minimal/i);
  assert.match(waiting.whatHappensNext, /prolongation unique de 24h/i);

  const quorumMet = buildNonFullDeadlinePolicy(5, 15, new Date(Date.now() + 3600000).toISOString());
  assert.equal(quorumMet.status, 'quorum_met');
  assert.match(quorumMet.whyStarts, /quorum équitable/i);
  assert.match(quorumMet.whatHappensNext, /ajustée proportionnellement/i);

  const full = buildNonFullDeadlinePolicy(15, 15, new Date(Date.now() + 3600000).toISOString());
  assert.equal(full.status, 'complete');
});
