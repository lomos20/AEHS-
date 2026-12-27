import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ACADEMIC_STAGES } from '../src/data/curriculumData.ts';
import {
  computeSm2ReviewSchedule,
  computeStreakXpMultiplier,
  scheduleLeitnerReview,
} from '../src/utils/spiralEngine.ts';
import {
  enqueueOfflineAiTask,
  listOfflineAiTasks,
  removeOfflineAiTask,
  clearOfflineAiTasks,
} from '../src/utils/offlineCache.ts';
import {
  detectPreferredLanguage,
  getTranslations,
  SUPPORTED_LANGUAGES,
} from '../src/utils/i18n.ts';
import { buildSmartStudyReminder } from '../src/utils/pushReminders.ts';
import {
  AEHS_ECONOMY_MODE,
  AEHS_MONETIZATION_PLANS,
  resolvePolicyCoinBalance,
} from '../src/config/aehsEconomy.ts';
import type { MemoryReviewItem, VirtualLifeState } from '../src/types/virtualLife.ts';

const ROOT = process.cwd();

function makeMinimalLife(overrides: Partial<VirtualLifeState> = {}): VirtualLifeState {
  const stage = ACADEMIC_STAGES[0];
  return {
    learnerName: 'Apprenant E2E',
    username: '',
    birthDate: '2014-06-15',
    realAgeYears: 12,
    isMinorProtected: true,
    bio: '',
    photoUrl: '',
    headline: '',
    location: '',
    linkedinUrl: '',
    themePreference: 'light',
    startingAge: 2,
    age: 2,
    schoolYear: 1,
    virtualDay: 5,
    dailyEnergy: 90,
    currentStageId: stage.id,
    chosenOption: 'commerciale_egpme',
    careerTrack: '',
    aehsCoins: 0,
    xpPoints: 120,
    unlockedStageIds: [stage.id],
    completedSessionIds: ['ses_1', 'ses_2'],
    completedCourseIds: [],
    completedPracticeIds: [],
    completedWorkshopIds: [],
    passedJuryStageIds: [],
    skills: { langage: 20, logique: 22, economie: 15, social: 18 },
    memoryReviews: [],
    enterprise: {
      companyName: 'Atelier Test',
      sector: 'Commerce',
      month: 1,
      cashCdf: 2500000,
      equityCdf: 2500000,
      debtCdf: 0,
      monthlyRevenueCdf: 1200000,
      monthlyCostCdf: 700000,
      employeesCount: 2,
      taxComplianceScore: 100,
      reputationScore: 60,
      lastEventSummary: '',
    },
    leaderboardOptIn: false,
    eloquencePassedModes: [],
    lastWeeklyQuizAt: 0,
    weeklyQuizzesCompleted: 0,
    weeklyQuizHistory: [],
    journal: [],
    ...overrides,
  };
}

