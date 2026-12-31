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
import {
  RDC_MOCK_EXAMS,
  evaluateRdcMockExam,
} from '../src/data/rdcMockExams.ts';
import {
  STAGE_INTUITION_BANK,
  combineHybridIntuitionScore,
  evaluateStageIntuitionDeterministic,
  getStageIntuitionQuestions,
} from '../src/data/stageIntuitionBank.ts';
import { QPUC_PHASES_ORDER, QPUC_QUESTIONS } from '../src/data/qpucQuestions.ts';
import { buildChatStorageKey } from '../src/utils/chatAutoSave.ts';
import {
  buildDefaultCompetitions,
  migrateStoreData,
} from '../server/persistentStore.ts';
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

  it('2. Daily Streak Multiplier rewards XP up to 1.5x (7d=1.1, 30d=1.25, 90d=1.5) without breaking 0 AC pre-monetization freeze', () => {
    assert.equal(computeStreakXpMultiplier(1).multiplier, 1);
    assert.equal(computeStreakXpMultiplier(7).multiplier, 1.1);
    assert.equal(computeStreakXpMultiplier(30).multiplier, 1.25);
    assert.equal(computeStreakXpMultiplier(90).multiplier, 1.5);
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
    const serverParts: string[] = [fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8')];
    const walkServer = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkServer(full);
        else if (entry.name.endsWith('.ts')) serverParts.push(fs.readFileSync(full, 'utf8'));
      }
    };
    walkServer(path.join(ROOT, 'server'));
    const serverSrc = serverParts.join('\n');
    assert.match(serverSrc, /\/api\/metrics/);
    assert.match(serverSrc, /aehs_uptime_seconds/);
    assert.match(serverSrc, /\/api\/feedback/);
    assert.match(serverSrc, /immutable/);

    assert.match(serverSrc, /ALERT_WEBHOOK_URL/);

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
    assert.ok(fs.existsSync(path.join(ROOT, 'CHANGELOG.md')));
    assert.ok(AEHS_MONETIZATION_PLANS.some((p) => p.id === 'gratuit' && p.indicativeMonthlyUsd === 0));
  });

  it('7. StreakCard & XP multiplier respect 7d/30d/90d thresholds, reduced motion, and 0 AC freeze', () => {
    assert.equal(computeStreakXpMultiplier(0).multiplier, 1.0);
    assert.equal(computeStreakXpMultiplier(6).multiplier, 1.0);
    assert.equal(computeStreakXpMultiplier(7).multiplier, 1.1);
    assert.equal(computeStreakXpMultiplier(29).multiplier, 1.1);
    assert.equal(computeStreakXpMultiplier(30).multiplier, 1.25);
    assert.equal(computeStreakXpMultiplier(89).multiplier, 1.25);
    assert.equal(computeStreakXpMultiplier(90).multiplier, 1.5);
    assert.equal(computeStreakXpMultiplier(180).multiplier, 1.5);

    const streakSrc = fs.readFileSync(path.join(ROOT, 'src/components/StreakCard.tsx'), 'utf8');
    assert.match(streakSrc, /motion-safe:animate-pulse/);
    assert.match(streakSrc, /0 AC/);
    assert.match(streakSrc, /isMinorProtected/);
    assert.match(streakSrc, /aria-live="polite"/);
    assert.equal(resolvePolicyCoinBalance(500, { isFounderIllustrative: false }), 0);
  });

  it('8. firestore.rules blocks cross-user pushTokens writes, denies client reads, and gates minors', () => {
    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    const validatorIdx = rules.indexOf('function isValidPushToken(');
    assert.ok(validatorIdx >= 0, 'isValidPushToken helper must exist in firestore.rules');
    const validatorBlock = rules.slice(validatorIdx, validatorIdx + 700);
    assert.match(validatorBlock, /isMinorProtected/);
    assert.match(validatorBlock, /optIn == false/);

    const pushBlockIdx = rules.indexOf('match /pushTokens/{tokenId}');
    assert.ok(pushBlockIdx >= 0, 'pushTokens match block must exist in firestore.rules');
    const pushBlock = rules.slice(pushBlockIdx, pushBlockIdx + 650);
    assert.match(pushBlock, /allow get, list: if false;/);
    assert.match(pushBlock, /isOwner\(incoming\(\)\.uid\)/);
    assert.match(pushBlock, /isValidPushToken\(incoming\(\)\)/);

    const swSrc = fs.readFileSync(path.join(ROOT, 'public/sw-sync-push.js'), 'utf8');
    assert.match(swSrc, /addEventListener\('sync'/);
    assert.ok(fs.existsSync(path.join(ROOT, 'public/firebase-messaging-sw.js')));
  });

  it('9. DRC timed mock exams (ENAFEP, TENAFEP, EXETAT) disable AI during exam and grade deterministically', () => {
    const codes = RDC_MOCK_EXAMS.map((e) => e.code).sort();
    assert.deepEqual(codes, ['ENAFEP', 'EXETAT', 'TENAFEP']);

    for (const exam of RDC_MOCK_EXAMS) {
      assert.equal(exam.aiAssistanceAllowed, false, `${exam.code} must disallow AI assistance`);
      assert.ok(exam.durationMinutes >= 15, `${exam.code} must define a realistic timer`);
      assert.ok(exam.questions.length >= 6);

      const perfectAnswers: Record<string, number> = {};
      for (const q of exam.questions) perfectAnswers[q.id] = q.correctIndex;
      const evalPerfect = evaluateRdcMockExam(exam, perfectAnswers, 120);
      assert.equal(evalPerfect.percentage, 100);
      assert.equal(evalPerfect.passed, true);

      const evalEmpty = evaluateRdcMockExam(exam, {}, 120);
      assert.equal(evalEmpty.percentage, 0);
      assert.equal(evalEmpty.passed, false);
    }

    const modalSrc = fs.readFileSync(path.join(ROOT, 'src/components/RdcMockExamModal.tsx'), 'utf8');
    assert.match(modalSrc, /exportRdcMockExamPdf/);
    assert.match(modalSrc, /role="dialog"/);
    assert.match(modalSrc, /aria-modal="true"/);
    assert.match(modalSrc, /Escape/);
    assert.doesNotMatch(modalSrc, /fetch\(['"]\/api\/ai/);
  });

  it('10. Referral system enforces 0 AC freeze, minor protection, and code splitting is wired', () => {
    const econRoutes = fs.readFileSync(
      path.join(ROOT, 'server/routes/economyAdminRoutes.ts'),
      'utf8'
    );
    assert.match(econRoutes, /\/api\/referrals\/me/);
    assert.match(econRoutes, /\/api\/referrals\/register-invitee/);
    assert.match(econRoutes, /coinsBalanceAc:\s*0/);
    assert.match(econRoutes, /coinsCredited:\s*0/);
    assert.match(econRoutes, /Activées au lancement officiel/i);
    assert.match(econRoutes, /isMinorProtected/);

    const refPanel = fs.readFileSync(path.join(ROOT, 'src/components/ReferralPanel.tsx'), 'utf8');
    assert.match(refPanel, /0 AC/);
    assert.match(refPanel, /activées au lancement officiel/i);
    assert.match(refPanel, /shareReferralOnWhatsApp/);

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    assert.match(appSrc, /(?:React\.lazy|lazyWithRetry)\(\(\) => import\('\.\/components\/EnterpriseSimulator'\)/);
    assert.match(appSrc, /(?:React\.lazy|lazyWithRetry)\(\(\) => import\('\.\/components\/VirtualRepublicHub'\)/);
    assert.match(appSrc, /(?:React\.lazy|lazyWithRetry)\(\(\) => import\('\.\/components\/LiveJuryModal'\)/);
    assert.match(appSrc, /subscribeServiceWorkerSyncTrigger/);
    assert.match(appSrc, /syncSmartPushReminderToServer/);

    assert.ok(fs.existsSync(path.join(ROOT, 'src/components/LearnerProgressDashboard.tsx')));
    const progressSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/LearnerProgressDashboard.tsx'),
      'utf8'
    );
    assert.doesNotMatch(progressSrc, /fetch\(['"]\/api\/ai/);

    assert.ok(fs.existsSync(path.join(ROOT, '.github/workflows/lighthouse-ci.yml')));
    const serverLines = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8').split('\n').length;
    assert.ok(serverLines < 150, `server.ts must stay under 150 lines (got ${serverLines})`);
  });

  it('11. Stage-entry Socratic intuition covers all 16 stages (5 questions, /100%, hybrid non-AI-exclusive)', () => {
    assert.equal(Object.keys(STAGE_INTUITION_BANK).length, 16);
    for (const stage of ACADEMIC_STAGES) {
      const qs = getStageIntuitionQuestions(stage.id);
      assert.equal(qs.length, 5, `${stage.id} must have 5 intuition questions`);
      const sumPts = qs.reduce((acc, q) => acc + q.points, 0);
      assert.equal(sumPts, 100, `${stage.id} intuition questions must total 100 points`);
    }

    const m1Qs = getStageIntuitionQuestions('stage_m1');
    const strongAnswers: Record<string, string> = {};
    for (const q of m1Qs) strongAnswers[q.id] = q.sampleAnswer;
    const det = evaluateStageIntuitionDeterministic(m1Qs, strongAnswers);
    assert.ok(det.scorePct >= 75, `Strong sample answers must score >= 75%, got ${det.scorePct}%`);
    assert.equal(det.unlocked, true);
    assert.equal(det.hybridMode, 'deterministic_only');

    // Hybrid scoring strictly caps AI weight at 30% (70% deterministic rubric)
    const hybrid = combineHybridIntuitionScore(det, 0, 'Test IA sévère');
    assert.equal(hybrid.hybridMode, 'hybrid_deterministic_ai');
    assert.equal(hybrid.scorePct, Math.round(det.deterministicScorePct * 0.7));
    assert.ok(hybrid.scorePct > 0, 'AI alone cannot zero out a strong deterministic score');

    const emptyDet = evaluateStageIntuitionDeterministic(m1Qs, {});
    assert.equal(emptyDet.scorePct, 0);
    assert.equal(emptyDet.unlocked, false);

    const classroomSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ClassroomStudio.tsx'),
      'utf8'
    );
    assert.doesNotMatch(classroomSrc, /setSocraticRevealed\(true\)/);
  });

  it('12. QPUC competitions, CourseNotebookPanel, chat auto-save, and auto-start Focus mode are active', () => {
    const defaults = buildDefaultCompetitions();
    assert.ok(
      defaults.some((c) => c.id === 'qpuc_champion_2026'),
      'buildDefaultCompetitions must include qpuc_champion_2026'
    );

    const legacyStore = {
      schemaVersion: 1,
      competitions: {
        editions: [defaults[0]],
        registrations: [],
      },
    };
    const { migrated } = migrateStoreData(legacyStore);
    assert.ok(
      migrated.competitions.editions.some((e) => e.id === 'qpuc_champion_2026'),
      'migrateStoreData must non-destructively append qpuc_champion_2026'
    );

    for (const phase of QPUC_PHASES_ORDER) {
      assert.ok(
        QPUC_QUESTIONS.some((q) => q.phase === phase.id),
        `QPUC phase ${phase.id} must have questions`
      );
    }

    assert.equal(
      buildChatStorageKey('Marie K.', 'aicoach_stage_m1_clarisse'),
      'aehs_chat_thread_v1_Marie_K__aicoach_stage_m1_clarisse'
    );

    const aiCoachSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/AiCoachTab.tsx'),
      'utf8'
    );
    assert.match(aiCoachSrc, /saveChatThread/);
    assert.match(aiCoachSrc, /Sauvegarde auto active/);

    const classroomSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/ClassroomStudio.tsx'),
      'utf8'
    );
    assert.match(classroomSrc, /useState\(true\)/);
    assert.match(classroomSrc, /CourseNotebookPanel/);
    assert.match(classroomSrc, /saveChatThread/);
  });
});