describe('E2E AEHS Critical User Flows & Roadmap Features', () => {
  it('1. SM-2 + Leitner spaced repetition schedules intervals, easeFactor and retentionScore accurately', () => {
    const initial: MemoryReviewItem = {
      id: 'mem_test_1',
      courseId: 'c1',
      courseName: 'Arithmétique Active',
      stageTitle: '1re Année Maternelle',
      prompt: 'Combien font 2 + 3 ?',
      options: ['4', '5', '6', '3'],
      correctIndex: 1,
      explanation: '2 + 3 = 5.',
      nextReviewDay: 1,
      intervalDays: 1,
      masteryLevel: 0,
      leitnerBox: 1,
    };

    const sm2Pass = computeSm2ReviewSchedule({
      isCorrect: true,
      confidenceLevel: 'maitrise',
      easeFactor: 2.5,
      repetitions: 0,
      intervalDays: 1,
    });
    assert.equal(sm2Pass.sm2Repetitions, 1);
    assert.ok(sm2Pass.retentionScore >= 70);

    const updated = scheduleLeitnerReview(initial, true, 'maitrise', 5, '2026-12-27');
    assert.equal(updated.leitnerBox, 2);
    assert.ok((updated.sm2EaseFactor ?? 0) >= 2.5);
    assert.equal(updated.sm2Repetitions, 1);
    assert.ok((updated.retentionScore ?? 0) >= 70);

    const rep2 = scheduleLeitnerReview(updated, true, 'maitrise', 6, '2026-12-28');
    const rep3 = scheduleLeitnerReview(rep2, true, 'maitrise', 12, '2026-12-29');
    assert.ok((rep3.retentionScore ?? 0) >= 85);

    const failedReset = scheduleLeitnerReview(rep3, false, 'maitrise', 15, '2026-12-30');
    assert.equal(failedReset.leitnerBox, 1);
    assert.equal(failedReset.highConfidenceMistake, true);
    assert.equal(failedReset.sm2Repetitions, 0);
  });

  it('2. Daily Streak Multiplier rewards XP up to 1.5x without breaking 0 AC pre-monetization freeze', () => {
    assert.equal(computeStreakXpMultiplier(1).multiplier, 1);
    assert.equal(computeStreakXpMultiplier(3).multiplier, 1.15);
    assert.equal(computeStreakXpMultiplier(7).multiplier, 1.25);
    assert.equal(computeStreakXpMultiplier(14).multiplier, 1.5);
    assert.equal(AEHS_ECONOMY_MODE, 'pre_monetization_frozen');
    assert.equal(resolvePolicyCoinBalance(999), 0);
  });

  it('3. Offline AI submission queue stores, lists and removes queued prompts gracefully', async () => {
    await clearOfflineAiTasks();
    await enqueueOfflineAiTask({
      id: 'e2e_ai_1',
      personaId: 'prof_compta',
      mode: 'ask',
      stageTitle: '1re Année Maternelle',
      courseName: 'SYSCOHADA',
      message: 'Explique la balance comptable.',
      createdAtMs: Date.now(),
    });
    const list1 = await listOfflineAiTasks();
    assert.equal(list1.length, 1);
    assert.equal(list1[0].id, 'e2e_ai_1');

    await removeOfflineAiTask('e2e_ai_1');
    const list2 = await listOfflineAiTasks();
    assert.equal(list2.length, 0);
  });

  it('4. Multi-language i18n supports French, English, Lingala and Kiswahili cleanly', () => {
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    assert.deepEqual(codes, ['fr', 'en', 'ln', 'sw']);
    for (const code of codes) {
      const tr = getTranslations(code);
      assert.ok(tr.continueWorkshop.length > 5);
      assert.ok(tr.greetingPrefix.length > 2);
      assert.ok(tr.heroSubtitle.length > 5);
    }
    assert.equal(detectPreferredLanguage('sw-CD'), 'sw');
    assert.equal(detectPreferredLanguage('ln-CD'), 'ln');
    assert.equal(detectPreferredLanguage('en-US'), 'en');
    assert.equal(detectPreferredLanguage('fr-CD'), 'fr');
  });

  it('5. Smart Push Reminder triggers on >=2 days inactivity or due SM-2 memory items', () => {
    const oldDate = new Date(Date.now() - 3 * 86_400_000).toISOString().slice(0, 10);
    const inactiveLife = makeMinimalLife({ lastRealDateKey: oldDate });
    const stage = ACADEMIC_STAGES[0];
    const inactiveReminder = buildSmartStudyReminder(inactiveLife, stage, 0);
    assert.ok(inactiveReminder);
    assert.match(inactiveReminder.title, /inactif|reprise|sans pratique/i);

    const todayDate = new Date().toISOString().slice(0, 10);
    const dueLife = makeMinimalLife({ lastRealDateKey: todayDate });
    const dueReminder = buildSmartStudyReminder(dueLife, stage, 4);
    assert.ok(dueReminder);
    assert.match(dueReminder.title, /4/);
  });

  it('6. Server routes, monitoring metrics, feedback endpoint, UI modals and 0 AC safeguards exist', () => {
    const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
    assert.match(serverSrc, /\/api\/metrics/);
    assert.match(serverSrc, /aehs_uptime_seconds/);
    assert.match(serverSrc, /\/api\/feedback/);
    assert.match(serverSrc, /immutable/);

    const orchSrc = fs.readFileSync(path.join(ROOT, 'server/aiOrchestrator.ts'), 'utf8');
    assert.match(orchSrc, /ALERT_WEBHOOK_URL/);

    const profileMenuSrc = fs.readFileSync(path.join(ROOT, 'src/components/ProfileMenu.tsx'), 'utf8');
    assert.doesNotMatch(profileMenuSrc, /aehsCoins \?\? 120/);
    assert.match(profileMenuSrc, /aehsCoins \?\? 0/);

    const directorSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/DirectorAndAnalyticsModal.tsx'),
      'utf8'
    );
    assert.match(directorSrc, /Parent \/ Tuteur/);

    const coworkSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/VirtualStudyCoworkingModal.tsx'),
      'utf8'
    );
    assert.match(coworkSrc, /Binôme (&|&amp;) Mentorat/);
    assert.doesNotMatch(coworkSrc, /\balert\(/);

    assert.ok(fs.existsSync(path.join(ROOT, 'src/components/InteractiveTourModal.tsx')));
    assert.ok(fs.existsSync(path.join(ROOT, 'src/components/AboutAndFeedbackModal.tsx')));
    assert.ok(fs.existsSync(path.join(ROOT, 'README.md')));
    assert.ok(AEHS_MONETIZATION_PLANS.some((p) => p.id === 'gratuit' && p.indicativeMonthlyUsd === 0));
  });
});
